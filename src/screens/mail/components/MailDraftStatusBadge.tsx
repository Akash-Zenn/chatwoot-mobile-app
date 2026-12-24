import React from 'react';
import { Text, View } from 'react-native';

import { useTailwind } from '@/theme/useTailwind';
import i18n from '@/i18n';
import type { MailDraftStatus } from '../mailDraftApi';

const STATUS_STYLES: Record<MailDraftStatus, { badge: string; text: string }> = {
  pending: { badge: 'bg-amber-100', text: 'text-amber-900' },
  sending: { badge: 'bg-blue-100', text: 'text-blue-900' },
  sent: { badge: 'bg-green-100', text: 'text-green-900' },
  discarded: { badge: 'bg-gray-100', text: 'text-gray-800' },
  failed: { badge: 'bg-ruby-100', text: 'text-ruby-900' },
};

export const MailDraftStatusBadge = ({ status }: { status: MailDraftStatus }) => {
  const tailwind = useTailwind();
  const style = STATUS_STYLES[status] ?? STATUS_STYLES.discarded;
  return (
    <View style={tailwind.style('px-2 py-0.5 rounded-md', style.badge)}>
      <Text style={tailwind.style('text-xs font-inter-medium-24', style.text)}>
        {i18n.t(`MAIL_DRAFTS.STATUS.${status}`)}
      </Text>
    </View>
  );
};

/** "Dec 24, 10:41" for a Unix time in seconds. */
export const formatMailDraftTime = (seconds: number | null | undefined) =>
  seconds
    ? new Date(seconds * 1000).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : '';

export const formatFileSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};
