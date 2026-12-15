import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StackActions } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { Button, Icon } from '@/components-next';
import { useAppDispatch, useAppSelector } from '@/hooks';
import i18n from '@/i18n';
import type { TabBarExcludedScreenParamList } from '@/navigation/tabs/AppTabs';
import { selectUser } from '@/store/auth/authSelectors';
import { contactActions } from '@/store/contact/contactActions';
import { selectContactById } from '@/store/contact/contactSelectors';
import { CloseIcon } from '@/svg-icons';
import { useTailwind } from '@/theme/useTailwind';
import { showToast } from '@/utils/toastUtils';

import {
  ZENLEAD_FIELDS,
  isLinkField,
  zenLeadChanges,
  zenLeadDraft,
  zenLeadUpdate,
} from './utils/zenLead';

type EditZenLeadScreenProps = NativeStackScreenProps<TabBarExcludedScreenParamList, 'EditZenLead'>;

const EditZenLeadScreen = ({ navigation, route }: EditZenLeadScreenProps) => {
  const tailwind = useTailwind();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const { contactId } = route.params;
  const contact = useAppSelector(state => selectContactById(state, contactId));
  const user = useAppSelector(selectUser);

  // Both are fixed when the form opens, so a profile update arriving meanwhile
  // is not mistaken for an edit and overwritten.
  const [initialAttributes] = useState(() => contact?.customAttributes);
  const [draft, setDraft] = useState(() => zenLeadDraft(initialAttributes));
  const [isSaving, setIsSaving] = useState(false);

  const close = () => navigation.dispatch(StackActions.pop());

  const save = async () => {
    const changes = zenLeadChanges(initialAttributes, draft);
    if (Object.keys(changes).length === 0) {
      close();
      return;
    }

    setIsSaving(true);
    try {
      await dispatch(
        contactActions.updateCustomAttributes({
          contactId,
          customAttributes: zenLeadUpdate(changes, user?.name || user?.email || '', new Date()),
        }),
      ).unwrap();
      showToast({ message: i18n.t('ZENLEAD.SAVE_SUCCESS') });
      close();
    } catch {
      showToast({ message: i18n.t('ZENLEAD.SAVE_ERROR') });
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={tailwind.style('flex-1 bg-white')}>
      <View style={tailwind.style('h-14 flex-row items-center gap-1 px-1')}>
        <Pressable
          onPress={close}
          disabled={isSaving}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={i18n.t('ZENLEAD.CANCEL')}
          style={tailwind.style('h-12 w-12 items-center justify-center')}>
          <Icon icon={<CloseIcon stroke={tailwind.color('text-gray-950')} />} size={24} />
        </Pressable>
        <Text
          numberOfLines={1}
          style={tailwind.style('flex-1 text-lg leading-6 font-inter-medium-24 text-gray-950')}>
          {i18n.t('ZENLEAD.EDIT_TITLE')}
        </Text>
      </View>
      <KeyboardAwareScrollView
        bottomOffset={24}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={tailwind.style('px-4 pt-1 pb-4 gap-4')}>
        {ZENLEAD_FIELDS.map(field => {
          const label = i18n.t(`ZENLEAD.FIELDS.${field.toUpperCase()}`);
          return (
            <View key={field} style={tailwind.style('gap-1.5')}>
              <Text
                style={tailwind.style('text-sm leading-[18px] font-inter-medium-24 text-gray-950')}>
                {label}
              </Text>
              <TextInput
                value={draft[field]}
                onChangeText={value => setDraft(current => ({ ...current, [field]: value }))}
                editable={!isSaving}
                accessibilityLabel={label}
                keyboardType={isLinkField(field) ? 'url' : 'default'}
                keyboardAppearance={tailwind.isDark ? 'dark' : 'light'}
                autoCapitalize={isLinkField(field) ? 'none' : 'sentences'}
                autoCorrect={!isLinkField(field)}
                style={tailwind.style(
                  'min-h-[48px] px-3.5 rounded-[10px] border border-gray-500 text-base leading-[22px] font-inter-420-20 text-gray-950',
                )}
              />
            </View>
          );
        })}
      </KeyboardAwareScrollView>
      <View
        style={tailwind.style(
          'px-4 pt-3 border-t border-t-blackA-A3',
          `pb-[${Math.max(insets.bottom, 12)}px]`,
        )}>
        <Button
          text={i18n.t('ZENLEAD.SAVE')}
          handlePress={save}
          disabled={isSaving}
          isLoading={isSaving}
        />
      </View>
    </SafeAreaView>
  );
};

export default EditZenLeadScreen;
