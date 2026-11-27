export type UserRole = 'ADMIN' | 'USER' | 'STORE_OWNER';

export type SortOrder = 'asc' | 'desc';

export interface AuthTokenPayload {
  userId: number;
  email: string;
  role: UserRole;
}

export interface UserPublic {
  id: number;
  name: string;
  email: string;
  address: string;
  role: UserRole;
  createdAt: string;
  storeRating?: number | null;
  storeName?: string | null;
}

export interface StoreSummary {
  id: number;
  name: string;
  email: string;
  address: string;
  ownerId: number | null;
  ownerName?: string | null;
  overallRating: number | null;
  ratingCount: number;
  userRating?: number | null;
  createdAt: string;
}

export interface StoreRatingEntry {
  ratingId: number;
  userId: number;
  userName: string;
  userEmail: string;
  userAddress: string;
  rating: number;
  updatedAt: string;
}
