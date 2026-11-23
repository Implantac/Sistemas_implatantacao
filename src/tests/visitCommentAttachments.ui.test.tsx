import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import VisitComments from '../components/visits/VisitComments';
import type { VisitComment } from '../types';

describe('anexos legados em comentários de visitas', () => {
  it('não cria links para URLs não verificadas, inclusive nas respostas', () => {
    const comment = {
      id: '1', visitId: 'v', userId: 'u', user: { id: 'u', name: 'Gestora' },
      content: 'Comentário', mentions: [], isEdited: false, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
      attachments: [{ id: 'a', name: 'arquivo', url: 'https://example.invalid/arquivo' }],
      replies: [{ id: '2', visitId: 'v', userId: 'u', user: { id: 'u', name: 'Gestora' }, content: 'Resposta',
        mentions: [], isEdited: false, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
        attachments: [{ id: 'b', name: 'outro', url: 'javascript:alert(1)' }] }],
    } as unknown as VisitComment;
    const { container } = render(<VisitComments visitId="v" comments={[comment]} currentUserId="u" readOnly
      onAddComment={vi.fn()} onEditComment={vi.fn()} onDeleteComment={vi.fn()} />);
    expect(screen.getAllByText('Anexos antigos indisponíveis até validação segura.')).toHaveLength(2);
    expect(container.querySelectorAll('a')).toHaveLength(0);
  });
});
