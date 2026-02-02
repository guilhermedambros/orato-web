import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import Onboarding from './pages/Onboarding';
import Practice from './Practice';
import ProtectedRoute from './components/ProtectedRoute';

function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '48px', marginBottom: '20px' }}>🎤</div>
          <div>Carregando Orato...</div>
        </div>
      </div>
    );
  }

  return (
    <Routes>
      {/* Public routes */}
      <Route path="/login" element={user ? <Navigate to="/practice" /> : <Login />} />
      <Route path="/register" element={user ? <Navigate to="/practice" /> : <Register />} />
      
      {/* Onboarding route (authenticated but not completed) */}
      <Route 
        path="/onboarding" 
        element={
          user ? (
            user.onboardingCompleted ? <Navigate to="/practice" /> : <Onboarding />
          ) : (
            <Navigate to="/login" />
          )
        } 
      />
      
      {/* Protected routes */}
      <Route 
        path="/practice" 
        element={
          <ProtectedRoute>
            <Practice />
          </ProtectedRoute>
        } 
      />
      
      {/* Default redirect */}
      <Route path="/" element={<Navigate to={user ? "/practice" : "/login"} />} />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}

export default App;
