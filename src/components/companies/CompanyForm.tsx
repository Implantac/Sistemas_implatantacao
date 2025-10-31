import React, { useState } from 'react';
import { X, Building2, Mail, Phone, MapPin, Calendar, DollarSign, Search } from 'lucide-react';
import { Company } from '../../types';
import { CNPJLookup } from './CNPJLookup';

interface CompanyFormProps {
  company?: Company;
  onSave: (company: Partial<Company>) => void;
  onCancel: () => void;
}

export const CompanyForm: React.FC<CompanyFormProps> = ({ company, onSave, onCancel }) => {
  const [showCNPJLookup, setShowCNPJLookup] = useState(false);
  const [formData, setFormData] = useState({
    name: company?.name || '',
    fantasyName: company?.fantasyName || '',
    cnpj: company?.cnpj || '',
    email: company?.email || '',
    phone: company?.phone || '',
    address: {
      street: company?.address.street || '',
      city: company?.address.city || '',
      state: company?.address.state || '',
      zipCode: company?.address.zipCode || ''
    },
    contractData: {
      startDate: company?.contractData.startDate || '',
      endDate: company?.contractData.endDate || '',
      value: company?.contractData.value || 0,
      status: company?.contractData.status || 'active' as const
    }
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validação
    const newErrors: Record<string, string> = {};
    
    if (!formData.name.trim()) newErrors.name = 'Razão social é obrigatória';
    if (!formData.fantasyName.trim()) newErrors.fantasyName = 'Nome fantasia é obrigatório';
    if (!formData.cnpj.trim()) newErrors.cnpj = 'CNPJ é obrigatório';
    if (!formData.email.trim()) newErrors.email = 'Email é obrigatório';
    if (!formData.phone.trim()) newErrors.phone = 'Telefone é obrigatório';
    if (!formData.address.street.trim()) newErrors.street = 'Logradouro é obrigatório';
    if (!formData.address.city.trim()) newErrors.city = 'Cidade é obrigatória';
    if (!formData.address.state.trim()) newErrors.state = 'Estado é obrigatório';
    if (!formData.address.zipCode.trim()) newErrors.zipCode = 'CEP é obrigatório';
    if (!formData.contractData.startDate) newErrors.startDate = 'Data de início é obrigatória';
    if (!formData.contractData.endDate) newErrors.endDate = 'Data de término é obrigatória';
    if (formData.contractData.value <= 0) newErrors.value = 'Valor do contrato deve ser maior que zero';

    // Validar email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (formData.email && !emailRegex.test(formData.email)) {
      newErrors.email = 'Email inválido';
    }

    // Validar datas
    if (formData.contractData.startDate && formData.contractData.endDate) {
      if (new Date(formData.contractData.startDate) >= new Date(formData.contractData.endDate)) {
        newErrors.endDate = 'Data de término deve ser posterior à data de início';
      }
    }

    setErrors(newErrors);
    
    if (Object.keys(newErrors).length === 0) {
      onSave(formData);
    }
  };

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleAddressChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      address: { ...prev.address, [field]: value }
    }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleContractChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      contractData: { ...prev.contractData, [field]: value }
    }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleCNPJLookupResult = (companyData: any) => {
    setFormData(prev => ({
      ...prev,
      name: companyData.name,
      fantasyName: companyData.fantasyName,
      cnpj: companyData.cnpj,
      email: companyData.email,
      phone: companyData.phone,
      address: companyData.address,
      contractData: {
        startDate: companyData.contractData.startDate,
        endDate: companyData.contractData.endDate,
        value: companyData.contractData.value,
        status: companyData.contractData.status
      }
    }));
    setShowCNPJLookup(false);
    setErrors({}); // Clear any existing errors
  };

  return (
    <div className="p-6 max-h-[90vh] overflow-y-auto">
      {/* CNPJ Lookup Button */}
      {!company && (
        <div className="mb-6">
          <button
            type="button"
            onClick={() => setShowCNPJLookup(true)}
            className="w-full bg-gradient-to-r from-blue-500 to-blue-600 text-white py-3 px-6 rounded-xl hover:from-blue-600 hover:to-blue-700 transition-all duration-300 font-semibold shadow-lg hover:shadow-xl transform hover:scale-105 flex items-center justify-center space-x-2"
          >
            <Search size={20} />
            <span>Buscar Dados por CNPJ na Receita Federal</span>
          </button>
        </div>
      )}

      {/* CNPJ Lookup Modal */}
      {showCNPJLookup && (
        <div className="mb-6">
          <CNPJLookup
            onCompanyFound={handleCNPJLookupResult}
            onCancel={() => setShowCNPJLookup(false)}
          />
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Informações Básicas */}
        <div>
          <h3 className="text-lg font-semibold text-primary dark:text-white mb-4 flex items-center">
            <Building2 size={20} className="mr-2" />
            Informações da Empresa
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Razão Social *
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${
                  errors.name ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
                }`}
              />
              {errors.name && <p className="text-red-500 text-sm mt-1">{errors.name}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Nome Fantasia *
              </label>
              <input
                type="text"
                required
                value={formData.fantasyName}
                onChange={(e) => handleInputChange('fantasyName', e.target.value)}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${
                  errors.fantasyName ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
                }`}
              />
              {errors.fantasyName && <p className="text-red-500 text-sm mt-1">{errors.fantasyName}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                CNPJ *
              </label>
              <input
                type="text"
                required
                value={formData.cnpj}
                onChange={(e) => handleInputChange('cnpj', e.target.value)}
                placeholder="00.000.000/0000-00"
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${
                  errors.cnpj ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
                }`}
              />
              {errors.cnpj && <p className="text-red-500 text-sm mt-1">{errors.cnpj}</p>}
            </div>
          </div>
        </div>

        {/* Contato */}
        <div>
          <h3 className="text-lg font-semibold text-primary dark:text-white mb-4 flex items-center">
            <Mail size={20} className="mr-2" />
            Informações de Contato
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Email *
              </label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => handleInputChange('email', e.target.value)}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${
                  errors.email ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
                }`}
              />
              {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Telefone *
              </label>
              <input
                type="tel"
                required
                value={formData.phone}
                onChange={(e) => handleInputChange('phone', e.target.value)}
                placeholder="(11) 99999-9999"
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${
                  errors.phone ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
                }`}
              />
              {errors.phone && <p className="text-red-500 text-sm mt-1">{errors.phone}</p>}
            </div>
          </div>
        </div>

        {/* Endereço */}
        <div>
          <h3 className="text-lg font-semibold text-primary dark:text-white mb-4 flex items-center">
            <MapPin size={20} className="mr-2" />
            Endereço
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Logradouro *
              </label>
              <input
                type="text"
                required
                value={formData.address.street}
                onChange={(e) => handleAddressChange('street', e.target.value)}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${
                  errors.street ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
                }`}
              />
              {errors.street && <p className="text-red-500 text-sm mt-1">{errors.street}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Cidade *
              </label>
              <input
                type="text"
                required
                value={formData.address.city}
                onChange={(e) => handleAddressChange('city', e.target.value)}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${
                  errors.city ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
                }`}
              />
              {errors.city && <p className="text-red-500 text-sm mt-1">{errors.city}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Estado *
              </label>
              <input
                type="text"
                required
                value={formData.address.state}
                onChange={(e) => handleAddressChange('state', e.target.value)}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${
                  errors.state ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
                }`}
              />
              {errors.state && <p className="text-red-500 text-sm mt-1">{errors.state}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                CEP *
              </label>
              <input
                type="text"
                required
                value={formData.address.zipCode}
                onChange={(e) => handleAddressChange('zipCode', e.target.value)}
                placeholder="00000-000"
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${
                  errors.zipCode ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
                }`}
              />
              {errors.zipCode && <p className="text-red-500 text-sm mt-1">{errors.zipCode}</p>}
            </div>
          </div>
        </div>

        {/* Dados do Contrato */}
        <div>
          <h3 className="text-lg font-semibold text-primary dark:text-white mb-4 flex items-center">
            <DollarSign size={20} className="mr-2" />
            Dados do Contrato
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Data de Início *
              </label>
              <input
                type="date"
                required
                value={formData.contractData.startDate}
                onChange={(e) => handleContractChange('startDate', e.target.value)}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${
                  errors.startDate ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
                }`}
              />
              {errors.startDate && <p className="text-red-500 text-sm mt-1">{errors.startDate}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Data de Término *
              </label>
              <input
                type="date"
                required
                value={formData.contractData.endDate}
                onChange={(e) => handleContractChange('endDate', e.target.value)}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${
                  errors.endDate ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
                }`}
              />
              {errors.endDate && <p className="text-red-500 text-sm mt-1">{errors.endDate}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Valor do Contrato *
              </label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={formData.contractData.value}
                onChange={(e) => handleContractChange('value', parseFloat(e.target.value))}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${
                  errors.value ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
                }`}
              />
              {errors.value && <p className="text-red-500 text-sm mt-1">{errors.value}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Status *
              </label>
              <select
                required
                value={formData.contractData.status}
                onChange={(e) => handleContractChange('status', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="active">Ativo</option>
                <option value="inactive">Inativo</option>
                <option value="suspended">Suspenso</option>
              </select>
            </div>
          </div>
        </div>

        {/* Botões */}
        <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200 dark:border-gray-700">
          <button
            type="button"
            onClick={onCancel}
            className="px-6 py-3 text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-xl transition-all duration-300 font-semibold"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="px-6 py-3 bg-gradient-to-r from-accent to-accent-dark text-white hover:from-accent-dark hover:to-accent rounded-xl transition-all duration-300 font-semibold shadow-lg hover:shadow-xl transform hover:scale-105"
          >
            {company ? 'Atualizar' : 'Criar'} Empresa
          </button>
        </div>
      </form>
    </div>
  );
};