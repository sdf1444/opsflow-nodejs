import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";
import { useNavigate } from "react-router-dom";
import { toApiError } from "../../api/apiError";
import { clearAccessToken, getAccessToken, setAccessToken } from "../../api/authToken";
import { getCurrentUser } from "./authApi";
import type { CurrentUserResponse } from "./authTypes";

type AuthContextValue = {
  user: CurrentUserResponse | null;
  token: string | null;
  login: (nextToken: string, nextUser: CurrentUserResponse) => void;
  logout: () => void;
  isAuthenticated: boolean;
  isLoading: boolean;
  sessionError: string | null;
  retrySession: () => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: PropsWithChildren) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<CurrentUserResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [restoreAttempt, setRestoreAttempt] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    let isMounted = true;
    const existingToken = getAccessToken();
    if (!existingToken) {
      setToken(null);
      setUser(null);
      setIsLoading(false);
      return () => {
        isMounted = false;
      };
    }

    setToken(existingToken);
    setSessionError(null);

    getCurrentUser()
      .then((currentUser) => {
        if (!isMounted) {
          return;
        }

        setUser(currentUser);
      })
      .catch((error: unknown) => {
        if (!isMounted) {
          return;
        }

        if (toApiError(error).status === 401) {
          clearAccessToken();
          setToken(null);
          setUser(null);
          return;
        }

        setSessionError("Unable to verify your session. Check your connection and retry.");
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [restoreAttempt]);

  const login = useCallback((nextToken: string, nextUser: CurrentUserResponse) => {
    setAccessToken(nextToken);
    setToken(nextToken);
    setUser(nextUser);
    setSessionError(null);
  }, []);

  const logout = useCallback(() => {
    clearAccessToken();
    setToken(null);
    setUser(null);
    setSessionError(null);
    navigate("/login", { replace: true });
  }, [navigate]);

  const retrySession = useCallback(() => {
    setIsLoading(true);
    setRestoreAttempt((attempt) => attempt + 1);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      login,
      logout,
      isAuthenticated: Boolean(token && user),
      isLoading,
      sessionError,
      retrySession,
    }),
    [user, token, login, logout, isLoading, sessionError, retrySession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export { AuthContext };
