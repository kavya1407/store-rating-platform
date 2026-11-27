import { query } from '../db/pool';
import { StoreSummary } from '../types';
import { AppError } from '../utils/errors';
import { buildOrderBy } from '../utils/sorting';

export async function listStoresForUser(
  userId: number,
  filters: {
    name?: string;
    address?: string;
    search?: string;
    sortBy?: string;
    sortOrder?: string;
  }
): Promise<StoreSummary[]> {
  const params: unknown[] = [userId];
  const conditions: string[] = [];

  if (filters.name && filters.name.trim()) {
    params.push(`%${filters.name.trim()}%`);
    conditions.push(`LOWER(s.name) LIKE LOWER($${params.length})`);
  }

  if (filters.address && filters.address.trim()) {
    params.push(`%${filters.address.trim()}%`);
    conditions.push(`LOWER(s.address) LIKE LOWER($${params.length})`);
  }

  if (filters.search && filters.search.trim()) {
    params.push(`%${filters.search.trim()}%`);
    conditions.push(
      `(LOWER(s.name) LIKE LOWER($${params.length}) OR LOWER(s.address) LIKE LOWER($${params.length}))`
    );
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const orderBy = buildOrderBy(
    filters.sortBy,
    filters.sortOrder,
    {
      name: 's.name',
      address: 's.address',
      email: 's.email',
      overallRating: 'COALESCE(AVG(r.rating), 0)',
      userRating: 'COALESCE(MAX(CASE WHEN r.user_id = $1 THEN r.rating ELSE NULL END), 0)',
      createdAt: 's.created_at',
    },
    'name'
  );

  const sql = `
    SELECT s.id, s.name, s.email, s.address, s.owner_id, s.created_at,
           AVG(r.rating) AS overall_rating,
           COUNT(r.id) AS rating_count,
           MAX(CASE WHEN r.user_id = $1 THEN r.rating ELSE NULL END) AS user_rating
    FROM stores s
    LEFT JOIN ratings r ON r.store_id = s.id
    ${whereClause}
    GROUP BY s.id, s.name, s.email, s.address, s.owner_id, s.created_at
    ORDER BY ${orderBy}
  `;

  const result = await query<{
    id: number;
    name: string;
    email: string;
    address: string;
    owner_id: number | null;
    overall_rating: string | number | null;
    rating_count: string | number;
    user_rating: number | null;
    created_at: Date;
  }>(sql, params);

  return result.rows.map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    address: row.address,
    ownerId: row.owner_id,
    overallRating:
      row.overall_rating !== null && row.overall_rating !== undefined
        ? Number(Number(row.overall_rating).toFixed(2))
        : null,
    ratingCount: Number(row.rating_count ?? 0),
    userRating: row.user_rating !== null && row.user_rating !== undefined ? Number(row.user_rating) : null,
    createdAt: new Date(row.created_at).toISOString(),
  }));
}

export async function submitOrUpdateRating(input: {
  userId: number;
  storeId: number;
  rating: number;
}): Promise<{ storeId: number; userId: number; rating: number; overallRating: number | null }> {
  const storeRes = await query<{ id: number }>('SELECT id FROM stores WHERE id = $1', [
    input.storeId,
  ]);
  if (storeRes.rows.length === 0) {
    throw new AppError('Store not found', 404);
  }

  const existing = await query<{ id: number }>(
    'SELECT id FROM ratings WHERE user_id = $1 AND store_id = $2',
    [input.userId, input.storeId]
  );

  if (existing.rows.length > 0) {
    await query(
      `UPDATE ratings
       SET rating = $1, updated_at = CURRENT_TIMESTAMP
       WHERE user_id = $2 AND store_id = $3`,
      [input.rating, input.userId, input.storeId]
    );
  } else {
    await query(
      `INSERT INTO ratings (user_id, store_id, rating)
       VALUES ($1, $2, $3)`,
      [input.userId, input.storeId, input.rating]
    );
  }

  const avgRes = await query<{ overall_rating: string | number | null }>(
    'SELECT AVG(rating) AS overall_rating FROM ratings WHERE store_id = $1',
    [input.storeId]
  );

  const rawAvg = avgRes.rows[0]?.overall_rating;
  return {
    storeId: input.storeId,
    userId: input.userId,
    rating: input.rating,
    overallRating:
      rawAvg !== null && rawAvg !== undefined ? Number(Number(rawAvg).toFixed(2)) : null,
  };
}
