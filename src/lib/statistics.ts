/**
 * Funções de Estatísticas
 * 
 * Cálculos estatísticos para os dados de saúde
 */

import { PatientRecord } from './dataStore';

/**
 * Calcula a idade média dos registros
 * @param records - Lista de registros de pacientes
 * @returns Idade média ou 0 se não houver idades válidas
 */
export function calculateAverageAge(records: PatientRecord[]): number {
  // Filtra apenas idades válidas (número > 0)
  const validAges = records
    .map(r => r.idade)
    .filter(age => typeof age === 'number' && age > 0 && !isNaN(age));
  
  if (validAges.length === 0) return 0;
  
  const sum = validAges.reduce((acc, age) => acc + age, 0);
  return sum / validAges.length;
}

/**
 * Calcula a média de atendimentos por paciente
 * @param totalAtendimentos - Total de atendimentos
 * @param totalPacientes - Total de pacientes únicos
 * @returns Média de atendimentos por paciente
 */
export function calculateAverageAttendances(
  totalAtendimentos: number,
  totalPacientes: number
): number {
  if (totalPacientes === 0) return 0;
  return totalAtendimentos / totalPacientes;
}

/**
 * Calcula a média de tempo de filtro
 * @param records - Lista de registros de pacientes
 * @returns Média de tempo de filtro em horas ou 0
 */
export function calculateAverageFilterTime(records: PatientRecord[]): number {
  const validTimes = records
    .map(r => r.tempoDeFiltro)
    .filter((t): t is number => t !== null && t > 0 && !isNaN(t));
  
  if (validTimes.length === 0) return 0;
  
  const sum = validTimes.reduce((acc, time) => acc + time, 0);
  return sum / validTimes.length;
}

/**
 * Calcula a distribuição percentual
 * @param counts - Objeto com contagens por categoria
 * @returns Objeto com percentuais por categoria
 */
export function calculatePercentageDistribution(
  counts: Record<string, number>
): Record<string, number> {
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
  
  if (total === 0) return {};
  
  const percentages: Record<string, number> = {};
  for (const [key, count] of Object.entries(counts)) {
    percentages[key] = (count / total) * 100;
  }
  
  return percentages;
}
