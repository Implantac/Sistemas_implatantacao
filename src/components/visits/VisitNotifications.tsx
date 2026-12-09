import React, { useState, useEffect } from 'react';
import { Bell, BellOff, Clock, User, Settings, TestTube, Check, X } from 'lucide-react';
import { VisitNotificationSettings } from '../../types';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';

interface VisitNotificationsProps {
  visitId: string;
  onSave?: (settings: VisitNotificationSettings) => void;
  readOnly?: boolean;
}

export default function VisitNotifications({
  visitId,
  onSave,
  readOnly = false
}: VisitNotificationsProps) {
  const [settings, setSettings] = useState<VisitNotificationSettings>({
    enabled: true,
    reminderTimes: [1440, 60, 15], // 24h, 1h, 15min
    notifyAssignee: true,
    notifyCreator: true,
    notifyOnComment: true,
    notifyOnStatusChange: true
  });

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [showTestModal, setShowTestModal] = useState(false);

  useEffect(() => {
    loadSettings();
  }, [visitId]);

  const loadSettings = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/visits/${visitId}/notifications`);
      if (response.ok) {
        const data = await response.json();
        setSettings(data);
      }
    } catch (error) {
      console.error('Error loading notification settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (readOnly || !onSave) return;

    setSaving(true);
    try {
      await onSave(settings);
    } catch (error) {
      console.error('Error saving notification settings:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleTestReminder = async () => {
    setTesting(true);
    try {
      let userId = 'current-user-id';
      try {
        const storedUser = localStorage.getItem('authUser');
        if (storedUser) {
          const parsed = JSON.parse(storedUser) as { id?: string };
          if (parsed.id) {
            userId = parsed.id;
          }
        }
      } catch {
        userId = 'current-user-id';
      }

      const response = await fetch(`/api/visits/${visitId}/send-reminder`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId })
      });

      if (response.ok) {
        setShowTestModal(true);
      } else {
        alert('Erro ao enviar lembrete de teste');
      }
    } catch (error) {
      console.error('Error sending test reminder:', error);
      alert('Erro ao enviar lembrete de teste');
    } finally {
      setTesting(false);
    }
  };

  const toggleReminderTime = (minutes: number) => {
    if (readOnly) return;

    setSettings(prev => ({
      ...prev,
      reminderTimes: prev.reminderTimes.includes(minutes)
        ? prev.reminderTimes.filter(t => t !== minutes)
        : [...prev.reminderTimes, minutes].sort((a, b) => b - a) // Sort descending
    }));
  };

  const formatReminderTime = (minutes: number) => {
    if (minutes >= 1440) return `${Math.floor(minutes / 1440)} dia(s)`;
    if (minutes >= 60) return `${Math.floor(minutes / 60)} hora(s)`;
    return `${minutes} minuto(s)`;
  };

  const availableReminderTimes = [
    { minutes: 1440, label: '1 dia' },
    { minutes: 720, label: '12 horas' },
    { minutes: 360, label: '6 horas' },
    { minutes: 60, label: '1 hora' },
    { minutes: 30, label: '30 minutos' },
    { minutes: 15, label: '15 minutos' }
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {settings.enabled ? (
            <Bell className="w-6 h-6 text-blue-600" />
          ) : (
            <BellOff className="w-6 h-6 text-gray-400" />
          )}
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              Notificações
            </h3>
            <p className="text-sm text-gray-600">
              Configure lembretes e notificações para esta visita
            </p>
          </div>
        </div>

        {!readOnly && (
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleTestReminder}
              disabled={testing}
              className="flex items-center gap-2"
            >
              <TestTube className="w-4 h-4" />
              {testing ? 'Enviando...' : 'Testar Lembrete'}
            </Button>
            <Button
              type="button"
              onClick={handleSave}
              disabled={saving}
              size="sm"
            >
              {saving ? 'Salvando...' : 'Salvar'}
            </Button>
          </div>
        )}
      </div>

      {/* Master Toggle */}
      <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
        <div className="flex items-center gap-3">
          <Settings className="w-5 h-5 text-gray-600" />
          <div>
            <p className="font-medium text-gray-900">Ativar notificações</p>
            <p className="text-sm text-gray-600">Receber lembretes e atualizações desta visita</p>
          </div>
        </div>
        {!readOnly && (
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={settings.enabled}
              onChange={(e) => setSettings(prev => ({ ...prev, enabled: e.target.checked }))}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
          </label>
        )}
      </div>

      {settings.enabled && (
        <>
          {/* Reminder Times */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              <Clock className="w-4 h-4 inline mr-1" />
              Lembretes automáticos
            </label>
            <p className="text-sm text-gray-600 mb-4">
              Selecione quando deseja receber lembretes antes da visita
            </p>

            <div className="grid grid-cols-2 gap-3">
              {availableReminderTimes.map(({ minutes, label }) => (
                <label
                  key={minutes}
                  className={`flex items-center gap-3 p-3 rounded-lg border-2 cursor-pointer transition-colors ${
                    settings.reminderTimes.includes(minutes)
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  } ${readOnly ? 'cursor-default' : ''}`}
                >
                  {!readOnly && (
                    <input
                      type="checkbox"
                      checked={settings.reminderTimes.includes(minutes)}
                      onChange={() => toggleReminderTime(minutes)}
                      className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                    />
                  )}
                  <span className={`text-sm ${settings.reminderTimes.includes(minutes) ? 'font-medium text-blue-700' : 'text-gray-700'}`}>
                    {label} antes
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Notification Types */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              <User className="w-4 h-4 inline mr-1" />
              Tipos de notificação
            </label>
            <p className="text-sm text-gray-600 mb-4">
              Escolha quais eventos devem gerar notificações
            </p>

            <div className="space-y-3">
              <label className={`flex items-center justify-between p-3 rounded-lg border-2 cursor-pointer transition-colors ${
                settings.notifyAssignee
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              } ${readOnly ? 'cursor-default' : ''}`}>
                {!readOnly && (
                  <input
                    type="checkbox"
                    checked={settings.notifyAssignee}
                    onChange={(e) => setSettings(prev => ({ ...prev, notifyAssignee: e.target.checked }))}
                    className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                  />
                )}
                <div className="flex-1 ml-3">
                  <p className={`text-sm ${settings.notifyAssignee ? 'font-medium text-blue-700' : 'text-gray-700'}`}>
                    Notificar responsável
                  </p>
                  <p className="text-xs text-gray-600">
                    Enviar notificações para o usuário atribuído à visita
                  </p>
                </div>
              </label>

              <label className={`flex items-center justify-between p-3 rounded-lg border-2 cursor-pointer transition-colors ${
                settings.notifyCreator
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              } ${readOnly ? 'cursor-default' : ''}`}>
                {!readOnly && (
                  <input
                    type="checkbox"
                    checked={settings.notifyCreator}
                    onChange={(e) => setSettings(prev => ({ ...prev, notifyCreator: e.target.checked }))}
                    className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                  />
                )}
                <div className="flex-1 ml-3">
                  <p className={`text-sm ${settings.notifyCreator ? 'font-medium text-blue-700' : 'text-gray-700'}`}>
                    Notificar criador
                  </p>
                  <p className="text-xs text-gray-600">
                    Enviar notificações para quem criou a visita
                  </p>
                </div>
              </label>

              <label className={`flex items-center justify-between p-3 rounded-lg border-2 cursor-pointer transition-colors ${
                settings.notifyOnComment
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              } ${readOnly ? 'cursor-default' : ''}`}>
                {!readOnly && (
                  <input
                    type="checkbox"
                    checked={settings.notifyOnComment}
                    onChange={(e) => setSettings(prev => ({ ...prev, notifyOnComment: e.target.checked }))}
                    className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                  />
                )}
                <div className="flex-1 ml-3">
                  <p className={`text-sm ${settings.notifyOnComment ? 'font-medium text-blue-700' : 'text-gray-700'}`}>
                    Novos comentários
                  </p>
                  <p className="text-xs text-gray-600">
                    Notificar quando alguém comentar nesta visita
                  </p>
                </div>
              </label>

              <label className={`flex items-center justify-between p-3 rounded-lg border-2 cursor-pointer transition-colors ${
                settings.notifyOnStatusChange
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              } ${readOnly ? 'cursor-default' : ''}`}>
                {!readOnly && (
                  <input
                    type="checkbox"
                    checked={settings.notifyOnStatusChange}
                    onChange={(e) => setSettings(prev => ({ ...prev, notifyOnStatusChange: e.target.checked }))}
                    className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                  />
                )}
                <div className="flex-1 ml-3">
                  <p className={`text-sm ${settings.notifyOnStatusChange ? 'font-medium text-blue-700' : 'text-gray-700'}`}>
                    Mudanças de status
                  </p>
                  <p className="text-xs text-gray-600">
                    Notificar quando o status da visita for alterado
                  </p>
                </div>
              </label>
            </div>
          </div>
        </>
      )}

      {/* Test Reminder Modal */}
      <Modal isOpen={showTestModal} onClose={() => setShowTestModal(false)} title="Lembrete de teste">
        <div className="text-center py-6">
          <Check className="w-16 h-16 text-green-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Lembrete enviado!
          </h3>
          <p className="text-gray-600 mb-6">
            Um lembrete de teste foi enviado para o responsável pela visita.
          </p>
          <Button onClick={() => setShowTestModal(false)}>
            Entendi
          </Button>
        </div>
      </Modal>
    </div>
  );
}
