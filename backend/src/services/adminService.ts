import bcrypt from 'bcryptjs';
import { query, withTransaction } from '../db/pool';
import { StoreSummary, UserPublic, UserRole } from '../types';
import { AppError } from '../utils/errors';
import { buildOrderBy } from '../utils/sorting';

export interface AdminDashboardStats {
  totalUsers: number;
  totalStores: number;
  totalRatings: number;
}

export async function getAdminDashboardStats(): Promise<AdminDashboardStats> {
  const [usersRes, storesRes, ratingsRes] = await Promise.all([
    query<{ count: string | number }>('SELECT COUNT(*) AS count FROM users'),
    query<{ count: string | number }>('SELECT COUNT(*) AS count FROM stores'),
    query<{ count: string | number }>('SELECT COUNT(*) AS count FROM ratings'),
  ]);

  return {
    totalUsers: Number(usersRes.rows[0]?.count ?? 0),
    totalStores: Number(storesRes.rows[0]?.count ?? 0),
    totalRatings: Number(ratingsRes.rows[0]?.count ?? 0),
  };
}

export async function createUserByAdmin(input: {
  name: string;
  email: string;
  password: string;
  address: string;
  role: UserRole;
}): Promise<UserPublic> {
  const existing = await query<{ id: number }>(
    'SELECT id FROM users WHERE email = $1',
    [input.email]
  );
  if (existing.rows.length > 0) {
    throw new AppError('A user with this email already exists', 409);
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const inserted = await query<{
    id: number;
    name: string;
    email: string;
    address: string;
    role: UserRole;
    created_at: Date;
  }>(
    `INSERT INTO users (name, email, password_hash, address, role)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, name, email, address, role, created_at`,
    [input.name, input.email, passwordHash, input.address, input.role]
  );

  const row = inserted.rows[0];
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    address: row.address,
    role: row.role,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

export async function createStoreByAdmin(input: {
  name: string;
  email: string;
  address: string;
  ownerId?: number | null;
  ownerPassword?: string;
}): Promise<StoreSummary> {
  return withTransaction(async (client) => {
    const existingStore = await client.query<{ id: number }>(
      'SELECT id FROM stores WHERE email = $1',
      [input.email]
    );
    if (existingStore.rows.length > 0) {
      throw new AppError('A store with this email already exists', 409);
    }

    let resolvedOwnerId: number | null = input.ownerId ?? null;

    if (resolvedOwnerId !== null) {
      const ownerRes = await client.query<{ id: number; role: UserRole }>(
        'SELECT id, role FROM users WHERE id = $1',
        [resolvedOwnerId]
      );
      if (ownerRes.rows.length === 0) {
        throw new AppError('Selected store owner does not exist', 404);
      }
      if (ownerRes.rows[0].role !== 'STORE_OWNER') {
        throw new AppError('Assigned owner must have the STORE_OWNER role', 400);
      }
    } else if (input.ownerPassword) {
      const existingUser = await client.query<{ id: number }>(
        'SELECT id FROM users WHERE email = $1',
        [input.email]
      );
      if (existingUser.rows.length > 0) {
        throw new AppError(
          'A user with this store email already exists; assign that owner or use another email',
          409
        );
      }
      const passwordHash = await bcrypt.hash(input.ownerPassword, 10);
      const createdOwner = await client.query<{ id: number }>(
        `INSERT INTO users (name, email, password_hash, address, role)
         VALUES ($1, $2, $3, $4, 'STORE_OWNER')
         RETURNING id`,
        [input.name, input.email, passwordHash, input.address]
      );
      resolvedOwnerId = createdOwner.rows[0].id;
    }

    const storeRes = await client.query<{
      id: number;
      name: string;
      email: string;
      address: string;
      owner_id: number | null;
      created_at: Date;
    }>(
      `INSERT INTO stores (name, email, address, owner_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, address, owner_id, created_at`,
      [input.name, input.email, input.address, resolvedOwnerId]
    );

    const row = storeRes.rows[0];
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      address: row.address,
      ownerId: row.owner_id,
      overallRating: null,
      ratingCount: 0,
      createdAt: new Date(row.created_at).toISOString(),
    };
  });
}

export async function listUsersByAdmin(filters: {
  name?: string;
  email?: string;
  address?: string;
  role?: string;
  sortBy?: string;
  sortOrder?: string;
}): Promise<UserPublic[]> {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filters.name && filters.name.trim()) {
    params.push(`%${filters.name.trim()}%`);
    conditions.push(`LOWER(u.name) LIKE LOWER($${params.length})`);
  }

  if (filters.email && filters.email.trim()) {
    params.push(`%${filters.email.trim()}%`);
    conditions.push(`LOWER(u.email) LIKE LOWER($${params.length})`);
  }

  if (filters.address && filters.address.trim()) {
    params.push(`%${filters.address.trim()}%`);
    conditions.push(`LOWER(u.address) LIKE LOWER($${params.length})`);
  }

  if (filters.role && filters.role.trim()) {
    const roles = filters.role
      .split(',')
      .map((r) => r.trim().toUpperCase())
      .filter((r): r is UserRole => r === 'ADMIN' || r === 'USER' || r === 'STORE_OWNER');
    if (roles.length === 1) {
      params.push(roles[0]);
      conditions.push(`u.role = $${params.length}`);
    } else if (roles.length > 1) {
      const placeholders = roles.map((r) => {
        params.push(r);
        return `$${params.length}`;
      });
      conditions.push(`u.role IN (${placeholders.join(', ')})`);
    }
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const orderBy = buildOrderBy(
    filters.sortBy,
    filters.sortOrder,
    {
      name: 'u.name',
      email: 'u.email',
      address: 'u.address',
      role: 'u.role',
      createdAt: 'u.created_at',
      rating: 'COALESCE(AVG(r.rating), 0)',
    },
    'name'
  );

  const sql = `
    SELECT u.id, u.name, u.email, u.address, u.role, u.created_at,
           MAX(s.name) AS store_name,
           AVG(r.rating) AS store_rating
    FROM users u
    LEFT JOIN stores s ON s.owner_id = u.id
    LEFT JOIN ratings r ON r.store_id = s.id
    ${whereClause}
    GROUP BY u.id, u.name, u.email, u.address, u.role, u.created_at
    ORDER BY ${orderBy}
  `;

  const result = await query<{
    id: number;
    name: string;
    email: string;
    address: string;
    role: UserRole;
    created_at: Date;
    store_name: string | null;
    store_rating: string | number | null;
  }>(sql, params);

  return result.rows.map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    address: row.address,
    role: row.role,
    createdAt: new Date(row.created_at).toISOString(),
    ...(row.role === 'STORE_OWNER'
      ? {
          storeName: row.store_name,
          storeRating:
            row.store_rating !== null && row.store_rating !== undefined
              ? Number(Number(row.store_rating).toFixed(2))
              : null,
        }
      : {}),
  }));
}

export async function getUserDetailsByAdmin(userId: number): Promise<UserPublic> {
  const result = await query<{
    id: number;
    name: string;
    email: string;
    address: string;
    role: UserRole;
    created_at: Date;
    store_name: string | null;
    store_rating: string | number | null;
  }>(
    `SELECT u.id, u.name, u.email, u.address, u.role, u.created_at,
            MAX(s.name) AS store_name,
            AVG(r.rating) AS store_rating
     FROM users u
     LEFT JOIN stores s ON s.owner_id = u.id
     LEFT JOIN ratings r ON r.store_id = s.id
     WHERE u.id = $1
     GROUP BY u.id, u.name, u.email, u.address, u.role, u.created_at`,
    [userId]
  );

  if (result.rows.length === 0) {
    throw new AppError('User not found', 404);
  }

  const row = result.rows[0];
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    address: row.address,
    role: row.role,
    createdAt: new Date(row.created_at).toISOString(),
    ...(row.role === 'STORE_OWNER'
      ? {
          storeName: row.store_name,
          storeRating:
            row.store_rating !== null && row.store_rating !== undefined
              ? Number(Number(row.store_rating).toFixed(2))
              : null,
        }
      : {}),
  };
}

export async function listStoresByAdmin(filters: {
  name?: string;
  email?: string;
  address?: string;
  role?: string;
  sortBy?: string;
  sortOrder?: string;
}): Promise<StoreSummary[]> {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filters.name && filters.name.trim()) {
    params.push(`%${filters.name.trim()}%`);
    conditions.push(`LOWER(s.name) LIKE LOWER($${params.length})`);
  }

  if (filters.email && filters.email.trim()) {
    params.push(`%${filters.email.trim()}%`);
    conditions.push(`LOWER(s.email) LIKE LOWER($${params.length})`);
  }

  if (filters.address && filters.address.trim()) {
    params.push(`%${filters.address.trim()}%`);
    conditions.push(`LOWER(s.address) LIKE LOWER($${params.length})`);
  }

  if (filters.role && filters.role.trim()) {
    const normalizedRole = filters.role.trim().toUpperCase();
    if (normalizedRole === 'STORE_OWNER') {
      conditions.push('s.owner_id IS NOT NULL');
    } else if (normalizedRole === 'UNASSIGNED') {
      conditions.push('s.owner_id IS NULL');
    } else if (normalizedRole === 'ADMIN' || normalizedRole === 'USER') {
      params.push(normalizedRole);
      conditions.push(`o.role = $${params.length}`);
    }
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const orderBy = buildOrderBy(
    filters.sortBy,
    filters.sortOrder,
    {
      name: 's.name',
      email: 's.email',
      address: 's.address',
      rating: 'COALESCE(AVG(r.rating), 0)',
      createdAt: 's.created_at',
    },
    'name'
  );

  const sql = `
    SELECT s.id, s.name, s.email, s.address, s.owner_id, s.created_at,
           o.name AS owner_name,
           AVG(r.rating) AS overall_rating,
           COUNT(r.id) AS rating_count
    FROM stores s
    LEFT JOIN users o ON o.id = s.owner_id
    LEFT JOIN ratings r ON r.store_id = s.id
    ${whereClause}
    GROUP BY s.id, s.name, s.email, s.address, s.owner_id, s.created_at, o.name
    ORDER BY ${orderBy}
  `;

  const result = await query<{
    id: number;
    name: string;
    email: string;
    address: string;
    owner_id: number | null;
    owner_name: string | null;
    overall_rating: string | number | null;
    rating_count: string | number;
    created_at: Date;
  }>(sql, params);

  return result.rows.map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    address: row.address,
    ownerId: row.owner_id,
    ownerName: row.owner_name,
    overallRating:
      row.overall_rating !== null && row.overall_rating !== undefined
        ? Number(Number(row.overall_rating).toFixed(2))
        : null,
    ratingCount: Number(row.rating_count ?? 0),
    createdAt: new Date(row.created_at).toISOString(),
  }));
}
