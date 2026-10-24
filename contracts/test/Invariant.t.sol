// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {PantaraEscrow} from "../src/PantaraEscrow.sol";
import {TestUSDC} from "../src/testnet/TestUSDC.sol";
import {Base} from "./Base.t.sol";

/// Drives the escrow through random sequences of every move, as the parties, the agent and the arbiter would.
contract Handler is Test {
    PantaraEscrow internal escrow;
    TestUSDC internal usdc;
    uint256 internal agentPk;
    address internal arbiter;
    address internal agent;
    address[3] internal people;

    bytes32[] public ids;
    uint256 public fundedSum;
    uint256 public paidOutSum; // everything that left the escrow, to anyone

    constructor(PantaraEscrow e, TestUSDC u, uint256 pk, address arb) {
        escrow = e;
        usdc = u;
        agentPk = pk;
        agent = vm.addr(pk);
        arbiter = arb;
        people = [makeAddr("a"), makeAddr("b"), makeAddr("c")];
        for (uint256 i; i < people.length; i++) {
            usdc.mint(people[i], 1e18);
            vm.prank(people[i]);
            usdc.approve(address(escrow), type(uint256).max);
        }
    }

    function fund(uint8 p, uint8 q, uint64 cents, uint16 bps) external {
        address payer = people[p % 3];
        address payee = people[(p + 1 + q % 2) % 3];
        PantaraEscrow.Terms memory t = PantaraEscrow.Terms({
            id: keccak256(abi.encode(ids.length)),
            payer: payer,
            payee: payee,
            amount: uint128(bound(cents, 1, 10_000_000)) * 1e4,
            feeBps: uint16(bound(bps, 0, 1_000)),
            deliverBy: uint64(block.timestamp + 7 days),
            expiresAt: uint64(block.timestamp + 1 hours)
        });
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(agentPk, escrow.termsDigest(t));
        vm.prank(payer);
        escrow.fund(t, abi.encodePacked(r, s, v));
        ids.push(t.id);
        fundedSum += t.amount;
    }

    function delivered(uint256 i) external {
        if (ids.length == 0) return;
        vm.prank(agent);
        escrow.delivered(ids[i % ids.length]);
    }

    function release(uint256 i, uint8 who) external {
        if (ids.length == 0) return;
        _track(_actor(ids[i % ids.length], who), abi.encodeCall(escrow.release, (ids[i % ids.length])));
    }

    function refund(uint256 i, uint8 who) external {
        if (ids.length == 0) return;
        _track(_actor(ids[i % ids.length], who), abi.encodeCall(escrow.refund, (ids[i % ids.length])));
    }

    function reclaim(uint256 i, uint8 who) external {
        if (ids.length == 0) return;
        _track(_actor(ids[i % ids.length], who), abi.encodeCall(escrow.reclaim, (ids[i % ids.length])));
    }

    function dispute(uint256 i, uint8 who) external {
        if (ids.length == 0) return;
        vm.prank(_actor(ids[i % ids.length], who));
        escrow.dispute(ids[i % ids.length]);
    }

    function settle(uint256 i, uint64 toPayeeCents, bool byArbiter) external {
        if (ids.length == 0) return;
        bytes32 id = ids[i % ids.length];
        (,,,, uint128 amount,,) = escrow.deals(id);
        uint128 toPayee = uint128(bound(toPayeeCents, 0, amount / 1e4)) * 1e4;
        _track(byArbiter ? arbiter : agent, abi.encodeCall(escrow.settle, (id, toPayee)));
    }

    function freeze(uint8 p, bool on) external {
        vm.prank(usdc.issuer());
        usdc.freeze(people[p % 3], on);
    }

    function withdraw(uint8 p) external {
        _track(people[p % 3], abi.encodeCall(escrow.withdraw, ()));
    }

    function warp(uint32 secs) external {
        vm.warp(block.timestamp + bound(secs, 1, 20 days));
    }

    function _actor(bytes32 id, uint8 who) internal view returns (address) {
        (address payer,, address payee,,,,) = escrow.deals(id);
        if (who % 3 == 0) return payer;
        if (who % 3 == 1) return payee;
        return people[who % 3];
    }

    /// Calls as `who` and counts what left the escrow, whoever it went to. A refusal reverts the handler call, so the
    /// run's table shows how often each move really went through.
    function _track(address who, bytes memory data) internal {
        uint256 before = usdc.balanceOf(address(escrow));
        vm.prank(who);
        (bool ok, bytes memory ret) = address(escrow).call(data);
        if (!ok) {
            assembly {
                revert(add(ret, 32), mload(ret))
            }
        }
        paidOutSum += before - usdc.balanceOf(address(escrow));
    }
}

contract PantaraEscrowInvariantTest is Base {
    Handler internal handler;

    function setUp() public override {
        super.setUp();
        handler = new Handler(escrow, usdc, agentPk, arbiter);
        targetContract(address(handler));
    }

    /// The escrow holds exactly the open deals plus what it owes: no money appears, none goes missing.
    function invariant_balanceIsHeldPlusOwed() public view {
        assertEq(usdc.balanceOf(address(escrow)), escrow.totalHeld() + escrow.totalOwed());
    }

    /// Everything funded is either still inside or has gone out.
    function invariant_fundedEqualsInsidePlusPaidOut() public view {
        assertEq(handler.fundedSum(), usdc.balanceOf(address(escrow)) + handler.paidOutSum());
    }
}
