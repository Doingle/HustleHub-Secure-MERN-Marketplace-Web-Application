const env = import.meta.env;

export const config = {
  apiBaseUrl: (env.VITE_API_URL || '/api').replace(/\/$/, ''),
  useMocks: env.VITE_USE_MOCKS !== 'false',
  idleTimeoutMinutes: Number(env.VITE_IDLE_TIMEOUT_MINUTES) || 15,
  isTest: env.MODE === 'test',
};