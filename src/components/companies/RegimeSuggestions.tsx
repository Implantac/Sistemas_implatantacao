import React, { useState, useEffect } from 'react';
import { Lightbulb, TrendingUp, AlertTriangle, CheckCircle, DollarSign } from 'lucide-react';
import { RegimeSuggestion } from '../../types/regime';

interface RegimeSuggestionsProps {
  annualRevenue: number;
  selectedRegime?: string;
  onSuggestionSelect?: (regime: string) => void;
}

export const RegimeSuggestions: React.FC<RegimeSuggestionsProps> = ({
  annualRevenue,
  selectedRegime,
  onSuggestionSelect
}) => {
  const [suggestions, setSuggestions] = useState<RegimeSuggestion | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (annualRevenue > 0) {
      fetchSuggestions();
    }
  }, [annualRevenue]);

  const fetchSuggestions = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/regime/suggestions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ annualRevenue }),
      });

      if (!response.ok) {
        throw new Error('Erro ao buscar sugestões de regime');
      }

      const data = await response.json();
      setSuggestions(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro desconhecido');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const getRegimeName = (regime: string) => {
    switch (regime) {
      case 'simples_nacional':
        return 'Simples Nacional';
      case 'lucro_presumido':
        return 'Lucro Presumido';
      case 'lucro_real':
        return 'Lucro Real';
      default:
        return regime;
    }
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
        <div className="flex items-center justify-center space-x-2">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-accent"></div>
          <span className="text-gray-600 dark:text-gray-300">Analisando sugestões...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-200 dark:border-red-800 p-6">
        <div className="flex items-center space-x-2">
          <AlertTriangle className="h-5 w-5 text-red-500" />
          <span className="text-red-700 dark:text-red-300">{error}</span>
        </div>
      </div>
    );
  }

  if (!suggestions) {
    return null;
  }

  return (
    <div className="space-y-6">
      {/* Main Suggestion */}
      <div className="bg-gradient-to-r from-accent/10 to-accent/5 dark:from-accent/20 dark:to-accent/10 rounded-xl border border-accent/20 p-6">
        <div className="flex items-start space-x-4">
          <div className="flex-shrink-0">
            <div className="w-12 h-12 bg-accent rounded-full flex items-center justify-center">
              <Lightbulb className="w-6 h-6 text-white" />
            </div>
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xl font-semibold text-accent">
                Sugestão Principal
              </h3>
              {selectedRegime === suggestions.suggestedRegime && (
                <CheckCircle className="h-6 w-6 text-green-500" />
              )}
            </div>
            <div className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              {getRegimeName(suggestions.suggestedRegime)}
            </div>
            <p className="text-gray-700 dark:text-gray-300 mb-4">
              {suggestions.reason}
            </p>

            {suggestions.savings > 0 && (
              <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4 mb-4">
                <div className="flex items-center space-x-2">
                  <DollarSign className="h-5 w-5 text-green-600" />
                  <div>
                    <div className="font-semibold text-green-700 dark:text-green-300">
                      Economia Estimada: {formatCurrency(suggestions.savings)} por ano
                    </div>
                    <div className="text-sm text-green-600 dark:text-green-400">
                      Comparado com outras opções disponíveis
                    </div>
                  </div>
                </div>
              </div>
            )}

            {selectedRegime !== suggestions.suggestedRegime && (
              <button
                onClick={() => onSuggestionSelect?.(suggestions.suggestedRegime)}
                className="bg-accent hover:bg-accent-dark text-white px-6 py-2 rounded-lg font-medium transition-colors duration-200"
              >
                Selecionar Este Regime
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Alternative Options */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
        <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Outras Opções Consideradas
        </h4>

        <div className="space-y-4">
          {suggestions.calculations
            .filter(calc => calc.regime !== suggestions.suggestedRegime)
            .sort((a, b) => a.totalTax - b.totalTax)
            .map((calc, index) => (
              <div
                key={calc.regime}
                className={`border rounded-lg p-4 transition-all duration-200 ${
                  selectedRegime === calc.regime
                    ? 'border-accent bg-accent/5'
                    : 'border-gray-200 dark:border-gray-700 hover:border-accent/50'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      index === 0 ? 'bg-green-100 dark:bg-green-900/30' :
                      index === 1 ? 'bg-yellow-100 dark:bg-yellow-900/30' :
                      'bg-red-100 dark:bg-red-900/30'
                    }`}>
                      <span className={`text-sm font-bold ${
                        index === 0 ? 'text-green-700 dark:text-green-300' :
                        index === 1 ? 'text-yellow-700 dark:text-yellow-300' :
                        'text-red-700 dark:text-red-300'
                      }`}>
                        {index + 2}º
                      </span>
                    </div>
                    <div>
                      <div className="font-medium text-gray-900 dark:text-white">
                        {getRegimeName(calc.regime)}
                      </div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">
                        Total: {formatCurrency(calc.totalTax)}/ano
                      </div>
                    </div>
                  </div>

                  {selectedRegime === calc.regime ? (
                    <CheckCircle className="h-5 w-5 text-accent" />
                  ) : (
                    <button
                      onClick={() => onSuggestionSelect?.(calc.regime)}
                      className="text-accent hover:text-accent-dark text-sm font-medium"
                    >
                      Selecionar
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <div className="text-gray-600 dark:text-gray-400">Alíquota Efetiva</div>
                    <div className="font-semibold text-gray-900 dark:text-white">
                      {(calc.effectiveRate * 100).toFixed(2)}%
                    </div>
                  </div>
                  <div>
                    <div className="text-gray-600 dark:text-gray-400">Mensal</div>
                    <div className="font-semibold text-gray-900 dark:text-white">
                      {formatCurrency(calc.monthlyTax)}
                    </div>
                  </div>
                  <div>
                    <div className="text-gray-600 dark:text-gray-400">PIS/COFINS</div>
                    <div className="font-semibold text-gray-900 dark:text-white">
                      {formatCurrency(calc.taxBreakdown.pis + calc.taxBreakdown.cofins)}
                    </div>
                  </div>
                  <div>
                    <div className="text-gray-600 dark:text-gray-400">IRPJ/CSLL</div>
                    <div className="font-semibold text-gray-900 dark:text-white">
                      {formatCurrency(calc.taxBreakdown.irpj + calc.taxBreakdown.csll)}
                    </div>
                  </div>
                </div>
              </div>
            ))}
        </div>
      </div>

      {/* Additional Insights */}
      <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-200 dark:border-blue-800 p-6">
        <div className="flex items-start space-x-3">
          <div className="flex-shrink-0">
            <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/40 rounded-full flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
          <div>
            <h5 className="font-medium text-blue-900 dark:text-blue-100 mb-2">
              Insights Adicionais
            </h5>
            <ul className="text-sm text-blue-800 dark:text-blue-200 space-y-1">
              <li>• Considere fatores como complexidade operacional e compliance</li>
              <li>• Avalie a previsibilidade de receitas futuras</li>
              <li>• Consulte um contador para validação final</li>
              <li>• Monitore mudanças na legislação tributária</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
