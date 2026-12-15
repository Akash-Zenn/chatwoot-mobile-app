import { createAsyncThunk } from '@reduxjs/toolkit';
import { ContactService } from './contactService';

import type { Contact } from '@/types';
import { ContactLabelsPayload, UpdateContactAttributesPayload } from './contactTypes';

export const contactActions = {
  updateCustomAttributes: createAsyncThunk<Contact, UpdateContactAttributesPayload>(
    'contact/updateCustomAttributes',
    async (payload, { rejectWithValue }) => {
      try {
        return await ContactService.updateCustomAttributes(payload);
      } catch (error) {
        const message = error instanceof Error ? error.message : '';
        return rejectWithValue(message);
      }
    },
  ),
  getContactLabels: createAsyncThunk<
    {
      contactId: number;
      labels: string[];
    },
    ContactLabelsPayload
  >('contact/getContactLabels', async (payload, { rejectWithValue }) => {
    try {
      const response = await ContactService.getContactLabels(payload);
      const { payload: labels } = response;
      return { contactId: payload.contactId, labels };
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      return rejectWithValue(message);
    }
  }),
};
