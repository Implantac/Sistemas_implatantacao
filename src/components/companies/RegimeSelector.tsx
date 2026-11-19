import React, { useState, useEffect } from 'react';
import { Calculator, TrendingUp, AlertCircle, CheckCircle } from 'lucide-react';
import { TaxRegime, RegimeCalculation, RegimeSuggestion } from '../../types/regime';

interface RegimeSelectorProps {
  annualRevenue: number;
  onRegimeChange: (regime: TaxRegime) => void;
  selectedRegime?: TaxRegime;
}

export const RegimeSelector: React.FC<RegimeSelectorProps> = ({
  annualRevenue,
  onRegimeChange,
  selectedRegime
}) => {
  const [calculations, setCalculations] = useState<RegimeCalculation[]>([]);
  const [suggestion, setSuggestion] = useState<RegimeSuggestion | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (annualRevenue > 0) {
      calculateRegimes();
    }
  }, [annualRevenue]);

  const calculateRegimes = async () => {
    setLoading(true);
    setError(null);

    try {
      // Calculate for all regimes
      const response = await fetch('/api/regime/calculate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ annualRevenue }),
      });

      if (!response.ok) {
        throw new Error('Erro ao calcular regimes tributários');
      }

      const data = await response.json();
      setCalculations(data.calculations);

      // Get suggestion
      const suggestionResponse = await fetch('/api/regime/suggest', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ annualRevenue }),
      });

      if (suggestionResponse.ok) {
        const suggestionData = await suggestionResponse.json();
        setSuggestion(suggestionData);
      }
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

  const formatPercentage = (value: number) => {
    return `${(value * 100).toFixed(2)}%`;
  };

  const getRegimeName = (regime: TaxRegime) => {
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
      <div className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-lg">
        <div className="flex items-center justify-center space-x-2">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-accent"></div>
          <span className="text-gray-600 dark:text-gray-300">Calculando regimes tributários...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-200 dark:border-red-800">
        <div className="flex items-center space-x-2">
          <AlertCircle className="h-5 w-5 text-red-500" />
          <span className="text-red-700 dark:text-red-300">{error}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
        <div className="flex items-center space-x-2 mb-4">
          <Calculator className="h-6 w-6 text-accent" />
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
            Seleção de Regime Tributário
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
            <div className="text-sm text-gray-600 dark:text-gray-300">Receita Anual</div>
            <div className="text-2xl font-bold text-gray-900 dark:text-white">
              {formatCurrency(annualRevenue)}
            </div>
          </div>

          {suggestion && (
            <>
              <div className="bg-accent/10 p-4 rounded-lg">
                <div className="text-sm text-accent font-medium">Regime Sugerido</div>
                <div className="text-lg font-semibold text-accent">
                  {getRegimeName(suggestion.suggestedRegime)}
                </div>
              </div>

              <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg">
                <div className="text-sm text-green-600 dark:text-green-300">Economia Estimada</div>
                <div className="text-lg font-semibold text-green-700 dark:text-green-300">
                  {formatCurrency(suggestion.savings)}
                </div>
              </div>
            </>
          )}
        </div>

        {suggestion && (
          <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
            <div className="flex items-start space-x-2">
              <CheckCircle className="h-5 w-5 text-blue-500 mt-0.5" />
              <div>
                <div className="font-medium text-blue-900 dark:text-blue-100">
                  Recomendação
                </div>
                <div className="text-blue-700 dark:text-blue-200 mt-1">
                  {suggestion.reason}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Regime Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {calculations.map((calc) => (
          <div
            key={calc.regime}
            className={`bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border-2 cursor-pointer transition-all duration-300 hover:shadow-xl ${
              selectedRegime === calc.regime
                ? 'border-accent bg-accent/5'
                : 'border-gray-200 dark:border-gray-700 hover:border-accent/50'
            }`}
            onClick={() => onRegimeChange(calc.regime)}
          >
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-lg font-semibold text-gray-900 dark:text-white">
                {getRegimeName(calc.regime)}
              </h4>
              {selectedRegime === calc.regime && (
                <CheckCircle className="h-5 w-5 text-accent" />
              )}
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600 dark:text-gray-300">Carga Tributária Total</span>
                <span className="font-semibold text-gray-900 dark:text-white">
                  {formatCurrency(calc.totalTax)}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600 dark:text-gray-300">Alíquota Efetiva</span>
                <span className="font-semibold text-accent">
                  {formatPercentage(calc.effectiveRate)}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600 dark:text-gray-300">Mensal</span>
                <span className="font-semibold text-gray-900 dark:text-white">
                  {formatCurrency(calc.monthlyTax)}
                </span>
              </div>

              <div className="pt-3 border-t border-gray-200 dark:border-gray-700">
                <div className="text-xs text-gray-500 dark:text-gray-400 space-y-1">
                  <div className="flex justify-between">
                    <span>PIS/COFINS:</span>
                    <span>{formatCurrency(calc.taxBreakdown.pis + calc.taxBreakdown.cofins)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>IRPJ/CSLL:</span>
                    <span>{formatCurrency(calc.taxBreakdown.irpj + calc.taxBreakdown.csll)}</span>
                  </div>
                  {calc.taxBreakdown.iss && (
                    <div className="flex justify-between">
                      <span>ISS:</span>
                      <span>{formatCurrency(calc.taxBreakdown.iss)}</span>
                    </div>
                  )}
                  {calc.taxBreakdown.cpp && (
                    <div className="flex justify-between">
                      <span>CPP:</span>
                      <span>{formatCurrency(calc.taxBreakdown.cpp)}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Comparison Summary */}
      {calculations.length > 1 && (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
          <div className="flex items-center space-x-2 mb-4">
            <TrendingUp className="h-5 w-5 text-accent" />
            <h4 className="text-lg font-semibold text-gray-900 dark:text-white">
              Comparação de Regimes
            </h4>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left py-2 text-gray-600 dark:text-gray-300">Regime</th>
                  <th className="text-right py-2 text-gray-600 dark:text-gray-300">Total Anual</th>
                  <th className="text-right py-2 text-gray-600 dark:text-gray-300">Alíquota</th>
                  <th className="text-right py-2 text-gray-600 dark:text-gray-300">Mensal</th>
                </tr>
              </thead>
              <tbody>
                {calculations
                  .sort((a, b) => a.totalTax - b.totalTax)
                  .map((calc) => (
                    <tr key={calc.regime} className="border-b border-gray-100 dark:border-gray-700">
                      <td className="py-3 font-medium text-gray-900 dark:text-white">
                        {getRegimeName(calc.regime)}
                      </td>
                      <td className="py-3 text-right font-semibold text-gray-900 dark:text-white">
                        {formatCurrency(calc.totalTax)}
                      </td>
                      <td className="py-3 text-right text-accent">
                        {formatPercentage(calc.effectiveRate)}
                      </td>
                      <td className="py-3 text-right text-gray-900 dark:text-white">
                        {formatCurrency(calc.monthlyTax)}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
