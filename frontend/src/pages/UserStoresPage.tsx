import { Search, Star, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '../api/client';
import { ColumnDef, SortableTable } from '../components/SortableTable';
import { StarRating } from '../components/StarRating';
import { SortOrder, Store } from '../types';

export function UserStoresPage() {
  const [stores, setStores] = useState<Store[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [nameQuery, setNameQuery] = useState('');
  const [addressQuery, setAddressQuery] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
  const [savingStoreId, setSavingStoreId] = useState<number | null>(null);

  const fetchStores = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getStores({
        name: nameQuery,
        address: addressQuery,
        sortBy,
        sortOrder,
      });
      setStores(res.stores);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load stores');
    } finally {
      setLoading(false);
    }
  }, [nameQuery, addressQuery, sortBy, sortOrder]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchStores();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchStores]);

  const handleSort = (key: string) => {
    if (sortBy === key) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(key);
      setSortOrder('asc');
    }
  };

  const handleRate = async (store: Store, rating: number) => {
    setSavingStoreId(store.id);
    setError(null);
    setFeedback(null);
    try {
      const isModify = store.userRating !== null && store.userRating !== undefined;
      await api.submitRating(store.id, rating);
      setFeedback(
        `${isModify ? 'Updated' : 'Submitted'} ${rating}-star rating for ${store.name}.`
      );
      await fetchStores();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to submit rating');
    } finally {
      setSavingStoreId(null);
    }
  };

  const clearFilters = () => {
    setNameQuery('');
    setAddressQuery('');
  };

  const columns: ColumnDef<Store>[] = [
    {
      key: 'name',
      label: 'Store Name',
      sortKey: 'name',
      render: (store) => (
        <div>
          <div style={{ fontWeight: 600 }}>{store.name}</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-subtle)' }}>
            {store.email}
          </div>
        </div>
      ),
    },
    {
      key: 'address',
      label: 'Address',
      sortKey: 'address',
      render: (store) => store.address,
    },
    {
      key: 'overallRating',
      label: 'Overall Rating',
      sortKey: 'overallRating',
      render: (store) =>
        store.overallRating !== null ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Star size={16} fill="#f59e0b" color="#f59e0b" />
            <span style={{ fontWeight: 700 }}>{store.overallRating.toFixed(2)}</span>
            <span style={{ color: 'var(--text-subtle)', fontSize: '0.8rem' }}>
              ({store.ratingCount})
            </span>
          </div>
        ) : (
          <span className="badge badge-neutral">No ratings yet</span>
        ),
    },
    {
      key: 'userRating',
      label: 'Your Submitted Rating',
      sortKey: 'userRating',
      render: (store) =>
        store.userRating ? (
          <span className="badge badge-user">
            {store.userRating} / 5
          </span>
        ) : (
          <span className="badge badge-neutral">Not rated yet</span>
        ),
    },
    {
      key: 'action',
      label: 'Submit / Modify Rating',
      render: (store) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <StarRating
            value={store.userRating}
            disabled={savingStoreId === store.id}
            onChange={(rating) => handleRate(store, rating)}
          />
          <span style={{ fontSize: '0.78rem', color: 'var(--text-subtle)' }}>
            {savingStoreId === store.id
              ? 'Saving...'
              : store.userRating
              ? 'Click to modify'
              : 'Click to rate'}
          </span>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Registered Stores</h1>
          <p className="page-subtitle">
            Browse stores, search by name or address, and submit or modify your 1–5 rating.
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}

      <div className="card" style={{ marginBottom: '1rem' }}>
        <div className="filters-bar" style={{ marginBottom: 0 }}>
          <div className="form-group">
            <label className="form-label" htmlFor="search-store-name">
              Search by Store Name
            </label>
            <div style={{ position: 'relative' }}>
              <input
                id="search-store-name"
                type="text"
                className="input"
                placeholder="e.g. Pacific Northwest..."
                value={nameQuery}
                onChange={(e) => setNameQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="search-store-address">
              Search by Address
            </label>
            <input
              id="search-store-address"
              type="text"
              className="input"
              placeholder="e.g. Seattle, Market Street..."
              value={addressQuery}
              onChange={(e) => setAddressQuery(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={fetchStores}
            >
              <Search size={15} />
              Search
            </button>
            {(nameQuery || addressQuery) && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={clearFilters}
              >
                <X size={15} />
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      <SortableTable
        columns={columns}
        data={stores}
        rowKey={(store) => store.id}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={handleSort}
        loading={loading}
        emptyMessage="No stores match your search."
      />
    </div>
  );
}
