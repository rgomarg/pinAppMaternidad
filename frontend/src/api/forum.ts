import { API_URL } from './config';

// Tipos de las respuestas de /thread, /message y /tag (ver backend/src/thread, message y tag)

export type Role = 'USER' | 'PRO' | 'ADMIN';

export interface Author {
  id: number;
  name: string;
  surname: string | null;
  avatarUrl: string | null;
  role: Role;
  isPediatrician: boolean;
}

export function authorDisplayName(author: Pick<Author, 'name' | 'surname'>) {
  return [author.name, author.surname].filter(Boolean).join(' ');
}

export interface Tag {
  id: number;
  name: string;
}

// Hashtag escrito por un usuario en el texto del hilo (nombre normalizado, sin #)
export interface Hashtag {
  id: number;
  name: string;
}

export interface HashtagSuggestion extends Hashtag {
  threadCount: number;
}

export interface ThreadSummary {
  id: number;
  title: string;
  content: string;
  createdAt: string;
  owner: Author;
  tags: Tag[];
  hashtags: Hashtag[];
  messageCount: number;
}

export interface ThreadPage {
  items: ThreadSummary[];
  page: number;
  limit: number;
  total: number;
}

export interface MessageNode {
  id: number;
  content: string;
  createdAt: string;
  likesCount: number;
  likedByMe: boolean;
  reportedByMe: boolean;
  parentId: number | null;
  author: Author;
  replies: MessageNode[];
}

export interface ThreadDetail extends ThreadSummary {
  reportedByMe: boolean;
  messages: MessageNode[];
}

export interface LikeState {
  likesCount: number;
  likedByMe: boolean;
}

// Lanza un Error con el mensaje del backend (NestJS devuelve { message } o { message: [] })
export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const message = Array.isArray(body?.message) ? body.message.join('\n') : body?.message;
    throw new Error(message ?? `Error del servidor: ${response.status}`);
  }

  // 204 No Content (DELETE)
  if (response.status === 204) return undefined as T;
  return response.json();
}

function query(params: Record<string, number | string | null | undefined>) {
  const entries = Object.entries(params).filter(([, value]) => value != null && value !== '');
  return entries.length
    ? `?${entries.map(([key, value]) => `${key}=${encodeURIComponent(String(value))}`).join('&')}`
    : '';
}

export const forumApi = {
  getTags: () => request<Tag[]>('/tag'),

  // Autocompletado del buscador: hashtags que contienen el texto (vacío = los más usados)
  searchHashtags: (q: string, limit = 10) => request<HashtagSuggestion[]>(`/hashtag${query({ q, limit })}`),

  getThreads: (params: { tagId?: number | null; hashtag?: string | null; page?: number; limit?: number } = {}) =>
    request<ThreadPage>(`/thread${query(params)}`),

  getThread: (id: number, userId?: number | null) => request<ThreadDetail>(`/thread/${id}${query({ userId })}`),

  createThread: (data: { title: string; content: string; ownerId: number; tagIds: number[] }) =>
    request<ThreadSummary>('/thread', { method: 'POST', body: JSON.stringify(data) }),

  deleteThread: (id: number, userId: number) =>
    request<void>(`/thread/${id}${query({ userId })}`, { method: 'DELETE' }),

  createMessage: (data: { content: string; authorId: number; threadId: number; parentId?: number }) =>
    request<MessageNode>('/message', { method: 'POST', body: JSON.stringify(data) }),

  deleteMessage: (id: number, userId: number) =>
    request<void>(`/message/${id}${query({ userId })}`, { method: 'DELETE' }),

  likeMessage: (id: number, userId: number) =>
    request<LikeState>(`/message/${id}/like`, { method: 'POST', body: JSON.stringify({ userId }) }),

  unlikeMessage: (id: number, userId: number) =>
    request<LikeState>(`/message/${id}/like${query({ userId })}`, { method: 'DELETE' }),
    
  createReport: (data: {
    targetType: 'THREAD' | 'MESSAGE';
    targetId: number;
    reporterId: number;
    comment: string;
  }) => request<{ id: number }>('/report', { method: 'POST', body: JSON.stringify(data) }),

  // Resumen del hilo generado con IA. Solo PRO: el backend (ProGuard) lo comprueba con proId
  getThreadSummary: (id: number, proId: number) =>
    request<{ summary: string }>(`/thread/${id}/summary${query({ proId })}`, { method: 'POST' }),

};
