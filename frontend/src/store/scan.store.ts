import { create } from 'zustand';

interface ScanState {
  /** Prefer MongoDB `Scan._id` when the upload pipeline returned it; may be client UUID during scan */
  scanId: string | null;
  /** Same as dashboard route param: graph document UUID */
  analysisId: string | null;
  graphProjectId: string | null;
  projectName: string | null;
  mongoScanId: string | null;
  mongoProjectId: string | null;
  isScanning: boolean;
  scanProgress: number;
  setScan: (payload: {
    scanId: string;
    analysisId: string;
    graphProjectId: string;
    projectName: string;
    mongoScanId?: string | null;
    mongoProjectId?: string | null;
  }) => void;
  setScanning: (isScanning: boolean, progress?: number) => void;
  clearScan: () => void;
}

export const useScanStore = create<ScanState>((set) => ({
  scanId: null,
  analysisId: null,
  graphProjectId: null,
  projectName: null,
  mongoScanId: null,
  mongoProjectId: null,
  isScanning: false,
  scanProgress: 0,
  setScan: ({ scanId, analysisId, graphProjectId, projectName, mongoScanId, mongoProjectId }) =>
    set({
      scanId,
      analysisId,
      graphProjectId,
      projectName,
      mongoScanId: mongoScanId ?? null,
      mongoProjectId: mongoProjectId ?? null,
    }),
  setScanning: (isScanning, progress = 0) => set({ isScanning, scanProgress: progress }),
  clearScan: () =>
    set({
      scanId: null,
      analysisId: null,
      graphProjectId: null,
      projectName: null,
      mongoScanId: null,
      mongoProjectId: null,
      isScanning: false,
      scanProgress: 0,
    }),
}));
