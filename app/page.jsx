'use client';

import { useCallback, useEffect, useState } from 'react';

const SCAN_STEPS = [
  'Fetching HTML...',
  'Parsing DOM...',
  'Detecting auth components...',
];

const DEMOS = [
  {
    url: 'https://github.com/login',
    name: 'GitHub',
    category: 'Code hosting platform',
  },
  {
    url: 'https://www.reddit.com/login',
    name: 'Reddit',
    category: 'Social news platform',
  },
  {
    url: 'https://stackoverflow.com/users/login',
    name: 'Stack Overflow',
    category: 'Developer Q&A',
  },
  {
    url: 'https://news.ycombinator.com/login',
    name: 'Hacker News',
    category: 'Tech news',
  },
  {
    url: 'https://login.yahoo.com',
    name: 'Yahoo',
    category: 'Email & account login',
  },
];

function isValidHttpUrl(value) {
  if (!value || typeof value !== 'string') return false;
  try {
    const u = new URL(value.trim());
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

function formatTs(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'medium',
    });
  } catch {
    return iso;
  }
}

function HighlightedSnippet({ code }) {
  const parts = String(code).split(/(<[^>]+>)/g);
  return (
    <code className="block whitespace-pre-wrap break-all text-[13px] leading-relaxed">
      {parts.map((part, i) => {
        if (part.startsWith('<') && part.endsWith('>')) {
          return (
            <span key={i} className="text-emerald-400/90">
              {part}
            </span>
          );
        }
        if (/^[\s\n]+$/.test(part)) {
          return <span key={i}>{part}</span>;
        }
        return (
          <span key={i} className="text-slate-300">
            {part}
          </span>
        );
      })}
    </code>
  );
}

function badgeForType(type) {
  switch (type) {
    case 'auth_form':
      return 'bg-sky-500/15 text-sky-300 ring-sky-500/40';
    case 'password_field':
      return 'bg-violet-500/15 text-violet-300 ring-violet-500/40';
    case 'auth_container':
      return 'bg-amber-500/15 text-amber-200 ring-amber-500/35';
    default:
      return 'bg-slate-500/15 text-slate-300 ring-slate-500/30';
  }
}

function ShieldIcon() {
  return (
    <svg
      className="h-9 w-9 text-emerald-400"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 3.5 5 6v5.5c0 3.65 2.35 7.05 7 8.5 4.65-1.45 7-4.85 7-8.5V6l-7-2.5Z"
      />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9.75 12.75 11 14.25l3.25-3.75"
      />
    </svg>
  );
}

export default function Home() {
  const [url, setUrl] = useState('');
  const [showUrlError, setShowUrlError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [result, setResult] = useState(null);
  const [copiedIdx, setCopiedIdx] = useState(null);

  useEffect(() => {
    if (!loading) {
      setStepIndex(0);
      return undefined;
    }
    const id = setInterval(() => {
      setStepIndex((i) => (i + 1) % SCAN_STEPS.length);
    }, 650);
    return () => clearInterval(id);
  }, [loading]);

  const runScan = useCallback(async (targetUrl) => {
    const trimmed = String(targetUrl).trim();
    if (!isValidHttpUrl(trimmed)) {
      setShowUrlError(true);
      setResult(null);
      return;
    }
    setShowUrlError(false);
    setLoading(true);
    setResult(null);
    setStepIndex(0);

    try {
      const res = await fetch('/api/scrape', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: trimmed }),
      });
      const data = await res.json();
      setResult(data);
    } catch (e) {
      setResult({
        success: false,
        error: e.message || 'Request failed',
        url: trimmed,
      });
    } finally {
      setLoading(false);
    }
  }, []);

  const onSubmit = (e) => {
    e.preventDefault();
    runScan(url);
  };

  const onDemoClick = (demoUrl) => {
    setUrl(demoUrl);
    runScan(demoUrl);
  };

  const onCopy = async (snippet, idx) => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx((c) => (c === idx ? null : c)), 2000);
    } catch {
      setCopiedIdx(null);
    }
  };

  const banner = (() => {
    if (!result) return null;
    if (result.success === false) {
      return {
        className:
          'border-red-500/40 bg-red-950/50 text-red-100 ring-1 ring-red-500/30',
        text: `✗ Error scanning URL — ${result.error || 'Unknown error'}`,
      };
    }
    if (result.found) {
      return {
        className:
          'border-emerald-500/40 bg-emerald-950/40 text-emerald-50 ring-1 ring-emerald-500/25',
        text: '✓ Authentication components detected',
      };
    }
    return {
      className:
        'border-amber-500/40 bg-amber-950/35 text-amber-50 ring-1 ring-amber-500/25',
      text: '⚠ No authentication components found',
    };
  })();

  return (
    <div className="min-h-screen px-4 pb-20 pt-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="mb-10 flex flex-col gap-4 border-b border-slate-800/80 pb-8 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="rounded-xl border border-emerald-500/20 bg-slate-900/60 p-2 shadow-lg shadow-emerald-900/10">
              <ShieldIcon />
            </div>
            <div>
              <h1 className="font-mono text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                AuthScan
              </h1>
              <p className="mt-1 font-mono text-sm text-emerald-400/90">
                Web Authentication Component Detector
              </p>
              <p className="mt-2 max-w-xl text-sm text-slate-400">
                Analyze any website for login forms and authentication
                components
              </p>
            </div>
          </div>
        </header>

        <section className="mb-10 rounded-xl border border-slate-800 bg-slate-900/40 p-6 shadow-xl backdrop-blur-sm">
          <form onSubmit={onSubmit} className="flex flex-col gap-4 sm:flex-row">
            <div className="flex-1">
              <label htmlFor="url" className="sr-only">
                URL to scan
              </label>
              <input
                id="url"
                name="url"
                type="url"
                inputMode="url"
                autoComplete="url"
                placeholder="https://example.com"
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value);
                  if (showUrlError) setShowUrlError(false);
                }}
                onBlur={() => {
                  if (url.trim() && !isValidHttpUrl(url)) setShowUrlError(true);
                }}
                className={`w-full rounded-lg border bg-slate-950/80 px-4 py-3 font-mono text-sm text-slate-100 placeholder:text-slate-600 outline-none ring-2 ring-transparent transition focus:ring-emerald-500/50 ${
                  showUrlError
                    ? 'border-red-500 ring-red-500/30'
                    : 'border-slate-700'
                }`}
              />
              {showUrlError && (
                <p className="mt-2 text-xs text-red-400">
                  Please enter a valid URL starting with http:// or https://
                </p>
              )}
            </div>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-6 py-3 font-mono text-sm font-medium text-white shadow-lg shadow-emerald-900/30 transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading && (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              )}
              {loading ? 'Scanning…' : 'Scan'}
            </button>
          </form>
        </section>

        <section className="mb-10">
          <h2 className="mb-4 font-mono text-xs font-medium uppercase tracking-widest text-slate-500">
            Pre-loaded demo sites
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {DEMOS.map((d) => (
              <button
                key={d.url}
                type="button"
                onClick={() => onDemoClick(d.url)}
                className="group flex flex-col rounded-xl border border-slate-800 bg-slate-900/30 p-4 text-left transition hover:border-emerald-500/35 hover:bg-slate-900/60"
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="font-mono text-base font-semibold text-white">
                    {d.name}
                  </span>
                  <span className="rounded-full bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-400 ring-1 ring-slate-700">
                    {d.category}
                  </span>
                </div>
                <p className="mb-3 break-all font-mono text-[11px] text-slate-500">
                  {d.url}
                </p>
                <span className="mt-auto inline-flex items-center gap-1 font-mono text-xs text-emerald-400 group-hover:text-emerald-300">
                  → Scan
                </span>
              </button>
            ))}
          </div>
        </section>

        {loading && (
          <section
            className="mb-10 rounded-xl border border-slate-800 bg-slate-900/50 p-6"
            aria-busy="true"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="h-10 w-10 shrink-0 animate-pulse rounded-lg bg-slate-800" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-40 animate-pulse rounded bg-slate-800" />
                <div className="h-3 max-w-md animate-pulse rounded bg-slate-800/80" />
                <p className="pt-2 font-mono text-sm text-emerald-400/90">
                  {SCAN_STEPS[stepIndex]}
                </p>
              </div>
            </div>
          </section>
        )}

        {result && banner && (
          <section className="space-y-6">
            <div
              className={`rounded-lg border px-4 py-3 font-mono text-sm ${banner.className}`}
              role="status"
            >
              {banner.text}
            </div>

            <div className="grid gap-3 rounded-xl border border-slate-800 bg-slate-900/30 p-4 font-mono text-xs text-slate-400 sm:grid-cols-3">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-500">
                  URL scanned
                </div>
                <div className="mt-1 break-all text-slate-300">
                  {result.url || '—'}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-500">
                  Page title
                </div>
                <div className="mt-1 text-slate-300">
                  {result.success ? result.title || '—' : '—'}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-500">
                  Timestamp
                </div>
                <div className="mt-1 text-slate-300">
                  {result.success
                    ? formatTs(result.scrapedAt)
                    : formatTs(new Date().toISOString())}
                </div>
              </div>
            </div>

            {result.success && result.found && result.components?.length > 0 && (
              <div className="space-y-4">
                <h3 className="font-mono text-sm font-medium text-slate-300">
                  Components ({result.components.length})
                </h3>
                <ul className="space-y-4">
                  {result.components.map((c, idx) => (
                    <li
                      key={`${c.type}-${idx}-${c.selector}`}
                      className="rounded-xl border border-slate-800 bg-slate-950/50 p-4"
                    >
                      <div className="mb-3 flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-md px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide ring-1 ${badgeForType(c.type)}`}
                        >
                          {c.type.replace(/_/g, ' ')}
                        </span>
                        <span className="text-sm font-medium text-slate-200">
                          {c.label}
                        </span>
                      </div>
                      <div className="mb-3 font-mono text-[11px] text-slate-500">
                        Selector:{' '}
                        <span className="text-emerald-400/90">{c.selector}</span>
                      </div>
                      <div className="relative rounded-lg border border-slate-800 bg-slate-950 p-3">
                        <pre className="max-h-80 overflow-auto font-mono text-[13px]">
                          <HighlightedSnippet code={c.snippet} />
                        </pre>
                        <button
                          type="button"
                          onClick={() => onCopy(c.snippet, idx)}
                          className="mt-3 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 font-mono text-xs text-slate-300 hover:border-emerald-500/40 hover:text-white"
                        >
                          {copiedIdx === idx ? 'Copied!' : 'Copy Snippet'}
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {result.success && !result.found && (
              <div className="rounded-xl border border-slate-800 bg-slate-900/30 p-6 text-sm text-slate-400">
                <p className="mb-3 text-slate-300">{result.summary}</p>
                <p className="mb-2">
                  Many sites render login UI only in the browser (React, Vue,
                  etc.), so the raw HTML may not contain a form until JavaScript
                  runs.
                </p>
                <p>
                  Try opening a dedicated login path (for example{' '}
                  <span className="font-mono text-slate-300">/login</span> or{' '}
                  <span className="font-mono text-slate-300">/signin</span>)
                  if the homepage shows no auth markup.
                </p>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
