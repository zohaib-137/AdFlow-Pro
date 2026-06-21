import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { clientApi } from '../api/client';

export default function AdCard({ ad }) {
  const { user } = useAuth();

  const adId = ad._id || ad.id;
  const isOwner = ad.isOwner || (!!user && (user.id === ad.user?._id || user.id === ad.user?.id || user.id === ad.ownerId));

  const handleEdit = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const newTitle = prompt('Edit title', ad.title);
      if (newTitle === null) return;
      const newDesc = prompt('Edit description', ad.description || '');
      if (newDesc === null) return;
      await clientApi.updateAd(adId, { title: newTitle, description: newDesc });
      alert('Ad updated');
      window.location.reload();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDelete = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      if (!confirm('Delete this listing? This cannot be undone.')) return;
      await clientApi.deleteAd(adId);
      alert('Ad deleted');
      window.location.reload();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <Link to={`/ads/${ad.slug}`} className="group block card overflow-hidden relative">
      <div className="relative h-48 overflow-hidden bg-slate-100">
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 to-transparent z-10 opacity-60 group-hover:opacity-40 transition-opacity duration-300"></div>
        <img
          src={ad.thumbnail}
          alt=""
          className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-500"
          onError={(e) => {
            e.target.src =
              'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="200"%3E%3Crect fill="%23f8fafc" width="400" height="200"/%3E%3C/svg%3E';
          }}
        />
        {ad.isFeatured && (
          <div className="absolute top-3 right-3 z-20">
            <span className="flex items-center gap-1 text-[10px] font-bold tracking-wider uppercase bg-accent-500 text-white px-2.5 py-1 rounded-full shadow-lg">
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"></path></svg>
              Featured
            </span>
          </div>
        )}
        {isOwner && (
          <div className="absolute top-3 left-3 z-20 flex gap-2">
            <button
              onClick={handleEdit}
              className="bg-white/90 text-slate-700 px-2 py-1 rounded-md text-sm shadow"
            >
              Edit
            </button>
            <button
              onClick={handleDelete}
              className="bg-white/90 text-red-600 px-2 py-1 rounded-md text-sm shadow"
            >
              Delete
            </button>
          </div>
        )}
      </div>
      <div className="p-5">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="font-bold text-lg text-slate-800 group-hover:text-brand-600 line-clamp-2 leading-tight transition-colors duration-300">
            {ad.title}
          </h3>
        </div>
        <div className="flex items-center text-sm text-slate-500 font-medium mb-4">
          <svg className="w-4 h-4 mr-1 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
          <span className="truncate">{ad.city?.name}</span>
          <span className="mx-2 text-slate-300">•</span>
          <span className="truncate text-brand-600">{ad.category?.name}</span>
        </div>
        
        <div className="flex items-center justify-between mt-auto pt-4 border-t border-slate-100">
          {ad.package ? (
            <span className="inline-flex items-center text-xs font-semibold text-brand-700 bg-brand-50 px-2.5 py-1 rounded-md">
              {ad.package.name}
            </span>
          ) : (
            <span></span>
          )}
          <span className="text-brand-500 transform group-hover:translate-x-1 transition-transform duration-300">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 8l4 4m0 0l-4 4m4-4H3"></path></svg>
          </span>
        </div>
      </div>
    </Link>
  );
}
