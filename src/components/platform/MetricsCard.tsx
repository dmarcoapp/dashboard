import { useState } from 'react';
import { Activity, KeyRound, Loader2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { CopyField, Example } from '@/components/platform/ApiIntakeCard';
import { OneTimeSecretDialog } from '@/components/platform/OneTimeSecretDialog';
import { useToast } from '@/hooks/use-toast';
import { API_BASE_URL, API_ENDPOINTS } from '@/lib/api-config';
import { absoluteApiUrl, describeError } from '@/lib/api-errors';
import { platformService } from '@/services/platform-service';
import type { PlatformSettingsApi } from '@/types/api';

interface MetricsCardProps {
  settings: PlatformSettingsApi;
  onSaved: (settings: PlatformSettingsApi) => void;
}

export function MetricsCard({ settings, onSaved }: MetricsCardProps) {
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const endpoint = absoluteApiUrl(API_BASE_URL, API_ENDPOINTS.metrics);
  const legacy = settings.mode === 'legacy';
  const enabled = settings.metricsEnabled ?? false;
  const tokenSet = settings.metricsTokenSet ?? false;

  const run = async (action: () => Promise<void>) => {
    setIsSaving(true);
    try {
      await action();
    } catch (error) {
      toast({ variant: 'destructive', title: 'Failed to save the settings', description: describeError(error) });
    } finally {
      setIsSaving(false);
    }
  };

  const toggle = (next: boolean) => run(async () => onSaved(await platformService.updateSettings({ metricsEnabled: next })));

  const createToken = () => run(async () => {
    setToken(await platformService.createMetricsToken());
    onSaved({ ...settings, metricsTokenSet: true });
  });

  const deleteToken = () => run(async () => {
    await platformService.deleteMetricsToken();
    onSaved({ ...settings, metricsTokenSet: false });
    toast({ title: 'Metrics token deleted' });
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-2">
            <Activity className="h-5 w-5 shrink-0" />
            Prometheus metrics
          </span>
          <Switch checked={enabled} onCheckedChange={toggle} disabled={isSaving || legacy} aria-label="Toggle metrics endpoint" />
        </CardTitle>
        <CardDescription>
          Let Prometheus scrape DMARC results, TLS sessions, failure reports, mailbox health, and queue lengths.
        </CardDescription>
      </CardHeader>
      {legacy ? (
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Run the installer to generate <code className="font-mono text-xs">APP_ENCRYPTION_KEY</code> before turning metrics on.
          </p>
        </CardContent>
      ) : (
        enabled && (
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label>Endpoint</Label>
              <CopyField value={endpoint} label="Metrics endpoint" />
              <p className="text-sm text-muted-foreground">
                Report numbers cover the last 7 full days, so they are gauges, not counters. Prometheus sends the metrics token as a Bearer token.
              </p>
            </div>
            <Example>{`scrape_configs:
  - job_name: dmarco
    scheme: ${endpoint.startsWith('https') ? 'https' : 'http'}
    metrics_path: ${new URL(endpoint, window.location.origin).pathname}
    authorization:
      credentials: <metrics token>
    static_configs:
      - targets: ['${new URL(endpoint, window.location.origin).host}']`}</Example>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" onClick={createToken} disabled={isSaving}>
                {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <KeyRound className="h-4 w-4 mr-2" />}
                {tokenSet ? 'Replace token' : 'Create token'}
              </Button>
              {tokenSet && (
                <Button variant="outline" className="text-destructive hover:text-destructive" onClick={deleteToken} disabled={isSaving}>
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete token
                </Button>
              )}
              <span className="text-sm text-muted-foreground">{tokenSet ? 'A token is set.' : 'No token yet: nothing can scrape the metrics.'}</span>
            </div>
          </CardContent>
        )
      )}
      <OneTimeSecretDialog
        title="Metrics token"
        description="Copy it now: DMARCo keeps only a hash of it. The token before it no longer works."
        secret={token}
        onClose={() => setToken(null)}
      />
    </Card>
  );
}
