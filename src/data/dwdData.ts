import { DwdMiesiac, DwdRoczny } from '../types/dwd';

export const defaultDwdMiesiace: DwdMiesiac[] = [
  { id: 1,  nazwa: 'Styczeń',    godziny: 160, dni: 20, liczbaDWD: '1' },
  { id: 2,  nazwa: 'Luty',       godziny: 160, dni: 20, liczbaDWD: '1' },
  { id: 3,  nazwa: 'Marzec',     godziny: 176, dni: 22, liczbaDWD: '1' },
  { id: 4,  nazwa: 'Kwiecień',   godziny: 168, dni: 21, liczbaDWD: '2' },
  { id: 5,  nazwa: 'Maj',        godziny: 160, dni: 20, liczbaDWD: '1' },
  { id: 6,  nazwa: 'Czerwiec',   godziny: 168, dni: 21, liczbaDWD: '1' },
  { id: 7,  nazwa: 'Lipiec',     godziny: 184, dni: 23, liczbaDWD: '1' },
  { id: 8,  nazwa: 'Sierpień',   godziny: 160, dni: 20, liczbaDWD: '1' },
  { id: 9,  nazwa: 'Wrzesień',   godziny: 176, dni: 22, liczbaDWD: '1' },
  { id: 10, nazwa: 'Październik',godziny: 176, dni: 22, liczbaDWD: '1' },
  { id: 11, nazwa: 'Listopad',   godziny: 160, dni: 20, liczbaDWD: '1' },
  { id: 12, nazwa: 'Grudzień',   godziny: 168, dni: 21, liczbaDWD: '1' },
];

export const calculateDodatekNocny = (godziny: number): number => {
  const stawkaGodzinowa = 4806 / godziny;
  const dodatek = stawkaGodzinowa * 0.20;
  return Number(dodatek.toFixed(2));
};

// ======= DANE DWD DLA 2026 =======
// Źródło: screenshot użytkownika
export const dwdDane2026: DwdRoczny = {
  rok: 2026,
  miesiace: [
    { id: 1,  nazwa: 'Styczeń',     godziny: 160, dni: 20, s1: 3, s2: 4, s3: 3, s4: 3 },
    { id: 2,  nazwa: 'Luty',        godziny: 160, dni: 20, s1: 0, s2: 1, s3: 2, s4: 1 },
    { id: 3,  nazwa: 'Marzec',      godziny: 176, dni: 22, s1: 1, s2: 1, s3: 1, s4: 2 },
    { id: 4,  nazwa: 'Kwiecień',    godziny: 168, dni: 21, s1: 3, s2: 1, s3: 1, s4: 1 },
    { id: 5,  nazwa: 'Maj',         godziny: 160, dni: 20, s1: 3, s2: 4, s3: 3, s4: 3 },
    { id: 6,  nazwa: 'Czerwiec',    godziny: 168, dni: 21, s1: 1, s2: 2, s3: 2, s4: 1 },
    { id: 7,  nazwa: 'Lipiec',      godziny: 184, dni: 23, s1: 0, s2: 0, s3: 1, s4: 0 },
    { id: 8,  nazwa: 'Sierpień',    godziny: 160, dni: 20, s1: 3, s2: 3, s3: 3, s4: 4 },
    { id: 9,  nazwa: 'Wrzesień',    godziny: 176, dni: 22, s1: 1, s2: 0, s3: 0, s4: 1 },
    { id: 10, nazwa: 'Październik', godziny: 176, dni: 22, s1: 2, s2: 1, s3: 1, s4: 1 },
    { id: 11, nazwa: 'Listopad',    godziny: 160, dni: 20, s1: 2, s2: 4, s3: 2, s4: 2 },
    { id: 12, nazwa: 'Grudzień',    godziny: 160, dni: 20, s1: 3, s2: 3, s3: 4, s4: 3 },
  ]
};

// ======= DANE DWD DLA 2027 =======
// Źródło: screenshot użytkownika
export const dwdDane2027: DwdRoczny = {
  rok: 2027,
  miesiace: [
    { id: 1,  nazwa: 'Styczeń',     godziny: 152, dni: 19, s1: 4, s2: 4, s3: 5, s4: 4 },
    { id: 2,  nazwa: 'Luty',        godziny: 160, dni: 20, s1: 2, s2: 0, s3: 0, s4: 2 },
    { id: 3,  nazwa: 'Marzec',      godziny: 176, dni: 22, s1: 1, s2: 2, s3: 1, s4: 1 },
    { id: 4,  nazwa: 'Kwiecień',    godziny: 176, dni: 22, s1: 0, s2: 1, s3: 1, s4: 0 },
    { id: 5,  nazwa: 'Maj',         godziny: 144, dni: 18, s1: 5, s2: 5, s3: 6, s4: 5 },
    { id: 6,  nazwa: 'Czerwiec',    godziny: 176, dni: 22, s1: 0, s2: 0, s3: 0, s4: 2 },
    { id: 7,  nazwa: 'Lipiec',      godziny: 176, dni: 22, s1: 2, s2: 1, s3: 1, s4: 1 },
    { id: 8,  nazwa: 'Sierpień',    godziny: 176, dni: 22, s1: 2, s2: 1, s3: 1, s4: 1 },
    { id: 9,  nazwa: 'Wrzesień',    godziny: 176, dni: 22, s1: 0, s2: 2, s3: 0, s4: 0 },
    { id: 10, nazwa: 'Październik', godziny: 168, dni: 21, s1: 2, s2: 2, s3: 3, s4: 2 },
    { id: 11, nazwa: 'Listopad',    godziny: 160, dni: 20, s1: 2, s2: 2, s3: 3, s4: 3 },
    { id: 12, nazwa: 'Grudzień',    godziny: 168, dni: 21, s1: 2, s2: 2, s3: 2, s4: 3 },
  ]
};

export const getDwdForYear = (rok: number): DwdRoczny | null => {
  if (rok === 2026) return dwdDane2026;
  if (rok === 2027) return dwdDane2027;
  return null;
};
