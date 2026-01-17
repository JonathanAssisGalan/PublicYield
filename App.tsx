import React, { useState, useEffect, useMemo } from 'react';
import { COUNTRIES, DEFAULT_BOND_DEFINITIONS } from './constants';
import { Bond, BondType, SimulationParams, SimulationResult, Country } from './types';
import BondCard from './components/BondCard';
import AddBondModal from './components/AddBondModal';
import AuthModal from './components/AuthModal'; 
import SimulationResults from './components/SimulationResults';
import MacroDashboard from './components/MacroDashboard';
import NewsPage from './components/NewsPage';
import { calculateSimulation } from './services/mathService';
import { exportToCSV } from './services/exportService';
import { getBondAnalysis, getMarketContext } from './services/geminiService';
import { syncGlobalBondData } from './services/officialApiService';
import { saveUserBond, getUserBonds } from './services/userDataService'; // Import new service
import { useLanguage } from './contexts/LanguageContext';
import { useAuth } from './contexts/AuthContext';
import { Language } from './translations';
import { 
  Globe, 
  Search, 
  Calculator, 
  BookOpen, 
  ChevronRight, 
  AlertTriangle,
  Sparkles,
  BarChart3,
  List,
  Edit3,
  TrendingUp,
  Clock,
  Newspaper,
  RefreshCw,
  Database,
  Plus,
  Settings,
  LogIn,
  LogOut,
  User
} from 'lucide-react';

type View = 'BONDS' | 'MACRO' | 'NEWS';

export default function App() {
  const { t, language, setLanguage, dir } = useLanguage();
  const { user, signOut } = useAuth();

  // Navigation State
  const [currentView, setCurrentView] = useState<View>('BONDS');

  // Dynamic Country State (Start with defaults, add user ones)
  const [dynamicCountries, setDynamicCountries] = useState<Record<string, Country>>({});
  
  // Merge default countries with any dynamically added ones
  const allCountries = useMemo(() => {
    return { ...COUNTRIES, ...dynamicCountries };
  }, [dynamicCountries]);

  // Bond State 
  const [bonds, setBonds] = useState<Bond[]>(DEFAULT_BOND_DEFINITIONS);
  const [selectedBondId, setSelectedBondId] = useState<string>(DEFAULT_BOND_DEFINITIONS[0].id);
  const [filterCountry, setFilterCountry] = useState<string>('ALL');

  // UI Control States
  const [showAddModal, setShowAddModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false); 
  const [isEditMode, setIsEditMode] = useState(false);
  
  // Async States
  const [aiAnalysis, setAiAnalysis] = useState<string>('');
  const [isAiLoading, setIsAiLoading] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [marketContext, setMarketContext] = useState<string>('');

  // Simulation State
  const [simParams, setSimParams] = useState<SimulationParams>({
    initialInvestment: 1000,
    monthlyContribution: 200,
    years: 5,
    reinvestCoupons: true,
    projectedInflation: 4.0,
    customYield: 0, 
    // Step-Up Defaults
    stepUpEnabled: false,
    stepUpValue: 10, // Default 10%
    stepUpType: 'PERCENTAGE',
    stepUpFrequency: 12 // Annual
  });

  // Derived
  const selectedBond = bonds.find(b => b.id === selectedBondId) || bonds[0];
  // Safe lookup for country, fall back to US if something goes wrong with custom data
  const selectedCountry = allCountries[selectedBond.countryCode] || COUNTRIES['US'];
  
  const filteredBonds = useMemo(() => {
    return bonds.filter(b => filterCountry === 'ALL' || b.countryCode === filterCountry);
  }, [filterCountry, bonds]);

  const simulationResult: SimulationResult = useMemo(() => {
    return calculateSimulation(selectedBond, selectedCountry, simParams);
  }, [selectedBond, selectedCountry, simParams]);

  // --- Effects ---

  // 1. Load User Bonds on Login
  useEffect(() => {
    if (user) {
      getUserBonds(user.id).then(userBonds => {
        if (userBonds && userBonds.length > 0) {
           // Extract any custom countries from these bonds
           const newCountries: Record<string, Country> = {};
           userBonds.forEach(b => {
             if (b.customCountry) {
               newCountries[b.customCountry.code] = b.customCountry;
             }
           });
           setDynamicCountries(prev => ({ ...prev, ...newCountries }));
           
           // Merge bonds (avoid duplicates if re-fetching)
           setBonds(prev => {
             const existingIds = new Set(prev.map(b => b.id));
             const uniqueUserBonds = userBonds.filter(b => !existingIds.has(b.id));
             return [...uniqueUserBonds, ...prev];
           });
        }
      });
    } else {
       // Reset if logged out (Optional, but cleaner)
       setDynamicCountries({});
       setBonds(DEFAULT_BOND_DEFINITIONS);
    }
  }, [user]);

  // 2. Adjust Sim Defaults when selection changes
  useEffect(() => {
    const isYen = selectedCountry.currency === 'JPY';
    const isLatam = selectedCountry.currency === 'BRL' || selectedCountry.currency === 'MXN';

    setSimParams(prev => ({
       ...prev, 
       initialInvestment: isYen ? 100000 : (isLatam ? 1000 : 1000),
       monthlyContribution: isYen ? 10000 : (isLatam ? 200 : 200),
       customYield: selectedBond.rate 
    }));
  }, [selectedBond.id, selectedBond.rate, selectedCountry.currency]);

  // --- Handlers ---

  const handleAskAI = async () => {
    setIsAiLoading(true);
    setAiAnalysis('');
    const [analysis, context] = await Promise.all([
      getBondAnalysis(selectedBond, selectedCountry, language),
      getMarketContext(selectedCountry, language)
    ]);
    setAiAnalysis(analysis);
    setMarketContext(context);
    setIsAiLoading(false);
  };

  const handleSyncData = async () => {
    setIsSyncing(true);
    try {
      const officialBonds = bonds.filter(b => !b.isCustom);
      const customBonds = bonds.filter(b => b.isCustom);
      
      const syncedOfficialBonds = await syncGlobalBondData(officialBonds);
      
      const newBondsList = [...syncedOfficialBonds, ...customBonds];
      setBonds(newBondsList);

      const updatedSelected = newBondsList.find(b => b.id === selectedBondId);
      if (updatedSelected) {
        setSimParams(prev => ({ ...prev, customYield: updatedSelected.rate }));
      }
    } catch (e) {
      console.error("Sync failed", e);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleAddBond = async (newBond: Bond) => {
    // 1. Update UI immediately
    setBonds(prev => [newBond, ...prev]);
    setSelectedBondId(newBond.id);
    
    // 2. Handle New Country if present
    if (newBond.customCountry) {
       setDynamicCountries(prev => ({ ...prev, [newBond.customCountry!.code]: newBond.customCountry! }));
       // Auto switch filter to new country to show the new bond
       setFilterCountry(newBond.countryCode);
    }

    // 3. Persist to Supabase if logged in
    if (user) {
      await saveUserBond(user.id, newBond);
    }
  };

  const handleManualRateUpdate = (id: string, newRate: number) => {
    setBonds(prev => prev.map(b => b.id === id ? { ...b, rate: newRate, isLive: false } : b));
    if (selectedBondId === id) {
       setSimParams(p => ({...p, customYield: newRate}));
    }
  };

  const handleBondLinkFromMacro = (countryCode: string) => {
    setFilterCountry(countryCode);
    setCurrentView('BONDS');
  };

  const handleExport = () => {
    exportToCSV(simulationResult, selectedCountry, selectedBond.name);
  };

  // Translate Country Name safely for labels
  const countryNameKey = `country_${selectedCountry.code}` as any;
  const translatedCountryName = t(countryNameKey) || selectedCountry.name;

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-200 selection:bg-indigo-500/30" dir={dir}>
      
      <AddBondModal 
        isOpen={showAddModal} 
        onClose={() => setShowAddModal(false)} 
        onSave={handleAddBond} 
        existingCountries={allCountries}
      />

      <AuthModal 
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
      />

      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-slate-800 bg-[#0f172a]/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setCurrentView('BONDS')}>
            <div className="bg-indigo-600 p-2 rounded-lg">
              <Globe size={20} className="text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight text-white hidden md:inline">{t('app_title')}</span>
          </div>
          
          <div className="flex items-center gap-4">
            <nav className="flex gap-2 text-sm font-medium">
              <button 
                onClick={() => setCurrentView('BONDS')}
                className={`px-3 py-1.5 rounded-md transition-colors flex items-center gap-2 ${currentView === 'BONDS' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-indigo-400'}`}
              >
                <List size={16} /> <span className="hidden sm:inline">{t('nav_bonds')}</span>
              </button>
              <button 
                onClick={() => setCurrentView('MACRO')}
                className={`px-3 py-1.5 rounded-md transition-colors flex items-center gap-2 ${currentView === 'MACRO' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-indigo-400'}`}
              >
                <BarChart3 size={16} /> <span className="hidden sm:inline">{t('nav_macro')}</span>
              </button>
              <button 
                onClick={() => setCurrentView('NEWS')}
                className={`px-3 py-1.5 rounded-md transition-colors flex items-center gap-2 ${currentView === 'NEWS' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-indigo-400'}`}
              >
                <Newspaper size={16} /> <span className="hidden sm:inline">{t('nav_news')}</span>
              </button>
            </nav>

            <div className="h-6 w-px bg-slate-700 mx-1"></div>

            <select 
              value={language}
              onChange={(e) => setLanguage(e.target.value as Language)}
              className="bg-slate-900 border border-slate-700 text-slate-300 text-xs rounded px-2 py-1.5 focus:border-indigo-500 outline-none"
            >
              <option value="en">🇺🇸 EN</option>
              <option value="pt">🇧🇷 PT</option>
              <option value="jp">🇯🇵 JP</option>
              <option value="cn">🇨🇳 CN</option>
              <option value="ar">🇸🇦 AR</option>
            </select>

            <div className="h-6 w-px bg-slate-700 mx-1"></div>
            
            {/* User Auth Section */}
            {user ? (
               <div className="flex items-center gap-3">
                  <div className="hidden lg:flex flex-col items-end">
                     <span className="text-xs text-slate-400 font-mono">Logged in as</span>
                     <span className="text-xs font-bold text-white">{user.email?.split('@')[0]}</span>
                  </div>
                  <button 
                    onClick={signOut}
                    className="p-2 bg-slate-800 hover:bg-red-900/30 hover:text-red-400 text-slate-400 rounded-lg transition-colors border border-slate-700"
                    title="Sign Out"
                  >
                     <LogOut size={16} />
                  </button>
               </div>
            ) : (
              <button 
                onClick={() => setShowAuthModal(true)}
                className="flex items-center gap-2 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-md text-sm font-medium transition-all shadow-lg shadow-indigo-900/20"
              >
                 <LogIn size={16} /> <span className="hidden sm:inline">Login</span>
              </button>
            )}

          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        
        {currentView === 'MACRO' ? (
          <MacroDashboard onBondLink={handleBondLinkFromMacro} />
        ) : currentView === 'NEWS' ? (
          <NewsPage />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-in fade-in">
             {/* LEFT COLUMN: Filters & List */}
            <section className="lg:col-span-4 space-y-6">
              <div className="bg-slate-900 rounded-xl border border-slate-800 p-4 sticky top-24">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2 text-slate-100 font-semibold">
                      <Search size={18} /> {t('search_title')}
                    </div>
                    
                    <div className="flex items-center gap-2">
                        {/* Edit Mode Toggle (Dev/Admin) */}
                        <button 
                            onClick={() => setIsEditMode(!isEditMode)}
                            className={`p-1.5 rounded transition-colors ${isEditMode ? 'bg-amber-900/30 text-amber-500' : 'text-slate-600 hover:text-slate-400'}`}
                            title="Toggle Manual Edit Mode"
                        >
                            <Settings size={14} />
                        </button>
                        
                        {/* DATA SYNC BUTTON */}
                        <button 
                        onClick={handleSyncData}
                        disabled={isSyncing}
                        className="text-[10px] bg-slate-800 hover:bg-emerald-900/30 text-emerald-400 border border-emerald-500/30 px-2 py-1 rounded flex items-center gap-1 transition-all disabled:opacity-50"
                        title="Fetch live rates from US Treasury & BCB via AI Reader"
                        >
                        {isSyncing ? <RefreshCw size={12} className="animate-spin"/> : <Database size={12}/>}
                        {isSyncing ? 'Syncing...' : 'Sync Live'}
                        </button>
                    </div>
                </div>
                
                <div className="space-y-4">
                  {/* Country Filter */}
                  <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin">
                    <button 
                      onClick={() => setFilterCountry('ALL')}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${filterCountry === 'ALL' ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}
                    >
                      {t('filter_global')}
                    </button>
                    {Object.values(allCountries).map((c: Country) => (
                      <button 
                        key={c.code}
                        onClick={() => setFilterCountry(c.code)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${filterCountry === c.code ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}
                      >
                        {c.flag} {c.code}
                      </button>
                    ))}
                  </div>

                  {/* Add Bond Button */}
                  <button 
                    onClick={() => {
                       if(user) {
                          setShowAddModal(true);
                       } else {
                          setShowAuthModal(true);
                       }
                    }}
                    className="w-full py-2 border border-dashed border-slate-700 hover:border-indigo-500 hover:bg-slate-800/50 rounded-lg text-slate-400 hover:text-indigo-400 text-xs font-medium transition-all flex items-center justify-center gap-2"
                  >
                    <Plus size={14} /> {user ? 'Add Custom Bond' : 'Login to Add Custom Bond'}
                  </button>

                  {/* List */}
                  <div className="space-y-3 max-h-[70vh] overflow-y-auto pr-1">
                    {filteredBonds.map(bond => (
                      <BondCard 
                        key={bond.id} 
                        bond={bond} 
                        country={allCountries[bond.countryCode] || COUNTRIES['US']} 
                        isSelected={selectedBondId === bond.id}
                        onSelect={(b) => setSelectedBondId(b.id)}
                        isEditMode={isEditMode}
                        onUpdateRate={handleManualRateUpdate}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* RIGHT COLUMN: Simulator & Details */}
            <section className="lg:col-span-8 space-y-6">
              
              {/* Main Controls Card */}
              <div className="bg-slate-900 rounded-xl border border-slate-800 p-6">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
                  <div>
                    <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                      <Calculator className="text-indigo-400" /> 
                      {t('sim_title')}
                    </h2>
                    <p className="text-slate-400 text-sm mt-1">
                      {t('sim_subtitle')} <span className="text-indigo-300 font-semibold">{selectedBond.name}</span> ({translatedCountryName})
                    </p>
                  </div>
                  <button 
                    onClick={handleAskAI}
                    className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-all shadow-lg shadow-indigo-900/20"
                  >
                    <Sparkles size={16} /> 
                    {isAiLoading ? t('ai_analyzing') : t('ai_button')}
                  </button>
                </div>

                {/* Base Parameters */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-slate-400 uppercase">{t('input_initial')} ({selectedCountry.currency})</label>
                    <input 
                      type="number" 
                      value={simParams.initialInvestment}
                      onChange={(e) => setSimParams({...simParams, initialInvestment: Number(e.target.value)})}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-slate-400 uppercase">{t('input_monthly')}</label>
                    <input 
                      type="number" 
                      value={simParams.monthlyContribution}
                      onChange={(e) => setSimParams({...simParams, monthlyContribution: Number(e.target.value)})}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                        <label className="text-xs font-medium text-slate-400 uppercase flex items-center gap-2">
                           {t('input_yield')} <Edit3 size={12} className="text-indigo-400"/>
                        </label>
                        {simParams.customYield !== selectedBond.rate && (
                            <button 
                                onClick={() => setSimParams({...simParams, customYield: selectedBond.rate})}
                                className="text-[10px] text-slate-500 hover:text-indigo-400 flex items-center gap-1 transition-colors"
                                title="Reset to Bond Rate"
                            >
                                <RefreshCw size={10} /> Reset
                            </button>
                        )}
                    </div>
                    <input 
                      type="number" 
                      step="0.01"
                      value={simParams.customYield}
                      onChange={(e) => setSimParams({...simParams, customYield: Number(e.target.value)})}
                      className={`w-full bg-indigo-950/30 border rounded-lg px-3 py-2 text-emerald-400 font-bold focus:ring-2 focus:ring-emerald-500 outline-none ${simParams.customYield !== selectedBond.rate ? 'border-indigo-500 ring-1 ring-indigo-500/30' : 'border-indigo-500/30'}`}
                    />
                    {selectedBond.isLive ? (
                        <p className="text-[9px] text-emerald-500 flex items-center gap-1">
                           <Database size={8} /> LIVE data from API
                        </p>
                    ) : selectedBond.rate === 0 ? (
                        <p className="text-[9px] text-amber-500 flex items-center gap-1">
                           <AlertTriangle size={8} /> Data not synced
                        </p>
                    ) : null}
                  </div>
                </div>

                {/* Dynamic Contribution Controls (Step-Up) */}
                <div className="mb-6 bg-slate-800/50 rounded-lg border border-slate-700/50 p-4">
                  <div className="flex items-center justify-between mb-3">
                     <h4 className="text-sm font-semibold text-indigo-300 flex items-center gap-2">
                       <TrendingUp size={16}/> {t('stepup_title')}
                     </h4>
                     <label className="relative inline-flex items-center cursor-pointer">
                        <input 
                          type="checkbox" 
                          className="sr-only peer" 
                          checked={simParams.stepUpEnabled} 
                          onChange={(e) => setSimParams({...simParams, stepUpEnabled: e.target.checked})}
                        />
                        <div className={`w-9 h-5 bg-slate-700 peer-focus:outline-none rounded-full peer after:content-[''] after:absolute after:top-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600 ${language === 'ar' ? 'peer-checked:after:-translate-x-full after:right-[2px]' : 'peer-checked:after:translate-x-full after:left-[2px]'}`}></div>
                     </label>
                  </div>
                  
                  {simParams.stepUpEnabled && (
                    <div className="grid grid-cols-3 gap-4 animate-in fade-in slide-in-from-top-1">
                      <div className="space-y-1">
                         <label className="text-[10px] text-slate-500 uppercase font-bold">{t('stepup_increase')}</label>
                         <input 
                            type="number" 
                            className="w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm focus:border-indigo-500 outline-none"
                            value={simParams.stepUpValue}
                            onChange={(e) => setSimParams({...simParams, stepUpValue: Number(e.target.value)})}
                         />
                      </div>
                      <div className="space-y-1">
                         <label className="text-[10px] text-slate-500 uppercase font-bold">{t('stepup_type')}</label>
                         <select 
                           className="w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm focus:border-indigo-500 outline-none text-slate-300"
                           value={simParams.stepUpType}
                           onChange={(e) => setSimParams({...simParams, stepUpType: e.target.value as any})}
                         >
                           <option value="PERCENTAGE">%</option>
                           <option value="AMOUNT">{selectedCountry.currency}</option>
                         </select>
                      </div>
                      <div className="space-y-1">
                         <label className="text-[10px] text-slate-500 uppercase font-bold">{t('stepup_freq')}</label>
                         <div className="flex items-center gap-2">
                            <Clock size={14} className="text-slate-500"/>
                            <select 
                              className="w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm focus:border-indigo-500 outline-none text-slate-300"
                              value={simParams.stepUpFrequency}
                              onChange={(e) => setSimParams({...simParams, stepUpFrequency: Number(e.target.value)})}
                            >
                              <option value={1}>{t('stepup_freq_1')}</option>
                              <option value={6}>{t('stepup_freq_6')}</option>
                              <option value={12}>{t('stepup_freq_12')}</option>
                              <option value={24}>{t('stepup_freq_24')}</option>
                            </select>
                         </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="mb-6 space-y-4">
                    <div className="space-y-2">
                      <label className="text-xs font-medium text-slate-400 uppercase">{t('time_horizon')}: <span className="text-indigo-400 font-bold">{simParams.years} {t('years')}</span></label>
                      <input 
                        type="range" 
                        min="1" max="30" step="1"
                        value={simParams.years}
                        onChange={(e) => setSimParams({...simParams, years: Number(e.target.value)})}
                        className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                      />
                    </div>

                    {/* Info Bar */}
                    <div className="p-4 bg-slate-950/50 rounded-lg border border-slate-800/50">
                      <div className="flex flex-wrap gap-4 text-sm items-center">
                        <div className="flex items-center gap-2">
                          <span className="text-slate-400">{t('info_type')}:</span> 
                          <span className="text-slate-200 font-mono">{selectedBond.type}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-slate-400">{t('info_tax')}:</span> 
                          <span className="text-red-400 font-mono">{selectedCountry.taxRate}%</span>
                        </div>
                        <div className={`flex items-center gap-2 ${language === 'ar' ? 'mr-auto' : 'ml-auto'}`}>
                          <label className="text-slate-400">{t('info_inflation')}:</label>
                          <input 
                            type="number" 
                            className="w-16 bg-transparent border-b border-slate-700 text-center text-slate-200 focus:border-indigo-500 outline-none"
                            value={simParams.projectedInflation}
                            onChange={(e) => setSimParams({...simParams, projectedInflation: Number(e.target.value)})}
                          />
                          <span className="text-slate-500">%</span>
                        </div>
                      </div>
                    </div>
                </div>

                <SimulationResults 
                  result={simulationResult} 
                  currency={selectedCountry.currency} 
                  onExport={handleExport}
                />

              </div>

              {/* Educational / AI Panel */}
              {(aiAnalysis || isAiLoading) && (
                <div className="bg-gradient-to-br from-slate-900 to-indigo-950/30 rounded-xl border border-indigo-500/30 p-6 animate-in slide-in-from-bottom-4">
                  <h3 className="text-lg font-bold text-indigo-300 flex items-center gap-2 mb-4">
                    <BookOpen size={20} /> {t('ai_insights')}
                  </h3>
                  
                  {isAiLoading ? (
                    <div className="space-y-3 animate-pulse">
                      <div className="h-4 bg-slate-700/50 rounded w-3/4"></div>
                      <div className="h-4 bg-slate-700/50 rounded w-full"></div>
                      <div className="h-4 bg-slate-700/50 rounded w-5/6"></div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="prose prose-invert prose-sm max-w-none text-slate-300">
                        <div dangerouslySetInnerHTML={{ __html: aiAnalysis }} />
                      </div>
                      
                      {marketContext && (
                        <div className="mt-4 pt-4 border-t border-indigo-500/20">
                            <h4 className="text-xs font-bold text-indigo-400 uppercase mb-2">{t('macro_context')}: {translatedCountryName}</h4>
                            <p className="text-sm text-slate-400 italic">{marketContext}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Educational Fallback (Static) if AI not used yet */}
              {!aiAnalysis && !isAiLoading && (
                <div className="bg-slate-900 rounded-xl border border-slate-800 p-6 flex items-start gap-4">
                  <div className="bg-yellow-900/20 p-3 rounded-lg text-yellow-500">
                    <AlertTriangle size={24} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-200">{t('risk_title')}</h3>
                    <p className="text-sm text-slate-400 mt-1">
                      {t('risk_intro')}
                    </p>
                    <ul className="text-sm text-slate-400 mt-2 space-y-1 list-disc list-inside">
                      <li><strong className="text-slate-300">{t('risk_rate')}:</strong> {t('risk_rate_desc')}</li>
                      <li><strong className="text-slate-300">{t('risk_inf')}:</strong> {t('risk_inf_desc')}</li>
                      <li><strong className="text-slate-300">{t('risk_fx')}:</strong> {t('risk_fx_desc')}</li>
                    </ul>
                    <button 
                      onClick={handleAskAI}
                      className="mt-4 text-sm text-indigo-400 hover:text-indigo-300 font-medium flex items-center gap-1"
                    >
                      {t('risk_ask')} {selectedBond.id} <ChevronRight size={14} className={language === 'ar' ? 'rotate-180' : ''}/>
                    </button>
                  </div>
                </div>
              )}

            </section>
          </div>
        )}
      </main>
    </div>
  );
}