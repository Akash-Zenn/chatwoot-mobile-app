import { apiService } from '@/services/APIService';

/**
 * Emails to customers that wait for someone on the team before they go out (the
 * ZenSpace chat agent's drafts). Same API as the web dashboard's Mail page:
 * /api/v1/accounts/:account_id/mail_drafts.
 */

export type MailDraftStatus = 'pending' | 'sending' | 'sent' | 'discarded' | 'failed';
export type MailDraftKind = 'chat' | 'estimate';

export interface MailDraftFile {
  signed_id: string;
  filename: string;
  content_type: string;
  byte_size: number;
  file_url: string;
}

export interface MailDraft {
  id: number;
  code: string;
  kind: MailDraftKind;
  status: MailDraftStatus;
  to_email: string;
  cc_emails: string[];
  bcc_emails: string[];
  subject: string;
  /** Empty for estimates: their email is built from the estimate. */
  message: string | null;
  estimate_headline: string | null;
  has_pdf: boolean;
  pdf: { filename: string; byte_size: number; file_url: string } | null;
  files: MailDraftFile[];
  customer_name: string | null;
  error: string | null;
  /** Unix seconds. */
  created_at: number;
  decided_at: number | null;
  decided_by_name: string | null;
  /** The conversation is assigned to the signed-in user. */
  mine: boolean;
  conversation: { id: number; inbox_name: string; assignee_name: string | null };
}

export interface MailDraftEdit {
  subject: string;
  to_email: string;
  cc_emails: string[];
  bcc_emails: string[];
  /** Signed ids of the attached files: the whole list each time. */
  files: string[];
  /** Only for follow-ups (kind chat). */
  message?: string;
}

export interface PickedFile {
  uri: string;
  name: string;
  type: string;
}

/** The limits the server enforces (MailDraft). */
export const MAIL_DRAFT_LIMITS = {
  copies: 20,
  files: 10,
  filesMaxBytes: 25 * 1024 * 1024,
  messageMaxLength: 5000,
};

type Payload<T> = { payload: T };

/** The server's own message for a failed request, if it sent one. */
export const mailDraftErrorMessage = (error: unknown, fallback: string) => {
  const data = (error as { response?: { data?: { error?: string; message?: string } } })?.response
    ?.data;
  return data?.error || data?.message || fallback;
};

export const MailDraftApi = {
  async list() {
    const { data } = await apiService.get<Payload<MailDraft[]>>('mail_drafts');
    return data.payload;
  },

  async get(id: number) {
    const { data } = await apiService.get<Payload<MailDraft>>(`mail_drafts/${id}`);
    return data.payload;
  },

  async update(id: number, edit: MailDraftEdit) {
    const { data } = await apiService.put<Payload<MailDraft>>(`mail_drafts/${id}`, edit);
    return data.payload;
  },

  async deliver(id: number, edit: MailDraftEdit) {
    const { data } = await apiService.post<Payload<MailDraft>>(`mail_drafts/${id}/deliver`, edit);
    return data.payload;
  },

  async discard(id: number) {
    const { data } = await apiService.post<Payload<MailDraft>>(`mail_drafts/${id}/discard`);
    return data.payload;
  },

  /** Uploads a file for attaching; returns what the draft's `files` list needs. */
  async upload(file: PickedFile): Promise<{ signedId: string; fileUrl: string }> {
    const form = new FormData();
    // React Native's FormData takes a file as { uri, name, type }.
    form.append('attachment', file as unknown as Blob);
    const { data } = await apiService.post<{ blob_id: string; file_url: string }>('upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return { signedId: data.blob_id, fileUrl: data.file_url };
  },
};
