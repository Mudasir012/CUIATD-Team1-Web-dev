import { useState } from 'react';

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [resultHtml, setResultHtml] = useState('');
  const [error, setError] = useState('');

  const handleSearch = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch(`/search?q=${encodeURIComponent(query)}`, {
        credentials: 'include',
      });
      const text = await res.text();
      setResultHtml(text);
    } catch {
      setError('Search service unavailable.');
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-6 py-8">
      <h1 className="text-xl font-semibold text-slate-900">Directory Search</h1>
      <p className="mt-1 text-sm text-slate-600">
        Search employees by name or username.
      </p>

      <form onSubmit={handleSearch} className="mt-5 flex gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search term..."
          className="w-full max-w-md rounded border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
        />
        <button
          type="submit"
          className="rounded bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
        >
          Search
        </button>
        {query && (
          <a
            href={`/search?q=${encodeURIComponent(query)}`}
            target="_blank"
            rel="noreferrer"
            className="rounded border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
          >
            Open raw response
          </a>
        )}
      </form>

      {error && (
        <div className="mt-4 rounded border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      {resultHtml && (
        <div className="mt-6 rounded border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Server response</div>
          <pre className="mt-2 overflow-x-auto whitespace-pre-wrap font-mono text-xs text-slate-800">
            {resultHtml}
          </pre>
        </div>
      )}
    </main>
  );
}
