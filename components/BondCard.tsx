import React from 'react';
import { Bond, Country, BondType } from '../types';
import { TrendingUp, ShieldAlert, Calendar, Radio, Clock, AlertCircle } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface BondCardProps {
  bond: Bond;
  country: Country;
  onSelect: (bond: Bond) => void;
  isSelected: boolean;
  isEditMode: boolean;
  onUpdateRate?: (id: string, newRate: number) => void;
}

const BondCard: React.FC<BondCardProps> = ({ bond, country, onSelect, isSelected, isEditMode, onUpdateRate }) => {
  const { t, language } = useLanguage();

  const getBadgeColor = (type: BondType) => {
    switch (type) {
      case BondType.FIXED: return 'bg-blue-900 text-blue-200 border-blue-700';
      case BondType.INFLATION: return 'bg-purple-900 text-purple-200 border-purple-700';
      case BondType.FLOATING: return 'bg-emerald-900 text-emerald-200 border-emerald-700';
      default: return 'bg-slate-700 text-slate-200';
    }
  };

  // Translate Country Name safely
  const countryNameKey = `country_${country.code}` as any;
  const translatedCountryName = t(countryNameKey) || country.name;

  return (
    <div 
      onClick={() => onSelect(bond)}
      className={`
        relative p-5 rounded-xl border transition-all cursor-pointer hover:shadow-lg group
        ${isSelected 
          ? 'bg-slate-800 border-indigo-500 shadow-indigo-900/20 shadow-md ring-1 ring-indigo-500' 
          : 'bg-slate-800/50 border-slate-700 hover:border-slate-600'}
      `}
    >
      {/* Live Data / Custom Indicator */}
      <div className="absolute top-2 right-2 flex flex-col items-end gap-1">
        {bond.isLive && (
          <div className="flex items-center gap-1">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span className="text-[9px] font-bold text-emerald-400 tracking-wider">LIVE</span>
          </div>
        )}
        {bond.isCustom && (
           <span className="text-[9px] font-bold text-indigo-400 border border-indigo-500/30 bg-indigo-500/10 px-1 rounded tracking-wider">CUSTOM</span>
        )}
      </div>

      <div className="flex justify-between items-start mb-3">
        <div className="flex items-center gap-2">
          <span className="text-2xl" role="img" aria-label={translatedCountryName}>{country.flag}</span>
          <div>
            <h3 className="font-semibold text-slate-100 text-lg leading-tight">{bond.name}</h3>
            <span className="text-xs text-slate-400 font-mono">{country.currency} • {translatedCountryName}</span>
          </div>
        </div>
        <div className={`px-2 py-1 rounded text-xs font-medium border ${getBadgeColor(bond.type)} mt-4 md:mt-0`}>
          {bond.type}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 mt-4">
        <div className="flex flex-col">
          <span className="text-xs text-slate-400 flex items-center gap-1">
            <TrendingUp size={12} className={language === 'ar' ? 'ml-1' : 'mr-1'} /> {t('bond_yield')}
          </span>
          
          {isEditMode ? (
             <div className="flex items-center gap-1 mt-1" onClick={(e) => e.stopPropagation()}>
               <input 
                 type="number"
                 step="0.01"
                 className="w-20 bg-slate-900 border border-indigo-500 rounded px-2 py-1 text-sm text-white font-bold outline-none focus:ring-1 focus:ring-indigo-500"
                 value={bond.rate}
                 onChange={(e) => onUpdateRate && onUpdateRate(bond.id, parseFloat(e.target.value))}
               />
               <span className="text-sm">%</span>
             </div>
          ) : (
            <span className={`text-xl font-bold ${bond.rate === 0 ? 'text-slate-500' : (bond.isLive ? 'text-emerald-300' : 'text-slate-200')}`}>
              {bond.type === BondType.INFLATION ? 'IPCA + ' : ''}
              {bond.rate === 0 ? '---' : bond.rate + '%'}
            </span>
          )}
        </div>
        <div className="flex flex-col items-end">
          <span className="text-xs text-slate-400 flex items-center gap-1">
            <ShieldAlert size={12} className={language === 'ar' ? 'ml-1' : 'mr-1'} /> {t('bond_rating')}
          </span>
          <span className={`text-sm font-bold ${bond.riskRating.startsWith('A') ? 'text-blue-400' : 'text-yellow-400'}`}>
            {bond.riskRating}
          </span>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-700/50 flex justify-between items-center text-sm">
        <span className="text-slate-400 flex items-center gap-1">
          <Calendar size={14} className={language === 'ar' ? 'ml-1' : 'mr-1'} /> 
          <span className="hidden sm:inline">{t('bond_maturity')}:</span> 
          <span className="text-slate-200">{bond.maturityDate}</span>
        </span>
        
        {bond.lastUpdated ? (
           <span className="text-[10px] text-slate-500 flex items-center gap-1" title={`Source: ${bond.sourceUrl}`}>
             <Clock size={10} /> {new Date(bond.lastUpdated).toLocaleTimeString()}
           </span>
        ) : bond.rate === 0 && !isEditMode ? (
           <span className="text-[10px] text-amber-500 flex items-center gap-1">
             <AlertCircle size={10} /> Pending Sync
           </span>
        ) : (
           <span className="text-slate-500 text-xs">{t('bond_min')}: {country.currency} {bond.minInvestment}</span>
        )}
      </div>
    </div>
  );
};

export default BondCard;