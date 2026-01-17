import React, { useState } from 'react';
import { Bond, BondType, Country } from '../types';
import { X, Save, Globe, Plus } from 'lucide-react';

interface AddBondModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (bond: Bond) => void;
  existingCountries: Record<string, Country>;
}

const AddBondModal: React.FC<AddBondModalProps> = ({ isOpen, onClose, onSave, existingCountries }) => {
  if (!isOpen) return null;

  const [isNewCountry, setIsNewCountry] = useState(false);

  // Bond Data State
  const [formData, setFormData] = useState({
    name: '',
    countryCode: 'US',
    type: BondType.FIXED,
    rate: 5.0,
    maturityDate: '2030-01-01',
    riskRating: 'BBB',
    minInvestment: 100
  });

  // New Country Data State
  const [newCountry, setNewCountry] = useState<Country>({
    code: '',
    name: '',
    currency: 'USD',
    flag: '🏳️',
    baseInflation: 3.0,
    taxRate: 15
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    let finalCountryCode = formData.countryCode;
    let customCountryData: Country | undefined = undefined;

    if (isNewCountry) {
       // Basic validation for new country
       if (!newCountry.code || !newCountry.name) {
          alert("Please fill in Country Code and Name");
          return;
       }
       finalCountryCode = newCountry.code.toUpperCase();
       customCountryData = { ...newCountry, code: finalCountryCode };
    }

    const newBond: Bond = {
      id: `custom-${Date.now()}`,
      countryCode: finalCountryCode,
      name: formData.name,
      type: formData.type,
      rate: Number(formData.rate),
      maturityDate: formData.maturityDate,
      riskRating: formData.riskRating,
      minInvestment: Number(formData.minInvestment),
      isCustom: true,
      customCountry: customCountryData
    };

    onSave(newBond);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-xl w-full max-w-lg shadow-2xl animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center p-4 border-b border-slate-800 sticky top-0 bg-slate-900 z-10">
          <h3 className="text-lg font-bold text-white">Add Custom Bond</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          
          {/* Country Selection Section */}
          <div className="space-y-3">
             <div className="flex justify-between items-center">
                <label className="block text-xs font-bold text-slate-400 uppercase">Country</label>
                <button 
                  type="button"
                  onClick={() => setIsNewCountry(!isNewCountry)}
                  className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
                >
                  {isNewCountry ? 'Select Existing' : '+ Add New Country'}
                </button>
             </div>

             {!isNewCountry ? (
                <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin">
                  {Object.values(existingCountries).map((c: Country) => (
                    <button
                      type="button"
                      key={c.code}
                      onClick={() => setFormData({...formData, countryCode: c.code})}
                      className={`px-3 py-1.5 rounded-full text-xs flex items-center gap-1 transition-colors border shrink-0 ${
                        formData.countryCode === c.code 
                          ? 'bg-indigo-600 border-indigo-500 text-white' 
                          : 'bg-slate-800 border-slate-700 text-slate-400'
                      }`}
                    >
                      {c.flag} {c.code}
                    </button>
                  ))}
                </div>
             ) : (
                <div className="bg-slate-800/50 p-4 rounded-lg border border-slate-700 space-y-3 animate-in fade-in">
                   <h4 className="text-xs font-bold text-white flex items-center gap-2"><Globe size={12}/> New Country Details</h4>
                   <div className="grid grid-cols-2 gap-3">
                      <div>
                         <label className="text-[10px] text-slate-500 uppercase">Code (2 chars)</label>
                         <input 
                           maxLength={2}
                           placeholder="LV"
                           className="w-full bg-slate-950 border border-slate-600 rounded px-2 py-1.5 text-white text-sm uppercase"
                           value={newCountry.code}
                           onChange={e => setNewCountry({...newCountry, code: e.target.value})}
                         />
                      </div>
                      <div>
                         <label className="text-[10px] text-slate-500 uppercase">Name</label>
                         <input 
                           placeholder="Latvia"
                           className="w-full bg-slate-950 border border-slate-600 rounded px-2 py-1.5 text-white text-sm"
                           value={newCountry.name}
                           onChange={e => setNewCountry({...newCountry, name: e.target.value})}
                         />
                      </div>
                      <div>
                         <label className="text-[10px] text-slate-500 uppercase">Currency</label>
                         <input 
                           placeholder="EUR"
                           className="w-full bg-slate-950 border border-slate-600 rounded px-2 py-1.5 text-white text-sm uppercase"
                           value={newCountry.currency}
                           onChange={e => setNewCountry({...newCountry, currency: e.target.value})}
                         />
                      </div>
                      <div>
                         <label className="text-[10px] text-slate-500 uppercase">Flag (Emoji)</label>
                         <input 
                           placeholder="🇱🇻"
                           className="w-full bg-slate-950 border border-slate-600 rounded px-2 py-1.5 text-white text-sm"
                           value={newCountry.flag}
                           onChange={e => setNewCountry({...newCountry, flag: e.target.value})}
                         />
                      </div>
                      <div>
                         <label className="text-[10px] text-slate-500 uppercase">Base Tax (%)</label>
                         <input 
                           type="number"
                           placeholder="15"
                           className="w-full bg-slate-950 border border-slate-600 rounded px-2 py-1.5 text-white text-sm"
                           value={newCountry.taxRate}
                           onChange={e => setNewCountry({...newCountry, taxRate: Number(e.target.value)})}
                         />
                      </div>
                   </div>
                </div>
             )}
          </div>

          <div className="space-y-4 pt-2 border-t border-slate-800">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Bond Name</label>
              <input 
                required
                className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-white focus:border-indigo-500 outline-none"
                placeholder="e.g. 10Y Government Bond"
                value={formData.name}
                onChange={e => setFormData({...formData, name: e.target.value})}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Type</label>
                <select 
                  className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-white focus:border-indigo-500 outline-none"
                  value={formData.type}
                  onChange={e => setFormData({...formData, type: e.target.value as BondType})}
                >
                  {Object.values(BondType).map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div>
                 <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Annual Yield (%)</label>
                 <input 
                   type="number"
                   step="0.01"
                   required
                   className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-white focus:border-indigo-500 outline-none"
                   value={formData.rate}
                   onChange={e => setFormData({...formData, rate: e.target.value})}
                 />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
               <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Maturity</label>
                  <input 
                    type="date"
                    required
                    className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-white focus:border-indigo-500 outline-none"
                    value={formData.maturityDate}
                    onChange={e => setFormData({...formData, maturityDate: e.target.value})}
                  />
               </div>
               <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Min Investment</label>
                  <input 
                    type="number"
                    className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-white focus:border-indigo-500 outline-none"
                    value={formData.minInvestment}
                    onChange={e => setFormData({...formData, minInvestment: Number(e.target.value)})}
                  />
               </div>
            </div>
          </div>

          <button 
            type="submit" 
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg flex items-center justify-center gap-2 mt-4"
          >
            <Save size={18} /> {isNewCountry ? 'Save Country & Bond' : 'Save Custom Bond'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AddBondModal;