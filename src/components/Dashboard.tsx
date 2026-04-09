import React from 'react';
import { WpisKartyPracy, Norma, Ustawienia } from '../types';
import { DwdMiesiac } from '../types/dwd';
import { calculateUnusedDwdPayout } from '../utils/calculations';

interface DashboardProps {
  wpisy: WpisKartyPracy[];
  normy: Norma[];
  dwdMiesiace: DwdMiesiac[];
  ustawienia?: Ustawienia;
}

export const Dashboard: React.FC<DashboardProps> = ({ wpisy, normy, dwdMiesiace, ustawienia }) => {
  // Obliczenia statystyk
  const dzisiaj = new Date().toISOString().split('T')[0];
  const wpisyDzisiaj = wpisy.filter(w => w.data === dzisiaj);
  const sumaDzisiaj = wpisyDzisiaj.reduce((acc, w) => acc + w.sumaPLN, 0);
  const iloscDzisiaj = wpisyDzisiaj.reduce((acc, w) => acc + (w.typWpisu === 'Praca' ? w.iloscWykonana : 0), 0);

  // Tydzień
  const tydzienTemu = new Date();
  tydzienTemu.setDate(tydzienTemu.getDate() - 7);
  const wpisyTydzien = wpisy.filter(w => new Date(w.data) >= tydzienTemu);
  const sumaTydzien = wpisyTydzien.reduce((acc, w) => acc + w.sumaPLN, 0);
  const iloscTydzien = wpisyTydzien.reduce((acc, w) => acc + (w.typWpisu === 'Praca' ? w.iloscWykonana : 0), 0);

  // Miesiąc
  const miesiacTemu = new Date();
  miesiacTemu.setMonth(miesiacTemu.getMonth() - 1);
  const wpisyMiesiac = wpisy.filter(w => new Date(w.data) >= miesiacTemu);
  const sumaMiesiac = wpisyMiesiac.reduce((acc, w) => acc + w.sumaPLN, 0);
  const iloscMiesiac = wpisyMiesiac.reduce((acc, w) => acc + (w.typWpisu === 'Praca' ? w.iloscWykonana : 0), 0);

  // Suma całkowita
  const unusedDwd = calculateUnusedDwdPayout(wpisy, dwdMiesiace, ustawienia);
  const sumaCalkowita = wpisy.reduce((acc, w) => acc + w.sumaPLN, 0) + unusedDwd;
  const iloscCalkowita = wpisy.reduce((acc, w) => acc + (w.typWpisu === 'Praca' ? w.iloscWykonana : 0), 0);

  // Ostatnie wpisy
  const ostatnieWpisy = [...wpisy].sort((a, b) => 
    new Date(b.data).getTime() - new Date(a.data).getTime()
  ).slice(0, 5);

  // Statystyki butelek
  const statystykiButelek = wpisy.filter(w => w.typWpisu === 'Praca').reduce((acc, w) => {
    if (w.typWpisu !== 'Praca') return acc;
    if (!acc[w.nazwaButelki]) {
      acc[w.nazwaButelki] = { ilosc: 0, suma: 0 };
    }
    acc[w.nazwaButelki].ilosc += w.iloscWykonana;
    acc[w.nazwaButelki].suma += w.sumaPLN;
    return acc;
  }, {} as Record<string, { ilosc: number; suma: number }>);

  const topButelki = Object.entries(statystykiButelek)
    .sort((a, b) => b[1].suma - a[1].suma)
    .slice(0, 5);

  // Wykres - ostatnie 7 dni
  const ostatnie7Dni = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - i));
    return date.toISOString().split('T')[0];
  });

  const daneWykresu = ostatnie7Dni.map(data => {
    const wpisyDnia = wpisy.filter(w => w.data === data);
    return {
      data,
      suma: wpisyDnia.reduce((acc, w) => acc + w.sumaPLN, 0),
      ilosc: wpisyDnia.reduce((acc, w) => acc + (w.typWpisu === 'Praca' ? w.iloscWykonana : 0), 0),
    };
  });

  const maxSuma = Math.max(...daneWykresu.map(d => d.suma), 1);

  return (
    <div className="space-y-6">
      {/* Nagłówek */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Dashboard</h2>
          <p className="text-slate-400">Przegląd Twojej pracy</p>
        </div>
        <div className="text-right">
          <p className="text-sm text-slate-400">Dzisiaj</p>
          <p className="text-lg font-semibold text-white">
            {new Date().toLocaleDateString('pl-PL', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
      </div>

      {/* Karty statystyk */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl p-5 shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-200 text-sm font-medium">Dzisiaj</p>
              <p className="text-2xl font-bold text-white mt-1">{sumaDzisiaj.toFixed(2)} PLN</p>
              <p className="text-blue-200 text-sm mt-1">{iloscDzisiaj} sztuk</p>
            </div>
            <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-emerald-600 to-emerald-700 rounded-xl p-5 shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-emerald-200 text-sm font-medium">Ten tydzień</p>
              <p className="text-2xl font-bold text-white mt-1">{sumaTydzien.toFixed(2)} PLN</p>
              <p className="text-emerald-200 text-sm mt-1">{iloscTydzien} sztuk</p>
            </div>
            <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-600 to-purple-700 rounded-xl p-5 shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-200 text-sm font-medium">Ten miesiąc</p>
              <p className="text-2xl font-bold text-white mt-1">{sumaMiesiac.toFixed(2)} PLN</p>
              <p className="text-purple-200 text-sm mt-1">{iloscMiesiac} sztuk</p>
            </div>
            <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-amber-600 to-amber-700 rounded-xl p-5 shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-amber-200 text-sm font-medium">Całkowicie</p>
              <p className="text-2xl font-bold text-white mt-1">{sumaCalkowita.toFixed(2)} PLN</p>
              <p className="text-amber-200 text-sm mt-1">{iloscCalkowita} sztuk</p>
            </div>
            <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Wykres i ostatnie wpisy */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Wykres */}
        <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
          <h3 className="text-lg font-semibold text-white mb-4">Zarobki - ostatnie 7 dni</h3>
          <div className="h-48 flex items-end justify-between gap-2">
            {daneWykresu.map((d, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-2">
                <div className="w-full flex flex-col items-center">
                  <span className="text-xs text-slate-400 mb-1">{d.suma.toFixed(0)}</span>
                  <div 
                    className="w-full bg-gradient-to-t from-blue-600 to-blue-400 rounded-t-md transition-all hover:from-blue-500 hover:to-blue-300"
                    style={{ height: `${(d.suma / maxSuma) * 140}px`, minHeight: d.suma > 0 ? '8px' : '2px' }}
                  />
                </div>
                <span className="text-xs text-slate-500">
                  {new Date(d.data).toLocaleDateString('pl-PL', { weekday: 'short' })}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Ostatnie wpisy */}
        <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
          <h3 className="text-lg font-semibold text-white mb-4">Ostatnie wpisy</h3>
          {ostatnieWpisy.length > 0 ? (
            <div className="space-y-3">
              {ostatnieWpisy.map((wpis) => (
                <div key={wpis.id} className="flex items-center justify-between p-3 bg-slate-700/50 rounded-lg">
                  <div className="flex items-center gap-3">
                    {wpis.typWpisu === 'Praca' ? (
                      <div className={`w-2 h-2 rounded-full ${
                        wpis.zmiana === 'I' ? 'bg-emerald-400' : 
                        wpis.zmiana === 'II' ? 'bg-blue-400' : 'bg-purple-400'
                      }`} />
                    ) : (
                      <div className="w-2 h-2 rounded-full bg-orange-400" />
                    )}
                    <div>
                      <p className="text-white font-medium text-sm">
                        {wpis.typWpisu === 'Praca' ? wpis.nazwaButelki : wpis.typAbsencji}
                      </p>
                      <p className="text-slate-400 text-xs">
                        {new Date(wpis.data).toLocaleDateString('pl-PL')} 
                        {wpis.typWpisu === 'Praca' ? ` • Zmiana ${wpis.zmiana}` : ` • ${wpis.liczbaGodzin}h`}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-white font-semibold">{wpis.sumaPLN.toFixed(2)} PLN</p>
                    {wpis.typWpisu === 'Praca' && (
                      <p className="text-slate-400 text-xs">{wpis.iloscWykonana} szt.</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-400 text-center py-8">Brak wpisów</p>
          )}
        </div>
      </div>

      {/* Top butelki i normy */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top butelki */}
        <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
          <h3 className="text-lg font-semibold text-white mb-4">Top butelki wg zarobków</h3>
          {topButelki.length > 0 ? (
            <div className="space-y-3">
              {topButelki.map(([nazwa, dane], i) => (
                <div key={nazwa} className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-white ${
                    i === 0 ? 'bg-amber-500' : 
                    i === 1 ? 'bg-slate-400' : 
                    i === 2 ? 'bg-amber-700' : 'bg-slate-600'
                  }`}>
                    {i + 1}
                  </div>
                  <div className="flex-1">
                    <p className="text-white font-medium text-sm">{nazwa}</p>
                    <div className="w-full bg-slate-700 rounded-full h-2 mt-1">
                      <div 
                        className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full"
                        style={{ width: `${(dane.suma / topButelki[0][1].suma) * 100}%` }}
                      />
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-white font-semibold">{dane.suma.toFixed(2)} PLN</p>
                    <p className="text-slate-400 text-xs">{dane.ilosc} szt.</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-400 text-center py-8">Brak danych</p>
          )}
        </div>

        {/* Podsumowanie norm */}
        <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
          <h3 className="text-lg font-semibold text-white mb-4">Normy produkcyjne</h3>
          {normy.length > 0 ? (
            <div className="space-y-3">
              {normy.slice(0, 5).map((norma) => (
                <div key={norma.id} className="flex items-center justify-between p-3 bg-slate-700/50 rounded-lg">
                  <div>
                    <p className="text-white font-medium text-sm">{norma.nazwaButelki}</p>
                    <p className="text-slate-400 text-xs">
                      Norma: {norma.norma} szt. • {norma.iloscOsob} os.
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-emerald-400 font-semibold">{norma.stawka.toFixed(2)} PLN/szt.</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-400 text-center py-8">Brak norm</p>
          )}
        </div>
      </div>
    </div>
  );
};