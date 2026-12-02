const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

/**
 * Reusable fetch wrapper for SeedLink API requests.
 * Throws a descriptive error when the network or server returns a failure response.
 */
export async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;

  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json()
    : null;

  if (!response.ok) {
    const errorMessage =
      data?.message || `Request failed with status ${response.status}`;
    throw new Error(errorMessage);
  }

  return data;
}

/**
 * Checks whether the SeedLink Express backend is online and reachable.
 */
export async function checkBackendHealth() {
  return apiRequest('/health', { method: 'GET' });
}
