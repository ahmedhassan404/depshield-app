
import { useDependencyStore } from '@/store/dependency.store';

export function useDependencyGraph() {
  const { graph, dependencies } = useDependencyStore();
  return { graph, dependencies };
}