import { WpisKartyPracy, Ustawienia } from '../types';
import { DwdMiesiac } from '../types/dwd';

const roundTo4 = (value: number): number => {
  return Math.round(value * 10000) / 10000;
};

export function calculateStawka(norma: number, osoby: number, iloscWykonana?: number): number {
  if (!norma || norma <= 0) return 0;

  // Nowa baza: stawka liczona od 90% normy.
  const normaBazowa = Math.max(1, norma * 0.9);

  let baseX = normaBazowa / 100;
  if (normaBazowa < 100) {
    baseX = 1;
  } else if (normaBazowa > 5500) {
    baseX = 54;
  }

  const baseFloor = Math.floor(baseX);
  const numerator = 100 + (baseFloor * 0.37) - (osoby * 2.5);
  const result = numerator / normaBazowa;

  const baseRate = roundTo4(result);

  // Bonus po wykonaniu minimum 90% normy: (stawka_90 * norma + 20) / norma.
  if (iloscWykonana !== undefined && iloscWykonana >= norma * 0.9) {
    return roundTo4(baseRate + (20 / norma));
  }

  return baseRate;
}

export const calculateUnusedDwdPayout = (
  wpisy: WpisKartyPracy[],
  dwdMiesiace: DwdMiesiac[],
  ustawienia?: Ustawienia
): number => {
  if (!ustawienia?.kwotaNaGodzine) return 0;
  
  let totalPayout = 0;
  const today = new Date();
  // Zrównaj do północy dla precyzyjnych kalkulacji
  today.setHours(0, 0, 0, 0);

  const currentYear = today.getFullYear();

  // Liczymy dla każdego miesiąca (od 1 do 12)
  for (let monthId = 1; monthId <= 12; monthId++) {
    // ostatni dzień danego miesiąca: 0-dzień następnego miesiąca to ostatni dzień obecnego
    const lastDayOfMonth = new Date(currentYear, monthId, 0);

    // Czy już minął lub jest ostatni dzień tego miesiąca?
    if (today >= lastDayOfMonth) {
      const monthConfig = dwdMiesiace.find(m => m.id === monthId);
      const allowedDwd = monthConfig ? parseInt(monthConfig.liczbaDWD) || 0 : 0;
      
      const usedDwd = wpisy.filter(w => {
        if (w.typWpisu !== 'Absencja' || w.typAbsencji !== 'DWD') return false;
        const entryDate = new Date(w.data);
        return entryDate.getMonth() + 1 === monthId && entryDate.getFullYear() === currentYear;
      }).length;

      const unused = Math.max(0, allowedDwd - usedDwd);
      if (unused > 0) {
        totalPayout += unused * 8 * ustawienia.kwotaNaGodzine;
      }
    }
  }

  return totalPayout;
};
