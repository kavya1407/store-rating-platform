import { KeyRound, LogOut, Store as StoreIcon } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';
import { ChangePasswordModal } from './ChangePasswordModal';

const ROLE_LABELS: Record<UserRole, { label: string; className: string }> = {
  ADMIN: { label: 'System Admin', className: 'badge badge-admin' },
  USER: { label: 'Normal User', className: 'badge badge-user' },
  STORE_OWNER: { label: 'Store Owner', className: 'badge badge-owner' },
};

export function Navbar() {
  const { user, logout } = useAuth();
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  if (!user) return null;

  const roleMeta = ROLE_LABELS[user.role];

  return (
    <>
      <header className="navbar">
        <div className="navbar-inner">
          <div className="brand">
            <span className="brand-icon">
              <StoreIcon size={18} />
            </span>
            <span>StoreRate</span>
          </div>

          <div className="nav-actions">
            <div className="user-pill">
              <span style={{ fontWeight: 600 }}>{user.name}</span>
              <span className={roleMeta.className}>{roleMeta.label}</span>
            </div>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowPasswordModal(true)}
            >
              <KeyRound size={15} />
              Update Password
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={logout}
            >
              <LogOut size={15} />
              Logout
            </button>
          </div>
        </div>
      </header>

      {showPasswordModal && (
        <ChangePasswordModal onClose={() => setShowPasswordModal(false)} />
      )}
    </>
  );
}
