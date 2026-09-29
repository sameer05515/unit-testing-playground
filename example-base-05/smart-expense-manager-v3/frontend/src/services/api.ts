import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";

const ACCESS_KEY = "sem.accessToken";
const REFRESH_KEY = "sem.refreshToken";

export const api = axios.create({ baseURL: "/api" });

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = localStorage.getItem(ACCESS_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshInProgress: Promise<string | null> | null = null;

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    const url = original?.url ?? "";
    if (
      error.response?.status !== 401 ||
      !original ||
      original._retry ||
      url.includes("/v1/auth/login") ||
      url.includes("/v1/auth/register") ||
      url.includes("/v1/auth/refresh")
    ) {
      return Promise.reject(error);
    }

    original._retry = true;
    const refreshToken = localStorage.getItem(REFRESH_KEY);
    if (!refreshToken) {
      clearTokens();
      window.dispatchEvent(new Event("sem:unauthorized"));
      return Promise.reject(error);
    }

    if (!refreshInProgress) {
      refreshInProgress = axios
        .post("/api/v1/auth/refresh", { refreshToken })
        .then((response) => {
          const { accessToken, refreshToken: nextRefreshToken } = response.data;
          saveTokens(accessToken, nextRefreshToken);
          return accessToken as string;
        })
        .catch(() => {
          clearTokens();
          window.dispatchEvent(new Event("sem:unauthorized"));
          return null;
        })
        .finally(() => {
          refreshInProgress = null;
        });
    }

    const nextAccessToken = await refreshInProgress;
    if (!nextAccessToken) return Promise.reject(error);

    original.headers.Authorization = `Bearer ${nextAccessToken}`;
    return api(original);
  },
);

export function saveTokens(accessToken: string, refreshToken: string) {
  localStorage.setItem(ACCESS_KEY, accessToken);
  localStorage.setItem(REFRESH_KEY, refreshToken);
}

export function clearTokens() {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
}
