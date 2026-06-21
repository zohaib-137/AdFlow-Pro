import { useEffect, useState } from "react";
import { clientApi, publicApi } from "../api/client";

export default function ClientDashboard() {
  const [data, setData] = useState(null);
  const [categories, setCategories] = useState([]);
  const [cities, setCities] = useState([]);
  const [packages, setPackages] = useState([]);
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "",
    city: "",
    mediaUrls: "",
    packageId: "",
    transactionRef: "",
    senderName: "",
    amount: "",
  });
  const [msg, setMsg] = useState({ text: "", type: "" });

  const load = () => clientApi.dashboard().then(setData);
  useEffect(() => {
    load();
    publicApi.categories().then(setCategories);
    publicApi.cities().then(setCities);
    publicApi.packages().then(setPackages);
  }, []);

  const createAd = async (e) => {
    e.preventDefault();
    try {
      const errors = [];
      if (form.title.trim().length < 5) {
        errors.push("Title must be at least 5 characters.");
      }
      if (form.description.trim().length < 20) {
        errors.push("Description must be at least 20 characters.");
      }
      if (!form.category) {
        errors.push("Category is required.");
      }
      if (!form.city) {
        errors.push("City is required.");
      }
      if (errors.length) {
        throw new Error(errors.join(" "));
      }

      const mediaUrls = form.mediaUrls
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
      const ad = await clientApi.createAd({
        title: form.title,
        description: form.description,
        category: form.category,
        city: form.city,
        mediaUrls,
        packageId: form.packageId || undefined,
      });

      setMsg({
        text: "Ad created as draft. Click Proceed on the listing to send it to moderators.",
        type: "success",
      });

      setForm({ ...form, title: "", description: "", mediaUrls: "" });
      load();
    } catch (err) {
      setMsg({ text: err.message, type: "error" });
    }
  };

  const pay = async (adId) => {
    try {
      const ad = data.ads.find((a) => a._id === adId);
      const selectedPackageId =
        form.packageId || (ad && ad.package && ad.package._id) || "";
      const pkg =
        packages.find((p) => p._id === selectedPackageId) || (ad && ad.package);
      if (!pkg) {
        throw new Error(
          "Please select a package or choose an ad with an assigned package.",
        );
      }
      if (!form.transactionRef || !form.senderName) {
        throw new Error(
          "Please provide both transaction reference and sender name.",
        );
      }
      const amountToSend = Number(form.amount) || pkg.price;
      if (amountToSend !== pkg.price) {
        throw new Error("Payment amount must match selected package price.");
      }
      const packageId = pkg._id || selectedPackageId;

      setForm((prev) => ({
        ...prev,
        packageId,
        amount: String(amountToSend),
      }));

      await clientApi.payment({
        adId,
        packageId,
        amount: amountToSend,
        method: "bank_transfer",
        transactionRef: form.transactionRef,
        senderName: form.senderName,
      });
      setMsg({
        text: "Payment proof submitted successfully.",
        type: "success",
      });
      setForm((prev) => ({
        ...prev,
        transactionRef: "",
        senderName: "",
        amount: "",
      }));
      load();
    } catch (err) {
      setMsg({ text: err.message, type: "error" });
    }
  };

  const removeAd = async (adId) => {
    try {
      if (!confirm("Delete this listing? This cannot be undone.")) return;
      await clientApi.deleteAd(adId);
      setMsg({ text: "Ad deleted", type: "success" });
      load();
    } catch (err) {
      setMsg({ text: err.message, type: "error" });
    }
  };

  const editAd = async (ad) => {
    try {
      const newTitle = prompt("Edit title", ad.title);
      if (newTitle === null) return;
      const newDescription = prompt("Edit description", ad.description);
      if (newDescription === null) return;
      await clientApi.updateAd(ad._id, {
        title: newTitle,
        description: newDescription,
      });
      setMsg({ text: "Ad updated", type: "success" });
      load();
    } catch (err) {
      setMsg({ text: err.message, type: "error" });
    }
  };

  const proceedToModeration = async (adId) => {
    try {
      const ad = data.ads.find((a) => a._id === adId);
      if (!ad.package) {
        throw new Error("Please select a package before proceeding");
      }
      await clientApi.submitAd(adId);
      setMsg({
        text: "Ad sent to moderators. You'll be notified when they approve it.",
        type: "success",
      });
      load();
    } catch (err) {
      setMsg({ text: err.message, type: "error" });
    }
  };

  if (!data)
    return (
      <div className="flex justify-center items-center h-64">
        <div className="w-10 h-10 border-4 border-brand-200 border-t-brand-600 rounded-full animate-spin"></div>
      </div>
    );

  return (
    <section className="max-w-7xl mx-auto px-4 py-12 animate-fade-in-up">
      <header className="mb-10 text-center sm:text-left">
        <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-hero-gradient">
          Client Dashboard
        </h1>
        <p className="text-slate-500 mt-2 text-lg">
          Manage your listings, track statuses, and verify payments.
        </p>
      </header>

      {msg.text && (
        <div
          className={`mb-8 p-4 rounded-xl flex items-center gap-3 ${msg.type === "error" ? "bg-red-50 text-red-700 border border-red-100" : "bg-emerald-50 text-emerald-700 border border-emerald-100"}`}
        >
          <span className="font-medium">{msg.text}</span>
          <button
            onClick={() => setMsg({ text: "", type: "" })}
            className="ml-auto opacity-70 hover:opacity-100"
          >
            ×
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Form */}
        <div className="lg:col-span-1 space-y-8">
          <div className="card p-6 border-t-4 border-t-brand-500">
            <h2 className="text-xl font-bold mb-6">Create New Listing</h2>
            <form onSubmit={createAd} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Title
                </label>
                <input
                  className="input-field"
                  placeholder="E.g. Modern Apartment in Downtown"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    className="input-field"
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value })
                    }
                    required
                  >
                    <option value="">Select...</option>
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    City
                  </label>
                  <select
                    className="input-field"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    required
                  >
                    <option value="">Select...</option>
                    {cities.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  className="input-field"
                  placeholder="Provide detailed information..."
                  rows={4}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Media URLs
                </label>
                <textarea
                  className="input-field text-sm font-mono"
                  placeholder="https://example.com/image.jpg&#10;https://youtube.com/watch?v=..."
                  rows={3}
                  value={form.mediaUrls}
                  onChange={(e) =>
                    setForm({ ...form, mediaUrls: e.target.value })
                  }
                />
                <p className="text-xs text-slate-500 mt-1">
                  One URL per line (Images or YouTube)
                </p>
              </div>

              <button type="submit" className="btn-primary w-full mt-2">
                Create & Submit
              </button>
            </form>
          </div>

          <div className="card p-6 bg-slate-800 text-white shadow-xl">
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
              <svg
                className="w-5 h-5 text-accent-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M13 10V3L4 14h7v7l9-11h-7z"
                ></path>
              </svg>
              Quick Payment
            </h3>
            <form className="space-y-4">
              <select
                className="input-field bg-slate-700 border-slate-600 text-white placeholder-slate-400 focus:border-brand-400 focus:ring-brand-400"
                value={form.packageId}
                onChange={(e) =>
                  setForm({ ...form, packageId: e.target.value })
                }
              >
                <option value="">Select Package</option>
                {packages.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name} — ${p.price}
                  </option>
                ))}
              </select>
              <input
                className="input-field bg-slate-700 border-slate-600 text-white placeholder-slate-400 focus:border-brand-400 focus:ring-brand-400"
                placeholder="Transaction Reference"
                value={form.transactionRef}
                onChange={(e) =>
                  setForm({ ...form, transactionRef: e.target.value })
                }
              />
              <input
                className="input-field bg-slate-700 border-slate-600 text-white placeholder-slate-400 focus:border-brand-400 focus:ring-brand-400"
                placeholder="Sender Name"
                value={form.senderName}
                onChange={(e) =>
                  setForm({ ...form, senderName: e.target.value })
                }
              />
              <p className="text-xs text-slate-300">
                Fill this out, then click "Submit Payment" on a pending ad.
              </p>
            </form>
          </div>
        </div>

        {/* Right Column: Ads & Notifications */}
        <div className="lg:col-span-2 space-y-8">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              {
                label: "Active",
                count: data.grouped.active.length,
                color: "text-emerald-600",
                bg: "bg-emerald-50",
              },
              {
                label: "Pending",
                count: data.grouped.pending.length,
                color: "text-amber-600",
                bg: "bg-amber-50",
              },
              {
                label: "Drafts",
                count: data.grouped.draft.length,
                color: "text-slate-600",
                bg: "bg-slate-50",
              },
              {
                label: "Expired",
                count: data.grouped.expired.length,
                color: "text-rose-600",
                bg: "bg-rose-50",
              },
            ].map((stat, i) => (
              <div
                key={i}
                className={`card p-4 flex flex-col items-center justify-center text-center ${stat.bg}`}
              >
                <span className={`text-3xl font-bold ${stat.color}`}>
                  {stat.count}
                </span>
                <span className="text-sm font-medium text-slate-600 uppercase tracking-wider mt-1">
                  {stat.label}
                </span>
              </div>
            ))}
          </div>

          <section className="card overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
              <h2 className="text-lg font-bold">Your Listings</h2>
            </div>
            {data.ads.length === 0 ? (
              <div className="p-12 text-center text-slate-500">
                <p>You haven't created any listings yet.</p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {data.ads.map((ad) => (
                  <li
                    key={ad._id}
                    className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
                  >
                    <div>
                      <h3 className="font-bold text-lg text-slate-900">
                        {ad.title}
                      </h3>
                      <div className="flex flex-wrap gap-2 mt-2 text-sm">
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-medium ${
                            ad.status === "published"
                              ? "bg-emerald-100 text-emerald-700"
                              : ad.status === "rejected"
                                ? "bg-rose-100 text-rose-700"
                                : "bg-amber-100 text-amber-700"
                          }`}
                        >
                          {ad.status.replace("_", " ").toUpperCase()}
                        </span>
                        <span className="text-slate-500 flex items-center gap-1">
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="2"
                              d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                            ></path>
                          </svg>
                          {ad.category?.name}
                        </span>
                        {ad.package && (
                          <span className="text-brand-600 font-medium bg-brand-50 px-2 py-0.5 rounded flex items-center gap-1">
                            {ad.package.name}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {ad.status === "payment_pending" && (
                        <button
                          type="button"
                          onClick={() => pay(ad._id)}
                          className="btn-primary whitespace-nowrap text-sm shadow-sm py-2"
                        >
                          Submit Payment
                        </button>
                      )}

                      {/* Proceed button for draft ads */}
                      {ad.status === "draft" && (
                        <button
                          type="button"
                          onClick={() => proceedToModeration(ad._id)}
                          className="btn-primary whitespace-nowrap text-sm shadow-sm py-2"
                        >
                          Proceed
                        </button>
                      )}

                      {/* Always allow edit/delete for owner's ads */}
                      <>
                        <button
                          type="button"
                          onClick={() => editAd(ad)}
                          className="btn-secondary whitespace-nowrap text-sm shadow-sm py-2"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => removeAd(ad._id)}
                          className="text-sm text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      </>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {data.notifications?.length > 0 && (
            <section className="card p-6">
              <h2 className="text-lg font-bold mb-4 flex items-center justify-between">
                Notifications
                {data.unreadCount > 0 && (
                  <span className="bg-rose-500 text-white text-xs px-2 py-1 rounded-full">
                    {data.unreadCount} New
                  </span>
                )}
              </h2>
              <ul className="space-y-3">
                {data.notifications.map((n) => (
                  <li
                    key={n._id}
                    className={`p-3 rounded-lg border ${n.isRead ? "bg-white border-slate-100 text-slate-500" : "bg-brand-50 border-brand-100 text-slate-800"}`}
                  >
                    <div className="font-semibold text-sm">{n.title}</div>
                    <div className="text-sm mt-0.5">{n.message}</div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </section>
  );
}
