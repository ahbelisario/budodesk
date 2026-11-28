import { api } from './client';
import { getLanguage } from '../i18n';

export type LegalDoc = { key: 'privacy' | 'terms' | 'dpa'; title: string; body: string };
export type PlatformLegal = { version: string; date: string; docs: LegalDoc[] };

export type ConsentPerson = {
  user_id: number; name: string; self: boolean; accepted: boolean;
  image_rights: boolean | null; sensitive_data: boolean | null;
};
export type PendingDojo = {
  dojo_id: number; name: string; slug: string; logo_url: string | null; color_primary: string | null;
  version: string; updated_at: string | null; privacy_policy: string; people: ConsentPerson[];
};
export type PendingConsents = { platform: PlatformLegal | null; dojos: PendingDojo[] };

export type ConsentAnswer = {
  platform_version?: string;
  dojos?: { dojo_id: number; version: string; people: { user_id: number; image_rights?: boolean; sensitive_data?: boolean }[] }[];
};

export type LegalTemplate = { key: string; country: string; lang: 'es' | 'en'; title: string; suggested: boolean };
export type RenderedTemplate = { key: string; lang: 'es' | 'en'; title: string; body: string; pending: string[] };
export type ConsentRecord = {
  document: 'privacy_notice' | 'terms' | 'minor_consent' | 'image_rights' | 'dpa' | 'sensitive_data';
  version: string; accepted: number; created_at: string; on_behalf_of: number | null; on_behalf_of_name: string | null;
};
export type DojoPrivacy = { name: string; privacy_policy: string | null; privacy_version: string; privacy_updated_at: string | null; terms_conditions: string | null };

export const legalApi = {
  platform: (lang = getLanguage()) => api.public.get<PlatformLegal>('/legal/platform', { lang }),
  dojoPrivacy: (slug: string) => api.public.get<DojoPrivacy>(`/account/dojos/${encodeURIComponent(slug)}/privacy`),
  pending: () => api.get<PendingConsents>('/me/consents/pending', { lang: getLanguage() }),
  accept: (b: ConsentAnswer) => api.post<PendingConsents>('/me/consents', b),
  pendingForToken: (token: string) => api.public.get<PendingConsents>('/account/password/consents', { token, lang: getLanguage() }),
  // Admin del dojo
  templates: () => api.get<LegalTemplate[]>('/dojo/legal/templates'),
  render: (key: string) => api.post<RenderedTemplate>(`/dojo/legal/templates/${encodeURIComponent(key)}/render`),
  stats: () => api.get<{ version: string; members: number; accepted: number }>('/dojo/legal/stats'),
  memberHistory: (userId: number) => api.get<ConsentRecord[]>(`/dojo/legal/members/${userId}`),
};
