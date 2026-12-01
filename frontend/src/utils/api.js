export async function readApiJson(response, fallbackMessage) {
  const text = await response.text();
  let data = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      if (!response.ok) {
        throw new Error(`The API server is unavailable (status ${response.status}).`);
      }
      throw new Error(fallbackMessage || 'The server returned an invalid response.');
    }
  }

  if (!response.ok) {
    throw new Error(data?.detail || fallbackMessage || `Request failed with status ${response.status}.`);
  }

  return data;
}
