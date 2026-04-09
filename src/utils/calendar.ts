// Calendar helpers shared by Karta Pracy and Absencje.
export function getEasterDate(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

export function isPolishHoliday(date: Date): boolean {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();

  const fixed = [
    '01-01', // Nowy Rok
    '01-06', // Trzech Krol
    '05-01', // Swieto Pracy
    '05-03', // Swieto Konstytucji 3 Maja
    '08-15', // Wniebowziecie NMP
    '11-01', // Wszystkich Swietych
    '11-11', // Narodowe Swieto Niepodleglosci
    '12-25', // Boze Narodzenie
    '12-26', // Drugi dzien Bozego Narodzenia
  ];

  const key = `${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  if (fixed.includes(key)) {
    return true;
  }

  const easter = getEasterDate(y);
  const easterMonday = new Date(easter);
  easterMonday.setDate(easter.getDate() + 1);
  const pentecost = new Date(easter);
  pentecost.setDate(easter.getDate() + 49);
  const corpusChristi = new Date(easter);
  corpusChristi.setDate(easter.getDate() + 60);

  const toIsoDay = (x: Date) => `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`;
  const todayIso = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

  return [easter, easterMonday, pentecost, corpusChristi].some((h) => toIsoDay(h) === todayIso);
}

export function isSunday(date: Date): boolean {
  return date.getDay() === 0;
}