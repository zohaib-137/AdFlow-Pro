import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { publicApi } from '../api/client';
import AdCard from '../components/AdCard';

export default function Home() {
  const [featured, setFeatured] = useState([]);
  const [recent, setRecent] = useState([]);
  const [packages, setPackages] = useState([]);
  const [question, setQuestion] = useState(null);

  useEffect(() => {
    publicApi.ads({ featured: 'true', limit: 4 }).then((d) => setFeatured(d.ads));
    publicApi.ads({ sort: 'newest', limit: 8 }).then((d) => setRecent(d.ads));
    publicApi.packages().then(setPackages);
    publicApi.question().then(setQuestion).catch(() => {});
  }, []);

  return (
    <div className="animate-fade-in">
      {/* Premium Hero Section */}
      <section className="relative bg-dark-950 text-white overflow-hidden pb-24 pt-32 lg:pt-40 lg:pb-32">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-[30%] -right-[10%] w-[70%] h-[70%] rounded-full bg-brand-600/20 blur-[120px]"></div>
          <div className="absolute top-[20%] -left-[10%] w-[50%] h-[50%] rounded-full bg-accent-500/20 blur-[120px]"></div>
        </div>

        <div className="max-w-7xl mx-auto px-4 relative z-10 text-center animate-fade-in-up">
          <span className="inline-block py-1 px-3 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 text-brand-200 text-sm font-semibold tracking-wider uppercase mb-6 shadow-glass">
            Sponsored Listing Marketplace
          </span>
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-6 leading-tight">
            Publish verified ads with <br className="hidden md:block"/>
            <span className="text-transparent bg-clip-text bg-hero-gradient">moderation & precision</span>
          </h1>
          <p className="mt-4 text-slate-300 max-w-2xl mx-auto text-lg md:text-xl font-light">
            AdFlow Pro — workflow-driven listings with payment verification, scheduling, and ranked visibility engineered for scale.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/explore" className="px-8 py-3.5 bg-brand-600 hover:bg-brand-500 text-white font-semibold rounded-xl transition-all duration-300 shadow-glow transform hover:-translate-y-1">
              Explore Listings
            </Link>
            <Link to="/register" className="px-8 py-3.5 bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 text-white font-medium rounded-xl transition-all duration-300 transform hover:-translate-y-1">
              Post a Listing
            </Link>
          </div>
          <div className="mt-14 flex flex-wrap justify-center gap-8 text-sm text-slate-400 font-medium">
            <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-accent-500"></div> Moderated content</span>
            <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-emerald-400"></div> Payment verified</span>
            <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-brand-400"></div> Ranked visibility</span>
          </div>
        </div>
      </section>

      {/* Featured Section */}
      <section className="max-w-7xl mx-auto px-4 py-20 -mt-10 relative z-20">
        <div className="flex justify-between items-end mb-10">
          <div>
            <h2 className="text-3xl font-bold bg-clip-text text-transparent bg-hero-gradient">Featured listings</h2>
            <p className="text-slate-500 mt-2">Premium placements curated for you.</p>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featured.map((ad) => (
            <AdCard key={ad.id} ad={ad} />
          ))}
        </div>
      </section>

      {/* Packages Section */}
      <section className="bg-slate-50 border-y border-slate-200 py-24">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold text-slate-900 mb-4">Choose your visibility</h2>
          <p className="text-slate-500 max-w-2xl mx-auto mb-12">Unlock premium features and amplify your reach with our tiered packages tailored for every need.</p>
          
          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {packages.map((p, i) => (
              <div key={p._id} className={`card p-8 flex flex-col h-full transform transition-all duration-300 hover:-translate-y-2 ${i === 1 ? 'border-brand-500 ring-1 ring-brand-500 shadow-glow relative' : ''}`}>
                {i === 1 && <span className="absolute -top-3 inset-x-0 mx-auto w-fit px-3 py-1 bg-brand-500 text-white text-xs font-bold uppercase tracking-wider rounded-full">Most Popular</span>}
                <h3 className="font-bold text-xl text-slate-800">{p.name}</h3>
                <div className="mt-4 mb-2">
                  <span className="text-4xl font-extrabold text-brand-600">PKR {p.price}</span>
                </div>
                <p className="text-sm font-medium text-slate-500 mb-6 pb-6 border-b border-slate-100">{p.durationDays} days · {p.weight}x Visibility</p>
                <p className="text-slate-600 flex-grow text-left">{p.description}</p>
                <button className={`mt-8 w-full py-2.5 rounded-lg font-semibold transition-colors ${i === 1 ? 'bg-brand-600 text-white hover:bg-brand-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>Select Package</button>
              </div>
            ))}
          </div>
          <div className="mt-12">
            <Link to="/packages" className="text-brand-600 font-semibold hover:text-brand-800 transition-colors inline-flex items-center gap-1">
              Compare all features <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path></svg>
            </Link>
          </div>
        </div>
      </section>

      {/* Recent Ads */}
      <section className="max-w-7xl mx-auto px-4 py-24">
        <h2 className="text-3xl font-bold mb-2">Recently added</h2>
        <p className="text-slate-500 mb-10">Discover the latest listings across all categories.</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {recent.map((ad) => (
            <AdCard key={ad.id} ad={ad} />
          ))}
        </div>
      </section>

      {/* Learning Widget */}
      {question && (
        <section className="max-w-4xl mx-auto px-4 pb-24 animate-pulse-slow">
          <div className="bg-gradient-to-r from-dark-900 to-dark-800 text-white rounded-2xl p-8 border border-white/10 shadow-2xl relative overflow-hidden">
            <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-brand-500/20 rounded-full blur-3xl"></div>
            <div className="relative z-10">
              <span className="inline-block px-3 py-1 bg-white/10 rounded-full text-xs font-semibold tracking-wider text-accent-400 uppercase mb-4">
                Did you know?
              </span>
              <p className="text-xl md:text-2xl font-medium leading-relaxed">{question.question}</p>
              <div className="mt-6 flex items-center gap-4 text-sm text-slate-400 font-medium">
                <span className="bg-white/5 px-3 py-1 rounded-lg">Topic: {question.topic}</span>
                <span className="bg-white/5 px-3 py-1 rounded-lg">Level: {question.difficulty}</span>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
