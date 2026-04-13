import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import LoadingSpinner from './LoadingSpinner';

/**
 * allowedRoles: array of roles that can access this route, e.g. ['seller', 'admin']
 * If not provided, any authenticated user is allowed.
 */
export default function ProtectedRoute({ children, allowedRoles }) {
  const { currentUser, userProfile, loading } = useAuth();
  const location = useLocation();

  if (loading) return <LoadingSpinner fullScreen />;

  if (!currentUser) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!userProfile?.isActive) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center p-8 max-w-md">
          <h2 className="text-2xl font-bold text-red-600 mb-2">Account Deactivated</h2>
          <p className="text-gray-600">
            Your account has been deactivated. Please contact support.
          </p>
        </div>
      </div>
    );
  }

  if (allowedRoles && !allowedRoles.includes(userProfile?.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
}
