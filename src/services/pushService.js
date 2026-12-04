import { supabase, isSupabaseConfigured } from '../lib/supabase';

const vapidPublicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY;

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function arrayBufferToBase64(buffer) {
  if (!buffer) return '';
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}

export const pushService = {
  isSupported() {
    return (
      typeof window !== 'undefined' &&
      'serviceWorker' in navigator &&
      'PushManager' in window &&
      'Notification' in window
    );
  },

  isVapidConfigured() {
    return Boolean(vapidPublicKey && !vapidPublicKey.includes('your-vapid-public-key'));
  },

  async registerServiceWorker() {
    if (!this.isSupported()) {
      throw new Error('Background push notifications are not supported on this browser.');
    }
    const registration = await navigator.serviceWorker.register('/sw.js');
    await navigator.serviceWorker.ready;
    return registration;
  },

  async getStatus(userId) {
    if (!this.isSupported()) {
      return { supported: false, permission: 'unsupported', subscribed: false };
    }

    const permission = Notification.permission;
    const registration = await navigator.serviceWorker.getRegistration('/sw.js');
    const existingSub = registration ? await registration.pushManager.getSubscription() : null;

    if (!existingSub || !userId || !isSupabaseConfigured || !supabase) {
      return { supported: true, permission, subscribed: false };
    }

    const { data } = await supabase
      .from('push_subscriptions')
      .select('id, is_active')
      .eq('user_id', userId)
      .eq('endpoint', existingSub.endpoint)
      .maybeSingle();

    return {
      supported: true,
      permission,
      subscribed: Boolean(existingSub && data?.is_active)
    };
  },

  async subscribe(userId) {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Supabase is not configured.');
    }
    if (!this.isSupported()) {
      throw new Error('This browser does not support background push notifications.');
    }
    if (!this.isVapidConfigured()) {
      throw new Error('VAPID public key is not configured in .env (VITE_VAPID_PUBLIC_KEY).');
    }

    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      throw new Error(
        permission === 'denied'
          ? 'Notifications are blocked in browser settings. Please allow notifications for this site.'
          : 'Notification permission was dismissed.'
      );
    }

    const registration = await this.registerServiceWorker();
    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey)
      });
    }

    const p256dh = arrayBufferToBase64(subscription.getKey('p256dh'));
    const auth = arrayBufferToBase64(subscription.getKey('auth'));

    const { error } = await supabase.from('push_subscriptions').upsert(
      {
        user_id: userId,
        endpoint: subscription.endpoint,
        p256dh,
        auth,
        user_agent: navigator.userAgent.slice(0, 250),
        is_active: true,
        updated_at: new Date().toISOString()
      },
      { onConflict: 'user_id,endpoint' }
    );

    if (error) throw error;
    return { permission, subscribed: true };
  },

  async unsubscribe(userId) {
    if (!this.isSupported()) return;
    const registration = await navigator.serviceWorker.getRegistration('/sw.js');
    const existingSub = registration ? await registration.pushManager.getSubscription() : null;

    if (existingSub) {
      const endpoint = existingSub.endpoint;
      await existingSub.unsubscribe();
      if (userId && isSupabaseConfigured && supabase) {
        await supabase
          .from('push_subscriptions')
          .update({ is_active: false, updated_at: new Date().toISOString() })
          .eq('user_id', userId)
          .eq('endpoint', endpoint);
      }
    }
  },

  async sendTestPush() {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Supabase is not configured.');
    }
    const { data, error } = await supabase.functions.invoke('send-water-reminders', {
      body: { action: 'test' }
    });
    if (error) throw new Error(error.message || 'Failed to send test push notification.');
    if (data?.error) throw new Error(data.error);
    return data;
  }
};
