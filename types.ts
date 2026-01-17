export enum BondType {
  FIXED = 'Fixed Rate',
  FLOATING = 'Floating Rate',
  INFLATION = 'Inflation Linked',
}

export interface Country {
  code: string;
  name: string;
  currency: string;
  flag: string;
  baseInflation: number; // Estimated current annual inflation
  taxRate: number; // Simplified flat tax for estimation
}

export interface Bond {
  id: string;
  countryCode: string;
  name: string;
  type: BondType;
  rate: number; // Annual yield percentage
  maturityDate: string;
  riskRating: string; // AAA, BBB-, etc.
  minInvestment: number;
  description?: string;
  // Real Data Metadata
  isLive?: boolean;
  lastUpdated?: string; // ISO String
  sourceUrl?: string;
  // User Data Metadata
  isCustom?: boolean;
  customCountry?: Country; // If the bond belongs to a user-created country
}

export interface SimulationParams {
  initialInvestment: number;
  monthlyContribution: number;
  years: number;
  reinvestCoupons: boolean;
  projectedInflation: number; // User override or system default
  customYield?: number; // Manual override for the interest rate
  
  // Step-Up Contribution Params
  stepUpEnabled: boolean;
  stepUpValue: number; // Amount or Percentage
  stepUpType: 'PERCENTAGE' | 'AMOUNT';
  stepUpFrequency: number; // In months (e.g., 12 for annual)
}

export interface SimulationPoint {
  month: number;
  grossAmount: number;
  netAmount: number;
  investedAmount: number;
  monthlyInput: number; // Track specific contribution for this month
  realValue: number; // Purchasing power (Gross discounted by inflation)
  realGain: number; // Pure gain above inflation (Real Value - Invested)
}

export interface SimulationResult {
  totalInvested: number;
  grossTotal: number;
  netTotal: number;
  totalInterest: number;
  realReturnRate: number; // Inflation adjusted
  dataPoints: SimulationPoint[];
}

// --- MACRO TYPES ---

export type MacroIndicatorType = 'INTEREST_RATE' | 'INFLATION' | 'UNEMPLOYMENT' | 'GDP_GROWTH';

export interface MacroDataPoint {
  date: string; // YYYY-MM
  value: number;
}

export interface CountryMacroData {
  countryCode: string;
  interestRateHistory: MacroDataPoint[];
  inflationHistory: MacroDataPoint[];
  unemploymentHistory: MacroDataPoint[];
  gdpGrowthHistory: MacroDataPoint[]; // YoY
}

export enum EconomicCyclePhase {
  RECESSION = 'Recession',
  RECOVERY = 'Recovery',
  EXPANSION = 'Expansion',
  OVERHEATING = 'Overheating'
}

export interface CycleAnalysis {
  score: number; // -100 to 100
  phase: EconomicCyclePhase;
  summary: string;
}