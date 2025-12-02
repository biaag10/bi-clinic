import { useState } from 'react';
import { Layout } from '@/components/Layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Download, Upload as UploadIcon, CheckCircle, AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import * as XLSX from 'xlsx';
import { dataStore, PatientRecord } from '@/lib/dataStore';
import { processRecords } from '@/lib/dataProcessing';
import { useNavigate } from 'react-router-dom';

const TEMPLATE_COLUMNS = [
  'Dia',
  'Nome',
  'Sexo',
  'Idade',
  'Data de Nascimento',
  'Convênio',
  'Registro',
  'Procedimento',
  'Tempo de Filtro',
  'Completou',
  'Complicação',
  'Acesso',
  'Sítio',
  'Diagnóstico Nefrológico',
  'Diagnóstico Clínico',
];

const Upload = () => {
  const [uploading, setUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [progress, setProgress] = useState(0);
  const { toast } = useToast();
  const navigate = useNavigate();

  const downloadTemplate = () => {
    const ws = XLSX.utils.aoa_to_sheet([TEMPLATE_COLUMNS]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template');
    XLSX.writeFile(wb, 'template_biclinic.xlsx');
    
    toast({
      title: 'Template baixado',
      description: 'O arquivo template foi baixado com sucesso.',
    });
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setUploadSuccess(false);
    setProgress(0);

    try {
      const reader = new FileReader();
      
      reader.onprogress = (e) => {
        if (e.lengthComputable) {
          const percent = (e.loaded / e.total) * 100;
          setProgress(percent);
        }
      };
      
      reader.onload = async (e) => {
        try {
          const data = e.target?.result as ArrayBuffer;
          const workbook = XLSX.read(data, { type: 'array' });
          
          // Pega a primeira planilha
          const sheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[sheetName];
          
          // Converte para JSON mantendo os nomes das colunas
          const rawData = XLSX.utils.sheet_to_json(worksheet, { 
            raw: false,
            dateNF: 'dd/mm/yyyy'
          });

          if (rawData.length === 0) {
            toast({
              title: 'Erro',
              description: 'A planilha está vazia.',
              variant: 'destructive',
            });
            setUploading(false);
            return;
          }

          // Processa os registros usando a função do dataProcessing
          const records = processRecords(rawData);

          // Atualiza os dados no store
          dataStore.setData(records);
          setUploadSuccess(true);
          setProgress(100);

          toast({
            title: 'Upload concluído',
            description: `${records.length} registros processados com sucesso.`,
          });

          // Redireciona para o dashboard
          setTimeout(() => {
            navigate('/dashboard');
          }, 1500);
        } catch (error) {
          console.error('Erro ao processar o arquivo:', error);
          toast({
            title: 'Erro ao processar arquivo',
            description: 'Verifique se o arquivo está no formato correto.',
            variant: 'destructive',
          });
        } finally {
          setUploading(false);
        }
      };

      reader.onerror = () => {
        toast({
          title: 'Erro ao ler arquivo',
          description: 'Não foi possível ler o arquivo selecionado.',
          variant: 'destructive',
        });
        setUploading(false);
      };

      reader.readAsArrayBuffer(file);
    } catch (error) {
      console.error('Erro ao processar o arquivo:', error);
      toast({
        title: 'Erro ao processar arquivo',
        description: 'Verifique se o arquivo está no formato correto.',
        variant: 'destructive',
      });
      setUploading(false);
    }
  };

  return (
    <Layout>
      <div className="space-y-8">
        <div>
          <h1 className="text-4xl font-bold text-foreground">Upload de Dados</h1>
          <p className="mt-2 text-lg text-muted-foreground">
            Baixe o template e faça o upload dos dados dos pacientes
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Card de Download do Template */}
          <Card className="transition-all hover:shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Download className="h-5 w-5 text-primary" />
                Baixar Template
              </CardTitle>
              <CardDescription>
                Baixe o arquivo modelo para preencher com os dados dos pacientes
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={downloadTemplate} className="w-full" variant="outline">
                <Download className="mr-2 h-4 w-4" />
                Baixar Template Excel
              </Button>
            </CardContent>
          </Card>

          {/* Card de Upload */}
          <Card className="transition-all hover:shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UploadIcon className="h-5 w-5 text-primary" />
                Enviar Dados
              </CardTitle>
              <CardDescription>
                Faça o upload do arquivo preenchido com os dados dos pacientes
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <label htmlFor="file-upload" className="w-full">
                  <div className="flex items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-primary transition-colors">
                    <div className="text-center">
                      <UploadIcon className="mx-auto h-8 w-8 text-gray-400" />
                      <p className="mt-2 text-sm text-gray-600">
                        {uploading ? 'Processando...' : 'Clique para selecionar o arquivo'}
                      </p>
                    </div>
                  </div>
                  <input
                    id="file-upload"
                    type="file"
                    accept=".xlsx,.xls"
                    onChange={handleFileUpload}
                    disabled={uploading}
                    className="hidden"
                  />
                </label>

                {uploading && (
                  <div className="space-y-2">
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-primary h-2 rounded-full transition-all duration-300"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    <p className="text-sm text-center text-muted-foreground">
                      {progress.toFixed(0)}% concluído
                    </p>
                  </div>
                )}

                {uploadSuccess && (
                  <div className="flex items-center gap-2 text-green-600">
                    <CheckCircle className="h-5 w-5" />
                    <span className="text-sm">Upload realizado com sucesso!</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Instruções */}
        <Card>
          <CardHeader>
            <CardTitle>Instruções</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground">
              <li>
                <strong>Baixe o template</strong>
                <p className="ml-6">Clique no botão "Baixar Template Excel" para obter o arquivo modelo</p>
              </li>
              <li>
                <strong>Preencha os dados</strong>
                <p className="ml-6">Complete o arquivo com os dados dos pacientes. O sistema corrigirá automaticamente erros de acentuação e espaços</p>
              </li>
              <li>
                <strong>Envie o arquivo</strong>
                <p className="ml-6">Faça o upload do arquivo preenchido e aguarde o processamento</p>
              </li>
            </ol>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default Upload;
