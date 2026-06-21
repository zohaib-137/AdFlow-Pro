import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../api/client';
import { useAuth } from '../context/AuthContext';

const TABS = [
  { id: 'payments', label: 'Payments', icon: '💳' },
  { id: 'ads',      label: 'All Ads',  icon: '📋' },
  { id: 'users',    label: 'Users',    icon: '👥' },
  { id: 'taxonomy', label: 'Taxonomy', icon: '🗂️' },
  { id: 'packages', label: 'Packages', icon: '📦' },
];

const ROLES = ['client','moderator','admin','super_admin'];
const STATUS_COLORS = {
  published:'bg-emerald-100 text-emerald-700', rejected:'bg-rose-100 text-rose-700',
  expired:'bg-slate-100 text-slate-600', payment_pending:'bg-amber-100 text-amber-700',
  under_review:'bg-blue-100 text-blue-700', draft:'bg-slate-100 text-slate-500',
  payment_submitted:'bg-indigo-100 text-indigo-700', payment_verified:'bg-teal-100 text-teal-700',
  scheduled:'bg-cyan-100 text-cyan-700', archived:'bg-slate-100 text-slate-400',
};

function Spinner() {
  return <div className="flex justify-center items-center h-48"><div className="w-8 h-8 border-4 border-brand-200 border-t-brand-600 rounded-full animate-spin"/></div>;
}

function Badge({ status }) {
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wide ${STATUS_COLORS[status] || 'bg-slate-100 text-slate-600'}`}>
      {status?.replace(/_/g, ' ')}
    </span>
  );
}

// ─── PAYMENTS TAB ─────────────────────────────────────────────────────────────
function PaymentsTab() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const load = () => { setLoading(true); adminApi.paymentQueue().then(d => { setPayments(d.payments); setLoading(false); }); };
  useEffect(load, []);
  const verify = async (id, action) => { await adminApi.verifyPayment(id, { action }); load(); };
  const publish = async (adId) => { await adminApi.publish(adId, { action: 'publish' }); load(); };
  if (loading) return <Spinner />;
  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold">Payment Verification Queue</h2>
        <span className="bg-brand-50 text-brand-700 text-sm font-medium px-3 py-1 rounded-full">{payments.length} pending</span>
      </div>
      {payments.length === 0 ? (
        <div className="card p-12 text-center text-slate-400"><p className="text-xl font-medium">✅ All payments verified!</p></div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {payments.map(p => (
            <div key={p._id} className={`card overflow-hidden ${p.status==='verified'?'ring-2 ring-emerald-400':''}`}>
              <div className="p-5 border-b border-slate-100">
                <div className="flex justify-between items-start gap-2">
                  <h3 className="font-bold text-slate-900 line-clamp-1">{p.ad?.title||'—'}</h3>
                  <Badge status={p.status}/>
                </div>
                <p className="text-sm text-slate-500 mt-1">{p.user?.email}</p>
              </div>
              <div className="p-5 space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-slate-500">Sender</span><span className="font-medium">{p.senderName}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Ref</span><code className="bg-slate-100 px-1.5 py-0.5 rounded text-xs">{p.transactionRef}</code></div>
                <div className="flex justify-between"><span className="text-slate-500">Package</span><span>{p.package?.name}</span></div>
                <div className="flex justify-between border-t pt-2 mt-2"><span className="text-slate-500">Amount</span><span className="font-bold text-brand-600 text-base">PKR {p.amount}</span></div>
              </div>
              <div className="px-5 pb-5 grid grid-cols-2 gap-2">
                {p.status!=='verified'?(
                  <>
                    <button onClick={()=>verify(p._id,'verify')} className="btn-primary text-sm py-2">✓ Verify</button>
                    <button onClick={()=>verify(p._id,'reject')} className="py-2 px-4 bg-rose-50 hover:bg-rose-100 text-rose-700 font-medium rounded-xl text-sm transition-colors">✗ Reject</button>
                  </>
                ):(
                  <button onClick={()=>publish(p.ad._id)} className="col-span-2 btn-primary text-sm py-2 shadow-glow">🚀 Publish Listing</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── ADS TAB ─────────────────────────────────────────────────────────────────
function AdsTab() {
  const [ads, setAds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const load = (status) => { setLoading(true); adminApi.allAds(status?{status}:{}).then(d=>{setAds(d.ads);setLoading(false);}); };
  useEffect(()=>load(filter),[filter]);
  const archive = async (id) => { if(confirm('Archive this ad?')) { await adminApi.archiveAd(id); load(filter); } };
  const feature = async (id, isFeatured) => { await adminApi.publish(id,{action:isFeatured?'feature':'unfeature'}); load(filter); };
  const STATUS_OPTIONS = ['','draft','submitted','under_review','payment_pending','payment_submitted','payment_verified','scheduled','published','expired','rejected','archived'];
  if (loading) return <Spinner />;
  return (
    <div>
      <div className="flex flex-wrap justify-between items-center mb-6 gap-3">
        <h2 className="text-xl font-bold">All Listings ({ads.length})</h2>
        <select className="input-field w-auto text-sm" value={filter} onChange={e=>setFilter(e.target.value)}>
          {STATUS_OPTIONS.map(s=><option key={s} value={s}>{s||'All statuses'}</option>)}
        </select>
      </div>
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>{['Title','Client','Category','Status','Package','Actions'].map(h=><th key={h} className="px-4 py-3 text-left font-semibold text-slate-600 text-xs uppercase tracking-wide">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {ads.map(ad=>(
              <tr key={ad._id} className="hover:bg-slate-50 transition-colors">
                <td className="px-4 py-3 font-medium text-slate-900 max-w-xs truncate">{ad.title}</td>
                <td className="px-4 py-3 text-slate-500">{ad.user?.name}<br/><span className="text-xs">{ad.user?.email}</span></td>
                <td className="px-4 py-3 text-slate-500">{ad.category?.name||'—'}</td>
                <td className="px-4 py-3"><Badge status={ad.status}/></td>
                <td className="px-4 py-3 text-slate-500">{ad.package?.name||'—'}</td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    {ad.status==='payment_verified'&&<button onClick={()=>adminApi.publish(ad._id,{action:'publish'}).then(()=>load(filter))} className="text-xs px-2 py-1 bg-brand-600 text-white rounded-lg">Publish</button>}
                    <button onClick={()=>feature(ad._id,!ad.isFeatured)} className={`text-xs px-2 py-1 rounded-lg ${ad.isFeatured?'bg-accent-500 text-white':'bg-amber-100 text-amber-700'}`}>{ad.isFeatured?'Unfeature':'⭐ Feature'}</button>
                    <button onClick={()=>archive(ad._id)} className="text-xs px-2 py-1 bg-slate-100 hover:bg-rose-100 text-slate-600 hover:text-rose-700 rounded-lg transition-colors">Archive</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {ads.length===0&&<p className="text-center text-slate-400 py-12">No ads found for this filter.</p>}
      </div>
    </div>
  );
}

// ─── USERS TAB ────────────────────────────────────────────────────────────────
function UsersTab() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('');
  const [editingId, setEditingId] = useState(null);
  const load = (role) => { setLoading(true); adminApi.users(role?{role}:{}).then(d=>{setUsers(d.users);setLoading(false);}); };
  useEffect(()=>load(roleFilter),[roleFilter]);
  const changeRole = async (id, role) => { await adminApi.updateUser(id,{role}); setEditingId(null); load(roleFilter); };
  const suspend = async (id) => { if(confirm('Suspend this user?')) { await adminApi.suspendUser(id); load(roleFilter); } };
  const activate = async (id) => { await adminApi.updateUser(id,{status:'active'}); load(roleFilter); };
  if (loading) return <Spinner />;
  return (
    <div>
      <div className="flex flex-wrap justify-between items-center mb-6 gap-3">
        <h2 className="text-xl font-bold">User Management ({users.length})</h2>
        <select className="input-field w-auto text-sm" value={roleFilter} onChange={e=>setRoleFilter(e.target.value)}>
          <option value="">All roles</option>
          {ROLES.map(r=><option key={r} value={r}>{r}</option>)}
        </select>
      </div>
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>{['Name / Email','Role','Status','Joined','Actions'].map(h=><th key={h} className="px-4 py-3 text-left font-semibold text-slate-600 text-xs uppercase tracking-wide">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map(u=>(
              <tr key={u._id} className={`hover:bg-slate-50 transition-colors ${u._id===me?.id?'bg-brand-50':''}`}>
                <td className="px-4 py-3">
                  <p className="font-semibold text-slate-900">{u.name}{u._id===me?.id&&<span className="ml-2 text-xs bg-brand-100 text-brand-700 px-1.5 py-0.5 rounded">You</span>}</p>
                  <p className="text-xs text-slate-400">{u.email}</p>
                </td>
                <td className="px-4 py-3">
                  {editingId===u._id&&u._id!==me?.id ? (
                    <div className="flex gap-1">
                      <select defaultValue={u.role} onChange={e=>changeRole(u._id,e.target.value)} className="input-field text-xs py-1 w-32">
                        {ROLES.filter(r=>me?.role==='super_admin'?true:r!=='super_admin').map(r=><option key={r} value={r}>{r}</option>)}
                      </select>
                      <button onClick={()=>setEditingId(null)} className="text-slate-400 hover:text-slate-600 px-1">✕</button>
                    </div>
                  ):(
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${u.role==='super_admin'?'bg-purple-100 text-purple-700':u.role==='admin'?'bg-brand-100 text-brand-700':u.role==='moderator'?'bg-amber-100 text-amber-700':'bg-slate-100 text-slate-600'}`}>{u.role}</span>
                  )}
                </td>
                <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${u.status==='active'?'bg-emerald-100 text-emerald-700':'bg-rose-100 text-rose-700'}`}>{u.status}</span></td>
                <td className="px-4 py-3 text-slate-400 text-xs">{new Date(u.createdAt).toLocaleDateString()}</td>
                <td className="px-4 py-3">
                  {u._id!==me?.id&&(
                    <div className="flex gap-2">
                      <button onClick={()=>setEditingId(editingId===u._id?null:u._id)} className="text-xs px-2 py-1 bg-slate-100 hover:bg-brand-100 text-slate-600 hover:text-brand-700 rounded-lg transition-colors">✏️ Role</button>
                      {u.status==='active'?<button onClick={()=>suspend(u._id)} className="text-xs px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg transition-colors">Suspend</button>
                        :<button onClick={()=>activate(u._id)} className="text-xs px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-600 rounded-lg transition-colors">Activate</button>}
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {users.length===0&&<p className="text-center text-slate-400 py-12">No users found.</p>}
      </div>
    </div>
  );
}

// ─── TAXONOMY TAB (Categories & Cities) ──────────────────────────────────────
function TaxonomyTab() {
  const [cats, setCats] = useState([]);
  const [cities, setCities] = useState([]);
  const [catName, setCatName] = useState('');
  const [cityName, setCityName] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const [c, ci] = await Promise.all([adminApi.adminCategories(), adminApi.adminCities()]);
    setCats(c); setCities(ci); setLoading(false);
  };
  useEffect(()=>{load();},[]);

  const addCat = async(e)=>{e.preventDefault();await adminApi.createCategory({name:catName});setCatName('');load();};
  const toggleCat = async(id,isActive)=>{await adminApi.updateCategory(id,{isActive});load();};
  const addCity = async(e)=>{e.preventDefault();await adminApi.createCity({name:cityName});setCityName('');load();};
  const toggleCity = async(id,isActive)=>{await adminApi.updateCity(id,{isActive});load();};

  if (loading) return <Spinner />;
  return (
    <div className="grid md:grid-cols-2 gap-8">
      {[
        {title:'Categories',items:cats,name:catName,setName:setCatName,add:addCat,toggle:toggleCat,placeholder:'E.g. Electronics'},
        {title:'Cities',items:cities,name:cityName,setName:setCityName,add:addCity,toggle:toggleCity,placeholder:'E.g. Karachi'},
      ].map(({title,items,name,setName,add,toggle,placeholder})=>(
        <div key={title}>
          <h2 className="text-xl font-bold mb-4">{title}</h2>
          <form onSubmit={add} className="flex gap-2 mb-4">
            <input className="input-field flex-1 text-sm" placeholder={placeholder} value={name} onChange={e=>setName(e.target.value)} required/>
            <button className="btn-primary text-sm py-2 px-4">Add</button>
          </form>
          <div className="card divide-y divide-slate-100 overflow-hidden">
            {items.map(item=>(
              <div key={item._id} className="flex items-center justify-between px-4 py-3">
                <div>
                  <span className="font-medium text-slate-800">{item.name}</span>
                  <span className="ml-2 text-xs text-slate-400 font-mono">{item.slug}</span>
                </div>
                <button onClick={()=>toggle(item._id,!item.isActive)} className={`text-xs px-2.5 py-1 rounded-full font-semibold transition-colors ${item.isActive?'bg-emerald-100 text-emerald-700 hover:bg-rose-100 hover:text-rose-700':'bg-rose-100 text-rose-700 hover:bg-emerald-100 hover:text-emerald-700'}`}>
                  {item.isActive?'Active':'Inactive'}
                </button>
              </div>
            ))}
            {items.length===0&&<p className="text-center text-slate-400 py-8">No {title.toLowerCase()} yet.</p>}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── PACKAGES TAB ─────────────────────────────────────────────────────────────
function PackagesTab() {
  const [pkgs, setPkgs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({name:'',durationDays:7,price:0,weight:1,isFeatured:false,description:''});
  const load = ()=>{setLoading(true);adminApi.adminPackages().then(p=>{setPkgs(p);setLoading(false);});};
  useEffect(load,[]);
  const add = async(e)=>{e.preventDefault();await adminApi.createPackage({...form,durationDays:+form.durationDays,price:+form.price,weight:+form.weight});setForm({name:'',durationDays:7,price:0,weight:1,isFeatured:false,description:''});load();};
  const toggle = async(id,isActive)=>{await adminApi.updatePackage(id,{isActive});load();};
  if (loading) return <Spinner />;
  return (
    <div>
      <h2 className="text-xl font-bold mb-6">Package Management</h2>
      <div className="grid lg:grid-cols-3 gap-8">
        <form onSubmit={add} className="card p-6 space-y-4 lg:col-span-1 border-t-4 border-t-brand-500 h-fit">
          <h3 className="font-bold">New Package</h3>
          {[{k:'name',l:'Name',t:'text'},{k:'durationDays',l:'Duration (days)',t:'number'},{k:'price',l:'Price (PKR)',t:'number'},{k:'weight',l:'Rank Weight',t:'number'}].map(({k,l,t})=>(
            <div key={k}><label className="block text-sm font-medium text-slate-700 mb-1">{l}</label>
              <input type={t} className="input-field text-sm" value={form[k]} onChange={e=>setForm({...form,[k]:e.target.value})} required/>
            </div>
          ))}
          <div><label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
            <textarea className="input-field text-sm" rows={2} value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.isFeatured} onChange={e=>setForm({...form,isFeatured:e.target.checked})}/>
            <span>Featured package</span>
          </label>
          <button className="btn-primary w-full">Create Package</button>
        </form>
        <div className="lg:col-span-2 space-y-3">
          {pkgs.map((p,i)=>(
            <div key={p._id} className={`card p-5 flex items-center justify-between gap-4 ${i===1?'ring-1 ring-brand-500':''}`}>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-bold text-slate-900">{p.name}</h3>
                  {p.isFeatured&&<span className="text-xs bg-accent-500 text-white px-2 py-0.5 rounded-full">Featured</span>}
                  <span className={`text-xs px-2 py-0.5 rounded-full ${p.isActive!==false?'bg-emerald-100 text-emerald-700':'bg-rose-100 text-rose-700'}`}>{p.isActive!==false?'Active':'Inactive'}</span>
                </div>
                <div className="flex gap-4 text-sm text-slate-500">
                  <span>PKR {p.price}</span><span>{p.durationDays} days</span><span>{p.weight}x weight</span>
                </div>
                {p.description&&<p className="text-xs text-slate-400 mt-1">{p.description}</p>}
              </div>
              <button onClick={()=>toggle(p._id,p.isActive===false)} className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors ${p.isActive!==false?'bg-rose-50 text-rose-600 hover:bg-rose-100':'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'}`}>
                {p.isActive!==false?'Deactivate':'Activate'}
              </button>
            </div>
          ))}
          {pkgs.length===0&&<div className="card p-12 text-center text-slate-400">No packages yet.</div>}
        </div>
      </div>
    </div>
  );
}

// ─── MAIN ADMIN PANEL ────────────────────────────────────────────────────────
export default function AdminPanel() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('payments');

  const visibleTabs = user?.role === 'super_admin'
    ? TABS
    : TABS.filter(t => t.id !== 'packages'); // only super_admin manages packages

  return (
    <section className="max-w-7xl mx-auto px-4 py-10 animate-fade-in-up">
      <header className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-sm font-semibold text-brand-500 uppercase tracking-widest mb-1">
            {user?.role === 'super_admin' ? 'Super Admin' : 'Admin'} Panel
          </p>
          <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-hero-gradient">Control Center</h1>
          <p className="text-slate-500 mt-1">Full system control — payments, listings, users, and taxonomy.</p>
        </div>
        <nav className="flex gap-2 text-sm">
          <Link to="/admin/analytics" className="btn-secondary text-sm py-2">📊 Analytics</Link>
          <Link to="/admin/health"    className="btn-secondary text-sm py-2">🩺 Health</Link>
        </nav>
      </header>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl mb-8 overflow-x-auto">
        {visibleTabs.map(tab=>(
          <button key={tab.id} onClick={()=>setActiveTab(tab.id)}
            className={`flex-1 min-w-fit px-4 py-2.5 rounded-lg text-sm font-semibold transition-all ${activeTab===tab.id?'bg-white text-slate-900 shadow-sm':'text-slate-500 hover:text-slate-700'}`}>
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab==='payments' && <PaymentsTab />}
      {activeTab==='ads'      && <AdsTab />}
      {activeTab==='users'    && <UsersTab />}
      {activeTab==='taxonomy' && <TaxonomyTab />}
      {activeTab==='packages' && <PackagesTab />}
    </section>
  );
}
