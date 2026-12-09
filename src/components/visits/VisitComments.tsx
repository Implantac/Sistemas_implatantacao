import React, { useState, useRef } from 'react';
import { MessageSquare, Send, Edit2, Trash2, Reply, User, Paperclip } from 'lucide-react';
import { VisitComment } from '../../types';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface VisitCommentsProps {
  visitId: string;
  comments: VisitComment[];
  currentUserId: string;
  onAddComment: (content: string, parentId?: string) => Promise<void>;
  onEditComment: (commentId: string, content: string) => Promise<void>;
  onDeleteComment: (commentId: string) => Promise<void>;
  readOnly?: boolean;
}

export default function VisitComments({
  visitId,
  comments,
  currentUserId,
  onAddComment,
  onEditComment,
  onDeleteComment,
  readOnly = false
}: VisitCommentsProps) {
  const [newComment, setNewComment] = useState('');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const inFlight = useRef(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || inFlight.current) return;

    inFlight.current = true;
    setFailure(null);
    setSubmitting(true);
    try {
      await onAddComment(newComment, replyingTo || undefined);
      setNewComment('');
      setReplyingTo(null);
    } catch (error) {
      setFailure('Não foi possível confirmar o envio. Recarregue os comentários e confira se ele foi salvo antes de tentar novamente.');
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  };

  const handleEdit = async (commentId: string) => {
    if (!editContent.trim() || inFlight.current) return;

    inFlight.current = true;
    setFailure(null);
    setSubmitting(true);
    try {
      await onEditComment(commentId, editContent);
      setEditingId(null);
      setEditContent('');
    } catch (error) {
      setFailure('Não foi possível confirmar a edição. Recarregue os comentários e confira o resultado antes de tentar novamente.');
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    if (inFlight.current || !confirm('Tem certeza que deseja excluir este comentário?')) return;
    inFlight.current = true;
    setFailure(null);
    setSubmitting(true);
    try {
      await onDeleteComment(commentId);
    } catch {
      setFailure('Não foi possível confirmar a exclusão. Comentários com respostas ou anexos não podem ser excluídos. Recarregue e confira o resultado antes de tentar novamente.');
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  };

  const startEdit = (comment: VisitComment) => {
    setEditingId(comment.id);
    setEditContent(comment.content);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditContent('');
  };

  const startReply = (commentId: string) => {
    setReplyingTo(commentId);
    textareaRef.current?.focus();
  };

  const renderComment = (comment: VisitComment, isReply = false) => {
    const isAuthor = comment.userId === currentUserId;
    const isEditing = editingId === comment.id;

    return (
      <div
        key={comment.id}
        className={`${isReply ? 'ml-12 mt-3' : 'mt-4'} bg-white rounded-lg border-2 border-gray-200 p-4 hover:border-gray-300 transition-colors`}
      >
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            {/* Avatar */}
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold">
              {comment.user.avatar ? (
                <img src={comment.user.avatar} alt={comment.user.name} className="w-full h-full rounded-full" />
              ) : (
                <User className="w-5 h-5" />
              )}
            </div>

            {/* User info */}
            <div>
              <p className="font-semibold text-gray-900">{comment.user.name}</p>
              <p className="text-xs text-gray-500">
                {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true, locale: ptBR })}
                {comment.isEdited && <span className="ml-2">(editado)</span>}
              </p>
            </div>
          </div>

          {/* Actions */}
          {isAuthor && !readOnly && !isEditing && (
            <div className="flex items-center gap-2">
              <button
                disabled={submitting}
                onClick={() => startEdit(comment)}
                className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                title="Editar"
              >
                <Edit2 className="w-4 h-4" />
              </button>
              <button
                disabled={submitting}
                onClick={() => handleDelete(comment.id)}
                className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                title="Excluir"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Content */}
        {isEditing ? (
          <div className="space-y-2">
            <textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
              rows={3}
              autoFocus
            />
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleEdit(comment.id)}
                disabled={submitting || !editContent.trim()}
                className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Salvar
              </button>
              <button
                onClick={cancelEdit}
                className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg font-medium transition-colors"
              >
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <>
            <p className="text-gray-700 whitespace-pre-wrap">{comment.content}</p>

            {/* Legacy attachment URLs are unverified; do not render them as links. */}
            {Array.isArray(comment.attachments) && comment.attachments.length > 0 && (
              <div className="mt-3 flex items-center gap-2 text-sm text-gray-600" role="note">
                <Paperclip className="w-4 h-4" />
                <span>Anexos antigos indisponíveis até validação segura.</span>
              </div>
            )}

            {/* Reply button */}
            {!readOnly && !isReply && (
              <button
                disabled={submitting}
                onClick={() => startReply(comment.id)}
                className="mt-3 flex items-center gap-2 text-sm text-gray-600 hover:text-blue-600 transition-colors"
              >
                <Reply className="w-4 h-4" />
                <span>Responder</span>
              </button>
            )}
          </>
        )}

        {/* Replies */}
        {comment.replies && comment.replies.length > 0 && (
          <div className="mt-4 space-y-3">
            {comment.replies.map((reply) => renderComment(reply, true))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {failure && <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800">{failure}</div>}
      {/* New comment form */}
      {!readOnly && (
        <form onSubmit={handleSubmit} className="bg-gray-50 rounded-xl p-4 border-2 border-gray-200">
          {replyingTo && (
            <div className="mb-3 flex items-center justify-between bg-blue-50 px-3 py-2 rounded-lg">
              <span className="text-sm text-blue-700">Respondendo ao comentário...</span>
              <button
                type="button"
                onClick={() => setReplyingTo(null)}
                className="text-blue-700 hover:text-blue-900"
              >
                ✕
              </button>
            </div>
          )}

          <textarea
            ref={textareaRef}
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder={replyingTo ? "Escreva sua resposta..." : "Adicione um comentário..."}
            className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
            rows={3}
          />

          <div className="mt-3 flex items-center justify-between">
            <p className="text-sm text-gray-500">
              Menções e notificações ainda não estão disponíveis nesta tela.
            </p>
            <button
              type="submit"
              disabled={submitting || !newComment.trim()}
              className="flex items-center gap-2 px-5 py-2.5 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <Send className="w-4 h-4" />
              <span>{replyingTo ? 'Responder' : 'Comentar'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Comments list */}
      {comments.length > 0 ? (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <MessageSquare className="w-5 h-5" />
            {comments.length} {comments.length === 1 ? 'Comentário' : 'Comentários'}
          </h3>
          {comments.map((comment) => renderComment(comment))}
        </div>
      ) : (
        <div className="text-center py-12 bg-gray-50 rounded-xl border-2 border-dashed border-gray-300">
          <MessageSquare className="w-12 h-12 text-gray-400 mx-auto mb-3" />
          <p className="text-gray-600 font-medium">Nenhum comentário ainda</p>
          <p className="text-sm text-gray-500 mt-1">
            {readOnly ? 'Esta visita não possui comentários' : 'Seja o primeiro a comentar'}
          </p>
        </div>
      )}
    </div>
  );
}
