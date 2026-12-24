/**
 * Chatwoot servers the app can sign in to.
 *
 * Production is the only server a release build can use. Debug builds can also
 * pick the local Rails server or type any URL, which is how developers point a
 * simulator at their own backend.
 *
 * The URLs come from `.env` (EXPO_PUBLIC_* values are inlined at bundle time, so
 * changing them needs a Metro restart) and fall back to the values below.
 */

const DEFAULT_PRODUCTION_URL = 'https://157-180-19-204.sslip.io';
const DEFAULT_LOCAL_URL = 'http://localhost:3000';

/** The host (and port, if any) of a URL, lowercased: `https://a.b:1/x` → `a.b:1`. */
export const hostOfUrl = (url: string) =>
  url
    .trim()
    .replace(/^[a-z][a-z0-9+.-]*:\/\//i, '')
    .replace(/[/?#].*$/, '')
    .toLowerCase();

export type ServerPresetId = 'production' | 'local';

export interface ServerPreset {
  id: ServerPresetId;
  label: string;
  url: string;
  host: string;
}

const preset = (id: ServerPresetId, label: string, url: string): ServerPreset => ({
  id,
  label,
  url,
  host: hostOfUrl(url),
});

export const PRODUCTION_SERVER = preset(
  'production',
  'Production',
  process.env.EXPO_PUBLIC_CHATWOOT_PRODUCTION_URL || DEFAULT_PRODUCTION_URL,
);

export const LOCAL_SERVER = preset(
  'local',
  'Localhost',
  process.env.EXPO_PUBLIC_CHATWOOT_LOCAL_URL || DEFAULT_LOCAL_URL,
);

/** Localhost and custom URLs are for development only. */
export const CAN_USE_DEV_SERVERS = __DEV__;

export const SERVER_PRESETS: ServerPreset[] = CAN_USE_DEV_SERVERS
  ? [PRODUCTION_SERVER, LOCAL_SERVER]
  : [PRODUCTION_SERVER];

/** Whether this build may connect to the given host. */
export const isServerAllowed = (host: string) =>
  CAN_USE_DEV_SERVERS || host.toLowerCase() === PRODUCTION_SERVER.host;

/** The preset a host belongs to, or undefined for a custom server. */
export const presetForHost = (host?: string | null) =>
  host ? SERVER_PRESETS.find(server => server.host === host.toLowerCase()) : undefined;
