export type UserRole = 'ADMIN' | 'USER' | 'STORE_OWNER';

export type SortOrder = 'asc' | 'desc';

export interface User {
  id: number;
  name: string;
  email: string;
  address: string;
  role: UserRole;
  createdAt: string;
  storeRating?: number | null;
  storeName?: string | null;
}

export interface Store {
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

export interface AdminDashboardStats {
  totalUsers: number;
  totalStores: number;
  totalRatings: number;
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
