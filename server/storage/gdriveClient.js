import fs from 'node:fs/promises';

export async function getDriveAccessToken({ clientSecretPath, tokenPath, fetchImpl = fetch }) {
  const secretJson = JSON.parse(await fs.readFile(clientSecretPath, 'utf8'));
  const tokenJson = JSON.parse(await fs.readFile(tokenPath, 'utf8'));
  const creds = secretJson.installed || secretJson.web || secretJson;

  const clientId = creds.client_id || tokenJson.client_id;
  const clientSecret = creds.client_secret || tokenJson.client_secret;
  const refreshToken = tokenJson.refresh_token;

  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error('Missing Google Drive OAuth client_id, client_secret, or refresh_token');
  }

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: refreshToken,
    grant_type: 'refresh_token',
  });

  const res = await fetchImpl('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  const data = await res.json();
  if (!res.ok || !data.access_token) {
    throw new Error(`Google Drive token refresh failed: ${data.error_description || res.status}`);
  }
  return data.access_token;
}
