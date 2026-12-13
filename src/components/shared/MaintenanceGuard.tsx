'use client';
import { useEffect, useState } from 'react';

const REDIRECT_DELAY_MS = 3000;

const isGuardedApi = (input: RequestInfo | URL) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  return url.includes('/api/kasir/') || url.includes('/api/admin/');
};

/**
 * Watches every kasir/admin API call. When the server answers with the
 * maintenance 503, show the Service Unavailable notice and send the user
 * back to /login (the middleware clears the session there).
 */
export default function MaintenanceGuard() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const originalFetch = window.fetch;
    let triggered = false;

    window.fetch = async (input, init) => {
      const response = await originalFetch(input, init);
      if (!triggered && response.status === 503 && isGuardedApi(input)) {
        const body = await response.clone().json().catch(() => null);
        if (body?.error === 'Service Unavailable') {
          triggered = true;
          setShow(true);
          setTimeout(() => window.location.replace('/login'), REDIRECT_DELAY_MS);
        }
      }
      return response;
    };

    return () => {
      window.fetch = originalFetch;
    };
  }, []);

  if (!show) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm"></div>
      <div className="relative bg-white rounded-xl p-6 max-w-sm w-full mx-4 shadow-2xl text-center">
        <div className="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
          <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
        </div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Service Unavailable (503)</h3>
        <p className="text-gray-600 mb-6 whitespace-pre-line">
          {'The server could not establish a connection to the database.\nThe service is temporarily unavailable. Please try again later.'}
        </p>
        <button
          onClick={() => window.location.replace('/login')}
          className="w-full bg-red-600 text-white py-2.5 px-4 rounded-lg font-medium hover:bg-red-700 transition-colors"
        >
          OK
        </button>
      </div>
    </div>
  );
}
