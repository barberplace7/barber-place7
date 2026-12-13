/**
 * Maintenance switch. Set to `true`, commit and push to block all logins
 * (login API returns 503 and /admin, /kasir pages redirect to /login).
 * Set back to `false` and push to reopen.
 */
export const MAINTENANCE_MODE = true;

export const MAINTENANCE_RESPONSE = {
  error: 'Service Unavailable',
  message: 'The server could not establish a connection to the database.',
} as const;
