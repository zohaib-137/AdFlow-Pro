import { useEffect, useState } from 'react';
import { publicApi } from '../api/client';

export default function Packages() {
  const [packages, setPackages] = useState([]);

  useEffect(() => {
    publicApi.packages().then(setPackages);
  }, []);

  return (
    <section className="max-w-6xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold">Listing packages</h1>
      <p className="text-slate-500 mt-2">Duration, visibility, and ranking weight</p>
      <table className="w-full mt-8 border rounded-xl overflow-hidden bg-white text-sm">
        <thead className="bg-slate-100">
          <tr>
            <th className="text-left p-3">Package</th>
            <th className="p-3">Duration</th>
            <th className="p-3">Homepage</th>
            <th className="p-3">Weight</th>
            <th className="p-3">Refresh</th>
            <th className="p-3">Price (PKR)</th>
          </tr>
        </thead>
        <tbody>
          {packages.map((p) => (
            <tr key={p._id} className="border-t">
              <td className="p-3 font-medium">{p.name}</td>
              <td className="p-3 text-center">{p.durationDays} days</td>
              <td className="p-3 text-center">{p.homepageVisibility ? 'Yes' : 'No'}</td>
              <td className="p-3 text-center">{p.weight}x</td>
              <td className="p-3 text-center">{p.refreshRule}</td>
              <td className="p-3 text-center font-semibold">{p.price}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
