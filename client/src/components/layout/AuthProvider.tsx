'use client';
import React, { useEffect } from 'react';
import { useAuthStore } from '@/stores/authStore';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { checkAuth } = useAuthStore();

  useEffect(() => {
    // const init = async () => {
    //   // 1. Fetch CSRF token first — sets the cookie for all future POST requests
    //   try {
    //     await authAPI.getCsrfToken();
    //   } catch {
    //     // Silent fail — CSRF token will be retried on next request
    //   }

    //   // 2. Then check if user is already logged in
    //   await checkAuth();
    // };

    // init();
    checkAuth();
  }, [checkAuth]);

  return <>{children}</>;
};