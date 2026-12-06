import 'dotenv/config';
import path from 'node:path';

export function loadConfig(env = process.env) {
  const sessionSecret = env.SESSION_SECRET;
  if (!sessionSecret) {
    throw new Error('SESSION_SECRET environment variable is required');
  }
  const databaseUrl = env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL environment variable is required');
  }
  return {
    port: Number(env.PORT || 3000),
    nodeEnv: env.NODE_ENV || 'development',
    sessionSecret,
    databaseUrl,
    storageMode: env.STORAGE_MODE || 'local',
    photosDir: path.resolve(env.PHOTOS_DIR || 'photos'),
    storageDirs: {
      nodeA: path.resolve(env.STORAGE_1_DIR || 'storage_1'),
      nodeB: path.resolve(env.STORAGE_2_DIR || 'storage_2'),
      nodeC: path.resolve(env.STORAGE_3_DIR || 'storage_3'),
    },
    cloud: {
      driveFolderId: env.DRIVE_FOLDER_ID || '',
      googleClientSecretPath: path.resolve(env.GOOGLE_CLIENT_SECRET_PATH || 'client_secret.json'),
      googleTokenPath: path.resolve(env.GOOGLE_TOKEN_PATH || 'token.json'),
      dropboxSecretsPath: path.resolve(env.DROPBOX_SECRETS_PATH || 'dropbox_secrets.json'),
    },
  };
}
