/**
 * Renders a single sensor's readings with threshold-based coloring.
 *
 * - Green: value within normal range.
 * - Yellow: value exceeds the "warn" threshold.
 * - Red: value exceeds the "critical" threshold.
 */

interface Reading {
  value: number;
  unit: string;
}

interface SensorCardProps {
  name: string;
  readings: Record<string, Reading | undefined>;
  thresholds: Record<string, { warn: number; critical: number }>;
}

function getStatus(
  value: number,
  threshold?: { warn: number; critical: number },
): 'normal' | 'warn' | 'critical' {
  if (!threshold) return 'normal';
  if (value >= threshold.critical) return 'critical';
  if (value >= threshold.warn) return 'warn';
  return 'normal';
}

const CHANNEL_ICONS: Record<string, string> = {
  temperature: 'T',
  humidity: 'H',
  battery: 'B',
};

export function SensorCard({ name, readings, thresholds }: SensorCardProps) {
  const channels = Object.keys(thresholds);
  const hasData = channels.some(ch => readings[ch] !== undefined);

  return (
    <div className="sensor-card">
      <h3 className="sensor-card-title">{name}</h3>
      {!hasData && <div className="sensor-card-waiting">Waiting for data...</div>}
      <div className="sensor-card-channels">
        {channels.map(channel => {
          const reading = readings[channel];
          if (!reading) return null;

          const status = getStatus(reading.value, thresholds[channel]);

          return (
            <div key={channel} className={`sensor-reading sensor-reading--${status}`}>
              <span className="sensor-reading-icon">
                {CHANNEL_ICONS[channel] ?? channel[0]?.toUpperCase()}
              </span>
              <span className="sensor-reading-label">{channel}</span>
              <span className="sensor-reading-value">
                {reading.value.toFixed(1)}
                <small>{reading.unit}</small>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
