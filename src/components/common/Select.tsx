import React from 'react';
import { ChevronDown } from 'lucide-react';

interface Option {
  value: string;
  label: string;
  disabled?: boolean;
}

interface SelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'children'> {
  label?: string;
  error?: string;
  options: Option[];
  placeholder?: string;
  helperText?: string;
}

export const Select: React.FC<SelectProps> = ({
  label,
  error,
  options,
  placeholder,
  helperText,
  className = '',
  ...props
}) => {
  return (
    <div className="space-y-1">
      {label && (
        <label className="block text-sm font-semibold text-gray-800 dark:text-gray-200">
          {label}
          {props.required && <span className="text-danger dark:text-danger-light ml-1">*</span>}
        </label>
      )}

      <div className="relative">
        <select
          className={`
            w-full px-4 py-2.5 border-2 rounded-xl transition-all duration-200 appearance-none
            focus:ring-4 focus:ring-accent-100 focus:border-accent-600
            dark:focus:ring-accent-900/50 dark:focus:border-accent-500
            bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100
            shadow-sm hover:shadow-md dark:shadow-lg
            ${error
              ? 'border-danger focus:ring-danger-100 focus:border-danger dark:border-danger dark:focus:ring-danger-900/50'
              : 'border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500'
            }
            ${className}
          `}
          {...props}
        >
          {placeholder && (
            <option value="" disabled className="text-gray-500 dark:text-gray-400">
              {placeholder}
            </option>
          )}
          {options.map((option) => (
            <option
              key={option.value}
              value={option.value}
              disabled={option.disabled}
              className="bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
            >
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          size={18}
          className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 dark:text-gray-300 pointer-events-none"
        />
      </div>

      {error && (
        <p className="text-sm font-medium text-danger dark:text-danger-light flex items-center gap-1">
          <span className="text-danger dark:text-danger-light">⚠</span> {error}
        </p>
      )}

      {helperText && !error && (
        <p className="text-sm text-gray-600 dark:text-gray-300">{helperText}</p>
      )}
    </div>
  );
};