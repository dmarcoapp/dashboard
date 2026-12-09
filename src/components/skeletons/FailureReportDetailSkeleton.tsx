import type { ReactNode } from 'react';
import { MailWarning } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';
import { BackArrow, BadgeSkeleton, Line } from './ListSkeleton';

const MESSAGE_FIELDS = ['Source IP', 'From', 'Envelope from', 'Recipient', 'Arrived', 'Delivery result', 'Reported by'];

function RowsCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader className="p-4 md:p-6">
        <CardTitle className="text-lg">{title}</CardTitle>
      </CardHeader>
      <CardContent className="p-4 md:p-6 pt-0 md:pt-0">{children}</CardContent>
    </Card>
  );
}

/** A failure report while it loads. */
export function FailureReportDetailSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <BackArrow iconClassName="h-5 w-5" />
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 h-7 md:h-8">
              <MailWarning className="h-5 w-5 shrink-0" />
              <Skeleton className="h-6 w-40" />
              <BadgeSkeleton className="w-12" />
            </div>
            <Line className="w-56 max-w-full" />
            <Line className="w-64 max-w-full" />
          </div>
        </div>
        <div className="flex items-center gap-2 self-start shrink-0">
          <Skeleton className="h-9 w-10 sm:w-36" />
          <Skeleton className="h-9 w-20" />
          <Skeleton className="h-9 w-10 sm:w-24" />
        </div>
      </div>

      <RowsCard title="The message that failed">
        <Table>
          <TableBody>
            {MESSAGE_FIELDS.map((label) => (
              <TableRow key={label} className="hover:bg-transparent">
                <TableCell className="w-1/3 text-muted-foreground align-top">{label}</TableCell>
                <TableCell><Line className="w-48 max-w-full" /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </RowsCard>

      <RowsCard title="Report fields">
        <Table>
          <TableBody>
            {Array.from({ length: 8 }).map((_, i) => (
              <TableRow key={i} className="hover:bg-transparent">
                <TableCell className="w-1/3 align-top"><Line className="w-28" /></TableCell>
                <TableCell><Line className="h-3 w-56 max-w-full" /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </RowsCard>

      <RowsCard title="Headers of the message that failed">
        <Skeleton className="h-24 w-full" />
      </RowsCard>
    </div>
  );
}
