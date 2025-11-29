import { static as staticDir } from 'express';
import path from 'path';
import userRoutes from './users.js';
import mainRoutes from './main.js';
import headlinesRoutes from './headlines.js';
import leaderboardRoutes from './leaderboards.js';
import profileRoutes from './profile.js';

const constructorMethod = (app) => {
  // Serve static files
  app.use('/public', staticDir(path.resolve('public')));

  // API routes
  app.use('/', userRoutes);
  app.use('/main', mainRoutes);
  app.use('/headlines', headlinesRoutes);
  app.use('/leaderboard', leaderboardRoutes);
  app.use('/profile', profileRoutes);

  // Catch-all route
  app.use('*', (req, res) => res.redirect('/login'));
};

export default constructorMethod;
