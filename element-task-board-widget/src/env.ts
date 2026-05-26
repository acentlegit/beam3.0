export function readEnv() {
  return {
    widgetAuthUrl:
      (import.meta as unknown as { env: Record<string, string> }).env
        .VITE_WIDGET_AUTH_URL ?? 'https://matrix.sandbox.beamdev.hu/widget-auth',
    defaultEcosystem:
      (import.meta as unknown as { env: Record<string, string> }).env
        .VITE_DEFAULT_ECOSYSTEM ?? 'sandbox',
  };
}
