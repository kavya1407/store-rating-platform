import {
  AdminDashboardStats,
  SortOrder,
  Store,
  StoreOwnerDashboard,
  User,
  UserRole,
} from '../types';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

export class ApiError extends Error {
  status: number;
  details?: Record<string, string[]>;

  constructor(message: string, status: number, details?: Record<string, string[]>) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('auth_token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(
      data.error || 'Request failed',
      response.status,
      data.details
    );
  }

  return data as T;
}

function buildQueryString(params: Record<string, string | undefined>): string {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value.trim() !== '') {
      qs.set(key, value.trim());
    }
  });
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export const api = {
  // Auth
  register(payload: { name: string; email: string; address: string; password: string }) {
    return request<{ token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload: { email: string; password: string }) {
    return request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getMe() {
    return request<{ user: User }>('/auth/me');
  },

  updatePassword(payload: { currentPassword: string; newPassword: string }) {
    return request<{ message: string }>('/auth/password', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  // Admin
  getAdminDashboard() {
    return request<AdminDashboardStats>('/admin/dashboard');
  },

  getAdminUsers(filters: {
    name?: string;
    email?: string;
    address?: string;
    role?: string;
    sortBy?: string;
    sortOrder?: SortOrder;
  }) {
    return request<{ users: User[] }>(`/admin/users${buildQueryString(filters)}`);
  },

  getAdminUserDetails(id: number) {
    return request<{ user: User }>(`/admin/users/${id}`);
  },

  createUserByAdmin(payload: {
    name: string;
    email: string;
    password: string;
    address: string;
    role: UserRole;
  }) {
    return request<{ user: User }>('/admin/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getAdminStores(filters: {
    name?: string;
    email?: string;
    address?: string;
    role?: string;
    sortBy?: string;
    sortOrder?: SortOrder;
  }) {
    return request<{ stores: Store[] }>(`/admin/stores${buildQueryString(filters)}`);
  },

  createStoreByAdmin(payload: {
    name: string;
    email: string;
    address: string;
    ownerId?: number | null;
    ownerPassword?: string;
  }) {
    return request<{ store: Store }>('/admin/stores', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // Normal User Stores
  getStores(filters: {
    name?: string;
    address?: string;
    search?: string;
    sortBy?: string;
    sortOrder?: SortOrder;
  }) {
    return request<{ stores: Store[] }>(`/stores${buildQueryString(filters)}`);
  },

  submitRating(storeId: number, rating: number) {
    return request<{
      storeId: number;
      userId: number;
      rating: number;
      overallRating: number | null;
    }>(`/stores/${storeId}/rating`, {
      method: 'POST',
      body: JSON.stringify({ rating }),
    });
  },

  // Store Owner
  getStoreOwnerDashboard(filters: { sortBy?: string; sortOrder?: SortOrder }) {
    return request<StoreOwnerDashboard>(
      `/store-owner/dashboard${buildQueryString(filters)}`
    );
  },
};
