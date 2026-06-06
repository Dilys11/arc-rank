// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract ArcRank {
    struct Player {
        address wallet;
        uint256 xp;
        uint256 rank;
        uint256 lastClaim;
        uint256 joinedAt;
    }

    mapping(address => Player) public players;
    address[] public playerList;
    mapping(address => bool) public registered;
    uint256 public totalPlayers;
    address public owner;

    uint256 public constant DAILY_XP = 10;
    uint256 public constant CLAIM_COOLDOWN = 1 days;

    event Joined(address indexed player);
    event XPEarned(address indexed player, uint256 amount, string reason);
    event DailyClaimed(address indexed player, uint256 xp);

    constructor() { owner = msg.sender; }

    function join() external {
        require(!registered[msg.sender], "Already joined");
        registered[msg.sender] = true;
        players[msg.sender] = Player(msg.sender, 0, 0, 0, block.timestamp);
        playerList.push(msg.sender);
        totalPlayers++;
        emit Joined(msg.sender);
    }

    function claimDailyXP() external {
        require(registered[msg.sender], "Not registered");
        require(block.timestamp >= players[msg.sender].lastClaim + CLAIM_COOLDOWN, "Already claimed today");
        players[msg.sender].lastClaim = block.timestamp;
        players[msg.sender].xp += DAILY_XP;
        emit DailyClaimed(msg.sender, DAILY_XP);
    }

    function addXP(address user, uint256 amount, string calldata reason) external {
        require(msg.sender == owner, "Not owner");
        require(registered[user], "Not registered");
        players[user].xp += amount;
        emit XPEarned(user, amount, reason);
    }

    function getLevel(uint256 xp) public pure returns (string memory) {
        if (xp >= 10000) return "Arc God";
        if (xp >= 5000)  return "Legend";
        if (xp >= 2000)  return "Veteran";
        if (xp >= 500)   return "Builder";
        if (xp >= 100)   return "Explorer";
        return "Newbie";
    }

    function getStats(address user) external view returns (
        uint256 xp, string memory level, uint256 canClaimAt, bool canClaim
    ) {
        Player memory p = players[user];
        uint256 nextClaim = p.lastClaim + CLAIM_COOLDOWN;
        return (p.xp, getLevel(p.xp), nextClaim, block.timestamp >= nextClaim);
    }

    function getLeaderboard(uint256 count) external view returns (Player[] memory) {
        uint256 total = playerList.length;
        uint256 n = count > total ? total : count;
        Player[] memory sorted = new Player[](total);
        for (uint256 i = 0; i < total; i++) sorted[i] = players[playerList[i]];
        for (uint256 i = 0; i < n; i++) {
            for (uint256 j = i + 1; j < total; j++) {
                if (sorted[j].xp > sorted[i].xp) {
                    Player memory tmp = sorted[i];
                    sorted[i] = sorted[j];
                    sorted[j] = tmp;
                }
            }
        }
        Player[] memory result = new Player[](n);
        for (uint256 i = 0; i < n; i++) result[i] = sorted[i];
        return result;
    }
}
