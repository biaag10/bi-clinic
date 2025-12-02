import { useState, useEffect } from 'react';
import { Layout } from '@/components/Layout';
import { DateFilter } from '@/components/DateFilter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { dataStore, PatientRecord } from '@/lib/dataStore';
import {
  filterByDateRange,
  getAvailableYears,
  getRecordsWithConvenio,
  countUniquePatients,
  normalizeConvenio,
  parseDate,
} from '@/lib/dataProcessing';
import { formatPercentage } from '@/lib/formatters';
import { Users, Activity, TrendingUp } from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from 'recharts';

// Cores para o gráfico
const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316'];

const Insurance = () => {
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

  // Filtra apenas registros com convênio
  const recordsWithConvenio = getRecordsWithConvenio(filteredData);

  // Agrupa por convênio normalizado
  const convenioGroups = recordsWithConvenio.reduce((acc, record) => {
    const convenio = normalizeConvenio(record.convenio);
    if (!acc[convenio]) {
      acc[convenio] = [];
    }
    acc[convenio].push(record);
    return acc;
  }, {} as Record<string, PatientRecord[]>);

  // Calcula estatísticas para cada convênio
  const insuranceStats = Object.entries(convenioGroups)
    .map(([plan, planRecords]) => {
      const totalAtendimentos = planRecords.length;
      const uniquePatients = countUniquePatients(planRecords);

      // Encontrar o mês com mais atendimentos
      const monthCounts = planRecords.reduce((acc, record) => {
        const date = parseDate(record.dia);
        if (!date) return acc;
        const monthKey = `${date.getFullYear()}-${date.getMonth()}`;
        acc[monthKey] = (acc[monthKey] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const topMonth = Object.entries(monthCounts).sort(([, a], [, b]) => b - a)[0];
      const topMonthDisplay = topMonth
        ? (() => {
            const [yearMonth] = topMonth;
            const [y, m] = yearMonth.split('-').map(Number);
            const monthNames = [
              'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
              'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
            ];
            return `${monthNames[m]} ${y}`;
          })()
        : 'N/A';

      return {
        plan,
        totalAtendimentos,
        uniquePatients,
        topMonth: topMonthDisplay,
      };
    })
    .sort((a, b) => b.totalAtendimentos - a.totalAtendimentos);

  // Anos disponíveis
  const availableYears = getAvailableYears(data);

  // Estatísticas gerais
  const totalAtendimentos = recordsWithConvenio.length;
  const totalConvenios = Object.keys(convenioGroups).length;
  const totalPacientes = countUniquePatients(recordsWithConvenio);

  // Dados para gráfico de pizza (Top 8 convênios)
  const pieData = insuranceStats.slice(0, 8).map(stat => ({
    name: stat.plan,
    value: stat.totalAtendimentos,
  }));

  // Tooltip customizado
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0];
      const percentage = totalAtendimentos > 0 ? (data.value / totalAtendimentos) * 100 : 0;
      
      return (
        <div className="bg-white p-3 border border-gray-200 rounded shadow-lg">
          <p className="font-semibold">{data.name}</p>
          <p className="text-sm">Atendimentos: {data.value}</p>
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
          <h1 className="text-3xl font-bold tracking-tight">Convênios</h1>
          <p className="text-muted-foreground">
            Análise de atendimentos por convênio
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

        {/* Estatísticas Gerais */}
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total de Atendimentos</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalAtendimentos}</div>
              <p className="text-xs text-muted-foreground">
                Registros com convênio
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Convênios Ativos</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalConvenios}</div>
              <p className="text-xs text-muted-foreground">
                Convênios diferentes
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pacientes Únicos</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalPacientes}</div>
              <p className="text-xs text-muted-foreground">
                Pacientes distintos
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Gráfico de Pizza */}
        <Card>
          <CardHeader>
            <CardTitle>Distribuição de Convênios (Top 8)</CardTitle>
          </CardHeader>
          <CardContent>
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height={400}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${formatPercentage(percent * 100)}`}
                    outerRadius={120}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-center text-muted-foreground py-8">
                Nenhum convênio encontrado no período selecionado
              </p>
            )}
          </CardContent>
        </Card>

        {/* Lista de Convênios */}
        <Card>
          <CardHeader>
            <CardTitle>Detalhamento por Convênio</CardTitle>
          </CardHeader>
          <CardContent>
            {insuranceStats.length > 0 ? (
              <div className="space-y-4">
                {insuranceStats.map((stat) => (
                  <div
                    key={stat.plan}
                    className="flex items-center justify-between border-b pb-4 last:border-0 last:pb-0"
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-medium leading-none">{stat.plan}</p>
                      <p className="text-sm text-muted-foreground">
                        Mês com mais atendimentos: {stat.topMonth}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-sm font-medium">{stat.totalAtendimentos}</p>
                        <p className="text-xs text-muted-foreground">Atendimentos</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium">{stat.uniquePatients}</p>
                        <p className="text-xs text-muted-foreground">Pacientes</p>
                      </div>
                      <Badge variant="secondary">
                        {formatPercentage((stat.totalAtendimentos / totalAtendimentos) * 100)}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-8">
                Nenhum convênio encontrado no período selecionado
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default Insurance;
