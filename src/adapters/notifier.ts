/** Optional system notifications (opt-in). Firefox shows no action buttons, so a click only focuses the tab. */
export type NotificationSupport = 'unsupported' | NotificationPermission;

export const notificationSupport = (): NotificationSupport =>
  'Notification' in window ? Notification.permission : 'unsupported';

export async function requestNotificationPermission(): Promise<NotificationSupport> {
  if (!('Notification' in window)) return 'unsupported';
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export function showNotification(title: string, body: string): void {
  if (notificationSupport() !== 'granted') return;
  try {
    const n = new Notification(title, { body, tag: 'pomodoro-break', requireInteraction: true });
    n.onclick = () => {
      window.focus();
      n.close();
    };
  } catch {
    // Some environments throw when constructing notifications; the sound still plays.
  }
}
