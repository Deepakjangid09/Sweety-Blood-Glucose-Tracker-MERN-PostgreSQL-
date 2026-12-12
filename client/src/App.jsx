import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { AuthPage } from './pages/AuthPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';

function AppContent() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <main className="auth-page">
        <div className="card" style={{ padding: '24px 32px' }}>
          Loading Sweety...
        </div>
      </main>
    );
  }

  return user ? <DashboardPage /> : <AuthPage />;
}

export function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
