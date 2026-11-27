import { Star, Store, Users } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '../api/client';
import { ColumnDef, SortableTable } from '../components/SortableTable';
import { StarRating } from '../components/StarRating';
import { SortOrder, StoreOwnerDashboard, StoreRatingEntry } from '../types';

export function StoreOwnerDashboardPage() {
  const [dashboard, setDashboard] = useState<StoreOwnerDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState('updatedAt');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getStoreOwnerDashboard({ sortBy, sortOrder });
      setDashboard(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }, [sortBy, sortOrder]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const handleSort = (key: string) => {
    if (sortBy === key) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(key);
      setSortOrder('asc');
    }
  };

  const columns: ColumnDef<StoreRatingEntry>[] = [
    {
      key: 'userName',
      label: 'Customer Name',
      sortKey: 'name',
      render: (entry) => <span style={{ fontWeight: 600 }}>{entry.userName}</span>,
    },
    {
      key: 'userEmail',
      label: 'Email',
      sortKey: 'email',
      render: (entry) => entry.userEmail,
    },
    {
      key: 'userAddress',
      label: 'Address',
      sortKey: 'address',
      render: (entry) => entry.userAddress,
    },
    {
      key: 'rating',
      label: 'Submitted Rating',
      sortKey: 'rating',
      render: (entry) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <StarRating value={entry.rating} size={16} />
          <span style={{ fontWeight: 700 }}>{entry.rating} / 5</span>
        </div>
      ),
    },
    {
      key: 'updatedAt',
      label: 'Rated On',
      sortKey: 'updatedAt',
      render: (entry) => new Date(entry.updatedAt).toLocaleDateString(),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Store Owner Dashboard</h1>
          <p className="page-subtitle">
            {dashboard?.store
              ? `${dashboard.store.name} — ${dashboard.store.address}`
              : 'Monitor your store rating and customer feedback.'}
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="stats-grid">
        <div className="stat-card">
          <div>
            <div className="stat-label">Average Store Rating</div>
            <div className="stat-value">
              {dashboard?.averageRating !== null && dashboard?.averageRating !== undefined
                ? `${dashboard.averageRating.toFixed(2)} / 5`
                : 'No ratings'}
            </div>
          </div>
          <div className="stat-icon">
            <Star size={22} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Total Ratings Received</div>
            <div className="stat-value">{dashboard?.totalRatings ?? 0}</div>
          </div>
          <div className="stat-icon">
            <Users size={22} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Assigned Store</div>
            <div className="stat-value" style={{ fontSize: '1.1rem' }}>
              {dashboard?.store?.name ?? 'Not assigned'}
            </div>
          </div>
          <div className="stat-icon">
            <Store size={22} />
          </div>
        </div>
      </div>

      <h2 style={{ fontSize: '1.1rem', marginBottom: '0.75rem' }}>
        Users Who Rated Your Store
      </h2>

      <SortableTable
        columns={columns}
        data={dashboard?.ratings ?? []}
        rowKey={(entry) => entry.ratingId}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={handleSort}
        loading={loading}
        emptyMessage="No users have rated your store yet."
      />
    </div>
  );
}
