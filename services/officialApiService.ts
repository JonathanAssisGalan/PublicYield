import { Bond } from '../types';
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// ============================================================================
// OFFICIAL API SOURCES REGISTRY
// ============================================================================
const API_SOURCES = {
  US_TREASURY: 'https://api.fiscaldata.treasury.gov/services/api/fiscal_service/v2/accounting/od/daily_treasury_yield_curve',
  BCB_SELIC: 'https://api.bcb.gov.br/dados/serie/bcdata.sgs/11/dados?formato=json',
  BCB_IPCA: 'https://api.bcb.gov.br/dados/serie/bcdata.sgs/433/dados?formato=json',
  TESOURO_DIRETO: 'https://www.tesourotransparente.gov.br/json/info-investidores', // Generalized URL
  ECB: 'https://data.ecb.europa.eu/api',
  BOJ: 'https://www.boj.or.jp/en/statistics',
};

/**
 * Fetches the specific latest yield for US Treasury Bonds directly from the Fiscal Data API.
 * This API usually allows CORS.
 */
const fetchUSTreasuryYields = async (): Promise<Record<string, number> | null> => {
  try {
    // Fetch last 5 records to ensure we get the latest trading day
    const response = await fetch(`${API_SOURCES.US_TREASURY}?sort=-record_date&limit=1&format=json`);
    if (!response.ok) throw new Error('Network response was not ok');
    
    const data = await response.json();
    const latest = data.data[0];

    if (!latest) return null;

    return {
      '1Y': parseFloat(latest.BC_1YEAR),
      '10Y': parseFloat(latest.BC_10YEAR),
      '30Y': parseFloat(latest.BC_30YEAR)
    };
  } catch (error) {
    console.warn("Failed to fetch US Treasury direct API:", error);
    return null;
  }
};

/**
 * Uses Gemini AI with Google Search Grounding to "read" the data from official sources.
 * This is used when direct API calls fail due to CORS (Browser security) or complex auth.
 */
const fetchDataViaAIReader = async (bond: Bond): Promise<number | null> => {
  try {
    const prompt = `
      Task: Find the current annual yield/interest rate for this specific government bond:
      "${bond.name}" from ${bond.countryCode}.
      
      Sources to check:
      - Brazil: Banco Central do Brasil (SGS) or Tesouro Direto
      - US: U.S. Treasury or FRED
      - Germany: Bundesbank or ECB
      - Japan: Bank of Japan
      - Mexico: Banxico
      
      Return ONLY the numeric percentage value (e.g., 10.75). Do not include text.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });

    const text = response.text?.trim();
    // Extract first number found
    const match = text?.match(/(\d+[.,]?\d*)/);
    if (match) {
      // Handle comma vs dot decimal
      return parseFloat(match[0].replace(',', '.'));
    }
    return null;
  } catch (error) {
    console.error(`AI Fetch failed for ${bond.name}:`, error);
    return null;
  }
};

/**
 * Orchestrator: Updates a list of bonds with real data.
 */
export const syncGlobalBondData = async (currentBonds: Bond[]): Promise<Bond[]> => {
  const updatedBonds = [...currentBonds];
  
  // 1. Try Batch Fetch for US Treasury (Efficiency)
  const usYields = await fetchUSTreasuryYields();

  // 2. Iterate and update
  const promises = updatedBonds.map(async (bond) => {
    let newRate = null;
    let source = '';

    // Strategy A: Direct Match for US Bonds if API succeeded
    if (bond.countryCode === 'US' && usYields) {
      if (bond.name.includes('1Y') && usYields['1Y']) newRate = usYields['1Y'];
      if (bond.name.includes('10Y') && usYields['10Y']) newRate = usYields['10Y'];
      if (newRate) source = API_SOURCES.US_TREASURY;
    }

    // Strategy B: If direct match failed, use AI Reader to hit official sites
    if (newRate === null) {
      newRate = await fetchDataViaAIReader(bond);
      source = 'Official Central Bank Data (via Live Search)';
    }

    if (newRate !== null && !isNaN(newRate)) {
      return {
        ...bond,
        rate: newRate,
        isLive: true,
        lastUpdated: new Date().toISOString(),
        sourceUrl: source
      };
    }
    
    return bond; // Return original if update failed
  });

  return Promise.all(promises);
};