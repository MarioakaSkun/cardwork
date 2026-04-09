// Typy danych dla aplikacji

export interface Norma {
  id: string;
  nazwaButelki: string;
  norma: number;
  iloscOsob: number;
  stawka: number;
}

export type WpisKartyPracy = WpisPracy | WpisAbsencji;

export interface WpisPracy {
  id: string;
  data: string;
  typWpisu: 'Praca';
  zmiana: 'I' | 'II' | 'III';
  nazwaButelki: string;
  iloscOsob: number;
  iloscWykonana: number;
  stawka: number;
  liczbaGodzin: number;
  dodatekNocny?: number;
  sumaPLN: number;
}

export interface WpisAbsencji {
  id: string;
  data: string;
  typWpisu: 'Absencja';
  typAbsencji: 'DWD' | 'UW' | 'UŹ' | 'L4';
  liczbaGodzin: number;
  sumaPLN: number;
}

export type NowyWpisKartyPracy = Omit<WpisPracy, 'id' | 'sumaPLN' | 'dodatekNocny'> | Omit<WpisAbsencji, 'id' | 'sumaPLN'>;

export interface Ustawienia {
  stanowisko: 'Operator';
  kwotaNaGodzine: number;
  liczbaDniUrlopu: number;
  brygada?: 'S1' | 'S2' | 'S3' | 'S4';
}

export interface AppState {
  normy: Norma[];
  wpisyKartyPracy: WpisKartyPracy[];
  ustawienia?: Ustawienia;
}
