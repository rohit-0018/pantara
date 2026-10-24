// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";

/// @title Pantara's USDC escrow on Arbitrum (design/08, ADR-016)
/// @notice Holds USDC against one Pantara job. Money leaves only to that deal's payer, its payee, or the fee treasury;
///         no key, Pantara's included, can send it anywhere else. Pantara (the agent) settles a deal between its two
///         wallets as its job moves; either side can still act alone if Pantara is gone.
contract PantaraEscrow is EIP712, ReentrancyGuard {
    using SafeERC20 for IERC20;

    enum State {
        None,
        Funded,
        Disputed,
        Released,
        Refunded,
        Settled
    }

    /// What Pantara agreed to hold, signed by the agent so a deposit always matches its job.
    struct Terms {
        bytes32 id; // keccak256 of Pantara's hold id
        address payer; // the poster's wallet; must be the one funding
        address payee; // the holder's wallet, fixed for the life of the deal
        uint128 amount; // USDC base units (6 decimals), whole cents only
        uint16 feeBps; // the payer's plan fee, snapshotted as holds.fee_bps is
        uint64 deliverBy; // the job's deadline plus the grace days; undelivered after it, the payer may reclaim (27 S-2)
        uint64 expiresAt; // the signature is good until then
    }

    struct Deal {
        address payer;
        uint64 deliverBy;
        address payee;
        uint64 reviewEndsAt; // 0 until delivered; once passed, anyone may release
        uint128 amount;
        uint16 feeBps;
        State state;
    }

    bytes32 public constant TERMS_TYPEHASH = keccak256(
        "Terms(bytes32 id,address payer,address payee,uint128 amount,uint16 feeBps,uint64 deliverBy,uint64 expiresAt)"
    );
    uint16 public constant MAX_FEE_BPS = 1_000;
    /// Pantara keeps money in cents (core/money.ts); USDC has 6 decimals. Working in whole cents keeps the fee identical to feeFor().
    uint256 public constant CENT = 10_000;

    IERC20 public immutable usdc;
    address public immutable arbiter; // a Safe multisig: replaces the agent, and can settle if the agent cannot
    address public immutable treasury; // where fees go
    uint64 public immutable reviewPeriod;
    address public agent; // Pantara's server key: signs terms, records delivery, settles as the job moves

    mapping(bytes32 id => Deal) public deals;
    /// Payments a transfer could not deliver (an address Circle has frozen), kept for the address to withdraw later.
    mapping(address account => uint256) public owed;
    uint256 public totalHeld;
    uint256 public totalOwed;

    event Funded(
        bytes32 indexed id,
        address indexed payer,
        address indexed payee,
        uint128 amount,
        uint16 feeBps,
        uint64 deliverBy
    );
    event Delivered(bytes32 indexed id, uint64 reviewEndsAt);
    event Released(bytes32 indexed id, address by, uint128 toPayee, uint128 fee);
    event Refunded(bytes32 indexed id, address by, uint128 toPayer);
    event Disputed(bytes32 indexed id, address by);
    event Settled(bytes32 indexed id, address by, uint128 toPayee, uint128 toPayer, uint128 fee);
    event PaymentOwed(address indexed account, uint256 amount);
    event Withdrawn(address indexed account, uint256 amount);
    event AgentChanged(address previous, address next);

    error BadTerms();
    error TermsExpired();
    error BadSignature();
    error AlreadyExists();
    error WrongState(State state);
    error NotAllowed();
    error NotYet();
    error TooLate();
    error NotWholeCents();
    error NothingOwed();

    constructor(IERC20 usdc_, address arbiter_, address agent_, address treasury_, uint64 reviewPeriod_)
        EIP712("PantaraEscrow", "2")
    {
        if (address(usdc_) == address(0) || arbiter_ == address(0) || agent_ == address(0) || treasury_ == address(0)) {
            revert BadTerms();
        }
        if (reviewPeriod_ < 1 days || reviewPeriod_ > 60 days) revert BadTerms();
        usdc = usdc_;
        arbiter = arbiter_;
        agent = agent_;
        treasury = treasury_;
        reviewPeriod = reviewPeriod_;
    }

    // ── the payer funds ──

    function fund(Terms calldata t, bytes calldata signature) external nonReentrant {
        if (msg.sender != t.payer) revert NotAllowed();
        if (block.timestamp > t.expiresAt) revert TermsExpired();
        if (deals[t.id].state != State.None) revert AlreadyExists();
        if (t.amount == 0 || t.payee == address(0) || t.payee == t.payer || t.feeBps > MAX_FEE_BPS) revert BadTerms();
        if (t.deliverBy <= block.timestamp) revert BadTerms();
        if (t.amount % CENT != 0) revert NotWholeCents();
        if (ECDSA.recover(_hashTypedDataV4(hashTerms(t)), signature) != agent) revert BadSignature();

        deals[t.id] = Deal({
            payer: t.payer,
            deliverBy: t.deliverBy,
            payee: t.payee,
            reviewEndsAt: 0,
            amount: t.amount,
            feeBps: t.feeBps,
            state: State.Funded
        });
        totalHeld += t.amount;
        usdc.safeTransferFrom(msg.sender, address(this), t.amount);
        emit Funded(t.id, t.payer, t.payee, t.amount, t.feeBps, t.deliverBy);
    }

    // ── the work moves ──

    /// Pantara records the delivery; the review clock starts, after which the deal releases itself if nobody disputed.
    function delivered(bytes32 id) external {
        if (msg.sender != agent) revert NotAllowed();
        Deal storage d = _deal(id, State.Funded);
        if (d.reviewEndsAt != 0) revert WrongState(d.state);
        d.reviewEndsAt = uint64(block.timestamp) + reviewPeriod;
        emit Delivered(id, d.reviewEndsAt);
    }

    /// The payer confirms at any time; anyone may release once a delivered deal's review has passed without a dispute.
    function release(bytes32 id) external nonReentrant {
        Deal storage d = _deal(id, State.Funded);
        if (msg.sender != d.payer) {
            if (d.reviewEndsAt == 0 || block.timestamp < d.reviewEndsAt) revert NotYet();
        }
        d.state = State.Released;
        uint128 fee = feeFor(d.amount, d.feeBps);
        _close(d.amount);
        _send(treasury, fee);
        _send(d.payee, d.amount - fee);
        emit Released(id, msg.sender, d.amount - fee, fee);
    }

    /// The payee hands the money back, before or during a dispute. No fee is taken.
    function refund(bytes32 id) external nonReentrant {
        Deal storage d = deals[id];
        if (d.state != State.Funded && d.state != State.Disputed) revert WrongState(d.state);
        if (msg.sender != d.payee) revert NotAllowed();
        d.state = State.Refunded;
        _close(d.amount);
        _send(d.payer, d.amount);
        emit Refunded(id, msg.sender, d.amount);
    }

    /// The poster's take-back: nothing was delivered by deliverBy, so the payer takes the money back.
    function reclaim(bytes32 id) external nonReentrant {
        Deal storage d = _deal(id, State.Funded);
        if (msg.sender != d.payer) revert NotAllowed();
        if (d.reviewEndsAt != 0) revert TooLate();
        if (block.timestamp < d.deliverBy) revert NotYet();
        d.state = State.Refunded;
        _close(d.amount);
        _send(d.payer, d.amount);
        emit Refunded(id, msg.sender, d.amount);
    }

    // ── disagreement and settlement ──

    /// Either side, or Pantara when a dispute opens there, freezes the deal: no release by the review clock until it is settled.
    function dispute(bytes32 id) external {
        Deal storage d = _deal(id, State.Funded);
        if (msg.sender != d.payer && msg.sender != d.payee && msg.sender != agent) revert NotAllowed();
        if (msg.sender != agent && d.reviewEndsAt != 0 && block.timestamp >= d.reviewEndsAt) revert TooLate();
        d.state = State.Disputed;
        emit Disputed(id, msg.sender);
    }

    /// Pantara (or the arbiter in its place) divides the deal between its two wallets: everything to the payee when both sides
    /// confirmed, nothing when it is handed back, a share when a dispute is decided. The fee is taken on the payee's share only.
    function settle(bytes32 id, uint128 toPayee) external nonReentrant {
        if (msg.sender != agent && msg.sender != arbiter) revert NotAllowed();
        Deal storage d = deals[id];
        if (d.state != State.Funded && d.state != State.Disputed) revert WrongState(d.state);
        if (toPayee > d.amount) revert BadTerms();
        if (toPayee % CENT != 0) revert NotWholeCents();
        d.state = State.Settled;
        uint128 fee = feeFor(toPayee, d.feeBps);
        uint128 toPayer = d.amount - toPayee;
        _close(d.amount);
        _send(treasury, fee);
        _send(d.payee, toPayee - fee);
        _send(d.payer, toPayer);
        emit Settled(id, msg.sender, toPayee - fee, toPayer, fee);
    }

    // ── money a transfer could not deliver ──

    /// Only to the address it is owed to: a frozen address cannot redirect its money elsewhere.
    function withdraw() external nonReentrant {
        uint256 amount = owed[msg.sender];
        if (amount == 0) revert NothingOwed();
        owed[msg.sender] = 0;
        totalOwed -= amount;
        usdc.safeTransfer(msg.sender, amount);
        emit Withdrawn(msg.sender, amount);
    }

    function setAgent(address next) external {
        if (msg.sender != arbiter) revert NotAllowed();
        if (next == address(0)) revert BadTerms();
        emit AgentChanged(agent, next);
        agent = next;
    }

    // ── reads ──

    function hashTerms(Terms calldata t) public pure returns (bytes32) {
        return
            keccak256(abi.encode(TERMS_TYPEHASH, t.id, t.payer, t.payee, t.amount, t.feeBps, t.deliverBy, t.expiresAt));
    }

    /// The digest the agent signs for these terms.
    function termsDigest(Terms calldata t) external view returns (bytes32) {
        return _hashTypedDataV4(hashTerms(t));
    }

    /// Round half to even on cents × bps / 10000, exactly as core/money.ts feeFor().
    function feeFor(uint128 amount, uint16 bps) public pure returns (uint128) {
        uint256 num = (uint256(amount) / CENT) * bps;
        uint256 q = num / 10_000;
        uint256 r = num % 10_000;
        if (r * 2 > 10_000 || (r * 2 == 10_000 && q % 2 == 1)) q += 1;
        // the fee is at most a tenth of a uint128 amount, rounded up by one cent at most, so it fits
        // forge-lint: disable-next-line(unsafe-typecast)
        return uint128(q * CENT);
    }

    // ── internals ──

    function _deal(bytes32 id, State want) private view returns (Deal storage d) {
        d = deals[id];
        if (d.state != want) revert WrongState(d.state);
    }

    function _close(uint128 amount) private {
        totalHeld -= amount;
    }

    /// Pays out without reverting: a transfer refused by the token (a frozen address) becomes money owed, so one side's
    /// frozen address never locks the other side's money.
    function _send(address to, uint256 amount) private {
        if (amount == 0) return;
        (bool ok, bytes memory ret) = address(usdc).call(abi.encodeCall(IERC20.transfer, (to, amount)));
        if (ok && (ret.length == 0 || (ret.length >= 32 && abi.decode(ret, (bool))))) return;
        owed[to] += amount;
        totalOwed += amount;
        emit PaymentOwed(to, amount);
    }
}
