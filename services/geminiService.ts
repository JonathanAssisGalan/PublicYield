import { GoogleGenAI } from "@google/genai";
import { Bond, Country } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const getLanguageName = (langCode: string) => {
  switch(langCode) {
    case 'pt': return 'Portuguese';
    case 'jp': return 'Japanese';
    case 'cn': return 'Chinese (Simplified)';
    case 'ar': return 'Arabic';
    default: return 'English';
  }
};

export const getBondAnalysis = async (bond: Bond, country: Country, langCode: string): Promise<string> => {
  const targetLanguage = getLanguageName(langCode);
  
  try {
    const prompt = `
      Act as a senior financial analyst.
      
      Task:
      1. Search for the **CURRENT REAL-TIME YIELD/RATE** for the following government bond: "${bond.name}" (${country.name}).
      2. Compare the real found rate with the platform's static rate of ${bond.rate}%.
      3. Provide a concise, educational analysis (max 150 words).

      CRITICAL: The response MUST be in ${targetLanguage}.
      
      Bond Info:
      - Name: ${bond.name}
      - Type: ${bond.type}
      - Platform Rate: ${bond.rate}% (This might be outdated, please verify)

      Output Structure (HTML):
      - <p><strong>Real-Time Rate Check:</strong> [Insert the rate you just found on Google] vs [${bond.rate}% Platform Rate]</p>
      - <p>[Analysis of what this bond represents and current market sentiment]</p>
      - <p><strong>Ideal Investor:</strong> [Profile]</p>
      - <p><strong>Primary Risk:</strong> [Risk]</p>
      
      Use only <p>, <strong>, <ul>, <li> tags.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }], // ENABLE REAL-TIME SEARCH
      },
    });

    return response.text || "<p>Analysis currently unavailable.</p>";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "<p>Could not retrieve AI analysis at this time.</p>";
  }
};

export const getMarketContext = async (country: Country, langCode: string): Promise<string> => {
  const targetLanguage = getLanguageName(langCode);

  try {
    const prompt = `
      Briefly explain the current economic outlook for sovereign debt in ${country.name} (Max 80 words). 
      Mention interest rate trends and inflation context.
      CRITICAL: The response MUST be in ${targetLanguage}.
    `;
     // Added search here too to ensure the context is current
     const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });
    return response.text || "Market context unavailable.";
  } catch (error) {
    return "Market context unavailable.";
  }
}

export const getMacroAnalysis = async (countryCode: string, indicator: string, langCode: string): Promise<string> => {
  const targetLanguage = getLanguageName(langCode);

  try {
    const prompt = `
      Analyze the ${indicator} situation in ${countryCode} based on general knowledge up to 2024. 
      Explain how this specific macroeconomic indicator impacts sovereign bond yields.
      Keep it educational, concise (max 100 words), and use HTML <b> for key terms.
      CRITICAL: The response MUST be in ${targetLanguage}.
    `;
    const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt
    });
    return response.text || "AI Analysis unavailable.";
  } catch (error) {
    return "AI Analysis unavailable.";
  }
}

export interface NewsItem {
  id: string;
  title: string;
  summary: string;
  source: string;
  url: string;
  timeAgo: string;
}

export const getFinancialNews = async (langCode: string, page: number = 1): Promise<NewsItem[]> => {
  const targetLanguage = getLanguageName(langCode);
  
  // Calculate a slight shift in focus or time to simulate pagination/variety if needed
  // Since search is real-time, we mostly rely on asking for "more" or "different" stories
  const paginationContext = page > 1 
    ? `This is page ${page}. Find 20 DIFFERENT and ADDITIONAL news stories that were not in the top headlines if possible.` 
    : "Find the top 20 most important financial news stories.";

  try {
    const prompt = `
      You are a professional financial news aggregator for "PublicYield".
      ${paginationContext}
      Focus on the last 48 hours.
      Topics: Global Sovereign Bonds, Inflation, Central Bank Interest Rates (Fed, ECB, BCB, BOJ).
      Regions: US, EU, Brazil, Japan.

      CRITICAL: You must output a list of exactly 20 items.
      CRITICAL: For each item, you MUST include the direct URL to the full article found via Google Search.
      CRITICAL: The content MUST be in ${targetLanguage}.

      Output Format:
      Use exactly this format for each item (do not use JSON, use this text block format):

      ---ITEM---
      Title: [Headline]
      Source: [Source Name]
      Link: [Direct URL]
      Summary: [Concise summary, max 2 sentences]
      Time: [e.g., 2 hours ago, Yesterday]
      ---END---

      Ensure the "Link" field contains a valid http/https URL. If no direct link is found, provide a Google Search link for the title.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });

    const text = response.text || "";
    const items: NewsItem[] = [];
    
    // Robust parsing of the custom text format
    const rawItems = text.split('---ITEM---');
    
    rawItems.forEach((raw, index) => {
      if (!raw.includes('---END---')) return;
      
      const getField = (keyword: string) => {
        const match = raw.match(new RegExp(`${keyword}: (.*)`));
        return match ? match[1].trim() : '';
      };

      const title = getField('Title');
      const source = getField('Source');
      const url = getField('Link');
      const summary = getField('Summary');
      const timeAgo = getField('Time');

      if (title && summary) {
        items.push({
          id: `news-${page}-${index}-${Date.now()}`,
          title,
          source: source || 'PublicYield News',
          url: url && url.startsWith('http') ? url : `https://www.google.com/search?q=${encodeURIComponent(title)}`,
          summary,
          timeAgo: timeAgo || 'Today'
        });
      }
    });

    return items;

  } catch (error) {
    console.error("News Fetch Error:", error);
    return [];
  }
};