// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {PantaraEscrow} from "../src/PantaraEscrow.sol";
import {Deploy} from "../script/Deploy.s.sol";
import {DeployTestUSDC} from "../script/DeployTestUSDC.s.sol";
import {TestUSDC} from "../src/testnet/TestUSDC.sol";

/// Calls deploy(config) rather than run(): vm.setEnv is process-wide and test suites run in parallel.
contract DeployTest is Test {
    function _config(address usdc, address arbiter) internal returns (Deploy.Config memory) {
        return Deploy.Config({
            usdc: usdc, arbiter: arbiter, agent: makeAddr("agent"), treasury: makeAddr("treasury"), reviewDays: 14
        });
    }

    function test_deploysWithTheConfiguredAddresses() public {
        TestUSDC usdc = new TestUSDC();
        PantaraEscrow escrow = new Deploy().deploy(_config(address(usdc), makeAddr("arbiter")));
        assertEq(address(escrow.usdc()), address(usdc));
        assertEq(escrow.arbiter(), makeAddr("arbiter"));
        assertEq(escrow.agent(), makeAddr("agent"));
        assertEq(escrow.treasury(), makeAddr("treasury"));
        assertEq(escrow.reviewPeriod(), 14 days);
    }

    function test_refusesAnyOtherChain() public {
        Deploy.Config memory c = _config(address(new TestUSDC()), makeAddr("arbiter"));
        vm.chainId(1);
        Deploy d = new Deploy();
        vm.expectRevert(bytes("Deploy: Arbitrum One, Arbitrum Sepolia or a local chain only"));
        d.deploy(c);
    }

    function test_refusesAUsdcAddressWithNoCode() public {
        Deploy.Config memory c = _config(makeAddr("not a token"), makeAddr("arbiter"));
        vm.chainId(421_614);
        Deploy d = new Deploy();
        vm.expectRevert(bytes("Deploy: ESCROW_USDC has no code on this chain"));
        d.deploy(c);
    }

    function test_onSepolia_acceptsAPlainTestKeyAsArbiter() public {
        Deploy.Config memory c = _config(address(new TestUSDC()), makeAddr("a single key"));
        vm.chainId(421_614);
        PantaraEscrow escrow = new Deploy().deploy(c);
        assertEq(escrow.arbiter(), makeAddr("a single key"));
    }

    function test_onArbitrumOne_refusesAnArbiterThatIsNotASafe() public {
        Deploy.Config memory c = _config(address(new TestUSDC()), makeAddr("a single key"));
        vm.chainId(42_161);
        Deploy d = new Deploy();
        vm.expectRevert(bytes("Deploy: ESCROW_ARBITER must be a Safe (a contract), not a single key"));
        d.deploy(c);
    }

    function test_testToken_isNeverDeployedToArbitrumOne() public {
        vm.chainId(42_161);
        DeployTestUSDC d = new DeployTestUSDC();
        vm.expectRevert(bytes("DeployTestUSDC: never on Arbitrum One"));
        d.run();
    }

    function test_testToken_onlyItsIssuerFreezes() public {
        TestUSDC token = new TestUSDC();
        vm.prank(makeAddr("anyone"));
        vm.expectRevert(TestUSDC.NotIssuer.selector);
        token.freeze(address(this), true);
        token.freeze(makeAddr("anyone"), true);
        assertTrue(token.frozen(makeAddr("anyone")));
    }
}
