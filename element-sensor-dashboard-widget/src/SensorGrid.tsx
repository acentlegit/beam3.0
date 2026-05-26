/**
 * Renders a grid of sensor cards with real-time data.
 *
 * Demonstrates:
 *   - performMqttRequest() to fetch page configuration over MQTT.
 *   - useDataSubscription() for real-time ts-object broadcast updates.
 *   - Building ResolutionBindings for the subscription hook.
 *
 * Each sensor card shows the latest temperature, humidity, and battery
 * values with color-coded threshold indicators.
 */

import { useEffect, useState } from 'react';
import {
  useBeamWidget,
  performMqttRequest,
  buildRequestTopic,
  computeReplyTopic,
  PageDataSourceType,
  type IResolvedDataPoint,
} from '@beaml1ve/widget-sdk';
import { SensorCard } from './SensorCard.js';
import { useSensorSubscription } from './useSensorSubscription.js';

interface SensorConfig {
  tsObjectId: string;
  name: string;
  channels: string[];
  thresholds: Record<string, { warn: number; critical: number }>;
}

interface DashboardConfig {
  title: string;
  sensors: SensorConfig[];
  refreshInterval: number;
  layout: string;
}

interface SensorGridProps {
  pageId: string;
}

export function SensorGrid({ pageId }: SensorGridProps) {
  const { mqtt, ecosystem, sourceId } = useBeamWidget();
  const [config, setConfig] = useState<DashboardConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch the dashboard page configuration over MQTT.
  // This is equivalent to what useMapConfig does in the maps widget,
  // but done manually here to show the underlying mechanism.
  useEffect(() => {
    if (!mqtt.client || mqtt.connectionState !== 'connected' || !sourceId) return;

    let cancelled = false;
    const fetchConfig = async () => {
      try {
        const requestTopic = buildRequestTopic({
          ecosystem,
          sourceId,
          destinationServiceId: 'page',
          topicBody: 'getPage',
        });

        const response = await performMqttRequest(mqtt.client!, {
          requestTopic,
          replyTopic: computeReplyTopic(requestTopic),
          data: { pageId, objectId: pageId },
          timeoutMs: 10_000,
        });

        if (cancelled) return;

        if (!response.status || !response.data) {
          setError('Failed to load dashboard configuration');
          setLoading(false);
          return;
        }

        const page = response.data as {
          persistent?: {
            static?: { dashboard?: DashboardConfig };
          };
        };

        let dashboard = page.persistent?.static?.dashboard as
          | DashboardConfig
          | undefined;
        if (!dashboard) {
          dashboard = createDefaultDashboard();
          await writeDefaultDashboard(
            mqtt.client!,
            ecosystem,
            sourceId!,
            pageId,
            dashboard,
          );
        }

        setConfig(dashboard);
        setLoading(false);
      } catch (err) {
        if (!cancelled) {
          setError((err as Error).message);
          setLoading(false);
        }
      }
    };

    void fetchConfig();
    return () => {
      cancelled = true;
    };
  }, [mqtt.client, mqtt.connectionState, ecosystem, sourceId, pageId]);

  if (loading) {
    return (
      <div className="sensor-grid-loading">Loading dashboard configuration...</div>
    );
  }

  if (error || !config) {
    return <div className="sensor-grid-error">Error: {error ?? 'Unknown error'}</div>;
  }

  if (config.sensors.length === 0) {
    return (
      <div className="sensor-grid-loading">
        No sensors configured on this dashboard. Run the sensor-dashboard-app backend to
        create sensors and bind them to this page.
      </div>
    );
  }

  return (
    <div className="sensor-grid">
      {config.sensors.map(sensor => (
        <SensorCardWithSubscription key={sensor.tsObjectId} sensor={sensor} />
      ))}
    </div>
  );
}

function SensorCardWithSubscription({ sensor }: { sensor: SensorConfig }) {
  const latestPoints = useSensorSubscription(sensor.tsObjectId, sensor.channels);

  const readings: Record<string, { value: number; unit: string } | undefined> = {};
  for (const channel of sensor.channels) {
    const point: IResolvedDataPoint | undefined = latestPoints.get(channel);
    if (point) {
      readings[channel] = {
        value: Number(point.rawValue),
        unit: channel === 'temperature' ? '°C' : '%',
      };
    }
  }

  return (
    <SensorCard name={sensor.name} readings={readings} thresholds={sensor.thresholds} />
  );
}

function createDefaultDashboard(): DashboardConfig {
  return {
    title: 'Sensor Dashboard',
    sensors: [
      {
        tsObjectId: 'demo-sensor-1',
        name: 'Sensor 01 — Office',
        channels: ['temperature', 'humidity', 'battery'],
        thresholds: {
          temperature: { warn: 28, critical: 35 },
          humidity: { warn: 70, critical: 85 },
          battery: { warn: 20, critical: 10 },
        },
      },
      {
        tsObjectId: 'demo-sensor-2',
        name: 'Sensor 02 — Warehouse',
        channels: ['temperature', 'humidity', 'battery'],
        thresholds: {
          temperature: { warn: 30, critical: 40 },
          humidity: { warn: 75, critical: 90 },
          battery: { warn: 25, critical: 15 },
        },
      },
      {
        tsObjectId: 'demo-sensor-3',
        name: 'Sensor 03 — Server Room',
        channels: ['temperature', 'humidity', 'battery'],
        thresholds: {
          temperature: { warn: 25, critical: 30 },
          humidity: { warn: 50, critical: 65 },
          battery: { warn: 15, critical: 5 },
        },
      },
    ],
    refreshInterval: 5000,
    layout: 'grid',
  };
}

async function writeDefaultDashboard(
  client: Parameters<typeof performMqttRequest>[0],
  ecosystem: string,
  sourceId: string,
  pageId: string,
  dashboard: DashboardConfig,
): Promise<void> {
  try {
    const topic = buildRequestTopic({
      ecosystem,
      sourceId,
      destinationServiceId: 'page',
      topicBody: 'updatePage',
    });
    await performMqttRequest(client, {
      requestTopic: topic,
      replyTopic: computeReplyTopic(topic),
      data: {
        pageId,
        objectId: pageId,
        changes: [
          { op: 'add', path: '/persistent/static/dashboard', value: dashboard },
        ],
      },
      timeoutMs: 10_000,
    });
  } catch {
    // Best-effort — the dashboard is already in local state.
  }
}
