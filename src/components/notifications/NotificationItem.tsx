import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, ChevronDown, ChevronUp, Info, ShieldAlert } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DateTimeDisplay } from '@/components/ui/datetime-display';
import { cn } from '@/lib/utils';
import type { NotificationApi, NotificationDeliveryApi, NotificationSeverity } from '@/types/api';

export function SeverityIcon({ severity, className }: { severity: NotificationSeverity; className?: string }) {
  if (severity === 'critical') return <ShieldAlert className={cn('h-4 w-4 shrink-0 text-destructive', className)} />;
  if (severity === 'warning') return <AlertTriangle className={cn('h-4 w-4 shrink-0 text-warning', className)} />;
  return <Info className={cn('h-4 w-4 shrink-0 text-muted-foreground', className)} />;
}

function DeliveryBadge({ delivery }: { delivery: NotificationDeliveryApi }) {
  const label = `${delivery.channel}: ${delivery.status === 'sent' ? 'sent' : delivery.status === 'pending' ? 'sending' : 'failed'}`;
  if (delivery.status === 'failed') {
    return (
      <Badge variant="destructive" title={delivery.error ?? undefined}>
        {label}
      </Badge>
    );
  }
  return (
    <Badge variant={delivery.status === 'sent' ? 'secondary' : 'outline'} title={delivery.error ?? undefined}>
      {label}
    </Badge>
  );
}

interface NotificationItemProps {
  notification: NotificationApi;
  // Called the first time the operator opens an unseen notification.
  onOpen?: (notification: NotificationApi) => void;
}

/**
 * One notification in the center: a line that opens to the whole of it,
 * where it was sent, and where on the dashboard it leads.
 */
export function NotificationItem({ notification, onOpen }: NotificationItemProps) {
  const [open, setOpen] = useState(false);
  const unseen = !notification.seenAt;

  const toggle = () => {
    if (!open && unseen) onOpen?.(notification);
    setOpen((current) => !current);
  };

  return (
    <li className={cn('p-4', unseen && 'bg-primary/5')}>
      <button
        type="button"
        onClick={toggle}
        className="flex w-full items-start gap-3 text-left"
        aria-expanded={open}
      >
        <SeverityIcon severity={notification.severity} className="mt-0.5" />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className={cn('break-words', unseen ? 'font-semibold' : 'font-medium')}>{notification.title}</span>
            {unseen && <span className="h-2 w-2 shrink-0 rounded-full bg-primary" aria-label="Unseen" />}
            {notification.needsAcknowledgment && <Badge variant="destructive">Needs confirmation</Badge>}
          </div>
          <p className={cn('text-sm text-muted-foreground', !open && 'line-clamp-1')}>{notification.body}</p>
          <p className="text-xs text-muted-foreground">
            <DateTimeDisplay date={notification.createdAt} />
          </p>
        </div>
        {open ? <ChevronUp className="mt-1 h-4 w-4 shrink-0" /> : <ChevronDown className="mt-1 h-4 w-4 shrink-0" />}
      </button>

      {open && (
        <div className="mt-3 space-y-3 pl-7">
          {notification.facts.length > 0 && (
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              {notification.facts.map((fact) => (
                <div key={fact.label} className="contents">
                  <dt className="text-muted-foreground">{fact.label}</dt>
                  <dd className="break-all">{fact.value}</dd>
                </div>
              ))}
            </dl>
          )}

          {notification.details && (
            <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-md border border-border bg-muted/40 p-3 font-mono text-xs">
              {notification.details}
            </pre>
          )}

          {notification.deliveries.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-muted-foreground">Sent to</span>
              {notification.deliveries.map((delivery) => (
                <DeliveryBadge key={delivery.channelId} delivery={delivery} />
              ))}
            </div>
          )}
          {notification.deliveries
            .filter((delivery) => delivery.status === 'failed' && delivery.error)
            .map((delivery) => (
              <p key={delivery.channelId} className="break-words text-xs text-destructive">
                {delivery.channel}: {delivery.error}
              </p>
            ))}

          {notification.linkPath && notification.linkPath !== '/notifications' && (
            <Button asChild variant="outline" size="sm">
              <Link to={notification.linkPath}>
                Open
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          )}
        </div>
      )}
    </li>
  );
}
