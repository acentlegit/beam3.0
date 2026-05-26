/**
 * Displays the widget's connection lifecycle state.
 *
 * Demonstrates how to surface the auth + MQTT state machine from
 * BeamWidgetProvider to the user. In production widgets you'd style
 * this with your design system; here we keep it minimal.
 */

interface ConnectionStatusProps {
  stage: 'authenticating' | 'connecting' | 'ready';
  error?: Error;
}

const STAGE_LABELS: Record<ConnectionStatusProps['stage'], string> = {
  authenticating: 'Authenticating with BeamLive...',
  connecting: 'Connecting to MQTT broker...',
  ready: 'Connected',
};

export function ConnectionStatus({ stage, error }: ConnectionStatusProps) {
  return (
    <div className={`connection-status connection-status--${stage}`}>
      <span className="connection-dot" />
      <span>{STAGE_LABELS[stage]}</span>
      {error && <span className="connection-error">{error.message}</span>}
    </div>
  );
}
