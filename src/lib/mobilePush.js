/**
 * Capacitor Push Notifications — native only.
 * Registers FCM/APNs token with POST /api/push/register and routes taps via navigateBridge.
 */
import { Capacitor } from '@capacitor/core';
import { navigateInApp } from '@/lib/navigateBridge';
import { registerPushDevice } from '@/lib/callsApi';

let listenersAttached = false;

export async function initMobilePush() {
  if (!Capacitor.isNativePlatform()) return;

  const { PushNotifications } = await import('@capacitor/push-notifications');

  const perm = await PushNotifications.requestPermissions();
  if (perm.receive !== 'granted') return;

  if (!listenersAttached) {
    listenersAttached = true;

    PushNotifications.addListener('registration', async ({ value }) => {
      try {
        const platform = Capacitor.getPlatform() === 'ios' ? 'ios' : 'android';
        await registerPushDevice(value, platform);
      } catch (e) {
        console.warn('Push token registration failed:', e?.message || e);
      }
    });

    PushNotifications.addListener('registrationError', (err) => {
      console.warn('Push registrationError:', err);
    });

    PushNotifications.addListener('pushNotificationActionPerformed', (event) => {
      const data = event.notification?.data || {};
      const path = data.path || (data.channelName ? `/call/${encodeURIComponent(data.channelName)}` : '');
      if (path && path.startsWith('/')) navigateInApp(path);
    });
  }

  await PushNotifications.register();
}
