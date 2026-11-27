import { createApp } from './app';
import { env } from './config/env';
import { runMigrations } from './db/migrate';
import { getPool } from './db/pool';
import { seedDatabase } from './db/seed';

async function startServer(): Promise<void> {
  try {
    await runMigrations();
    if (process.env.AUTO_SEED === 'true') {
      await seedDatabase();
    }

    const app = createApp();
    app.listen(env.port, () => {
      console.log(`Server listening on http://localhost:${env.port}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    await getPool().end();
    process.exit(1);
  }
}

startServer();
