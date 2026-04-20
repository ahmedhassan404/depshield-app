import { useEffect, useState } from 'react';
import {
  buildDependenciesFromGraph,
  getDependencyGraph,
} from '@/services/dependency.service';
import { useDependencyStore } from '@/store/dependency.store';

/**
 * Loads graph + dependency list for the dashboard from the API when `projectId`
 * is present in the URL. Clears stale graphs when the id changes or is removed.
 */
export function useDashboardProjectLoader(projectId: string | undefined) {
  const assignProjectGraph = useDependencyStore((s) => s.assignProjectGraph);
  const clear = useDependencyStore((s) => s.clear);
  const [loading, setLoading] = useState(!!projectId);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!projectId) {
      clear();
      setLoading(false);
      setError(null);
      return;
    }

    const { graphOwnerProjectId, graph } = useDependencyStore.getState();
    if (graphOwnerProjectId === projectId && graph) {
      setLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    clear();

    (async () => {
      try {
        const graph = await getDependencyGraph(projectId);
        const deps = buildDependenciesFromGraph(projectId, graph);
        if (cancelled) return;
        assignProjectGraph(projectId, graph, deps);
      } catch (e) {
        if (!cancelled) {
          setError((e as Error).message);
          clear();
          // B3 FIX: Redirect to history if the graph doesn't exist
          setTimeout(() => {
            window.location.href = '/dashboard/history';
          }, 2000);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [projectId, assignProjectGraph, clear]);

  return { loading, error };
}
