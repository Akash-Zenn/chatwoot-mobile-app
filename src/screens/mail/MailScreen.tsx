import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackActions, useFocusEffect, useNavigation } from '@react-navigation/native';

import { useTailwind } from '@/theme/useTailwind';
import i18n from '@/i18n';
import { useAppSelector } from '@/hooks';
import { selectCurrentUserAccountId } from '@/store/auth/authSelectors';
import { PaneHeader } from '@/navigation/split/PaneHeader';
import { useTabBarHeight } from '@/utils';

import { MailDraft, MailDraftApi, mailDraftErrorMessage } from './mailDraftApi';
import { MailDraftStatusBadge, formatMailDraftTime } from './components/MailDraftStatusBadge';

const TABS = ['MINE', 'PENDING', 'ALL'] as const;
type Tab = (typeof TABS)[number];

const filterFor: Record<Tab, (draft: MailDraft) => boolean> = {
  MINE: draft => draft.mine,
  PENDING: draft => draft.status === 'pending',
  ALL: () => true,
};

const MailDraftRow = ({ draft, onPress }: { draft: MailDraft; onPress: () => void }) => {
  const tailwind = useTailwind();
  return (
    <Pressable
      testID={`mail-draft-${draft.id}`}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) =>
        tailwind.style('px-4 py-3 border-b border-b-blackA-A3', pressed ? 'bg-gray-50' : '')
      }>
      <View style={tailwind.style('flex-row items-center gap-2')}>
        <Text
          numberOfLines={1}
          style={tailwind.style('flex-1 text-base font-inter-medium-24 text-gray-950')}>
          {draft.customer_name || draft.to_email}
        </Text>
        <Text style={tailwind.style('text-xs text-gray-700')}>
          {formatMailDraftTime(draft.created_at)}
        </Text>
      </View>
      <Text numberOfLines={1} style={tailwind.style('pt-1 text-sm text-gray-950')}>
        {draft.subject}
      </Text>
      <View style={tailwind.style('flex-row items-center gap-2 pt-2')}>
        <MailDraftStatusBadge status={draft.status} />
        <Text style={tailwind.style('text-xs text-gray-700')}>
          {i18n.t(`MAIL_DRAFTS.KIND.${draft.kind}`)}
        </Text>
        <Text numberOfLines={1} style={tailwind.style('flex-1 text-xs text-gray-700 text-right')}>
          {draft.conversation.inbox_name} · #{draft.conversation.id}
        </Text>
      </View>
    </Pressable>
  );
};

/** The Mail tab: emails waiting for the team, as on the web dashboard's Mail page. */
const MailScreen = () => {
  const tailwind = useTailwind();
  const navigation = useNavigation();
  const tabBarHeight = useTabBarHeight();
  const accountId = useAppSelector(selectCurrentUserAccountId);

  const [tab, setTab] = useState<Tab>('PENDING');
  const [drafts, setDrafts] = useState<MailDraft[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const requestId = useRef(0);

  const fetchDrafts = useCallback(async () => {
    const id = ++requestId.current;
    try {
      const list = await MailDraftApi.list();
      if (id !== requestId.current) return;
      setDrafts(list);
      setLoadError('');
    } catch (error) {
      if (id !== requestId.current) return;
      setLoadError(mailDraftErrorMessage(error, i18n.t('MAIL_DRAFTS.LOAD_ERROR')));
    }
  }, []);

  // Another account's emails must not linger while this one's load.
  useEffect(() => {
    setDrafts(null);
    setLoadError('');
    fetchDrafts();
  }, [accountId, fetchDrafts]);

  // Reload whenever the tab comes back into view, e.g. after sending one.
  useFocusEffect(
    useCallback(() => {
      fetchDrafts();
    }, [fetchDrafts]),
  );

  const onRefresh = async () => {
    setIsRefreshing(true);
    await fetchDrafts();
    setIsRefreshing(false);
  };

  const visibleDrafts = useMemo(() => (drafts ?? []).filter(filterFor[tab]), [drafts, tab]);
  const counts = useMemo(
    () => Object.fromEntries(TABS.map(key => [key, (drafts ?? []).filter(filterFor[key]).length])),
    [drafts],
  ) as Record<Tab, number>;

  const openDraft = (draft: MailDraft) => {
    navigation.dispatch(StackActions.push('MailDraft', { draftId: draft.id }));
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={tailwind.style('flex-1 bg-white')}>
      <PaneHeader title={i18n.t('MAIL_DRAFTS.TITLE')} />

      <View style={tailwind.style('px-4 pb-2')}>
        <View
          accessibilityRole="tablist"
          style={tailwind.style('flex-row p-0.5 rounded-xl bg-blackA-A4')}>
          {TABS.map(key => {
            const isSelected = tab === key;
            return (
              <Pressable
                key={key}
                testID={`mail-tab-${key.toLowerCase()}`}
                accessibilityRole="tab"
                accessibilityState={{ selected: isSelected }}
                onPress={() => setTab(key)}
                style={tailwind.style(
                  'flex-1 items-center py-1.5 rounded-[10px]',
                  isSelected ? 'bg-white' : '',
                )}>
                <Text
                  style={tailwind.style(
                    'text-sm',
                    isSelected ? 'font-inter-medium-24 text-gray-950' : 'text-gray-900',
                  )}>
                  {i18n.t(`MAIL_DRAFTS.TABS.${key}`)}
                  {drafts ? ` ${counts[key]}` : ''}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {drafts === null && !loadError ? (
        <View style={tailwind.style('flex-1 items-center justify-center')}>
          <ActivityIndicator />
        </View>
      ) : (
        <FlatList
          data={visibleDrafts}
          keyExtractor={draft => String(draft.id)}
          renderItem={({ item }) => <MailDraftRow draft={item} onPress={() => openDraft(item)} />}
          refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} />}
          contentContainerStyle={{ paddingBottom: tabBarHeight + 16, flexGrow: 1 }}
          ListHeaderComponent={
            loadError ? (
              <Text style={tailwind.style('px-4 py-3 text-sm text-ruby-900')}>{loadError}</Text>
            ) : null
          }
          ListEmptyComponent={
            loadError ? null : (
              <View style={tailwind.style('flex-1 items-center justify-center px-8 py-16')}>
                <Text style={tailwind.style('text-sm text-gray-700 text-center')}>
                  {i18n.t(`MAIL_DRAFTS.EMPTY.${tab}`)}
                </Text>
              </View>
            )
          }
        />
      )}
    </SafeAreaView>
  );
};

export default MailScreen;
