export interface DwdMiesiac {
  id: number;
  nazwa: string;
  godziny: number;
  dni: number;
  liczbaDWD: string;
}

export interface DwdRoczny {
  rok: number;
  miesiace: DwdMiesiacRoczny[];
}

export interface DwdMiesiacRoczny {
  id: number;       // 1-12
  nazwa: string;
  godziny: number;
  dni: number;
  s1: number;
  s2: number;
  s3: number;
  s4: number;
}
