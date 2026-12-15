import { ContactService } from '../contactService';
import { apiService } from '@/services/APIService';
import { mockContactLabelsResponse } from './contactMockData';

jest.mock('@sentry/react-native', () => ({
  captureException: jest.fn(),
}));

jest.mock('@/i18n', () => ({
  t: (key: string) => key,
}));

jest.mock('@/utils/toastUtils', () => ({
  showToast: jest.fn(),
}));

jest.mock('@/services/APIService', () => ({
  apiService: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
  },
}));

describe('ContactService', () => {
  it('should get contact labels', async () => {
    (apiService.get as jest.Mock).mockResolvedValueOnce(mockContactLabelsResponse);

    const result = await ContactService.getContactLabels({ contactId: 1 });
    expect(apiService.get).toHaveBeenCalledWith('contacts/1/labels');
    expect(result).toEqual(mockContactLabelsResponse.data);
  });

  it('sends only the changed custom attributes and returns the updated contact', async () => {
    (apiService.put as jest.Mock).mockResolvedValueOnce({
      data: { payload: { id: 1, custom_attributes: { zenlead_title: 'CEO' } } },
    });

    const result = await ContactService.updateCustomAttributes({
      contactId: 1,
      customAttributes: { zenlead_title: 'CEO' },
    });
    expect(apiService.put).toHaveBeenCalledWith('contacts/1', {
      custom_attributes: { zenlead_title: 'CEO' },
    });
    expect(result).toEqual({ id: 1, customAttributes: { zenleadTitle: 'CEO' } });
  });
});
