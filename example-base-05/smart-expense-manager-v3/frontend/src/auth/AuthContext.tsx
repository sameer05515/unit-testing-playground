import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { api, clearTokens, saveTokens } from "../services/api";

export type User = {
  id: string;
  fullName: string;
  email: string;
};

type Credentials = { email: string; password: string };
type Registration = Credentials & { fullName: string };

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  login: (credentials: Credentials) => Promise<void>;
  register: (data: Registration) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const loadCurrentUser = useCallback(async () => {
    try {
      const response = await api.get<User>("/v1/auth/me");
      setUser(response.data);
    } catch {
      clearTokens();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (localStorage.getItem("sem.accessToken")) {
      void loadCurrentUser();
    } else {
      setLoading(false);
    }

    const handleUnauthorized = () => {
      clearTokens();
      setUser(null);
    };
    window.addEventListener("sem:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("sem:unauthorized", handleUnauthorized);
  }, [loadCurrentUser]);

  const login = useCallback(async (credentials: Credentials) => {
    const response = await api.post("/v1/auth/login", credentials);
    saveTokens(response.data.accessToken, response.data.refreshToken);
    setUser(response.data.user);
  }, []);

  const register = useCallback(async (data: Registration) => {
    const response = await api.post("/v1/auth/register", data);
    saveTokens(response.data.accessToken, response.data.refreshToken);
    setUser(response.data.user);
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = localStorage.getItem("sem.refreshToken");
    try {
      await api.post("/v1/auth/logout", { refreshToken });
    } finally {
      clearTokens();
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout }),
    [user, loading, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
