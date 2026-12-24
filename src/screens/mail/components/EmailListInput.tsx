import React from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { useTailwind } from '@/theme/useTailwind';
import i18n from '@/i18n';
import { Icon } from '@/components-next';
import { EMAIL_REGEX } from '@/constants';
import { CloseIcon } from '@/svg-icons';
import { MAIL_DRAFT_LIMITS } from '../mailDraftApi';

type Props = {
  label: string;
  addresses: string[];
  onChange: (addresses: string[]) => void;
  /** Text typed but not added yet; the parent blocks Save and Send while it's set. */
  pending: string;
  onPendingChange: (text: string) => void;
  /** Addresses already on the email (To and the other list), compared case-insensitively. */
  taken: string[];
  editable: boolean;
  onError: (message: string) => void;
};

/** CC or BCC: a list of addresses shown as chips, added one at a time. */
export const EmailListInput = ({
  label,
  addresses,
  onChange,
  pending,
  onPendingChange,
  taken,
  editable,
  onError,
}: Props) => {
  const tailwind = useTailwind();

  const add = () => {
    const address = pending.trim();
    if (!address) return;
    if (!EMAIL_REGEX.test(address)) {
      onError(i18n.t('MAIL_DRAFTS.FIELDS.INVALID_ADDRESS', { address }));
      return;
    }
    const seen = [...taken, ...addresses].map(item => item.toLowerCase());
    // A repeat, or an address already on the email, is dropped like the server does.
    if (!seen.includes(address.toLowerCase())) {
      if (addresses.length >= MAIL_DRAFT_LIMITS.copies) {
        onError(
          i18n.t('MAIL_DRAFTS.FIELDS.COPIES_LIMIT', {
            field: label,
            count: MAIL_DRAFT_LIMITS.copies,
          }),
        );
        return;
      }
      onChange([...addresses, address]);
    }
    onPendingChange('');
  };

  const remove = (address: string) => onChange(addresses.filter(item => item !== address));

  return (
    <View style={tailwind.style('gap-2')}>
      <Text style={tailwind.style('text-sm font-inter-420-20 text-gray-950')}>{label}</Text>
      {addresses.length > 0 && (
        <View style={tailwind.style('flex-row flex-wrap gap-2')}>
          {addresses.map(address => (
            <View
              key={address}
              style={tailwind.style(
                'flex-row items-center gap-1 pl-2.5 pr-1.5 py-1 rounded-lg bg-blackA-A4',
              )}>
              <Text style={tailwind.style('text-sm text-gray-950')}>{address}</Text>
              {editable && (
                <Pressable
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={i18n.t('MAIL_DRAFTS.FIELDS.REMOVE_COPY', { address })}
                  onPress={() => remove(address)}>
                  <Icon icon={<CloseIcon />} size={14} />
                </Pressable>
              )}
            </View>
          ))}
        </View>
      )}
      {editable && (
        <View style={tailwind.style('flex-row items-center gap-2')}>
          <TextInput
            testID={`mail-draft-${label.toLowerCase()}-input`}
            style={tailwind.style(
              'flex-1 h-10 py-2 px-3 rounded-xl text-base font-inter-normal-20 text-gray-950 bg-blackA-A4',
            )}
            value={pending}
            onChangeText={onPendingChange}
            onSubmitEditing={add}
            placeholder={i18n.t('MAIL_DRAFTS.FIELDS.COPY_PLACEHOLDER')}
            placeholderTextColor={tailwind.color('text-gray-700')}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="done"
            blurOnSubmit={false}
          />
          <Pressable
            accessibilityRole="button"
            disabled={!pending.trim()}
            onPress={add}
            style={tailwind.style('h-10 px-3 justify-center rounded-xl bg-gray-100')}>
            <Text
              style={tailwind.style(
                'text-sm font-inter-medium-24',
                pending.trim() ? 'text-blue-800' : 'text-gray-500',
              )}>
              {i18n.t('MAIL_DRAFTS.FIELDS.ADD_COPY')}
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
};
