import bcrypt from 'bcryptjs';
import { getPool, query } from './pool';
import { runMigrations } from './migrate';

async function upsertUser(params: {
  name: string;
  email: string;
  password: string;
  address: string;
  role: 'ADMIN' | 'USER' | 'STORE_OWNER';
}): Promise<number> {
  const existing = await query<{ id: number }>(
    'SELECT id FROM users WHERE email = $1',
    [params.email.toLowerCase()]
  );
  if (existing.rows.length > 0) {
    return existing.rows[0].id;
  }

  const passwordHash = await bcrypt.hash(params.password, 10);
  const inserted = await query<{ id: number }>(
    `INSERT INTO users (name, email, password_hash, address, role)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id`,
    [params.name, params.email.toLowerCase(), passwordHash, params.address, params.role]
  );
  return inserted.rows[0].id;
}

async function upsertStore(params: {
  name: string;
  email: string;
  address: string;
  ownerId: number | null;
}): Promise<number> {
  const existing = await query<{ id: number }>(
    'SELECT id FROM stores WHERE email = $1',
    [params.email.toLowerCase()]
  );
  if (existing.rows.length > 0) {
    return existing.rows[0].id;
  }

  const inserted = await query<{ id: number }>(
    `INSERT INTO stores (name, email, address, owner_id)
     VALUES ($1, $2, $3, $4)
     RETURNING id`,
    [params.name, params.email.toLowerCase(), params.address, params.ownerId]
  );
  return inserted.rows[0].id;
}

async function upsertRating(userId: number, storeId: number, rating: number): Promise<void> {
  const existing = await query<{ id: number }>(
    'SELECT id FROM ratings WHERE user_id = $1 AND store_id = $2',
    [userId, storeId]
  );
  if (existing.rows.length > 0) {
    return;
  }
  await query(
    `INSERT INTO ratings (user_id, store_id, rating)
     VALUES ($1, $2, $3)`,
    [userId, storeId, rating]
  );
}

export async function seedDatabase(options?: { skipMigrations?: boolean }): Promise<void> {
  if (!options?.skipMigrations) {
    await runMigrations();
  }

  await upsertUser({
    name: 'System Platform Administrator',
    email: 'admin@storerating.com',
    password: 'Admin@1234',
    address: '100 Enterprise Plaza, Suite 400, San Francisco, CA 94105',
    role: 'ADMIN',
  });

  const owner1Id = await upsertUser({
    name: 'Alexander Store Owner Account',
    email: 'owner.roasters@storerating.com',
    password: 'Owner@1234',
    address: '240 Market Street, Downtown District, Seattle, WA 98101',
    role: 'STORE_OWNER',
  });

  const owner2Id = await upsertUser({
    name: 'Samantha Bookstore Owner Acct',
    email: 'owner.books@storerating.com',
    password: 'Owner@1234',
    address: '512 Elm Avenue, Arts Quarter, Portland, OR 97205',
    role: 'STORE_OWNER',
  });

  const user1Id = await upsertUser({
    name: 'Jonathan Normal Platform User',
    email: 'user@storerating.com',
    password: 'User@1234',
    address: '742 Evergreen Terrace, Oakridge, Austin, TX 78701',
    role: 'USER',
  });

  const user2Id = await upsertUser({
    name: 'Elizabeth Regular Reviewer Acct',
    email: 'elizabeth@storerating.com',
    password: 'User@1234',
    address: '890 Pinehurst Lane, Midtown, Chicago, IL 60611',
    role: 'USER',
  });

  const store1Id = await upsertStore({
    name: 'Pacific Northwest Coffee Roasters',
    email: 'contact@pnwroasters.com',
    address: '240 Market Street, Downtown District, Seattle, WA 98101',
    ownerId: owner1Id,
  });

  const store2Id = await upsertStore({
    name: 'Cascade Independent Books & Cafe',
    email: 'hello@cascadebooks.com',
    address: '512 Elm Avenue, Arts Quarter, Portland, OR 97205',
    ownerId: owner2Id,
  });

  const store3Id = await upsertStore({
    name: 'Horizon Organic Neighborhood Market',
    email: 'support@horizonmarket.com',
    address: '1800 Oak Boulevard, Westside, Denver, CO 80202',
    ownerId: null,
  });

  await upsertRating(user1Id, store1Id, 5);
  await upsertRating(user1Id, store2Id, 4);
  await upsertRating(user2Id, store1Id, 4);
  await upsertRating(user2Id, store3Id, 5);
}

if (require.main === module) {
  seedDatabase()
    .then(async () => {
      console.log('Database seeded successfully.');
      await getPool().end();
    })
    .catch(async (err) => {
      console.error('Failed to seed database:', err);
      await getPool().end();
      process.exit(1);
    });
}
