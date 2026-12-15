import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { authApi, clearToken, getToken, setToken } from "../api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // Only need to wait if there is a saved token to check
  const [loading, setLoading] = useState(Boolean(getToken()));

  // On first load: is the saved token still good?
  useEffect(() => {
    if (!getToken()) return;

    authApi
      .me()
      .then(({ user: me }) => setUser(me))
      .catch(() => {}) // a rejected token is cleared inside api.js
      .finally(() => setLoading(false));
  }, []);

  // api.js fires this when a logged-in request comes back 401
  useEffect(() => {
    const onUnauthorized = () => setUser(null);
    window.addEventListener("paylink:unauthorized", onUnauthorized);
    return () =>
      window.removeEventListener("paylink:unauthorized", onUnauthorized);
  }, []);

  const login = useCallback(async (credentials) => {
    const { user: me, token } = await authApi.login(credentials);
    setToken(token);
    setUser(me);
    return me;
  }, []);

  const register = useCallback(async (details) => {
    const { user: me, token } = await authApi.register(details);
    setToken(token);
    setUser(me);
    return me;
  }, []);

  const updateProfile = useCallback(async (details) => {
    const { user: me } = await authApi.updateMe(details);
    setUser(me); // every screen showing the business name updates at once
    return me;
  }, []);

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, updateProfile }),
    [user, loading, login, register, logout, updateProfile],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside <AuthProvider>");
  return context;
};
