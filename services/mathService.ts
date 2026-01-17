import { Bond, BondType, Country, SimulationParams, SimulationResult, SimulationPoint } from '../types';

export const calculateSimulation = (
  bond: Bond,
  country: Country,
  params: SimulationParams
): SimulationResult => {
  const { 
    initialInvestment, 
    monthlyContribution, 
    years, 
    projectedInflation, 
    customYield,
    stepUpEnabled,
    stepUpValue,
    stepUpType,
    stepUpFrequency 
  } = params;
  
  // Use customYield if provided (user manual override), otherwise use bond.rate
  // We check for undefined/null explicitly to allow 0 as a valid rate
  const baseRate = (customYield !== undefined && customYield !== null) ? customYield : bond.rate;

  // Nominal Annual Rate Calculation
  let nominalRate = baseRate;

  // If inflation-linked (e.g., Tesouro IPCA+), the baseRate is the REAL rate.
  // We must add projected inflation to get the nominal rate for projection.
  if (bond.type === BondType.INFLATION) {
    nominalRate = baseRate + projectedInflation;
  }

  // Monthly Interest Rate
  const monthlyRate = Math.pow(1 + nominalRate / 100, 1 / 12) - 1;
  
  // Monthly Inflation Rate (for Real Value calculation)
  const monthlyInflationRate = Math.pow(1 + projectedInflation / 100, 1 / 12) - 1;

  const totalMonths = years * 12;
  let currentBalance = initialInvestment;
  let investedTotal = initialInvestment;
  let currentMonthlyContribution = monthlyContribution;
  
  const dataPoints: SimulationPoint[] = [];

  // Initial point
  dataPoints.push({
    month: 0,
    grossAmount: currentBalance,
    netAmount: currentBalance, 
    investedAmount: investedTotal,
    monthlyInput: 0,
    realValue: currentBalance,
    realGain: 0
  });

  for (let i = 1; i <= totalMonths; i++) {
    // Add monthly contribution at beginning of period
    currentBalance += currentMonthlyContribution;
    investedTotal += currentMonthlyContribution;

    // Apply interest
    currentBalance = currentBalance * (1 + monthlyRate);

    // Calculate approximate net (simplified tax at end logic applied progressively for chart)
    const profit = currentBalance - investedTotal;
    const tax = Math.max(0, profit * (country.taxRate / 100));
    const netBalance = currentBalance - tax;

    // Calculate Real Value (Purchasing Power)
    // We discount the Gross Amount by the cumulative inflation
    const cumulativeInflationFactor = Math.pow(1 + monthlyInflationRate, i);
    const realValue = currentBalance / cumulativeInflationFactor;
    
    // Real Gain = The purchasing power gained above what was invested
    // Note: We compare Real Value against Invested Total (assuming invested cashflow was already "at value" when invested)
    // This is a simplified approximation. A perfect calculation would discount each cashflow.
    const realGain = realValue - investedTotal;

    dataPoints.push({
      month: i,
      grossAmount: Number(currentBalance.toFixed(2)),
      netAmount: Number(netBalance.toFixed(2)),
      investedAmount: Number(investedTotal.toFixed(2)),
      monthlyInput: Number(currentMonthlyContribution.toFixed(2)),
      realValue: Number(realValue.toFixed(2)),
      realGain: Number(realGain.toFixed(2))
    });

    // Check for Step-Up (Contribution Increase)
    if (stepUpEnabled && stepUpFrequency > 0 && i % stepUpFrequency === 0) {
      if (stepUpType === 'PERCENTAGE') {
        currentMonthlyContribution = currentMonthlyContribution * (1 + stepUpValue / 100);
      } else {
        currentMonthlyContribution = currentMonthlyContribution + stepUpValue;
      }
    }
  }

  const finalGross = dataPoints[totalMonths].grossAmount;
  const finalNet = dataPoints[totalMonths].netAmount;
  const totalInterest = finalGross - investedTotal;
  const finalRealGain = dataPoints[totalMonths].realGain;

  // Real Return Rate
  const realReturnRate = (finalRealGain / investedTotal) * 100;

  return {
    totalInvested: Number(investedTotal.toFixed(2)),
    grossTotal: finalGross,
    netTotal: finalNet,
    totalInterest: Number(totalInterest.toFixed(2)),
    realReturnRate: Number(realReturnRate.toFixed(2)),
    dataPoints,
  };
};