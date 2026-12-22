'use client';
import { PageHeader } from '@/components/ui';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { ErrorState, useToast } from '@/components/feedback';

const b64 = (s) => Uint8Array.from(atob((s + '='.repeat((4 - (s.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

export default function Notifications() {
  const toast = useToast(); const [loadErr, setLoadErr] = useState('');
  const [d, setD] = useState(null); const [prefs, setPrefs] = useState(null); const [msg, setMsg] = useState('');
  const load = () => api('/notifications').then(setD).catch((e) => setLoadErr(e.message));
  useEffect(() => { load().then(() => api('/notifications/read-all', { method: 'POST' })); api('/notifications/prefs').then(setPrefs).catch((e) => setLoadErr(e.message)); }, []);

  async function savePrefs(next) {
    const prev = prefs; setPrefs(next);
    try { await api('/notifications/prefs', { method: 'PUT', body: { budget_alerts: !!next.budget_alerts, push_enabled: !!next.push_enabled, recurring_reminders: next.recurring_reminders !== 0 && next.recurring_reminders !== false, monthly_summary: next.monthly_summary !== 0 && next.monthly_summary !== false, sync_status: next.sync_status !== 0 && next.sync_status !== false, daily_reminder: next.daily_reminder !== 0 && next.daily_reminder !== false } }); toast('Preferences saved'); }
    catch (e) { setPrefs(prev); toast(e.message, 'error'); }
  }

  async function enablePush() {
    setMsg('');
    try {
      if (!('serviceWorker' in navigator) || !('PushManager' in window)) return setMsg('Push is not supported on this browser.');
      if (!prefs.push_available) return setMsg('Push is not configured on the server (VAPID keys missing).');
      if ((await Notification.requestPermission()) !== 'granted') return setMsg('Permission denied. Enable notifications in browser settings.');
      const reg = await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(prefs.vapid_public_key) }));
      await api('/notifications/subscribe', { method: 'POST', body: sub.toJSON() });
      setMsg('Push notifications enabled on this device.');
    } catch (e) { setMsg(e.message); }
  }

  if (loadErr) return <ErrorState message={loadErr} onRetry={() => location.reload()} />;
  if (!d || !prefs) return <div className="space-y-3"><div className="h-24 rounded-2xl bg-white/70 animate-pulse" /><div className="h-16 rounded-2xl bg-white/70 animate-pulse" /></div>;
  return (
    <div className="space-y-3">
      <PageHeader title="Notifications" />
      <div className="card space-y-2 text-sm">
        <label className="flex justify-between"><span>Daily reminder at 7 pm (log today&apos;s expenses)</span><input type="checkbox" checked={prefs.daily_reminder !== 0 && prefs.daily_reminder !== false} onChange={(e) => savePrefs({ ...prefs, daily_reminder: e.target.checked })} /></label>
        <label className="flex justify-between"><span>Budget alerts (80% and 100%)</span><input type="checkbox" checked={!!prefs.budget_alerts} onChange={(e) => savePrefs({ ...prefs, budget_alerts: e.target.checked })} /></label>
        <label className="flex justify-between"><span>Recurring reminders (due tomorrow / added)</span><input type="checkbox" checked={prefs.recurring_reminders !== 0 && prefs.recurring_reminders !== false} onChange={(e) => savePrefs({ ...prefs, recurring_reminders: e.target.checked })} /></label>
        <label className="flex justify-between"><span>Monthly summary</span><input type="checkbox" checked={prefs.monthly_summary !== 0 && prefs.monthly_summary !== false} onChange={(e) => savePrefs({ ...prefs, monthly_summary: e.target.checked })} /></label>
        <label className="flex justify-between"><span>Offline sync status</span><input type="checkbox" checked={prefs.sync_status !== 0 && prefs.sync_status !== false} onChange={(e) => savePrefs({ ...prefs, sync_status: e.target.checked })} /></label>
        <label className="flex justify-between"><span>Push notifications</span><input type="checkbox" checked={!!prefs.push_enabled} onChange={(e) => savePrefs({ ...prefs, push_enabled: e.target.checked })} /></label>
        <button className="text-indigo-600" onClick={enablePush}>Enable push on this device</button>
        {msg && <p className="text-xs text-gray-600">{msg}</p>}
      </div>
      {!d.items.length && <p className="text-sm text-gray-400">No notifications yet.</p>}
      {d.items.map((n) => (
        <div key={n.id} className={`card text-sm ${n.read_at ? '' : 'border-l-4 border-indigo-500'}`}>
          <p className="font-medium">{n.title}</p><p className="text-gray-600">{n.body}</p><p className="text-xs text-gray-400 mt-1">{n.created_at}</p></div>))}
    </div>
  );
}
