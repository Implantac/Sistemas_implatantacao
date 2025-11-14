import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  showCloseButton?: boolean;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  children,
  size = 'md',
  showCloseButton = true
}) => {
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const getSizeClasses = () => {
    switch (size) {
      case 'sm':
        return 'max-w-md';
      case 'lg':
        return 'max-w-4xl';
      case 'xl':
        return 'max-w-6xl';
      case 'full':
        return 'max-w-full mx-4';
      default:
        return 'max-w-2xl';
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn" onClick={onClose}>
      <div
        className={`bg-white dark:bg-gray-800 backdrop-blur-xl rounded-3xl shadow-2xl dark:shadow-accent-900/20 w-full ${getSizeClasses()} max-h-[90vh] overflow-hidden border-2 border-gray-200 dark:border-gray-700 animate-scaleIn`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-8 border-b-2 border-gray-200 dark:border-gray-700 bg-gradient-to-r from-gray-50/80 to-accent-50/20 dark:from-gray-900/50 dark:to-accent-900/10">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{title}</h2>
          {showCloseButton && (
            <button
              onClick={onClose}
              className="p-3 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-xl transition-all duration-300 hover:scale-110 hover:rotate-90"
            >
              <X size={22} />
            </button>
          )}
        </div>
        <div className="overflow-y-auto max-h-[calc(90vh-120px)] text-gray-900 dark:text-gray-100">
          {children}
        </div>
      </div>
    </div>
  );
};