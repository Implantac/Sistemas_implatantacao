import { useEffect } from 'react';

interface KeyboardShortcut {
  key: string;
  ctrlKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
  action: () => void;
  description: string;
}

export const useKeyboardShortcuts = (shortcuts: KeyboardShortcut[]) => {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const matchingShortcut = shortcuts.find(shortcut => {
        return (
          event.key.toLowerCase() === shortcut.key.toLowerCase() &&
          !!event.ctrlKey === !!shortcut.ctrlKey &&
          !!event.shiftKey === !!shortcut.shiftKey &&
          !!event.altKey === !!shortcut.altKey
        );
      });

      if (matchingShortcut) {
        event.preventDefault();
        matchingShortcut.action();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [shortcuts]);

  return shortcuts;
};

// Common shortcuts for the application
export const useCommonShortcuts = (actions: {
  onSearch?: () => void;
  onNewProject?: () => void;
  onNewTask?: () => void;
  onSave?: () => void;
  onCancel?: () => void;
  onRefresh?: () => void;
}) => {
  const shortcuts: KeyboardShortcut[] = [
    {
      key: 'k',
      ctrlKey: true,
      action: actions.onSearch || (() => {}),
      description: 'Busca global'
    },
    {
      key: 'n',
      ctrlKey: true,
      action: actions.onNewProject || (() => {}),
      description: 'Novo projeto'
    },
    {
      key: 't',
      ctrlKey: true,
      action: actions.onNewTask || (() => {}),
      description: 'Nova tarefa'
    },
    {
      key: 's',
      ctrlKey: true,
      action: actions.onSave || (() => {}),
      description: 'Salvar'
    },
    {
      key: 'Escape',
      action: actions.onCancel || (() => {}),
      description: 'Cancelar/Fechar'
    },
    {
      key: 'F5',
      action: actions.onRefresh || (() => {}),
      description: 'Atualizar'
    }
  ];

  return useKeyboardShortcuts(shortcuts);
};