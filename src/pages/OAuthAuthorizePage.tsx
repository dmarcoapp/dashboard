import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AlertTriangle, Bot, Loader2 } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { McpScopeChoice } from '@/components/platform/McpCard';
import { ApiError } from '@/lib/api-client';
import { describeError } from '@/lib/api-errors';
import { OAuthRequestError, oauthService } from '@/services/oauth-service';
import type { McpTokenScope, OAuthAuthorizationApi } from '@/types/api';

type PageState =
  | { kind: 'loading' }
  | { kind: 'ready'; app: OAuthAuthorizationApi }
  | { kind: 'failed'; message: string; redirectTo: string | null };

/**
 * Where an app such as claude.ai sends the operator to allow it to use the
 * MCP endpoint (the OAuth authorization endpoint). The backend checks the
 * request; this page only shows it and passes the answer on.
 */
export default function OAuthAuthorizePage() {
  const location = useLocation();
  const params = useMemo(() => Object.fromEntries(new URLSearchParams(location.search)), [location.search]);
  const [state, setState] = useState<PageState>({ kind: 'loading' });
  const [access, setAccess] = useState<McpTokenScope>('read');
  const [deciding, setDeciding] = useState<'allow' | 'deny' | null>(null);

  useEffect(() => {
    let cancelled = false;
    oauthService
      .getAuthorization(location.search)
      .then((app) => !cancelled && setState({ kind: 'ready', app }))
      .catch((error: unknown) => {
        if (cancelled) return;
        if (error instanceof OAuthRequestError) {
          setState({ kind: 'failed', message: error.message, redirectTo: error.redirectTo });
        } else if (error instanceof ApiError && error.status === 404) {
          setState({ kind: 'failed', message: 'MCP is off. Turn it on under Platform, AI Access, then connect the app again.', redirectTo: null });
        } else {
          setState({ kind: 'failed', message: describeError(error), redirectTo: null });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [location.search]);

  const decide = async (decision: 'allow' | 'deny') => {
    setDeciding(decision);
    try {
      const { redirectTo } = await oauthService.decide(params, decision === 'allow' ? access : null);
      window.location.assign(redirectTo);
    } catch (error) {
      setDeciding(null);
      setState({
        kind: 'failed',
        message: error instanceof OAuthRequestError ? error.message : describeError(error),
        redirectTo: error instanceof OAuthRequestError ? error.redirectTo : null,
      });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md border-border/50">
        <CardHeader className="space-y-4 text-center">
          <div className="mx-auto w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
            <Bot className="w-6 h-6 text-primary" />
          </div>
          {state.kind === 'ready' ? (
            <div>
              <CardTitle className="text-2xl font-bold break-words">Connect {state.app.clientName}?</CardTitle>
              <CardDescription className="mt-2">
                It asks to use DMARCo through the MCP endpoint. When you decide, you go back to{' '}
                <span className="font-medium text-foreground break-all">{state.app.redirectHost}</span>.
              </CardDescription>
            </div>
          ) : (
            <CardTitle className="text-2xl font-bold">Connect an App</CardTitle>
          )}
        </CardHeader>

        {state.kind === 'loading' && (
          <CardContent className="flex justify-center py-6">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" aria-label="Loading" />
          </CardContent>
        )}

        {state.kind === 'failed' && (
          <>
            <CardContent>
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>{state.message}</AlertDescription>
              </Alert>
            </CardContent>
            <CardFooter className="justify-end gap-2">
              {state.redirectTo ? (
                <Button type="button" onClick={() => window.location.assign(state.redirectTo as string)}>
                  Back to the App
                </Button>
              ) : (
                <Button asChild variant="outline">
                  <Link to="/dashboard">Go to the Dashboard</Link>
                </Button>
              )}
            </CardFooter>
          </>
        )}

        {state.kind === 'ready' && (
          <>
            <CardContent className="space-y-4">
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  The app chose its name itself. Allow it only if you just started connecting it from {state.app.redirectHost}.
                </AlertDescription>
              </Alert>
              <div className="space-y-2">
                <Label>Access</Label>
                <McpScopeChoice value={access} onChange={setAccess} idPrefix="oauth-access" />
                {state.app.asksToWrite && (
                  <p className="text-sm text-muted-foreground">The app asks to change things too. Read only is enough to ask about your reports.</p>
                )}
              </div>
            </CardContent>
            <CardFooter className="justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => decide('deny')} disabled={deciding !== null}>
                {deciding === 'deny' && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Deny
              </Button>
              <Button type="button" onClick={() => decide('allow')} disabled={deciding !== null}>
                {deciding === 'allow' && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Allow
              </Button>
            </CardFooter>
          </>
        )}
      </Card>
    </div>
  );
}
