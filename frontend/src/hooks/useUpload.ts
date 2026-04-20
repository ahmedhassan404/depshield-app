import { useCallback, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '@/constants/routes';
import { useScanStore } from '@/store/scan.store';
import { useDependencyStore } from '@/store/dependency.store';
import { validateFiles, uploadFiles } from '@/services/upload.service';
import { subscribeScanChannel, type ScanProgressPayload } from '@/services/scan.socket';

const LIVE_LOG_MAX = 40;

function pushLog(prev: string[], line: string): string[] {
  const next = [...prev, line];
  return next.length > LIVE_LOG_MAX ? next.slice(-LIVE_LOG_MAX) : next;
}

export function useUpload() {
  const navigate = useNavigate();
  const { setScan, setScanning } = useScanStore();
  const { assignProjectGraph } = useDependencyStore();
  const [progress, setProgress] = useState(0);
  const [serverProgress, setServerProgress] = useState(0);
  const [phase, setPhase] = useState<string | null>(null);
  const [liveLogs, setLiveLogs] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const disconnectRef = useRef<(() => void) | null>(null);
  const serverProgressRef = useRef(0);

  const resetLive = useCallback(() => {
    serverProgressRef.current = 0;
    setServerProgress(0);
    setPhase(null);
    setLiveLogs([]);
  }, []);

  async function upload(files: File[], projectName: string) {
    const { valid, invalid } = validateFiles(files);
    if (invalid.length) { setValidationErrors(invalid); return; }
    if (!valid.length) { setError('No valid dependency files found.'); return; }

    disconnectRef.current?.();
    disconnectRef.current = null;

    const scanId = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    resetLive();
    setIsUploading(true);
    setScanning(true, 0);
    setError(null);

    disconnectRef.current = subscribeScanChannel(scanId, {
      onStart: () => {
        setLiveLogs((p) => pushLog(p, 'Scan started'));
      },
      onProgress: (p: ScanProgressPayload) => {
        const pct = Math.max(0, Math.min(100, p.progress));
        serverProgressRef.current = pct;
        setPhase(p.phase);
        setServerProgress(pct);
        if (p.message) setLiveLogs((prev) => pushLog(prev, p.message));
        setScanning(true, pct);
      },
      onPhaseChange: (nextPhase, prev) => {
        setPhase(nextPhase);
        if (prev) setLiveLogs((p) => pushLog(p, `Phase: ${prev} → ${nextPhase}`));
      },
      onError: (err) => {
        setError(err.error);
        setPhase('ERROR');
        setLiveLogs((p) => pushLog(p, `Error: ${err.error}`));
      },
      onComplete: () => {
        setServerProgress(100);
        setPhase('COMPLETED');
        setLiveLogs((p) => pushLog(p, 'Scan complete'));
      },
    });

    try {
      const xhrSetProgress = (pct: number) => {
        setProgress(pct);
        setScanning(true, Math.max(pct, serverProgressRef.current));
      };
      const r = await uploadFiles(valid, scanId, xhrSetProgress);
      if (!r.persisted) {
        setLiveLogs((p) =>
          pushLog(
            p,
            `Warning: scan completed but was not saved (${r.persistenceWarning || 'database unavailable'}).`
          )
        );
      }
      setScan({
        scanId: r.scanId,
        analysisId: r.analysisId,
        graphProjectId: r.graphProjectId,
        projectName: projectName || 'my-project',
        mongoScanId: r.mongoScanId,
        mongoProjectId: r.mongoProjectId,
      });
      assignProjectGraph(r.graphProjectId, r.graph, r.dependencies);
      setScanning(false);
      navigate(ROUTES.dashboardProject(r.graphProjectId));
    } catch (e) {
      setError((e as Error).message);
      setScanning(false);
    } finally {
      disconnectRef.current?.();
      disconnectRef.current = null;
      setIsUploading(false);
    }
  }

  const mergedProgress = Math.max(progress, serverProgress);

  return {
    upload,
    progress: mergedProgress,
    uploadByteProgress: progress,
    serverProgress,
    phase,
    liveLogs,
    isUploading,
    error,
    validationErrors,
  };
}
