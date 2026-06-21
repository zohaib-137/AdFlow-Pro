import { useEffect, useState } from 'react';
import { publicApi } from '../api/client';
import AdCard from '../components/AdCard';

export default function Explore() {
  const [ads, setAds] = useState([]);
  const [categories, setCategories] = useState([]);
  const [cities, setCities] = useState([]);
  const [filters, setFilters] = useState({ q: '', category: '', city: '', sort: 'rank', page: 1 });
  const [pagination, setPagination] = useState({});

  useEffect(() => {
    publicApi.categories().then(setCategories);
    publicApi.cities().then(setCities);
  }, []);

  useEffect(() => {
    const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
    publicApi.ads(params).then((d) => {
      setAds(d.ads);
      setPagination(d.pagination);
    });
  }, [filters]);

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold">Explore ads</h1>
      <p className="text-slate-500 mt-1">Active, approved listings only</p>

      <div className="mt-6 grid md:grid-cols-4 gap-4">
        <input
          placeholder="Search..."
          className="md:col-span-2 border rounded-lg px-3 py-2"
          value={filters.q}
          onChange={(e) => setFilters({ ...filters, q: e.target.value, page: 1 })}
        />
        <select
          className="border rounded-lg px-3 py-2"
          value={filters.category}
          onChange={(e) => setFilters({ ...filters, category: e.target.value, page: 1 })}
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          className="border rounded-lg px-3 py-2"
          value={filters.city}
          onChange={(e) => setFilters({ ...filters, city: e.target.value, page: 1 })}
        >
          <option value="">All cities</option>
          {cities.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          className="border rounded-lg px-3 py-2 md:col-span-1"
          value={filters.sort}
          onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
        >
          <option value="rank">Rank score</option>
          <option value="newest">Newest</option>
          <option value="oldest">Oldest</option>
        </select>
      </div>

      <section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-8">
        {ads.map((ad) => (
          <AdCard key={ad.id} ad={ad} />
        ))}
      </section>

      {pagination.pages > 1 && (
        <div className="flex justify-center gap-2 mt-8">
          <button
            type="button"
            disabled={filters.page <= 1}
            className="px-4 py-2 border rounded-lg disabled:opacity-40"
            onClick={() => setFilters({ ...filters, page: filters.page - 1 })}
          >
            Prev
          </button>
          <span className="px-4 py-2">
            Page {filters.page} / {pagination.pages}
          </span>
          <button
            type="button"
            disabled={filters.page >= pagination.pages}
            className="px-4 py-2 border rounded-lg disabled:opacity-40"
            onClick={() => setFilters({ ...filters, page: filters.page + 1 })}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
