import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const ProtectedRoute = ({ children, adminOnly = false }) => {
  const { user, loading, isAdmin } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="w-full pt-[14ch] pb-20 flex items-center justify-center">
        <div className="text-sm text-neutral-500 dark:text-neutral-400">
          Checking session...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to={adminOnly ? '/admin/login' : '/login'}
        state={{ from: location.pathname }}
        replace
      />
    );
  }

  if (adminOnly && !isAdmin) {
    return <Navigate to="/admin/login" state={{ error: 'Admin privileges required.' }} replace />;
  }

  return children;
};

export default ProtectedRoute;
