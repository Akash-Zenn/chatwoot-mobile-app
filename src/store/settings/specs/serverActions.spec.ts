import AsyncStorage from '@react-native-async-storage/async-storage';
import { serverActions } from '../serverActions';
import { SettingsService } from '../settingsService';
import { settingsActions } from '../settingsActions';

jest.mock('@/i18n', () => ({ t: (key: string) => key }));
jest.mock('@/utils/toastUtils', () => ({ showToast: jest.fn() }));
jest.mock('@/store/call/callActions', () => ({
  callActions: { endLocalCalls: jest.fn(() => ({ type: 'calls/endLocalCalls' })) },
}));
jest.mock('@/services/voice/chatwootCalls', () => ({ getVoipToken: jest.fn(() => null) }));
jest.mock('@/screens/search/utils/recentSearches', () => ({
  RecentSearches: { clearAll: jest.fn(() => Promise.resolve()) },
}));
jest.mock('../settingsService', () => ({
  SettingsService: {
    verifyInstallationUrl: jest.fn(),
    removeDevice: jest.fn(() => Promise.resolve()),
  },
}));
jest.mock('../settingsActions', () => ({
  settingsActions: { setInstallationUrl: jest.fn() },
}));

const state = (baseUrl: string, signedIn = true) => ({
  auth: { user: signedIn ? { id: 1 } : null },
  settings: { baseUrl, pushToken: 'push-token' },
});

const run = (url: string, currentState: ReturnType<typeof state>) => {
  const dispatched: { type: string }[] = [];
  const dispatch: jest.Mock = jest.fn((action): unknown => {
    if (typeof action === 'function') return action(dispatch, () => currentState, undefined);
    if (action?.type === 'settings/setInstallationUrl') {
      dispatched.push(action);
      return { unwrap: () => Promise.resolve() };
    }
    dispatched.push(action);
    return Promise.resolve(action);
  });
  (settingsActions.setInstallationUrl as unknown as jest.Mock).mockImplementation(
    (payload: string) => ({ type: 'settings/setInstallationUrl', payload }),
  );
  return serverActions
    .switchServer(url)(dispatch, () => currentState as never, undefined)
    .then(result => ({ result, types: dispatched.map(action => action.type) }));
};

describe('switchServer', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (SettingsService.verifyInstallationUrl as jest.Mock).mockResolvedValue(true);
  });

  it('signs out and clears the cache before saving a different server', async () => {
    const { result, types } = await run('localhost:3000', state('157-180-19-204.sslip.io'));

    expect(result.type).toBe('settings/switchServer/fulfilled');
    expect(SettingsService.verifyInstallationUrl).toHaveBeenCalledWith('http://localhost:3000/');
    expect(SettingsService.removeDevice).toHaveBeenCalledWith({ push_token: 'push-token' });
    expect(AsyncStorage.removeItem).toHaveBeenCalledWith('cwCookie');
    expect(types.indexOf('auth/logout')).toBeGreaterThan(-1);
    expect(types.indexOf('auth/logout')).toBeLessThan(types.indexOf('settings/setInstallationUrl'));
  });

  it('keeps the session when the server does not change', async () => {
    const { result, types } = await run(
      'https://157-180-19-204.sslip.io',
      state('157-180-19-204.sslip.io'),
    );

    expect(result.type).toBe('settings/switchServer/fulfilled');
    expect(types).not.toContain('auth/logout');
    expect(types).toContain('settings/setInstallationUrl');
  });

  it('changes nothing when the new server does not answer', async () => {
    (SettingsService.verifyInstallationUrl as jest.Mock).mockResolvedValue(false);

    const { result, types } = await run('localhost:3000', state('157-180-19-204.sslip.io'));

    expect(result.type).toBe('settings/switchServer/rejected');
    expect(types).not.toContain('auth/logout');
    expect(types).not.toContain('settings/setInstallationUrl');
  });
});
