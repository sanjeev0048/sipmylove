import React, { useState, useEffect, useRef } from 'react';
import { Bell, Send } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { pushService } from '../services/pushService';

const RemindersPage = () => {
  const { user, reminders, setReminders, saveReminders } = useApp();
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushError, setPushError] = useState(null);
  const [pushInfo, setPushInfo] = useState(null);
  const [pushStatus, setPushStatus] = useState(() => ({
    supported: pushService.isSupported(),
    permission: typeof Notification !== 'undefined' ? Notification.permission : 'unsupported',
    subscribed: false
  }));
  const savedTimerRef = useRef(null);

  useEffect(() => {
    let mounted = true;
    if (user?.id) {
      pushService
        .getStatus(user.id)
        .then((status) => {
          if (mounted) setPushStatus(status);
        })
        .catch(() => {});
    }
    return () => {
      mounted = false;
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    };
  }, [user?.id]);

  const toggleReminders = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const next = { ...reminders, enabled: !reminders.enabled };
      await saveReminders(next);
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const ok = await saveReminders({
        ...reminders,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || reminders.timezone || 'UTC'
      });
      if (ok) {
        setSavedMsg(true);
        if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
        savedTimerRef.current = setTimeout(() => setSavedMsg(false), 2500);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleEnablePush = async () => {
    if (!user?.id || pushBusy) return;
    setPushBusy(true);
    setPushError(null);
    setPushInfo(null);
    try {
      const result = await pushService.subscribe(user.id);
      setPushStatus({ supported: true, permission: result.permission, subscribed: result.subscribed });
      setPushInfo('Background push notifications enabled on this device! 💕');
    } catch (err) {
      setPushStatus((prev) => ({
        ...prev,
        permission: typeof Notification !== 'undefined' ? Notification.permission : prev.permission
      }));
      setPushError(err.message || 'Could not enable background notifications.');
    } finally {
      setPushBusy(false);
    }
  };

  const handleDisablePush = async () => {
    if (!user?.id || pushBusy) return;
    setPushBusy(true);
    setPushError(null);
    setPushInfo(null);
    try {
      await pushService.unsubscribe(user.id);
      setPushStatus((prev) => ({ ...prev, subscribed: false }));
      setPushInfo('Background push disabled on this device.');
    } catch (err) {
      setPushError(err.message || 'Could not disable push notifications.');
    } finally {
      setPushBusy(false);
    }
  };

  const handleSendTestPush = async () => {
    if (pushBusy) return;
    setPushBusy(true);
    setPushError(null);
    setPushInfo(null);
    try {
      await pushService.sendTestPush();
      setPushInfo('Test romantic push sent! Check your device notifications 💧❤️');
    } catch (err) {
      setPushError(err.message || 'Failed to send test push.');
    } finally {
      setPushBusy(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-8 space-y-6 animate-fade-in">
      <div className="text-center">
        <h1 className="text-2xl font-extrabold text-rose-900 max-md:text-rose-50 font-serif">Gentle Reminder Settings 🔔</h1>
        <p className="text-xs text-rose-500 max-md:text-pink-200/80 mt-1">Configure soft notifications to keep hydration effortless.</p>
      </div>

      <form onSubmit={handleSave} className="bg-white/80 max-md:bg-white/[0.07] backdrop-blur-md rounded-3xl max-md:rounded-[26px] p-4 sm:p-6 border border-rose-100 max-md:border-pink-300/20 max-md:shadow-[0_12px_36px_-10px_rgba(244,63,94,0.3)] shadow-sm space-y-6">
        {/* Toggle Master Switch */}
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-rose-100 max-md:border-pink-300/15">
          <div className="min-w-0">
            <p className="font-bold text-rose-900 max-md:text-rose-50 text-sm">Enable Hydration Reminders</p>
            <p className="text-xs text-rose-400 max-md:text-pink-200/75">Receive soft prompts while the app is open in your browser</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={reminders.enabled}
            aria-label="Enable hydration reminders"
            disabled={saving}
            onClick={toggleReminders}
            className={`w-12 h-6 shrink-0 flex items-center rounded-full p-1 transition-colors disabled:opacity-60 ${
              reminders.enabled ? 'bg-rose-500' : 'bg-slate-200'
            }`}
          >
            <div
              className={`w-4 h-4 bg-white rounded-full shadow-md transform transition-transform ${
                reminders.enabled ? 'translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Background Web Push Notification Permission */}
        <div className="p-4 bg-rose-50/70 max-md:bg-white/5 rounded-2xl max-md:rounded-[20px] border border-rose-100 max-md:border-pink-300/20 text-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <p className="font-bold text-rose-900 max-md:text-rose-50 flex items-center gap-1.5">
                <Bell className="w-3.5 h-3.5 text-rose-500 max-md:text-pink-300" />
                Background Phone &amp; Browser Push
              </p>
              <p className="text-[11px] text-rose-600 max-md:text-pink-200/80 leading-relaxed">
                Get cute hydration reminders on your phone even when SipMyLove is closed 💕
              </p>
              <p className="text-[11px] text-rose-500 max-md:text-pink-200/75">
                Status:{' '}
                <span className="font-bold uppercase">
                  {!pushStatus.supported
                    ? 'Unsupported'
                    : pushStatus.subscribed
                      ? 'Enabled (Background Active ✨)'
                      : pushStatus.permission === 'denied'
                        ? 'Blocked in Browser'
                        : 'Disabled'}
                </span>
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              {pushStatus.subscribed ? (
                <>
                  <button
                    type="button"
                    onClick={handleSendTestPush}
                    disabled={pushBusy}
                    className="px-3 py-2 sm:py-1.5 bg-gradient-to-r from-rose-500 to-pink-500 text-white font-bold rounded-full md:rounded-xl hover:opacity-95 disabled:opacity-50 flex items-center gap-1"
                  >
                    <Send className="w-3 h-3" />
                    <span>{pushBusy ? 'Sending...' : 'Test Push'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDisablePush}
                    disabled={pushBusy}
                    className="px-3 py-2 sm:py-1.5 bg-white max-md:bg-white/10 border border-rose-200 max-md:border-pink-300/25 text-rose-700 max-md:text-pink-100 font-bold rounded-full md:rounded-xl hover:bg-rose-50 disabled:opacity-50"
                  >
                    Disable
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleEnablePush}
                  disabled={!pushStatus.supported || pushBusy}
                  className="w-full sm:w-auto px-4 py-2 sm:py-1.5 bg-gradient-to-r from-rose-500 to-pink-500 text-white font-bold rounded-full md:rounded-xl hover:opacity-95 disabled:opacity-50"
                >
                  {pushBusy ? 'Enabling...' : 'Enable Notifications'}
                </button>
              )}
            </div>
          </div>

          {pushStatus.permission === 'denied' && (
            <p className="text-[11px] text-amber-700 max-md:text-amber-200 bg-amber-50 max-md:bg-amber-500/15 px-3 py-2 rounded-xl border border-amber-200 max-md:border-amber-300/25">
              Notifications are currently blocked in your browser settings. Tap the lock icon in your browser address bar and allow Notifications to receive background reminders.
            </p>
          )}
          {pushError && (
            <p className="text-[11px] font-semibold text-red-600 max-md:text-rose-300">{pushError}</p>
          )}
          {pushInfo && (
            <p className="text-[11px] font-semibold text-emerald-600 max-md:text-emerald-300">{pushInfo}</p>
          )}
        </div>

        {/* Schedule Slots */}
        <div className="space-y-4">
          <h3 className="text-xs font-bold text-rose-900 uppercase tracking-wider">Scheduled Times</h3>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-rose-50/50 rounded-2xl border border-rose-100 text-xs">
            <span className="font-semibold text-rose-900">Morning Gentle Sip 🌅</span>
            <input
              type="text"
              value={reminders.morning}
              onChange={(e) => setReminders({ ...reminders, morning: e.target.value })}
              className="w-full sm:w-28 px-2.5 py-1.5 bg-white border border-rose-200 rounded-lg text-rose-700 font-bold text-center"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-rose-50/50 rounded-2xl border border-rose-100 text-xs">
            <span className="font-semibold text-rose-900">Afternoon Boost ☀️</span>
            <input
              type="text"
              value={reminders.afternoon}
              onChange={(e) => setReminders({ ...reminders, afternoon: e.target.value })}
              className="w-full sm:w-28 px-2.5 py-1.5 bg-white border border-rose-200 rounded-lg text-rose-700 font-bold text-center"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-rose-50/50 rounded-2xl border border-rose-100 text-xs">
            <span className="font-semibold text-rose-900">Evening Care 🌙</span>
            <input
              type="text"
              value={reminders.evening}
              onChange={(e) => setReminders({ ...reminders, evening: e.target.value })}
              className="w-full sm:w-28 px-2.5 py-1.5 bg-white border border-rose-200 rounded-lg text-rose-700 font-bold text-center"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full py-3.5 bg-gradient-to-r from-rose-500 to-pink-500 max-md:to-fuchsia-500 text-white text-xs font-bold rounded-full md:rounded-2xl shadow-md shadow-rose-200 max-md:shadow-[0_8px_24px_rgba(244,63,94,0.4)] hover:opacity-95 disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save Reminder Settings'}
        </button>

        {savedMsg && (
          <p className="text-center text-xs font-bold text-emerald-600">✓ Reminder settings saved!</p>
        )}
      </form>
    </div>
  );
};

export default RemindersPage;
