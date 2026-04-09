import React, { useState } from 'react';
import { calculateDodatekNocny, getDwdForYear } from '../data/dwdData';

interface DwdTabProps {
  dwdMiesiace?: unknown[];
  onUpdateDwd?: (id: number, value: string) => void;
}

export const DwdTab: React.FC<DwdTabProps> = () => {
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState<number>(currentYear >= 2027 ? 2027 : 2026);

  const roczne = getDwdForYear(selectedYear);

  const totalHours = roczne ? roczne.miesiace.reduce((s, m) => s + m.godziny, 0) : 0;
  const totalDays  = roczne ? roczne.miesiace.reduce((s, m) => s + m.dni, 0) : 0;

  return (
    <div className="space-y-6">
      {/* Nagłówek + przełącznik roku */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">DWD – Dni Wolne do Odbioru</h2>
          <p className="text-slate-400 text-sm mt-1">
            Tabela DWD per brygada oraz dodatek nocny dla każdego miesiąca
          </p>
        </div>
        <div className="flex items-center gap-2 bg-slate-800 border border-slate-700 rounded-xl p-1">
          <button
            onClick={() => setSelectedYear(y => Math.max(2026, y - 1))}
            disabled={selectedYear <= 2026}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-300 hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            ‹
          </button>
          <span className="text-white font-bold text-lg min-w-[60px] text-center">{selectedYear}</span>
          <button
            onClick={() => setSelectedYear(y => Math.min(2027, y + 1))}
            disabled={selectedYear >= 2027}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-300 hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            ›
          </button>
        </div>
      </div>

      {/* Główna tabela DWD */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-orange-500/20 border-b border-orange-500/40">
                <th className="py-3 px-4 font-bold text-orange-300 text-center text-sm">{selectedYear}</th>
                <th className="py-3 px-4 font-bold text-orange-300 text-center text-sm">Godzin / dni</th>
                <th className="py-3 px-4 font-bold text-blue-300 text-center text-sm">S1</th>
                <th className="py-3 px-4 font-bold text-emerald-300 text-center text-sm">S2</th>
                <th className="py-3 px-4 font-bold text-orange-300 text-center text-sm">S3</th>
                <th className="py-3 px-4 font-bold text-purple-300 text-center text-sm">S4</th>
                <th className="py-3 px-4 font-bold text-slate-300 text-center text-sm">Dod. nocny (zł/h)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/50">
              {roczne ? roczne.miesiace.map((m) => {
                const dodatek = calculateDodatekNocny(m.godziny);
                const isCurrentMonth = new Date().getMonth() + 1 === m.id && new Date().getFullYear() === selectedYear;
                return (
                  <tr
                    key={m.id}
                    className={`transition-colors ${
                      isCurrentMonth
                        ? 'bg-blue-500/10 border-l-4 border-l-blue-500'
                        : 'hover:bg-slate-700/20'
                    }`}
                  >
                    <td className="py-3 px-4">
                      <span className={`font-semibold ${isCurrentMonth ? 'text-blue-300' : 'text-white'}`}>
                        {m.nazwa}
                        {isCurrentMonth && (
                          <span className="ml-2 text-xs bg-blue-500 text-white px-1.5 py-0.5 rounded-full">teraz</span>
                        )}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="text-slate-300 font-medium">{m.godziny}</span>
                      <span className="text-slate-500 text-sm"> / {m.dni}</span>
                    </td>
                    {/* DWD dla poszczególnych brygad - duże liczby jak w screenie */}
                    {[m.s1, m.s2, m.s3, m.s4].map((val, idx) => {
                      const colors = ['text-blue-300', 'text-emerald-300', 'text-orange-300', 'text-purple-300'];
                      return (
                        <td key={idx} className="py-3 px-4 text-center">
                          <span className={`text-xl font-bold ${val === 0 ? 'text-slate-500 italic' : colors[idx]}`}>
                            {val}
                          </span>
                        </td>
                      );
                    })}
                    <td className="py-3 px-4 text-center">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-500/10 text-purple-300 font-medium text-sm">
                        🌙 {dodatek.toFixed(2)} zł
                      </span>
                    </td>
                  </tr>
                );
              }) : (
                <tr>
                  <td colSpan={7} className="text-center text-slate-400 py-8">
                    Brak danych dla roku {selectedYear}
                  </td>
                </tr>
              )}
            </tbody>
            {roczne && (
              <tfoot>
                <tr className="bg-orange-500/10 border-t-2 border-orange-500/40">
                  <td className="py-3 px-4 font-bold text-orange-300">Suma</td>
                  <td className="py-3 px-4 text-center font-bold text-orange-200">
                    {totalHours} / {totalDays}
                  </td>
                  <td className="py-3 px-4 text-center font-bold text-blue-300">
                    {roczne.miesiace.reduce((s, m) => s + m.s1, 0)}
                  </td>
                  <td className="py-3 px-4 text-center font-bold text-emerald-300">
                    {roczne.miesiace.reduce((s, m) => s + m.s2, 0)}
                  </td>
                  <td className="py-3 px-4 text-center font-bold text-orange-300">
                    {roczne.miesiace.reduce((s, m) => s + m.s3, 0)}
                  </td>
                  <td className="py-3 px-4 text-center font-bold text-purple-300">
                    {roczne.miesiace.reduce((s, m) => s + m.s4, 0)}
                  </td>
                  <td className="py-3 px-4"></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

    </div>
  );
};
