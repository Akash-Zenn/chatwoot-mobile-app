import { toCustomAttributeKey } from '@/utils/camelCaseKeys';

// ZenLead's profile of a lead, as the ZenSpace agent writes it onto the contact
// (zenlead_* custom attributes): how sure ZenLead is of its match, what it found,
// and what the customer said about it in the chat.
const PREFIX = 'zenlead_';

export const ZENLEAD_FIELDS = [
  'title',
  'seniority',
  'company',
  'industry',
  'company_size',
  'location',
  'linkedin',
  'website',
] as const;

export type ZenLeadField = (typeof ZENLEAD_FIELDS)[number];
export type ZenLeadDraft = Record<ZenLeadField, string>;

type Attributes = Record<string, unknown> | null | undefined;

const LINK_FIELDS: readonly ZenLeadField[] = ['linkedin', 'website'];
const WEB_LINK = /^https?:\/\//i;

export const isLinkField = (field: ZenLeadField) => LINK_FIELDS.includes(field);

export const isZenLeadAttribute = (attributeKey: string) => attributeKey.startsWith(PREFIX);

export const zenLeadValue = (attributes: Attributes, key: string) => {
  const value = attributes?.[toCustomAttributeKey(`${PREFIX}${key}`)];
  return value === null || value === undefined ? '' : String(value).trim();
};

export const hasZenLeadProfile = (attributes: Attributes) =>
  Boolean(zenLeadValue(attributes, 'match'));

// The agent records an edit against its ZenLead lookup, so only a profile it
// wrote (one with a lookup id) can be edited.
export const canEditZenLead = (attributes: Attributes) =>
  Boolean(zenLeadValue(attributes, 'person_id'));

export const zenLeadDetails = (attributes: Attributes) =>
  ZENLEAD_FIELDS.map(field => {
    const value = zenLeadValue(attributes, field);
    // Only web links open: a contact's attributes can hold any text.
    const href = isLinkField(field) && WEB_LINK.test(value) ? value : null;
    const text = href ? value.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/+$/, '') : value;
    return { field, href, text };
  }).filter(detail => detail.text);

export const zenLeadDraft = (attributes: Attributes) =>
  Object.fromEntries(
    ZENLEAD_FIELDS.map(field => [field, zenLeadValue(attributes, field)]),
  ) as ZenLeadDraft;

// A link typed without its scheme still opens: "acme.com" → https://acme.com.
const cleaned = (field: ZenLeadField, value: string) => {
  const text = value.trim();
  return isLinkField(field) && text && !WEB_LINK.test(text) ? `https://${text}` : text;
};

/** The edited fields, keyed as the API expects them. */
export const zenLeadChanges = (attributes: Attributes, draft: ZenLeadDraft) =>
  Object.fromEntries(
    ZENLEAD_FIELDS.map(field => [field, cleaned(field, draft[field])] as const)
      .filter(([field, value]) => value !== zenLeadValue(attributes, field))
      .map(([field, value]) => [`${PREFIX}${field}`, value]),
  );

/** The changes plus who made them and when, which the agent logs. */
export const zenLeadUpdate = (changes: Record<string, string>, editedBy: string, at: Date) => ({
  ...changes,
  [`${PREFIX}edited_by`]: editedBy,
  [`${PREFIX}edited_at`]: at.toISOString(),
});
