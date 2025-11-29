import express from 'express';
import userData from '../data/users.js';
const router = express.Router();


router.get('/', async (req, res) => {
  try {
    const username = req.session.user.username || "Guest";
    const currentUserId = req.session.user?.id;
    let userRank = req.session.user?.rank;

    // 1) Fetch the top 10 leaders from the backend
    const topPlayers = await userData.getTopPlayers(10);

    let isCurrentUserInTop10 = false;

    // 2) Check if current user is in top 10
    if (currentUserId) {
        isCurrentUserInTop10 = topPlayers.some(player => player.id === currentUserId);
    }
    
    // 3) Compute the array of top players that'll highlight the current user
    const topPlayersWithHiglight = topPlayers.map((player, index) => ({
        ...player,
        rank: index + 1,
        highlight: (currentUserId) ? (player.id === currentUserId) : false
    }));

    // 4) Render the leaderboard
    return res.render('leaderboard', {
      username,
      score: req?.session?.user?.score,
      rank: req?.session?.user?.rank,
      total: req?.session?.user?.total,
      topPlayers: topPlayersWithHiglight,
      isCurrentUserInTop10,
      isLeaderboardsPage: true,
      currentStreak: req?.session?.user?.currentStreak
    });
  } catch (e) {
    return res.status(500).render('error', {
      error: e.message || String(e),
      status: 500,
      score: req?.session?.score,
      rank: req?.session?.rank,
      currentStreak: req?.session?.user?.currentStreak
    });
  }
});

export default router;
