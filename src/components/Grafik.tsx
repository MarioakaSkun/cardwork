import React, { useMemo, useState } from 'react';

type Brygada = 'S1' | 'S2' | 'S3' | 'S4';
type ShiftCode = 'R' | 'P' | 'N' | '-';

const BRYGADY: Brygada[] = ['S1', 'S2', 'S3', 'S4'];
const SHIFT_SEQUENCE: ShiftCode[] = ['R', 'R', 'P', 'P', 'N', 'N', '-', '-'];
const BRYGADA_OFFSETS: Record<Brygada, number> = {
  S1: 0,
  S2: 2,
  S3: 4,
  S4: 6,
};

// Punkt odniesienia zgodny ze screenem użytkownika:
// 2026-03-01 => S1:R, S2:P, S3:N, S4:-
const ANCHOR_DATE = new Date('2026-03-01T00:00:00');
const ANCHOR_INDEX = 1;

const SHIFT_META: Record<ShiftCode, { label: string; className: string; shortClassName: string }> = {
  R: {
    label: 'Rano',
    className: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30',
    shortClassName: 'text-emerald-400',
  },
  P: {
    label: 'Popołudnie',
    className: 'bg-amber-500/20 text-amber-300 border border-amber-500/30',
    shortClassName: 'text-amber-400',
  },
  N: {
    label: 'Nocka',
    className: 'bg-violet-500/20 text-violet-300 border border-violet-500/30',
    shortClassName: 'text-violet-400',
  },
  '-': {
    label: 'Wolne',
    className: 'bg-slate-600/30 text-slate-300 border border-slate-500/30',
    shortClassName: 'text-slate-400',
  },
};

const monthNameFormatter = new Intl.DateTimeFormat('pl-PL', {
  month: 'long',
  year: 'numeric',
});

const weekdayFormatter = new Intl.DateTimeFormat('pl-PL', {
  weekday: 'short',
});

function normalizeDate(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function diffInDays(from: Date, to: Date) {
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((normalizeDate(to).getTime() - normalizeDate(from).getTime()) / msPerDay);
}

export function getShiftForDate(brygada: Brygada, date: Date): ShiftCode {
  const diff = diffInDays(ANCHOR_DATE, date);
  const sequenceIndex = (diff + ANCHOR_INDEX + BRYGADA_OFFSETS[brygada] + SHIFT_SEQUENCE.length * 1000) % SHIFT_SEQUENCE.length;
  return SHIFT_SEQUENCE[sequenceIndex];
}

function getMonthOptions(baseYear: number) {
  const options: { value: string; label: string; year: number; month: number }[] = [];

  for (let year = baseYear; year <= baseYear + 1; year += 1) {
    for (let month = 0; month < 12; month += 1) {
      const date = new Date(year, month, 1);
      options.push({
        value: `${year}-${String(month + 1).padStart(2, '0')}`,
        label: monthNameFormatter.format(date),
        year,
        month,
      });
    }
  }

  return options;
}

function getDaysForMonth(year: number, month: number) {
  const totalDays = new Date(year, month + 1, 0).getDate();
  return Array.from({ length: totalDays }, (_, index) => new Date(year, month, index + 1));
}

export const Grafik: React.FC = () => {
  const currentDate = new Date();
  const currentYear = currentDate.getFullYear();
  const monthOptions = useMemo(() => getMonthOptions(currentYear), [currentYear]);
  const defaultMonth = `${currentYear}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;

  const [selectedBrygada, setSelectedBrygada] = useState<Brygada>('S1');
  const [selectedMonth, setSelectedMonth] = useState<string>(defaultMonth);

  const selectedOption = monthOptions.find((option) => option.value === selectedMonth) || monthOptions[0];
  const monthDays = useMemo(
    () => getDaysForMonth(selectedOption.year, selectedOption.month),
    [selectedOption.year, selectedOption.month]
  );

  const startWeekDay = (new Date(selectedOption.year, selectedOption.month, 1).getDay() + 6) % 7;
  const leadingEmptyCells = Array.from({ length: startWeekDay }, (_, index) => index);

  const calendarCells = [
    ...leadingEmptyCells.map((id) => ({ type: 'empty' as const, id: `empty-${id}` })),
    ...monthDays.map((date) => ({ type: 'day' as const, date })),
  ];

  const selectedBrygadaStats = monthDays.reduce(
    (acc, date) => {
      const shift = getShiftForDate(selectedBrygada, date);
      acc[shift] += 1;
      return acc;
    },
    { R: 0, P: 0, N: 0, '-': 0 } as Record<ShiftCode, number>
  );

  const todayShift = getShiftForDate(selectedBrygada, currentDate);
  const tomorrow = new Date(currentDate);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const nextShift = getShiftForDate(selectedBrygada, tomorrow);

  const goToPreviousMonth = () => {
    const currentIndex = monthOptions.findIndex((option) => option.value === selectedMonth);
    if (currentIndex > 0) {
      setSelectedMonth(monthOptions[currentIndex - 1].value);
    }
  };

  const goToNextMonth = () => {
    const currentIndex = monthOptions.findIndex((option) => option.value === selectedMonth);
    if (currentIndex < monthOptions.length - 1) {
      setSelectedMonth(monthOptions[currentIndex + 1].value);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Grafik</h2>
          <p className="text-slate-400">Harmonogram pracy brygad S1–S4 w układzie kalendarza.</p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 min-w-[180px]">
            <p className="text-xs text-slate-400 mb-1">Brygada</p>
            <select
              value={selectedBrygada}
              onChange={(e) => setSelectedBrygada(e.target.value as Brygada)}
              className="w-full bg-transparent text-white font-semibold focus:outline-none"
            >
              {BRYGADY.map((brygada) => (
                <option key={brygada} value={brygada} className="bg-slate-800 text-white">
                  {brygada}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 bg-slate-800 border border-slate-700 rounded-xl px-3 py-3">
            <button
              onClick={goToPreviousMonth}
              className="w-10 h-10 rounded-lg bg-slate-700 hover:bg-slate-600 text-white transition-colors disabled:opacity-40"
              disabled={monthOptions.findIndex((option) => option.value === selectedMonth) === 0}
              aria-label="Poprzedni miesiąc"
            >
              ←
            </button>

            <div className="min-w-[220px] px-2">
              <p className="text-xs text-slate-400 mb-1">Miesiąc</p>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-full bg-transparent text-white font-semibold focus:outline-none"
              >
                {monthOptions.map((option) => (
                  <option key={option.value} value={option.value} className="bg-slate-800 text-white">
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={goToNextMonth}
              className="w-10 h-10 rounded-lg bg-slate-700 hover:bg-slate-600 text-white transition-colors disabled:opacity-40"
              disabled={monthOptions.findIndex((option) => option.value === selectedMonth) === monthOptions.length - 1}
              aria-label="Następny miesiąc"
            >
              →
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <p className="text-slate-400 text-sm">Dzisiaj dla {selectedBrygada}</p>
          <p className={`mt-2 text-2xl font-bold ${SHIFT_META[todayShift].shortClassName}`}>{todayShift}</p>
          <p className="text-sm text-slate-400 mt-1">{SHIFT_META[todayShift].label}</p>
        </div>
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <p className="text-slate-400 text-sm">Następna zmiana</p>
          <p className={`mt-2 text-2xl font-bold ${SHIFT_META[nextShift].shortClassName}`}>{nextShift}</p>
          <p className="text-sm text-slate-400 mt-1">Jutro: {SHIFT_META[nextShift].label}</p>
        </div>
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <p className="text-slate-400 text-sm">Miesiąc</p>
          <p className="mt-2 text-xl font-bold text-white capitalize">{selectedOption.label}</p>
          <p className="text-sm text-slate-400 mt-1">Grafik dla brygady {selectedBrygada}</p>
        </div>
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <p className="text-slate-400 text-sm">Podsumowanie miesiąca</p>
          <p className="mt-2 text-sm text-slate-300">R: <span className="text-emerald-400 font-semibold">{selectedBrygadaStats.R}</span> · P: <span className="text-amber-400 font-semibold">{selectedBrygadaStats.P}</span> · N: <span className="text-violet-400 font-semibold">{selectedBrygadaStats.N}</span> · Wolne: <span className="text-slate-300 font-semibold">{selectedBrygadaStats['-']}</span></p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1.4fr_1fr] gap-6">
        <div className="bg-slate-800 rounded-2xl border border-slate-700 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-700 flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-white capitalize">Kalendarz — {selectedBrygada}</h3>
              <p className="text-sm text-slate-400 capitalize">{selectedOption.label}</p>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-400 flex-wrap justify-end">
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-300">R = Rano</span>
              <span className="px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-300">P = Popołudnie</span>
              <span className="px-2.5 py-1 rounded-full bg-violet-500/10 text-violet-300">N = Nocka</span>
              <span className="px-2.5 py-1 rounded-full bg-slate-600/20 text-slate-300">- = Wolne</span>
            </div>
          </div>

          <div className="grid grid-cols-7 border-b border-slate-700 bg-slate-900/50">
            {['Pon', 'Wt', 'Śr', 'Czw', 'Pt', 'Sob', 'Nd'].map((day) => (
              <div key={day} className="px-3 py-3 text-center text-sm font-semibold text-slate-300 border-r last:border-r-0 border-slate-700/60">
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7">
            {calendarCells.map((cell) => {
              if (cell.type === 'empty') {
                return <div key={cell.id} className="min-h-[112px] border-r border-b border-slate-700/60 bg-slate-900/20" />;
              }

              const shift = getShiftForDate(selectedBrygada, cell.date);
              const isToday = normalizeDate(cell.date).getTime() === normalizeDate(currentDate).getTime();
              const isWeekend = cell.date.getDay() === 0 || cell.date.getDay() === 6;

              return (
                <div
                  key={cell.date.toISOString()}
                  className={`min-h-[112px] border-r border-b border-slate-700/60 p-3 flex flex-col justify-between ${
                    isToday ? 'bg-blue-500/10' : isWeekend ? 'bg-slate-900/30' : 'bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className={`text-sm font-semibold ${isToday ? 'text-blue-300' : 'text-white'}`}>{cell.date.getDate()}</p>
                      <p className="text-xs text-slate-400 capitalize">{weekdayFormatter.format(cell.date)}</p>
                    </div>
                    {isToday && (
                      <span className="text-[10px] px-2 py-1 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
                        Dziś
                      </span>
                    )}
                  </div>

                  <div className={`mt-4 rounded-xl px-3 py-2 text-center font-bold text-lg ${SHIFT_META[shift].className}`}>
                    {shift}
                  </div>

                  <p className="mt-3 text-xs text-slate-400">{SHIFT_META[shift].label}</p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-slate-800 rounded-2xl border border-slate-700 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-700">
            <h3 className="text-lg font-semibold text-white">Rozpiska wszystkich brygad</h3>
            <p className="text-sm text-slate-400 capitalize">{selectedOption.label}</p>
          </div>

          <div className="overflow-auto max-h-[760px]">
            <table className="w-full">
              <thead className="sticky top-0 bg-slate-900/95 backdrop-blur-sm z-10">
                <tr className="border-b border-slate-700">
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-300">Dzień</th>
                  <th className="px-3 py-3 text-center text-sm font-semibold text-slate-300">S1</th>
                  <th className="px-3 py-3 text-center text-sm font-semibold text-slate-300">S2</th>
                  <th className="px-3 py-3 text-center text-sm font-semibold text-slate-300">S3</th>
                  <th className="px-3 py-3 text-center text-sm font-semibold text-slate-300">S4</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/60">
                {monthDays.map((date) => {
                  const isToday = normalizeDate(date).getTime() === normalizeDate(currentDate).getTime();

                  return (
                    <tr key={date.toISOString()} className={isToday ? 'bg-blue-500/10' : 'hover:bg-slate-700/20'}>
                      <td className="px-4 py-3">
                        <div className="flex flex-col">
                          <span className="text-white font-medium">{date.getDate()}</span>
                          <span className="text-xs text-slate-400 capitalize">{weekdayFormatter.format(date)}</span>
                        </div>
                      </td>
                      {BRYGADY.map((brygada) => {
                        const shift = getShiftForDate(brygada, date);
                        const isSelected = brygada === selectedBrygada;

                        return (
                          <td key={`${date.toISOString()}-${brygada}`} className="px-3 py-3 text-center">
                            <span
                              className={`inline-flex w-9 h-9 items-center justify-center rounded-lg font-bold ${SHIFT_META[shift].className} ${
                                isSelected ? 'ring-2 ring-blue-400/60' : ''
                              }`}
                            >
                              {shift}
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
