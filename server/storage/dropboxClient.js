import fs from 'node:fs/promises';

export async function getDropboxAccessToken({ secretsPath, fetchImpl = fetch }) {
  const secrets = JSON.parse(await fs.readFile(secretsPath, 'utf8'));
  const { APP_KEY, APP_SECRET, REFRESH_TOKEN } = secrets;
  if (!APP_KEY || !APP_SECRET || !REFRESH_TOKEN) {
    throw new Error('Missing APP_KEY, APP_SECRET, or REFRESH_TOKEN in dropbox_secrets.json');
  }

  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: REFRESH_TOKEN,
    client_id: APP_KEY,
    client_secret: APP_SECRET,
  });

  const res = await fetchImpl('https://api.dropboxapi.com/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  const data = await res.json();
  if (!res.ok || !data.access_token) {
    throw new Error(`Dropbox token refresh failed: ${data.error_description || res.status}`);
  }
  return data.access_token;
}
