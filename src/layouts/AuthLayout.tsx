import React from 'react';
import { Login } from '../components/auth/Login';

interface AuthLayoutProps {
  notice?: string;
}

export const AuthLayout: React.FC<AuthLayoutProps> = ({ notice }) => {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
      <Login notice={notice} />
    </div>
  );
};

