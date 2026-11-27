import { Eye, Plus, Star, Store as StoreIcon, Users, X } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '../api/client';
import { ColumnDef, SortableTable } from '../components/SortableTable';
import { AdminDashboardStats, SortOrder, Store, User, UserRole } from '../types';
import {
  getPasswordChecklist,
  validateAddress,
  validateEmail,
  validateName,
  validatePassword,
} from '../utils/validation';

const ROLE_BADGE: Record<UserRole, { label: string; className: string }> = {
  ADMIN: { label: 'System Admin', className: 'badge badge-admin' },
  USER: { label: 'Normal User', className: 'badge badge-user' },
  STORE_OWNER: { label: 'Store Owner', className: 'badge badge-owner' },
};

export function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminDashboardStats>({
    totalUsers: 0,
    totalStores: 0,
    totalRatings: 0,
  });
  const [activeTab, setActiveTab] = useState<'stores' | 'users'>('stores');
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Stores state
  const [stores, setStores] = useState<Store[]>([]);
  const [storesLoading, setStoresLoading] = useState(true);
  const [storeFilters, setStoreFilters] = useState({
    name: '',
    email: '',
    address: '',
    role: '',
  });
  const [storeSortBy, setStoreSortBy] = useState('name');
  const [storeSortOrder, setStoreSortOrder] = useState<SortOrder>('asc');

  // Users state
  const [users, setUsers] = useState<User[]>([]);
  const [storeOwners, setStoreOwners] = useState<User[]>([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [userFilters, setUserFilters] = useState({
    name: '',
    email: '',
    address: '',
    role: '',
  });
  const [userSortBy, setUserSortBy] = useState('name');
  const [userSortOrder, setUserSortOrder] = useState<SortOrder>('asc');

  // Modals
  const [showAddUser, setShowAddUser] = useState(false);
  const [showAddStore, setShowAddStore] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadStats = useCallback(async () => {
    try {
      const data = await api.getAdminDashboard();
      setStats(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load stats');
    }
  }, []);

  const loadStores = useCallback(async () => {
    setStoresLoading(true);
    try {
      const res = await api.getAdminStores({
        ...storeFilters,
        sortBy: storeSortBy,
        sortOrder: storeSortOrder,
      });
      setStores(res.stores);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load stores');
    } finally {
      setStoresLoading(false);
    }
  }, [storeFilters, storeSortBy, storeSortOrder]);

  const loadUsers = useCallback(async () => {
    setUsersLoading(true);
    try {
      const res = await api.getAdminUsers({
        ...userFilters,
        sortBy: userSortBy,
        sortOrder: userSortOrder,
      });
      setUsers(res.users);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load users');
    } finally {
      setUsersLoading(false);
    }
  }, [userFilters, userSortBy, userSortOrder]);

  const loadStoreOwners = useCallback(async () => {
    try {
      const res = await api.getAdminUsers({ role: 'STORE_OWNER', sortBy: 'name', sortOrder: 'asc' });
      setStoreOwners(res.users);
    } catch {
      // non-blocking
    }
  }, []);

  useEffect(() => {
    loadStats();
    loadStoreOwners();
  }, [loadStats, loadStoreOwners]);

  useEffect(() => {
    const t = setTimeout(() => loadStores(), 180);
    return () => clearTimeout(t);
  }, [loadStores]);

  useEffect(() => {
    const t = setTimeout(() => loadUsers(), 180);
    return () => clearTimeout(t);
  }, [loadUsers]);

  const handleStoreSort = (key: string) => {
    if (storeSortBy === key) {
      setStoreSortOrder((p) => (p === 'asc' ? 'desc' : 'asc'));
    } else {
      setStoreSortBy(key);
      setStoreSortOrder('asc');
    }
  };

  const handleUserSort = (key: string) => {
    if (userSortBy === key) {
      setUserSortOrder((p) => (p === 'asc' ? 'desc' : 'asc'));
    } else {
      setUserSortBy(key);
      setUserSortOrder('asc');
    }
  };

  const handleViewUser = async (userId: number) => {
    setDetailLoading(true);
    try {
      const res = await api.getAdminUserDetails(userId);
      setSelectedUser(res.user);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load user details');
    } finally {
      setDetailLoading(false);
    }
  };

  const storeColumns: ColumnDef<Store>[] = [
    {
      key: 'name',
      label: 'Name',
      sortKey: 'name',
      render: (store) => (
        <div>
          <div style={{ fontWeight: 600 }}>{store.name}</div>
          {store.ownerName && (
            <div style={{ fontSize: '0.77rem', color: 'var(--text-subtle)' }}>
              Owner: {store.ownerName}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'email',
      label: 'Email',
      sortKey: 'email',
      render: (store) => store.email,
    },
    {
      key: 'address',
      label: 'Address',
      sortKey: 'address',
      render: (store) => store.address,
    },
    {
      key: 'rating',
      label: 'Rating',
      sortKey: 'rating',
      render: (store) =>
        store.overallRating !== null ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <Star size={15} fill="#f59e0b" color="#f59e0b" />
            <span style={{ fontWeight: 700 }}>{store.overallRating.toFixed(2)}</span>
            <span style={{ color: 'var(--text-subtle)', fontSize: '0.8rem' }}>
              ({store.ratingCount})
            </span>
          </div>
        ) : (
          <span className="badge badge-neutral">No ratings</span>
        ),
    },
  ];

  const userColumns: ColumnDef<User>[] = [
    {
      key: 'name',
      label: 'Name',
      sortKey: 'name',
      render: (u) => <span style={{ fontWeight: 600 }}>{u.name}</span>,
    },
    {
      key: 'email',
      label: 'Email',
      sortKey: 'email',
      render: (u) => u.email,
    },
    {
      key: 'address',
      label: 'Address',
      sortKey: 'address',
      render: (u) => u.address,
    },
    {
      key: 'role',
      label: 'Role',
      sortKey: 'role',
      render: (u) => {
        const meta = ROLE_BADGE[u.role];
        return <span className={meta.className}>{meta.label}</span>;
      },
    },
    {
      key: 'actions',
      label: 'Details',
      render: (u) => (
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => handleViewUser(u.id)}
          disabled={detailLoading}
        >
          <Eye size={14} />
          View
        </button>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">System Administrator Dashboard</h1>
          <p className="page-subtitle">
            Manage stores, platform users, and monitor overall rating activity.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setShowAddUser(true)}
          >
            <Plus size={16} />
            Add User
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowAddStore(true)}
          >
            <Plus size={16} />
            Add Store
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}

      <div className="stats-grid">
        <div className="stat-card">
          <div>
            <div className="stat-label">Total Users</div>
            <div className="stat-value">{stats.totalUsers}</div>
          </div>
          <div className="stat-icon">
            <Users size={22} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Total Stores</div>
            <div className="stat-value">{stats.totalStores}</div>
          </div>
          <div className="stat-icon">
            <StoreIcon size={22} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Submitted Ratings</div>
            <div className="stat-value">{stats.totalRatings}</div>
          </div>
          <div className="stat-icon">
            <Star size={22} />
          </div>
        </div>
      </div>

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'stores' ? 'active' : ''}`}
          onClick={() => setActiveTab('stores')}
        >
          <StoreIcon size={16} />
          Stores ({stores.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'users' ? 'active' : ''}`}
          onClick={() => setActiveTab('users')}
        >
          <Users size={16} />
          Users ({users.length})
        </button>
      </div>

      {activeTab === 'stores' ? (
        <div>
          <div className="card" style={{ marginBottom: '1rem' }}>
            <div className="filters-bar" style={{ marginBottom: 0 }}>
              <div className="form-group">
                <label className="form-label">Filter by Name</label>
                <input
                  type="text"
                  className="input"
                  placeholder="Store name..."
                  value={storeFilters.name}
                  onChange={(e) =>
                    setStoreFilters((f) => ({ ...f, name: e.target.value }))
                  }
                />
              </div>
              <div className="form-group">
                <label className="form-label">Filter by Email</label>
                <input
                  type="text"
                  className="input"
                  placeholder="Store email..."
                  value={storeFilters.email}
                  onChange={(e) =>
                    setStoreFilters((f) => ({ ...f, email: e.target.value }))
                  }
                />
              </div>
              <div className="form-group">
                <label className="form-label">Filter by Address</label>
                <input
                  type="text"
                  className="input"
                  placeholder="Store address..."
                  value={storeFilters.address}
                  onChange={(e) =>
                    setStoreFilters((f) => ({ ...f, address: e.target.value }))
                  }
                />
              </div>
              <div className="form-group">
                <label className="form-label">Filter by Owner Role</label>
                <select
                  className="select"
                  value={storeFilters.role}
                  onChange={(e) =>
                    setStoreFilters((f) => ({ ...f, role: e.target.value }))
                  }
                >
                  <option value="">All Stores</option>
                  <option value="STORE_OWNER">Has Store Owner</option>
                  <option value="UNASSIGNED">Unassigned Owner</option>
                </select>
              </div>
              {(storeFilters.name ||
                storeFilters.email ||
                storeFilters.address ||
                storeFilters.role) && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() =>
                    setStoreFilters({ name: '', email: '', address: '', role: '' })
                  }
                >
                  <X size={15} />
                  Clear
                </button>
              )}
            </div>
          </div>

          <SortableTable
            columns={storeColumns}
            data={stores}
            rowKey={(s) => s.id}
            sortBy={storeSortBy}
            sortOrder={storeSortOrder}
            onSort={handleStoreSort}
            loading={storesLoading}
            emptyMessage="No stores match your filters."
          />
        </div>
      ) : (
        <div>
          <div className="card" style={{ marginBottom: '1rem' }}>
            <div className="filters-bar" style={{ marginBottom: 0 }}>
              <div className="form-group">
                <label className="form-label">Filter by Name</label>
                <input
                  type="text"
                  className="input"
                  placeholder="User name..."
                  value={userFilters.name}
                  onChange={(e) =>
                    setUserFilters((f) => ({ ...f, name: e.target.value }))
                  }
                />
              </div>
              <div className="form-group">
                <label className="form-label">Filter by Email</label>
                <input
                  type="text"
                  className="input"
                  placeholder="User email..."
                  value={userFilters.email}
                  onChange={(e) =>
                    setUserFilters((f) => ({ ...f, email: e.target.value }))
                  }
                />
              </div>
              <div className="form-group">
                <label className="form-label">Filter by Address</label>
                <input
                  type="text"
                  className="input"
                  placeholder="User address..."
                  value={userFilters.address}
                  onChange={(e) =>
                    setUserFilters((f) => ({ ...f, address: e.target.value }))
                  }
                />
              </div>
              <div className="form-group">
                <label className="form-label">Filter by Role</label>
                <select
                  className="select"
                  value={userFilters.role}
                  onChange={(e) =>
                    setUserFilters((f) => ({ ...f, role: e.target.value }))
                  }
                >
                  <option value="">All Roles</option>
                  <option value="USER,ADMIN">Normal & Admin Users</option>
                  <option value="USER">Normal User</option>
                  <option value="ADMIN">System Admin</option>
                  <option value="STORE_OWNER">Store Owner</option>
                </select>
              </div>
              {(userFilters.name ||
                userFilters.email ||
                userFilters.address ||
                userFilters.role) && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() =>
                    setUserFilters({ name: '', email: '', address: '', role: '' })
                  }
                >
                  <X size={15} />
                  Clear
                </button>
              )}
            </div>
          </div>

          <SortableTable
            columns={userColumns}
            data={users}
            rowKey={(u) => u.id}
            sortBy={userSortBy}
            sortOrder={userSortOrder}
            onSort={handleUserSort}
            loading={usersLoading}
            emptyMessage="No users match your filters."
          />
        </div>
      )}

      {showAddUser && (
        <AddUserModal
          onClose={() => setShowAddUser(false)}
          onCreated={(created) => {
            setShowAddUser(false);
            setFeedback(`User "${created.name}" created successfully.`);
            loadStats();
            loadUsers();
            loadStoreOwners();
          }}
        />
      )}

      {showAddStore && (
        <AddStoreModal
          storeOwners={storeOwners}
          onClose={() => setShowAddStore(false)}
          onCreated={(created) => {
            setShowAddStore(false);
            setFeedback(`Store "${created.name}" created successfully.`);
            loadStats();
            loadStores();
            loadUsers();
            loadStoreOwners();
          }}
        />
      )}

      {selectedUser && (
        <UserDetailsModal
          user={selectedUser}
          onClose={() => setSelectedUser(null)}
        />
      )}
    </div>
  );
}

function AddUserModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (user: User) => void;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('USER');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const checklist = getPasswordChecklist(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const errors: Record<string, string> = {};
    const nameErr = validateName(name);
    const emailErr = validateEmail(email);
    const addrErr = validateAddress(address);
    const pwdErr = validatePassword(password);

    if (nameErr) errors.name = nameErr;
    if (emailErr) errors.email = emailErr;
    if (addrErr) errors.address = addrErr;
    if (pwdErr) errors.password = pwdErr;

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const res = await api.createUserByAdmin({
        name: name.trim(),
        email: email.trim(),
        address: address.trim(),
        password,
        role,
      });
      onCreated(res.user);
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Failed to create user');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal">
        <div className="modal-header">
          <h3>Add New User</h3>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>
        <form onSubmit={handleSubmit} noValidate>
          <div className="modal-body form-stack">
            {formError && <div className="alert alert-error">{formError}</div>}

            <div className="form-group">
              <label className="form-label">
                <span>Name</span>
                <span className="char-hint">{name.trim().length}/60 (min 20)</span>
              </label>
              <input
                type="text"
                className={`input ${fieldErrors.name ? 'input-error' : ''}`}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Min 20, max 60 characters"
              />
              {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Email</label>
              <input
                type="email"
                className={`input ${fieldErrors.email ? 'input-error' : ''}`}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@example.com"
              />
              {fieldErrors.email && (
                <span className="field-error">{fieldErrors.email}</span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Role</label>
              <select
                className="select"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
              >
                <option value="USER">Normal User</option>
                <option value="ADMIN">System Administrator</option>
                <option value="STORE_OWNER">Store Owner</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">
                <span>Address</span>
                <span className="char-hint">{address.trim().length}/400</span>
              </label>
              <textarea
                rows={2}
                className={`textarea ${fieldErrors.address ? 'input-error' : ''}`}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Street address, city, state"
              />
              {fieldErrors.address && (
                <span className="field-error">{fieldErrors.address}</span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <input
                type="password"
                className={`input ${fieldErrors.password ? 'input-error' : ''}`}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="8-16 characters"
              />
              <ul className="password-rules">
                <li className={checklist.lengthValid ? 'valid' : ''}>
                  8 to 16 characters
                </li>
                <li className={checklist.hasUppercase ? 'valid' : ''}>
                  At least one uppercase letter
                </li>
                <li className={checklist.hasSpecial ? 'valid' : ''}>
                  At least one special character
                </li>
              </ul>
              {fieldErrors.password && (
                <span className="field-error">{fieldErrors.password}</span>
              )}
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Adding...' : 'Create User'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function AddStoreModal({
  storeOwners,
  onClose,
  onCreated,
}: {
  storeOwners: User[];
  onClose: () => void;
  onCreated: (store: Store) => void;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [ownerMode, setOwnerMode] = useState<'none' | 'existing' | 'create'>('none');
  const [ownerId, setOwnerId] = useState<string>('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const checklist = getPasswordChecklist(ownerPassword);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const errors: Record<string, string> = {};
    const nameErr = validateName(name);
    const emailErr = validateEmail(email);
    const addrErr = validateAddress(address);

    if (nameErr) errors.name = nameErr;
    if (emailErr) errors.email = emailErr;
    if (addrErr) errors.address = addrErr;

    if (ownerMode === 'existing' && !ownerId) {
      errors.ownerId = 'Please select a store owner';
    }
    if (ownerMode === 'create') {
      const pwdErr = validatePassword(ownerPassword);
      if (pwdErr) errors.ownerPassword = pwdErr;
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const res = await api.createStoreByAdmin({
        name: name.trim(),
        email: email.trim(),
        address: address.trim(),
        ownerId: ownerMode === 'existing' ? Number(ownerId) : null,
        ownerPassword: ownerMode === 'create' ? ownerPassword : undefined,
      });
      onCreated(res.store);
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Failed to create store');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal">
        <div className="modal-header">
          <h3>Add New Store</h3>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>
        <form onSubmit={handleSubmit} noValidate>
          <div className="modal-body form-stack">
            {formError && <div className="alert alert-error">{formError}</div>}

            <div className="form-group">
              <label className="form-label">
                <span>Store Name</span>
                <span className="char-hint">{name.trim().length}/60 (min 20)</span>
              </label>
              <input
                type="text"
                className={`input ${fieldErrors.name ? 'input-error' : ''}`}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Min 20, max 60 characters"
              />
              {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Store Email</label>
              <input
                type="email"
                className={`input ${fieldErrors.email ? 'input-error' : ''}`}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="store@example.com"
              />
              {fieldErrors.email && (
                <span className="field-error">{fieldErrors.email}</span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">
                <span>Address</span>
                <span className="char-hint">{address.trim().length}/400</span>
              </label>
              <textarea
                rows={2}
                className={`textarea ${fieldErrors.address ? 'input-error' : ''}`}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Store location address"
              />
              {fieldErrors.address && (
                <span className="field-error">{fieldErrors.address}</span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Store Owner Assignment (Optional)</label>
              <select
                className="select"
                value={ownerMode}
                onChange={(e) =>
                  setOwnerMode(e.target.value as 'none' | 'existing' | 'create')
                }
              >
                <option value="none">No owner assigned yet</option>
                <option value="existing">Assign existing Store Owner</option>
                <option value="create">Create Store Owner login with store email</option>
              </select>
            </div>

            {ownerMode === 'existing' && (
              <div className="form-group">
                <label className="form-label">Select Store Owner</label>
                <select
                  className={`select ${fieldErrors.ownerId ? 'input-error' : ''}`}
                  value={ownerId}
                  onChange={(e) => setOwnerId(e.target.value)}
                >
                  <option value="">-- Choose a Store Owner --</option>
                  {storeOwners.map((owner) => (
                    <option key={owner.id} value={owner.id}>
                      {owner.name} ({owner.email})
                    </option>
                  ))}
                </select>
                {fieldErrors.ownerId && (
                  <span className="field-error">{fieldErrors.ownerId}</span>
                )}
              </div>
            )}

            {ownerMode === 'create' && (
              <div className="form-group">
                <label className="form-label">Store Owner Password</label>
                <input
                  type="password"
                  className={`input ${fieldErrors.ownerPassword ? 'input-error' : ''}`}
                  value={ownerPassword}
                  onChange={(e) => setOwnerPassword(e.target.value)}
                  placeholder="8-16 characters"
                />
                <ul className="password-rules">
                  <li className={checklist.lengthValid ? 'valid' : ''}>
                    8 to 16 characters
                  </li>
                  <li className={checklist.hasUppercase ? 'valid' : ''}>
                    At least one uppercase letter
                  </li>
                  <li className={checklist.hasSpecial ? 'valid' : ''}>
                    At least one special character
                  </li>
                </ul>
                {fieldErrors.ownerPassword && (
                  <span className="field-error">{fieldErrors.ownerPassword}</span>
                )}
              </div>
            )}
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Creating...' : 'Create Store'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function UserDetailsModal({ user, onClose }: { user: User; onClose: () => void }) {
  const roleMeta = ROLE_BADGE[user.role];

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal">
        <div className="modal-header">
          <h3>User Details</h3>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        <div className="modal-body detail-grid">
          <div>
            <div className="detail-item-label">Name</div>
            <div className="detail-item-value" style={{ fontWeight: 600 }}>
              {user.name}
            </div>
          </div>

          <div>
            <div className="detail-item-label">Email</div>
            <div className="detail-item-value">{user.email}</div>
          </div>

          <div>
            <div className="detail-item-label">Address</div>
            <div className="detail-item-value">{user.address}</div>
          </div>

          <div>
            <div className="detail-item-label">Role</div>
            <div className="detail-item-value">
              <span className={roleMeta.className}>{roleMeta.label}</span>
            </div>
          </div>

          {user.role === 'STORE_OWNER' && (
            <>
              <div>
                <div className="detail-item-label">Owned Store</div>
                <div className="detail-item-value">
                  {user.storeName || 'No store assigned'}
                </div>
              </div>

              <div>
                <div className="detail-item-label">Store Rating</div>
                <div className="detail-item-value">
                  {user.storeRating !== null && user.storeRating !== undefined ? (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontWeight: 700 }}>
                      <Star size={16} fill="#f59e0b" color="#f59e0b" />
                      {user.storeRating.toFixed(2)} / 5
                    </span>
                  ) : (
                    'No ratings yet'
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
