import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { publicApi } from '../api/client';

export default function AdDetail() {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    publicApi
      .ad(slug)
      .then(setData)
      .catch((e) => setError(e.message));
  }, [slug]);

  if (error) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="text-red-600">{error}</p>
      </div>
    );
  }
  if (!data) return <p className="p-8 text-center text-slate-500">Loading...</p>;

  const { ad, seller } = data;
  const primary = ad.media?.[0];

  return (
    <article className="max-w-4xl mx-auto px-4 py-8">
      <img
        src={primary?.displayThumbnail || primary?.thumbnailUrl}
        alt=""
        className="w-full max-h-96 object-cover rounded-xl bg-slate-100"
        onError={(e) => {
          e.target.src =
            'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="800" height="400"%3E%3Crect fill="%23e2e8f0" width="800" height="400"/%3E%3C/svg%3E';
        }}
      />
      <header className="mt-6">
        <h1 className="text-3xl font-bold">{ad.title}</h1>
        <p className="text-slate-500 mt-2">
          {ad.category?.name} · {ad.city?.name}
          {ad.package && ` · ${ad.package.name} package`}
        </p>
        {ad.expireAt && (
          <p className="text-sm text-amber-700 mt-2">Expires: {new Date(ad.expireAt).toLocaleDateString()}</p>
        )}
      </header>
      <p className="mt-6 text-slate-700 whitespace-pre-wrap">{ad.description}</p>
      {seller && (
        <aside className="mt-8 p-4 border rounded-xl bg-slate-50">
          <h2 className="font-semibold">Seller</h2>
          <p>{seller.displayName}</p>
          {seller.businessName && <p className="text-sm text-slate-500">{seller.businessName}</p>}
          {seller.isVerified && <span className="text-xs text-green-700">Verified seller</span>}
        </aside>
      )}
      <button type="button" className="mt-6 text-sm text-red-600 underline">
        Report listing
      </button>
    </article>
  );
}
