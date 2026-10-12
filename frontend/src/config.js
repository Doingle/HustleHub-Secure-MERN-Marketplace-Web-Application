//-----------------------------------------------------------
//config.js
//-----------------------------------------------------------

const env = import.meta.env;



/**=========================================================================**/
// Settings read from the Vite environment at build time, with safe defaults.
export const config =
{
  apiBaseUrl: (env.VITE_API_URL || '/api').replace(/\/$/, ''),
  idleTimeoutMinutes: Number(env.VITE_IDLE_TIMEOUT_MINUTES) || 15,
};

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
