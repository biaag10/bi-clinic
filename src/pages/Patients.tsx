import { useState, useEffect } from 'react';
import { Layout } from '@/components/Layout';
import { DateFilter } from '@/components/DateFilter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { dataStore, PatientRecord } from '@/lib/dataStore';
import {
  filterByDateRange,
  getActivePatients,
  getAvailableYears,
  normalizeName,
  normalizeConvenio,
  countUniquePatients,
} from '@/lib/dataProcessing';

const Patients = () => {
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
  const activePatients = getActivePatients(filteredData);

  // Agrupa por nome normalizado para obter pacientes únicos
  const patientGroups = activePatients.reduce((acc, record) => {
    const name = normalizeName(record.nome);
    if (!name) return acc;
    
    if (!acc[name]) {
      acc[name] = {
        nome: name,
        registros: [],
      };
    }
    acc[name].registros.push(record);
    return acc;
  }, {} as Record<string, { nome: string; registros: PatientRecord[] }>);

  // Cria lista de pacientes únicos com suas informações
  const uniqueActivePatients = Object.values(patientGroups).map(({ nome, registros }) => {
    // Pega o registro mais recente
    const latestRecord = registros[0];
    
    return {
      nome,
      sexo: latestRecord.sexo || 'N/A',
      idade: latestRecord.idade || 'N/A',
      convenio: normalizeConvenio(latestRecord.convenio) || 'Sem convênio',
      diagnosticoNefrologico: latestRecord.diagnosticoNefrologico || 'N/A',
      registro: latestRecord.registro || 'N/A',
      totalAtendimentos: registros.length,
    };
  }).sort((a, b) => a.nome.localeCompare(b.nome));

  // Anos disponíveis
  const availableYears = getAvailableYears(data);

  // Estatísticas
  const totalPacientes = uniqueActivePatients.length;
  const totalAtendimentos = activePatients.length;
  const mediaAtendimentos = totalPacientes > 0 
    ? (totalAtendimentos / totalPacientes).toFixed(1) 
    : '0';

  // Idade média
  const ages = uniqueActivePatients
    .map(p => typeof p.idade === 'number' ? p.idade : 0)
    .filter(age => age > 0);
  const averageAge = ages.length > 0
    ? (ages.reduce((sum, age) => sum + age, 0) / ages.length).toFixed(1)
    : '0';

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Pacientes</h1>
          <p className="text-muted-foreground">
            Lista de pacientes ativos e suas informações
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

        {/* Estatísticas */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Pacientes Ativos</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalPacientes}</div>
              <p className="text-xs text-muted-foreground">
                Pacientes únicos no período
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Total de Atendimentos</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalAtendimentos}</div>
              <p className="text-xs text-muted-foreground">
                Registros no período
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Média de Atendimentos</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{mediaAtendimentos}</div>
              <p className="text-xs text-muted-foreground">
                Por paciente
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Idade Média</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{averageAge}</div>
              <p className="text-xs text-muted-foreground">
                Anos
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Tabela de Pacientes */}
        <Card>
          <CardHeader>
            <CardTitle>Lista de Pacientes</CardTitle>
          </CardHeader>
          <CardContent>
            {uniqueActivePatients.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome</TableHead>
                    <TableHead>Sexo</TableHead>
                    <TableHead>Idade</TableHead>
                    <TableHead>Convênio</TableHead>
                    <TableHead>Diagnóstico</TableHead>
                    <TableHead className="text-right">Atendimentos</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {uniqueActivePatients.map((patient, index) => (
                    <TableRow key={index}>
                      <TableCell className="font-medium">{patient.nome}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{patient.sexo}</Badge>
                      </TableCell>
                      <TableCell>{patient.idade}</TableCell>
                      <TableCell>{patient.convenio}</TableCell>
                      <TableCell>{patient.diagnosticoNefrologico}</TableCell>
                      <TableCell className="text-right">{patient.totalAtendimentos}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="text-center text-muted-foreground py-8">
                Nenhum paciente encontrado no período selecionado
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default Patients;
