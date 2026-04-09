import { useState } from 'react';
import { Navigation } from './components/Navigation';
import type { TabType } from './components/Navigation';
import { Dashboard } from './components/Dashboard';
import { Normy } from './components/Normy';
import { KartaPracy } from './components/KartaPracy';
import { UstawieniaComponent } from './components/Ustawienia';
import { Pracownik } from './components/Pracownik';
import { useLocalStorage } from './hooks/useLocalStorage';
import { Norma, WpisKartyPracy, NowyWpisKartyPracy, Ustawienia } from './types';
import { sampleNormy, sampleWpisy } from './data/sampleData';
import { DwdMiesiac } from './types/dwd';
import { defaultDwdMiesiace } from './data/dwdData';

function App() {
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [normy, setNormy] = useLocalStorage<Norma[]>('normy', sampleNormy);
  const [wpisy, setWpisy] = useLocalStorage<WpisKartyPracy[]>('wpisy', sampleWpisy);
  const [ustawienia, setUstawienia] = useLocalStorage<Ustawienia>('ustawienia', {
    stanowisko: 'Operator',
    kwotaNaGodzine: 0,
    liczbaDniUrlopu: 26,
    brygada: 'S1',
  });
  const [dwdMiesiace, setDwdMiesiace] = useLocalStorage<DwdMiesiac[]>('dwd', defaultDwdMiesiace);

  // Funkcje dla norm
  const handleAddNorma = (norma: Omit<Norma, 'id'>) => {
    const newNorma: Norma = { ...norma, id: Date.now().toString() };
    setNormy([...normy, newNorma]);
  };

  const handleDeleteNorma = (id: string) => {
    if (window.confirm('Czy na pewno chcesz usunąć tę normę?')) {
      setNormy(normy.filter(n => n.id !== id));
    }
  };

  const handleEditNorma = (updatedNorma: Norma) => {
    setNormy(normy.map(n => n.id === updatedNorma.id ? updatedNorma : n));
  };

  // Funkcje dla wpisów karty pracy
  const handleAddWpis = (wpis: NowyWpisKartyPracy) => {
    let sumaPLN = 0;
    let dodatekNocnyKwota = 0;

    if (wpis.typWpisu === 'Praca') {
      const wyplataZaSztuki = wpis.iloscWykonana * wpis.stawka;
      const wyplataZaGodziny = wpis.liczbaGodzin * (ustawienia?.kwotaNaGodzine || 0);
      sumaPLN = wyplataZaSztuki + wyplataZaGodziny;

      if (wpis.zmiana === 'III' && wpis.data) {
        const miesiacId = new Date(wpis.data).getMonth() + 1;
        const miesiac = dwdMiesiace.find(m => m.id === miesiacId);
        if (miesiac) {
          const stawkaGodzinowa = 4806 / miesiac.godziny;
          const dodatekNocny = stawkaGodzinowa * 0.20;
          dodatekNocnyKwota = dodatekNocny * wpis.liczbaGodzin;
        }
      }
    } else if (wpis.typWpisu === 'Absencja') {
      sumaPLN = 0;
    }

    const newWpis = {
      ...wpis,
      id: Date.now().toString(),
      sumaPLN: Number(sumaPLN.toFixed(2)),
      ...(wpis.typWpisu === 'Praca' ? { dodatekNocny: Number(dodatekNocnyKwota.toFixed(2)) } : {}),
    } as WpisKartyPracy;

    setWpisy([...wpisy, newWpis]);
  };

  const handleDeleteWpis = (id: string) => {
    if (window.confirm('Czy na pewno chcesz usunąć ten wpis?')) {
      setWpisy(wpisy.filter(w => w.id !== id));
    }
  };

  const handleEditWpis = (updatedWpis: WpisKartyPracy) => {
    let sumaPLN = 0;
    let dodatekNocnyKwota = 0;
    const finalWpis = { ...updatedWpis };

    if (finalWpis.typWpisu === 'Praca') {
      const wyplataZaSztuki = finalWpis.iloscWykonana * finalWpis.stawka;
      const wyplataZaGodziny = finalWpis.liczbaGodzin * (ustawienia?.kwotaNaGodzine || 0);
      sumaPLN = wyplataZaSztuki + wyplataZaGodziny;

      if (finalWpis.zmiana === 'III' && finalWpis.data) {
        const miesiacId = new Date(finalWpis.data).getMonth() + 1;
        const miesiac = dwdMiesiace.find(m => m.id === miesiacId);
        if (miesiac) {
          const stawkaGodzinowa = 4806 / miesiac.godziny;
          const dodatekNocny = stawkaGodzinowa * 0.20;
          dodatekNocnyKwota = dodatekNocny * finalWpis.liczbaGodzin;
        }
      }
      finalWpis.dodatekNocny = Number(dodatekNocnyKwota.toFixed(2));
    } else if (finalWpis.typWpisu === 'Absencja') {
      sumaPLN = 0;
    }

    finalWpis.sumaPLN = Number(sumaPLN.toFixed(2));
    setWpisy(wpisy.map(w => w.id === finalWpis.id ? finalWpis : w));
  };

  const handleUpdateDwd = (id: number, value: string) => {
    setDwdMiesiace(dwdMiesiace.map(m => m.id === id ? { ...m, liczbaDWD: value } : m));
  };

  return (
    <div className="min-h-screen bg-slate-900">
      <Navigation activeTab={activeTab} onTabChange={(tab) => setActiveTab(tab)} />

      <main className="max-w-7xl mx-auto px-4 py-6">
        {activeTab === 'dashboard' && (
          <Dashboard wpisy={wpisy} normy={normy} dwdMiesiace={dwdMiesiace} ustawienia={ustawienia} />
        )}

        {activeTab === 'normy' && (
          <Normy
            normy={normy}
            onAdd={handleAddNorma}
            onDelete={handleDeleteNorma}
            onEdit={handleEditNorma}
          />
        )}

        {activeTab === 'karta-pracy' && (
          <KartaPracy
            wpisy={wpisy}
            normy={normy}
            dwdMiesiace={dwdMiesiace}
            ustawienia={ustawienia}
            onAdd={handleAddWpis}
            onDelete={handleDeleteWpis}
            onEdit={handleEditWpis}
          />
        )}

        {activeTab === 'pracownik' && (
          <Pracownik
            wpisy={wpisy}
            dwdMiesiace={dwdMiesiace}
            ustawienia={ustawienia}
            onUpdateDwd={handleUpdateDwd}
            onAdd={handleAddWpis}
          />
        )}

        {activeTab === 'ustawienia' && (
          <UstawieniaComponent
            ustawienia={ustawienia}
            onSave={setUstawienia}
          />
        )}
      </main>

      <footer className="border-t border-slate-800 mt-8">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <p className="text-center text-slate-500 text-sm">
            Karta Pracy © {new Date().getFullYear()} – Wszystkie dane zapisywane lokalnie w przeglądarce
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;
