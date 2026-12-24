import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { DEMO_USER, seedDemoUser } from './seed.js';

let server;

async function startServer() {
  try {
    const dbInfo = await connectDatabase();
    if (dbInfo.usingMemoryDb) {
      console.log('[DB] Running with in-memory MongoDB (development mode). Data resets on restart.');
      const { seeded } = await seedDemoUser();
      if (seeded) {
        console.log(`[DB] Seeded demo account -> ${DEMO_USER.email} / ${DEMO_USER.password}`);
      }
    } else {
      console.log(`[DB] Connected to MongoDB (${dbInfo.uri})`);
    }

    const app = createApp();
    server = app.listen(env.port, () => {
      console.log(`[API] SpendWise server listening on http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error('[Startup] Failed to start server:', err);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`\n[Shutdown] Received ${signal}. Closing server gracefully...`);
  if (server) {
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 5000).unref();
  } else {
    await disconnectDatabase();
    process.exit(0);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
