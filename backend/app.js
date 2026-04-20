const express = require('express');
const cors = require('cors');
const session = require('express-session');
const passport = require('passport');
const helmet = require('helmet');

const env = require('./config/env');
const { initPassport } = require('./config/passport');
const { errorHandler } = require('./middleware/errorHandler');
const { requestLogger } = require('./middleware/requestLogger');
const { requireAuth } = require('./middleware/auth');
const { apiGeneral, uploadAndParse, publicLookup } = require('./middleware/rateLimits');
const { health } = require('./controllers/healthController');

const graphRoutes = require('./routes/graph');
const packageRoutes = require('./routes/package');
const parsePackageJsonRoutes = require('./routes/parsePackageJson');
const authRoutes = require('./routes/auth');
const vulnerabilityRoutes = require('./routes/vulnerability');
const historyRoutes = require('./routes/history');
const scanSaveRoutes = require('./routes/scanSave');
const projectRoutes = require('./routes/projectRoutes');
const scanRoutes = require('./routes/scanRoutes');
const dependencyRoutes = require('./routes/dependencyRoutes');
const analysisRoutes = require('./routes/analysisRoutes');

function createApp() {
  const app = express();

  if (env.isProduction) {
    app.set('trust proxy', 1);
  }

  // Security headers (helmet) — apply before routes
  app.use(
    helmet({
      // Allow inline scripts for the React SPA in dev; tighten in production
      contentSecurityPolicy: env.isProduction
        ? undefined
        : false,
    })
  );

  app.use(
    cors({
      origin: env.isProduction ? env.FRONTEND_URL : env.FRONTEND_URL || true,
      credentials: true,
    })
  );

  app.use(express.json({ limit: '12mb' }));
  app.use(requestLogger);

  // S5 FIX: Use connect-mongo in production to avoid MemoryStore leaks
  let sessionStore;
  if (env.isProduction) {
    try {
      const MongoStore = require('connect-mongo');
      sessionStore = MongoStore.create({
        mongoUrl: env.MONGODB_URI,
        collectionName: 'sessions',
        ttl: 24 * 60 * 60, // 1 day
      });
    } catch {
      console.warn('[app] connect-mongo not installed — using MemoryStore. Run: npm install connect-mongo');
    }
  }

  app.use(
    session({
      store: sessionStore || undefined,
      secret: env.SESSION_SECRET,
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: env.isProduction,
      },
    })
  );

  initPassport();
  app.use(passport.initialize());
  app.use(passport.session());

  app.get('/api/health', health);

  app.use('/api/auth', authRoutes);
  app.use('/api/projects', apiGeneral, requireAuth, projectRoutes);
  app.use('/api/scans', uploadAndParse, requireAuth, scanRoutes);
  app.use('/api/parse-package-json', uploadAndParse, requireAuth, parsePackageJsonRoutes);
  app.use('/api/graphs', apiGeneral, requireAuth, graphRoutes);
  app.use('/api/history', apiGeneral, requireAuth, historyRoutes);
  app.use('/api/scan', apiGeneral, requireAuth, scanSaveRoutes);
  app.use('/api/dependencies', apiGeneral, requireAuth, dependencyRoutes);
  app.use('/api/analysis', apiGeneral, requireAuth, analysisRoutes);
  app.use('/api/package', publicLookup, packageRoutes);
  app.use('/api/vulnerabilities', publicLookup, vulnerabilityRoutes);

  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
