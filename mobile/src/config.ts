import Constants from 'expo-constants';
import { Platform } from 'react-native';

/** The port the server listens on (server/.env PORT). */
const SERVER_PORT = 4000;

/**
 * Where is the API server? We work it out so you don't have to:
 *
 * 1. If you set EXPO_PUBLIC_API_URL (in mobile/.env), we use that.
 * 2. Web browser: the server runs on the same computer, so "localhost" works.
 * 3. Phone with Expo Go: the phone already reached your computer to load the app
 *    (hostUri is e.g. "192.168.1.20:8081"), so we use the same address with port 4000.
 * 4. Android emulator: 10.0.2.2 is how the emulator reaches your computer.
 */
function findApiUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, ''); // drop a trailing slash

  if (Platform.OS === 'web') return `http://localhost:${SERVER_PORT}`;

  const computerAddress = Constants.expoConfig?.hostUri?.split(':')[0];
  if (computerAddress) return `http://${computerAddress}:${SERVER_PORT}`;

  return Platform.OS === 'android' ? `http://10.0.2.2:${SERVER_PORT}` : `http://localhost:${SERVER_PORT}`;
}

export const API_URL = findApiUrl();

/**
 * The most we upload in one request: 4 MB. The hosting service (Vercel) accepts at most 4.5 MB,
 * so bigger photos are made smaller first (utils/shrinkPhoto.ts). A comparison shares it between its photos.
 */
export const MAX_UPLOAD_BYTES = 4_000_000;

/** Give up waiting for an analysis after 2 minutes. */
export const REQUEST_TIMEOUT_MS = 120_000;
