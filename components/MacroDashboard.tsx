import React, { useState, useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { MACRO_DATA, COUNTRIES } from '../constants';
import { calculateEconomicCycle } from '../services/macroService';
import { getMacroAnalysis } from '../services/geminiService';
import { Activity, TrendingUp, Users, Gauge, Info, ChevronRight } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface MacroDashboardProps {
  onBondLink: (countryCode: string) => void;
}

const MacroDashboard: React.FC<MacroDashboardProps> = ({ onBondLink }) => {
  const { t, language } = useLanguage();
  const [selectedCountry, setSelectedCountry] = useState<string>('US');
  const [activeTab, setActiveTab] = useState<'INTEREST' | 'INFLATION' | 'EMPLOYMENT' | 'CYCLE'>('INTEREST');
  const [aiInsight, setAiInsight] = useState<string>('');
  const [loadingAi, setLoadingAi] = useState(false);

  const countryData = MACRO_DATA[selectedCountry];
  const countryInfo = COUNTRIES[selectedCountry];
  const cycle = useMemo(() => calculateEconomicCycle(countryData), [countryData]);

  const handleAiAnalysis = async () => {
    setLoadingAi(true);
    const insight = await getMacroAnalysis(countryInfo.name, activeTab, language);
    setAiInsight(insight);
    setLoadingAi(false);
  };

  // Helper to render chart based on active tab
  const renderChart = () => {
    if (!countryData) return <div className="p-10 text-center text-slate-500">Data unavailable for this region.</div>;

    let data = [];
    let dataKey = "value";
    let color = "#6366f1";
    let title = "";

    switch (activeTab) {
      case 'INTEREST':
        data = countryData.interestRateHistory;
        color = "#8b5cf6"; // Violet
        title = t('tab_interest') + " (%)";
        break;
      case 'INFLATION':
        data = countryData.inflationHistory;
        color = "#ef4444"; // Red
        title = t('tab_inflation') + " (%)";
        break;
      case 'EMPLOYMENT':
        data = countryData.unemploymentHistory;
        color = "#10b981"; // Emerald
        title = t('tab_employment') + " (%)";
        break;
      case 'CYCLE':
        data = countryData.gdpGrowthHistory;
        color = "#f59e0b"; // Amber
        title = t('tab_cycle') + " (YoY %)";
        break;
    }

    return (
      <div className="h-[300px] w-full">
        <h4 className="text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">{title}</h4>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
            <XAxis dataKey="date" stroke="#64748b" fontSize={12} tickFormatter={(val) => val.split('-').slice(1).join('')} reversed={language === 'ar'} />
            <YAxis stroke="#64748b" fontSize={12} domain={['auto', 'auto']} orientation={language === 'ar' ? 'right' : 'left'} />
            <Tooltip 
              contentStyle={{ backgroundColor: '#1e293b', borderColor: '#475569', color: '#f1f5f9', textAlign: language === 'ar' ? 'right' : 'left' }}
              itemStyle={{ color: color }}
            />
            <Line type="monotone" dataKey={dataKey} stroke={color} strokeWidth={3} dot={{r: 4, fill: '#1e293b', strokeWidth: 2}} activeDot={{r: 6}} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  };

  const getCycleColor = (score: number) => {
    if (score > 75) return 'text-red-500';
    if (score > 25) return 'text-emerald-400';
    if (score > -25) return 'text-blue-400';
    return 'text-indigo-400';
  };

  // Translate cycle summary dynamically or static mapping
  const getTranslatedPhase = (phase: string) => {
     switch(phase) {
        case 'Recession': return t('macro_recession');
        case 'Recovery': return t('macro_recovery');
        case 'Expansion': return t('macro_recovery'); // Simplify mapping or add key
        case 'Overheating': return t('macro_overheating');
        default: return phase;
     }
  };

  // Translate Country Name safely
  const countryNameKey = `country_${selectedCountry}` as any;
  const translatedCountryName = t(countryNameKey) || countryInfo.name;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* Top Bar: Country Selector & Cycle Score */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Selector */}
        <div className="md:col-span-1 bg-slate-900 border border-slate-800 rounded-xl p-6">
          <label className="text-xs font-bold text-slate-500 uppercase block mb-3">{t('macro_select')}</label>
          <div className="flex flex-wrap gap-2">
            {Object.keys(MACRO_DATA).map((code) => (
              <button
                key={code}
                onClick={() => { setSelectedCountry(code); setAiInsight(''); }}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2
                  ${selectedCountry === code ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}
                `}
              >
                <span>{COUNTRIES[code].flag}</span>
                {code}
              </button>
            ))}
          </div>
          
          <div className="mt-6 pt-6 border-t border-slate-800">
             <button 
                onClick={() => onBondLink(selectedCountry)}
                className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-indigo-400 text-sm font-medium rounded-lg flex items-center justify-center gap-2 transition-colors"
             >
               {t('macro_view_bonds')} ({translatedCountryName}) <ChevronRight size={14} className={language === 'ar' ? 'rotate-180' : ''}/>
             </button>
          </div>
        </div>

        {/* Economic Heat Gauge */}
        <div className="md:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-6 relative overflow-hidden">
          <div className="flex justify-between items-start">
             <div>
               <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                 <Activity className="text-indigo-400" /> {t('macro_heat')}
               </h3>
               <p className="text-slate-400 text-sm">{t('macro_heat_desc')}</p>
             </div>
             <div className={`text-4xl font-bold ${getCycleColor(cycle.score)}`}>
               {cycle.score > 0 ? '+' : ''}{cycle.score}
             </div>
          </div>

          <div className="mt-6 relative h-4 bg-slate-800 rounded-full overflow-hidden">
            <div className="absolute top-0 left-0 h-full w-full bg-gradient-to-r from-blue-900 via-emerald-900 to-red-900 opacity-30"></div>
            <div 
              className="absolute top-0 h-full w-2 bg-white shadow-[0_0_10px_rgba(255,255,255,0.8)] transition-all duration-1000 ease-out"
              style={{ left: language === 'ar' ? `${100 - (cycle.score + 100) / 2}%` : `${(cycle.score + 100) / 2}%` }}
            ></div>
          </div>
          <div className="flex justify-between text-[10px] text-slate-500 mt-2 font-mono uppercase">
            <span>{t('macro_recession')} (-100)</span>
            <span>{t('macro_recovery')}</span>
            <span>{t('macro_overheating')} (+100)</span>
          </div>

          <div className="mt-4 bg-slate-950/50 p-3 rounded border border-slate-800/50 flex items-start gap-3">
            <Info size={16} className="text-slate-400 mt-0.5 shrink-0" />
            <div>
              <span className={`text-xs font-bold uppercase ${getCycleColor(cycle.score)}`}>{getTranslatedPhase(cycle.phase)}</span>
              {/* Note: Translating the dynamic summary from macroService is complex without backend logic, keeping English fallback for dynamic text or relying on AI Insight */}
            </div>
          </div>
        </div>
      </div>

      {/* Main Data Section */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        {/* Tabs */}
        <div className="flex border-b border-slate-800 overflow-x-auto">
          <button 
            onClick={() => { setActiveTab('INTEREST'); setAiInsight(''); }}
            className={`flex-1 py-4 px-6 text-sm font-medium flex items-center justify-center gap-2 min-w-[140px] transition-colors
              ${activeTab === 'INTEREST' ? 'bg-slate-800 text-indigo-400 border-b-2 border-indigo-500' : 'text-slate-400 hover:text-slate-200'}
            `}
          >
            <TrendingUp size={16} /> {t('tab_interest')}
          </button>
          <button 
            onClick={() => { setActiveTab('INFLATION'); setAiInsight(''); }}
            className={`flex-1 py-4 px-6 text-sm font-medium flex items-center justify-center gap-2 min-w-[140px] transition-colors
              ${activeTab === 'INFLATION' ? 'bg-slate-800 text-red-400 border-b-2 border-red-500' : 'text-slate-400 hover:text-slate-200'}
            `}
          >
            <Gauge size={16} /> {t('tab_inflation')}
          </button>
          <button 
            onClick={() => { setActiveTab('EMPLOYMENT'); setAiInsight(''); }}
            className={`flex-1 py-4 px-6 text-sm font-medium flex items-center justify-center gap-2 min-w-[140px] transition-colors
              ${activeTab === 'EMPLOYMENT' ? 'bg-slate-800 text-emerald-400 border-b-2 border-emerald-500' : 'text-slate-400 hover:text-slate-200'}
            `}
          >
            <Users size={16} /> {t('tab_employment')}
          </button>
          <button 
            onClick={() => { setActiveTab('CYCLE'); setAiInsight(''); }}
            className={`flex-1 py-4 px-6 text-sm font-medium flex items-center justify-center gap-2 min-w-[140px] transition-colors
              ${activeTab === 'CYCLE' ? 'bg-slate-800 text-amber-400 border-b-2 border-amber-500' : 'text-slate-400 hover:text-slate-200'}
            `}
          >
            <Activity size={16} /> {t('tab_cycle')}
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Chart Area */}
          <div className="lg:col-span-2">
            {renderChart()}
            <div className="mt-4 flex justify-end">
               <span className="text-[10px] text-slate-600 bg-slate-950 px-2 py-1 rounded">Source: Central Bank / Statistical Institute (Mock)</span>
            </div>
          </div>

          {/* Analysis Area */}
          <div className={`lg:col-span-1 border-slate-800 pt-6 lg:pt-0 ${language === 'ar' ? 'lg:border-r lg:pr-8' : 'lg:border-l lg:pl-8'}`}>
            <h4 className="text-sm font-bold text-white mb-4">{t('ai_insights')}</h4>
            
            <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 mb-4">
              <p className="text-sm text-slate-400 mb-2">
                Understanding how {t((`tab_${activeTab.toLowerCase()}` as any))} impacts your fixed income portfolio is crucial.
              </p>
              {!aiInsight ? (
                <button 
                  onClick={handleAiAnalysis}
                  disabled={loadingAi}
                  className="w-full mt-2 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded text-xs font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loadingAi ? t('ai_gen_loading') : t('ai_gen_button')}
                </button>
              ) : (
                <div className="mt-3 animate-in fade-in">
                   <div className="prose prose-invert prose-sm text-slate-300 text-xs" dangerouslySetInnerHTML={{__html: aiInsight}} />
                   <button onClick={() => setAiInsight('')} className="text-[10px] text-indigo-400 mt-2 hover:underline">{t('ai_clear')}</button>
                </div>
              )}
            </div>

            {/* Static Educational Snippet - keeping simple or removing to rely on AI for translation accuracy in context */}
          </div>

        </div>
      </div>
    </div>
  );
};

export default MacroDashboard;