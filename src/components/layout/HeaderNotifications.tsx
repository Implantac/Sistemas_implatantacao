import React, { useEffect, useRef, useState } from 'react';
import { Bell } from 'lucide-react';
import { api } from '../../services/api';
import type { Notification } from '../../types';

type State = 'idle' | 'loading' | 'ready' | 'error';

const validRows = (value: unknown): value is Notification[] => Array.isArray(value) && value.length <= 50 &&
  value.every(item => item && typeof item.id === 'string' && typeof item.title === 'string' && typeof item.message === 'string' && typeof item.isRead === 'boolean') &&
  new Set(value.map(item => item.id)).size === value.length;

/** Pages are scoped to the current recipient and organization, not a global unread count. */
export const HeaderNotifications: React.FC<{ organizationId: string; userId?: string }> = ({ organizationId, userId }) => {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<State>('idle');
  const [rows, setRows] = useState<Notification[]>([]);
  const [attempt, setAttempt] = useState(0);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [writeError, setWriteError] = useState(false);
  const [confirmAll, setConfirmAll] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [pageError, setPageError] = useState(false);
  const generation = useRef(0);
  const pending = useRef(false);

  useEffect(() => {
    let active = true;
    const requestGeneration = ++generation.current;
    pending.current = false;
    setPendingId(null);
    setWriteError(false);
    setConfirmAll(false);
    setHasMore(false);
    setPageError(false);
    const cleanup = () => { active = false; if (generation.current === requestGeneration) generation.current++; };
    if (!open) return cleanup;
    setRows([]);
    if (!organizationId || !userId) {
      setState('error');
      return cleanup;
    }
    setState('loading');
    void api.platform.getNotifications(organizationId)
      .then(result => {
        if (!validRows(result)) {
          throw new Error('Resposta inválida');
        }
        if (active) { setRows(result); setHasMore(result.length === 50); setState('ready'); }
      })
      .catch(() => { if (active) { setRows([]); setState('error'); } });
    return cleanup;
  }, [open, organizationId, userId, attempt]);


  const markAsRead = async (id: string) => {
    if (!open || state !== 'ready' || !organizationId || !userId || pending.current || writeError) return;
    pending.current = true;
    setPendingId(id);
    const currentGeneration = generation.current;
    try {
      const result = await api.platform.markNotificationAsRead(organizationId, id);
      if (!result || result.id !== id || result.isRead !== true) throw new Error('Resposta inválida');
      if (generation.current === currentGeneration) {
        setRows(current => current.map(item => item.id === id ? { ...item, isRead: true } : item));
      }
    } catch {
      if (generation.current === currentGeneration) setWriteError(true);
    } finally {
      if (generation.current === currentGeneration) { pending.current = false; setPendingId(null); }
    }
  };

  const loadOlder = async () => {
    if (!open || state !== 'ready' || !organizationId || !userId || !hasMore || !rows.length || pending.current || writeError) return;
    pending.current = true;
    setPendingId('__page__');
    setPageError(false);
    const currentGeneration = generation.current;
    try {
      const result = await api.platform.getOlderNotifications(organizationId, rows[rows.length - 1].id);
      if (!validRows(result) || result.some(item => rows.some(existing => existing.id === item.id))) throw new Error('Resposta inválida');
      if (generation.current === currentGeneration) {
        setRows(current => [...current, ...result]);
        setHasMore(result.length === 50);
      }
    } catch {
      if (generation.current === currentGeneration) setPageError(true);
    } finally {
      if (generation.current === currentGeneration) { pending.current = false; setPendingId(null); }
    }
  };

  const markAllAsRead = async () => {
    if (!open || state !== 'ready' || !organizationId || !userId || pending.current || writeError || !confirmAll) return;
    pending.current = true;
    setPendingId('__all__');
    const currentGeneration = generation.current;
    try {
      const result = await api.platform.markAllNotificationsAsRead(organizationId);
      if (!result || !Number.isSafeInteger(result.updated) || result.updated < 0) throw new Error('Resposta inválida');
      if (generation.current === currentGeneration) {
        // Re-read rather than guessing about concurrent notifications or permission changes.
        setConfirmAll(false);
        setAttempt(n => n + 1);
      }
    } catch {
      if (generation.current === currentGeneration) setWriteError(true);
    } finally {
      if (generation.current === currentGeneration) { pending.current = false; setPendingId(null); }
    }
  };

  return <div className="relative">
    <button type="button" aria-label="Notificações" aria-expanded={open} onClick={() => setOpen(current => !current)} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"><Bell size={20}/></button>
    {open && <div className="absolute right-0 z-[99999] mt-3 w-96 max-w-[calc(100vw-2rem)] rounded-xl border bg-white p-4 shadow-xl dark:bg-gray-800" aria-label="Notificações recentes">
      <div className="flex justify-between gap-4"><h2 className="font-semibold">Notificações recentes</h2><button type="button" onClick={() => setOpen(false)}>Fechar</button></div>
      <p className="mt-1 text-xs text-gray-500">Até 50 por página, sem contagem total. Novas notificações aparecem ao atualizar a lista.</p>
      {state === 'ready' && <div className="mt-3 text-sm">
        {!confirmAll ? <button type="button" className="underline disabled:opacity-50" disabled={Boolean(pendingId) || writeError} onClick={() => setConfirmAll(true)}>Marcar todas como lidas</button> :
          <div><p>Marcar como lidas todas as suas notificações desta organização, inclusive as que não aparecem nesta lista?</p>
            <button type="button" className="mt-2 underline disabled:opacity-50" disabled={Boolean(pendingId) || writeError} onClick={() => void markAllAsRead()}>{pendingId === '__all__' ? 'Atualizando…' : 'Confirmar leitura de todas'}</button>
            <button type="button" className="ml-4 underline" disabled={Boolean(pendingId)} onClick={() => setConfirmAll(false)}>Cancelar</button></div>}
      </div>}
      {writeError && <div role="alert" className="mt-3 text-sm text-red-700">Não foi possível confirmar a leitura. A alteração pode ter sido salva; atualize a lista antes de tentar novamente. <button type="button" className="underline" onClick={() => setAttempt(n => n + 1)}>Atualizar lista</button></div>}
      {state === 'loading' || state === 'idle' ? <p role="status" className="p-4 text-sm">Carregando notificações...</p> :
       state === 'error' ? <div role="alert" className="p-4 text-sm text-red-700">Não foi possível carregar as notificações. <button type="button" className="underline" onClick={() => setAttempt(n => n + 1)}>Tentar novamente</button></div> :
       rows.length === 0 ? <p className="p-4 text-sm">Nenhuma notificação nesta consulta.</p> :
       <ul className="mt-3 max-h-80 overflow-auto">{rows.map(row => <li key={row.id} className="border-t py-3"><p className="font-medium">{row.title} {!row.isRead && <span className="text-xs text-blue-700">Não lida</span>}</p><p className="text-sm">{row.message}</p>{!row.isRead && <button type="button" aria-label={`Marcar ${row.title} como lida`} disabled={Boolean(pendingId) || writeError} onClick={() => void markAsRead(row.id)} className="mt-2 text-sm underline disabled:opacity-50">{pendingId === row.id ? 'Atualizando…' : 'Marcar como lida'}</button>}</li>)}</ul>}
      {state === 'ready' && <div className="mt-3 text-sm">
        {pageError && <p role="alert">Não foi possível carregar notificações anteriores. Você pode tentar novamente ou atualizar a lista.</p>}
        {hasMore && <button type="button" className="underline disabled:opacity-50" disabled={Boolean(pendingId) || writeError} onClick={() => void loadOlder()}>{pendingId === '__page__' ? 'Carregando…' : 'Carregar anteriores'}</button>}
        {!hasMore && rows.length > 0 && <p>Fim das notificações nesta consulta.</p>}
        <button type="button" className="ml-4 underline disabled:opacity-50" disabled={Boolean(pendingId)} onClick={() => setAttempt(n => n + 1)}>Atualizar notificações</button>
      </div>}
    </div>}
  </div>;
};
