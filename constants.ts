import { Bond, BondType, Country, CountryMacroData } from './types';

// ============================================================================
// DEFAULT DEFINITIONS
// These serve as the initial catalog for the scanner. 
// The rates here are placeholders until the "Sync Live Data" feature is used.
// ============================================================================

export const COUNTRIES: Record<string, Country> = {
  US: { code: 'US', name: 'United States', currency: 'USD', flag: '🇺🇸', baseInflation: 3.2, taxRate: 15 },
  BR: { code: 'BR', name: 'Brazil', currency: 'BRL', flag: '🇧🇷', baseInflation: 4.5, taxRate: 15 }, 
  DE: { code: 'DE', name: 'Germany', currency: 'EUR', flag: '🇩🇪', baseInflation: 2.4, taxRate: 25 },
  JP: { code: 'JP', name: 'Japan', currency: 'JPY', flag: '🇯🇵', baseInflation: 2.8, taxRate: 20 },
  MX: { code: 'MX', name: 'Mexico', currency: 'MXN', flag: '🇲🇽', baseInflation: 4.8, taxRate: 10 },
};

export const DEFAULT_BOND_DEFINITIONS: Bond[] = [
  // USA
  { id: 'us-tbill-1y', countryCode: 'US', name: 'US Treasury Bill 1Y', type: BondType.FIXED, rate: 0, maturityDate: '2025-05-01', riskRating: 'AA+', minInvestment: 100 },
  { id: 'us-tnote-10y', countryCode: 'US', name: 'US Treasury Note 10Y', type: BondType.FIXED, rate: 0, maturityDate: '2034-05-01', riskRating: 'AA+', minInvestment: 100 },
  // Brazil
  { id: 'br-selic-2029', countryCode: 'BR', name: 'Tesouro Selic 2029', type: BondType.FLOATING, rate: 0, maturityDate: '2029-03-01', riskRating: 'BB', minInvestment: 140 },
  { id: 'br-ipca-2035', countryCode: 'BR', name: 'Tesouro IPCA+ 2035', type: BondType.INFLATION, rate: 0, maturityDate: '2035-05-15', riskRating: 'BB', minInvestment: 30 },
  { id: 'br-pre-2031', countryCode: 'BR', name: 'Tesouro Prefixado 2031', type: BondType.FIXED, rate: 0, maturityDate: '2031-01-01', riskRating: 'BB', minInvestment: 35 },
  // Germany
  { id: 'de-bund-10y', countryCode: 'DE', name: 'German Bund 10Y', type: BondType.FIXED, rate: 0, maturityDate: '2034-05-01', riskRating: 'AAA', minInvestment: 1000 },
  // Mexico
  { id: 'mx-cetes-1y', countryCode: 'MX', name: 'CETES 1Y', type: BondType.FIXED, rate: 0, maturityDate: '2025-05-01', riskRating: 'BBB', minInvestment: 100 },
  // Japan
  { id: 'jp-jgb-10y', countryCode: 'JP', name: 'JGB 10Y', type: BondType.FIXED, rate: 0, maturityDate: '2034-05-01', riskRating: 'A+', minInvestment: 50000 }
];

// Mock 12-month history for Macro Dashboard (Can be updated via API later)
export const MACRO_DATA: Record<string, CountryMacroData> = {
  US: {
    countryCode: 'US',
    interestRateHistory: [
      { date: '2023-05', value: 5.25 }, { date: '2023-06', value: 5.25 }, { date: '2023-07', value: 5.50 }, { date: '2023-08', value: 5.50 },
      { date: '2023-09', value: 5.50 }, { date: '2023-10', value: 5.50 }, { date: '2023-11', value: 5.50 }, { date: '2023-12', value: 5.50 },
      { date: '2024-01', value: 5.50 }, { date: '2024-02', value: 5.50 }, { date: '2024-03', value: 5.50 }, { date: '2024-04', value: 5.50 }
    ],
    inflationHistory: [
      { date: '2023-05', value: 4.0 }, { date: '2023-06', value: 3.0 }, { date: '2023-07', value: 3.2 }, { date: '2023-08', value: 3.7 },
      { date: '2023-09', value: 3.7 }, { date: '2023-10', value: 3.2 }, { date: '2023-11', value: 3.1 }, { date: '2023-12', value: 3.4 },
      { date: '2024-01', value: 3.1 }, { date: '2024-02', value: 3.2 }, { date: '2024-03', value: 3.5 }, { date: '2024-04', value: 3.4 }
    ],
    unemploymentHistory: [
      { date: '2023-05', value: 3.7 }, { date: '2023-08', value: 3.8 }, { date: '2023-11', value: 3.7 }, { date: '2024-02', value: 3.9 }
    ],
    gdpGrowthHistory: [
      { date: '2023-Q2', value: 2.1 }, { date: '2023-Q3', value: 4.9 }, { date: '2023-Q4', value: 3.4 }, { date: '2024-Q1', value: 1.6 }
    ]
  },
  BR: {
    countryCode: 'BR',
    interestRateHistory: [
      { date: '2023-05', value: 13.75 }, { date: '2023-06', value: 13.75 }, { date: '2023-07', value: 13.75 }, { date: '2023-08', value: 13.25 },
      { date: '2023-09', value: 12.75 }, { date: '2023-10', value: 12.75 }, { date: '2023-11', value: 12.25 }, { date: '2023-12', value: 11.75 },
      { date: '2024-01', value: 11.25 }, { date: '2024-02', value: 11.25 }, { date: '2024-03', value: 10.75 }, { date: '2024-04', value: 10.75 }
    ],
    inflationHistory: [
      { date: '2023-05', value: 3.94 }, { date: '2023-06', value: 3.16 }, { date: '2023-07', value: 3.99 }, { date: '2023-08', value: 4.61 },
      { date: '2023-09', value: 5.19 }, { date: '2023-10', value: 4.82 }, { date: '2023-11', value: 4.68 }, { date: '2023-12', value: 4.62 },
      { date: '2024-01', value: 4.51 }, { date: '2024-02', value: 4.50 }, { date: '2024-03', value: 3.93 }, { date: '2024-04', value: 3.69 }
    ],
    unemploymentHistory: [
      { date: '2023-05', value: 8.3 }, { date: '2023-08', value: 7.8 }, { date: '2023-11', value: 7.5 }, { date: '2024-02', value: 7.6 }
    ],
    gdpGrowthHistory: [
      { date: '2023-Q2', value: 3.4 }, { date: '2023-Q3', value: 2.0 }, { date: '2023-Q4', value: 2.1 }, { date: '2024-Q1', value: 0.8 }
    ]
  },
  DE: {
    countryCode: 'DE',
    interestRateHistory: [
      { date: '2023-05', value: 3.75 }, { date: '2023-06', value: 4.00 }, { date: '2023-09', value: 4.50 }, { date: '2024-04', value: 4.50 }
    ],
    inflationHistory: [
      { date: '2023-05', value: 6.1 }, { date: '2023-09', value: 4.5 }, { date: '2023-12', value: 3.7 }, { date: '2024-03', value: 2.2 }
    ],
    unemploymentHistory: [
      { date: '2023-05', value: 5.6 }, { date: '2023-11', value: 5.9 }, { date: '2024-04', value: 5.9 }
    ],
    gdpGrowthHistory: [
      { date: '2023-Q2', value: -0.1 }, { date: '2023-Q3', value: -0.1 }, { date: '2023-Q4', value: -0.3 }, { date: '2024-Q1', value: 0.2 }
    ]
  }
};