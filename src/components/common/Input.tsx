import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: React.ComponentType<{ size?: number; className?: string }>;
  helperText?: string;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  icon: Icon,
  helperText,
  className = '',
  ...props
}) => {
  return (
    <div className="space-y-1">
      {label && (
        <label className="block text-sm font-semibold text-gray-800 dark:text-gray-300">
          {label}
          {props.required && <span className="text-danger ml-1">*</span>}
        </label>
      )}

      <div className="relative">
        {Icon && (
          <Icon
            size={18}
            className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 dark:text-gray-400"
          />
        )}
        <input
          className={`
            w-full px-4 py-2.5 border-2 rounded-xl transition-all duration-200
            focus:ring-4 focus:ring-accent-100 focus:border-accent-600
            bg-white dark:bg-gray-700 text-gray-900 dark:text-white
            placeholder-gray-500 dark:placeholder-gray-400
            shadow-sm hover:shadow-md
            ${Icon ? 'pl-11' : ''}
            ${error
              ? 'border-danger focus:ring-danger-100 focus:border-danger'
              : 'border-gray-300 dark:border-gray-600 hover:border-gray-400'
            }
            ${className}
          `}
          {...props}
        />
      </div>

      {error && (
        <p className="text-sm font-medium text-danger dark:text-danger-light flex items-center gap-1">
          <span className="text-danger">⚠</span> {error}
        </p>
      )}

      {helperText && !error && (
        <p className="text-sm text-gray-600 dark:text-gray-400">{helperText}</p>
      )}
    </div>
  );
};