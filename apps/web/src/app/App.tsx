import { useEffect, useState } from 'react';
import type { HealthCheckData } from '@veyra/shared';
import { apiClient } from '@/lib/api-client';

type HealthState =
  | { status: 'loading' }
  | { status: 'ready'; data: HealthCheckData }
  | { status: 'unavailable'; message: string };

export function App() {
  const [health, setHealth] = useState<HealthState>({ status: 'loading' });

  useEffect(() => {
    const controller = new AbortController();

    apiClient
      .getHealth(controller.signal)
      .then((data) => {
        setHealth({ status: 'ready', data });
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        const message =
          err instanceof Error ? err.message : 'API server is unreachable.';
        setHealth({ status: 'unavailable', message });
      });

    return () => controller.abort();
  }, []);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 py-16">
      <div className="w-full max-w-lg border border-neutral-800 bg-neutral-900/50 p-8">
        <p className="text-xs tracking-[0.25em] text-neutral-400 uppercase">
          Technical Scaffold
        </p>
        <h1 className="mt-3 text-2xl font-medium tracking-wide text-neutral-100">
          VEYRA ORBITAL
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-neutral-400">
          Initial application shell is running. See{' '}
          <code className="text-neutral-200">CLAUDE.md</code> and{' '}
          <code className="text-neutral-200">docs/IMPLEMENTATION_PLAN.md</code>{' '}
          to begin Phase 2.
        </p>

        <div className="mt-6 border-t border-neutral-800 pt-4 text-xs text-neutral-400">
          <span className="font-medium text-neutral-300">API Status: </span>
          {health.status === 'loading' && <span>Checking /api/health...</span>}
          {health.status === 'ready' && (
            <span className="text-emerald-400">
              Connected ({health.data.service} · {health.data.environment})
            </span>
          )}
          {health.status === 'unavailable' && (
            <span className="text-amber-400">
              Unavailable ({health.message})
            </span>
          )}
        </div>
      </div>
    </main>
  );
}
