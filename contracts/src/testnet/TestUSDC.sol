// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// A testnet stand-in for USDC as the escrow meets it: 6 decimals, and an issuer that can freeze an address (Circle's
/// blacklist). Anyone may mint, as from a faucet; only the deployer may freeze. Never deployed to Arbitrum One.
contract TestUSDC is ERC20 {
    address public immutable issuer;
    mapping(address => bool) public frozen;

    error Frozen(address account);
    error NotIssuer();

    constructor() ERC20("Pantara Test USDC", "tUSDC") {
        issuer = msg.sender;
    }

    function decimals() public pure override returns (uint8) {
        return 6;
    }

    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }

    function freeze(address account, bool on) external {
        if (msg.sender != issuer) revert NotIssuer();
        frozen[account] = on;
    }

    function _update(address from, address to, uint256 value) internal override {
        if (frozen[from]) revert Frozen(from);
        if (frozen[to]) revert Frozen(to);
        super._update(from, to, value);
    }
}
