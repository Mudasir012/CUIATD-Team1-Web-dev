import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';

export default function SearchPage() {
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const [query, setQuery] = useState(initialQuery);
  const [resultHtml, setResultHtml] = useState('');
  const [error, setError] = useState('');

  const runSearch = async (term) => {
    setError('');
    try {
      const res = await fetch(`/search?q=${encodeURIComponent(term)}`, {
        credentials: 'include',
      });
      const text = await res.text();
      setResultHtml(text);
    } catch {
      setError('Search service unavailable.');
    }
  };

  useEffect(() => {
    if (initialQuery) {
      runSearch(initialQuery);
    }
  }, [initialQuery]);

  const handleSearch = (e) => {
    e.preventDefault();
    runSearch(query);
  };

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-xl font-semibold text-slate-900">Directory Search</h1>
      <p className="mt-1 text-sm text-slate-500">
        Search employees by name or username.
      </p>

      <form
        onSubmit={handleSearch}
        className="mt-5 flex items-center gap-2 rounded-2xl border border-slate-200/80 bg-white p-2"
      >
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search term..."
          className="flex-1 px-2.5 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
        />
        {query && (
          <a
            href={`/search?q=${encodeURIComponent(query)}`}
            target="_blank"
            rel="noreferrer"
            className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            Raw HTML
          </a>
        )}
        <button
          type="submit"
          aria-label="Run search"
          className="flex h-8 w-8 items-center justify-center rounded-full bg-[#111827] text-white hover:bg-slate-800"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      </form>

      {error && (
        <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {resultHtml && (
        <div className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-5">
          <div className="text-xs font-medium text-slate-400">Server response</div>
          <pre className="mt-2 overflow-x-auto whitespace-pre-wrap font-mono text-xs text-slate-800">
            {resultHtml}
          </pre>
        </div>
      )}
    </div>
  );
}
