import { CountryMacroData, CycleAnalysis, EconomicCyclePhase } from '../types';

/**
 * Calculates a synthetic "Economic Heat Score" from -100 (Deep Recession) to +100 (Overheating).
 * Methodology:
 * - GDP Growth: Positive contributes to heat, negative to cooling. (Weight: 40%)
 * - Inflation: High contributes to heat (often demand-pull). (Weight: 30%)
 * - Unemployment: Low contributes to heat (tight labor market). (Weight: 30%)
 */
export const calculateEconomicCycle = (data: CountryMacroData): CycleAnalysis => {
  if (!data) return { score: 0, phase: EconomicCyclePhase.RECOVERY, summary: 'Insufficient Data' };

  // Get latest values
  const gdp = data.gdpGrowthHistory[data.gdpGrowthHistory.length - 1]?.value || 0;
  const inflation = data.inflationHistory[data.inflationHistory.length - 1]?.value || 0;
  const unemployment = data.unemploymentHistory[data.unemploymentHistory.length - 1]?.value || 0;

  // Normalization logic (simplified for demonstration)
  // GDP: -2% (Recession) to +5% (Boom) mapped to -100 to 100
  let gdpScore = ((gdp - 1.5) / 3.5) * 100;
  gdpScore = Math.max(-100, Math.min(100, gdpScore));

  // Inflation: 2% (Target) is neutral (0). 10% is Hot (+100). 0% is Cold (-50).
  let inflationScore = ((inflation - 2) / 8) * 100;
  inflationScore = Math.max(-100, Math.min(100, inflationScore));

  // Unemployment: 3% (Full Emp) is Hot (+80). 10% is Cold (-100). 
  // Lower unemployment = Higher Heat
  let unemploymentScore = ((6 - unemployment) / 4) * 100;
  unemploymentScore = Math.max(-100, Math.min(100, unemploymentScore));

  // Weighted Average
  const totalScore = (gdpScore * 0.4) + (inflationScore * 0.3) + (unemploymentScore * 0.3);

  let phase = EconomicCyclePhase.RECOVERY;
  if (totalScore < -25) phase = EconomicCyclePhase.RECESSION;
  else if (totalScore < 25) phase = EconomicCyclePhase.RECOVERY;
  else if (totalScore < 75) phase = EconomicCyclePhase.EXPANSION;
  else phase = EconomicCyclePhase.OVERHEATING;

  let summary = "";
  if (phase === EconomicCyclePhase.OVERHEATING) summary = "High inflation and tight labor market suggests rate hikes may continue.";
  if (phase === EconomicCyclePhase.EXPANSION) summary = "Healthy growth with moderate inflation.";
  if (phase === EconomicCyclePhase.RECOVERY) summary = "Stabilizing metrics, potential for future growth.";
  if (phase === EconomicCyclePhase.RECESSION) summary = "Contraction in GDP and rising unemployment detected.";

  return {
    score: Math.round(totalScore),
    phase,
    summary
  };
};