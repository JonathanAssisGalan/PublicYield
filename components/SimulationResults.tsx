import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { SimulationResult, Country } from '../types';
import { Lock, Coins, TrendingUp, Download, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface SimulationResultsProps {
  result: SimulationResult;
  currency: string;
  onExport: () => void;
}

const SimulationResults: React.FC<SimulationResultsProps> = ({ result, currency, onExport }) => {
  const { t, language } = useLanguage();
  const finalRealGain = result.dataPoints[result.dataPoints.length - 1].realGain;

  // Map simplified language code to full locale for formatting
  const getLocale = (l: string) => {
     if (l === 'pt') return 'pt-BR';
     if (l === 'jp') return 'ja-JP';
     if (l === 'cn') return 'zh-CN';
     if (l === 'ar') return 'ar-SA';
     return 'en-US';
  };
  const locale = getLocale(language);

  const formatCurrency = (val: number, currency: string) => {
    return new Intl.NumberFormat(locale, { style: 'currency', currency: currency, maximumFractionDigits: 0 }).format(val);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      
      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-700">
          <div className="flex items-center gap-2 text-slate-400 text-xs md:text-sm mb-1">
            <Lock size={14} /> {t('kpi_invested')}
          </div>
          <div className="text-xl md:text-2xl font-bold text-slate-200">
            {formatCurrency(result.totalInvested, currency)}
          </div>
        </div>

        <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-700">
          <div className="flex items-center gap-2 text-slate-400 text-xs md:text-sm mb-1">
            <Coins size={14} /> {t('kpi_profit')}
          </div>
          <div className="text-xl md:text-2xl font-bold text-emerald-400">
            +{formatCurrency(result.netTotal - result.totalInvested, currency)}
          </div>
        </div>

        <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-700">
          <div className="flex items-center gap-2 text-slate-400 text-xs md:text-sm mb-1">
            <TrendingUp size={14} /> {t('kpi_net')}
          </div>
          <div className="text-xl md:text-2xl font-bold text-indigo-400">
            {formatCurrency(result.netTotal, currency)}
          </div>
        </div>

        <div className="bg-indigo-950/30 p-4 rounded-lg border border-indigo-500/30">
          <div className="flex items-center gap-2 text-indigo-300 text-xs md:text-sm mb-1">
            <ShieldCheck size={14} /> {t('kpi_real')}
          </div>
          <div className={`text-xl md:text-2xl font-bold ${finalRealGain > 0 ? 'text-indigo-400' : 'text-red-400'}`}>
            {finalRealGain > 0 ? '+' : ''}{formatCurrency(finalRealGain, currency)}
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 h-[350px] relative">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-sm font-semibold text-slate-300">{t('chart_title')}</h3>
          <button 
            onClick={onExport}
            className="flex items-center gap-2 px-3 py-1.5 bg-emerald-700/20 hover:bg-emerald-700/40 text-emerald-400 border border-emerald-700/50 rounded-lg text-xs font-medium transition-colors"
          >
            <Download size={14} /> {t('chart_export')}
          </button>
        </div>

        <ResponsiveContainer width="100%" height="85%">
          <AreaChart data={result.dataPoints} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="colorNet" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.8}/>
                <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
              </linearGradient>
              <linearGradient id="colorInvested" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#94a3b8" stopOpacity={0.8}/>
                <stop offset="95%" stopColor="#94a3b8" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <XAxis 
              dataKey="month" 
              tickFormatter={(val) => {
                 const year = Math.floor(val/12);
                 return language === 'jp' || language === 'cn' ? `${year}${t('years')}` : `Y${year}`;
              }} 
              stroke="#64748b"
              fontSize={12}
              interval={11}
              reversed={language === 'ar'}
            />
            <YAxis 
              tickFormatter={(val) => `${(val/1000).toFixed(0)}k`} 
              stroke="#64748b"
              fontSize={12}
              orientation={language === 'ar' ? 'right' : 'left'}
            />
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
            <Tooltip 
              contentStyle={{ backgroundColor: '#1e293b', borderColor: '#475569', color: '#f1f5f9', textAlign: language === 'ar' ? 'right' : 'left' }}
              itemStyle={{ color: '#f1f5f9' }}
              formatter={(value: number, name: string) => [
                formatCurrency(value, currency), 
                name === 'netAmount' ? t('kpi_net') : 
                name === 'investedAmount' ? t('kpi_invested') : 
                name === 'realValue' ? t('kpi_real') : name
              ]}
              labelFormatter={(label) => `${t('years')} ${Math.floor(label/12)}`}
            />
            <Legend wrapperStyle={{ paddingTop: '10px' }}/>
            <Area 
              type="monotone" 
              dataKey="netAmount" 
              name={t('kpi_net')}
              stroke="#818cf8" 
              fillOpacity={1} 
              fill="url(#colorNet)" 
            />
            <Area 
              type="monotone" 
              dataKey="investedAmount" 
              name={t('kpi_invested')}
              stroke="#94a3b8" 
              fillOpacity={1} 
              fill="url(#colorInvested)" 
            />
            <Area 
              type="monotone" 
              dataKey="realValue" 
              name={t('kpi_real')}
              stroke="#f59e0b" 
              strokeDasharray="5 5"
              fill="none" 
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <p className="text-xs text-slate-500 text-center">
        {t('disclaimer')}
      </p>
    </div>
  );
};

export default SimulationResults;