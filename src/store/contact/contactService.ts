import { apiService } from '@/services/APIService';
import type {
  ContactLabelsAPIResponse,
  ContactLabelsPayload,
  UpdateContactLabelsPayload,
  ContactConversationAPIResponse,
  ContactConversationPayload,
  ContactAPIResponse,
  UpdateContactAttributesPayload,
} from './contactTypes';
import type { Contact } from '@/types';
import { transformContact, transformConversation } from '@/utils/camelCaseKeys';

export class ContactService {
  // The server merges these into the contact's attributes, so only the changed ones are sent.
  static async updateCustomAttributes({
    contactId,
    customAttributes,
  }: UpdateContactAttributesPayload): Promise<Contact> {
    const response = await apiService.put<ContactAPIResponse>(`contacts/${contactId}`, {
      custom_attributes: customAttributes,
    });
    return transformContact(response.data.payload);
  }

  static async getContactLabels(payload: ContactLabelsPayload) {
    const { contactId } = payload;
    const response = await apiService.get<ContactLabelsAPIResponse>(`contacts/${contactId}/labels`);
    return response.data;
  }

  static async updateContactLabels(
    payload: UpdateContactLabelsPayload,
  ): Promise<ContactLabelsAPIResponse> {
    const { contactId, labels } = payload;
    const response = await apiService.post<ContactLabelsAPIResponse>(
      `contacts/${contactId}/labels`,
      { labels },
    );
    return response.data;
  }

  static async getContactConversations(
    payload: ContactConversationPayload,
  ): Promise<ContactConversationAPIResponse> {
    const { contactId } = payload;
    const response = await apiService.get<ContactConversationAPIResponse>(
      `contacts/${contactId}/conversations`,
    );
    const transformedResponse = response.data.payload.map(transformConversation);
    return {
      payload: transformedResponse,
    };
  }
}
