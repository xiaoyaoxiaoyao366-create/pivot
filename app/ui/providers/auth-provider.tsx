'use client';

import { createContext, useContext, type ReactNode } from 'react';

interface AuthContextValue {
  isLoggedIn: boolean;
  username: string | null;
  nickname: string | null;
  userGroup: string | null;
}

const AuthContext = createContext<AuthContextValue>({
  isLoggedIn: false,
  username: null,
  nickname: null,
  userGroup: null,
});

export function AuthProvider({
  children,
  isLoggedIn,
  username,
  nickname,
  userGroup,
}: {
  children: ReactNode;
  isLoggedIn: boolean;
  username: string | null;
  nickname: string | null;
  userGroup: string | null;

}) {
  return (
    <AuthContext.Provider value={{ isLoggedIn, username, nickname, userGroup }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
