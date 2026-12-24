import { createAsyncThunk } from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';

import type { AppDispatch, RootState } from '@/store';
import I18n from '@/i18n';
import { LAST_ACTIVE_TIMESTAMP_KEY } from '@/constants';
import { isServerAllowed } from '@/constants/servers';
import { logout } from '@/store/auth/authSlice';
import { callActions } from '@/store/call/callActions';
import { RecentSearches } from '@/screens/search/utils/recentSearches';
import { getVoipToken } from '@/services/voice/chatwootCalls';
import { showToast } from '@/utils/toastUtils';

import { SettingsService } from './settingsService';
import { settingsActions } from './settingsActions';
import { buildInstallationUrl, checkValidUrl, extractDomain } from './settingsUtils';

/**
 * Signs out of the current server and drops everything cached from it, so none
 * of it shows up after connecting to another server.
 *
 * Runs while the old server is still configured: unregistering this device's
 * push tokens needs its URL and the current session. `auth/logout` then resets
 * the user, tokens, accounts, conversations and every other cached slice (see
 * the root reducer); only `settings` is kept.
 */
const signOutAndClearSession = async (dispatch: AppDispatch, getState: () => RootState) => {
  const { auth, settings } = getState();

  if (auth.user) {
    await dispatch(callActions.endLocalCalls()).catch(() => {});
    const pushTokens = [settings.pushToken, getVoipToken()].filter(Boolean) as string[];
    // Best effort: the old server may be unreachable, which must not block the switch.
    await Promise.all(
      pushTokens.map(pushToken =>
        SettingsService.removeDevice({ push_token: pushToken }).catch(() => {}),
      ),
    );
  }

  await Promise.all([
    AsyncStorage.removeItem('cwCookie'),
    AsyncStorage.removeItem(LAST_ACTIVE_TIMESTAMP_KEY),
    RecentSearches.clearAll(),
  ]).catch(() => {});

  dispatch(logout());
};

const fail = (message: string) => {
  showToast({ message });
  return message;
};

export const serverActions = {
  /**
   * Connects to another Chatwoot server. The new server is checked first, so a
   * wrong URL changes nothing; when it answers and differs from the current one,
   * the user is signed out and the cache cleared before the URL is saved.
   */
  switchServer: createAsyncThunk<void, string, { state: RootState; dispatch: AppDispatch }>(
    'settings/switchServer',
    async (url, { dispatch, getState, rejectWithValue }) => {
      const host = extractDomain({ url });
      const installationUrl = buildInstallationUrl(host);

      if (!host || !isServerAllowed(host) || !checkValidUrl({ url: installationUrl })) {
        return rejectWithValue(fail(I18n.t('CONFIGURE_URL.ERROR')));
      }

      const isReachable = await SettingsService.verifyInstallationUrl(installationUrl);
      if (!isReachable) {
        return rejectWithValue(fail(I18n.t('CONFIGURE_URL.ERROR')));
      }

      const currentHost = getState().settings.baseUrl?.toLowerCase();
      if (host.toLowerCase() !== currentHost) {
        await signOutAndClearSession(dispatch, getState);
      }

      try {
        await dispatch(settingsActions.setInstallationUrl(url)).unwrap();
      } catch (error) {
        // setInstallationUrl already showed the error.
        return rejectWithValue(typeof error === 'string' ? error : I18n.t('CONFIGURE_URL.ERROR'));
      }
    },
  ),
};
