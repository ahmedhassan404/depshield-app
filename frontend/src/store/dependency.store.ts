import { create } from 'zustand';
import type { Dependency, DependencyGraph } from '@/types';

interface DependencyState {
  dependencies: Dependency[];
  graph: DependencyGraph | null;
  /** Which project the current graph belongs to (matches URL /api/graphs/:projectId). */
  graphOwnerProjectId: string | null;
  setDependencies: (deps: Dependency[]) => void;
  assignProjectGraph: (projectId: string, graph: DependencyGraph, dependencies: Dependency[]) => void;
  clear: () => void;
}

export const useDependencyStore = create<DependencyState>((set) => ({
  dependencies: [],
  graph: null,
  graphOwnerProjectId: null,
  setDependencies: (dependencies) => set({ dependencies }),
  assignProjectGraph: (projectId, graph, dependencies) =>
    set({ graph, dependencies, graphOwnerProjectId: projectId }),
  clear: () => set({ dependencies: [], graph: null, graphOwnerProjectId: null }),
}));
