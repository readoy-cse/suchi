export async function api(path, options = {}) {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`/api${path}`, {
    ...options,
    headers,
    credentials: "include",
  });
  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    if (payload?.message) throw new Error(payload.message);
    if (response.status === 404) throw new Error("API route not found (404). Restart the local backend or deploy the latest backend to the API host.");
    if (response.status >= 500) throw new Error(`Unable to reach the API server (${response.status}). Make sure the backend is running and try again.`);
    throw new Error(`API request failed (${response.status}). Please try again.`);
  }

  return payload ?? {};
}
