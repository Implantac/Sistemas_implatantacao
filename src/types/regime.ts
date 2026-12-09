export type TaxRegime = 'simples_nacional' | 'lucro_presumido' | 'lucro_real';

export interface RegimeCalculation {
  regime: TaxRegime;
  annualRevenue: number;
  taxBreakdown: {
    pis: number;
    cofins: number;
    irpj: number;
    csll: number;
    iss?: number;
    cpp?: number;
    icms?: number;
  };
  totalTax: number;
  effectiveRate: number;
  monthlyTax: number;
}

export interface RegimeSuggestion {
  suggestedRegime: TaxRegime;
  reason: string;
  savings: number;
  calculations: RegimeCalculation[];
}

export interface RegimeValidation {
  isValid: boolean;
  regime: TaxRegime;
  annualRevenue: number;
  message: string;
  limits: {
    min: number;
    max: number;
  };
}

export interface RegimeComparison {
  regimes: RegimeCalculation[];
  bestOption: TaxRegime;
  savings: number;
  recommendation: string;
}
