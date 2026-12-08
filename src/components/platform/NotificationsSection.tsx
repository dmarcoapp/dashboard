import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, BellRing, CheckCircle2, Loader2, MoreHorizontal, Pencil, Plus, Send, ShieldAlert, Trash2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { DateTimeDisplay } from '@/components/ui/datetime-display';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { LoadError } from '@/components/LoadError';
import { NotificationChannelDialog } from '@/components/platform/NotificationChannelDialog';
import { useToast } from '@/hooks/use-toast';
import { describeError } from '@/lib/api-errors';
import { CHANNEL_TYPE_LABELS } from '@/lib/notification-channels';
import { notificationsService } from '@/services/notifications-service';
import type {
  ChannelTestResultApi,
  NotificationChannelApi,
  NotificationEvent,
  NotificationEventApi,
  NotificationsApi,
  PlatformSettingsApi,
} from '@/types/api';

function channelSummary(channel: NotificationChannelApi): string {
  const config = channel.config;
  switch (channel.type) {
    case 'email':
      return config.address ?? "The account's address";
    case 'ntfy':
      return `${config.serverUrl ?? 'https://ntfy.sh'}/${config.topic ?? ''}`;
    case 'discord':
      return config.webhookUrl ?? '';
    case 'webhook':
      return `${config.url ?? ''}${config.hasSecret ? ' · signed' : ''}`;
  }
}

function ChannelStatus({ channel, mailConfigured }: { channel: NotificationChannelApi; mailConfigured: boolean }) {
  if (!channel.enabled) return <Badge variant="secondary">Off</Badge>;
  if (channel.configUnreadable) return <Badge variant="destructive">Settings Required</Badge>;
  if (channel.type === 'email' && !mailConfigured) return <Badge variant="outline">No Outgoing Email</Badge>;
  if (channel.lastError) return <Badge variant="destructive">Failing</Badge>;
  return <Badge className="border-transparent bg-success text-success-foreground hover:bg-success/80">On</Badge>;
}

interface ChannelRowProps {
  channel: NotificationChannelApi;
  mailConfigured: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onToggle: (enabled: boolean) => void;
}

function ChannelRow({ channel, mailConfigured, onEdit, onDelete, onToggle }: ChannelRowProps) {
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<ChannelTestResultApi | null>(null);

  const handleTest = async () => {
    setIsTesting(true);
    setTestResult(null);
    try {
      setTestResult(await notificationsService.testChannel(channel.id));
    } catch (error) {
      setTestResult({ ok: false, error: describeError(error) });
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <li className="space-y-3 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium">{channel.name}</span>
            <Badge variant="outline">{CHANNEL_TYPE_LABELS[channel.type]}</Badge>
            <ChannelStatus channel={channel} mailConfigured={mailConfigured} />
          </div>
          <p className="break-all text-sm text-muted-foreground">{channelSummary(channel)}</p>
          <p className="text-sm text-muted-foreground">
            {channel.lastSentAt ? (
              <>
                Last sent <DateTimeDisplay date={channel.lastSentAt} />.
              </>
            ) : (
              'Nothing sent yet.'
            )}
          </p>
        </div>
        <Switch checked={channel.enabled} onCheckedChange={onToggle} aria-label={`Send to ${channel.name}`} />
      </div>

      {channel.lastError && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Last send failed</AlertTitle>
          <AlertDescription className="break-words">
            {channel.lastError}
            {channel.lastErrorAt && (
              <span className="mt-1 block text-xs">
                <DateTimeDisplay date={channel.lastErrorAt} />
              </span>
            )}
          </AlertDescription>
        </Alert>
      )}

      {testResult && (
        <Alert variant={testResult.ok ? 'default' : 'destructive'}>
          {testResult.ok ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
          <AlertTitle>{testResult.ok ? 'Test sent' : 'Test failed'}</AlertTitle>
          <AlertDescription className="break-words">
            {testResult.ok ? 'Check that it arrived.' : testResult.error}
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" onClick={handleTest} disabled={isTesting}>
          {isTesting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
          Send Test
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="ghost" size="sm" aria-label={`More actions for ${channel.name}`}>
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem onClick={onEdit}>
              <Pencil className="mr-2 h-4 w-4" />
              Edit
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onDelete} className="text-destructive focus:text-destructive">
              <Trash2 className="mr-2 h-4 w-4" />
              Remove
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </li>
  );
}

interface EventMatrixProps {
  events: NotificationEventApi[];
  channels: NotificationChannelApi[];
  saving: string | null;
  onToggle: (channel: NotificationChannelApi, event: NotificationEvent, checked: boolean) => void;
}

/**
 * Which kinds go to which channel. The dashboard keeps every kind, so its
 * column is always ticked.
 */
function EventMatrix({ events, channels, saving, onToggle }: EventMatrixProps) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border bg-muted/40">
            <th className="p-3 text-left font-medium">Notification</th>
            <th className="p-3 text-center font-medium">Dashboard</th>
            {channels.map((channel) => (
              <th key={channel.id} className="p-3 text-center font-medium">
                <span className={channel.enabled ? undefined : 'text-muted-foreground line-through'}>{channel.name}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {events.map((event) => (
            <tr key={event.event}>
              <td className="p-3">
                <p className="font-medium">{event.label}</p>
                <p className="text-xs text-muted-foreground">{event.description}</p>
              </td>
              <td className="p-3 text-center">
                <Checkbox checked disabled aria-label={`${event.label} on the dashboard`} />
              </td>
              {channels.map((channel) => (
                <td key={channel.id} className="p-3 text-center">
                  <Checkbox
                    checked={channel.events.includes(event.event)}
                    disabled={saving === channel.id}
                    onCheckedChange={(checked) => onToggle(channel, event.event, checked === true)}
                    aria-label={`${event.label} to ${channel.name}`}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ChannelsCard({ settings }: { settings: PlatformSettingsApi }) {
  const { toast } = useToast();
  const [channels, setChannels] = useState<NotificationChannelApi[] | null>(null);
  const [events, setEvents] = useState<NotificationEventApi[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editing, setEditing] = useState<NotificationChannelApi | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState<NotificationChannelApi | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [saving, setSaving] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const [loadedChannels, loadedEvents] = await Promise.all([notificationsService.getChannels(), notificationsService.getEvents()]);
      setChannels(loadedChannels);
      setEvents(loadedEvents.filter((event) => event.routable));
    } catch (error) {
      setLoadError(describeError(error));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const replace = (saved: NotificationChannelApi) => {
    setChannels((current) => {
      const list = current ?? [];
      return list.some((channel) => channel.id === saved.id)
        ? list.map((channel) => (channel.id === saved.id ? saved : channel))
        : [...list, saved];
    });
  };

  const update = async (channel: NotificationChannelApi, input: Parameters<typeof notificationsService.updateChannel>[1]) => {
    setSaving(channel.id);
    try {
      replace(await notificationsService.updateChannel(channel.id, input));
    } catch (error) {
      toast({ variant: 'destructive', title: 'Not saved', description: describeError(error) });
    } finally {
      setSaving(null);
    }
  };

  const toggleEvent = (channel: NotificationChannelApi, event: NotificationEvent, checked: boolean) => {
    const next = checked ? [...channel.events, event] : channel.events.filter((item) => item !== event);
    update(channel, { events: next });
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setIsDeleting(true);
    try {
      await notificationsService.deleteChannel(deleting.id);
      setChannels((current) => (current ?? []).filter((channel) => channel.id !== deleting.id));
      toast({ title: 'Channel removed' });
      setDeleting(null);
    } catch (error) {
      toast({ variant: 'destructive', title: 'The channel was not removed', description: describeError(error) });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BellRing className="h-5 w-5 shrink-0" />
          Channels
        </CardTitle>
        <CardDescription>
          Every notification is kept on the <Link to="/notifications" className="underline underline-offset-4 hover:text-foreground">Notifications</Link> page.
          Channels also send the kinds you tick to email, ntfy, Discord, or a webhook.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {settings.mode === 'legacy' && (
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Channels other than email to the account's address need <code className="font-mono text-xs">APP_ENCRYPTION_KEY</code>, which the installer generates.
            </AlertDescription>
          </Alert>
        )}

        {loadError ? (
          <LoadError message={loadError} onRetry={load} />
        ) : channels === null ? (
          <div className="space-y-2">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        ) : (
          <>
            {channels.length === 0 ? (
              <p className="text-sm text-muted-foreground">No channels yet. Notifications are only kept on the dashboard.</p>
            ) : (
              <ul className="divide-y divide-border rounded-lg border border-border">
                {channels.map((channel) => (
                  <ChannelRow
                    key={channel.id}
                    channel={channel}
                    mailConfigured={settings.mailConfigured}
                    onEdit={() => {
                      setEditing(channel);
                      setDialogOpen(true);
                    }}
                    onDelete={() => setDeleting(channel)}
                    onToggle={(enabled) => update(channel, { enabled })}
                  />
                ))}
              </ul>
            )}

            <Button
              type="button"
              onClick={() => {
                setEditing(null);
                setDialogOpen(true);
              }}
            >
              <Plus className="mr-2 h-4 w-4" />
              Add Channel
            </Button>

            {channels.length > 0 && events.length > 0 && (
              <div className="space-y-2 pt-2">
                <h3 className="font-medium">What goes where</h3>
                <EventMatrix events={events} channels={channels} saving={saving} onToggle={toggleEvent} />
              </div>
            )}
          </>
        )}
      </CardContent>

      <NotificationChannelDialog
        channel={editing}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSaved={(saved) => {
          replace(saved);
          toast({ title: editing ? 'Channel saved' : 'Channel added', description: editing ? undefined : 'Send a test to check it.' });
        }}
      />

      <AlertDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {deleting?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Its settings are deleted. Notifications stay on the dashboard.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                handleDelete();
              }}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? 'Removing...' : 'Remove'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

/**
 * Notifications about the account itself go to its own address and the
 * dashboard, never to a channel, which may be shared or public.
 */
function AccountSecurityCard({ settings }: { settings: PlatformSettingsApi }) {
  const { toast } = useToast();
  const [values, setValues] = useState<NotificationsApi | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    notificationsService.getSettings().then(setValues).catch(() => setValues(null));
  }, []);

  const toggle = async (checked: boolean) => {
    setIsSaving(true);
    try {
      setValues(await notificationsService.updateSettings({ unusualNewLoginNotificationEnabled: checked }));
    } catch (error) {
      toast({ variant: 'destructive', title: 'Not saved', description: describeError(error) });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldAlert className="h-5 w-5 shrink-0" />
          Account Security
        </CardTitle>
        <CardDescription>
          Sign-ins from a new address, and password and authenticator changes, are emailed to the account's own address and
          shown on the dashboard. There is nothing to confirm: if one was not you, change your password.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!settings.mailConfigured && (
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Outgoing email is not set up, so these show only on the dashboard, at your next visit.
            </AlertDescription>
          </Alert>
        )}
        <div className="flex items-start justify-between gap-4 rounded-lg border border-border p-4">
          <div className="space-y-1">
            <Label htmlFor="unusual-login-email" className="text-base">
              Email me about sign-ins from a new address
            </Label>
            <p className="text-sm text-muted-foreground">The dashboard shows them either way.</p>
          </div>
          <Switch
            id="unusual-login-email"
            checked={values?.unusualNewLoginNotificationEnabled ?? false}
            onCheckedChange={toggle}
            disabled={values === null || isSaving}
          />
        </div>
      </CardContent>
    </Card>
  );
}

export function NotificationsSection({ settings }: { settings: PlatformSettingsApi }) {
  return (
    <div className="space-y-4">
      <ChannelsCard settings={settings} />
      <AccountSecurityCard settings={settings} />
    </div>
  );
}
