const env = import.meta.env;

export const config = {
  apiBaseUrl: (env.VITE_API_URL || '/api').replace(/\/$/, ''),
  idleTimeoutMinutes: Number(env.VITE_IDLE_TIMEOUT_MINUTES) || 15,
};