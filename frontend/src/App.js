import { useState } from 'react';
import HomeScreen from './pages/HomePage';
import LoginModal from './pages/LoginModal';
import AdminDashboard from './pages/AdminDashboard';
import ManagerDashboard from './pages/ManagerDashboard';
import UserDashboard from './pages/ClienteDashboard';

export default function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('loggedUser');
    return saved ? JSON.parse(saved) : null;
  });
  const [showLogin, setShowLogin] = useState(false);

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('loggedUser');
    localStorage.removeItem('adminActiveMenu');
    localStorage.removeItem('managerActiveMenu');
    localStorage.removeItem('clientActiveMenu');
  };

  if (!user) {
    return (
      <>
        <HomeScreen onOpenLogin={() => setShowLogin(true)} />
        <LoginModal
          show={showLogin}
          onClose={() => setShowLogin(false)}
          onLogin={(loggedUser) => {
            setUser(loggedUser);
            localStorage.setItem('loggedUser', JSON.stringify(loggedUser));
            setShowLogin(false);
          }}
        />
      </>
    );
  }

  if (user.perfil === 'admin') {
    return <AdminDashboard user={user} onLogout={handleLogout} />;
  }

  if (user.perfil === 'manager') {
    return <ManagerDashboard user={user} onLogout={handleLogout} />;
  }

  return <UserDashboard user={user} onLogout={handleLogout} />;
}
