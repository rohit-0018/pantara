// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

import {Script, console} from "forge-std/Script.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {PantaraEscrow} from "../src/PantaraEscrow.sol";

/// Deploys the escrow. Every address comes from the environment; nothing is defaulted, so a wrong chain or a
/// missing Safe fails here rather than on a deployed contract that cannot be changed.
///   ESCROW_USDC      Circle's native USDC on the target chain
///   ESCROW_ARBITER   the Safe multisig that decides disputes
///   ESCROW_AGENT  Pantara's server key (address only; the key stays on the server)
///   ESCROW_TREASURY  where fees go
///   ESCROW_REVIEW_DAYS  optional, 14 by default
contract Deploy is Script {
    uint256 internal constant ARBITRUM_ONE = 42_161;
    uint256 internal constant ARBITRUM_SEPOLIA = 421_614;
    uint256 internal constant LOCAL = 31_337;

    struct Config {
        address usdc;
        address arbiter;
        address agent;
        address treasury;
        uint64 reviewDays;
    }

    function run() external returns (PantaraEscrow) {
        return deploy(
            Config({
                usdc: vm.envAddress("ESCROW_USDC"),
                arbiter: vm.envAddress("ESCROW_ARBITER"),
                agent: vm.envAddress("ESCROW_AGENT"),
                treasury: vm.envAddress("ESCROW_TREASURY"),
                reviewDays: uint64(vm.envOr("ESCROW_REVIEW_DAYS", uint256(14)))
            })
        );
    }

    function deploy(Config memory c) public returns (PantaraEscrow escrow) {
        if (block.chainid != ARBITRUM_ONE && block.chainid != ARBITRUM_SEPOLIA && block.chainid != LOCAL) {
            revert("Deploy: Arbitrum One, Arbitrum Sepolia or a local chain only");
        }
        if (block.chainid != LOCAL) {
            require(c.usdc.code.length > 0, "Deploy: ESCROW_USDC has no code on this chain");
        }
        // a plain test key may decide disputes on Sepolia, so the whole flow can be run by one person; never on mainnet
        if (block.chainid == ARBITRUM_ONE) {
            require(c.arbiter.code.length > 0, "Deploy: ESCROW_ARBITER must be a Safe (a contract), not a single key");
        }

        vm.startBroadcast();
        escrow = new PantaraEscrow(IERC20(c.usdc), c.arbiter, c.agent, c.treasury, c.reviewDays * 1 days);
        vm.stopBroadcast();

        console.log("PantaraEscrow", address(escrow));
        console.log("chain", block.chainid);
    }
}
