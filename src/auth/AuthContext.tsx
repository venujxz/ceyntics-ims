import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type { Role, User } from "@/api/types";
import { authApi } from "@/api/auth";
import { tokenStore } from "@/api/client";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  hasRole: (role: Role) => boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // If there's no token at all, short-circuit immediately — no point hitting
    // the network. This keeps the loading flash imperceptibly short on first
    // visit when the user is definitely unauthenticated.
    if (!tokenStore.get()) {
      setLoading(false);
      return;
    }

    // Verify the token is still valid server-side (or resolve the mock session).
    // Keeping loading=true until this settles prevents a brief flash of
    // authenticated UI followed by a redirect when a token has been revoked
    // (admin deactivation, password reset, manual logout from another tab).
    authApi.fetchMe()
      .then(setUser)
      .catch(() => {
        // Token was rejected — clear it so the login page is shown cleanly.
        tokenStore.clear();
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const session = await authApi.login(email, password);
    setUser(session.user);
  }, []);

  const logout = useCallback(async () => {
    await authApi.logout();
    setUser(null);
  }, []);

  const hasRole = useCallback(
    (role: Role) => user?.role === role,
    [user],
  );

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, hasRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
