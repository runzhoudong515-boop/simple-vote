// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

/// @title SimpleVote - a yes/no vote where each address can vote once
contract SimpleVote {
    uint256 public yes;
    uint256 public no;

    // Records whether an address has already voted
    mapping(address => bool) public hasVoted;

    event Voted(address indexed voter, bool support);

    /// @notice Vote yes
    function voteYes() public {
        _vote(true);
    }

    /// @notice Vote no
    function voteNo() public {
        _vote(false);
    }

    /// @dev Shared logic: block repeat voting, update the count, emit an event
    function _vote(bool support) private {
        require(!hasVoted[msg.sender], "You have already voted");
        hasVoted[msg.sender] = true;

        if (support) {
            yes++;
        } else {
            no++;
        }

        emit Voted(msg.sender, support);
    }

    /// @notice Returns the result as (yes count, no count)
    function result() public view returns (uint256 yesCount, uint256 noCount) {
        return (yes, no);
    }
}
