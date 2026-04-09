import React, { useState } from 'react';
import { WpisKartyPracy, Ustawienia, NowyWpisKartyPracy } from '../types';
import { DwdMiesiac } from '../types/dwd';
import { Absencje } from './Absencje';
import { DwdTab } from './DwdTab';
import { Grafik } from './Grafik';

type PracownikTab = 'absencje' | 'dwd' | 'grafik';

interface PracownikProps {
  wpisy: WpisKartyPracy[];
  dwdMiesiace: DwdMiesiac[];
  ustawienia: Ustawienia | null;
  onUpdateDwd: (id: number, value: string) => void;
  onAdd: (wpis: NowyWpisKartyPracy) => void;
}

export const Pracownik: React.FC<PracownikProps> = ({ wpisy, dwdMiesiace, ustawienia, onUpdateDwd, onAdd }) => {
  const [activeTab, setActiveTab] = useState<PracownikTab>('absencje');

  const tabs: { id: PracownikTab; label: string; icon: string }[] = [
    { id: 'absencje', label: 'Absencje', icon: '🗓️' },
    { id: 'dwd',     label: 'DWD',      icon: '📅' },
    { id: 'grafik',  label: 'Grafik',   icon: '🔄' },
  ];

  return (
    <div className="space-y-4">
      {/* Pod-menu zakładki */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden shadow-xl">
        <div className="flex border-b border-slate-700">
          {/* Ikona nagłówka */}
          <div className="flex items-center gap-2 px-5 py-3 border-r border-slate-700">
            <div className="w-7 h-7 bg-indigo-500/20 rounded-lg flex items-center justify-center">
              <svg className="w-4 h-4 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
            <span className="text-white font-bold text-sm whitespace-nowrap">Pracownik</span>
          </div>

          {/* Zakładki */}
          <div className="flex flex-1">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-indigo-500 text-indigo-400 bg-indigo-500/5'
                    : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-700/30'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Zawartość pod-zakładki */}
      <div>
        {activeTab === 'absencje' && (
          <Absencje
            wpisy={wpisy}
            ustawienia={ustawienia}
            onAdd={onAdd}
          />
        )}
        {activeTab === 'dwd' && (
          <DwdTab
            dwdMiesiace={dwdMiesiace}
            onUpdateDwd={onUpdateDwd}
          />
        )}
        {activeTab === 'grafik' && (
          <Grafik />
        )}
      </div>
    </div>
  );
};
