import { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, AreaChart, Area,
} from 'recharts';
import { adminApi } from '../api/client';
import { Link } from 'react-router-dom';

const PALETTE = ['#6366f1','#ec4899','#10b981','#f59e0b','#3b82f6','#ef4444'];

function Spinner() {
  return <div className="flex justify-center items-center h-64"><div className="w-10 h-10 border-4 border-brand-200 border-t-brand-600 rounded-full animate-spin"/></div>;
}

function StatCard({ label, value, sub, color = 'brand' }) {
  const colors = {
    brand: 'from-brand-500 to-brand-700', green: 'from-emerald-500 to-emerald-700',
    amber: 'from-amber-400 to-amber-600', rose: 'from-rose-500 to-rose-700',
  };
  return (
    <div className={`card p-6 bg-gradient-to-br ${colors[color]} text-white`}>
      <p className="text-sm font-medium text-white/70 uppercase tracking-wide">{label}</p>
      <p className="text-4xl font-extrabold mt-2">{value ?? '—'}</p>
      {sub && <p className="text-sm text-white/60 mt-1">{sub}</p>}
    </div>
  );
}

export default function Analytics() {
  const [data, setData] = useState(null);
  useEffect(() => { adminApi.analytics().then(setData).catch(console.error); }, []);

  if (!data) return (
    <section className="max-w-7xl mx-auto px-4 py-12">
      <h1 className="text-4xl font-bold mb-8 bg-clip-text text-transparent bg-hero-gradient">Analytics</h1>
      <Spinner />
    </section>
  );

  const statusData = data.operations?.statusBreakdown?.map(s => ({
    name: s._id?.replace(/_/g,' ') || 'unknown', value: s.count,
  })) || [];

  return (
    <section className="max-w-7xl mx-auto px-4 py-12 animate-fade-in-up">
      <header className="mb-10 pb-6 border-b border-slate-200 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-brand-500 uppercase tracking-widest mb-1">Admin</p>
          <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-hero-gradient">Analytics Dashboard</h1>
          <p className="text-slate-500 mt-1">Platform performance at a glance.</p>
        </div>
        <Link to="/admin" className="btn-secondary text-sm py-2 w-fit">← Back to Admin</Link>
      </header>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        <StatCard label="Total Listings" value={data.listings.totalAds}      color="brand" />
        <StatCard label="Active Listings" value={data.listings.activeAds}    color="green" sub="Live & visible"/>
        <StatCard label="Pending Review"  value={data.listings.pendingReviews} color="amber" sub="Awaiting moderation"/>
        <StatCard label="Expired"         value={data.listings.expiredAds}   color="rose"  sub="No longer active"/>
      </div>

      {/* Revenue */}
      <div className="grid lg:grid-cols-3 gap-6 mb-8">
        <div className="card p-6 lg:col-span-1 flex flex-col justify-center items-center text-center">
          <p className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-2">Total Revenue</p>
          <p className="text-5xl font-extrabold text-brand-600">PKR {data.revenue.monthlyTotal.toLocaleString()}</p>
          <p className="text-sm text-slate-400 mt-2">{data.revenue.verifiedPayments} verified payments</p>
        </div>
        <div className="card p-6 lg:col-span-2">
          <h2 className="font-bold text-lg mb-4">Revenue by Package</h2>
          {data.revenue.byPackage.length ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={data.revenue.byPackage} barSize={32}>
                <XAxis dataKey="packageName" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(v) => [`PKR ${v}`, 'Revenue']} />
                <Bar dataKey="total" radius={[6,6,0,0]}>
                  {data.revenue.byPackage.map((_,i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]}/>)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : <p className="text-slate-400 text-center py-10">No revenue data yet.</p>}
        </div>
      </div>

      {/* Taxonomy + Moderation */}
      <div className="grid lg:grid-cols-2 gap-6 mb-8">
        <div className="card p-6">
          <h2 className="font-bold text-lg mb-4">Ads by Category</h2>
          {data.taxonomy.byCategory.length ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={data.taxonomy.byCategory} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                  {data.taxonomy.byCategory.map((_,i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]}/>)}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : <p className="text-slate-400 text-center py-10">No data yet.</p>}
        </div>

        <div className="card p-6">
          <h2 className="font-bold text-lg mb-4">Ads by City</h2>
          {data.taxonomy.byCity.length ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data.taxonomy.byCity} layout="vertical" barSize={16}>
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={80} />
                <Tooltip />
                <Bar dataKey="count" radius={[0,4,4,0]}>
                  {data.taxonomy.byCity.map((_,i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]}/>)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : <p className="text-slate-400 text-center py-10">No data yet.</p>}
        </div>
      </div>

      {/* Status Breakdown + Moderation */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <h2 className="font-bold text-lg mb-4">Listing Status Breakdown</h2>
          <div className="space-y-2">
            {statusData.map((s, i) => (
              <div key={s.name} className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full" style={{ background: PALETTE[i % PALETTE.length] }}/>
                <span className="text-sm font-medium text-slate-700 capitalize flex-1">{s.name}</span>
                <span className="text-sm font-bold text-slate-900">{s.value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-6">
          <h2 className="font-bold text-lg mb-4">Moderation Health</h2>
          <div className="space-y-4">
            {[
              { label: 'Approval Rate', value: data.moderation.approvalRate, color: '#10b981' },
              { label: 'Rejection Rate', value: data.moderation.rejectionRate, color: '#ef4444' },
            ].map(m => (
              <div key={m.label}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-medium text-slate-600">{m.label}</span>
                  <span className="font-bold">{m.value}%</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2.5">
                  <div className="h-2.5 rounded-full transition-all duration-700" style={{ width:`${m.value}%`, background: m.color }}/>
                </div>
              </div>
            ))}
            <div className="pt-2 border-t border-slate-100">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Flagged listings</span>
                <span className="font-bold text-orange-600">{data.moderation.flaggedAds}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
