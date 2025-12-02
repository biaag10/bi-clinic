import { useState, useEffect } from 'react';
import { Layout } from '@/components/Layout';
import { MetricCard } from '@/components/MetricCard';
import { DateFilter } from '@/components/DateFilter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, Activity, TrendingUp, CreditCard, Calendar } from 'lucide-react';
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
  normalizeConvenio,
  isValidProcedure,
} from '@/lib/dataProcessing';
import { calculateAverageAge } from '@/lib/statistics';
import { formatNumber, formatAge, formatPercentage } from '@/lib/formatters';
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

// Cores para os gráficos
const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316'];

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

  // Idade Média
  const idadeMedia = calculateAverageAge(filteredData);

  // ============================================================================
  // DISTRIBUIÇÃO DE PROCEDIMENTOS
  // ============================================================================

  const procedureCounts = filteredData.reduce((acc, record) => {
    const proc = normalizeProcedure(record.procedimento);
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

  // Dados para gráfico de pizza de procedimentos
  const proceduresPieData = Object.entries(procedureCounts)
    .filter(([name]) => name !== 'Sem Procedimento')
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([name, value]) => ({ name, value }));

  // ============================================================================
  // DISTRIBUIÇÃO DE CONVÊNIOS
  // ============================================================================

  const convenioCounts = recordsWithConvenio.reduce((acc, record) => {
    const convenio = normalizeConvenio(record.convenio);
    acc[convenio] = (acc[convenio] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  // Top 5 convênios
  const top5Convenios = Object.entries(convenioCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([name, count]) => ({ name, count }));

  // Dados para gráfico de pizza de convênios
  const conveniosPieData = Object.entries(convenioCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([name, value]) => ({ name, value }));

  // ============================================================================
  // DISTRIBUIÇÃO POR SEXO
  // ============================================================================

  const sexoCounts = filteredData.reduce((acc, record) => {
    const sexo = record.sexo || 'Não informado';
    acc[sexo] = (acc[sexo] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const sexoPieData = Object.entries(sexoCounts).map(([name, value]) => ({ name, value }));

  // ============================================================================
  // PACIENTES ATIVOS
  // ============================================================================

  const activePatients = getActivePatients(filteredData);
  const numActivePatients = countUniquePatients(activePatients);

  // ============================================================================
  // ANOS DISPONÍVEIS
  // ============================================================================

  const availableYears = getAvailableYears(data);

  // Tooltip customizado com formatação brasileira
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0];
      const total = totalAtendimentos;
      const percentage = total > 0 ? (data.value / total) * 100 : 0;
      
      return (
        <div className="bg-white p-3 border border-gray-200 rounded shadow-lg">
          <p className="font-semibold">{data.name}</p>
          <p className="text-sm">Quantidade: {data.value}</p>
          <p className="text-sm">Percentual: {formatPercentage(percentage)}</p>
        </div>
      );
    }
    return null;
  };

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
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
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
            title="Idade Média"
            value={formatAge(idadeMedia)}
            icon={Calendar}
            description="Média de idade dos pacientes"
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

        {/* Gráficos de Procedimentos */}
        <div className="grid gap-6 md:grid-cols-2">
          {/* Gráfico de Barras - Procedimentos */}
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
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="count" fill="#3b82f6" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-center text-muted-foreground py-8">
                  Nenhum procedimento válido encontrado
                </p>
              )}
            </CardContent>
          </Card>

          {/* Gráfico de Pizza - Procedimentos */}
          <Card>
            <CardHeader>
              <CardTitle>Distribuição de Procedimentos</CardTitle>
            </CardHeader>
            <CardContent>
              {proceduresPieData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={proceduresPieData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name}: ${formatPercentage(percent * 100)}`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {proceduresPieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-center text-muted-foreground py-8">
                  Nenhum procedimento válido encontrado
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Gráficos de Convênios */}
        <div className="grid gap-6 md:grid-cols-2">
          {/* Gráfico de Barras - Convênios */}
          <Card>
            <CardHeader>
              <CardTitle>Top 5 Convênios</CardTitle>
            </CardHeader>
            <CardContent>
              {top5Convenios.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={top5Convenios}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="count" fill="#10b981" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-center text-muted-foreground py-8">
                  Nenhum convênio encontrado
                </p>
              )}
            </CardContent>
          </Card>

          {/* Gráfico de Pizza - Convênios */}
          <Card>
            <CardHeader>
              <CardTitle>Distribuição de Convênios</CardTitle>
            </CardHeader>
            <CardContent>
              {conveniosPieData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={conveniosPieData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name}: ${formatPercentage(percent * 100)}`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {conveniosPieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-center text-muted-foreground py-8">
                  Nenhum convênio encontrado
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Gráfico de Pizza - Distribuição por Sexo */}
        <Card>
          <CardHeader>
            <CardTitle>Distribuição por Sexo</CardTitle>
          </CardHeader>
          <CardContent>
            {sexoPieData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={sexoPieData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${formatPercentage(percent * 100)}`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {sexoPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-center text-muted-foreground py-8">
                Nenhum dado de sexo encontrado
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default Dashboard;
