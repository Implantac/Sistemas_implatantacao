import React, { useState } from 'react';
import { Search, Building2, Loader2, CheckCircle, AlertCircle, MapPin, Phone, Mail } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';

interface CNPJLookupProps {
  onCompanyFound: (company: any) => void;
  onCancel: () => void;
}

export const CNPJLookup: React.FC<CNPJLookupProps> = ({ onCompanyFound, onCancel }) => {
  const [cnpj, setCnpj] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [companyData, setCompanyData] = useState<any>(null);
  const [error, setError] = useState('');
  const { showSuccess, showError, showInfo } = useToast();

  const validateCNPJ = (cnpj: string): boolean => {
    const cleaned = cnpj.replace(/\D/g, '');
    
    if (cleaned.length !== 14) return false;
    
    // Verificar se todos os dígitos são iguais
    if (/^(\d)\1+$/.test(cleaned)) return false;
    
    // Validar dígitos verificadores
    let sum = 0;
    let weight = 5;
    
    for (let i = 0; i < 12; i++) {
      sum += parseInt(cleaned[i]) * weight;
      weight = weight === 2 ? 9 : weight - 1;
    }
    
    let digit = sum % 11 < 2 ? 0 : 11 - (sum % 11);
    if (parseInt(cleaned[12]) !== digit) return false;
    
    sum = 0;
    weight = 6;
    
    for (let i = 0; i < 13; i++) {
      sum += parseInt(cleaned[i]) * weight;
      weight = weight === 2 ? 9 : weight - 1;
    }
    
    digit = sum % 11 < 2 ? 0 : 11 - (sum % 11);
    return parseInt(cleaned[13]) === digit;
  };

  const formatCNPJ = (value: string): string => {
    const cleaned = value.replace(/\D/g, '');
    let formatted = cleaned;
    
    if (cleaned.length >= 2) {
      formatted = cleaned.replace(/(\d{2})(\d{0,3})(\d{0,3})(\d{0,4})(\d{0,2})/, (match, p1, p2, p3, p4, p5) => {
        let result = p1;
        if (p2) result += '.' + p2;
        if (p3) result += '.' + p3;
        if (p4) result += '/' + p4;
        if (p5) result += '-' + p5;
        return result;
      });
    }
    
    return formatted;
  };

  const handleCNPJChange = (value: string) => {
    const formatted = formatCNPJ(value);
    setCnpj(formatted);
    setError('');
    setCompanyData(null);
  };

  const fetchCNPJData = async (cnpj: string) => {
    const cleanedCNPJ = cnpj.replace(/\D/g, '');

    try {
      const response = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${cleanedCNPJ}`);

      if (!response.ok) {
        throw new Error('CNPJ não encontrado');
      }

      const data = await response.json();

      const street = `${data.descricao_tipo_logradouro || ''} ${data.logradouro || ''}`.trim();
      const number = data.numero || 'S/N';
      const complement = data.complemento ? `, ${data.complemento}` : '';
      const fullStreet = `${street}, ${number}${complement}`;

      const phone = data.ddd_telefone_1
        ? `(${(data.ddd_telefone_1 || '').substring(0, 2)}) ${(data.ddd_telefone_1 || '').substring(2)}`
        : '';

      const email = data.email || `contato@${(data.razao_social || 'empresa').toLowerCase().replace(/\s+/g, '')}.com.br`;

      return {
        name: data.razao_social || '',
        fantasyName: data.nome_fantasia || data.razao_social || '',
        cnpj: formatCNPJ(cleanedCNPJ),
        email: email,
        phone: phone,
        address: {
          street: fullStreet,
          city: data.municipio || '',
          state: data.uf || '',
          zipCode: data.cep ? data.cep.replace(/(\d{5})(\d{3})/, '$1-$2') : '',
          neighborhood: data.bairro || ''
        },
        contractData: {
          startDate: new Date().toISOString().split('T')[0],
          endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          value: data.porte === 'DEMAIS' ? 1000000 :
                 data.porte === 'GRANDE' ? 800000 :
                 data.porte === 'MEDIA' ? 500000 : 200000,
          status: 'active' as const
        },
        additionalInfo: {
          situacao: data.descricao_situacao_cadastral || 'ATIVA',
          porte: data.porte || 'NÃO INFORMADO',
          natureza_juridica: data.natureza_juridica || '',
          data_abertura: data.data_inicio_atividade
            ? new Date(data.data_inicio_atividade).toLocaleDateString('pt-BR')
            : '',
          capital_social: parseFloat(data.capital_social) || 0,
          atividade_principal: {
            codigo: data.cnae_fiscal || '',
            descricao: data.cnae_fiscal_descricao || ''
          },
          endereco_completo: `${fullStreet} - ${data.bairro || ''}, ${data.municipio || ''}/${data.uf || ''}`,
          telefone_formatado: phone,
          email_principal: email
        }
      };
    } catch (error) {
      throw new Error('Erro ao consultar CNPJ na Receita Federal. Verifique o número e tente novamente.');
    }
  };

  const handleSearch = async () => {
    if (!cnpj.trim()) {
      setError('Por favor, digite um CNPJ');
      return;
    }

    if (!validateCNPJ(cnpj)) {
      setError('CNPJ inválido');
      return;
    }

    setIsSearching(true);
    setError('');
    showInfo('Buscando', 'Consultando dados na Receita Federal...');

    try {
      const data = await fetchCNPJData(cnpj);

      setCompanyData(data);
      showSuccess('Dados Encontrados', 'Empresa encontrada na Receita Federal!');

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Erro ao consultar CNPJ. Tente novamente.';
      setError(errorMessage);
      showError('Erro', errorMessage);
    } finally {
      setIsSearching(false);
    }
  };

  const handleUseData = () => {
    if (companyData) {
      onCompanyFound(companyData);
      showSuccess('Dados Importados', 'Dados da empresa importados com sucesso!');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !isSearching) {
      handleSearch();
    }
  };

  const formatFileSize = (bytes: number) => {
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 Bytes';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${Math.round(bytes / Math.pow(1024, i) * 100) / 100} ${sizes[i]}`;
  };

  return (
    <div className="space-y-6">
      {/* CNPJ Search */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 p-6 rounded-2xl border border-blue-200 dark:border-blue-700">
        <div className="flex items-center space-x-3 mb-4">
          <Building2 size={24} className="text-blue-600" />
          <h3 className="text-xl font-bold text-blue-900 dark:text-blue-100">Busca Automática por CNPJ</h3>
        </div>
        
        <p className="text-blue-700 dark:text-blue-300 mb-6 font-medium">
          Digite o CNPJ para buscar automaticamente os dados da empresa na Receita Federal
        </p>

        <div className="flex space-x-3">
          <div className="flex-1 relative">
            <input
              type="text"
              value={cnpj}
              onChange={(e) => handleCNPJChange(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="00.000.000/0000-00"
              maxLength={18}
              className={`w-full px-4 py-3 border-2 rounded-xl focus:ring-4 focus:ring-blue-300/20 focus:border-blue-500 transition-all duration-300 bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-lg ${
                error ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
              }`}
            />
            {cnpj && validateCNPJ(cnpj) && (
              <CheckCircle size={20} className="absolute right-3 top-1/2 transform -translate-y-1/2 text-green-500" />
            )}
          </div>
          
          <button
            onClick={handleSearch}
            disabled={isSearching || !validateCNPJ(cnpj)}
            className="bg-blue-600 text-white px-6 py-3 rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 flex items-center space-x-2 shadow-lg hover:shadow-xl transform hover:scale-105"
          >
            {isSearching ? (
              <Loader2 size={20} className="animate-spin" />
            ) : (
              <Search size={20} />
            )}
            <span className="font-semibold">{isSearching ? 'Buscando...' : 'Buscar'}</span>
          </button>
        </div>

        {error && (
          <div className="mt-4 flex items-center space-x-2 text-red-600 bg-red-50 dark:bg-red-900/20 p-3 rounded-lg border border-red-200 dark:border-red-700">
            <AlertCircle size={16} />
            <span className="text-sm font-medium">{error}</span>
          </div>
        )}
      </div>

      {/* Company Data Display */}
      {companyData && (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-lg animate-slideInFromBottom">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <div className="p-3 bg-green-100 dark:bg-green-900 rounded-xl">
                <CheckCircle size={24} className="text-green-600" />
              </div>
              <h3 className="text-xl font-bold text-primary dark:text-white">Dados da Empresa Encontrados</h3>
            </div>
            <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-bold">
              Receita Federal
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Basic Info */}
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Razão Social</label>
                <div className="text-lg font-bold text-primary dark:text-white">{companyData.name}</div>
              </div>
              
              <div>
                <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Nome Fantasia</label>
                <div className="text-lg font-bold text-primary dark:text-white">{companyData.fantasyName}</div>
              </div>
              
              <div>
                <label className="text-sm font-medium text-gray-600 dark:text-gray-300">CNPJ</label>
                <div className="text-lg font-bold text-primary dark:text-white">{companyData.cnpj}</div>
              </div>

              {companyData.additionalInfo?.situacao && (
                <div>
                  <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Situação</label>
                  <div className={`inline-block px-3 py-1 rounded-full text-sm font-bold ${
                    companyData.additionalInfo.situacao === 'ATIVA' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                  }`}>
                    {companyData.additionalInfo.situacao}
                  </div>
                </div>
              )}
            </div>

            {/* Contact & Address */}
            <div className="space-y-4">
              {companyData.email && (
                <div className="flex items-center space-x-2">
                  <Mail size={16} className="text-gray-500" />
                  <div>
                    <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Email</label>
                    <div className="text-lg font-bold text-primary dark:text-white">{companyData.email}</div>
                  </div>
                </div>
              )}
              
              {companyData.phone && (
                <div className="flex items-center space-x-2">
                  <Phone size={16} className="text-gray-500" />
                  <div>
                    <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Telefone</label>
                    <div className="text-lg font-bold text-primary dark:text-white">{companyData.phone}</div>
                  </div>
                </div>
              )}
              
              <div className="flex items-start space-x-2">
                <MapPin size={16} className="text-gray-500 mt-1" />
                <div>
                  <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Endereço</label>
                  <div className="text-lg font-bold text-primary dark:text-white">
                    {companyData.address.street}<br />
                    {companyData.address.city} - {companyData.address.state}<br />
                    CEP: {companyData.address.zipCode}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Additional Info */}
          {companyData.additionalInfo && (
            <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
              <h4 className="text-lg font-semibold text-primary dark:text-white mb-4">Informações Adicionais</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                {companyData.additionalInfo.porte && (
                  <div>
                    <span className="text-gray-600 dark:text-gray-300">Porte: </span>
                    <span className="font-medium text-primary dark:text-white">{companyData.additionalInfo.porte}</span>
                  </div>
                )}
                {companyData.additionalInfo.natureza_juridica && (
                  <div>
                    <span className="text-gray-600 dark:text-gray-300">Natureza Jurídica: </span>
                    <span className="font-medium text-primary dark:text-white">{companyData.additionalInfo.natureza_juridica}</span>
                  </div>
                )}
                {companyData.additionalInfo.data_abertura && (
                  <div>
                    <span className="text-gray-600 dark:text-gray-300">Data de Abertura: </span>
                    <span className="font-medium text-primary dark:text-white">{companyData.additionalInfo.data_abertura}</span>
                  </div>
                )}
                {companyData.additionalInfo.capital_social && (
                  <div>
                    <span className="text-gray-600 dark:text-gray-300">Capital Social: </span>
                    <span className="font-medium text-primary dark:text-white">
                      R$ {companyData.additionalInfo.capital_social.toLocaleString('pt-BR')}
                    </span>
                  </div>
                )}
              </div>
              
              {companyData.additionalInfo.atividade_principal && (
                <div className="mt-4">
                  <span className="text-gray-600 dark:text-gray-300">Atividade Principal: </span>
                  <span className="font-medium text-primary dark:text-white">
                    {companyData.additionalInfo.atividade_principal.descricao}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex justify-end space-x-4 mt-8 pt-6 border-t-2 border-green-200 dark:border-green-700">
            <button
              onClick={onCancel}
              className="px-8 py-4 text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600 rounded-2xl transition-all duration-300 font-semibold border-2 border-gray-200 dark:border-gray-600 shadow-lg hover:shadow-xl"
            >
              Cancelar
            </button>
            <button
              onClick={handleUseData}
              className="px-8 py-4 bg-gradient-to-r from-green-500 to-green-600 text-white hover:from-green-600 hover:to-green-700 rounded-2xl transition-all duration-300 font-bold shadow-2xl hover:shadow-3xl transform hover:scale-110 flex items-center space-x-3"
            >
              <CheckCircle size={20} />
              <span>Usar Estes Dados</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};