import React, { useState, useEffect } from 'react';
import { Ustawienia } from '../types';

interface UstawieniaProps {
  ustawienia: Ustawienia;
  onSave: (ustawienia: Ustawienia) => void;
}

export const UstawieniaComponent: React.FC<UstawieniaProps> = ({ ustawienia, onSave }) => {
  const [stanowisko] = useState<'Operator'>('Operator');
  const [kwotaNaGodzine, setKwotaNaGodzine] = useState(ustawienia?.kwotaNaGodzine?.toString() || '');
  const [liczbaDniUrlopu, setLiczbaDniUrlopu] = useState(ustawienia?.liczbaDniUrlopu?.toString() || '26');
  const [brygada, setBrygada] = useState<'S1' | 'S2' | 'S3' | 'S4'>(ustawienia?.brygada || 'S1');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (ustawienia) {
      setKwotaNaGodzine(ustawienia.kwotaNaGodzine?.toString() || '');
      setLiczbaDniUrlopu(ustawienia.liczbaDniUrlopu?.toString() || '26');
      setBrygada(ustawienia.brygada || 'S1');
    }
  }, [ustawienia]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      stanowisko,
      kwotaNaGodzine: parseFloat(kwotaNaGodzine) || 0,
      liczbaDniUrlopu: parseInt(liczbaDniUrlopu) || 0,
      brygada,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const brygadaColors: Record<string, string> = {
    S1: 'text-blue-400',
    S2: 'text-emerald-400',
    S3: 'text-orange-400',
    S4: 'text-purple-400',
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-white">Ustawienia</h2>
      </div>

      <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
        <form onSubmit={handleSubmit} className="space-y-6 max-w-md">

          {/* Stanowisko - tylko Operator */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Stanowisko</label>
            <div className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2.5 text-white flex items-center gap-2">
              <svg className="w-4 h-4 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <span className="text-blue-300 font-medium">Operator</span>
            </div>
          </div>

          {/* Twoja brygada */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Twoja brygada</label>
            <div className="grid grid-cols-4 gap-3">
              {(['S1', 'S2', 'S3', 'S4'] as const).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBrygada(b)}
                  className={`py-3 rounded-xl font-bold text-lg border-2 transition-all ${
                    brygada === b
                      ? `border-current ${brygadaColors[b]} bg-slate-700 scale-105 shadow-lg`
                      : 'border-slate-600 text-slate-400 bg-slate-900 hover:border-slate-500'
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>
            {brygada && (
              <p className={`mt-2 text-sm font-medium ${brygadaColors[brygada]}`}>
                Wybrana brygada: <strong>{brygada}</strong> — dni wolne i grafik będą wyświetlane dla tej brygady w Karcie Pracy.
              </p>
            )}
          </div>

          {/* Kwota na godzinę */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Kwota na godzinę (PLN)
            </label>
            <input
              type="number"
              value={kwotaNaGodzine}
              onChange={(e) => setKwotaNaGodzine(e.target.value)}
              step="0.01"
              min="0"
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="np. 30.00"
              required
            />
          </div>

          {/* Liczba dni urlopu */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Liczba dni urlopu (UW)
            </label>
            <input
              type="number"
              value={liczbaDniUrlopu}
              onChange={(e) => setLiczbaDniUrlopu(e.target.value)}
              min="0"
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="np. 26"
              required
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 px-4 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              Zapisz ustawienia
            </button>
          </div>

          {saved && (
            <div className="text-emerald-400 text-sm text-center font-medium animate-pulse">
              ✅ Ustawienia zostały pomyślnie zapisane!
            </div>
          )}
        </form>
      </div>
    </div>
  );
};
