import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function RootRedirect() {
  const { userRole } = useAuth();
  
  const role = userRole?.toUpperCase();
  if (role === 'ADMIN') return <Navigate to="/admin" replace />;
  if (role === 'DOCTOR') return <Navigate to="/doctor" replace />;
  
  return <Navigate to="/patient" replace />;
}
