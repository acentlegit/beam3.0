/**
 * Matrix Widget API handshake hook — auto-authenticates when the widget
 * runs inside Element's iframe.
 *
 * Simplified from apps/element-maps-widget/src/widget/use-widget-api.ts.
 * The full version handles retry/reload recovery; this example keeps the
 * core flow: detect iframe → negotiate capabilities → request OIDC token.
 */

import { useEffect, useState } from 'react';
import { WidgetApi } from 'matrix-widget-api';

export type WidgetApiState =
  | { kind: 'unsupported' }
  | { kind: 'pending' }
  | { kind: 'ready'; accessToken: string; matrixServerName: string }
  | { kind: 'error'; message: string };

const hasParentWindow = (): boolean => {
  if (typeof globalThis === 'undefined') return false;
  const w = globalThis as { parent?: unknown; self?: unknown };
  return Boolean(w.parent && w.parent !== w.self);
};

let handshakeInFlight: Promise<{
  access_token: string;
  matrix_server_name: string;
}> | null = null;

export function primeWidgetHandshake(): void {
  if (handshakeInFlight) return;
  if (!hasParentWindow()) return;
  const promise = runHandshake();
  promise.catch(() => {
    if (handshakeInFlight === promise) handshakeInFlight = null;
  });
  handshakeInFlight = promise;
}

async function runHandshake(): Promise<{
  access_token: string;
  matrix_server_name: string;
}> {
  const params = new URLSearchParams(globalThis.location?.search ?? '');

  const widgetIdParam = params.get('widgetId');
  const widgetId =
    widgetIdParam && !widgetIdParam.startsWith('$') ? widgetIdParam : null;

  const parentUrlParam = params.get('parentUrl');
  let clientOrigin: string | null = null;
  if (parentUrlParam && !parentUrlParam.startsWith('$')) {
    try {
      clientOrigin = new URL(parentUrlParam).origin;
    } catch {
      clientOrigin = null;
    }
  }

  const api = new WidgetApi(widgetId, clientOrigin);
  if (!clientOrigin) {
    api.transport.targetOrigin = '*';
  }

  api.start();

  await new Promise<void>((resolve, reject) => {
    api.once('ready', () => resolve());
    setTimeout(() => reject(new Error('Widget API handshake timeout')), 30_000);
  });

  const credentials = await api.requestOpenIDConnectToken();
  if (!credentials.access_token || !credentials.matrix_server_name) {
    throw new Error('Widget API returned incomplete OIDC credentials');
  }
  return {
    access_token: credentials.access_token,
    matrix_server_name: credentials.matrix_server_name,
  };
}

export function useWidgetApi(): WidgetApiState {
  const isInsideIframe = hasParentWindow();
  const [state, setState] = useState<WidgetApiState>(() =>
    isInsideIframe ? { kind: 'pending' } : { kind: 'unsupported' },
  );

  useEffect(() => {
    if (!isInsideIframe) return;
    let cancelled = false;

    if (!handshakeInFlight) primeWidgetHandshake();
    if (!handshakeInFlight) {
      setState({ kind: 'error', message: 'Not inside an iframe' });
      return;
    }

    handshakeInFlight
      .then(token => {
        if (cancelled) return;
        setState({
          kind: 'ready',
          accessToken: token.access_token,
          matrixServerName: token.matrix_server_name,
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setState({
          kind: 'error',
          message: err instanceof Error ? err.message : String(err),
        });
      });

    return () => {
      cancelled = true;
    };
  }, [isInsideIframe]);

  return state;
}
