import React, { useState, useMemo, useEffect } from 'react';
import { WpisKartyPracy, Norma, NowyWpisKartyPracy } from '../types';
import { Modal } from './Modal';
import { calculateStawka } from '../utils/calculations';
import { DwdMiesiac } from '../types/dwd';
import { Ustawienia } from '../types';
import { getDwdForYear } from '../data/dwdData';
import { getShiftForDate } from './Grafik';
import { jsPDF } from 'jspdf';
import { isPolishHoliday, isSunday } from '../utils/calendar';

interface KartaPracyProps {
  wpisy: WpisKartyPracy[];
  normy: Norma[];
  dwdMiesiace: DwdMiesiac[];
  ustawienia: Ustawienia;
  onAdd: (wpis: NowyWpisKartyPracy) => void;
  onDelete: (id: string) => void;
  onEdit: (wpis: WpisKartyPracy) => void;
}

const MONTHS_PL = ['Styczeń','Luty','Marzec','Kwiecień','Maj','Czerwiec',
  'Lipiec','Sierpień','Wrzesień','Październik','Listopad','Grudzień'];
const DAYS_PL = ['Pn','Wt','Śr','Cz','Pt','Sb','Nd'];

// Stawka nocna per miesiąc (20% z 4806 / godziny w miesiącu)
const NIGHT_RATES: Record<number, number> = {
  1: 6.01, 2: 6.01, 3: 5.46, 4: 5.72, 5: 6.01,
  6: 5.72, 7: 5.22, 8: 6.01, 9: 5.46, 10: 5.46,
  11: 6.01, 12: 6.01
};

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}
function getFirstDayOfMonth(year: number, month: number) {
  const d = new Date(year, month, 1).getDay();
  return d === 0 ? 6 : d - 1;
}

// Konwersja zmiany na godziny do wyświetlenia w PDF
function shiftToHours(zmiana: 'I' | 'II' | 'III'): string {
  if (zmiana === 'I') return '06-14';
  if (zmiana === 'II') return '14-22';
  return '22-06';
}

const pdfSafe = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ł/g, 'l')
    .replace(/Ł/g, 'L');

export const KartaPracy: React.FC<KartaPracyProps> = ({
  wpisy, normy, dwdMiesiace, ustawienia, onAdd, onDelete, onEdit
}) => {
  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isAbsenceModalOpen, setIsAbsenceModalOpen] = useState(false);
  const [editingWpis, setEditingWpis] = useState<WpisKartyPracy | null>(null);
  const [alertMsg, setAlertMsg] = useState<string | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [view, setView] = useState<'calendar' | 'table'>('calendar');

  const [formData, setFormData] = useState({
    data: today.toISOString().split('T')[0],
    zmiana: 'I' as 'I' | 'II' | 'III',
    nazwaButelki: '',
    iloscOsob: '',
    iloscWykonana: '',
    stawka: '',
    liczbaGodzin: '8'
  });

  const [absenceData, setAbsenceData] = useState({
    data: today.toISOString().split('T')[0],
    typAbsencji: 'DWD' as 'DWD' | 'UW' | 'UŹ' | 'L4',
    liczbaGodzin: '8'
  });

  const brygada = ustawienia?.brygada || 'S1';

  // Czy dany dzień jest dniem wolnym dla brygady
  const isOffDay = (year: number, month: number, day: number): boolean => {
    const shift = getShiftForDate(brygada, new Date(year, month, day));
    return shift === '-';
  };

  const getWpisyForDay = (dateStr: string) =>
    wpisy.filter(w => w.data === dateStr);

  // Nawigacja miesięcy
  const prevMonth = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); }
    else setViewMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); }
    else setViewMonth(m => m + 1);
  };

  // DWD helpers
  const getDwdAllowedForMonth = (year: number, month: number): number => {
    const roczne = getDwdForYear(year);
    if (roczne) {
      const m = roczne.miesiace.find(x => x.id === month + 1);
      if (m) {
        const key = brygada.toLowerCase() as 's1' | 's2' | 's3' | 's4';
        return m[key];
      }
    }
    const mc = dwdMiesiace.find(m => m.id === month + 1);
    return mc ? parseInt(mc.liczbaDWD) || 0 : 0;
  };

  const getUsedDwdForMonth = (year: number, month: number): number =>
    wpisy.filter(w =>
      w.typWpisu === 'Absencja' && w.typAbsencji === 'DWD' &&
      new Date(w.data).getFullYear() === year &&
      new Date(w.data).getMonth() === month
    ).length;

  // Statystyki bieżącego miesiąca
  const monthWpisy = useMemo(() =>
    wpisy.filter(w => {
      const d = new Date(w.data);
      return d.getFullYear() === viewYear && d.getMonth() === viewMonth;
    }), [wpisy, viewYear, viewMonth]);

  const calculateAkordAndHours = (wpis: WpisKartyPracy) => {
    if (wpis.typWpisu !== 'Praca') return { akord: 0, godzinowka: 0, suma: 0 };
    const akord = wpis.iloscWykonana * wpis.stawka;
    const godzinowka = wpis.liczbaGodzin * (ustawienia?.kwotaNaGodzine || 0);
    return { akord, godzinowka, suma: akord + godzinowka };
  };

  const liczbaDniPrzepracowanych = monthWpisy.filter(w => w.typWpisu === 'Praca').length;
  const liczbaGodzinPrzepracowanych = monthWpisy.reduce((s, w) =>
    s + (w.typWpisu === 'Praca' ? w.liczbaGodzin : 0), 0);
  const zarobkiZNocki = monthWpisy.reduce((s, w) =>
    s + (w.typWpisu === 'Praca' ? (w.dodatekNocny || 0) : 0), 0);
  const godzinyNocne = monthWpisy.reduce((s, w) =>
    s + (w.typWpisu === 'Praca' && w.zmiana === 'III' ? w.liczbaGodzin : 0), 0);
  const liczbaAbsencji = monthWpisy.filter(w => w.typWpisu === 'Absencja').length;
  const iloscFiltered = monthWpisy.reduce((s, w) =>
    s + (w.typWpisu === 'Praca' ? w.iloscWykonana : 0), 0);
  const sumaZarobkow = monthWpisy.reduce((s, w) => {
    const wyplata = calculateAkordAndHours(w).suma;
    return s + wyplata + (w.typWpisu === 'Praca' ? (w.dodatekNocny || 0) : 0);
  }, 0);

  const countUW = monthWpisy.filter(w => w.typWpisu === 'Absencja' && w.typAbsencji === 'UW').length;
  const countUZ = monthWpisy.filter(w => w.typWpisu === 'Absencja' && w.typAbsencji === 'UŹ').length;
  const countL4 = monthWpisy.filter(w => w.typWpisu === 'Absencja' && w.typAbsencji === 'L4').length;
  const hasLostBonus = countUW >= 2 || countUZ >= 1 || countL4 >= 1;

  const availableDwd = getDwdAllowedForMonth(viewYear, viewMonth);
  const usedDwdMonth = getUsedDwdForMonth(viewYear, viewMonth);
  const unusedDwd = Math.max(0, availableDwd - usedDwdMonth);

  // Form handlers
  const handleOpenAdd = (dateStr?: string) => {
    setEditingWpis(null);
    const d = dateStr || today.toISOString().split('T')[0];
    const initialNorma = normy.length > 0 ? normy[0] : null;
    setFormData({
      data: d,
      zmiana: 'I',
      nazwaButelki: initialNorma ? initialNorma.nazwaButelki : '',
      iloscOsob: initialNorma ? initialNorma.iloscOsob.toString() : '',
      iloscWykonana: '',
      stawka: initialNorma ? calculateStawka(initialNorma.norma, initialNorma.iloscOsob).toFixed(4) : '',
      liczbaGodzin: '8'
    });
    setIsModalOpen(true);
  };

  const handleOpenAddAbsence = (dateStr?: string) => {
    setEditingWpis(null);
    setAbsenceData({
      data: dateStr || today.toISOString().split('T')[0],
      typAbsencji: 'DWD',
      liczbaGodzin: '8'
    });
    setIsAbsenceModalOpen(true);
  };

  const handleOpenEdit = (wpis: WpisKartyPracy) => {
    setEditingWpis(wpis);
    if (wpis.typWpisu === 'Praca') {
      setFormData({
        data: wpis.data,
        zmiana: wpis.zmiana,
        nazwaButelki: wpis.nazwaButelki,
        iloscOsob: wpis.iloscOsob.toString(),
        iloscWykonana: wpis.iloscWykonana.toString(),
        stawka: wpis.stawka.toString(),
        liczbaGodzin: wpis.liczbaGodzin.toString()
      });
      setIsModalOpen(true);
    } else {
      setAbsenceData({
        data: wpis.data,
        typAbsencji: wpis.typAbsencji,
        liczbaGodzin: wpis.liczbaGodzin.toString()
      });
      setIsAbsenceModalOpen(true);
    }
  };

  const handleNormaChange = (nazwaButelki: string) => {
    const normaObj = normy.find(n => n.nazwaButelki === nazwaButelki);
    if (normaObj) {
      const zrobiono = parseInt(formData.iloscWykonana) || 0;
      const nowaStawka = calculateStawka(normaObj.norma, normaObj.iloscOsob, zrobiono);
      setFormData({ ...formData, nazwaButelki: normaObj.nazwaButelki, iloscOsob: normaObj.iloscOsob.toString(), stawka: nowaStawka.toFixed(4) });
    } else {
      setFormData({ ...formData, nazwaButelki });
    }
  };

  const handleOsobyChange = (val: string) => {
    const osoby = parseInt(val);
    if (!isNaN(osoby)) {
      const normaObj = normy.find(n => n.nazwaButelki === formData.nazwaButelki);
      if (normaObj) {
        const zrobiono = parseInt(formData.iloscWykonana) || 0;
        const nowaStawka = calculateStawka(normaObj.norma, osoby, zrobiono);
        setFormData({ ...formData, iloscOsob: val, stawka: nowaStawka.toFixed(4) });
        return;
      }
    }
    setFormData({ ...formData, iloscOsob: val });
  };

  const handleSubmitWork = (e: React.FormEvent) => {
    e.preventDefault();
    const data: NowyWpisKartyPracy = {
      typWpisu: 'Praca',
      data: formData.data,
      zmiana: formData.zmiana,
      nazwaButelki: formData.nazwaButelki,
      iloscOsob: parseInt(formData.iloscOsob),
      iloscWykonana: parseInt(formData.iloscWykonana),
      stawka: parseFloat(formData.stawka),
      liczbaGodzin: parseInt(formData.liczbaGodzin) || 8,
    };
    if (editingWpis && editingWpis.typWpisu === 'Praca') {
      onEdit({ ...data, id: editingWpis.id, sumaPLN: editingWpis.sumaPLN, dodatekNocny: editingWpis.dodatekNocny } as WpisKartyPracy);
    } else {
      onAdd(data);
    }
    setIsModalOpen(false);
  };

  const handleSubmitAbsence = (e: React.FormEvent) => {
    e.preventDefault();
    const entryDate = new Date(absenceData.data);
    const monthIdx = entryDate.getMonth();
    const year = entryDate.getFullYear();
    const dayOfMonth = entryDate.getDate();

    // Sprawdzenie czy to dzień roboczy brygady
    if (isOffDay(year, monthIdx, dayOfMonth)) {
      setAlertMsg('Absencja może być wpisana tylko w dni robocze dla Twojej brygady (nie w dni wolne).');
      return;
    }

    if (absenceData.typAbsencji === 'DWD') {
      const allowed = getDwdAllowedForMonth(year, monthIdx);
      const used = getUsedDwdForMonth(year, monthIdx);
      if (allowed === 0) { setAlertMsg('Nie posiadasz w tym miesiącu DWD.'); return; }
      if (used >= allowed) { setAlertMsg(`Wybrałeś już wszystkie DWD (${used}/${allowed}) w tym miesiącu.`); return; }
    }

    if (absenceData.typAbsencji === 'UW') {
      const usedUw = wpisy.filter(w => w.id !== editingWpis?.id && w.typWpisu === 'Absencja' && w.typAbsencji === 'UW').length;
      if (usedUw >= (ustawienia?.liczbaDniUrlopu || 0)) {
        setAlertMsg('Wykorzystałeś już wszystkie dni urlopu (UW).');
        return;
      }
    }

    const data: NowyWpisKartyPracy = {
      typWpisu: 'Absencja',
      data: absenceData.data,
      typAbsencji: absenceData.typAbsencji,
      liczbaGodzin: parseInt(absenceData.liczbaGodzin) || 8,
    };
    if (editingWpis && editingWpis.typWpisu === 'Absencja') {
      onEdit({ ...data, id: editingWpis.id, sumaPLN: 0 } as WpisKartyPracy);
    } else {
      onAdd(data);
    }
    setIsAbsenceModalOpen(false);
  };

  const generatePDF = () => {
    try {
      if (pdfUrl) {
        URL.revokeObjectURL(pdfUrl);
        setPdfUrl(null);
      }

      const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
      const monthName = MONTHS_PL[viewMonth];
      const hourlyRate = ustawienia?.kwotaNaGodzine || 0;
      const nightRate = NIGHT_RATES[viewMonth + 1] || 6.01;
      const pageHeight = doc.internal.pageSize.getHeight();
      const marginX = 8;
      const topY = 12;

      const drawMainTableHeader = (y: number) => {
        const cols = [
          { label: 'Data', width: 24 },
          { label: 'Nazwa Butelki', width: 96 },
          { label: 'Osoby', width: 15 },
          { label: 'Ilosc', width: 20 },
          { label: 'Stawka', width: 20 },
          { label: 'Zmiana', width: 22 },
          { label: 'Kwota PLN', width: 28 },
        ];
        doc.setFillColor(228, 228, 228);
        doc.rect(marginX, y, cols.reduce((s, c) => s + c.width, 0), 7, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        let x = marginX;
        cols.forEach((c) => {
          doc.rect(x, y, c.width, 7);
          doc.text(c.label, x + c.width / 2, y + 4.7, { align: 'center' });
          x += c.width;
        });
        doc.setFont('helvetica', 'normal');
        return cols;
      };

      doc.setFontSize(13);
      doc.setFont('helvetica', 'bold');
      doc.text(`KARTA PRACY - ${pdfSafe(monthName.toUpperCase())} ${viewYear}`, 148, 12, { align: 'center' });
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text(`Brygada: ${brygada} | Stawka godzinowa: ${hourlyRate.toFixed(2)} zl`, 148, 18, { align: 'center' });

      const rows: Array<[string, string, string, string, string, string, string]> = [];
      const daysInViewMonth = getDaysInMonth(viewYear, viewMonth);

      for (let day = 1; day <= daysInViewMonth; day++) {
        const dateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const dayEntries = getWpisyForDay(dateStr);

        if (dayEntries.length === 0) {
          rows.push([dateStr, '', '', '', '', '', '']);
          continue;
        }

        dayEntries.forEach((entry) => {
          if (entry.typWpisu === 'Praca') {
            const akord = entry.iloscWykonana * entry.stawka;
            const godzinowka = entry.liczbaGodzin * hourlyRate;
            rows.push([
              dateStr,
              pdfSafe(entry.nazwaButelki),
              String(entry.iloscOsob),
              String(entry.iloscWykonana),
              entry.stawka.toFixed(4),
              shiftToHours(entry.zmiana),
              (akord + godzinowka).toFixed(2),
            ]);
          } else {
            rows.push([
              dateStr,
              `ABS ${pdfSafe(entry.typAbsencji)}`,
              '-',
              '-',
              '-',
              '-',
              '0.00',
            ]);
          }
        });
      }

      let y = 23;
      const columns = drawMainTableHeader(y);
      y += 7;

      doc.setFontSize(8);
      rows.forEach((row) => {
        if (y > pageHeight - 26) {
          doc.addPage();
          y = topY;
          drawMainTableHeader(y);
          y += 7;
        }

        let x = marginX;
        const isAbsence = row[1].startsWith('ABS');
        if (isAbsence) {
          doc.setFillColor(245, 245, 245);
          doc.rect(marginX, y, columns.reduce((s, c) => s + c.width, 0), 6, 'F');
        }

        columns.forEach((col, colIndex) => {
          doc.rect(x, y, col.width, 6);
          const txt = row[colIndex] || '';
          const textX = colIndex === 1 ? x + 1.5 : x + col.width / 2;
          const align = colIndex === 1 ? 'left' : 'center';
          doc.text(txt, textX, y + 4.2, { align: align as 'left' | 'center' });
          x += col.width;
        });

        y += 6;
      });

      const totalWorkHours = monthWpisy.reduce((sum, w) => sum + (w.typWpisu === 'Praca' ? w.liczbaGodzin : 0), 0);
      const totalNightPay = godzinyNocne * nightRate;
      const dwdNiewykorzystaneKwota = unusedDwd * 8 * hourlyRate;
      const totalKwota = monthWpisy.reduce((sum, w) => sum + calculateAkordAndHours(w).suma, 0);

      if (y > pageHeight - 36) {
        doc.addPage();
        y = topY;
      }

      y += 5;
      const sumX = marginX;
      const sumCols = [120, 35, 35];
      doc.setFillColor(228, 228, 228);
      doc.rect(sumX, y, sumCols[0] + sumCols[1] + sumCols[2], 7, 'F');
      doc.setFont('helvetica', 'bold');
      doc.rect(sumX, y, sumCols[0], 7);
      doc.rect(sumX + sumCols[0], y, sumCols[1], 7);
      doc.rect(sumX + sumCols[0] + sumCols[1], y, sumCols[2], 7);
      doc.text('Rozliczenie', sumX + sumCols[0] / 2, y + 4.7, { align: 'center' });
      doc.text('Godziny', sumX + sumCols[0] + sumCols[1] / 2, y + 4.7, { align: 'center' });
      doc.text('Kwota', sumX + sumCols[0] + sumCols[1] + sumCols[2] / 2, y + 4.7, { align: 'center' });
      doc.setFont('helvetica', 'normal');
      y += 7;

      const summaryRows = [
        ['Dodatek nocny', `${godzinyNocne}`, `${totalNightPay.toFixed(2)} zl`],
        ['DWD NG (niewykorzystane)', `${unusedDwd * 8}`, `${dwdNiewykorzystaneKwota.toFixed(2)} zl`],
        ['Godziny pracy (razem)', `${totalWorkHours}`, `${totalKwota.toFixed(2)} zl`],
      ];

      summaryRows.forEach((r) => {
        doc.rect(sumX, y, sumCols[0], 6);
        doc.rect(sumX + sumCols[0], y, sumCols[1], 6);
        doc.rect(sumX + sumCols[0] + sumCols[1], y, sumCols[2], 6);
        doc.text(r[0], sumX + 1.5, y + 4.2);
        doc.text(r[1], sumX + sumCols[0] + sumCols[1] / 2, y + 4.2, { align: 'center' });
        doc.text(r[2], sumX + sumCols[0] + sumCols[1] + sumCols[2] - 1.5, y + 4.2, { align: 'right' });
        y += 6;
      });

      const fileName = `Karta_Pracy_${pdfSafe(monthName)}_${viewYear}.pdf`;
      const blob = doc.output('blob');
      const url = URL.createObjectURL(blob);
      setPdfUrl(url);

      // 1) Standardowy download
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      // 2) Fallback pod środowiska embed/sandbox, gdzie download bywa blokowany
      const opened = window.open(url, '_blank', 'noopener,noreferrer');
      if (!opened) {
        setAlertMsg('PDF gotowy. Kliknij przycisk "Otwórz ostatni PDF" i zapisz plik ręcznie.');
      }
    } catch (err) {
      console.error('Blad generowania PDF:', err);
      setAlertMsg('Nie udalo sie wygenerowac PDF.');
    }
  };

  useEffect(() => {
    return () => {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    };
  }, [pdfUrl]);

  // Kalendarz
  const daysInMonth = getDaysInMonth(viewYear, viewMonth);
  const firstDay = getFirstDayOfMonth(viewYear, viewMonth);
  const calendarCells: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) calendarCells.push(null);
  for (let d = 1; d <= daysInMonth; d++) calendarCells.push(d);
  while (calendarCells.length % 7 !== 0) calendarCells.push(null);

  const absenceBadgeColor: Record<string, string> = {
    DWD: 'bg-yellow-500/20 text-yellow-300 border border-yellow-600/30',
    UW: 'bg-blue-500/20 text-blue-300 border border-blue-600/30',
    UŹ: 'bg-red-500/20 text-red-400 border border-red-600/30',
    L4: 'bg-red-700/30 text-red-400 border border-red-700/30',
  };

  const sortedWpisy = [...monthWpisy].sort((a, b) => {
    const dc = new Date(a.data).getTime() - new Date(b.data).getTime();
    if (dc !== 0) return dc;
    const order = { 'I': 1, 'II': 2, 'III': 3 };
    if (a.typWpisu === 'Praca' && b.typWpisu === 'Praca') return order[a.zmiana] - order[b.zmiana];
    return 0;
  });

  // Podgląd sumy w formularzu
  const previewAkord = parseFloat(formData.iloscWykonana || '0') * parseFloat(formData.stawka || '0');
  const previewGodziny = parseInt(formData.liczbaGodzin || '8') * (ustawienia?.kwotaNaGodzine || 0);
  const previewSuma = previewAkord + previewGodziny;

  return (
    <div className="space-y-5">

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Karta Pracy</h2>
          <p className="text-slate-400 text-sm">Brygada: <span className="text-blue-300 font-bold">{brygada}</span></p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {/* Przełącznik widoku */}
          <div className="flex bg-slate-700 rounded-lg p-1 gap-1">
            <button onClick={() => setView('calendar')} className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${view === 'calendar' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:text-white'}`}>
              📅 Kalendarz
            </button>
            <button onClick={() => setView('table')} className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${view === 'table' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:text-white'}`}>
              📋 Tabela
            </button>
          </div>
          <button
            onClick={generatePDF}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium transition-colors shadow-lg shadow-emerald-600/30"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Generuj Kartę (PDF)
          </button>
          {pdfUrl && (
            <a
              href={pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 bg-emerald-800/70 hover:bg-emerald-700 text-white rounded-lg font-medium transition-colors"
            >
              Otwórz ostatni PDF
            </a>
          )}
          <button
            onClick={() => handleOpenAddAbsence()}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-medium transition-colors"
          >
            🌴 Dodaj Absencję
          </button>
          <button
            onClick={() => handleOpenAdd()}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Dodaj Wpis
          </button>
        </div>
      </div>

      {/* KOMUNIKAT UTRATA PREMII */}
      {hasLostBonus && (
        <div className="bg-red-500/20 text-red-400 p-4 rounded-xl border border-red-500 text-center text-xl font-bold animate-pulse shadow-lg shadow-red-500/20">
          🚨 Masz już po premi Chłopie!!
        </div>
      )}

      {/* KAFELKI STATYSTYKI */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
          <p className="text-slate-400 text-xs mb-1">Dni Przepracowane</p>
          <p className="text-2xl font-bold text-white">
            {liczbaDniPrzepracowanych}
            <span className="text-base text-slate-400"> ({liczbaGodzinPrzepracowanych}h)</span>
          </p>
        </div>
        <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
          <p className="text-slate-400 text-xs mb-1">Zarobki z nocki ({godzinyNocne}h)</p>
          <p className="text-xl font-bold text-purple-400">{zarobkiZNocki.toFixed(2)} zł</p>
        </div>
        <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
          <p className="text-slate-400 text-xs mb-1">Absencje / DWD limit</p>
          <p className="text-2xl font-bold text-orange-400">
            {liczbaAbsencji}
            <span className="text-slate-500 text-lg"> / </span>
            <span className="text-slate-400 text-lg">{availableDwd} DWD</span>
          </p>
        </div>
        <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
          <p className="text-slate-400 text-xs mb-1">Suma wykonanych</p>
          <p className="text-2xl font-bold text-white">{iloscFiltered.toLocaleString()} szt.</p>
        </div>
        <div className="bg-slate-800 rounded-xl p-4 border border-emerald-700/60">
          <p className="text-slate-400 text-xs mb-1">Suma zarobków</p>
          <p className="text-xl font-bold text-emerald-400">{sumaZarobkow.toFixed(2)} zł</p>
        </div>
      </div>

      {/* NAWIGACJA MIESIĘCY */}
      <div className="flex items-center justify-between bg-slate-800 rounded-xl p-3 border border-slate-700">
        <button onClick={prevMonth} className="w-10 h-10 rounded-lg bg-slate-700 hover:bg-slate-600 text-white flex items-center justify-center text-xl transition-colors">‹</button>
        <h3 className="text-lg font-bold text-white">{MONTHS_PL[viewMonth]} {viewYear}</h3>
        <button onClick={nextMonth} className="w-10 h-10 rounded-lg bg-slate-700 hover:bg-slate-600 text-white flex items-center justify-center text-xl transition-colors">›</button>
      </div>

      {/* =================== WIDOK KALENDARZ =================== */}
      {view === 'calendar' && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
          {/* Nagłówki dni tygodnia */}
          <div className="grid grid-cols-7 border-b border-slate-700">
            {DAYS_PL.map((d, i) => (
              <div key={d} className={`py-2 text-center text-xs font-bold ${i === 6 ? 'text-red-400' : 'text-slate-400'}`}>
                {d}
              </div>
            ))}
          </div>
          {/* Siatka dni */}
          <div className="grid grid-cols-7">
            {calendarCells.map((day, idx) => {
              if (!day) {
                return <div key={`empty-${idx}`} className="min-h-[110px] border-b border-r border-slate-700/50 bg-slate-900/20" />;
              }
              const dateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const dayWpisy = getWpisyForDay(dateStr);
              const offDay = isOffDay(viewYear, viewMonth, day);
              const isToday = day === today.getDate() && viewMonth === today.getMonth() && viewYear === today.getFullYear();
              const isFuture = new Date(viewYear, viewMonth, day) > today;
              const dateObj = new Date(viewYear, viewMonth, day);
              const redDate = isSunday(dateObj) || isPolishHoliday(dateObj);

              return (
                <div
                  key={dateStr}
                  className={`min-h-[110px] border-b border-r border-slate-700/50 p-1.5 flex flex-col gap-1 transition-colors relative group
                    ${isToday ? 'ring-2 ring-inset ring-blue-500 bg-blue-500/5' : ''}
                    ${!isFuture && !offDay ? 'hover:bg-slate-700/20' : ''}
                  `}
                >
                  {/* Numer dnia */}
                  <div className="flex items-start justify-between">
                    <span className={`text-xs font-bold w-6 h-6 flex items-center justify-center rounded-full
                      ${isToday ? 'bg-blue-500 text-white' : redDate ? 'text-red-400' : 'text-slate-300'}`}>
                      {day}
                    </span>
                    {/* Przycisk + wpis w dni robocze */}
                    {!isFuture && !offDay && (
                      <button
                        onClick={() => handleOpenAdd(dateStr)}
                        className="w-5 h-5 bg-blue-600/70 hover:bg-blue-600 text-white rounded text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Dodaj wpis pracy"
                      >+</button>
                    )}
                  </div>

                  {/* Dzień wolny – przekreślone X */}
                  {offDay && (
                    <div className="flex-1 flex items-center justify-center">
                      <svg viewBox="0 0 40 40" className="w-8 h-8 text-slate-600 opacity-40">
                        <line x1="4" y1="4" x2="36" y2="36" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/>
                        <line x1="36" y1="4" x2="4" y2="36" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/>
                      </svg>
                    </div>
                  )}

                  {/* Wpisy dnia */}
                  {dayWpisy.map(w => (
                    <div
                      key={w.id}
                      onClick={() => handleOpenEdit(w)}
                      className={`rounded px-1.5 py-1 text-xs cursor-pointer transition-opacity hover:opacity-80 ${
                        w.typWpisu === 'Praca'
                          ? 'bg-emerald-600/80 text-white border border-emerald-500/30'
                          : absenceBadgeColor[w.typAbsencji] || 'bg-slate-600/80 text-slate-200'
                      }`}
                    >
                      {w.typWpisu === 'Praca' ? (
                        <div>
                            {(() => {
                              const kwoty = calculateAkordAndHours(w);
                              return (
                                <>
                          <div className="font-semibold truncate text-[10px]" title={w.nazwaButelki}>
                            Zm.{w.zmiana} · {w.iloscWykonana} szt.
                          </div>
                            <div className="text-emerald-200 text-[10px]">{kwoty.suma.toFixed(2)} zł</div>
                                </>
                              );
                            })()}
                        </div>
                      ) : (
                        <div className="font-bold text-center text-[11px]">{w.typAbsencji}</div>
                      )}
                    </div>
                  ))}

                  {/* Przycisk "+" dla pustych dni roboczych */}
                  {!isFuture && !offDay && dayWpisy.length === 0 && (
                    <button
                      onClick={() => handleOpenAdd(dateStr)}
                      className="mt-auto text-slate-600 hover:text-slate-400 text-xs text-center hover:bg-slate-700/30 rounded py-0.5 transition-colors"
                    >
                      + wpis
                    </button>
                  )}

                  {/* Przycisk "+" absencji dla dni roboczych z wpisem (żeby można dodać absencję) */}
                  {!isFuture && !offDay && dayWpisy.length > 0 && dayWpisy.every(w => w.typWpisu === 'Praca') && (
                    <button
                      onClick={() => { setAbsenceData({ ...absenceData, data: dateStr }); setIsAbsenceModalOpen(true); setEditingWpis(null); }}
                      className="text-yellow-700 hover:text-yellow-500 text-[10px] text-center hover:bg-slate-700/20 rounded py-0.5 transition-colors"
                    >
                      + absencja
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =================== WIDOK TABELA =================== */}
      {view === 'table' && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-700/50">
                  <th className="px-3 py-3 text-left text-xs font-semibold text-slate-300">Data</th>
                  <th className="px-3 py-3 text-left text-xs font-semibold text-slate-300">Zmiana</th>
                  <th className="px-3 py-3 text-left text-xs font-semibold text-slate-300">Butelka / Absencja</th>
                  <th className="px-3 py-3 text-center text-xs font-semibold text-slate-300">Os.</th>
                  <th className="px-3 py-3 text-center text-xs font-semibold text-slate-300">Godz.</th>
                  <th className="px-3 py-3 text-right text-xs font-semibold text-slate-300">Ilość</th>
                  <th className="px-3 py-3 text-right text-xs font-semibold text-slate-300">Stawka</th>
                  <th className="px-3 py-3 text-right text-xs font-semibold text-slate-300">Akord</th>
                  <th className="px-3 py-3 text-right text-xs font-semibold text-slate-300">Godzinówka</th>
                  <th className="px-3 py-3 text-right text-xs font-semibold text-slate-300">Suma PLN</th>
                  <th className="px-3 py-3 text-center text-xs font-semibold text-slate-300">Akcje</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700">
                {sortedWpisy.length === 0 ? (
                  <tr><td colSpan={11} className="py-10 text-center text-slate-500">Brak wpisów w tym miesiącu.</td></tr>
                ) : sortedWpisy.map(wpis => {
                  const akord = wpis.typWpisu === 'Praca' ? wpis.iloscWykonana * wpis.stawka : 0;
                  const godzinowka = wpis.typWpisu === 'Praca' ? wpis.liczbaGodzin * (ustawienia?.kwotaNaGodzine || 0) : 0;
                  const finalSum = wpis.typWpisu === 'Praca' ? akord + godzinowka : 0;
                  const wpisDate = new Date(wpis.data);
                  const isRedDate = isSunday(wpisDate) || isPolishHoliday(wpisDate);
                  return (
                    <tr key={wpis.id} className={`hover:bg-slate-700/30 transition-colors ${
                      wpis.typWpisu === 'Praca' ? 'bg-emerald-900/10' : 'bg-slate-700/10'
                    }`}>
                      <td className={`px-3 py-2 text-sm font-medium ${isRedDate ? 'text-red-400' : 'text-white'}`}>
                        {new Date(wpis.data).toLocaleDateString('pl-PL', { weekday: 'short', day: 'numeric', month: 'short' })}
                      </td>
                      <td className="px-3 py-2">
                        {wpis.typWpisu === 'Praca' ? (
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                            wpis.zmiana === 'I' ? 'bg-emerald-500/20 text-emerald-400' :
                            wpis.zmiana === 'II' ? 'bg-blue-500/20 text-blue-400' :
                            'bg-purple-500/20 text-purple-400'
                          }`}>Zm.{wpis.zmiana}</span>
                        ) : (
                          <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${absenceBadgeColor[wpis.typAbsencji]}`}>
                            {wpis.typAbsencji}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-sm">
                        {wpis.typWpisu === 'Praca' ? (
                          <div>
                            <div className="text-white font-medium truncate max-w-[180px]">{wpis.nazwaButelki}</div>
                          </div>
                        ) : <span className="text-slate-400 italic">Absencja</span>}
                      </td>
                      <td className="px-3 py-2 text-slate-300 text-sm text-center">
                        {wpis.typWpisu === 'Praca' ? wpis.iloscOsob : '—'}
                      </td>
                      <td className="px-3 py-2 text-slate-300 text-sm text-center">{wpis.liczbaGodzin}h</td>
                      <td className="px-3 py-2 text-right">
                        {wpis.typWpisu === 'Praca' ? (
                          <span className="text-white font-semibold text-sm">{wpis.iloscWykonana.toLocaleString()}</span>
                        ) : <span className="text-slate-500">—</span>}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {wpis.typWpisu === 'Praca' ? (
                          <span className="text-slate-300 text-sm">{wpis.stawka.toFixed(4)}</span>
                        ) : <span className="text-slate-500">—</span>}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {wpis.typWpisu === 'Praca' ? (
                          <span className="text-yellow-300 text-sm">{akord.toFixed(2)} zł</span>
                        ) : <span className="text-slate-500">—</span>}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {wpis.typWpisu === 'Praca' ? (
                          <span className="text-blue-300 text-sm">{godzinowka.toFixed(2)} zł</span>
                        ) : <span className="text-slate-500">—</span>}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <span className={`font-bold text-sm ${finalSum === 0 ? 'text-slate-500' : 'text-emerald-400'}`}>
                          {finalSum.toFixed(2)} zł
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex items-center justify-center gap-1">
                          <button onClick={() => handleOpenEdit(wpis)} className="p-1 text-slate-400 hover:text-blue-400 rounded" title="Edytuj">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </button>
                          <button onClick={() => onDelete(wpis.id)} className="p-1 text-slate-400 hover:text-red-400 rounded" title="Usuń">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =================== MODAL PRACA =================== */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingWpis ? 'Edytuj wpis pracy' : 'Dodaj nowy wpis pracy'}>
        <form onSubmit={handleSubmitWork} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Data</label>
              <input type="date" value={formData.data}
                onChange={e => setFormData({ ...formData, data: e.target.value })}
                className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Zmiana</label>
              <select value={formData.zmiana}
                onChange={e => setFormData({ ...formData, zmiana: e.target.value as 'I'|'II'|'III' })}
                className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white" required>
                <option value="I">Zmiana I (06–14)</option>
                <option value="II">Zmiana II (14–22)</option>
                <option value="III">Zmiana III (22–06)</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Nazwa Butelki</label>
            {normy.length > 0 ? (
              <select value={formData.nazwaButelki} onChange={e => handleNormaChange(e.target.value)}
                className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white" required>
                <option value="">Wybierz butelkę...</option>
                {normy.map(n => <option key={n.id} value={n.nazwaButelki}>{n.nazwaButelki}</option>)}
              </select>
            ) : (
              <input type="text" value={formData.nazwaButelki}
                onChange={e => setFormData({ ...formData, nazwaButelki: e.target.value })}
                className="w-full px-3 py-2 bg-slate-700 text-white rounded-lg" required />
            )}
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Ilość Osób</label>
              <input type="number" value={formData.iloscOsob} onChange={e => handleOsobyChange(e.target.value)}
                className="w-full px-3 py-2 bg-slate-700 text-white rounded-lg" min="1" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Liczba Godzin</label>
              <input type="number" value={formData.liczbaGodzin}
                onChange={e => setFormData({ ...formData, liczbaGodzin: e.target.value })}
                className="w-full px-3 py-2 bg-slate-700 text-white rounded-lg" min="1" max="24" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Stawka (auto)</label>
              <input type="text" value={formData.stawka} readOnly
                className="w-full px-3 py-2 bg-slate-600/50 text-slate-300 rounded-lg cursor-not-allowed" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Ilość Wykonana (szt.)</label>
            <input type="number" value={formData.iloscWykonana}
              onChange={e => {
                const ilosc = e.target.value;
                const normaObj = normy.find(n => n.nazwaButelki === formData.nazwaButelki);
                let nowaStawka = formData.stawka;
                if (normaObj) {
                  const osoby = parseInt(formData.iloscOsob) || normaObj.iloscOsob;
                  const zrobiono = parseInt(ilosc) || 0;
                  nowaStawka = calculateStawka(normaObj.norma, osoby, zrobiono).toFixed(4);
                }
                setFormData({ ...formData, iloscWykonana: ilosc, stawka: nowaStawka });
              }}
              className="w-full px-3 py-2 bg-slate-700 text-white rounded-lg" min="1" required />
          </div>

          {/* Preview sumy */}
          {formData.iloscWykonana && formData.stawka && (
            <div className="bg-slate-900/80 rounded-lg p-3 text-sm border border-slate-600/50 space-y-1">
              <div className="flex justify-between text-slate-300">
                <span>🏭 Akord ({formData.iloscWykonana} szt. × {parseFloat(formData.stawka).toFixed(4)} zł):</span>
                <span className="text-yellow-300 font-medium">{previewAkord.toFixed(2)} zł</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>⏱ Godziny ({formData.liczbaGodzin}h × {ustawienia?.kwotaNaGodzine || 0} zł/h):</span>
                <span className="text-blue-300 font-medium">{previewGodziny.toFixed(2)} zł</span>
              </div>
              <div className="border-t border-slate-700 pt-2 flex justify-between font-bold">
                <span className="text-slate-300">💰 Razem:</span>
                <span className="text-emerald-400 text-base">{previewSuma.toFixed(2)} zł</span>
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors">Anuluj</button>
            <button type="submit" className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors">{editingWpis ? 'Zapisz zmiany' : 'Dodaj wpis'}</button>
          </div>
        </form>
      </Modal>

      {/* =================== MODAL ABSENCJA =================== */}
      <Modal isOpen={isAbsenceModalOpen} onClose={() => setIsAbsenceModalOpen(false)} title={editingWpis ? 'Edytuj Absencję' : 'Dodaj Absencję'}>
        <form onSubmit={handleSubmitAbsence} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Data</label>
              <input type="date" value={absenceData.data}
                onChange={e => setAbsenceData({ ...absenceData, data: e.target.value })}
                className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Typ absencji</label>
              <select value={absenceData.typAbsencji}
                onChange={e => setAbsenceData({ ...absenceData, typAbsencji: e.target.value as 'DWD'|'UW'|'UŹ'|'L4' })}
                className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white" required>
                <option value="DWD">DWD – Dzień Wolny do Odbioru</option>
                <option value="UW">UW – Urlop Wypoczynkowy</option>
                <option value="UŹ">UŹ – Urlop na Żądanie</option>
                <option value="L4">L4 – Zwolnienie Lekarskie</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Liczba Godzin</label>
            <input type="number" value={absenceData.liczbaGodzin}
              onChange={e => setAbsenceData({ ...absenceData, liczbaGodzin: e.target.value })}
              className="w-full px-3 py-2 bg-slate-700 text-white rounded-lg" min="1" max="24" required />
          </div>
          <div className="bg-slate-900/60 rounded-lg p-3 text-xs text-slate-400 border border-slate-700">
            <strong className="text-slate-300">ℹ️ Informacja:</strong>
            <ul className="mt-1 space-y-0.5 ml-2">
              <li>• Absencja może być wpisana tylko w <strong className="text-white">dni robocze</strong> Twojej brygady</li>
              <li>• DWD i urlop mają <strong className="text-white">0.00 zł</strong> w bieżącym wpisie</li>
              <li>• Niewykorzystane DWD wypłacane przy generowaniu PDF</li>
            </ul>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setIsAbsenceModalOpen(false)} className="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors">Anuluj</button>
            <button type="submit" className="flex-1 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-medium transition-colors">{editingWpis ? 'Zapisz' : 'Dodaj absencję'}</button>
          </div>
        </form>
      </Modal>

      {/* =================== ALERT =================== */}
      {alertMsg && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center z-[100] p-4" onClick={() => setAlertMsg(null)}>
          <div className="bg-slate-800 rounded-xl p-6 w-full max-w-sm border border-red-500 shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-red-500/20 text-red-500 mx-auto mb-4">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-white text-center mb-2">Uwaga</h3>
            <p className="text-slate-300 text-center mb-6">{alertMsg}</p>
            <button onClick={() => setAlertMsg(null)} className="w-full py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors">
              Zrozumiałem
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
