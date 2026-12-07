/**
 * Where to go once signed in: the page that sent the browser to sign in, with
 * its query, such as an app's request to connect. Only a page of the
 * dashboard, never another site.
 */
export function redirectAfterSignIn(state: unknown): string {
  const authState = state as
    | { from?: { pathname?: string; search?: string; hash?: string }; redirectTo?: string }
    | null;
  const target = authState?.redirectTo
    ?? (authState?.from ? `${authState.from.pathname ?? ''}${authState.from.search ?? ''}${authState.from.hash ?? ''}` : '');

  // A second slash or a backslash would make it an address on another host.
  return /^\/(?![/\\])/.test(target) ? target : '/dashboard';
}
