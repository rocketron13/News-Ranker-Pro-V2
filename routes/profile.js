import express from 'express';
import userData from '../data/users.js';
import helpers from '../data/helpers.js';
import headlineData from '../data/headlines.js';
const router = express.Router();


router.get('/', async (req, res) => {
  try {
    if (!req.session.user) return res.redirect('login');
    const username = req.session.user.username || "Guest";
    const userId = req.session.user?.id;
    let userRank = req.session.user?.rank;

    const user = await userData.getUserById(userId);
    const rankData = await userData.getUserRank(userId);
    const mostActive = await userData.getMostActiveTopics(userId);
    const stance = await userData.getStanceDistribution(userId);
    const accuracy = await userData.getAccuracy(userId);
    const streaks = await userData.getUserStreaks(userId);
    const percentile = userData.getLeaderboardPercentile(rankData.rank, rankData.total);

    // 4) Render the profile
    return res.render('profile', {
      username,
      score: req?.session?.user?.score,
      rank: req?.session?.user?.rank,
      total: req?.session?.user?.total,
      isProfilePage: true,
      totalRatings: user.total_ratings,
      totalPlayers: rankData.total,
      percentile,
      mostActiveUniversalHealthcare: mostActive["Universal Healthcare"],
      mostActivePolice: mostActive["Police"],
      mostActiveIllegalImmigration: mostActive["Illegal Immigration"],
      stance,
      accuracy,
      streaks,
      currentStreak: req?.session?.user?.currentStreak,
      bestGuessStreak: user?.best_streak
    });
  } catch (e) {
    console.log(`ERROR: ${e.message}`)
    return res.status(500).render('error', {
      error: e.message || String(e),
      status: 500,
      score: req?.session?.score,
      rank: req?.session?.rank,
      currentStreak: req?.session?.user?.currentStreak
    });
  }
});


router.get('/topic', async (req, res) => {
  try {
    if (!req.session.user) return res.redirect('login');
    const username = req.session.user.username || "Guest";
    const currentUserId = req.session.user?.id;
    let userRank = req.session.user?.rank;
    
    // 1) Get topicId from button pressed
    const topicId = helpers.checkId(req.body.topicId);

    // 2) Fetch the user from Supabase
    const user = await userData.getUserById(currentUserId);
    
    // 3) Get the number of headlines ranked for this topic by the user
    const num = await userData.getNumHeadlinesRankedForTopic(currentUserId, topicId);

    // 4) TODO

    // 4) Render the profile
    return res.render('profile', {
      username,
      score: req?.session?.user?.score,
      rank: req?.session?.user?.rank,
      total: req?.session?.user?.total,
      isProfilePage: true,
      totalRatings: user.total_ratings,
      numHeadlinesRanked: num,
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
