'use client';

import { createContext, useContext, type ReactNode } from 'react';

interface AuthContextValue {
  isLoggedIn: boolean;
  username: string | null;
  nickname: string | null;
  userGroup: string | null;
  avatar: string | null;
}

const AuthContext = createContext<AuthContextValue>({
  isLoggedIn: false,
  username: null,
  nickname: null,
  userGroup: null,
  avatar: null,
});

export function AuthProvider({
  children,
  isLoggedIn,
  username,
  nickname,
  userGroup,
  avatar,
}: {
  children: ReactNode;
  isLoggedIn: boolean;
  username: string | null;
  nickname: string | null;
  userGroup: string | null;
  avatar: string | null;
}) {
  return (
    <AuthContext.Provider value={{ isLoggedIn, username, nickname, userGroup, avatar }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
