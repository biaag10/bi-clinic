import { useState, useEffect } from 'react';
import { Layout } from '@/components/Layout';
import { MetricCard } from '@/components/MetricCard';
import { DateFilter } from '@/components/DateFilter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, Activity, TrendingUp, CreditCard } from 'lucide-react';
import { dataStore, PatientRecord } from '@/lib/dataStore';
import {
  filterByDateRange,
  getActivePatients,
  getRecordsWithConvenio,
  getRecordsWithValidProcedure,
  countUniquePatients,
  countUniqueConvenios,
  getAvailableYears,
  normalizeProcedure,
  isValidProcedure,
} from '@/lib/dataProcessing';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const Dashboard = () => {
  const [data, setData] = useState<PatientRecord[]>([]);
  const [year, setYear] = useState<number | undefined>();
  const [month, setMonth] = useState<number | undefined>();
  const [week, setWeek] = useState<number | undefined>();

  useEffect(() => {
    setData(dataStore.getData());
    const unsubscribe = dataStore.subscribe((newData) => {
      setData(newData);
    });
    return unsubscribe;
  }, []);

  // Aplica o filtro (month já vem no formato correto 0-11 do DateFilter)
  const filteredData = filterByDateRange(data, year, month, week);

  // ============================================================================
  // CÁLCULO DAS MÉTRICAS
  // ============================================================================

  // Total de Atendimentos: conta TODOS os registros filtrados
  const totalAtendimentos = filteredData.length;

  // Pacientes Únicos: conta pacientes distintos
  const pacientesUnicos = countUniquePatients(filteredData);

  // Registros com Convênio: conta apenas registros com convênio não-vazio
  const recordsWithConvenio = getRecordsWithConvenio(filteredData);
  const contagemConvenio = recordsWithConvenio.length;

  // Registros com Procedimento Válido: conta apenas procedimentos válidos (não '-')
  const recordsWithProcedure = getRecordsWithValidProcedure(filteredData);
  const contagemProcedimento = recordsWithProcedure.length;

  // Convênios Únicos
  const conveniosUnicos = countUniqueConvenios(filteredData);

  // ============================================================================
  // DISTRIBUIÇÃO DE PROCEDIMENTOS
  // ============================================================================

  const procedureCounts = filteredData.reduce((acc, record) => {
    const proc = normalizeProcedure(record.procedimento);
    
    // Separa procedimentos válidos de "sem procedimento"
    const displayName = isValidProcedure(record.procedimento) ? proc : 'Sem Procedimento';
    
    acc[displayName] = (acc[displayName] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  // Top 5 procedimentos (excluindo "Sem Procedimento")
  const top5Procedures = Object.entries(procedureCounts)
    .filter(([name]) => name !== 'Sem Procedimento')
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([name, count]) => ({ name, count }));

  // ============================================================================
  // PACIENTES ATIVOS
  // ============================================================================

  const activePatients = getActivePatients(filteredData);
  const numActivePatients = countUniquePatients(activePatients);

  // ============================================================================
  // ANOS DISPONÍVEIS
  // ============================================================================

  const availableYears = getAvailableYears(data);

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">
            Visão geral dos atendimentos e procedimentos
          </p>
        </div>

        {/* Filtros de Data */}
        <Card>
          <CardHeader>
            <CardTitle>Filtros</CardTitle>
          </CardHeader>
          <CardContent>
            <DateFilter
              year={year}
              month={month}
              week={week}
              availableYears={availableYears}
              onYearChange={setYear}
              onMonthChange={setMonth}
              onWeekChange={setWeek}
            />
          </CardContent>
        </Card>

        {/* Métricas Principais */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            title="Total de Atendimentos"
            value={totalAtendimentos}
            icon={Activity}
            description="Todos os registros no período"
          />
          <MetricCard
            title="Pacientes Únicos"
            value={pacientesUnicos}
            icon={Users}
            description="Pacientes distintos atendidos"
          />
          <MetricCard
            title="Convênios Ativos"
            value={conveniosUnicos}
            icon={CreditCard}
            description="Convênios diferentes"
          />
          <MetricCard
            title="Pacientes Ativos Hoje"
            value={numActivePatients}
            icon={TrendingUp}
            description="Pacientes no dia mais recente"
          />
        </div>

        {/* Contadores Detalhados */}
        <Card>
          <CardHeader>
            <CardTitle>Estatísticas Detalhadas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground">Contagem de Nome</p>
                <p className="text-2xl font-bold">{totalAtendimentos}</p>
                <p className="text-xs text-muted-foreground">Total de registros</p>
              </div>
              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground">Contagem de Convênio</p>
                <p className="text-2xl font-bold">{contagemConvenio}</p>
                <p className="text-xs text-muted-foreground">Registros com convênio</p>
              </div>
              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground">Contagem de Procedimento</p>
                <p className="text-2xl font-bold">{contagemProcedimento}</p>
                <p className="text-xs text-muted-foreground">Procedimentos válidos (não '-')</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Gráfico de Procedimentos */}
        <Card>
          <CardHeader>
            <CardTitle>Top 5 Procedimentos</CardTitle>
          </CardHeader>
          <CardContent>
            {top5Procedures.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={top5Procedures}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-center text-muted-foreground py-8">
                Nenhum procedimento válido encontrado no período selecionado
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default Dashboard;
