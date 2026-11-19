import React, { useState } from 'react';
import { User, Shield, Lock, Eye, EyeOff } from 'lucide-react';
import { User as UserType } from '../../types';
import { useData } from '../../contexts/DataContext';
import { DEFAULT_ROLE_PERMISSIONS, USER_ROLE_OPTIONS } from '../../utils/userRoles';

interface UserFormProps {
  user?: UserType;
  onSave: (user: Partial<UserType>) => void;
  onCancel: () => void;
}

export const UserForm: React.FC<UserFormProps> = ({ user, onSave, onCancel }) => {
  const isEditing = Boolean(user);
  const { companies } = useData();
  const [showPasswordFields, setShowPasswordFields] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    role: user?.role || 'trainee' as UserType['role'],
    companyId: user?.companyId || 'saas_company',
    isActive: user?.isActive ?? true,
    permissions: user?.permissions || [],
    password: '',
    confirmPassword: ''
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate password requirements before submitting
    if (!isEditing) {
      if (formData.password !== formData.confirmPassword) {
        return;
      }
      
      // Check password requirements
      const hasMinLength = formData.password.length >= 8;
      const hasUpperCase = /[A-Z]/.test(formData.password);
      const hasLowerCase = /[a-z]/.test(formData.password);
      const hasNumber = /\d/.test(formData.password);
      
      if (!hasMinLength || !hasUpperCase || !hasLowerCase || !hasNumber) {
        return; // Don't submit if password doesn't meet requirements
      }
    }

    if (isEditing) {
      const { password, confirmPassword, ...editPayload } = formData;
      
      // If password fields are filled, include them in the update
      if (showPasswordFields && password && confirmPassword && password === confirmPassword) {
        const hasMinLength = password.length >= 8;
        const hasUpperCase = /[A-Z]/.test(password);
        const hasLowerCase = /[a-z]/.test(password);
        const hasNumber = /\d/.test(password);
        
        if (hasMinLength && hasUpperCase && hasLowerCase && hasNumber) {
          (editPayload as any).password = password;
        } else {
          return; // Password doesn't meet requirements
        }
      }
      
      onSave(editPayload);
      return;
    }

    onSave(formData);
  };

  const handleInputChange = (field: string, value: string | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleRoleChange = (role: UserType['role']) => {
    setFormData(prev => ({
      ...prev,
      role,
      permissions: DEFAULT_ROLE_PERMISSIONS[role] || []
    }));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
          {/* Informações Básicas */}
          <div>
            <h3 className="text-lg font-semibold text-primary dark:text-white mb-4 flex items-center">
              <User size={20} className="mr-2" />
              Informações Pessoais
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Nome Completo *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Email *
                </label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          {!isEditing && (
            <div>
              <h3 className="text-lg font-semibold text-primary dark:text-white mb-4">
                Segurança de Acesso
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Senha *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={formData.password}
                    onChange={(e) => handleInputChange('password', e.target.value)}
                    placeholder="Mínimo 8 caracteres"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  />
                  {/* Password requirements hints */}
                  <div className="mt-2 space-y-1">
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">A senha deve conter:</p>
                    <div className="flex flex-wrap gap-2">
                      <span className={`text-xs px-2 py-0.5 rounded ${formData.password.length >= 8 ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300' : 'bg-gray-100 text-gray-500 dark:bg-gray-600 dark:text-gray-400'}`}>
                        ✓ Mínimo 8 caracteres
                      </span>
                      <span className={`text-xs px-2 py-0.5 rounded ${/[A-Z]/.test(formData.password) ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300' : 'bg-gray-100 text-gray-500 dark:bg-gray-600 dark:text-gray-400'}`}>
                        ✓ Uma letra maiúscula
                      </span>
                      <span className={`text-xs px-2 py-0.5 rounded ${/[a-z]/.test(formData.password) ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300' : 'bg-gray-100 text-gray-500 dark:bg-gray-600 dark:text-gray-400'}`}>
                        ✓ Uma letra minúscula
                      </span>
                      <span className={`text-xs px-2 py-0.5 rounded ${/\d/.test(formData.password) ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300' : 'bg-gray-100 text-gray-500 dark:bg-gray-600 dark:text-gray-400'}`}>
                        ✓ Um número
                      </span>
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Confirmar Senha *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={formData.confirmPassword}
                    onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
                    placeholder="Repita a senha"
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${
                      formData.confirmPassword && formData.password !== formData.confirmPassword
                        ? 'border-red-500'
                        : 'border-gray-300 dark:border-gray-600'
                    }`}
                  />
                  {formData.confirmPassword && formData.password !== formData.confirmPassword && (
                    <p className="text-red-500 text-xs mt-1">As senhas não coincidem</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Perfil e Empresa */}
          <div>
            <h3 className="text-lg font-semibold text-primary dark:text-white mb-4 flex items-center">
              <Shield size={20} className="mr-2" />
              Perfil e Acesso
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Perfil *
                </label>
                <select
                  required
                  value={formData.role}
                  onChange={(e) => handleRoleChange(e.target.value as UserType['role'])}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  {USER_ROLE_OPTIONS.map((role) => (
                    <option key={role.value} value={role.value}>{role.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Empresa *
                </label>
                <select
                  required
                  value={formData.companyId}
                  onChange={(e) => handleInputChange('companyId', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="">Selecione uma empresa</option>
                  <option value="saas_company">USE Sistemas (SaaS)</option>
                  {companies.map(company => (
                    <option key={company.id} value={company.id}>
                      {company.fantasyName}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Alterar Senha - Only in Edit Mode */}
          {isEditing && (
            <div>
              <h3 className="text-lg font-semibold text-primary dark:text-white mb-4 flex items-center">
                <Lock size={20} className="mr-2" />
                Segurança de Acesso
              </h3>
              
              {!showPasswordFields ? (
                <button
                  type="button"
                  onClick={() => setShowPasswordFields(true)}
                  className="px-4 py-2 text-accent hover:text-accent-dark border border-accent rounded-lg transition-colors flex items-center space-x-2"
                >
                  <Lock size={16} />
                  <span>Alterar Senha</span>
                </button>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Nova Senha
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        value={formData.password}
                        onChange={(e) => handleInputChange('password', e.target.value)}
                        placeholder="Mínimo 8 caracteres"
                        className="w-full px-3 py-2 pr-10 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                    {/* Password requirements hints */}
                    <div className="mt-2 space-y-1">
                      <div className="flex flex-wrap gap-2">
                        <span className={`text-xs px-2 py-0.5 rounded ${formData.password.length >= 8 ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300' : 'bg-gray-100 text-gray-500 dark:bg-gray-600 dark:text-gray-400'}`}>
                          ✓ Mínimo 8 caracteres
                        </span>
                        <span className={`text-xs px-2 py-0.5 rounded ${/[A-Z]/.test(formData.password) ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300' : 'bg-gray-100 text-gray-500 dark:bg-gray-600 dark:text-gray-400'}`}>
                          ✓ Uma letra maiúscula
                        </span>
                        <span className={`text-xs px-2 py-0.5 rounded ${/[a-z]/.test(formData.password) ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300' : 'bg-gray-100 text-gray-500 dark:bg-gray-600 dark:text-gray-400'}`}>
                          ✓ Uma letra minúscula
                        </span>
                        <span className={`text-xs px-2 py-0.5 rounded ${/\d/.test(formData.password) ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300' : 'bg-gray-100 text-gray-500 dark:bg-gray-600 dark:text-gray-400'}`}>
                          ✓ Um número
                        </span>
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Confirmar Nova Senha
                    </label>
                    <div className="relative">
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        value={formData.confirmPassword}
                        onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
                        placeholder="Repita a nova senha"
                        className={`w-full px-3 py-2 pr-10 border rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${
                          formData.confirmPassword && formData.password !== formData.confirmPassword
                            ? 'border-red-500'
                            : 'border-gray-300 dark:border-gray-600'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                      >
                        {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                    {formData.confirmPassword && formData.password !== formData.confirmPassword && (
                      <p className="text-red-500 text-xs mt-1">As senhas não coincidem</p>
                    )}
                  </div>
                  <div className="md:col-span-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setShowPasswordFields(false);
                        setFormData(prev => ({ ...prev, password: '', confirmPassword: '' }));
                      }}
                      className="px-4 py-2 text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Status */}
          <div>
            <h3 className="text-lg font-semibold text-primary dark:text-white mb-4">
              Status do Usuário
            </h3>
            <div className="flex items-center space-x-3">
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.isActive}
                  onChange={(e) => handleInputChange('isActive', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-accent-light rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-accent"></div>
              </label>
              <span className="text-sm text-gray-700 dark:text-gray-300">
                Usuário {formData.isActive ? 'Ativo' : 'Inativo'}
              </span>
            </div>
          </div>

          {/* Permissões */}
          <div>
            <h3 className="text-lg font-semibold text-primary dark:text-white mb-4">
              Permissões do Perfil
            </h3>
            <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
              <div className="flex flex-wrap gap-2">
                {formData.permissions.map((permission) => (
                  <span
                    key={permission}
                    className="px-3 py-1 bg-accent-light text-accent-dark text-sm rounded-full"
                  >
                    {permission}
                  </span>
                ))}
              </div>
              {formData.permissions.length === 0 && (
                <p className="text-gray-500 dark:text-gray-400 text-sm">
                  Selecione um perfil para ver as permissões
                </p>
              )}
            </div>
          </div>

          {/* Botões */}
          <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200 dark:border-gray-700">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={
                (!isEditing && (
                  formData.password.length < 8 ||
                  !/[A-Z]/.test(formData.password) ||
                  !/[a-z]/.test(formData.password) ||
                  !/\d/.test(formData.password)
                )) ||
                (isEditing && showPasswordFields && (
                  formData.password.length < 8 ||
                  !/[A-Z]/.test(formData.password) ||
                  !/[a-z]/.test(formData.password) ||
                  !/\d/.test(formData.password) ||
                  formData.password !== formData.confirmPassword
                ))
              }
              className="px-4 py-2 bg-accent text-white hover:bg-accent-dark rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {user ? 'Atualizar' : 'Criar'} Usuário
            </button>
          </div>
    </form>
  );
};
