export default function StaticPage({ title, body }) {
  return (
    <section className="max-w-3xl mx-auto px-4 py-16">
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="mt-4 text-slate-600">{body || `${title} content for AdFlow Pro platform.`}</p>
    </section>
  );
}
