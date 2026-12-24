import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { StackActions, useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import {
  pick,
  isErrorWithCode,
  errorCodes as documentPickerErrorCodes,
} from '@react-native-documents/picker';

import { useTailwind } from '@/theme/useTailwind';
import i18n from '@/i18n';
import { Button, Icon } from '@/components-next';
import { EMAIL_REGEX } from '@/constants';
import { FullScreenPage } from '@/navigation/split/FullScreenPage';
import { PageHeader } from '@/navigation/split/PageHeader';
import { AttachmentIcon, ChevronLeft, CloseIcon } from '@/svg-icons';
import { IOS_DESIGN } from '@/utils';
import { showToast } from '@/utils/toastUtils';
import type { TabBarExcludedScreenParamList } from '@/navigation/tabs/AppTabs';

import {
  MAIL_DRAFT_LIMITS,
  MailDraft,
  MailDraftApi,
  MailDraftEdit,
  mailDraftErrorMessage,
} from './mailDraftApi';
import { EmailListInput } from './components/EmailListInput';
import {
  MailDraftStatusBadge,
  formatFileSize,
  formatMailDraftTime,
} from './components/MailDraftStatusBadge';

/** An attached file; it has no signed id until its upload finishes. */
type FormFile = {
  key: string;
  signed_id?: string;
  filename: string;
  byte_size: number;
  file_url?: string;
};

type Action = 'save' | 'send' | 'discard';

const toFormFiles = (draft: MailDraft): FormFile[] =>
  draft.files.map(file => ({ ...file, key: file.signed_id }));

const MB = 1024 * 1024;

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => {
  const tailwind = useTailwind();
  return (
    <View style={tailwind.style('gap-2')}>
      <Text style={tailwind.style('text-sm font-inter-420-20 text-gray-950')}>{label}</Text>
      {children}
    </View>
  );
};

const Detail = ({ label, value }: { label: string; value: string }) => {
  const tailwind = useTailwind();
  return (
    <View style={tailwind.style('flex-row gap-3 py-1')}>
      <Text style={tailwind.style('w-28 text-sm text-gray-700')}>{label}</Text>
      <Text style={tailwind.style('flex-1 text-sm text-gray-950')}>{value}</Text>
    </View>
  );
};

/** One email from the Mail tab: details, editing, Send and Discard. */
const MailDraftScreen = () => {
  const tailwind = useTailwind();
  const navigation = useNavigation();
  const { draftId } = useRoute<RouteProp<TabBarExcludedScreenParamList, 'MailDraft'>>().params;

  const [draft, setDraft] = useState<MailDraft | null>(null);
  const [loadError, setLoadError] = useState('');
  const [busyAction, setBusyAction] = useState<Action | null>(null);

  const [toEmail, setToEmail] = useState('');
  const [ccEmails, setCcEmails] = useState<string[]>([]);
  const [bccEmails, setBccEmails] = useState<string[]>([]);
  const [ccPending, setCcPending] = useState('');
  const [bccPending, setBccPending] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [files, setFiles] = useState<FormFile[]>([]);

  const resetForm = (next: MailDraft) => {
    setDraft(next);
    setToEmail(next.to_email);
    setCcEmails(next.cc_emails);
    setBccEmails(next.bcc_emails);
    setCcPending('');
    setBccPending('');
    setSubject(next.subject);
    setMessage(next.message ?? '');
    setFiles(toFormFiles(next));
  };

  const load = useCallback(async () => {
    try {
      resetForm(await MailDraftApi.get(draftId));
      setLoadError('');
    } catch (error) {
      setLoadError(mailDraftErrorMessage(error, i18n.t('MAIL_DRAFTS.NOT_FOUND')));
    }
  }, [draftId]);

  useEffect(() => {
    load();
  }, [load]);

  const goBack = () => navigation.goBack();

  const isPending = draft?.status === 'pending';
  const isChat = draft?.kind === 'chat';
  const isUploading = files.some(file => !file.signed_id);
  const isBusy = busyAction !== null || isUploading;

  const filesBytes =
    files.reduce((sum, file) => sum + file.byte_size, 0) + (draft?.pdf?.byte_size ?? 0);

  const editPayload = (): MailDraftEdit => {
    const payload: MailDraftEdit = {
      subject: subject.trim(),
      to_email: toEmail.trim(),
      cc_emails: ccEmails,
      bcc_emails: bccEmails,
      files: files.map(file => file.signed_id).filter(Boolean) as string[],
    };
    if (isChat) payload.message = message.trim();
    return payload;
  };

  // Checked here so a typo is caught before the request; the server checks again.
  const formError = (): string | null => {
    const unadded = ccPending.trim()
      ? { address: ccPending.trim(), field: i18n.t('MAIL_DRAFTS.FIELDS.CC') }
      : bccPending.trim()
        ? { address: bccPending.trim(), field: i18n.t('MAIL_DRAFTS.FIELDS.BCC') }
        : null;
    if (unadded) return i18n.t('MAIL_DRAFTS.FIELDS.UNADDED_ADDRESS', unadded);
    if (!EMAIL_REGEX.test(toEmail.trim())) {
      return i18n.t('MAIL_DRAFTS.FIELDS.INVALID_ADDRESS', { address: toEmail.trim() || '""' });
    }
    return null;
  };

  const runAction = async (
    action: Action,
    request: () => Promise<MailDraft>,
    success: (updated: MailDraft) => string,
  ) => {
    setBusyAction(action);
    try {
      const updated = await request();
      resetForm(updated);
      showToast({ message: success(updated) });
    } catch (error) {
      showToast({ message: mailDraftErrorMessage(error, i18n.t('MAIL_DRAFTS.ACTION_ERROR')) });
      // A failed send leaves the email waiting with its error; show that.
      await load();
    } finally {
      setBusyAction(null);
    }
  };

  const validateThen = (run: () => void) => {
    const error = formError();
    if (error) {
      showToast({ message: error });
      return;
    }
    run();
  };

  const save = () =>
    draft &&
    validateThen(() =>
      runAction(
        'save',
        () => MailDraftApi.update(draft.id, editPayload()),
        () => i18n.t('MAIL_DRAFTS.SAVED'),
      ),
    );

  const send = () =>
    draft &&
    validateThen(() =>
      runAction(
        'send',
        () => MailDraftApi.deliver(draft.id, editPayload()),
        updated => i18n.t('MAIL_DRAFTS.SENT', { email: updated.to_email }),
      ),
    );

  const discard = () => {
    if (!draft) return;
    Alert.alert(
      i18n.t('MAIL_DRAFTS.CONFIRM_DISCARD_TITLE'),
      i18n.t('MAIL_DRAFTS.CONFIRM_DISCARD'),
      [
        { text: i18n.t('MAIL_DRAFTS.ACTIONS.CANCEL'), style: 'cancel' },
        {
          text: i18n.t('MAIL_DRAFTS.ACTIONS.DISCARD'),
          style: 'destructive',
          onPress: () =>
            runAction(
              'discard',
              () => MailDraftApi.discard(draft.id),
              () => i18n.t('MAIL_DRAFTS.DISCARDED'),
            ),
        },
      ],
    );
  };

  const openConversation = () => {
    if (!draft) return;
    navigation.dispatch(StackActions.push('ChatScreen', { conversationId: draft.conversation.id }));
  };

  const attachFile = async () => {
    if (files.length >= MAIL_DRAFT_LIMITS.files) {
      showToast({ message: i18n.t('MAIL_DRAFTS.FILES.LIMIT', { count: MAIL_DRAFT_LIMITS.files }) });
      return;
    }
    let picked;
    try {
      [picked] = await pick({ presentationStyle: 'formSheet' });
    } catch (error) {
      if (isErrorWithCode(error) && error.code === documentPickerErrorCodes.OPERATION_CANCELED) {
        return;
      }
      throw error;
    }
    if (!picked) return;

    const filename = picked.name ?? 'file';
    const byteSize = picked.size ?? 0;
    if (filesBytes + byteSize > MAIL_DRAFT_LIMITS.filesMaxBytes) {
      showToast({
        message: i18n.t('MAIL_DRAFTS.FILES.TOO_LARGE', {
          fileName: filename,
          size: MAIL_DRAFT_LIMITS.filesMaxBytes / MB,
        }),
      });
      return;
    }

    const key = `uploading-${Date.now()}`;
    setFiles(current => [...current, { key, filename, byte_size: byteSize }]);
    try {
      const { signedId, fileUrl } = await MailDraftApi.upload({
        uri: picked.uri,
        name: filename,
        type: picked.type ?? 'application/octet-stream',
      });
      setFiles(current =>
        current.map(file =>
          file.key === key
            ? { ...file, key: signedId, signed_id: signedId, file_url: fileUrl }
            : file,
        ),
      );
    } catch {
      setFiles(current => current.filter(file => file.key !== key));
      showToast({ message: i18n.t('MAIL_DRAFTS.FILES.UPLOAD_ERROR', { fileName: filename }) });
    }
  };

  const removeFile = (key: string) => setFiles(current => current.filter(file => file.key !== key));

  const openFile = (url?: string) => url && Linking.openURL(url);

  const inputStyle = tailwind.style(
    'py-2 px-3 rounded-xl text-base font-inter-normal-20 text-gray-950 bg-blackA-A4',
  );

  const header = IOS_DESIGN ? (
    <PageHeader title={i18n.t('MAIL_DRAFTS.TITLE')} onBack={goBack} />
  ) : (
    <View
      style={tailwind.style('flex-row items-center gap-3 px-4 py-3 border-b border-b-blackA-A3')}>
      <Pressable
        hitSlop={16}
        onPress={goBack}
        accessibilityRole="button"
        accessibilityLabel={i18n.t('CONVERSATION.HEADER.BACK')}>
        <Icon icon={<ChevronLeft stroke={tailwind.color('text-gray-950')} />} size={24} />
      </Pressable>
      <Text style={tailwind.style('text-lg font-inter-medium-24 text-gray-950')}>
        {i18n.t('MAIL_DRAFTS.TITLE')}
      </Text>
    </View>
  );

  const renderBody = () => {
    if (!draft) {
      return (
        <View style={tailwind.style('flex-1 items-center justify-center px-8')}>
          {loadError ? (
            <Text style={tailwind.style('text-sm text-ruby-900 text-center')}>{loadError}</Text>
          ) : (
            <ActivityIndicator />
          )}
        </View>
      );
    }

    const decided =
      draft.decided_at && (draft.status === 'sent' || draft.status === 'discarded')
        ? i18n.t('MAIL_DRAFTS.FIELDS.DECIDED', {
            status: i18n.t(`MAIL_DRAFTS.STATUS.${draft.status}`),
            name: draft.decided_by_name || i18n.t('MAIL_DRAFTS.FIELDS.DECIDED_UNKNOWN'),
          })
        : null;

    return (
      <KeyboardAwareScrollView
        keyboardShouldPersistTaps="handled"
        bottomOffset={24}
        contentContainerStyle={tailwind.style('px-4 pt-2 pb-12 gap-5')}>
        <View style={tailwind.style('gap-2')}>
          <View style={tailwind.style('flex-row items-center gap-2')}>
            <MailDraftStatusBadge status={draft.status} />
            <Text style={tailwind.style('text-sm text-gray-700')}>
              {i18n.t(`MAIL_DRAFTS.KIND.${draft.kind}`)}
            </Text>
          </View>
          <Text style={tailwind.style('text-xl font-inter-semibold-20 text-gray-950')}>
            {draft.subject}
          </Text>
          {decided && (
            <Text style={tailwind.style('text-sm text-gray-700')}>
              {decided} · {formatMailDraftTime(draft.decided_at)}
            </Text>
          )}
          {draft.error && (
            <Text style={tailwind.style('text-sm text-ruby-900')}>
              {i18n.t('MAIL_DRAFTS.FIELDS.LAST_ERROR', { error: draft.error })}
            </Text>
          )}
        </View>

        <View style={tailwind.style('p-3 rounded-xl bg-gray-50')}>
          <Detail
            label={i18n.t('MAIL_DRAFTS.FIELDS.CUSTOMER')}
            value={draft.customer_name || '—'}
          />
          <Detail
            label={i18n.t('MAIL_DRAFTS.FIELDS.INBOX')}
            value={draft.conversation.inbox_name}
          />
          <Detail
            label={i18n.t('MAIL_DRAFTS.FIELDS.ASSIGNEE')}
            value={draft.conversation.assignee_name || i18n.t('MAIL_DRAFTS.FIELDS.UNASSIGNED')}
          />
          <Detail
            label={i18n.t('MAIL_DRAFTS.FIELDS.CREATED')}
            value={formatMailDraftTime(draft.created_at)}
          />
          <Detail label={i18n.t('MAIL_DRAFTS.FIELDS.CODE')} value={draft.code} />
          <Pressable
            accessibilityRole="link"
            onPress={openConversation}
            style={tailwind.style('pt-2')}>
            <Text style={tailwind.style('text-sm font-inter-medium-24 text-blue-800')}>
              {i18n.t('MAIL_DRAFTS.ACTIONS.OPEN_CONVERSATION')} #{draft.conversation.id}
            </Text>
          </Pressable>
        </View>

        <Field label={i18n.t('MAIL_DRAFTS.FIELDS.TO')}>
          {isPending ? (
            <TextInput
              testID="mail-draft-to-input"
              style={inputStyle}
              value={toEmail}
              onChangeText={setToEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
          ) : (
            <Text style={tailwind.style('text-base text-gray-950')}>{draft.to_email}</Text>
          )}
        </Field>

        {(isPending || ccEmails.length > 0) && (
          <EmailListInput
            label={i18n.t('MAIL_DRAFTS.FIELDS.CC')}
            addresses={ccEmails}
            onChange={setCcEmails}
            pending={ccPending}
            onPendingChange={setCcPending}
            taken={[toEmail, ...bccEmails]}
            editable={isPending}
            onError={msg => showToast({ message: msg })}
          />
        )}
        {(isPending || bccEmails.length > 0) && (
          <EmailListInput
            label={i18n.t('MAIL_DRAFTS.FIELDS.BCC')}
            addresses={bccEmails}
            onChange={setBccEmails}
            pending={bccPending}
            onPendingChange={setBccPending}
            taken={[toEmail, ...ccEmails]}
            editable={isPending}
            onError={msg => showToast({ message: msg })}
          />
        )}

        <Field label={i18n.t('MAIL_DRAFTS.FIELDS.SUBJECT')}>
          {isPending ? (
            <TextInput
              testID="mail-draft-subject-input"
              style={inputStyle}
              value={subject}
              onChangeText={setSubject}
              maxLength={150}
            />
          ) : (
            <Text style={tailwind.style('text-base text-gray-950')}>{draft.subject}</Text>
          )}
        </Field>

        {isChat ? (
          <Field label={i18n.t('MAIL_DRAFTS.FIELDS.MESSAGE')}>
            {isPending ? (
              <>
                <TextInput
                  testID="mail-draft-message-input"
                  style={[inputStyle, tailwind.style('min-h-[160px]')]}
                  value={message}
                  onChangeText={setMessage}
                  multiline
                  textAlignVertical="top"
                  maxLength={MAIL_DRAFT_LIMITS.messageMaxLength}
                />
                <Text style={tailwind.style('text-xs text-gray-700')}>
                  {i18n.t('MAIL_DRAFTS.FIELDS.MESSAGE_HINT')}
                </Text>
              </>
            ) : (
              <Text style={tailwind.style('text-base text-gray-950')}>{draft.message}</Text>
            )}
          </Field>
        ) : (
          <Field label={i18n.t('MAIL_DRAFTS.FIELDS.ESTIMATE')}>
            {!!draft.estimate_headline && (
              <Text style={tailwind.style('text-base text-gray-950')}>
                {draft.estimate_headline}
              </Text>
            )}
            <Text style={tailwind.style('text-xs text-gray-700')}>
              {i18n.t('MAIL_DRAFTS.FIELDS.ESTIMATE_HINT')}
            </Text>
          </Field>
        )}

        <Field label={i18n.t('MAIL_DRAFTS.FILES.LABEL')}>
          {draft.pdf && (
            <Pressable
              onPress={() => openFile(draft.pdf?.file_url)}
              style={tailwind.style('flex-row items-center gap-2 p-3 rounded-xl bg-gray-50')}>
              <Icon icon={<AttachmentIcon stroke={tailwind.color('text-gray-700')} />} size={16} />
              <View style={tailwind.style('flex-1')}>
                <Text numberOfLines={1} style={tailwind.style('text-sm text-gray-950')}>
                  {draft.pdf.filename}
                </Text>
                <Text style={tailwind.style('text-xs text-gray-700')}>
                  {i18n.t('MAIL_DRAFTS.FILES.ESTIMATE_PDF')} · {formatFileSize(draft.pdf.byte_size)}
                </Text>
              </View>
            </Pressable>
          )}
          {files.map(file => (
            <Pressable
              key={file.key}
              onPress={() => openFile(file.file_url)}
              style={tailwind.style('flex-row items-center gap-2 p-3 rounded-xl bg-gray-50')}>
              <Icon icon={<AttachmentIcon stroke={tailwind.color('text-gray-700')} />} size={16} />
              <View style={tailwind.style('flex-1')}>
                <Text numberOfLines={1} style={tailwind.style('text-sm text-gray-950')}>
                  {file.filename}
                </Text>
                <Text style={tailwind.style('text-xs text-gray-700')}>
                  {file.signed_id
                    ? formatFileSize(file.byte_size)
                    : i18n.t('MAIL_DRAFTS.FILES.UPLOADING')}
                </Text>
              </View>
              {!file.signed_id ? (
                <ActivityIndicator size="small" />
              ) : (
                isPending && (
                  <Pressable
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel={i18n.t('MAIL_DRAFTS.FILES.REMOVE', {
                      fileName: file.filename,
                    })}
                    onPress={() => removeFile(file.key)}>
                    <Icon icon={<CloseIcon />} size={16} />
                  </Pressable>
                )
              )}
            </Pressable>
          ))}
          {!draft.pdf && files.length === 0 && (
            <Text style={tailwind.style('text-sm text-gray-700')}>
              {i18n.t('MAIL_DRAFTS.FILES.NONE')}
            </Text>
          )}
          {isPending && (
            <>
              <Pressable
                testID="mail-draft-attach"
                accessibilityRole="button"
                disabled={isBusy}
                onPress={attachFile}
                style={tailwind.style('self-start py-1')}>
                <Text style={tailwind.style('text-sm font-inter-medium-24 text-blue-800')}>
                  + {i18n.t('MAIL_DRAFTS.FILES.ADD')}
                </Text>
              </Pressable>
              <Text style={tailwind.style('text-xs text-gray-700')}>
                {i18n.t('MAIL_DRAFTS.FILES.HINT', {
                  count: MAIL_DRAFT_LIMITS.files,
                  size: MAIL_DRAFT_LIMITS.filesMaxBytes / MB,
                })}
              </Text>
            </>
          )}
        </Field>

        {isPending && (
          <View style={tailwind.style('gap-3 pt-2')}>
            <Button
              text={i18n.t('MAIL_DRAFTS.ACTIONS.SEND')}
              isLoading={busyAction === 'send'}
              disabled={isBusy}
              handlePress={send}
            />
            <Button
              variant="secondary"
              text={i18n.t('MAIL_DRAFTS.ACTIONS.SAVE')}
              isLoading={busyAction === 'save'}
              disabled={isBusy}
              handlePress={save}
            />
            <Button
              variant="secondary"
              isDestructive
              text={i18n.t('MAIL_DRAFTS.ACTIONS.DISCARD')}
              isLoading={busyAction === 'discard'}
              disabled={isBusy}
              handlePress={discard}
            />
          </View>
        )}
      </KeyboardAwareScrollView>
    );
  };

  if (IOS_DESIGN) {
    return (
      <FullScreenPage>
        {header}
        {renderBody()}
      </FullScreenPage>
    );
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={tailwind.style('flex-1 bg-white')}>
      {header}
      {renderBody()}
    </SafeAreaView>
  );
};

export default MailDraftScreen;
