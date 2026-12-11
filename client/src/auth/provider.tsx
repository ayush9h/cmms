"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { getJson, postJson } from "@/lib/api";
import { clearSeen } from "@/lib/hooks";

const AuthContext = createContext<any>(null);

export function AuthProvider({ children }: any) {
  const [state, setState] = useState<{
    user: any;
    loading: boolean;
    signedOut?: boolean;
  }>({ user: null, loading: true });

  const refresh = useCallback(async () => {
    try {
      setState({ user: await getJson("/api/auth/me"), loading: false });
    } catch {
      setState({ user: null, loading: false });
    }
  }, []);

  useEffect(() => {
    refresh();
    const signedOut = () => {
      clearSeen();
      setState({ user: null, loading: false });
    };
    window.addEventListener("opmax:unauthorized", signedOut);
    return () => window.removeEventListener("opmax:unauthorized", signedOut);
  }, [refresh]);

  const value = useMemo(
    () => ({
      ...state,
      isManager: state.user?.role === "manager",
      login: async (userId: string, password: string) => {
        const user = await postJson("/api/auth/login", {
          user_id: userId,
          password,
        });
        setState({ user, loading: false });
        return user;
      },
      logout: async () => {
        await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
        clearSeen();
        setState({ user: null, loading: false, signedOut: true });
      },
    }),
    [state],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
