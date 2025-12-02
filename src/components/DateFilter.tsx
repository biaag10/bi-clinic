import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';

interface DateFilterProps {
  year?: number;
  month?: number;
  week?: number;
  availableYears: number[];
  onYearChange: (year: number | undefined) => void;
  onMonthChange: (month: number | undefined) => void;
  onWeekChange: (week: number | undefined) => void;
}

const months = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

export const DateFilter = ({
  year,
  month,
  week,
  availableYears,
  onYearChange,
  onMonthChange,
  onWeekChange,
}: DateFilterProps) => {
  return (
    <div className="flex flex-wrap gap-4">
      <div className="flex-1 min-w-[150px]">
        <Label htmlFor="year-select" className="text-sm font-medium mb-2 block">
          Ano
        </Label>
        <Select
          value={year?.toString() || 'all'}
          onValueChange={(v) => onYearChange(v === 'all' ? undefined : parseInt(v))}
        >
          <SelectTrigger id="year-select">
            <SelectValue placeholder="Todos os anos" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os anos</SelectItem>
            {availableYears.map(y => (
              <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex-1 min-w-[150px]">
        <Label htmlFor="month-select" className="text-sm font-medium mb-2 block">
          Mês
        </Label>
        <Select
          value={month !== undefined ? month.toString() : 'all'}
          onValueChange={(v) => onMonthChange(v === 'all' ? undefined : parseInt(v))}
          disabled={!year}
        >
          <SelectTrigger id="month-select">
            <SelectValue placeholder="Todos os meses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os meses</SelectItem>
            {months.map((m, i) => (
              <SelectItem key={i} value={i.toString()}>{m}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex-1 min-w-[150px]">
        <Label htmlFor="week-select" className="text-sm font-medium mb-2 block">
          Semana
        </Label>
        <Select
          value={week?.toString() || 'all'}
          onValueChange={(v) => onWeekChange(v === 'all' ? undefined : parseInt(v))}
          disabled={!year || month === undefined}
        >
          <SelectTrigger id="week-select">
            <SelectValue placeholder="Todas as semanas" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas as semanas</SelectItem>
            <SelectItem value="1">Semana 1</SelectItem>
            <SelectItem value="2">Semana 2</SelectItem>
            <SelectItem value="3">Semana 3</SelectItem>
            <SelectItem value="4">Semana 4</SelectItem>
            <SelectItem value="5">Semana 5</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
};
