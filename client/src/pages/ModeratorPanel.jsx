import { useEffect, useState } from 'react';
import { modApi } from '../api/client';

const TABS = [
  { id: 'queue',   label: 'Review Queue', icon: '📋' },
  { id: 'flagged', label: 'Flagged',      icon: '🚩' },
  { id: 'stats',   label: 'My Stats',     icon: '📊' },
];

function Spinner() {
  return <div className="flex justify-center items-center h-48"><div className="w-8 h-8 border-4 border-brand-200 border-t-brand-600 rounded-full animate-spin"/></div>;
}

// ─── AD CARD ──────────────────────────────────────────────────────────────────
function AdReviewCard({ ad, onAction }) {
  const [note, setNote] = useState('');
  const [reason, setReason] = useState('');
  const [expanded, setExpanded] = useState(false);

  const act = (action) => onAction(ad._id, action, note, reason);

  return (
    <div className="card overflow-hidden flex flex-col">
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/70">
        <div className="flex justify-between items-start gap-2 mb-1">
          <h3 className="font-bold text-slate-900 line-clamp-1">{ad.title}</h3>
          <span className="text-xs font-bold bg-amber-100 text-amber-700 px-2.5 py-1 rounded-full uppercase shrink-0">
            {ad.status?.replace(/_/g,' ')}
          </span>
        </div>
        <p className="text-xs text-slate-500">
          By <span className="font-medium">{ad.user?.name}</span> · {ad.user?.email}
          {ad.category?.name && <> · <span className="text-brand-600">{ad.category.name}</span></>}
          {ad.city?.name && <> · {ad.city.name}</>}
        </p>
      </div>

      {/* Description */}
      <div className="px-5 py-4 flex-grow">
        <p className="text-sm text-slate-600 line-clamp-3 mb-3">{ad.description}</p>

        {/* Media thumbnails */}
        {ad.media?.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-3">
            {ad.media.map(m => (
              <a key={m._id} href={m.originalUrl} target="_blank" rel="noreferrer">
                <img src={m.thumbnailUrl} alt="" className="w-16 h-16 rounded-lg object-cover border border-slate-200 hover:scale-105 transition-transform"/>
              </a>
            ))}
          </div>
        )}

        {/* Expand for details */}
        <button onClick={() => setExpanded(!expanded)} className="text-xs text-brand-600 hover:underline">
          {expanded ? '▲ Hide details' : '▼ Show details & notes'}
        </button>

        {expanded && (
          <div className="mt-3 space-y-2">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Moderator Note</label>
              <textarea className="input-field text-sm" rows={2} placeholder="Internal note..." value={note} onChange={e=>setNote(e.target.value)}/>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Rejection Reason (if rejecting)</label>
              <input className="input-field text-sm" placeholder="E.g. Misleading content..." value={reason} onChange={e=>setReason(e.target.value)}/>
            </div>
            {ad.moderationNotes && (
              <div className="bg-amber-50 border border-amber-100 rounded-lg p-2">
                <p className="text-xs font-semibold text-amber-700 mb-1">Existing Note:</p>
                <p className="text-xs text-amber-600">{ad.moderationNotes}</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="px-5 pb-5 grid grid-cols-3 gap-2">
        <button onClick={() => act('approve')} className="col-span-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-sm transition-all shadow-sm">
          ✓ Approve
        </button>
        <button onClick={() => act('reject')} className="col-span-1 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold rounded-xl text-sm transition-colors">
          ✗ Reject
        </button>
        <button onClick={() => act('flag')} className="col-span-1 py-2 bg-amber-50 hover:bg-amber-100 text-amber-700 font-semibold rounded-xl text-sm transition-colors">
          🚩 Flag
        </button>
      </div>
    </div>
  );
}

// ─── QUEUE TAB ────────────────────────────────────────────────────────────────
function QueueTab() {
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const load = () => { setLoading(true); modApi.queue().then(d=>{setQueue(d.queue);setLoading(false);}); };
  useEffect(load, []);

  const handleAction = async (id, action, note, rejectionReason) => {
    try {
      await modApi.review(id, { action, note: note||undefined, rejectionReason: rejectionReason||undefined });
      load();
    } catch (e) { alert(e.message); }
  };

  if (loading) return <Spinner />;
  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold">Review Queue</h2>
        <span className="bg-brand-50 text-brand-700 text-sm font-medium px-3 py-1 rounded-full">{queue.length} items</span>
      </div>
      {queue.length === 0 ? (
        <div className="card p-16 text-center">
          <p className="text-5xl mb-4">✅</p>
          <p className="text-xl font-bold text-slate-700">Queue is empty!</p>
          <p className="text-slate-400 mt-2">All submissions have been reviewed. Great work!</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {queue.map(ad => <AdReviewCard key={ad._id} ad={ad} onAction={handleAction}/>)}
        </div>
      )}
    </div>
  );
}

// ─── FLAGGED TAB ──────────────────────────────────────────────────────────────
function FlaggedTab() {
  const [flagged, setFlagged] = useState([]);
  const [loading, setLoading] = useState(true);
  const load = () => { setLoading(true); modApi.flagged().then(d=>{setFlagged(d.flagged);setLoading(false);}); };
  useEffect(load, []);

  const handleAction = async (id, action, note, rejectionReason) => {
    try {
      await modApi.review(id, { action, note:note||undefined, rejectionReason:rejectionReason||undefined });
      load();
    } catch (e) { alert(e.message); }
  };

  if (loading) return <Spinner />;
  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold">Flagged Listings</h2>
        <span className="bg-rose-50 text-rose-600 text-sm font-medium px-3 py-1 rounded-full">{flagged.length} flagged</span>
      </div>
      {flagged.length === 0 ? (
        <div className="card p-16 text-center">
          <p className="text-5xl mb-4">🎉</p>
          <p className="text-xl font-bold text-slate-700">No flagged listings!</p>
          <p className="text-slate-400 mt-2">The platform is clean.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {flagged.map(ad => (
            <div key={ad._id} className="relative">
              <div className="absolute top-3 left-3 z-10 bg-rose-500 text-white text-xs px-2 py-0.5 rounded-full font-bold">🚩 Flagged</div>
              <AdReviewCard ad={ad} onAction={handleAction}/>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── STATS TAB ────────────────────────────────────────────────────────────────
function StatsTab() {
  const [stats, setStats] = useState(null);
  useEffect(() => { modApi.stats().then(setStats); }, []);
  if (!stats) return <Spinner />;
  const total = stats.approved + stats.rejected;
  const approvalRate = total ? ((stats.approved / total) * 100).toFixed(1) : 0;
  const statCards = [
    { label: 'Pending Review', value: stats.pending,  color: 'text-amber-600',  bg: 'bg-amber-50'  },
    { label: 'Approved',       value: stats.approved, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: 'Rejected',       value: stats.rejected, color: 'text-rose-600',    bg: 'bg-rose-50'   },
    { label: 'Flagged',        value: stats.flagged,  color: 'text-orange-600',  bg: 'bg-orange-50' },
  ];
  return (
    <div>
      <h2 className="text-xl font-bold mb-6">Moderation Overview</h2>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {statCards.map(s=>(
          <div key={s.label} className={`card p-6 flex flex-col items-center text-center ${s.bg}`}>
            <span className={`text-4xl font-extrabold ${s.color}`}>{s.value}</span>
            <span className="text-sm font-medium text-slate-600 mt-1">{s.label}</span>
          </div>
        ))}
      </div>
      <div className="card p-8 max-w-md">
        <h3 className="font-bold text-lg mb-4">Approval Rate</h3>
        <div className="flex items-center gap-4">
          <div className="relative w-24 h-24">
            <svg viewBox="0 0 36 36" className="w-24 h-24 -rotate-90">
              <circle cx="18" cy="18" r="15.9" fill="none" stroke="#f1f5f9" strokeWidth="3"/>
              <circle cx="18" cy="18" r="15.9" fill="none" stroke="#4f46e5" strokeWidth="3"
                strokeDasharray={`${approvalRate} ${100-approvalRate}`} strokeLinecap="round"/>
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-lg font-bold text-slate-800">{approvalRate}%</span>
          </div>
          <div className="text-sm text-slate-500 space-y-1">
            <p>✅ {stats.approved} approved</p>
            <p>❌ {stats.rejected} rejected</p>
            <p>📋 {total} total decisions</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
export default function ModeratorPanel() {
  const [activeTab, setActiveTab] = useState('queue');

  return (
    <section className="max-w-7xl mx-auto px-4 py-10 animate-fade-in-up">
      <header className="mb-8 pb-6 border-b border-slate-200">
        <p className="text-sm font-semibold text-brand-500 uppercase tracking-widest mb-1">Moderator Panel</p>
        <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-hero-gradient">Content Review</h1>
        <p className="text-slate-500 mt-1">Review submissions, flag suspicious content, and maintain platform quality.</p>
      </header>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl mb-8 w-fit">
        {TABS.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all ${activeTab===tab.id?'bg-white text-slate-900 shadow-sm':'text-slate-500 hover:text-slate-700'}`}>
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'queue'   && <QueueTab />}
      {activeTab === 'flagged' && <FlaggedTab />}
      {activeTab === 'stats'   && <StatsTab />}
    </section>
  );
}
