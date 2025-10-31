import React, { useState } from 'react';
import { Globe, TrendingUp, Target, Users, DollarSign, BarChart3, Award, Zap, Building2, Activity } from 'lucide-react';

interface MarketData {
  region: string;
  marketSize: number;
  growth: number;
  competition: number;
  opportunity: number;
  penetration: number;
  cagr: number;
  segments: Array<{
    name: string;
    size: number;
    growth: number;
  }>;
}

interface CompetitorAnalysis {
  name: string;
  marketShare: number;
  strengths: string[];
  weaknesses: string[];
  threat: 'low' | 'medium' | 'high';
  revenue: number;
  employees: number;
  founded: number;
}

export const MarketIntelligence: React.FC = () => {
  const [selectedRegion, setSelectedRegion] = useState('brazil');
  
  const marketData: MarketData[] = [
    {
      region: 'Brasil',
      marketSize: 2.8,
      growth: 23.5,
      competition: 7,
      opportunity: 85,
      penetration: 12.8,
      cagr: 18.2,
      segments: [
        { name: 'Hospitais', size: 1.2, growth: 28 },
        { name: 'Indústria', size: 0.9, growth: 22 },
        { name: 'Varejo', size: 0.7, growth: 19 }
      ]
    },
    {
      region: 'México',
      marketSize: 1.9,
      growth: 31.2,
      competition: 5,
      opportunity: 92,
      penetration: 0,
      cagr: 25.1,
      segments: [
        { name: 'Manufatura', size: 0.8, growth: 35 },
        { name: 'Saúde', size: 0.6, growth: 29 },
        { name: 'Governo', size: 0.5, growth: 27 }
      ]
    },
    {
      region: 'Argentina',
      marketSize: 1.2,
      growth: 18.7,
      competition: 4,
      opportunity: 78,
      penetration: 0,
      cagr: 15.3,
      segments: [
        { name: 'Agronegócio', size: 0.5, growth: 22 },
        { name: 'Energia', size: 0.4, growth: 16 },
        { name: 'Financeiro', size: 0.3, growth: 14 }
      ]
    },
    {
      region: 'Colômbia',
      marketSize: 0.8,
      growth: 28.9,
      competition: 3,
      opportunity: 88,
      penetration: 0,
      cagr: 22.4,
      segments: [
        { name: 'Petróleo & Gás', size: 0.3, growth: 32 },
        { name: 'Telecomunicações', size: 0.3, growth: 26 },
        { name: 'Logística', size: 0.2, growth: 28 }
      ]
    }
  ];

  const competitors: CompetitorAnalysis[] = [
    {
      name: 'SAP',
      marketShare: 28.5,
      strengths: ['Brand Recognition Global', 'Enterprise Features', 'Ecosystem Completo'],
      weaknesses: ['Alto Custo', 'Implementação Complexa', 'UX Desatualizada'],
      threat: 'high',
      revenue: 32000000000,
      employees: 107000,
      founded: 1972
    },
    {
      name: 'Oracle',
      marketShare: 22.1,
      strengths: ['Integração Database', 'Escalabilidade', 'Segurança Enterprise'],
      weaknesses: ['Licenciamento Caro', 'Vendor Lock-in', 'Inovação Lenta'],
      threat: 'medium',
      revenue: 42000000000,
      employees: 143000,
      founded: 1977
    },
    {
      name: 'Microsoft Dynamics',
      marketShare: 18.7,
      strengths: ['Integração Office 365', 'Cloud Native', 'Interface Familiar'],
      weaknesses: ['Customização Limitada', 'Foco Específico', 'Modelo de Preços'],
      threat: 'medium',
      revenue: 198000000000,
      employees: 221000,
      founded: 1975
    },
    {
      name: 'Totvs',
      marketShare: 15.2,
      strengths: ['Mercado Local', 'Compliance Brasil', 'Suporte Nacional'],
      weaknesses: ['Inovação Limitada', 'Tecnologia Legacy', 'Escalabilidade'],
      threat: 'low',
      revenue: 2800000000,
      employees: 12500,
      founded: 1983
    }
  ];

  const getThreatColor = (threat: CompetitorAnalysis['threat']) => {
    switch (threat) {
      case 'high':
        return 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/20 dark:text-red-300 dark:border-red-700';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-300 dark:border-yellow-700';
      default:
        return 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/20 dark:text-green-300 dark:border-green-700';
    }
  };

  const currentMarket = marketData.find(m => m.region.toLowerCase() === selectedRegion) || marketData[0];

  return (
    <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-3xl border border-gray-200/50 dark:border-gray-700/50 shadow-2xl p-8">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center space-x-4">
          <div className="w-16 h-16 bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 rounded-3xl flex items-center justify-center shadow-2xl animate-glow">
            <Globe size={32} className="text-white" />
          </div>
          <div>
            <h2 className="text-3xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
              Market Intelligence
            </h2>
            <p className="text-gray-600 dark:text-gray-300 text-lg font-medium">
              Análise competitiva e oportunidades de mercado
            </p>
          </div>
        </div>
        
        <select
          value={selectedRegion}
          onChange={(e) => setSelectedRegion(e.target.value)}
          className="px-6 py-3 bg-white dark:bg-gray-700 border-2 border-gray-200 dark:border-gray-600 rounded-2xl focus:ring-4 focus:ring-accent/20 focus:border-accent transition-all duration-300 shadow-lg text-lg font-semibold"
        >
          <option value="brazil">🇧🇷 Brasil</option>
          <option value="méxico">🇲🇽 México</option>
          <option value="argentina">🇦🇷 Argentina</option>
          <option value="colômbia">🇨🇴 Colômbia</option>
        </select>
      </div>

      {/* Market Overview */}
      <div className="grid grid-cols-1 md:grid-cols-6 gap-6 mb-8">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 p-6 rounded-2xl border border-blue-200/50 dark:border-blue-700/50 shadow-lg">
          <div className="text-center">
            <DollarSign size={28} className="text-blue-600 mx-auto mb-3" />
            <div className="text-2xl font-bold text-blue-900 dark:text-blue-100">${currentMarket.marketSize}B</div>
            <div className="text-sm text-blue-700 dark:text-blue-300 font-medium">Tamanho do Mercado</div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 p-6 rounded-2xl border border-green-200/50 dark:border-green-700/50 shadow-lg">
          <div className="text-center">
            <TrendingUp size={28} className="text-green-600 mx-auto mb-3" />
            <div className="text-2xl font-bold text-green-900 dark:text-green-100">{currentMarket.growth}%</div>
            <div className="text-sm text-green-700 dark:text-green-300 font-medium">Crescimento Anual</div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-900/20 dark:to-orange-800/20 p-6 rounded-2xl border border-orange-200/50 dark:border-orange-700/50 shadow-lg">
          <div className="text-center">
            <Users size={28} className="text-orange-600 mx-auto mb-3" />
            <div className="text-2xl font-bold text-orange-900 dark:text-orange-100">{currentMarket.competition}</div>
            <div className="text-sm text-orange-700 dark:text-orange-300 font-medium">Competidores</div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 p-6 rounded-2xl border border-purple-200/50 dark:border-purple-700/50 shadow-lg">
          <div className="text-center">
            <Target size={28} className="text-purple-600 mx-auto mb-3" />
            <div className="text-2xl font-bold text-purple-900 dark:text-purple-100">{currentMarket.opportunity}%</div>
            <div className="text-sm text-purple-700 dark:text-purple-300 font-medium">Oportunidade</div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 dark:from-indigo-900/20 dark:to-indigo-800/20 p-6 rounded-2xl border border-indigo-200/50 dark:border-indigo-700/50 shadow-lg">
          <div className="text-center">
            <BarChart3 size={28} className="text-indigo-600 mx-auto mb-3" />
            <div className="text-2xl font-bold text-indigo-900 dark:text-indigo-100">{currentMarket.penetration}%</div>
            <div className="text-sm text-indigo-700 dark:text-indigo-300 font-medium">Penetração</div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-pink-50 to-pink-100 dark:from-pink-900/20 dark:to-pink-800/20 p-6 rounded-2xl border border-pink-200/50 dark:border-pink-700/50 shadow-lg">
          <div className="text-center">
            <Activity size={28} className="text-pink-600 mx-auto mb-3" />
            <div className="text-2xl font-bold text-pink-900 dark:text-pink-100">{currentMarket.cagr}%</div>
            <div className="text-sm text-pink-700 dark:text-pink-300 font-medium">CAGR</div>
          </div>
        </div>
      </div>

      {/* Market Segments */}
      <div className="bg-white/80 dark:bg-gray-700/80 backdrop-blur-sm rounded-2xl border border-gray-200/50 dark:border-gray-600/50 shadow-lg p-8 mb-8">
        <div className="flex items-center space-x-3 mb-6">
          <Building2 size={24} className="text-blue-500" />
          <h3 className="text-xl font-bold text-primary dark:text-white">Segmentos de Mercado - {currentMarket.region}</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {currentMarket.segments.map((segment, index) => (
            <div key={index} className="bg-white/90 dark:bg-gray-600/90 p-6 rounded-xl border border-gray-200/50 dark:border-gray-500/50 shadow-lg">
              <h4 className="text-lg font-bold text-primary dark:text-white mb-4">{segment.name}</h4>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-300">Tamanho:</span>
                  <span className="font-bold text-primary dark:text-white">${segment.size}B</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-300">Crescimento:</span>
                  <span className="font-bold text-green-600">{segment.growth}%</span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                  <div 
                    className="bg-gradient-to-r from-blue-500 to-blue-600 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${(segment.size / currentMarket.marketSize) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Competitive Analysis */}
      <div className="bg-white/80 dark:bg-gray-700/80 backdrop-blur-sm rounded-2xl border border-gray-200/50 dark:border-gray-600/50 shadow-lg p-8">
        <div className="flex items-center space-x-3 mb-6">
          <Award size={24} className="text-orange-500" />
          <h3 className="text-xl font-bold text-primary dark:text-white">Análise Competitiva Detalhada</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {competitors.map((competitor) => (
            <div key={competitor.name} className="bg-white/90 dark:bg-gray-600/90 p-6 rounded-xl border border-gray-200/50 dark:border-gray-500/50 shadow-lg hover:shadow-xl transition-all duration-300">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-lg font-bold text-primary dark:text-white">{competitor.name}</h4>
                <div className="flex items-center space-x-3">
                  <span className="text-sm font-bold text-primary dark:text-white">{competitor.marketShare}%</span>
                  <span className={`inline-flex px-2 py-1 rounded-full text-xs font-bold border ${getThreatColor(competitor.threat)}`}>
                    {competitor.threat === 'high' ? '🔴 Alta Ameaça' : competitor.threat === 'medium' ? '🟡 Média Ameaça' : '🟢 Baixa Ameaça'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4 text-xs">
                <div className="text-center p-2 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  <div className="font-bold text-primary dark:text-white">${(competitor.revenue / 1000000000).toFixed(1)}B</div>
                  <div className="text-gray-600 dark:text-gray-400">Receita</div>
                </div>
                <div className="text-center p-2 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  <div className="font-bold text-primary dark:text-white">{(competitor.employees / 1000).toFixed(0)}k</div>
                  <div className="text-gray-600 dark:text-gray-400">Funcionários</div>
                </div>
                <div className="text-center p-2 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  <div className="font-bold text-primary dark:text-white">{new Date().getFullYear() - competitor.founded}</div>
                  <div className="text-gray-600 dark:text-gray-400">Anos</div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h5 className="text-sm font-semibold text-green-700 dark:text-green-300 mb-2">💪 Forças:</h5>
                  <ul className="space-y-1">
                    {competitor.strengths.map((strength, index) => (
                      <li key={index} className="text-xs text-green-600 dark:text-green-400 flex items-center space-x-1">
                        <div className="w-1 h-1 bg-green-500 rounded-full"></div>
                        <span>{strength}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h5 className="text-sm font-semibold text-red-700 dark:text-red-300 mb-2">⚠️ Fraquezas:</h5>
                  <ul className="space-y-1">
                    {competitor.weaknesses.map((weakness, index) => (
                      <li key={index} className="text-xs text-red-600 dark:text-red-400 flex items-center space-x-1">
                        <div className="w-1 h-1 bg-red-500 rounded-full"></div>
                        <span>{weakness}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Market Opportunity Matrix */}
      <div className="bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-900/20 dark:to-blue-900/20 p-8 rounded-2xl border border-green-200 dark:border-green-700">
        <div className="flex items-center space-x-3 mb-6">
          <Target size={24} className="text-green-600" />
          <h3 className="text-xl font-bold text-green-900 dark:text-green-100">Matriz de Oportunidades</h3>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
            <h4 className="text-lg font-semibold text-green-800 dark:text-green-200 mb-4">🎯 Oportunidades Identificadas:</h4>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-white/80 dark:bg-green-800/20 rounded-lg">
                <span className="text-green-700 dark:text-green-300">Hospitais Médio Porte</span>
                <span className="font-bold text-green-900 dark:text-green-100">Alto Potencial</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-white/80 dark:bg-green-800/20 rounded-lg">
                <span className="text-green-700 dark:text-green-300">Indústria 4.0</span>
                <span className="font-bold text-green-900 dark:text-green-100">Crescimento Rápido</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-white/80 dark:bg-green-800/20 rounded-lg">
                <span className="text-green-700 dark:text-green-300">Governo Digital</span>
                <span className="font-bold text-green-900 dark:text-green-100">Mercado Emergente</span>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-lg font-semibold text-blue-800 dark:text-blue-200 mb-4">📊 Vantagens Competitivas:</h4>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-white/80 dark:bg-blue-800/20 rounded-lg">
                <span className="text-blue-700 dark:text-blue-300">Implementação Rápida</span>
                <span className="font-bold text-blue-900 dark:text-blue-100">50% mais rápido</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-white/80 dark:bg-blue-800/20 rounded-lg">
                <span className="text-blue-700 dark:text-blue-300">Custo-Benefício</span>
                <span className="font-bold text-blue-900 dark:text-blue-100">40% menor custo</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-white/80 dark:bg-blue-800/20 rounded-lg">
                <span className="text-blue-700 dark:text-blue-300">Suporte Nacional</span>
                <span className="font-bold text-blue-900 dark:text-blue-100">24/7 em PT-BR</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};