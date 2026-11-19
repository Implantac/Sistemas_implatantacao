import React, { useState, useEffect } from 'react';
import { Save, X, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import { useForm } from '../../hooks/useForm';

interface FormField {
  name: string;
  label: string;
  type: 'text' | 'email' | 'tel' | 'number' | 'date' | 'select' | 'textarea';
  required?: boolean;
  placeholder?: string;
  options?: Array<{ value: string; label: string }>;
  validation?: (value: unknown) => string | undefined;
  autoComplete?: string;
  mask?: string;
}

interface SmartFormProps {
  title: string;
  fields: FormField[];
  initialValues?: Record<string, unknown>;
  onSubmit: (values: Record<string, unknown>) => Promise<void> | void;
  onCancel: () => void;
  submitLabel?: string;
  cancelLabel?: string;
  className?: string;
}

export const SmartForm: React.FC<SmartFormProps> = ({
  title,
  fields,
  initialValues = {},
  onSubmit,
  onCancel,
  submitLabel = 'Salvar',
  cancelLabel = 'Cancelar',
  className = ''
}) => {
  const [autoSaveStatus, setAutoSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  const validateForm = (values: Record<string, unknown>) => {
    const errors: Record<string, string> = {};
    
    fields.forEach(field => {
      const value = values[field.name];
      
      if (field.required && (!value || value.toString().trim() === '')) {
        errors[field.name] = `${field.label} é obrigatório`;
      }
      
      if (field.validation && value) {
        const validationError = field.validation(value);
        if (validationError) {
          errors[field.name] = validationError;
        }
      }
    });
    
    return errors;
  };

  const {
    values,
    errors,
    touched,
    isSubmitting,
    setValue,
    setFieldTouched,
    handleSubmit,
    isValid
  } = useForm({
    initialValues,
    validate: validateForm,
    onSubmit
  });

  // Auto-save functionality
  useEffect(() => {
    if (Object.keys(touched).length > 0 && isValid) {
      setAutoSaveStatus('saving');
      const timer = setTimeout(() => {
        // Simulate auto-save
        setAutoSaveStatus('saved');
        setTimeout(() => setAutoSaveStatus('idle'), 2000);
      }, 1000);
      
      return () => clearTimeout(timer);
    }
  }, [values, touched, isValid]);

  const applyMask = (value: string, mask?: string): string => {
    if (!mask) return value;
    
    // Simple mask implementation
    if (mask === 'cnpj') {
      const cleaned = value.replace(/\D/g, '');
      return cleaned.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
    }
    
    if (mask === 'phone') {
      const cleaned = value.replace(/\D/g, '');
      if (cleaned.length === 11) {
        return cleaned.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
      }
      return cleaned.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
    }
    
    return value;
  };

  const renderField = (field: FormField) => {
    const fieldValue = values[field.name];
    const fieldError = errors[field.name];
    const isFieldTouched = touched[field.name];
    const normalizedValue =
      typeof fieldValue === 'string' || typeof fieldValue === 'number'
        ? fieldValue
        : fieldValue == null
          ? ''
          : String(fieldValue);

    const commonProps = {
      id: field.name,
      value: normalizedValue,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const newValue = field.mask ? applyMask(e.target.value, field.mask) : e.target.value;
        setValue(field.name, newValue);
      },
      onBlur: () => setFieldTouched(field.name),
      className: `w-full px-4 py-3 border-2 rounded-xl transition-all duration-300 focus:ring-4 focus:ring-accent/20 focus:border-accent bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${
        fieldError && isFieldTouched ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
      }`,
      placeholder: field.placeholder,
      autoComplete: field.autoComplete
    };

    return (
      <div key={field.name} className="space-y-2">
        <label htmlFor={field.name} className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
          {field.label}
          {field.required && <span className="text-red-500 ml-1">*</span>}
        </label>
        
        {field.type === 'select' ? (
          <select {...commonProps}>
            <option value="">Selecione...</option>
            {field.options?.map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        ) : field.type === 'textarea' ? (
          <textarea {...commonProps} rows={4} />
        ) : (
          <input {...commonProps} type={field.type} />
        )}
        
        {fieldError && isFieldTouched && (
          <div className="flex items-center space-x-2 text-red-600 text-sm">
            <AlertCircle size={14} />
            <span>{fieldError}</span>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className={`bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-xl ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700 bg-gradient-to-r from-gray-50/80 to-white/80 dark:from-gray-700/50 dark:to-gray-800/50">
        <h2 className="text-xl font-bold text-primary dark:text-white">{title}</h2>
        <div className="flex items-center space-x-3">
          {/* Auto-save indicator */}
          <div className="flex items-center space-x-2 text-sm">
            {autoSaveStatus === 'saving' && (
              <>
                <Loader2 size={14} className="animate-spin text-blue-500" />
                <span className="text-blue-600">Salvando...</span>
              </>
            )}
            {autoSaveStatus === 'saved' && (
              <>
                <CheckCircle size={14} className="text-green-500" />
                <span className="text-green-600">Salvo</span>
              </>
            )}
          </div>
          <button
            onClick={onCancel}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            <X size={20} />
          </button>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {fields.map(renderField)}
        </div>

        {/* Actions */}
        <div className="flex justify-end space-x-3 mt-8 pt-6 border-t border-gray-200 dark:border-gray-700">
          <button
            type="button"
            onClick={onCancel}
            className="px-6 py-3 text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-xl transition-all duration-300 font-semibold"
          >
            {cancelLabel}
          </button>
          <button
            type="submit"
            disabled={isSubmitting || !isValid}
            className="px-6 py-3 bg-gradient-to-r from-accent to-accent-dark text-white hover:from-accent-dark hover:to-accent rounded-xl transition-all duration-300 font-semibold shadow-lg hover:shadow-xl transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>Salvando...</span>
              </>
            ) : (
              <>
                <Save size={16} />
                <span>{submitLabel}</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
