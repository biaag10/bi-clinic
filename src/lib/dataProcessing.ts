/**
 * Data Processing Module
 * 
 * Este módulo contém todas as funções de processamento e tratamento de dados
 * da planilha de produtividade de nefrologia.
 * 
 * Regras de Negócio:
 * 1. Contagem de Registros: conta TODOS os registros
 * 2. Contagem de Convênios: conta apenas registros com convênio não-nulo
 * 3. Contagem de Procedimentos: conta apenas procedimentos válidos (exclui '-' e nulos)
 * 4. Normalização: unifica variações mantendo acentuação original
 */

import { PatientRecord } from './dataStore';

// ============================================================================
// CONSTANTES
// ============================================================================

/**
 * Mapeamento de convênios com variações para normalização
 */
const CONVENIO_NORMALIZATION_MAP: Record<string, string> = {
  'petrobras': 'Petrobrás',
  'petrobrás': 'Petrobrás',
  'sulamerica': 'Sulamérica',
  'sulamérica': 'Sulamérica',
  'unimed': 'Unimed',
  'geap': 'GEAP',
  'geap saude': 'GEAP',
  'geap saúde': 'GEAP',
};

/**
 * Mapeamento de nomes com variações conhecidas
 */
const NAME_NORMALIZATION_MAP: Record<string, string> = {
  // Variações com/sem acento
  'gildasio barreto santos': 'Gildásio Barreto Santos',
  'gildásio barreto santos': 'Gildásio Barreto Santos',
  'silvana de oliveira basrbosa': 'Silvana de Oliveira Barbosa',
  'silvana de oliveira barbosa': 'Silvana de Oliveira Barbosa',
  'aexon francisco serpa': 'Alexon Francisco Serpa',
  'alexon francisco serpa': 'Alexon Francisco Serpa',
  'marcos antônio medrado': 'Marcos Antônio Medrado',
  'marcus antonio medrado vasconceos': 'Marcos Antônio Medrado',
};

/**
 * Lista de valores que representam "sem procedimento"
 */
const EMPTY_PROCEDURE_VALUES = ['-', ' -', '  -', '   -', '    -', '     -', '      -', '       -', '        -'];

// ============================================================================
// FUNÇÕES DE NORMALIZAÇÃO
// ============================================================================

/**
 * Normaliza texto removendo espaços extras, mas mantendo acentuação
 * @param text - Texto a ser normalizado
 * @returns Texto normalizado
 */
export function normalizeText(text: string | null | undefined): string {
  if (!text) return '';
  
  // Remove espaços extras no início e fim
  let normalized = text.toString().trim();
  
  // Remove múltiplos espaços internos
  normalized = normalized.replace(/\s+/g, ' ');
  
  return normalized;
}

/**
 * Normaliza nome de convênio, unificando variações
 * @param convenio - Nome do convênio
 * @returns Convênio normalizado
 */
export function normalizeConvenio(convenio: string | null | undefined): string {
  if (!convenio) return '';
  
  const normalized = normalizeText(convenio);
  const lowerCase = normalized.toLowerCase();
  
  // Verifica se existe um mapeamento para este convênio
  if (CONVENIO_NORMALIZATION_MAP[lowerCase]) {
    return CONVENIO_NORMALIZATION_MAP[lowerCase];
  }
  
  return normalized;
}

/**
 * Normaliza nome de paciente, unificando variações conhecidas
 * @param name - Nome do paciente
 * @returns Nome normalizado
 */
export function normalizeName(name: string | null | undefined): string {
  if (!name) return '';
  
  const normalized = normalizeText(name);
  const lowerCase = normalized.toLowerCase();
  
  // Verifica se existe um mapeamento para este nome
  if (NAME_NORMALIZATION_MAP[lowerCase]) {
    return NAME_NORMALIZATION_MAP[lowerCase];
  }
  
  return normalized;
}

/**
 * Normaliza procedimento, removendo espaços extras
 * @param procedure - Nome do procedimento
 * @returns Procedimento normalizado
 */
export function normalizeProcedure(procedure: string | null | undefined): string {
  if (!procedure) return '';
  
  return normalizeText(procedure);
}

/**
 * Verifica se um procedimento é válido (não é '-' ou vazio)
 * @param procedure - Procedimento a verificar
 * @returns true se o procedimento é válido
 */
export function isValidProcedure(procedure: string | null | undefined): boolean {
  if (!procedure) return false;
  
  const normalized = normalizeProcedure(procedure);
  
  // Verifica se é um dos valores vazios conhecidos
  return !EMPTY_PROCEDURE_VALUES.includes(normalized);
}

// ============================================================================
// FUNÇÕES DE PARSING
// ============================================================================

/**
 * Faz parse de uma data em diversos formatos
 * @param dateValue - Valor da data (string, número ou Date)
 * @returns Objeto Date ou null se inválido
 */
export function parseDate(dateValue: any): Date | null {
  if (!dateValue) return null;
  
  // Se já é um Date
  if (dateValue instanceof Date) {
    return isNaN(dateValue.getTime()) ? null : dateValue;
  }
  
  // Se é uma string
  if (typeof dateValue === 'string') {
    const parsed = new Date(dateValue);
    return isNaN(parsed.getTime()) ? null : parsed;
  }
  
  // Se é um número (Excel serial date)
  if (typeof dateValue === 'number') {
    // Excel date serial: days since 1900-01-01
    const excelEpoch = new Date(1900, 0, 1);
    const parsed = new Date(excelEpoch.getTime() + (dateValue - 2) * 24 * 60 * 60 * 1000);
    return isNaN(parsed.getTime()) ? null : parsed;
  }
  
  return null;
}

/**
 * Obtém o número da semana do mês (1-5)
 * @param date - Data
 * @returns Número da semana (1-5)
 */
export function getWeekOfMonth(date: Date): number {
  const day = date.getDate();
  return Math.ceil(day / 7);
}

// ============================================================================
// FUNÇÕES DE FILTRAGEM
// ============================================================================

/**
 * Filtra registros por intervalo de datas
 * @param records - Lista de registros
 * @param year - Ano (opcional)
 * @param month - Mês 0-11 (opcional)
 * @param week - Semana 1-5 (opcional)
 * @returns Registros filtrados
 */
export function filterByDateRange(
  records: PatientRecord[],
  year?: number,
  month?: number,
  week?: number
): PatientRecord[] {
  return records.filter(record => {
    const date = parseDate(record.dia);
    if (!date) return false;
    
    // Filtro de ano
    if (year !== undefined && date.getFullYear() !== year) {
      return false;
    }
    
    // Filtro de mês (0-11)
    if (month !== undefined && date.getMonth() !== month) {
      return false;
    }
    
    // Filtro de semana (1-5)
    if (week !== undefined && getWeekOfMonth(date) !== week) {
      return false;
    }
    
    return true;
  });
}

// ============================================================================
// FUNÇÕES DE AGREGAÇÃO
// ============================================================================

/**
 * Obtém valores únicos de um array, ignorando valores vazios
 * @param values - Array de valores
 * @returns Array de valores únicos
 */
export function getUniqueValues(values: (string | null | undefined)[]): string[] {
  const unique = new Set<string>();
  
  values.forEach(value => {
    if (value) {
      const normalized = normalizeText(value);
      if (normalized) {
        unique.add(normalized);
      }
    }
  });
  
  return Array.from(unique).sort();
}

/**
 * Obtém pacientes ativos (com nome não-vazio)
 * @param records - Lista de registros
 * @returns Registros de pacientes ativos
 */
export function getActivePatients(records: PatientRecord[]): PatientRecord[] {
  return records.filter(record => {
    const name = normalizeName(record.nome);
    return name.length > 0;
  });
}

/**
 * Obtém registros com convênio válido
 * @param records - Lista de registros
 * @returns Registros com convênio
 */
export function getRecordsWithConvenio(records: PatientRecord[]): PatientRecord[] {
  return records.filter(record => {
    const convenio = normalizeConvenio(record.convenio);
    return convenio.length > 0;
  });
}

/**
 * Obtém registros com procedimento válido
 * @param records - Lista de registros
 * @returns Registros com procedimento válido
 */
export function getRecordsWithValidProcedure(records: PatientRecord[]): PatientRecord[] {
  return records.filter(record => {
    return isValidProcedure(record.procedimento);
  });
}

/**
 * Conta pacientes únicos
 * @param records - Lista de registros
 * @returns Número de pacientes únicos
 */
export function countUniquePatients(records: PatientRecord[]): number {
  const uniqueNames = new Set<string>();
  
  records.forEach(record => {
    const name = normalizeName(record.nome);
    if (name) {
      uniqueNames.add(name);
    }
  });
  
  return uniqueNames.size;
}

/**
 * Conta convênios únicos
 * @param records - Lista de registros
 * @returns Número de convênios únicos
 */
export function countUniqueConvenios(records: PatientRecord[]): number {
  const uniqueConvenios = new Set<string>();
  
  records.forEach(record => {
    const convenio = normalizeConvenio(record.convenio);
    if (convenio) {
      uniqueConvenios.add(convenio);
    }
  });
  
  return uniqueConvenios.size;
}

/**
 * Obtém anos disponíveis nos registros
 * @param records - Lista de registros
 * @returns Array de anos únicos ordenados
 */
export function getAvailableYears(records: PatientRecord[]): number[] {
  const years = new Set<number>();
  
  records.forEach(record => {
    const date = parseDate(record.dia);
    if (date) {
      years.add(date.getFullYear());
    }
  });
  
  return Array.from(years).sort((a, b) => a - b);
}

// ============================================================================
// FUNÇÕES DE PROCESSAMENTO DE PLANILHA
// ============================================================================

/**
 * Processa registros brutos da planilha, aplicando todas as normalizações
 * @param rawRecords - Registros brutos
 * @returns Registros processados
 */
export function processRecords(rawRecords: any[]): PatientRecord[] {
  return rawRecords.map(raw => {
    // Processar idade: converter para número, garantindo que seja válido
    let idade = 0;
    const idadeRaw = raw.Idade || raw.idade;
    if (idadeRaw !== null && idadeRaw !== undefined && idadeRaw !== '') {
      const idadeNum = typeof idadeRaw === 'number' ? idadeRaw : parseFloat(String(idadeRaw));
      if (!isNaN(idadeNum)) {
        idade = Math.round(idadeNum);
      }
    }
    
    return {
    dia: raw.Dia || raw.dia,
    nome: normalizeName(raw.Nome || raw.nome),
    sexo: normalizeText(raw.Sexo || raw.sexo),
    idade: idade,
    dataDeNascimento: raw['Data de Nascimento'] || raw.dataDeNascimento,
    convenio: normalizeConvenio(raw['Convênio'] || raw.convenio),
    registro: raw.Registro || raw.registro,
    procedimento: normalizeProcedure(raw.Procedimento || raw.procedimento),
    tempoDeFiltro: raw['Tempo de Filtro'] || raw.tempoDeFiltro,
    completou: raw.Completou || raw.completou,
    complicacao: normalizeText(raw['Complicação'] || raw.complicacao),
    acesso: normalizeText(raw.Acesso || raw.acesso),
    sitio: normalizeText(raw['Sítio'] || raw.sitio),
    diagnosticoNefrologico: normalizeText(raw['Diagnóstico Nefrológico'] || raw.diagnosticoNefrologico),
    diagnosticoClinico: normalizeText(raw['Diagnóstico Clínico'] || raw.diagnosticoClinico),
  };
  });
}
