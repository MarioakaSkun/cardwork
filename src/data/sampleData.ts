import { Norma, WpisKartyPracy } from '../types';
import { calculateStawka } from '../utils/calculations';

const generateNorma = (id: string, nazwaButelki: string, norma: number, iloscOsob: number): Norma => ({
  id,
  nazwaButelki,
  norma,
  iloscOsob,
  stawka: calculateStawka(norma, iloscOsob)
});

export const sampleNormy: Norma[] = [
  generateNorma('1', 'Butelka 0.5L Standard', 1000, 2),
  generateNorma('2', 'Butelka 1L Premium', 800, 2),
  generateNorma('3', 'Butelka 0.33L Mini', 1500, 1),
  generateNorma('4', 'Butelka 2L Rodzinna', 500, 3),
  generateNorma('5', 'Butelka Specjalna 629', 629, 4), // Added to show the specific example from the user
];

const generateWpis = (id: string, data: string, zmiana: 'I' | 'II' | 'III', normaObj: Norma, iloscOsob: number, iloscWykonana: number): WpisKartyPracy => {
  const stawka = calculateStawka(normaObj.norma, iloscOsob);
  return {
    id,
    data,
    typWpisu: 'Praca',
    liczbaGodzin: 8,
    zmiana,
    nazwaButelki: normaObj.nazwaButelki,
    iloscOsob,
    iloscWykonana,
    stawka,
    sumaPLN: Number((iloscWykonana * stawka).toFixed(2))
  };
};

export const sampleWpisy: WpisKartyPracy[] = [
  generateWpis('1', '2024-01-15', 'I', sampleNormy[0], 2, 1050),
  generateWpis('2', '2024-01-15', 'II', sampleNormy[1], 2, 820),
  generateWpis('3', '2024-01-16', 'I', sampleNormy[2], 1, 1600),
  generateWpis('4', '2024-01-16', 'II', sampleNormy[3], 3, 520),
  generateWpis('5', '2024-01-17', 'I', sampleNormy[0], 2, 980),
  generateWpis('6', '2024-01-17', 'III', sampleNormy[4], 4, 650), // Using the new example
  generateWpis('7', '2024-01-18', 'I', sampleNormy[1], 2, 850),
  generateWpis('8', '2024-01-18', 'II', sampleNormy[0], 2, 1100),
  generateWpis('9', '2024-01-19', 'I', sampleNormy[2], 1, 1450),
  generateWpis('10', '2024-01-19', 'II', sampleNormy[3], 3, 480),
];
