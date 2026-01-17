import { SimulationResult, Country } from '../types';

export const exportToCSV = (result: SimulationResult, country: Country, bondName: string) => {
  // Define Headers
  const headers = [
    'Month', 
    'Year', 
    'Monthly Contribution', 
    'Total Invested', 
    'Gross Value', 
    'Net Value (Est.)',
    'Real Value (Purchasing Power)',
    'Real Gain (Above Inflation)'
  ];
  
  // Map Data
  const rows = result.dataPoints.map(point => {
    const year = Math.floor(point.month / 12);
    // Keeping data as numbers (strings in JS) with dot decimals ensures
    // global compatibility. The 'sep=,' header below forces Excel to
    // split columns by comma, avoiding the common "all in one column" issue.
    return [
      point.month,
      year,
      point.monthlyInput.toFixed(2),
      point.investedAmount.toFixed(2),
      point.grossAmount.toFixed(2),
      point.netAmount.toFixed(2),
      point.realValue.toFixed(2),
      point.realGain.toFixed(2)
    ];
  });

  // Construct CSV Content
  // 1. 'sep=,' tells Excel explicitly to use comma as separator (overrides regional settings like ';')
  // 2. We join rows with newlines
  const csvContent = [
    'sep=,', 
    headers.join(','),
    ...rows.map(row => row.join(','))
  ].join('\n');

  // Create Blob
  // \uFEFF is the BOM (Byte Order Mark). It tells Excel the file is UTF-8 encoded.
  // This ensures special characters (like currency symbols or accents) render correctly.
  const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
  
  // Create Link and Trigger Download
  const link = document.createElement('a');
  if (link.download !== undefined) { 
    const url = URL.createObjectURL(blob);
    const safeName = bondName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    link.setAttribute('href', url);
    link.setAttribute('download', `publicyield_${safeName}_simulation.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
};