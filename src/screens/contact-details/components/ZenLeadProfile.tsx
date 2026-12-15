import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { StackActions, useNavigation } from '@react-navigation/native';

import i18n from '@/i18n';
import { useIsInContactPane } from '@/navigation/split/SplitViewContext';
import { useTailwind } from '@/theme/useTailwind';
import { IOS_DESIGN } from '@/utils';
import { formatRelativeTime } from '@/utils/dateTimeUtils';
import { openURL } from '@/utils/urlUtils';

import { canEditZenLead, zenLeadDetails, zenLeadValue } from '../utils/zenLead';

type Badge = { key: string; style: string };

const NEUTRAL_BADGE = 'bg-gray-200 text-gray-900';
const MATCHES: Record<string, Badge> = {
  Matched: { key: 'MATCHED', style: 'bg-teal-200 text-teal-900' },
  Likely: { key: 'LIKELY', style: 'bg-amber-200 text-amber-900' },
  Unsure: { key: 'UNSURE', style: NEUTRAL_BADGE },
  'Not found': { key: 'NOT_FOUND', style: 'bg-ruby-200 text-ruby-900' },
};
const CUSTOMER_CHECKS: Record<string, Badge> = {
  Confirmed: { key: 'CONFIRMED', style: 'bg-teal-200 text-teal-900' },
  Corrected: { key: 'CORRECTED', style: 'bg-blue-200 text-blue-900' },
  'Not them': { key: 'NOT_THEM', style: 'bg-ruby-200 text-ruby-900' },
};

type ZenLeadProfileProps = {
  contactId: number;
  customAttributes: Record<string, unknown>;
};

export const ZenLeadProfile = ({ contactId, customAttributes }: ZenLeadProfileProps) => {
  const tailwind = useTailwind();
  const navigation = useNavigation();
  const isFlat = useIsInContactPane() || IOS_DESIGN;

  const match = zenLeadValue(customAttributes, 'match');
  const confidence = zenLeadValue(customAttributes, 'confidence');
  const customerCheck = zenLeadValue(customAttributes, 'customer_check');
  const details = zenLeadDetails(customAttributes);

  const matchBadge = MATCHES[match];
  const matchLabel = matchBadge ? i18n.t(`ZENLEAD.MATCH.${matchBadge.key}`) : match;
  const checkBadge = CUSTOMER_CHECKS[customerCheck];

  const badges = [
    {
      text: confidence
        ? i18n.t('ZENLEAD.MATCH_WITH_CONFIDENCE', { match: matchLabel, confidence })
        : matchLabel,
      style: matchBadge?.style ?? NEUTRAL_BADGE,
    },
    {
      text: checkBadge ? i18n.t(`ZENLEAD.CUSTOMER_CHECK.${checkBadge.key}`) : customerCheck,
      style: checkBadge?.style ?? NEUTRAL_BADGE,
    },
  ].filter(badge => badge.text);

  // Why there are no details: not them, nobody found, or an unsure match.
  const emptyKey =
    customerCheck === 'Not them' ? 'NOT_THEM' : match === 'Not found' ? 'NOT_FOUND' : 'UNSURE';

  const editedBy = zenLeadValue(customAttributes, 'edited_by');
  const editedAt = Date.parse(zenLeadValue(customAttributes, 'edited_at'));
  const showEdited = Boolean(editedBy) && !Number.isNaN(editedAt);

  return (
    <View>
      <View style={tailwind.style('flex-row items-center justify-between px-4 pb-3')}>
        <Text
          style={tailwind.style(
            'text-sm font-inter-medium-24 leading-[16px] tracking-[0.32px] text-gray-700',
          )}>
          {i18n.t('ZENLEAD.TITLE')}
        </Text>
        {canEditZenLead(customAttributes) ? (
          <Pressable
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={i18n.t('ZENLEAD.EDIT_TITLE')}
            onPress={() => navigation.dispatch(StackActions.push('EditZenLead', { contactId }))}>
            <Text
              style={tailwind.style('text-sm leading-[16px] font-inter-medium-24 text-blue-800')}>
              {i18n.t('ZENLEAD.EDIT')}
            </Text>
          </Pressable>
        ) : null}
      </View>
      <View
        style={[
          tailwind.style('rounded-[13px] mx-4 px-3 py-3 gap-3 bg-white'),
          isFlat ? null : styles.listShadow,
        ]}>
        <View style={tailwind.style('flex-row flex-wrap gap-1.5')}>
          {badges.map(badge => (
            <Text
              key={badge.text}
              style={tailwind.style(
                'px-2 py-0.5 rounded-md overflow-hidden text-xs leading-[18px] font-inter-medium-24',
                badge.style,
              )}>
              {badge.text}
            </Text>
          ))}
        </View>
        {match === 'Unsure' && details.length > 0 ? (
          <Text style={tailwind.style('text-cxs leading-[18px] font-inter-420-20 text-amber-900')}>
            {i18n.t('ZENLEAD.UNSURE_HINT')}
          </Text>
        ) : null}
        {details.length > 0 ? (
          details.map(({ field, href, text }) => (
            <View key={field} style={tailwind.style('flex-row gap-3')}>
              <Text
                style={tailwind.style(
                  'w-[112px] text-base leading-[22px] font-inter-normal-20 text-gray-900',
                )}>
                {i18n.t(`ZENLEAD.FIELDS.${field.toUpperCase()}`)}
              </Text>
              <Text
                selectable={!href}
                accessibilityRole={href ? 'link' : undefined}
                onPress={href ? () => openURL({ URL: href }) : undefined}
                style={tailwind.style(
                  'flex-1 text-base leading-[22px] font-inter-420-20',
                  href ? 'text-blue-800' : 'text-gray-950',
                )}>
                {text}
              </Text>
            </View>
          ))
        ) : (
          <Text style={tailwind.style('text-base leading-[22px] font-inter-420-20 text-gray-900')}>
            {i18n.t(`ZENLEAD.EMPTY.${emptyKey}`)}
          </Text>
        )}
        {showEdited ? (
          <Text style={tailwind.style('text-xs leading-4 font-inter-420-20 text-gray-700')}>
            {i18n.t('ZENLEAD.EDITED_BY', {
              name: editedBy,
              time: formatRelativeTime(Math.floor(editedAt / 1000)),
            })}
          </Text>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  listShadow: Platform.select({ android: { elevation: 4 } }) || {},
});
