import { useCallback, useEffect, useState } from 'react';
import { Bot, Info, Loader2, Plus, Trash2, Unplug } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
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
import { DateTimeDisplay } from '@/components/ui/datetime-display';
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
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { LoadError } from '@/components/LoadError';
import { CopyField, Example } from '@/components/platform/ApiIntakeCard';
import { OneTimeSecretDialog } from '@/components/platform/OneTimeSecretDialog';
import { useToast } from '@/hooks/use-toast';
import { API_BASE_URL, API_ENDPOINTS } from '@/lib/api-config';
import { absoluteApiUrl, describeError } from '@/lib/api-errors';
import { mcpService } from '@/services/mcp-service';
import { platformService } from '@/services/platform-service';
import type { McpAccessTokenApi, McpConnectionApi, McpTokenScope, PlatformSettingsApi } from '@/types/api';

interface McpCardProps {
  settings: PlatformSettingsApi;
  onSaved: (settings: PlatformSettingsApi) => void;
}

/**
 * The two kinds of access, for a token and for an app connected with OAuth.
 */
export function McpScopeChoice({
  value,
  onChange,
  idPrefix,
}: {
  value: McpTokenScope;
  onChange: (scope: McpTokenScope) => void;
  idPrefix: string;
}) {
  return (
    <RadioGroup value={value} onValueChange={(next) => onChange(next as McpTokenScope)} className="space-y-2">
      <div className="flex items-start gap-2">
        <RadioGroupItem value="read" id={`${idPrefix}-read`} className="mt-0.5" />
        <Label htmlFor={`${idPrefix}-read`} className="font-normal leading-snug">
          Read only
          <span className="block text-sm text-muted-foreground">Domains, reports, senders, intake status and the blocklist.</span>
        </Label>
      </div>
      <div className="flex items-start gap-2">
        <RadioGroupItem value="read_write" id={`${idPrefix}-write`} className="mt-0.5" />
        <Label htmlFor={`${idPrefix}-write`} className="font-normal leading-snug">
          Read and change
          <span className="block text-sm text-muted-foreground">
            Also checks domains, reads mailboxes now, and edits the blocklist. Never deletes reports or changes settings.
          </span>
        </Label>
      </div>
    </RadioGroup>
  );
}

export function McpScopeBadge({ scope }: { scope: McpTokenScope }) {
  return <Badge variant={scope === 'read_write' ? 'default' : 'secondary'}>{scope === 'read_write' ? 'Read and change' : 'Read only'}</Badge>;
}

function CreateTokenDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (token: McpAccessTokenApi) => void;
}) {
  const [name, setName] = useState('');
  const [scope, setScope] = useState<McpTokenScope>('read');
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName('');
      setScope('read');
      setError(null);
    }
  }, [open]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (name.trim() === '') {
      setError('Enter a name.');
      return;
    }
    setIsSaving(true);
    try {
      onCreated(await mcpService.createToken(name.trim(), scope));
      onOpenChange(false);
    } catch (createError) {
      setError(describeError(createError));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Create MCP Token</DialogTitle>
          <DialogDescription>Tokens work only on the MCP endpoint.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="mcp-token-name">Name</Label>
            <Input
              id="mcp-token-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Claude on my laptop"
              maxLength={100}
              autoComplete="off"
            />
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
          <div className="space-y-2">
            <Label>Access</Label>
            <McpScopeChoice value={scope} onChange={setScope} idPrefix="mcp-token-scope" />
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} disabled={isSaving}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function McpTokens() {
  const { toast } = useToast();
  const [tokens, setTokens] = useState<McpAccessTokenApi[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [newToken, setNewToken] = useState<string | null>(null);
  const [revoking, setRevoking] = useState<McpAccessTokenApi | null>(null);
  const [isRevoking, setIsRevoking] = useState(false);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      setTokens(await mcpService.getTokens());
    } catch (error) {
      setLoadError(describeError(error));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreated = (token: McpAccessTokenApi) => {
    setTokens((current) => [...(current ?? []), { ...token, token: null }]);
    setNewToken(token.token);
  };

  const handleRevoke = async () => {
    if (!revoking) return;
    setIsRevoking(true);
    try {
      await mcpService.revokeToken(revoking.id);
      setTokens((current) => (current ?? []).filter((token) => token.id !== revoking.id));
      toast({ title: 'MCP token revoked' });
      setRevoking(null);
    } catch (error) {
      toast({ variant: 'destructive', title: 'Failed to revoke the MCP token', description: describeError(error) });
    } finally {
      setIsRevoking(false);
    }
  };

  return (
    <div className="space-y-2">
      <Label>Tokens</Label>
      {loadError ? (
        <LoadError message={loadError} onRetry={load} />
      ) : tokens === null ? (
        <Skeleton className="h-16 w-full" />
      ) : tokens.length === 0 ? (
        <p className="text-sm text-muted-foreground">No tokens yet. Assistants are refused without one.</p>
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border">
          {tokens.map((token) => (
            <li key={token.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
              <div className="min-w-0 space-y-1">
                <p className="flex flex-wrap items-center gap-2 font-medium">
                  {token.name}
                  <McpScopeBadge scope={token.scope} />
                </p>
                <p className="break-all font-mono text-xs text-muted-foreground">{token.preview}</p>
                <p className="text-xs text-muted-foreground">
                  Created <DateTimeDisplay date={token.createdAt} showTimezone={false} />
                  {' · '}
                  {token.lastUsedAt ? (
                    <>
                      Last used <DateTimeDisplay date={token.lastUsedAt} showTimezone={false} />
                    </>
                  ) : (
                    'Never used'
                  )}
                </p>
              </div>
              <Button type="button" variant="ghost" size="sm" onClick={() => setRevoking(token)} className="text-destructive hover:text-destructive">
                <Trash2 className="mr-2 h-4 w-4" />
                Revoke
              </Button>
            </li>
          ))}
        </ul>
      )}
      {tokens !== null && (
        <Button type="button" variant="outline" size="sm" onClick={() => setCreateOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Create MCP Token
        </Button>
      )}

      <CreateTokenDialog open={createOpen} onOpenChange={setCreateOpen} onCreated={handleCreated} />
      <OneTimeSecretDialog
        title="MCP Token Created"
        description="Copy the token now. It is stored as a hash and cannot be shown again."
        secret={newToken}
        onClose={() => setNewToken(null)}
      />

      <AlertDialog open={revoking !== null} onOpenChange={(open) => !open && setRevoking(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke {revoking?.name}?</AlertDialogTitle>
            <AlertDialogDescription>Assistants using this token will be refused.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isRevoking}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                handleRevoke();
              }}
              disabled={isRevoking}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isRevoking ? 'Revoking...' : 'Revoke'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function McpConnections() {
  const { toast } = useToast();
  const [connections, setConnections] = useState<McpConnectionApi[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [disconnecting, setDisconnecting] = useState<McpConnectionApi | null>(null);
  const [isDisconnecting, setIsDisconnecting] = useState(false);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      setConnections(await mcpService.getConnections());
    } catch (error) {
      setLoadError(describeError(error));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleDisconnect = async () => {
    if (!disconnecting) return;
    setIsDisconnecting(true);
    try {
      await mcpService.disconnect(disconnecting.id);
      setConnections((current) => (current ?? []).filter((connection) => connection.id !== disconnecting.id));
      toast({ title: 'App disconnected' });
      setDisconnecting(null);
    } catch (error) {
      toast({ variant: 'destructive', title: 'Failed to disconnect the app', description: describeError(error) });
    } finally {
      setIsDisconnecting(false);
    }
  };

  return (
    <div className="space-y-2">
      <Label>Connected Apps</Label>
      {loadError ? (
        <LoadError message={loadError} onRetry={load} />
      ) : connections === null ? (
        <Skeleton className="h-16 w-full" />
      ) : connections.length === 0 ? (
        <p className="text-sm text-muted-foreground">No apps yet. An app that signs in with OAuth shows up here once you allow it.</p>
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border">
          {connections.map((connection) => (
            <li key={connection.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
              <div className="min-w-0 space-y-1">
                <p className="flex flex-wrap items-center gap-2 font-medium">
                  {connection.name}
                  <McpScopeBadge scope={connection.scope} />
                </p>
                <p className="break-all text-xs text-muted-foreground">Signed in from {connection.redirectHost}</p>
                <p className="text-xs text-muted-foreground">
                  Allowed <DateTimeDisplay date={connection.createdAt} showTimezone={false} />
                  {' · '}
                  {connection.lastUsedAt ? (
                    <>
                      Last used <DateTimeDisplay date={connection.lastUsedAt} showTimezone={false} />
                    </>
                  ) : (
                    'Never used'
                  )}
                </p>
              </div>
              <Button type="button" variant="ghost" size="sm" onClick={() => setDisconnecting(connection)} className="text-destructive hover:text-destructive">
                <Unplug className="mr-2 h-4 w-4" />
                Disconnect
              </Button>
            </li>
          ))}
        </ul>
      )}

      <AlertDialog open={disconnecting !== null} onOpenChange={(open) => !open && setDisconnecting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Disconnect {disconnecting?.name}?</AlertDialogTitle>
            <AlertDialogDescription>Its tokens stop working at once. To use it again, connect it again from the app.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDisconnecting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                handleDisconnect();
              }}
              disabled={isDisconnecting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDisconnecting ? 'Disconnecting...' : 'Disconnect'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export function McpCard({ settings, onSaved }: McpCardProps) {
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const endpoint = absoluteApiUrl(API_BASE_URL, API_ENDPOINTS.mcp);
  const legacy = settings.mode === 'legacy';

  const toggle = async (enabled: boolean) => {
    setIsSaving(true);
    try {
      onSaved(await platformService.updateSettings({ mcpEnabled: enabled }));
    } catch (error) {
      toast({ variant: 'destructive', title: 'Failed to save the settings', description: describeError(error) });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-2">
            <Bot className="h-5 w-5 shrink-0" />
            MCP
          </span>
          <Switch
            checked={settings.mcpEnabled}
            onCheckedChange={toggle}
            disabled={isSaving || legacy}
            aria-label="Toggle MCP endpoint"
          />
        </CardTitle>
        <CardDescription>Let AI assistants work with your domains and reports through the Model Context Protocol.</CardDescription>
      </CardHeader>
      {legacy ? (
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Run the installer to generate <code className="font-mono text-xs">APP_ENCRYPTION_KEY</code> before turning MCP on.
          </p>
        </CardContent>
      ) : (
        settings.mcpEnabled && (
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label>Endpoint</Label>
              <CopyField value={endpoint} label="MCP endpoint" />
              <p className="text-sm text-muted-foreground">
                Streamable HTTP. Assistants sign in with an MCP token as a Bearer token, or with OAuth: in claude.ai, add the endpoint as a
                custom connector, and allow it here when it asks.
              </p>
            </div>
            <Example>{`claude mcp add --transport http dmarco ${endpoint} \\
  --header "Authorization: Bearer <mcp token>"`}</Example>
            <Alert>
              <Info className="h-4 w-4" />
              <AlertDescription>
                Reports are written by other mail systems. Text in them, such as organization names, reaches the assistant as it is.
                Give change access only to an assistant that asks before it acts.
              </AlertDescription>
            </Alert>
            <McpConnections />
            <McpTokens />
          </CardContent>
        )
      )}
    </Card>
  );
}
