/**
 * Formatadores de Números
 * 
 * Funções para formatação de números no padrão brasileiro (vírgula como separador decimal)
 */

/**
 * Formata número com vírgula como separador decimal
 * @param value - Número a ser formatado
 * @param decimals - Número de casas decimais (padrão: 1)
 * @returns String formatada com vírgula
 */
export function formatNumber(value: number | string, decimals: number = 1): string {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  
  if (isNaN(num)) return '0';
  
  return num.toFixed(decimals).replace('.', ',');
}

/**
 * Formata porcentagem com vírgula
 * @param value - Valor da porcentagem
 * @param decimals - Número de casas decimais (padrão: 1)
 * @returns String formatada com % e vírgula
 */
export function formatPercentage(value: number, decimals: number = 1): string {
  return `${formatNumber(value, decimals)}%`;
}

/**
 * Formata número inteiro (sem decimais)
 * @param value - Número a ser formatado
 * @returns String do número inteiro
 */
export function formatInteger(value: number): string {
  return Math.round(value).toString();
}

/**
 * Formata idade
 * @param value - Idade em anos
 * @returns String formatada com "anos"
 */
export function formatAge(value: number): string {
  if (isNaN(value)) return 'N/A';
  return `${formatNumber(value, 1)} anos`;
}

/**
 * Formata tempo em horas
 * @param value - Tempo em horas
 * @returns String formatada com "h"
 */
export function formatHours(value: number): string {
  if (isNaN(value) || value === 0) return '0h';
  return `${formatNumber(value, 1)}h`;
}
