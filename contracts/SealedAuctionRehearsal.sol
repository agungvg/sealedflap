// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title SealedAuctionRehearsal
/// @notice BSC TESTNET (chain 97) rehearsal of SealedFlap's commit -> reveal
///         -> finalize flow. Rehearsal only: no token, no launch, deposits
///         are fully withdrawable after finalize. Mainnet settlement in the
///         SealedFlap build remains SIMULATED_SETTLEMENT_NOT_ONCHAIN.
/// @dev Commitment = keccak256(abi.encode(bidder, amountWei, limitPrice, salt)).
///      Amount + limit price stay hidden during the commit window; only the
///      hash is public. Commit-reveal is not ZK: reveals are public.
contract SealedAuctionRehearsal {
    address public immutable owner;
    uint256 public immutable commitDeadline;
    uint256 public immutable revealDeadline;
    bool public finalized;
    uint256 public clearingPrice; // set at finalize (rehearsal value)

    mapping(address => bytes32) public commitments;
    mapping(address => uint256) public revealedAmount;
    mapping(address => uint256) public revealedLimit;
    address[] public bidders;

    event Committed(address indexed bidder, bytes32 commitment);
    event Revealed(address indexed bidder, uint256 amountWei, uint256 limitPrice);
    event Finalized(uint256 clearingPrice, uint256 bidderCount);
    event Withdrawn(address indexed bidder, uint256 amountWei);

    constructor(uint256 commitWindowSeconds, uint256 revealWindowSeconds) {
        owner = msg.sender;
        commitDeadline = block.timestamp + commitWindowSeconds;
        revealDeadline = commitDeadline + revealWindowSeconds;
    }

    function commit(bytes32 commitment) external {
        require(block.timestamp <= commitDeadline, "commit closed");
        require(commitments[msg.sender] == bytes32(0), "already committed");
        require(commitment != bytes32(0), "empty commitment");
        commitments[msg.sender] = commitment;
        bidders.push(msg.sender);
        emit Committed(msg.sender, commitment);
    }

    function reveal(uint256 limitPrice, bytes32 salt) external payable {
        require(block.timestamp > commitDeadline, "reveal not open");
        require(block.timestamp <= revealDeadline, "reveal closed");
        require(msg.value > 0, "no deposit");
        require(revealedAmount[msg.sender] == 0, "already revealed");
        bytes32 expected = keccak256(abi.encode(msg.sender, msg.value, limitPrice, salt));
        require(expected == commitments[msg.sender], "commitment mismatch");
        revealedAmount[msg.sender] = msg.value;
        revealedLimit[msg.sender] = limitPrice;
        emit Revealed(msg.sender, msg.value, limitPrice);
    }

    /// @notice Owner records the uniform clearing price computed off-chain by
    ///         SealedFlap's tested clearing engine (cap + pro-rata).
    function finalize(uint256 price) external {
        require(msg.sender == owner, "only owner");
        require(block.timestamp > revealDeadline, "reveal still open");
        require(!finalized, "already finalized");
        finalized = true;
        clearingPrice = price;
        emit Finalized(price, bidders.length);
    }

    /// @notice Rehearsal deposits return in full; no token is sold here.
    function withdraw() external {
        require(finalized, "not finalized");
        uint256 amount = revealedAmount[msg.sender];
        require(amount > 0, "nothing to withdraw");
        revealedAmount[msg.sender] = 0;
        (bool ok, ) = msg.sender.call{value: amount}("");
        require(ok, "transfer failed");
        emit Withdrawn(msg.sender, amount);
    }

    function bidderCount() external view returns (uint256) {
        return bidders.length;
    }
}
