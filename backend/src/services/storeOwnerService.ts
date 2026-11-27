import { query } from '../db/pool';
import { StoreRatingEntry } from '../types';
import { buildOrderBy } from '../utils/sorting';

export interface StoreOwnerDashboard {
  store: {
    id: number;
    name: string;
    email: string;
    address: string;
  } | null;
  averageRating: number | null;
  totalRatings: number;
  ratings: StoreRatingEntry[];
}

export async function getStoreOwnerDashboard(
  ownerId: number,
  filters: {
    sortBy?: string;
    sortOrder?: string;
  }
): Promise<StoreOwnerDashboard> {
  const storeRes = await query<{
    id: number;
    name: string;
    email: string;
    address: string;
  }>(
    `SELECT id, name, email, address
     FROM stores
     WHERE owner_id = $1
     ORDER BY id ASC`,
    [ownerId]
  );

  if (storeRes.rows.length === 0) {
    return {
      store: null,
      averageRating: null,
      totalRatings: 0,
      ratings: [],
    };
  }

  const storeIds = storeRes.rows.map((s) => s.id);
  const placeholders = storeIds.map((_, idx) => `$${idx + 1}`).join(', ');

  const statsRes = await query<{
    avg_rating: string | number | null;
    total_ratings: string | number;
  }>(
    `SELECT AVG(rating) AS avg_rating, COUNT(*) AS total_ratings
     FROM ratings
     WHERE store_id IN (${placeholders})`,
    storeIds
  );

  const orderBy = buildOrderBy(
    filters.sortBy,
    filters.sortOrder,
    {
      name: 'u.name',
      email: 'u.email',
      address: 'u.address',
      rating: 'r.rating',
      updatedAt: 'r.updated_at',
    },
    'updatedAt'
  );

  const ratingsRes = await query<{
    rating_id: number;
    user_id: number;
    user_name: string;
    user_email: string;
    user_address: string;
    rating: number;
    updated_at: Date;
  }>(
    `SELECT r.id AS rating_id,
            u.id AS user_id,
            u.name AS user_name,
            u.email AS user_email,
            u.address AS user_address,
            r.rating,
            r.updated_at
     FROM ratings r
     INNER JOIN users u ON u.id = r.user_id
     WHERE r.store_id IN (${placeholders})
     ORDER BY ${orderBy}`,
    storeIds
  );

  const avgRaw = statsRes.rows[0]?.avg_rating;

  return {
    store: storeRes.rows[0],
    averageRating:
      avgRaw !== null && avgRaw !== undefined ? Number(Number(avgRaw).toFixed(2)) : null,
    totalRatings: Number(statsRes.rows[0]?.total_ratings ?? 0),
    ratings: ratingsRes.rows.map((row) => ({
      ratingId: row.rating_id,
      userId: row.user_id,
      userName: row.user_name,
      userEmail: row.user_email,
      userAddress: row.user_address,
      rating: Number(row.rating),
      updatedAt: new Date(row.updated_at).toISOString(),
    })),
  };
}
