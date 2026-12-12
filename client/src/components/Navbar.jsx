import { Droplets, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export function Navbar() {
  const { user, logout } = useAuth();

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <div className="brand">
          <span className="brand-badge" aria-hidden="true">
            <Droplets size={20} />
          </span>
          <span>Sweety</span>
        </div>
        {user && (
          <div className="nav-user">
            <span>
              Signed in as <strong>{user.name}</strong>
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={logout}
            >
              <LogOut size={15} />
              Log out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
