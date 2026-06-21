import { useEffect, useState } from 'react';
import { adminApi } from '../api/client';
import { Link } from 'react-router-dom';

export default function SystemHealth() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const check = async () => {
    setRefreshing(true);
    try { const d = await adminApi.health(); setHealth(d); }
    catch (e) { setHealth({ status: 'error', responseMs: null, error: e.message }); }
    finally { setLoading(false); setRefreshing(false); }
  };

  useEffect(() => { check(); const t = setInterval(check, 30000); return () => clearInterval(t); }, []);

  const isOk = health?.status === 'ok';

  const cronJobs = [
    { name: 'Publish Scheduled Ads', schedule: 'Every hour (0 * * * *)',       icon: '🚀', status: 'active' },
    { name: 'Expire Outdated Ads',   schedule: 'Daily at 02:00 (0 2 * * *)',   icon: '⏰', status: 'active' },
    { name: 'Expiry Notifications',  schedule: 'Daily at 09:00 (0 9 * * *)',   icon: '🔔', status: 'active' },
    { name: 'DB Heartbeat',          schedule: 'Every 30 min (*/30 * * * *)',   icon: '💓', status: 'active' },
  ];

  return (
    <section className="max-w-5xl mx-auto px-4 py-12 animate-fade-in-up">
      <header className="mb-10 pb-6 border-b border-slate-200 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-brand-500 uppercase tracking-widest mb-1">Admin</p>
          <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-hero-gradient">System Health</h1>
          <p className="text-slate-500 mt-1">Real-time status of the database and scheduled automation jobs.</p>
        </div>
        <div className="flex gap-2">
          <Link to="/admin" className="btn-secondary text-sm py-2">← Admin</Link>
          <button onClick={check} disabled={refreshing}
            className="btn-primary text-sm py-2 disabled:opacity-60">
            {refreshing ? '🔄 Checking…' : '↻ Refresh'}
          </button>
        </div>
      </header>

      {/* DB Status */}
      <div className={`card p-8 mb-8 border-l-4 ${isOk ? 'border-emerald-500' : 'border-rose-500'}`}>
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-4">
            <div className={`w-14 h-14 rounded-xl flex items-center justify-center text-2xl ${isOk ? 'bg-emerald-100' : 'bg-rose-100'}`}>
              {loading ? '⏳' : isOk ? '✅' : '❌'}
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">MongoDB Connection</h2>
              <p className="text-sm text-slate-500">Primary database — adflow-pro</p>
            </div>
          </div>
          <div className="text-right">
            <span className={`inline-block px-4 py-1.5 rounded-full text-sm font-bold uppercase tracking-wide ${isOk ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
              {loading ? 'Checking…' : health?.status || 'Unknown'}
            </span>
            {health?.responseMs != null && (
              <p className="text-xs text-slate-400 mt-1">Response: {health.responseMs}ms</p>
            )}
          </div>
        </div>
        {health?.error && (
          <div className="mt-4 bg-rose-50 border border-rose-100 rounded-lg p-3 text-sm text-rose-700">{health.error}</div>
        )}
      </div>

      {/* Cron Jobs */}
      <div className="card overflow-hidden mb-8">
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <h2 className="font-bold text-lg">Scheduled Automation Jobs</h2>
          <p className="text-sm text-slate-500">All jobs run in-process via node-cron.</p>
        </div>
        <div className="divide-y divide-slate-100">
          {cronJobs.map(job => (
            <div key={job.name} className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center text-xl">{job.icon}</div>
                <div>
                  <p className="font-semibold text-slate-800">{job.name}</p>
                  <code className="text-xs text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">{job.schedule}</code>
                </div>
              </div>
              <span className="px-3 py-1 bg-emerald-100 text-emerald-700 text-xs font-bold rounded-full uppercase tracking-wide">
                {job.status}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* RBAC Summary */}
      <div className="card p-6">
        <h2 className="font-bold text-lg mb-4">Role-Based Access Control</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
          {[
            { role:'Client',     color:'bg-slate-100 text-slate-700',   perms:['Create ads','Submit listings','Make payments','View own data','Delete drafts'] },
            { role:'Moderator',  color:'bg-amber-100 text-amber-800',   perms:['Review queue','Approve/Reject ads','Flag content','Add notes','View stats'] },
            { role:'Admin',      color:'bg-brand-100 text-brand-800',   perms:['Verify payments','Publish ads','Manage users','CRUD taxonomy','View analytics'] },
            { role:'Super Admin',color:'bg-purple-100 text-purple-800', perms:['All admin perms','Manage packages','Promote to admin','System settings','Full audit logs'] },
          ].map(r=>(
            <div key={r.role} className={`rounded-xl p-4 ${r.color}`}>
              <p className="font-bold mb-2">{r.role}</p>
              <ul className="space-y-1">
                {r.perms.map(p=><li key={p} className="flex items-start gap-1.5 text-xs"><span>✓</span>{p}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
