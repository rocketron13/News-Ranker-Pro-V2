import { sb } from '../config/supabaseClient.js';
import helpers from './helpers.js';

async function registerUser(email, password, username, firstName, lastName) {
  // 1) Check that 'username' is available
  const { data: existing, error: usernameError } = await sb
    .from('players')
    .select('id')
    .filter('username', 'ilike', username)
    .limit(1);

  if (usernameError) throw usernameError;
  if (existing && existing.length > 0) {
    throw new Error(`Username already taken.`);
  }

  // 2) Sign up via Supabase Auth (this enforces email uniqueness)
  try {
    const user = await signUp(email, password);
    // 3) Create a player table entry
    const player = await createPlayerForUser(user.id, username, email, firstName, lastName);

    return {user, player};
  } catch (e) {
    console.log("Error in signup: " + e.message);
    throw new Error("Error signing up: " + e.message);
  }
}



async function signUp(email, password) {
  // Validate input
  email = helpers.checkEmail(email);
  password = helpers.checkPassword(password);
  // Submit API request
  const {data, error} = await sb.auth.signUp({
    email: email,
    password: password
  });

  if (error) {
    throw new Error("Sign-up Error: " + error.message);
  } else {
    return data.user;
  }
}



async function login(email, password) {
  // Validate input
  email = helpers.checkEmail(email);
  password = helpers.checkPassword(password);
  // Submit API request
  const {data, error} = await sb.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    throw new Error("Sign-in Error: " + error.message);
  } else {
    return data.session;
  }
}



async function createPlayerForUser(userId, username, email, firstName, lastName) {
  // Validate input
  userId = helpers.checkId(userId);
  username = helpers.checkUsername(username);
  email = helpers.checkEmail(email);
  firstName = helpers.checkName(firstName);
  lastName = helpers.checkName(lastName);
  // Submit API request
  const {data, error} = await sb.from('players').insert({
    id: userId,
    username,
    email,
    first_name: firstName,
    last_name: lastName
  })
  .select();

  if (error) {
    throw new Error("Create Player Error: " + error.message);
  } else {
    return data[0];
  }

}


async function getUserById(id) {
  id = helpers.checkId(id);
  const { data: player, error: playerError } = await sb
    .from('players')
    .select('*')
    .eq('id', id)
    .single();

  if (playerError) {
    throw new Error(playerError);
  }
  return player;
}


async function getAllUsers() {
  const { data: players, error } = await sb
    .from('players')
    .select('*');

    if (error) throw error;

    return players
}



async function getUserRank(userId) {
  userId = helpers.checkId(userId);

  // 1) Fetch the user's score
  const {data: userData, error: userError} = await sb
    .from('players')
    .select('score')
    .eq('id', userId)
    .single();

  if (userError) throw new Error('Error fetching user score: ' + userError);
  const userScore = userData?.score;
  if (userScore === undefined || userScore === null) throw new Error('User does not have a score.');

  // 2) Count how many players have a higher score
  const {count: higherCount, error: countError} = await sb
    .from('players')
    .select('id', {count: 'exact', head: true})
    .gt('score', userScore);

  if (countError) throw new Error('Error counting higher scores: ' + countError);

  // 3) Count total players
  const {count: totalCount, error: totalError} = await sb
    .from('players')
    .select('id', {count: 'exact', head: true});

  if (totalError) throw new Error('Error counting total players: ' + totalError);

  // 4) Calculate rank (higherCount + 1)
  const rank = higherCount + 1;

  return {rank, total: totalCount};
}

async function updateUserScore(userId, scoreChange) {
  userId = helpers.checkId(userId);

  // Fetch the user record from the DB
  const { data: player, error: fetchError } = await sb
    .from('players')
    .select('*')
    .eq('id', userId)
    .single();
  if (fetchError) throw fetchError;

  console.log('updatedUserScore:',player)

  // Calculate their new score and total ratings
  const newScore = (player?.score || 0) + scoreChange;
  const newTotalRatings = (player?.total_ratings || 0) + 1;

  // Update the player in the DB
  const { data: updatedPlayer, error: updateError } = await sb
    .from('players')
    .update({ 
      score: newScore,
      total_ratings: newTotalRatings
    })
    .eq('id', userId)
    .select('*')
    .single();

  if (updateError) throw updateError;

  return await updatedPlayer;
}


async function getTopPlayers(limit) {

  // Fetch the top 'limit' players from supabase
  const {data: players, error} = await sb
    .from('players')
    .select('*')
    .order('score', {ascending: false})
    .limit(limit);

  if (error) throw error;
  return players;
}


async function getNumHeadlinesRankedForTopic(userId, topicId) {
  // 1) Validate input
  userId = helpers.checkId(userId);
  topicId = helpers.checkId(topicId);

  // 2) Call Supabase
  const {count, error} = await sb
    .from('ratings')
    .select('id', {count: 'exact', head: true})
    .eq('user_id', userId)
    .eq('topic_id', topicId);

  if (error) throw new Error(`Error counting user topic ratings: ${error.message}`);

  return count;
}


async function getMostActiveTopics(userId) {
  // Map topic_id -> topic name
  const topicMap = {
    "04da5c81-c8e4-4f89-b2d9-545d5101c9b7": "Universal Healthcare",
    "6accd6ce-107a-4e17-aa7f-9936a49ab4d1": "Illegal Immigration",
    "db8309b3-62ed-4a48-8cf6-f6d3703da23c": "Police"
  };

  userId = helpers.checkId(userId);
  
  // 1) Call Supabase and get all topics ranked by this user
  const { data, error } = await sb
    .from('ratings')
    .select('topic_id')
    .eq('user_id', userId);
  
  if (error) throw new Error(`Error fetching most active topics: ${error.message}`);

  // 2) Count how many of each topic_id the user ranked
  const rankings = data.reduce((accumulator, row) => {
    const t = row.topic_id;
    accumulator[t] = (accumulator[t] || 0) + 1;
    return accumulator;
  }, {});

  console.log("RANKINGS")
  console.log(rankings);

  // 3) Return an object with the formate specified in the return
  let res = {
    "Universal Healthcare": 0,
    "Illegal Immigration": 0,
    "Police": 0
  };
  for (const [topicId, value] of Object.entries(rankings)) {
    res[topicMap[topicId]] = value;
  }

  console.log("RES")
  console.log(res)
  return res; // data = [{topic_id, count}, ...]
}


async function getRatingsPerDay(userId) {
  userId = helpers.checkId(userId);

  const {data, error} = await sb
    .from('ratings')
    .select('created_at')
    .eq('user_id', userId);

  if (error) throw new Error(`Error fetching ratings per day: ${error.message}`);
  
  // Group each entry by data
  const counts = {};
  for (const rating of data) {
    const day = rating.created_at.split('T')[0];
    counts[day] = (counts[day] || 0) + 1;
  }
  return counts; // counts = {'2025-11-15': 12, '2025-11-16': 10, ...}
}


async function getStanceDistribution(userId) {
  userId = helpers.checkId(userId);

  // 1) Fetch all the stances chosen by this user
  const {data, error} = await sb
    .from('ratings')
    .select('stance_chosen')
    .eq('user_id', userId);

  if (error) throw new Error(`Error fetching stance distribution: ${error.message}`);
  if (!data || data.length === 0) return [];
  
  // 2) Count the stances
  const counts = {
    'strongly_anti': 0,
    'moderately_anti': 0,
    'neutral': 0,
    'moderately_pro': 0,
    'strongly_pro': 0
  };
  for (const obj of data) {
    // Ex. obj = {stance_chose: "moderately_anti"}
    const stance_chosen = Object.values(obj)[0];
    counts[stance_chosen]++;
  }

  // 3) Get the percentages for each stance
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  // Return = [{stance: "strongly_pro", count: 10, percent: 30}, ...]
  const res = Object.entries(counts)
    .map(([stance, count]) => ({
      stance,
      count,
      percent: Math.round((count / total) * 100)
    }))
    .sort((a, b) => b.count - a.count);

  return res;
}



async function getAccuracy(userId) {
  userId = helpers.checkId(userId);

  const {data, error} = await sb
    .from('players')
    .select('correct_ratings, total_ratings')
    .eq('id', userId)
    .single();

  if (error) throw new Error(`Error fetching accuracy: ${error.message}`);
  
  const {correct_ratings, total_ratings} = data;

  if (!total_ratings || total_ratings === 0) {
    return {accuracy: 0, correct: 0, total: 0};
  }
  return {
    accuracy: Math.round((correct_ratings / total_ratings) * 100),
    correct: correct_ratings,
    total: total_ratings
  };
}



async function getUserStreaks(userId) {
  userId = helpers.checkId(userId);

  const {data, error} = await sb
    .from('ratings')
    .select('created_at')
    .eq('user_id', userId)
    .order('created_at', {ascending: true});

  if (error) throw new Error(`Error getting streak data: ${error.message}`);
  if (data.length === 0) return {current: 0, longest: 0};
  
  // Get the unique days
  const days = [...new Set(data.map(rating => rating.created_at.split("T")[0]))];
  let longest = 1;
  let currentStreak = 1;

  for (let i = 1; i < days.length; i++) {
    const previousDate = new Date(days[i - 1]);
    const currentDate = new Date(days[i]);
    const diffDays = (currentDate - previousDate) / (1000 * 60 * 60 * 24);
    if (diffDays === 1) {
      currentStreak++;
      longest = Math.max(longest, currentStreak);
    } else {
      // Reset the streak
      currentStreak = 1;
    }
  }

  // Check if the user's streak ended today
  const lastDay = new Date(days[days.length - 1]);
  const today = new Date();
  const diff = (today - lastDay) / (1000 * 60 *60 *24);
  if (diff > 1) currentStreak = 0;
  return {current: currentStreak, longest};
}


function getLeaderboardPercentile(rank, total) {
  if (!rank || !total) return 0;
  // Ex. rank 10 out of 100 = top 10%
  return Math.round((1 - rank / total) * 100);
}




export default {
  registerUser,
  login,
  getUserById,
  getAllUsers,
  getUserRank,
  updateUserScore,
  getTopPlayers,
  getNumHeadlinesRankedForTopic,
  getMostActiveTopics,
  getRatingsPerDay,
  getStanceDistribution,
  getAccuracy,
  getUserStreaks,
  getLeaderboardPercentile
}