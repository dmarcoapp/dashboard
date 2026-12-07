import { useEffect, useState } from 'react';
import { AlertTriangle, Loader2, Shuffle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { describeError } from '@/lib/api-errors';
import { CHANNEL_TYPE_LABELS } from '@/lib/notification-channels';
import { notificationsService } from '@/services/notifications-service';
import type { NotificationChannelApi, NotificationChannelInput, NotificationChannelType } from '@/types/api';

type NtfyAuth = 'none' | 'token' | 'basic';

// A topic on ntfy.sh can be read by anyone who knows its name, so the name
// suggested is one nobody guesses.
const randomTopic = (): string => {
  const alphabet = 'abcdefghijkmnpqrstuvwxyz23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return `dmarco-${Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join('')}`;
};

interface NotificationChannelDialogProps {
  channel: NotificationChannelApi | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (channel: NotificationChannelApi) => void;
}

/**
 * Adds a channel, or changes one. Secrets already stored are not shown: a
 * field left empty keeps what is stored.
 */
export function NotificationChannelDialog({ channel, open, onOpenChange, onSaved }: NotificationChannelDialogProps) {
  const editing = channel !== null;
  const [type, setType] = useState<NotificationChannelType>('ntfy');
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [serverUrl, setServerUrl] = useState('https://ntfy.sh');
  const [topic, setTopic] = useState('');
  const [ntfyAuth, setNtfyAuth] = useState<NtfyAuth>('none');
  const [token, setToken] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [webhookUrl, setWebhookUrl] = useState('');
  const [url, setUrl] = useState('');
  const [secret, setSecret] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    const config = channel?.config ?? {};
    setType(channel?.type ?? 'ntfy');
    setName(channel?.name ?? '');
    setAddress(config.address ?? '');
    setServerUrl(config.serverUrl ?? 'https://ntfy.sh');
    setTopic(config.topic ?? (channel ? '' : randomTopic()));
    setNtfyAuth(config.hasToken ? 'token' : config.username ? 'basic' : 'none');
    setToken('');
    setUsername(config.username ?? '');
    setPassword('');
    setWebhookUrl('');
    setUrl('');
    setSecret('');
    setError(null);
  }, [channel, open]);

  // Only what was typed is sent, so a stored secret stays unless replaced.
  const buildConfig = (): Record<string, string | null> => {
    switch (type) {
      case 'email':
        return { address: address.trim() || null };
      case 'ntfy': {
        const config: Record<string, string | null> = { serverUrl: serverUrl.trim(), topic: topic.trim() };
        if (ntfyAuth === 'none') {
          Object.assign(config, { token: null, username: null, password: null });
        } else if (ntfyAuth === 'token') {
          Object.assign(config, { username: null, password: null });
          if (token.trim()) config.token = token.trim();
        } else {
          config.token = null;
          config.username = username.trim();
          if (password) config.password = password;
        }
        return config;
      }
      case 'discord':
        return webhookUrl.trim() ? { webhookUrl: webhookUrl.trim() } : {};
      case 'webhook': {
        const config: Record<string, string | null> = {};
        if (url.trim()) config.url = url.trim();
        if (secret.trim()) config.secret = secret.trim();
        return config;
      }
    }
  };

  const validate = (): string | null => {
    if (!name.trim()) return 'Give the channel a name.';
    if (type === 'ntfy' && !/^[A-Za-z0-9_-]{1,64}$/.test(topic.trim())) return 'An ntfy topic is 1 to 64 letters, digits, - or _.';
    if (type === 'ntfy' && ntfyAuth === 'token' && !token.trim() && !channel?.config.hasToken) return 'Enter the access token.';
    if (type === 'ntfy' && ntfyAuth === 'basic' && (!username.trim() || (!password && !channel?.config.hasPassword))) {
      return 'Enter the username and the password.';
    }
    if (type === 'discord' && !editing && !webhookUrl.trim()) return 'Paste the Discord webhook URL.';
    if (type === 'webhook' && !editing && !url.trim()) return 'Enter the address to send to.';
    return null;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }

    setIsSaving(true);
    setError(null);
    const input: NotificationChannelInput = { name: name.trim(), config: buildConfig() };
    try {
      const saved = channel
        ? await notificationsService.updateChannel(channel.id, input)
        : await notificationsService.createChannel({ ...input, type });
      onSaved(saved);
      onOpenChange(false);
    } catch (saveError) {
      setError(describeError(saveError));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editing ? `Edit ${channel.name}` : 'Add Channel'}</DialogTitle>
          <DialogDescription>
            {editing ? 'Leave a secret empty to keep the stored one.' : 'Where DMARCo sends the notifications you pick for it.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {!editing && (
            <div className="space-y-2">
              <Label htmlFor="channel-type">Type</Label>
              <Select value={type} onValueChange={(value) => setType(value as NotificationChannelType)}>
                <SelectTrigger id="channel-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(CHANNEL_TYPE_LABELS) as NotificationChannelType[]).map((value) => (
                    <SelectItem key={value} value={value}>
                      {CHANNEL_TYPE_LABELS[value]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="channel-name">Name</Label>
            <Input id="channel-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Phone, Ops chat" maxLength={100} />
          </div>

          {type === 'email' && (
            <div className="space-y-2">
              <Label htmlFor="channel-address">Address</Label>
              <Input id="channel-address" type="email" value={address} onChange={(event) => setAddress(event.target.value)} placeholder="The account's address" />
              <p className="text-xs text-muted-foreground">Leave it empty to send to the account's own address. Needs outgoing email.</p>
            </div>
          )}

          {type === 'ntfy' && (
            <>
              <div className="space-y-2">
                <Label htmlFor="channel-server">Server</Label>
                <Input id="channel-server" value={serverUrl} onChange={(event) => setServerUrl(event.target.value)} placeholder="https://ntfy.sh" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="channel-topic">Topic</Label>
                <div className="flex gap-2">
                  <Input id="channel-topic" value={topic} onChange={(event) => setTopic(event.target.value)} className="font-mono" />
                  <Button type="button" variant="outline" size="icon" onClick={() => setTopic(randomTopic())} aria-label="Pick a random topic">
                    <Shuffle className="h-4 w-4" />
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Anyone who knows a topic's name can read it on ntfy.sh. Keep the name hard to guess, or use an access token or your own server.
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="channel-auth">Sign-in</Label>
                <Select value={ntfyAuth} onValueChange={(value) => setNtfyAuth(value as NtfyAuth)}>
                  <SelectTrigger id="channel-auth">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    <SelectItem value="token">Access token</SelectItem>
                    <SelectItem value="basic">Username and password</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {ntfyAuth === 'token' && (
                <div className="space-y-2">
                  <Label htmlFor="channel-token">Access Token</Label>
                  <Input
                    id="channel-token"
                    type="password"
                    autoComplete="off"
                    value={token}
                    onChange={(event) => setToken(event.target.value)}
                    placeholder={channel?.config.hasToken ? 'Stored' : 'tk_…'}
                  />
                </div>
              )}
              {ntfyAuth === 'basic' && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="channel-username">Username</Label>
                    <Input id="channel-username" autoComplete="off" value={username} onChange={(event) => setUsername(event.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="channel-password">Password</Label>
                    <Input
                      id="channel-password"
                      type="password"
                      autoComplete="new-password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder={channel?.config.hasPassword ? 'Stored' : ''}
                    />
                  </div>
                </div>
              )}
            </>
          )}

          {type === 'discord' && (
            <div className="space-y-2">
              <Label htmlFor="channel-discord">Webhook URL</Label>
              <Input
                id="channel-discord"
                type="password"
                autoComplete="off"
                value={webhookUrl}
                onChange={(event) => setWebhookUrl(event.target.value)}
                placeholder={channel?.config.webhookUrl ?? 'https://discord.com/api/webhooks/…'}
              />
              <p className="text-xs text-muted-foreground">In Discord: channel settings, Integrations, Webhooks, New Webhook, Copy Webhook URL.</p>
            </div>
          )}

          {type === 'webhook' && (
            <>
              <div className="space-y-2">
                <Label htmlFor="channel-url">URL</Label>
                <Input
                  id="channel-url"
                  type="password"
                  autoComplete="off"
                  value={url}
                  onChange={(event) => setUrl(event.target.value)}
                  placeholder={channel?.config.url ?? 'https://'}
                />
                <p className="text-xs text-muted-foreground">DMARCo posts each notification here as JSON.</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="channel-secret">Signing Secret</Label>
                <Input
                  id="channel-secret"
                  type="password"
                  autoComplete="off"
                  value={secret}
                  onChange={(event) => setSecret(event.target.value)}
                  placeholder={channel?.config.hasSecret ? 'Stored' : 'Optional'}
                />
                <p className="text-xs text-muted-foreground">
                  With a secret, each request carries an <code className="font-mono">X-DMARCo-Signature</code> header to check it by.
                </p>
              </div>
            </>
          )}

          {error && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription className="break-words">{error}</AlertDescription>
            </Alert>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {editing ? 'Save' : 'Add Channel'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
