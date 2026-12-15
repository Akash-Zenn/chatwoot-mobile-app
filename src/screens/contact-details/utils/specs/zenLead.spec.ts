import {
  canEditZenLead,
  hasZenLeadProfile,
  isZenLeadAttribute,
  zenLeadChanges,
  zenLeadDetails,
  zenLeadDraft,
  zenLeadUpdate,
} from '../zenLead';

const attributes = {
  company: 'Forge',
  zenleadMatch: 'Likely',
  zenleadPersonId: 'p_1',
  zenleadTitle: ' Head of Events ',
  zenleadCompanySize: 250,
  zenleadLinkedin: 'https://www.linkedin.com/in/jane/',
  zenleadWebsite: 'javascript:alert(1)',
};

describe('zenLead', () => {
  it('shows a profile only for contacts ZenLead has looked up', () => {
    expect(hasZenLeadProfile(attributes)).toBe(true);
    expect(hasZenLeadProfile({ company: 'Forge' })).toBe(false);
    expect(hasZenLeadProfile(undefined)).toBe(false);
  });

  it('allows edits only on a profile with a lookup id', () => {
    expect(canEditZenLead(attributes)).toBe(true);
    expect(canEditZenLead({ zenleadMatch: 'Likely' })).toBe(false);
  });

  it('recognises the ZenLead attribute keys', () => {
    expect(isZenLeadAttribute('zenlead_match')).toBe(true);
    expect(isZenLeadAttribute('company')).toBe(false);
  });

  it('lists the filled fields and links only web addresses', () => {
    expect(zenLeadDetails(attributes)).toEqual([
      { field: 'title', href: null, text: 'Head of Events' },
      { field: 'company_size', href: null, text: '250' },
      {
        field: 'linkedin',
        href: 'https://www.linkedin.com/in/jane/',
        text: 'linkedin.com/in/jane',
      },
      { field: 'website', href: null, text: 'javascript:alert(1)' },
    ]);
  });

  it('returns no changes for an untouched draft', () => {
    expect(zenLeadChanges({ zenleadTitle: 'CEO' }, zenLeadDraft({ zenleadTitle: 'CEO' }))).toEqual(
      {},
    );
  });

  it('returns changed fields under their API keys, completing links and keeping cleared values', () => {
    const draft = {
      ...zenLeadDraft(attributes),
      title: '',
      company_size: '500',
      website: 'acme.com',
    };
    expect(zenLeadChanges(attributes, draft)).toEqual({
      zenlead_title: '',
      zenlead_company_size: '500',
      zenlead_website: 'https://acme.com',
    });
  });

  it('records who edited the profile and when', () => {
    expect(
      zenLeadUpdate({ zenlead_title: 'CEO' }, 'Jane', new Date('2026-12-15T07:00:00Z')),
    ).toEqual({
      zenlead_title: 'CEO',
      zenlead_edited_by: 'Jane',
      zenlead_edited_at: '2026-12-15T07:00:00.000Z',
    });
  });
});
