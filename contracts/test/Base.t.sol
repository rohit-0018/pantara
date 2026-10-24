// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {PantaraEscrow} from "../src/PantaraEscrow.sol";
import {TestUSDC} from "../src/testnet/TestUSDC.sol";

abstract contract Base is Test {
    uint64 internal constant REVIEW = 14 days;
    uint128 internal constant PRICE = 1_500e6; // 1,500 USDC, the seed's USDC job
    uint16 internal constant FEE_BPS = 250;

    TestUSDC internal usdc;
    PantaraEscrow internal escrow;

    uint256 internal agentPk = 0xA11CE;
    address internal agent;
    address internal arbiter = makeAddr("arbiter (Safe)");
    address internal treasury = makeAddr("treasury");
    address internal payer = makeAddr("poster");
    address internal payee = makeAddr("holder");
    address internal stranger = makeAddr("stranger");

    function setUp() public virtual {
        vm.warp(1_800_000_000);
        agent = vm.addr(agentPk);
        usdc = new TestUSDC();
        escrow = new PantaraEscrow(usdc, arbiter, agent, treasury, REVIEW);
        usdc.mint(payer, 1_000_000e6);
        vm.prank(payer);
        usdc.approve(address(escrow), type(uint256).max);
    }

    function terms(bytes32 id, uint128 amount) internal view returns (PantaraEscrow.Terms memory) {
        return PantaraEscrow.Terms({
            id: id,
            payer: payer,
            payee: payee,
            amount: amount,
            feeBps: FEE_BPS,
            deliverBy: uint64(block.timestamp + 30 days),
            expiresAt: uint64(block.timestamp + 1 hours)
        });
    }

    function sign(PantaraEscrow.Terms memory t, uint256 pk) internal view returns (bytes memory) {
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(pk, escrow.termsDigest(t));
        return abi.encodePacked(r, s, v);
    }

    function fund(PantaraEscrow.Terms memory t) internal {
        bytes memory sig = sign(t, agentPk);
        vm.prank(t.payer);
        escrow.fund(t, sig);
    }

    function fundDefault(bytes32 id) internal returns (PantaraEscrow.Terms memory t) {
        t = terms(id, PRICE);
        fund(t);
    }

    function state(bytes32 id) internal view returns (PantaraEscrow.State s) {
        (,,,,,, s) = escrow.deals(id);
    }

    function reviewEndsAt(bytes32 id) internal view returns (uint64 r) {
        (,,, r,,,) = escrow.deals(id);
    }
}
