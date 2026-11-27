import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';
import { query } from '../db/pool';
import { AuthTokenPayload, UserPublic, UserRole } from '../types';
import { AppError } from '../utils/errors';

interface UserDbRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  address: string;
  role: UserRole;
  created_at: Date;
}

function signToken(payload: AuthTokenPayload): string {
  const options: SignOptions = {
    expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'],
  };
  return jwt.sign(payload, env.jwtSecret, options);
}

export async function registerNormalUser(input: {
  name: string;
  email: string;
  address: string;
  password: string;
}): Promise<{ token: string; user: UserPublic }> {
  const existing = await query<{ id: number }>(
    'SELECT id FROM users WHERE email = $1',
    [input.email]
  );
  if (existing.rows.length > 0) {
    throw new AppError('An account with this email already exists', 409);
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const result = await query<UserDbRow>(
    `INSERT INTO users (name, email, password_hash, address, role)
     VALUES ($1, $2, $3, $4, 'USER')
     RETURNING id, name, email, password_hash, address, role, created_at`,
    [input.name, input.email, passwordHash, input.address]
  );

  const user = result.rows[0];
  const token = signToken({
    userId: user.id,
    email: user.email,
    role: user.role,
  });

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      address: user.address,
      role: user.role,
      createdAt: new Date(user.created_at).toISOString(),
    },
  };
}

export async function loginUser(input: {
  email: string;
  password: string;
}): Promise<{ token: string; user: UserPublic }> {
  const result = await query<UserDbRow>(
    `SELECT id, name, email, password_hash, address, role, created_at
     FROM users
     WHERE email = $1`,
    [input.email]
  );

  if (result.rows.length === 0) {
    throw new AppError('Invalid email or password', 401);
  }

  const user = result.rows[0];
  const isPasswordValid = await bcrypt.compare(input.password, user.password_hash);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password', 401);
  }

  const token = signToken({
    userId: user.id,
    email: user.email,
    role: user.role,
  });

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      address: user.address,
      role: user.role,
      createdAt: new Date(user.created_at).toISOString(),
    },
  };
}

export async function getUserProfile(userId: number): Promise<UserPublic> {
  const result = await query<
    UserDbRow & { store_name: string | null; store_rating: string | number | null }
  >(
    `SELECT u.id, u.name, u.email, u.address, u.role, u.created_at,
            s.name AS store_name,
            AVG(r.rating) AS store_rating
     FROM users u
     LEFT JOIN stores s ON s.owner_id = u.id
     LEFT JOIN ratings r ON r.store_id = s.id
     WHERE u.id = $1
     GROUP BY u.id, u.name, u.email, u.address, u.role, u.created_at, s.name`,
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

export async function updatePassword(
  userId: number,
  input: { currentPassword: string; newPassword: string }
): Promise<void> {
  const result = await query<{ id: number; password_hash: string }>(
    'SELECT id, password_hash FROM users WHERE id = $1',
    [userId]
  );

  if (result.rows.length === 0) {
    throw new AppError('User not found', 404);
  }

  const user = result.rows[0];
  const matches = await bcrypt.compare(input.currentPassword, user.password_hash);
  if (!matches) {
    throw new AppError('Current password is incorrect', 400);
  }

  if (input.currentPassword === input.newPassword) {
    throw new AppError('New password must be different from current password', 400);
  }

  const newHash = await bcrypt.hash(input.newPassword, 10);
  await query(
    'UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
    [newHash, userId]
  );
}
