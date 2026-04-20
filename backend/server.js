const http = require('http');
const { Server } = require('socket.io');
const { createApp } = require('./app');
const env = require('./config/env');
const connectDB = require('./config/db');
const { attachScanNamespace } = require('./socket/scanNamespace');
const ScanManager = require('./services/scanning/manager/ScanManager');

function socketCorsOrigin() {
  const u = env.FRONTEND_URL && String(env.FRONTEND_URL).trim();
  if (u) return u;
  return ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:3000', 'http://127.0.0.1:3000'];
}

async function main() {
  // S6 FIX: Treat MongoDB failure as fatal in production; warn loudly in dev.
  const dbResult = await connectDB().catch((error) => {
    console.error('[server] MongoDB connection failed:', error.message);
    return null;
  });

  if (!dbResult) {
    if (env.isProduction) {
      console.error('[server] FATAL: Cannot start without database in production.');
      process.exit(1);
    } else {
      console.warn(
        '[server] WARNING: Starting without database connection.\n' +
        '         All write operations will fail. Start MongoDB with:\n' +
        '         docker compose up -d    OR    mongod --dbpath ./data\n'
      );
    }
  }

  const app = createApp();
  const port = env.PORT || 5000;

  const httpServer = http.createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: socketCorsOrigin(),
      credentials: true,
      methods: ['GET', 'POST'],
    },
  });

  attachScanNamespace(io);
  const scanManager = new ScanManager(io);
  app.set('scanManager', scanManager);

  httpServer.listen(port, () => {
    console.log(`[server] Running on port ${port}`);
    console.log(`[server] API: http://localhost:${port}/api`);
    console.log(`[server] Socket.IO namespace /scan`);
    if (dbResult) {
      console.log(`[server] MongoDB: connected`);
    } else {
      console.warn(`[server] MongoDB: NOT connected — data persistence is disabled`);
    }
  });

  // Graceful shutdown
  process.on('SIGTERM', () => {
    console.log('[server] SIGTERM received, shutting down gracefully...');
    httpServer.close(() => {
      console.log('[server] HTTP server closed');
      process.exit(0);
    });
  });
}

main();
