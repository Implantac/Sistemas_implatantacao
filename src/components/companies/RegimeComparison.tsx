import React, { useState, useEffect } from 'react';
import { BarChart3, TrendingDown, TrendingUp, DollarSign, Percent } from 'lucide-react';
import { RegimeCalculation, RegimeComparison as RegimeComparisonData } from '../../types/regime';

interface RegimeComparisonProps {
  calculations: RegimeCalculation[];
  onRegimeSelect?: (regime: string) => void;
}

export const RegimeComparison: React.FC<RegimeComparisonProps> = ({
  calculations,
  onRegimeSelect
}) => {
  const [comparison, setComparison] = useState<RegimeComparisonData | null>(null);

  useEffect(() => {
    if (calculations.length >= 2) {
      generateComparison();
    }
  }, [calculations]);

  const generateComparison = async () => {
    try {
      const response = await fetch('/api/regime/compare', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          calculations: calculations.map(calc => ({
            regime: calc.regime,
            annualRevenue: calc.annualRevenue
          }))
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setComparison(data);
      }
    } catch (error) {
      console.error('Erro ao gerar comparação:', error);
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

  const getRegimeColor = (regime: string) => {
    switch (regime) {
      case 'simples_nacional':
        return 'bg-green-500';
      case 'lucro_presumido':
        return 'bg-blue-500';
      case 'lucro_real':
        return 'bg-purple-500';
      default:
        return 'bg-gray-500';
    }
  };

  const sortedCalculations = [...calculations].sort((a, b) => a.totalTax - b.totalTax);
  const bestOption = sortedCalculations[0];
  const worstOption = sortedCalculations[sortedCalculations.length - 1];
  const savings = worstOption.totalTax - bestOption.totalTax;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
      <div className="flex items-center space-x-2 mb-6">
        <BarChart3 className="h-6 w-6 text-accent" />
        <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
          Comparação de Regimes Tributários
        </h3>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg border border-green-200 dark:border-green-800">
          <div className="flex items-center space-x-2">
            <TrendingDown className="h-5 w-5 text-green-600" />
            <div>
              <div className="text-sm text-green-600 dark:text-green-300 font-medium">
                Melhor Opção
              </div>
              <div className="text-lg font-bold text-green-700 dark:text-green-300">
                {getRegimeName(bestOption.regime)}
              </div>
            </div>
          </div>
        </div>

        <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
          <div className="flex items-center space-x-2">
            <DollarSign className="h-5 w-5 text-blue-600" />
            <div>
              <div className="text-sm text-blue-600 dark:text-blue-300 font-medium">
                Economia Potencial
              </div>
              <div className="text-lg font-bold text-blue-700 dark:text-blue-300">
                {formatCurrency(savings)}
              </div>
            </div>
          </div>
        </div>

        <div className="bg-purple-50 dark:bg-purple-900/20 p-4 rounded-lg border border-purple-200 dark:border-purple-800">
          <div className="flex items-center space-x-2">
            <Percent className="h-5 w-5 text-purple-600" />
            <div>
              <div className="text-sm text-purple-600 dark:text-purple-300 font-medium">
                Diferença Relativa
              </div>
              <div className="text-lg font-bold text-purple-700 dark:text-purple-300">
                {formatPercentage(savings / worstOption.totalTax)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Comparison Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b-2 border-gray-200 dark:border-gray-700">
              <th className="text-left py-3 px-4 text-gray-900 dark:text-white font-semibold">
                Regime Tributário
              </th>
              <th className="text-right py-3 px-4 text-gray-900 dark:text-white font-semibold">
                Receita Anual
              </th>
              <th className="text-right py-3 px-4 text-gray-900 dark:text-white font-semibold">
                Total de Impostos
              </th>
              <th className="text-right py-3 px-4 text-gray-900 dark:text-white font-semibold">
                Alíquota Efetiva
              </th>
              <th className="text-right py-3 px-4 text-gray-900 dark:text-white font-semibold">
                Valor Mensal
              </th>
              <th className="text-center py-3 px-4 text-gray-900 dark:text-white font-semibold">
                Posição
              </th>
            </tr>
          </thead>
          <tbody>
            {sortedCalculations.map((calc, index) => (
              <tr
                key={calc.regime}
                className={`border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors ${
                  index === 0 ? 'bg-green-50 dark:bg-green-900/10' : ''
                }`}
                onClick={() => onRegimeSelect?.(calc.regime)}
              >
                <td className="py-4 px-4">
                  <div className="flex items-center space-x-3">
                    <div className={`w-4 h-4 rounded-full ${getRegimeColor(calc.regime)}`}></div>
                    <div>
                      <div className="font-medium text-gray-900 dark:text-white">
                        {getRegimeName(calc.regime)}
                      </div>
                      {index === 0 && (
                        <div className="text-xs text-green-600 dark:text-green-400 font-medium">
                          Recomendado
                        </div>
                      )}
                    </div>
                  </div>
                </td>
                <td className="py-4 px-4 text-right font-mono text-gray-900 dark:text-white">
                  {formatCurrency(calc.annualRevenue)}
                </td>
                <td className="py-4 px-4 text-right">
                  <div className="font-semibold text-gray-900 dark:text-white">
                    {formatCurrency(calc.totalTax)}
                  </div>
                  {index > 0 && (
                    <div className="text-xs text-red-600 dark:text-red-400">
                      +{formatCurrency(calc.totalTax - bestOption.totalTax)}
                    </div>
                  )}
                </td>
                <td className="py-4 px-4 text-right">
                  <div className="font-semibold text-accent">
                    {formatPercentage(calc.effectiveRate)}
                  </div>
                </td>
                <td className="py-4 px-4 text-right font-mono text-gray-900 dark:text-white">
                  {formatCurrency(calc.monthlyTax)}
                </td>
                <td className="py-4 px-4 text-center">
                  <div className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    index === 0
                      ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                      : index === 1
                      ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'
                      : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
                  }`}>
                    {index === 0 ? (
                      <TrendingUp className="w-3 h-3 mr-1" />
                    ) : (
                      <TrendingDown className="w-3 h-3 mr-1" />
                    )}
                    {index + 1}º
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Tax Breakdown */}
      <div className="mt-8">
        <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Detalhamento por Imposto
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {calculations.map((calc) => (
            <div key={calc.regime} className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-lg">
              <h5 className="font-medium text-gray-900 dark:text-white mb-3">
                {getRegimeName(calc.regime)}
              </h5>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-300">PIS:</span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {formatCurrency(calc.taxBreakdown.pis)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-300">COFINS:</span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {formatCurrency(calc.taxBreakdown.cofins)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-300">IRPJ:</span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {formatCurrency(calc.taxBreakdown.irpj)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-300">CSLL:</span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {formatCurrency(calc.taxBreakdown.csll)}
                  </span>
                </div>
                {calc.taxBreakdown.iss && (
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-300">ISS:</span>
                    <span className="font-medium text-gray-900 dark:text-white">
                      {formatCurrency(calc.taxBreakdown.iss)}
                    </span>
                  </div>
                )}
                {calc.taxBreakdown.cpp && (
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-300">CPP:</span>
                    <span className="font-medium text-gray-900 dark:text-white">
                      {formatCurrency(calc.taxBreakdown.cpp)}
                    </span>
                  </div>
                )}
                <div className="border-t border-gray-300 dark:border-gray-600 pt-2 mt-3">
                  <div className="flex justify-between font-semibold">
                    <span className="text-gray-900 dark:text-white">Total:</span>
                    <span className="text-accent">
                      {formatCurrency(calc.totalTax)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recommendation */}
      {comparison && (
        <div className="mt-6 bg-accent/10 border border-accent/20 rounded-lg p-4">
          <div className="flex items-start space-x-3">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-accent rounded-full flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-white" />
              </div>
            </div>
            <div>
              <h5 className="font-medium text-accent mb-1">
                Recomendação Automática
              </h5>
              <p className="text-sm text-gray-700 dark:text-gray-300">
                {comparison.recommendation}
              </p>
              {comparison.savings > 0 && (
                <p className="text-sm font-medium text-accent mt-2">
                  Economia estimada: {formatCurrency(comparison.savings)} por ano
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
