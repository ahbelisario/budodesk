import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { api } from './client';

export type TicketStatus = 'open' | 'in_progress' | 'waiting' | 'resolved';
export type TicketCategory = 'problem' | 'question' | 'idea' | 'billing';
export type TicketMessage = {
  id: number; user_id: number; user_name: string | null; from_support: boolean; body: string;
  attachment_url: string | null; created_at: string;
};
export type Ticket = {
  id: number; dojo_id: number; dojo_name: string; dojo_slug: string; user_id: number; user_name: string | null; user_email: string | null;
  category: TicketCategory; subject: string; status: TicketStatus; last_reply_by: 'dojo' | 'support';
  context: { app_version?: string; platform?: string; path?: string; user_agent?: string } | null;
  created_at: string; updated_at: string; resolved_at: string | null; messages: number;
};
export type TicketDetail = Omit<Ticket, 'messages'> & { messages: TicketMessage[] };
export type NewTicket = { category: TicketCategory; subject: string; body: string; attachment_url?: string | null };

// Última pantalla que visitó (fuera de soporte): se manda como contexto del caso
let lastPath = '';
export const rememberPath = (p: string) => { if (!p.startsWith('/support')) lastPath = p; };

function context() {
  return {
    app_version: String(Constants.expoConfig?.version ?? ''),
    platform: Platform.OS,
    path: lastPath || undefined,
    user_agent: Platform.OS === 'web' && typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 300) : undefined,
  };
}

/** Sube una captura (uri local o blob: en web) y devuelve su URL */
export async function uploadSupportImage(uri: string, mime = 'image/jpeg') {
  const form = new FormData();
  if (Platform.OS === 'web') {
    const blob = await (await fetch(uri)).blob();
    form.append('file', blob, `captura.${blob.type.split('/')[1] || 'jpg'}`);
  } else {
    form.append('file', { uri, name: `captura.${mime.split('/')[1] || 'jpg'}`, type: mime } as unknown as Blob);
  }
  return api.upload<{ url: string }>('/support/attachments', form);
}

export const supportApi = {
  list: (status?: TicketStatus | 'active' | 'all') => api.get<Ticket[]>('/support/tickets', status ? { status } : undefined),
  create: (b: NewTicket) => api.post<TicketDetail>('/support/tickets', { ...b, context: context() }),
  get: (id: number) => api.get<TicketDetail>(`/support/tickets/${id}`),
  reply: (id: number, body: string, attachment_url?: string | null) => api.post<TicketDetail>(`/support/tickets/${id}/messages`, { body, attachment_url }),
  resolve: (id: number) => api.post<TicketDetail>(`/support/tickets/${id}/resolve`),
  // Plataforma (superadmin)
  all: (q: { status?: TicketStatus | 'active' | 'all'; q?: string }) =>
    api.get<{ tickets: Ticket[]; counts: Record<TicketStatus, number> }>('/platform/support/tickets', q),
  detail: (id: number) => api.get<TicketDetail>(`/platform/support/tickets/${id}`),
  answer: (id: number, body: string, status?: TicketStatus) => api.post<TicketDetail>(`/platform/support/tickets/${id}/messages`, { body, status }),
  setStatus: (id: number, status: TicketStatus) => api.patch<TicketDetail>(`/platform/support/tickets/${id}`, { status }),
};
