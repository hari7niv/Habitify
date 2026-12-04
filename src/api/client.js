const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function getCookie(name) {
  const match = document.cookie
    .split('; ')
    .find((row) => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split('=')[1]) : null;
}

/**
 * Shared fetch wrapper for all frontend API calls.
 * Sends HttpOnly session cookies and attaches X-CSRF-Token on mutating requests.
 */
export async function apiRequest(path, options = {}) {
  const { headers, method = 'GET', ...rest } = options;
  const upperMethod = method.toUpperCase();
  const csrfToken = MUTATING_METHODS.has(upperMethod) ? getCookie('csrfToken') : null;

  const res = await fetch(path, {
    method: upperMethod,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {}),
      ...headers,
    },
    ...rest,
  });

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    const message = data?.message || data?.error || `Request failed (${res.status})`;
    const error = new Error(message);
    error.status = res.status;
    throw error;
  }

  return data;
}
