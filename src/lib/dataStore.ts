// Data store for managing uploaded healthcare data

export interface PatientRecord {
  dia: string;
  nome: string;
  sexo: string;
  idade: number;
  dataDeNascimento: string;
  convenio: string;
  registro: string;
  procedimento: string;
  tempoDeFiltro: number | null;
  completou: string;
  complicacao: string;
  acesso: string;
  sitio: string;
  diagnosticoNefrologico: string;
  diagnosticoClinico: string;
}

class DataStore {
  private data: PatientRecord[] = [];
  private listeners: ((data: PatientRecord[]) => void)[] = [];

  setData(newData: PatientRecord[]) {
    this.data = newData;
    this.notifyListeners();
  }

  getData(): PatientRecord[] {
    return this.data;
  }

  subscribe(listener: (data: PatientRecord[]) => void) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  private notifyListeners() {
    this.listeners.forEach(listener => listener(this.data));
  }
}

export const dataStore = new DataStore();
