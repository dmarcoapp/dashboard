import { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { toast } from '@/hooks/use-toast';
import { ApiError } from '@/lib/api-client';

interface ExportMenuProps {
  // What a row of the export is, such as "Reports" or "Policies".
  rows: string;
  title: string;
  onExport: (format: 'csv' | 'json') => Promise<void>;
}

/**
 * Downloads what the list's filters select, as CSV or JSON.
 */
export function ExportMenu({ rows, title, onExport }: ExportMenuProps) {
  const [isExporting, setIsExporting] = useState(false);

  const run = async (format: 'csv' | 'json') => {
    setIsExporting(true);
    try {
      await onExport(format);
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'The export could not be downloaded',
        description: error instanceof ApiError ? error.message : 'An error occurred.',
      });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="self-start sm:self-auto" disabled={isExporting} title={title}>
          {isExporting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
          Export
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => run('csv')}>{rows} as CSV</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => run('json')}>{rows} as JSON</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
