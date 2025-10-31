import React, { useState } from 'react';
import { Keyboard, X } from 'lucide-react';

interface KeyboardShortcutsProps {
  isOpen: boolean;
  onClose: () => void;
}

export const KeyboardShortcuts: React.FC<KeyboardShortcutsProps> = ({ isOpen, onClose }) => {
  const shortcuts = [
    { keys: ['Ctrl', 'K'], description: 'Busca global' },
    { keys: ['Ctrl', 'N'], description: 'Novo projeto' },
    { keys: ['Ctrl', 'T'], description: 'Nova tarefa' },
    { keys: ['Ctrl', 'S'], description: 'Salvar' },
    { keys: ['Esc'], description: 'Cancelar/Fechar' },
    { keys: ['F5'], description: 'Atualizar página' },
    { keys: ['Ctrl', 'Shift', 'D'], description: 'Modo escuro' },
    { keys: ['Ctrl', 'Shift', 'N'], description: 'Nova empresa' },
    { keys: ['Ctrl', 'Shift', 'U'], description: 'Novo usuário' },
    { keys: ['Ctrl', 'Shift', 'R'], description: 'Novo risco' }
  ];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn" onClick={onClose}>
      <div 
        className="bg-white/95 dark:bg-gray-800/95 backdrop-blur-xl rounded-2xl shadow-2xl max-w-2xl w-full border border-gray-200/50 dark:border-gray-700/50 animate-scaleIn"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center space-x-3">
            <Keyboard size={24} className="text-accent" />
            <h2 className="text-xl font-bold text-primary dark:text-white">Atalhos do Teclado</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {shortcuts.map((shortcut, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <span className="text-sm text-gray-700 dark:text-gray-300">{shortcut.description}</span>
                <div className="flex items-center space-x-1">
                  {shortcut.keys.map((key, keyIndex) => (
                    <React.Fragment key={keyIndex}>
                      <kbd className="px-2 py-1 bg-white dark:bg-gray-600 border border-gray-300 dark:border-gray-500 rounded text-xs font-mono text-gray-700 dark:text-gray-300 shadow-sm">
                        {key}
                      </kbd>
                      {keyIndex < shortcut.keys.length - 1 && (
                        <span className="text-gray-400">+</span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};