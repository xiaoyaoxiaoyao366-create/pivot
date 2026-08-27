'use client';

import { createContext, useContext, type ReactNode } from 'react';

interface AuthContextValue {
  isLoggedIn: boolean;
  username: string | null;
}

const AuthContext = createContext<AuthContextValue>({
  isLoggedIn: false,
  username: null,
});

export function AuthProvider({
  children,
  isLoggedIn,
  username,
}: {
  children: ReactNode;
  isLoggedIn: boolean;
  username: string | null;
}) {
  return (
    <AuthContext.Provider value={{ isLoggedIn, username }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
