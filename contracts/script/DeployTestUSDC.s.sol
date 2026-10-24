// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

import {Script, console} from "forge-std/Script.sol";
import {TestUSDC} from "../src/testnet/TestUSDC.sol";

/// Deploys Pantara Test USDC (tUSDC) for a testnet run. Refuses Arbitrum One, where the escrow uses Circle's USDC.
contract DeployTestUSDC is Script {
    function run() external returns (TestUSDC token) {
        require(block.chainid != 42_161, "DeployTestUSDC: never on Arbitrum One");
        vm.startBroadcast();
        token = new TestUSDC();
        vm.stopBroadcast();
        console.log("TestUSDC", address(token));
    }
}
