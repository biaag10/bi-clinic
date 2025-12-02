import { useState, useEffect, useMemo } from 'react';
import { Layout } from '@/components/Layout';
import { DateFilter } from '@/components/DateFilter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import { dataStore, PatientRecord } from '@/lib/dataStore';
import {
  filterByDateRange,
  getActivePatients,
  getAvailableYears,
  normalizeName,
  normalizeConvenio,
  countUniquePatients,
} from '@/lib/dataProcessing';
import { calculateAverageAge } from '@/lib/statistics';
import { formatNumber, formatAge } from '@/lib/formatters';

const Patients = () => {
  const [data, setData] = useState<PatientRecord[]>([]);
  const [year, setYear] = useState<number | undefined>();
  const [month, setMonth] = useState<number | undefined>();
  const [week, setWeek] = useState<number | undefined>();
  const [searchTerm, setSearchTerm] = useState<string>('');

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
      idade: latestRecord.idade || 0,
      convenio: normalizeConvenio(latestRecord.convenio) || 'Sem convênio',
      diagnosticoNefrologico: latestRecord.diagnosticoNefrologico || 'N/A',
      registro: latestRecord.registro || 'N/A',
      totalAtendimentos: registros.length,
    };
  }).sort((a, b) => a.nome.localeCompare(b.nome));

  // Filtrar pacientes pela pesquisa
  const filteredPatients = useMemo(() => {
    if (!searchTerm.trim()) {
      return uniqueActivePatients;
    }

    const searchLower = searchTerm.toLowerCase().trim();
    
    return uniqueActivePatients.filter(patient => {
      return (
        patient.nome.toLowerCase().includes(searchLower) ||
        patient.convenio.toLowerCase().includes(searchLower) ||
        patient.diagnosticoNefrologico.toLowerCase().includes(searchLower) ||
        patient.registro.toLowerCase().includes(searchLower)
      );
    });
  }, [uniqueActivePatients, searchTerm]);

  // Anos disponíveis
  const availableYears = getAvailableYears(data);

  // Estatísticas (baseadas nos dados filtrados por data, não por pesquisa)
  const totalPacientes = uniqueActivePatients.length;
  const totalAtendimentos = activePatients.length;
  const mediaAtendimentos = totalPacientes > 0 
    ? (totalAtendimentos / totalPacientes)
    : 0;

  // Idade média - usando a função correta de statistics.ts
  const idadeMedia = calculateAverageAge(filteredData);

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
              <div className="text-2xl font-bold">{formatNumber(mediaAtendimentos)}</div>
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
              <div className="text-2xl font-bold">{formatAge(idadeMedia)}</div>
              <p className="text-xs text-muted-foreground">
                Média de idade dos pacientes
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Tabela de Pacientes com Pesquisa */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Lista de Pacientes</CardTitle>
              <div className="text-sm text-muted-foreground">
                {filteredPatients.length} de {totalPacientes} pacientes
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {/* Campo de Pesquisa */}
            <div className="mb-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Pesquisar por nome, convênio, diagnóstico ou registro..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              {searchTerm && (
                <p className="mt-2 text-sm text-muted-foreground">
                  Mostrando {filteredPatients.length} resultado{filteredPatients.length !== 1 ? 's' : ''} para "{searchTerm}"
                </p>
              )}
            </div>

            {/* Tabela */}
            {filteredPatients.length > 0 ? (
              <div className="rounded-md border">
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
                    {filteredPatients.map((patient, index) => (
                      <TableRow key={index}>
                        <TableCell className="font-medium">{patient.nome}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{patient.sexo}</Badge>
                        </TableCell>
                        <TableCell>{patient.idade > 0 ? patient.idade : 'N/A'}</TableCell>
                        <TableCell>{patient.convenio}</TableCell>
                        <TableCell className="max-w-xs truncate" title={patient.diagnosticoNefrologico}>
                          {patient.diagnosticoNefrologico}
                        </TableCell>
                        <TableCell className="text-right">{patient.totalAtendimentos}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="rounded-md border border-dashed p-8">
                <p className="text-center text-muted-foreground">
                  {searchTerm 
                    ? `Nenhum paciente encontrado para "${searchTerm}"`
                    : 'Nenhum paciente encontrado no período selecionado'
                  }
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default Patients;
