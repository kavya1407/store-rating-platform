import fs from 'fs';
import path from 'path';
import { getPool, query } from './pool';

export async function runMigrations(): Promise<void> {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf-8');
  await query(sql);
}

if (require.main === module) {
  runMigrations()
    .then(async () => {
      console.log('Database migrations applied successfully.');
      await getPool().end();
    })
    .catch(async (err) => {
      console.error('Failed to run migrations:', err);
      await getPool().end();
      process.exit(1);
    });
}
