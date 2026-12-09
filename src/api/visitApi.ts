import type { VisitComment, VisitHistory } from '../types';
import { apiFetch } from './client';

export const visitApi = {
  comments: {
    async getComments(visitId: string): Promise<VisitComment[]> {
      return apiFetch<VisitComment[]>(`/api/visits/${visitId}/comments`);
    },

    async createComment(visitId: string, comment: Omit<VisitComment, 'id' | 'visitId' | 'createdAt' | 'updatedAt'>): Promise<VisitComment> {
      return apiFetch<VisitComment>(`/api/visits/${visitId}/comments`, {
        method: 'POST',
        retries: 0, // Creation has no idempotency key; a retry may duplicate it.
        body: JSON.stringify(comment)
      });
    },

    async updateComment(visitId: string, commentId: string, content: string): Promise<VisitComment> {
      return apiFetch<VisitComment>(`/api/visits/${visitId}/comments/${commentId}`, {
        method: 'PUT',
        retries: 0,
        body: JSON.stringify({ content })
      });
    },

    async deleteComment(visitId: string, commentId: string): Promise<void> {
      await apiFetch<{ deleted: boolean }>(`/api/visits/${visitId}/comments/${commentId}`, {
        method: 'DELETE',
        retries: 0
      });
    }
  },

  history: {
    async getHistory(visitId: string, action?: string, limit?: number): Promise<VisitHistory[]> {
      const params = new URLSearchParams();
      if (action) params.append('action', action);
      if (limit) params.append('limit', limit.toString());
      const query = params.toString();
      return apiFetch<VisitHistory[]>(`/api/visits/${visitId}/history${query ? `?${query}` : ''}`);
    }
  }
};

