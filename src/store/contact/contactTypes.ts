import { Contact, Conversation } from '@/types';
export interface ContactLabelsAPIResponse {
  payload: string[];
}

export interface ContactLabelsPayload {
  contactId: number;
}

export interface UpdateContactLabelsPayload {
  contactId: number;
  labels: string[];
}

export interface ContactConversationPayload {
  contactId: number;
}

export interface ContactConversationAPIResponse {
  payload: Conversation[];
}

export interface UpdateContactAttributesPayload {
  contactId: number;
  customAttributes: Record<string, string>;
}

export interface ContactAPIResponse {
  payload: Contact;
}
