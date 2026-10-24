// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {PantaraEscrow} from "../src/PantaraEscrow.sol";
import {Base} from "./Base.t.sol";

contract PantaraEscrowTest is Base {
    bytes32 internal constant ID = keccak256("hold 01a169af-0000-7000-8000-000000000001");

    // ── construction ──

    function test_constructor_refusesZeroAddressesAndOddReviewPeriods() public {
        vm.expectRevert(PantaraEscrow.BadTerms.selector);
        new PantaraEscrow(IERC20(address(0)), arbiter, agent, treasury, REVIEW);
        vm.expectRevert(PantaraEscrow.BadTerms.selector);
        new PantaraEscrow(usdc, address(0), agent, treasury, REVIEW);
        vm.expectRevert(PantaraEscrow.BadTerms.selector);
        new PantaraEscrow(usdc, arbiter, agent, treasury, 1 hours);
        vm.expectRevert(PantaraEscrow.BadTerms.selector);
        new PantaraEscrow(usdc, arbiter, agent, treasury, 61 days);
    }

    // ── fund ──

    function test_fund_movesTheMoneyInAndRecordsTheDeal() public {
        PantaraEscrow.Terms memory t = terms(ID, PRICE);
        bytes memory sig = sign(t, agentPk);
        vm.expectEmit(address(escrow));
        emit PantaraEscrow.Funded(ID, payer, payee, PRICE, FEE_BPS, t.deliverBy);
        vm.prank(payer);
        escrow.fund(t, sig);

        assertEq(usdc.balanceOf(address(escrow)), PRICE);
        assertEq(escrow.totalHeld(), PRICE);
        (address p, uint64 deliverBy, address q, uint64 review, uint128 amount, uint16 bps, PantaraEscrow.State s) =
            escrow.deals(ID);
        assertEq(p, payer);
        assertEq(q, payee);
        assertEq(deliverBy, t.deliverBy);
        assertEq(review, 0);
        assertEq(amount, PRICE);
        assertEq(bps, FEE_BPS);
        assertEq(uint8(s), uint8(PantaraEscrow.State.Funded));
    }

    function test_fund_refusesAnyoneButThePayer() public {
        PantaraEscrow.Terms memory t = terms(ID, PRICE);
        bytes memory sig = sign(t, agentPk);
        vm.prank(stranger);
        vm.expectRevert(PantaraEscrow.NotAllowed.selector);
        escrow.fund(t, sig);
    }

    function test_fund_refusesExpiredTerms() public {
        PantaraEscrow.Terms memory t = terms(ID, PRICE);
        bytes memory sig = sign(t, agentPk);
        vm.warp(t.expiresAt + 1);
        vm.prank(payer);
        vm.expectRevert(PantaraEscrow.TermsExpired.selector);
        escrow.fund(t, sig);
    }

    function test_fund_refusesTheSameHoldTwice() public {
        PantaraEscrow.Terms memory t = fundDefault(ID);
        bytes memory sig = sign(t, agentPk);
        vm.prank(payer);
        vm.expectRevert(PantaraEscrow.AlreadyExists.selector);
        escrow.fund(t, sig);
    }

    function test_fund_refusesBadTerms() public {
        PantaraEscrow.Terms memory t;

        t = terms(ID, 0);
        _expectFundRevert(t, PantaraEscrow.BadTerms.selector);

        t = terms(ID, PRICE);
        t.payee = address(0);
        _expectFundRevert(t, PantaraEscrow.BadTerms.selector);

        t = terms(ID, PRICE);
        t.payee = payer;
        _expectFundRevert(t, PantaraEscrow.BadTerms.selector);

        t = terms(ID, PRICE);
        t.feeBps = 1_001;
        _expectFundRevert(t, PantaraEscrow.BadTerms.selector);

        t = terms(ID, PRICE);
        t.deliverBy = uint64(block.timestamp);
        _expectFundRevert(t, PantaraEscrow.BadTerms.selector);
    }

    function test_fund_refusesAmountsFinerThanACent() public {
        _expectFundRevert(terms(ID, PRICE + 1), PantaraEscrow.NotWholeCents.selector);
    }

    function test_fund_refusesASignatureFromAnotherKey() public {
        PantaraEscrow.Terms memory t = terms(ID, PRICE);
        bytes memory sig = sign(t, 0xBAD);
        vm.prank(payer);
        vm.expectRevert(PantaraEscrow.BadSignature.selector);
        escrow.fund(t, sig);
    }

    function test_fund_refusesTermsChangedAfterSigning() public {
        PantaraEscrow.Terms memory t = terms(ID, PRICE);
        bytes memory sig = sign(t, agentPk);
        t.amount = 1e6; // the payer tries to hold less than the job's price
        vm.prank(payer);
        vm.expectRevert(PantaraEscrow.BadSignature.selector);
        escrow.fund(t, sig);
    }

    function test_fund_refusesASignatureMadeForAnotherChain() public {
        PantaraEscrow.Terms memory t = terms(ID, PRICE);
        bytes memory sig = sign(t, agentPk);
        vm.chainId(421_614); // signed for this chain, replayed on Arbitrum Sepolia
        vm.prank(payer);
        vm.expectRevert(PantaraEscrow.BadSignature.selector);
        escrow.fund(t, sig);
    }

    // ── delivered ──

    function test_delivered_startsTheReviewClock() public {
        fundDefault(ID);
        vm.expectEmit(address(escrow));
        emit PantaraEscrow.Delivered(ID, uint64(block.timestamp) + REVIEW);
        vm.prank(agent);
        escrow.delivered(ID);
        assertEq(reviewEndsAt(ID), uint64(block.timestamp) + REVIEW);
    }

    function test_delivered_onlyByTheAgent_once_andOnlyWhileFunded() public {
        vm.prank(agent);
        vm.expectRevert(abi.encodeWithSelector(PantaraEscrow.WrongState.selector, PantaraEscrow.State.None));
        escrow.delivered(ID);

        fundDefault(ID);
        vm.prank(payee);
        vm.expectRevert(PantaraEscrow.NotAllowed.selector);
        escrow.delivered(ID);

        vm.startPrank(agent);
        escrow.delivered(ID);
        vm.expectRevert(abi.encodeWithSelector(PantaraEscrow.WrongState.selector, PantaraEscrow.State.Funded));
        escrow.delivered(ID);
        vm.stopPrank();
    }

    // ── release ──

    function test_release_byThePayer_paysThePayeeLessTheFee() public {
        fundDefault(ID);
        uint128 fee = escrow.feeFor(PRICE, FEE_BPS);
        assertEq(fee, 37_500_000); // 2.5% of 1,500 USDC

        vm.expectEmit(address(escrow));
        emit PantaraEscrow.Released(ID, payer, PRICE - fee, fee);
        vm.prank(payer);
        escrow.release(ID);

        assertEq(usdc.balanceOf(payee), PRICE - fee);
        assertEq(usdc.balanceOf(treasury), fee);
        assertEq(usdc.balanceOf(address(escrow)), 0);
        assertEq(escrow.totalHeld(), 0);
        assertEq(uint8(state(ID)), uint8(PantaraEscrow.State.Released));
    }

    function test_release_bySomeoneElse_waitsForTheReviewToPass() public {
        fundDefault(ID);
        vm.prank(payee);
        vm.expectRevert(PantaraEscrow.NotYet.selector);
        escrow.release(ID); // not delivered yet

        vm.prank(agent);
        escrow.delivered(ID);
        vm.warp(block.timestamp + REVIEW - 1);
        vm.prank(stranger);
        vm.expectRevert(PantaraEscrow.NotYet.selector);
        escrow.release(ID);

        vm.warp(block.timestamp + 1);
        vm.prank(stranger); // silence is acceptance: anyone may push it through
        escrow.release(ID);
        assertEq(uint8(state(ID)), uint8(PantaraEscrow.State.Released));
    }

    function test_release_onlyOnce_andNotWhileDisputed() public {
        fundDefault(ID);
        vm.prank(payee);
        escrow.dispute(ID);
        vm.prank(payer);
        vm.expectRevert(abi.encodeWithSelector(PantaraEscrow.WrongState.selector, PantaraEscrow.State.Disputed));
        escrow.release(ID);

        bytes32 other = keccak256("other");
        fundDefault(other);
        vm.startPrank(payer);
        escrow.release(other);
        vm.expectRevert(abi.encodeWithSelector(PantaraEscrow.WrongState.selector, PantaraEscrow.State.Released));
        escrow.release(other);
        vm.stopPrank();
    }

    // ── refund ──

    function test_refund_byThePayee_returnsEverythingWithoutAFee() public {
        fundDefault(ID);
        uint256 before = usdc.balanceOf(payer);
        vm.prank(payee);
        escrow.refund(ID);
        assertEq(usdc.balanceOf(payer), before + PRICE);
        assertEq(usdc.balanceOf(treasury), 0);
        assertEq(uint8(state(ID)), uint8(PantaraEscrow.State.Refunded));
    }

    function test_refund_isAllowedDuringADispute() public {
        fundDefault(ID);
        vm.prank(payer);
        escrow.dispute(ID);
        vm.prank(payee);
        escrow.refund(ID);
        assertEq(uint8(state(ID)), uint8(PantaraEscrow.State.Refunded));
    }

    function test_refund_onlyByThePayee() public {
        fundDefault(ID);
        vm.prank(payer);
        vm.expectRevert(PantaraEscrow.NotAllowed.selector);
        escrow.refund(ID);
        vm.prank(arbiter);
        vm.expectRevert(PantaraEscrow.NotAllowed.selector);
        escrow.refund(ID);
    }

    // ── reclaim (the poster's take-back) ──

    function test_reclaim_afterDeliverByWithNothingDelivered() public {
        PantaraEscrow.Terms memory t = fundDefault(ID);
        vm.prank(payer);
        vm.expectRevert(PantaraEscrow.NotYet.selector);
        escrow.reclaim(ID);

        vm.warp(t.deliverBy);
        uint256 before = usdc.balanceOf(payer);
        vm.prank(payer);
        escrow.reclaim(ID);
        assertEq(usdc.balanceOf(payer), before + PRICE);
        assertEq(uint8(state(ID)), uint8(PantaraEscrow.State.Refunded));
    }

    function test_reclaim_refusedOnceDelivered_evenLate() public {
        PantaraEscrow.Terms memory t = fundDefault(ID);
        vm.warp(t.deliverBy + 1 days);
        vm.prank(agent);
        escrow.delivered(ID); // delivered late, before the poster took it back
        vm.prank(payer);
        vm.expectRevert(PantaraEscrow.TooLate.selector);
        escrow.reclaim(ID);
    }

    function test_reclaim_onlyByThePayer() public {
        PantaraEscrow.Terms memory t = fundDefault(ID);
        vm.warp(t.deliverBy);
        vm.prank(payee);
        vm.expectRevert(PantaraEscrow.NotAllowed.selector);
        escrow.reclaim(ID);
    }

    // ── dispute and settle ──

    function test_dispute_byEitherSide_beforeTheReviewEnds() public {
        fundDefault(ID);
        vm.prank(stranger);
        vm.expectRevert(PantaraEscrow.NotAllowed.selector);
        escrow.dispute(ID);

        vm.prank(agent);
        escrow.delivered(ID);
        vm.warp(block.timestamp + REVIEW - 1);
        vm.expectEmit(address(escrow));
        emit PantaraEscrow.Disputed(ID, payer);
        vm.prank(payer);
        escrow.dispute(ID);
        assertEq(uint8(state(ID)), uint8(PantaraEscrow.State.Disputed));
    }

    function test_dispute_refusedToTheSidesOnceTheReviewHasPassed() public {
        fundDefault(ID);
        vm.prank(agent);
        escrow.delivered(ID);
        vm.warp(block.timestamp + REVIEW);
        vm.prank(payer);
        vm.expectRevert(PantaraEscrow.TooLate.selector);
        escrow.dispute(ID);
    }

    function test_dispute_byTheAgent_freezesEvenAfterTheReview() public {
        fundDefault(ID);
        vm.prank(agent);
        escrow.delivered(ID);
        vm.warp(block.timestamp + REVIEW + 1);
        vm.prank(agent); // the dispute was opened in Pantara before the clock ran out; the chain hears it late
        escrow.dispute(ID);
        vm.prank(stranger);
        vm.expectRevert(abi.encodeWithSelector(PantaraEscrow.WrongState.selector, PantaraEscrow.State.Disputed));
        escrow.release(ID);
    }

    function test_settle_byTheAgent_releasesWhenBothSidesConfirmed() public {
        fundDefault(ID);
        uint128 fee = escrow.feeFor(PRICE, FEE_BPS);
        vm.expectEmit(address(escrow));
        emit PantaraEscrow.Settled(ID, agent, PRICE - fee, 0, fee);
        vm.prank(agent);
        escrow.settle(ID, PRICE);
        assertEq(usdc.balanceOf(payee), PRICE - fee);
        assertEq(usdc.balanceOf(treasury), fee);
        assertEq(uint8(state(ID)), uint8(PantaraEscrow.State.Settled));
    }

    function test_settle_byTheAgent_refundsAHandBackWithoutAFee() public {
        fundDefault(ID);
        uint256 before = usdc.balanceOf(payer);
        vm.prank(agent);
        escrow.settle(ID, 0);
        assertEq(usdc.balanceOf(payer), before + PRICE);
        assertEq(usdc.balanceOf(treasury), 0);
        assertEq(usdc.balanceOf(payee), 0);
    }

    function test_settle_splitsWithTheFeeOnThePayeesShareOnly() public {
        fundDefault(ID);
        vm.prank(payer);
        escrow.dispute(ID);

        uint128 toPayee = 900e6;
        uint128 fee = escrow.feeFor(toPayee, FEE_BPS); // 22.50 USDC
        uint256 payerBefore = usdc.balanceOf(payer);
        vm.expectEmit(address(escrow));
        emit PantaraEscrow.Settled(ID, agent, toPayee - fee, PRICE - toPayee, fee);
        vm.prank(agent);
        escrow.settle(ID, toPayee);

        assertEq(fee, 22_500_000);
        assertEq(usdc.balanceOf(payee), toPayee - fee);
        assertEq(usdc.balanceOf(treasury), fee);
        assertEq(usdc.balanceOf(payer), payerBefore + PRICE - toPayee);
        assertEq(usdc.balanceOf(address(escrow)), 0);
        assertEq(uint8(state(ID)), uint8(PantaraEscrow.State.Settled));
    }

    function test_settle_byTheArbiter_whenTheAgentCannot() public {
        fundDefault(ID);
        vm.prank(arbiter);
        escrow.settle(ID, 600e6);
        assertEq(uint8(state(ID)), uint8(PantaraEscrow.State.Settled));
    }

    function test_settle_onlyByTheAgentOrArbiter_onlyWhileOpen_withinTheAmount() public {
        fundDefault(ID);
        for (uint256 i; i < 3; i++) {
            address who = [payer, payee, stranger][i];
            vm.prank(who);
            vm.expectRevert(PantaraEscrow.NotAllowed.selector);
            escrow.settle(ID, PRICE);
        }
        vm.startPrank(agent);
        vm.expectRevert(PantaraEscrow.BadTerms.selector);
        escrow.settle(ID, PRICE + 1e4);
        vm.expectRevert(PantaraEscrow.NotWholeCents.selector);
        escrow.settle(ID, 1);
        escrow.settle(ID, 0);
        vm.expectRevert(abi.encodeWithSelector(PantaraEscrow.WrongState.selector, PantaraEscrow.State.Settled));
        escrow.settle(ID, 0); // once only
        vm.stopPrank();
        assertEq(usdc.balanceOf(treasury), 0);
    }

    function test_settle_refusedOnADealThePayerAlreadyReleased() public {
        fundDefault(ID);
        vm.prank(payer);
        escrow.release(ID);
        vm.prank(agent);
        vm.expectRevert(abi.encodeWithSelector(PantaraEscrow.WrongState.selector, PantaraEscrow.State.Released));
        escrow.settle(ID, 0);
    }

    // ── a frozen address ──

    function test_frozenPayee_doesNotLockTheRest_andWithdrawsOnceUnfrozen() public {
        fundDefault(ID);
        usdc.freeze(payee, true);
        uint128 fee = escrow.feeFor(PRICE, FEE_BPS);

        vm.expectEmit(address(escrow));
        emit PantaraEscrow.PaymentOwed(payee, PRICE - fee);
        vm.prank(payer);
        escrow.release(ID);

        assertEq(usdc.balanceOf(treasury), fee); // the fee still moved
        assertEq(escrow.owed(payee), PRICE - fee);
        assertEq(escrow.totalOwed(), PRICE - fee);
        assertEq(usdc.balanceOf(address(escrow)), PRICE - fee);

        vm.prank(payee);
        vm.expectRevert(abi.encodeWithSignature("Frozen(address)", payee));
        escrow.withdraw(); // still frozen: nothing moves, nothing is lost

        usdc.freeze(payee, false);
        vm.prank(payee);
        escrow.withdraw();
        assertEq(usdc.balanceOf(payee), PRICE - fee);
        assertEq(escrow.owed(payee), 0);
        assertEq(escrow.totalOwed(), 0);
    }

    function test_frozenPayer_stillLetsTheAgentPayThePayee() public {
        fundDefault(ID);
        vm.prank(payee);
        escrow.dispute(ID);
        usdc.freeze(payer, true);
        vm.prank(agent);
        escrow.settle(ID, 1_000e6);
        assertEq(escrow.owed(payer), 500e6);
        assertGt(usdc.balanceOf(payee), 0);
    }

    function test_withdraw_refusedWithNothingOwed() public {
        vm.prank(stranger);
        vm.expectRevert(PantaraEscrow.NothingOwed.selector);
        escrow.withdraw();
    }

    // ── agent rotation ──

    function test_setAgent_onlyByTheArbiter_andOldSignaturesStopWorking() public {
        address next = vm.addr(0xB0B);
        vm.prank(agent);
        vm.expectRevert(PantaraEscrow.NotAllowed.selector);
        escrow.setAgent(next);

        vm.prank(arbiter);
        vm.expectRevert(PantaraEscrow.BadTerms.selector);
        escrow.setAgent(address(0));

        vm.expectEmit(address(escrow));
        emit PantaraEscrow.AgentChanged(agent, next);
        vm.prank(arbiter);
        escrow.setAgent(next);

        _expectFundRevert(terms(ID, PRICE), PantaraEscrow.BadSignature.selector);
        PantaraEscrow.Terms memory t = terms(ID, PRICE);
        bytes memory sig = sign(t, 0xB0B);
        vm.prank(payer);
        escrow.fund(t, sig);
        assertEq(uint8(state(ID)), uint8(PantaraEscrow.State.Funded));
    }

    // ── the fee matches core/money.ts feeFor() ──

    function test_feeFor_matchesPantarasRoundHalfToEven() public view {
        // the cases design/08 names (1, 3, 999 minor units) and the two ties
        assertEq(escrow.feeFor(1 * 1e4, 250), 0);
        assertEq(escrow.feeFor(3 * 1e4, 250), 0);
        assertEq(escrow.feeFor(999 * 1e4, 250), 25 * 1e4); // 24.975 → 25
        assertEq(escrow.feeFor(20 * 1e4, 250), 0); // 0.5 → 0 (even)
        assertEq(escrow.feeFor(60 * 1e4, 250), 2 * 1e4); // 1.5 → 2 (even)
        assertEq(escrow.feeFor(101 * 1e4, 250), 3 * 1e4); // 2.525 → 3
        assertEq(escrow.feeFor(PRICE, 0), 0);
    }

    function testFuzz_feeFor_isTheNearestCent(uint64 cents, uint16 bps) public view {
        bps = uint16(bound(bps, 0, 1_000));
        uint128 fee = escrow.feeFor(uint128(cents) * 1e4, bps);
        assertEq(fee % 1e4, 0);
        // within half a cent of the exact fee: |fee·10000 − cents·bps| ≤ 5000 (in cent·bps units)
        uint256 exact = uint256(cents) * bps;
        uint256 got = uint256(fee / 1e4) * 10_000;
        uint256 diff = got > exact ? got - exact : exact - got;
        assertLe(diff, 5_000);
        assertEq(fee / 1e4, _halfEvenReference(cents, bps));
    }

    function testFuzz_settle_movesExactlyTheAmountHeld(uint64 cents, uint64 toPayeeCents) public {
        cents = uint64(bound(cents, 1, 100_000_000)); // up to 1,000,000 USDC
        toPayeeCents = uint64(bound(toPayeeCents, 0, cents));
        uint128 amount = uint128(cents) * 1e4;
        fund(terms(ID, amount));
        vm.prank(payee);
        escrow.dispute(ID);
        uint256 payerBefore = usdc.balanceOf(payer);

        vm.prank(arbiter);
        escrow.settle(ID, uint128(toPayeeCents) * 1e4);

        uint256 out = usdc.balanceOf(payee) + usdc.balanceOf(treasury) + (usdc.balanceOf(payer) - payerBefore);
        assertEq(out, amount);
        assertEq(usdc.balanceOf(address(escrow)), 0);
    }

    // ── helpers ──

    function _expectFundRevert(PantaraEscrow.Terms memory t, bytes4 selector) internal {
        bytes memory sig = sign(t, agentPk);
        vm.prank(payer);
        vm.expectRevert(selector);
        escrow.fund(t, sig);
    }

    /// A second spelling of core/money.ts feeFor() (r·2 against 10000), so the fuzz compares two writings of the rule.
    function _halfEvenReference(uint64 cents, uint16 bps) internal pure returns (uint256) {
        uint256 num = uint256(cents) * bps;
        uint256 q = num / 10_000;
        uint256 r = num % 10_000;
        if (r * 2 < 10_000) return q;
        if (r * 2 > 10_000) return q + 1;
        return q % 2 == 0 ? q : q + 1;
    }
}
