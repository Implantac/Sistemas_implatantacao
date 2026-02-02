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
        return 'max-w-xs sm:max-w-md';
      case 'lg':
        return 'max-w-2xl sm:max-w-4xl';
      case 'xl':
        return 'max-w-4xl sm:max-w-6xl';
      case 'full':
        return 'max-w-full mx-2 sm:mx-4';
      default:
        return 'max-w-sm sm:max-w-2xl';
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-fadeIn" onClick={onClose}>
      <div
        className={`bg-white dark:bg-gray-800 backdrop-blur-xl rounded-3xl shadow-2xl dark:shadow-2xl w-full ${getSizeClasses()} max-h-[90vh] overflow-hidden border-2 border-gray-200 dark:border-gray-700 animate-scaleIn`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-4 sm:p-6 md:p-8 border-b-2 border-gray-200 dark:border-gray-700 bg-gradient-to-r from-gray-50 to-white dark:from-gray-900 dark:to-gray-800">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{title}</h2>
          {showCloseButton && (
            <button
              onClick={onClose}
              className="p-3 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl transition-all duration-300 hover:scale-110 active:scale-95"
            >
              <X size={22} />
            </button>
          )}
        </div>
        <div className="overflow-y-auto max-h-[calc(90vh-140px)] sm:max-h-[calc(90vh-160px)] p-4 sm:p-6 md:p-8 text-gray-900 dark:text-gray-100">
          {children}
        </div>
      </div>
    </div>
  );
};