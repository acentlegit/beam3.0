/**
 * Demonstrates webhook, notification, and scheduler integration.
 *
 * These features enable external systems to react to events on the
 * task board:
 *
 *   - Webhooks: register a URL that receives POST callbacks when tasks
 *     change. Useful for Slack/Discord notifications, CI triggers, etc.
 *   - Notifications: send in-app notifications to board members.
 *   - Scheduler: create periodic jobs (e.g. daily standup reminders,
 *     weekly overdue task reports).
 */

import type { BeamCoreClient } from '@beaml1ve/app-sdk';

interface WebhookResponse {
  objectId?: string;
  webhookId?: string;
  [key: string]: unknown;
}

interface ScheduleResponse {
  objectId?: string;
  scheduleId?: string;
  [key: string]: unknown;
}

export async function setupIntegrations(
  beamCore: BeamCoreClient,
  pageId: string,
): Promise<void> {
  console.log('\nSetting up integrations...');

  // --- Webhooks ---
  // Register a webhook that fires when the task board page changes.
  // In production, this URL would be your server's callback endpoint.
  let webhookId: string | undefined;
  try {
    const webhook = await beamCore.webhook.create<WebhookResponse>({
      name: `task-board-${pageId}-changes`,
      url: 'https://example.com/hooks/task-board',
      events: ['page.updated'],
      metadata: { pageId, type: 'task-board' },
    });
    webhookId = webhook.objectId ?? webhook.webhookId;
    console.log(`  Webhook created: ${webhookId}`);
    console.log('    URL: https://example.com/hooks/task-board');
    console.log('    Events: page.updated');
  } catch (err) {
    console.log(`  webhook.create: ${(err as Error).message}`);
  }

  // Read back the webhook to verify it was stored.
  if (webhookId) {
    try {
      const stored = await beamCore.webhook.get<WebhookResponse>({
        webhookId,
      });
      console.log(`  Webhook verified: ${stored.objectId ?? webhookId}`);
    } catch (err) {
      console.log(`  webhook.get: ${(err as Error).message}`);
    }
  }

  // --- Notifications ---
  // Send a notification to a board member about a task assignment.
  try {
    await beamCore.notification.send({
      userId: 'bob',
      title: 'Task assigned',
      body: 'You have been assigned "Add dark mode support" (high priority).',
      data: {
        type: 'task-assignment',
        pageId,
        taskId: 'task-5',
      },
    });
    console.log('  Notification sent to bob: task assignment');
  } catch (err) {
    console.log(`  notification.send: ${(err as Error).message}`);
  }

  // --- Scheduler ---
  // Create a daily schedule that could trigger a standup reminder.
  // In a real app, the schedule's callback would call your backend
  // which then sends reminders via pageMessaging or notifications.
  try {
    const schedule = await beamCore.scheduler.create<ScheduleResponse>({
      name: `task-board-${pageId}-standup`,
      cron: '0 9 * * 1-5',
      timezone: 'Europe/Budapest',
      metadata: {
        type: 'standup-reminder',
        pageId,
        message: 'Daily standup: review your in-progress tasks!',
      },
    });
    const scheduleId = schedule.objectId ?? schedule.scheduleId;
    console.log(`  Schedule created: ${scheduleId}`);
    console.log('    Cron: 0 9 * * 1-5 (weekdays at 9:00 Budapest time)');
  } catch (err) {
    console.log(`  scheduler.create: ${(err as Error).message}`);
  }

  // Clean up the webhook (in a real app you'd keep it).
  if (webhookId) {
    try {
      await beamCore.webhook.delete({ webhookId });
      console.log(`  Webhook ${webhookId} cleaned up`);
    } catch (err) {
      console.log(`  webhook.delete: ${(err as Error).message}`);
    }
  }
}
