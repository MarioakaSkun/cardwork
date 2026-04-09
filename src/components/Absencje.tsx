import React, { useMemo, useState } from 'react';
import { Modal } from './Modal';
import { NowyWpisKartyPracy, Ustawienia, WpisKartyPracy } from '../types';
import { getDwdForYear } from '../data/dwdData';
import { isPolishHoliday, isSunday } from '../utils/calendar';

interface AbsencjeProps {
  wpisy: WpisKartyPracy[];
  ustawienia: Ustawienia | null;
  onAdd: (wpis: NowyWpisKartyPracy) => void;
}

const MONTH_NAMES = [
  'Styczen', 'Luty', 'Marzec', 'Kwiecien', 'Maj', 'Czerwiec',
  'Lipiec', 'Sierpien', 'Wrzesien', 'Pazdziernik', 'Listopad', 'Grudzien',
];

const DAY_NAMES = ['Pn', 'Wt', 'Sr', 'Cz', 'Pt', 'So', 'Nd'];

type TypAbsencji = 'DWD' | 'UW' | 'UŹ' | 'L4';

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year: number, month: number) {
  const d = new Date(year, month, 1).getDay();
  return d === 0 ? 6 : d - 1;
}

function toDateKey(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export const Absencje: React.FC<AbsencjeProps> = ({ wpisy, ustawienia, onAdd }) => {
  const today = new Date();
  const [selectedYear, setSelectedYear] = useState(today.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(today.getMonth());
  const [isAbsenceModalOpen, setIsAbsenceModalOpen] = useState(false);
  const [alertMsg, setAlertMsg] = useState<string | null>(null);
  const [dayInfo, setDayInfo] = useState<{ title: string; lines: string[] } | null>(null);
  const [absenceForm, setAbsenceForm] = useState({
    data: toDateKey(today.getFullYear(), today.getMonth(), today.getDate()),
    typAbsencji: 'DWD' as TypAbsencji,
    liczbaGodzin: '8',
  });

  const brygada = ustawienia?.brygada || 'S1';
  const limitUrlopu = ustawienia?.liczbaDniUrlopu || 26;

  const wpisyMiesiaca = useMemo(
    () =>
      wpisy.filter((w) => {
        const d = new Date(w.data);
        return d.getFullYear() === selectedYear && d.getMonth() === selectedMonth;
      }),
    [wpisy, selectedYear, selectedMonth],
  );

  const absencjeMiesiaca = wpisyMiesiaca.filter((w) => w.typWpisu === 'Absencja');
  const pracaMiesiaca = wpisyMiesiaca.filter((w) => w.typWpisu === 'Praca');

  const dwdMonthAllowed = useMemo(() => {
    const data = getDwdForYear(selectedYear);
    const month = data?.miesiace.find((m) => m.id === selectedMonth + 1);
    if (!month) return 0;
    if (brygada === 'S1') return month.s1;
    if (brygada === 'S2') return month.s2;
    if (brygada === 'S3') return month.s3;
    return month.s4;
  }, [selectedYear, selectedMonth, brygada]);
  const dwdUsedMonth = absencjeMiesiaca.filter((w) => w.typWpisu === 'Absencja' && w.typAbsencji === 'DWD').length;

  const absencjeRoczne = useMemo(
    () =>
      wpisy.filter((w) => {
        if (w.typWpisu !== 'Absencja') return false;
        return new Date(w.data).getFullYear() === selectedYear;
      }),
    [wpisy, selectedYear],
  );

  const uwCount = absencjeRoczne.filter((w) => w.typWpisu === 'Absencja' && w.typAbsencji === 'UW').length;
  const dwdCount = absencjeRoczne.filter((w) => w.typWpisu === 'Absencja' && w.typAbsencji === 'DWD').length;
  const zostaloUrlopu = Math.max(0, limitUrlopu - uwCount);

  const getWpisyForDay = (day: number) => {
    const key = toDateKey(selectedYear, selectedMonth, day);
    return wpisy.filter((w) => w.data === key);
  };

  const getAbsencjaType = (day: number): TypAbsencji | null => {
    const abs = getWpisyForDay(day).find((w) => w.typWpisu === 'Absencja');
    if (!abs || abs.typWpisu !== 'Absencja') return null;
    return abs.typAbsencji;
  };

  const daysInMonth = getDaysInMonth(selectedYear, selectedMonth);
  const firstDay = getFirstDayOfMonth(selectedYear, selectedMonth);
  const calendarCells: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) calendarCells.push(null);
  for (let d = 1; d <= daysInMonth; d++) calendarCells.push(d);

  const openAbsenceModal = (day: number) => {
    const dateStr = toDateKey(selectedYear, selectedMonth, day);
    const dayEntries = getWpisyForDay(day);

    if (dayEntries.length > 0) {
      const lines = dayEntries.map((entry) => {
        if (entry.typWpisu === 'Praca') {
          return `Praca: Zm.${entry.zmiana}, ${entry.nazwaButelki}, ${entry.iloscWykonana} szt., ${entry.liczbaGodzin}h`;
        }
        return `Absencja: ${entry.typAbsencji}, ${entry.liczbaGodzin}h`;
      });
      setDayInfo({ title: `Uzupelnione dane: ${dateStr}`, lines });
      return;
    }

    setAbsenceForm({ data: dateStr, typAbsencji: 'DWD', liczbaGodzin: '8' });
    setIsAbsenceModalOpen(true);
  };

  const handleSubmitAbsence = (e: React.FormEvent) => {
    e.preventDefault();

    const dateObj = new Date(absenceForm.data);
    const month = dateObj.getMonth();
    const year = dateObj.getFullYear();
    const weekday = dateObj.getDay();

    if (weekday === 0 || weekday === 6) {
      setAlertMsg('Absencje dodawaj w dniach roboczych (poniedzialek-piatek).');
      return;
    }

    const sameDayEntries = wpisy.filter((w) => w.data === absenceForm.data);
    if (sameDayEntries.some((w) => w.typWpisu === 'Praca')) {
      setAlertMsg('Ten dzien ma juz wpis pracy. Edytuj wpis w Karcie Pracy.');
      return;
    }

    if (sameDayEntries.some((w) => w.typWpisu === 'Absencja')) {
      setAlertMsg('Na ten dzien masz juz dodana absencje.');
      return;
    }

    if (absenceForm.typAbsencji === 'UW') {
      const usedUw = wpisy.filter((w) => w.typWpisu === 'Absencja' && w.typAbsencji === 'UW').length;
      if (usedUw >= limitUrlopu) {
        setAlertMsg('Wykorzystales juz wszystkie dni UW.');
        return;
      }
    }

    if (absenceForm.typAbsencji === 'DWD') {
      const monthDwdAllowed = (() => {
        const data = getDwdForYear(year);
        const record = data?.miesiace.find((m) => m.id === month + 1);
        if (!record) return 0;
        if (brygada === 'S1') return record.s1;
        if (brygada === 'S2') return record.s2;
        if (brygada === 'S3') return record.s3;
        return record.s4;
      })();

      const dwdUsedInMonth = wpisy.filter((w) => {
        if (w.typWpisu !== 'Absencja' || w.typAbsencji !== 'DWD') return false;
        const d = new Date(w.data);
        return d.getFullYear() === year && d.getMonth() === month;
      }).length;

      if (monthDwdAllowed === 0) {
        setAlertMsg('Nie posiadasz DWD w tym miesiacu.');
        return;
      }
      if (dwdUsedInMonth >= monthDwdAllowed) {
        setAlertMsg(`Wykorzystales juz wszystkie DWD (${dwdUsedInMonth}/${monthDwdAllowed}) w tym miesiacu.`);
        return;
      }
    }

    onAdd({
      typWpisu: 'Absencja',
      data: absenceForm.data,
      typAbsencji: absenceForm.typAbsencji,
      liczbaGodzin: parseInt(absenceForm.liczbaGodzin, 10) || 8,
    });

    setIsAbsenceModalOpen(false);
  };

  const isToday = (day: number) =>
    day === today.getDate() && selectedMonth === today.getMonth() && selectedYear === today.getFullYear();

  const getCellClass = (day: number) => {
    const absType = getAbsencjaType(day);
    const dayEntries = getWpisyForDay(day);
    const hasWork = dayEntries.some((w) => w.typWpisu === 'Praca');
    if (hasWork) return 'bg-emerald-600/20 border-emerald-500/20';
    if (absType === 'DWD') return 'bg-yellow-500/30 text-yellow-200 border-yellow-500/50';
    if (absType === 'UW') return 'bg-blue-500/30 text-blue-200 border-blue-500/50';
    if (absType === 'L4') return 'bg-orange-500/30 text-orange-200 border-orange-500/50';
    if (absType === 'UŹ') return 'bg-red-500/30 text-red-200 border-red-500/50';
    return '';
  };

  const absencjaBadgeColor = (typ: TypAbsencji) => {
    if (typ === 'DWD') return 'bg-yellow-500 text-black';
    if (typ === 'UW') return 'bg-blue-500 text-white';
    if (typ === 'L4') return 'bg-orange-500 text-white';
    return 'bg-red-600 text-white';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-2xl font-bold text-white">Absencje</h2>
          <p className="text-slate-400 text-sm mt-1">Dwuklik na dacie otwiera formularz dodania absencji.</p>
        </div>
        <div className="bg-slate-800 border border-slate-600 rounded-xl px-6 py-3 flex items-center gap-6">
          <div>
            <p className="text-xs text-slate-400 uppercase tracking-wider">Ilosc absencji w roku</p>
            <p className="text-white font-bold text-lg mt-0.5">
              <span className="text-emerald-400">ZOSTALO:{zostaloUrlopu}</span>
              <span className="text-slate-500 mx-2">|</span>
              <span className="text-blue-400">UW:{uwCount}</span>
              <span className="text-slate-500 mx-2"> </span>
              <span className="text-yellow-400">DWD:{dwdCount}</span>
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 bg-slate-800 rounded-xl border border-slate-700 overflow-hidden shadow-xl">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700 bg-slate-900/50">
            <div className="flex items-center gap-2">
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="bg-slate-700 border border-slate-600 text-white text-sm rounded-lg px-2 py-1"
              >
                {[2025, 2026, 2027].map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                className="bg-slate-700 border border-slate-600 text-white text-sm rounded-lg px-2 py-1"
              >
                {MONTH_NAMES.map((n, i) => (
                  <option key={n} value={i}>{n}</option>
                ))}
              </select>
            </div>
            <div className="text-xs text-slate-400">Dwuklik na dniu: dodaj absencje</div>
          </div>

          <div className="grid grid-cols-7">
            {DAY_NAMES.map((d, idx) => (
              <div key={d} className={`py-2 text-center text-xs font-bold ${idx === 6 ? 'text-red-400' : 'text-slate-400'}`}>{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 border-t border-slate-700">
            {calendarCells.map((day, idx) => {
              if (day === null) {
                return <div key={`empty-${idx}`} className="aspect-square border-b border-r border-slate-700/50 bg-slate-900/20" />;
              }

              const dayEntries = getWpisyForDay(day);
              const workEntry = dayEntries.find((w) => w.typWpisu === 'Praca');
              const cls = getCellClass(day);
              const dateObj = new Date(selectedYear, selectedMonth, day);
              const redDate = isSunday(dateObj) || isPolishHoliday(dateObj);

              return (
                <button
                  key={day}
                  type="button"
                  onDoubleClick={() => openAbsenceModal(day)}
                  className={`min-h-[76px] border-b border-r border-slate-700/50 p-1 text-left relative transition-colors ${cls}`}
                  title="Dwuklik, aby dodac absencje"
                >
                    <div className={`text-xs font-bold mb-1 w-6 h-6 flex items-center justify-center rounded-full ${isToday(day) ? 'bg-blue-500 text-white' : redDate ? 'text-red-400' : 'text-slate-200'}`}>
                    {day}
                  </div>

                  {workEntry && workEntry.typWpisu === 'Praca' && (
                    <div className="space-y-0.5">
                      <p className="text-[10px] text-emerald-200 truncate" title={workEntry.nazwaButelki}>{workEntry.nazwaButelki}</p>
                      <p className="text-[10px] text-emerald-300 font-semibold">{workEntry.iloscWykonana} szt.</p>
                    </div>
                  )}

                  {!workEntry && getAbsencjaType(day) && (
                    <span className={`inline-block text-[10px] font-bold px-1.5 py-0.5 rounded ${absencjaBadgeColor(getAbsencjaType(day) as TypAbsencji)}`}>
                      {getAbsencjaType(day)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-2 space-y-4">
          <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden shadow-xl">
            <div className="grid grid-cols-5 px-3 py-2 border-b border-slate-700 text-xs text-slate-400 font-semibold uppercase tracking-wide">
              <span>TYP</span>
              <span className="col-span-2">DATA</span>
              <span>GODZ.</span>
              <span>DODANE</span>
            </div>
            {absencjeMiesiaca.length === 0 ? (
              <div className="px-4 py-8 text-center text-slate-400 text-sm">Brak absencji w tym miesiacu</div>
            ) : (
              <div className="divide-y divide-slate-700/50 max-h-[380px] overflow-y-auto">
                {absencjeMiesiaca
                  .sort((a, b) => a.data.localeCompare(b.data))
                  .map((abs) => {
                    if (abs.typWpisu !== 'Absencja') return null;
                    return (
                      <div key={abs.id} className="grid grid-cols-5 items-center px-3 py-2.5 hover:bg-slate-700/20 transition-colors">
                        <div>
                          <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${absencjaBadgeColor(abs.typAbsencji)}`}>{abs.typAbsencji}</span>
                        </div>
                        <div className="col-span-2 text-slate-200 text-xs">{abs.data}</div>
                        <div className="text-slate-300 text-xs">{abs.liczbaGodzin}h</div>
                        <div className="text-slate-500 text-[10px]">{new Date(Number(abs.id)).toLocaleString('pl-PL')}</div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>

          <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
            <h4 className="text-white font-semibold mb-3">Podsumowanie miesiaca</h4>
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Dni przepracowane</span>
              <span className="text-emerald-400 font-bold">{pracaMiesiaca.length}</span>
            </div>
            <div className="flex justify-between text-sm mt-1">
              <span className="text-slate-400">Absencje</span>
              <span className="text-yellow-400 font-bold">{absencjeMiesiaca.length}</span>
            </div>
            <div className="flex justify-between text-sm mt-1">
              <span className="text-slate-400">DWD wykorzystane</span>
              <span className="text-yellow-300 font-bold">{dwdUsedMonth}/{dwdMonthAllowed}</span>
            </div>
            <div className="flex justify-between text-sm mt-1">
              <span className="text-slate-400">Godziny pracy</span>
              <span className="text-blue-400 font-bold">
                {pracaMiesiaca.reduce((sum, w) => sum + (w.typWpisu === 'Praca' ? w.liczbaGodzin : 0), 0)}h
              </span>
            </div>
          </div>
        </div>
      </div>

      <Modal isOpen={isAbsenceModalOpen} onClose={() => setIsAbsenceModalOpen(false)} title="Dodaj absencje">
        <form onSubmit={handleSubmitAbsence} className="space-y-4">
          <div>
            <label className="block text-sm text-slate-300 mb-1">Data</label>
            <input
              type="date"
              value={absenceForm.data}
              onChange={(e) => setAbsenceForm((prev) => ({ ...prev, data: e.target.value }))}
              className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white"
              required
            />
          </div>
          <div>
            <label className="block text-sm text-slate-300 mb-1">Typ absencji</label>
            <select
              value={absenceForm.typAbsencji}
              onChange={(e) => setAbsenceForm((prev) => ({ ...prev, typAbsencji: e.target.value as TypAbsencji }))}
              className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white"
            >
              <option value="DWD">DWD</option>
              <option value="UW">UW</option>
              <option value="UŹ">UŹ</option>
              <option value="L4">L4</option>
            </select>
          </div>
          <div>
            <label className="block text-sm text-slate-300 mb-1">Liczba godzin</label>
            <input
              type="number"
              min="1"
              max="24"
              value={absenceForm.liczbaGodzin}
              onChange={(e) => setAbsenceForm((prev) => ({ ...prev, liczbaGodzin: e.target.value }))}
              className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white"
            />
          </div>
          <div className="flex gap-3">
            <button type="button" onClick={() => setIsAbsenceModalOpen(false)} className="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg">Anuluj</button>
            <button type="submit" className="flex-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium">Dodaj</button>
          </div>
        </form>
      </Modal>

      {alertMsg && (
        <div className="fixed inset-0 bg-slate-900/80 flex items-center justify-center z-[100] p-4" onClick={() => setAlertMsg(null)}>
          <div className="bg-slate-800 rounded-xl p-6 w-full max-w-sm border border-red-500" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-white mb-2">Uwaga</h3>
            <p className="text-slate-300 mb-4">{alertMsg}</p>
            <button onClick={() => setAlertMsg(null)} className="w-full py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg">Zamknij</button>
          </div>
        </div>
      )}

      {dayInfo && (
        <Modal isOpen={Boolean(dayInfo)} onClose={() => setDayInfo(null)} title={dayInfo.title}>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {dayInfo.lines.map((line, idx) => (
              <p key={`${line}-${idx}`} className="text-slate-300 text-sm">• {line}</p>
            ))}
          </div>
          <button onClick={() => setDayInfo(null)} className="mt-5 w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg">Zamknij</button>
        </Modal>
      )}
    </div>
  );
};
