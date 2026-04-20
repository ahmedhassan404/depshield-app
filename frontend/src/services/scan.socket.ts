import { io, type Socket } from 'socket.io-client';

export type ScanPhase =
  | 'INIT'
  | 'PARSING'
  | 'RESOLVING_DEPENDENCIES'
  | 'BUILDING_GRAPH'
  | 'COLLECTING_METADATA'
  | 'SCANNING_VULNERABILITIES'
  | 'ANALYZING'
  | 'COMPLETED'
  | 'ERROR';

export interface ScanProgressPayload {
  scanId: string;
  phase: ScanPhase | string;
  progress: number;
  message: string;
  currentPackage: string | null;
  totalPackages: number | null;
  processedPackages: number | null;
}

export interface ScanCompletePayload {
  scanId: string;
  phase?: string;
  progress?: number;
  projectId?: string;
  projectName?: string;
  fileType?: string;
  summary?: unknown;
  graph?: unknown;
  metadata?: unknown;
  vulnerabilities?: unknown;
}

export interface ScanErrorPayload {
  scanId?: string;
  phase?: string;
  error: string;
  progress?: number;
  partial?: unknown;
}

export interface ScanHandlers {
  onStart?: () => void;
  onProgress?: (p: ScanProgressPayload) => void;
  onPhaseChange?: (phase: string, previousPhase?: string) => void;
  onComplete?: (p: ScanCompletePayload) => void;
  onError?: (p: ScanErrorPayload) => void;
}

/**
 * Connect to `/scan` namespace, join `scanId` room, register handlers. Returns disconnect cleanup.
 */
export function subscribeScanChannel(scanId: string, handlers: ScanHandlers): () => void {
  const socket: Socket = io('/scan', {
    path: '/socket.io',
    transports: ['websocket', 'polling'],
    withCredentials: true,
    autoConnect: true,
  });

  const onConnect = () => {
    socket.emit('join-scan', scanId);
  };

  socket.on('connect', onConnect);
  if (socket.connected) onConnect();

  socket.on('scan:start', () => handlers.onStart?.());
  socket.on('scan:progress', (p: ScanProgressPayload) => handlers.onProgress?.(p));
  socket.on('scan:phase-change', (x: { phase: string; previousPhase?: string }) =>
    handlers.onPhaseChange?.(x.phase, x.previousPhase)
  );
  socket.on('scan:complete', (p: ScanCompletePayload) => handlers.onComplete?.(p));
  socket.on('scan:error', (p: ScanErrorPayload) =>
    handlers.onError?.({
      ...p,
      error: typeof p?.error === 'string' ? p.error : 'Scan failed',
    })
  );

  return () => {
    socket.off('connect', onConnect);
    socket.disconnect();
  };
}
