import { useState, useRef, useCallback } from 'react';
import { ACCEPTED_FILE_NAMES, FILE_DESCRIPTIONS } from '@/constants/fileTypes';

interface Props {
  onFiles: (files: File[], projectName: string) => void;
  isUploading?: boolean;
  progress?: number;
  phase?: string | null;
  liveLogs?: string[];
}

export function FileUploadZone({ onFiles, isUploading, progress = 0, phase, liveLogs = [] }: Props) {
  const [dragging, setDragging] = useState(false);
  const [droppedFiles, setDroppedFiles] = useState<File[]>([]);
  const [projectName, setProjectName] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setDragging(false);
    const files = Array.from(e.dataTransfer.files);
    setDroppedFiles(prev => {
      const names = prev.map(f => f.name);
      return [...prev, ...files.filter(f => !names.includes(f.name))];
    });
  }, []);

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    setDroppedFiles(prev => {
      const names = prev.map(f => f.name);
      return [...prev, ...files.filter(f => !names.includes(f.name))];
    });
  };

  const removeFile = (name: string) => setDroppedFiles(prev => prev.filter(f => f.name !== name));

  const canScan = droppedFiles.length > 0 && !isUploading;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        style={{
          border: `2px dashed ${dragging ? 'var(--accent)' : 'var(--border-bright)'}`,
          borderRadius: 12, padding: '40px 24px', textAlign: 'center',
          cursor: 'pointer', transition: 'all 0.2s',
          background: dragging ? 'var(--accent-glow)' : 'var(--bg-3)',
          position: 'relative', overflow: 'hidden',
        }}
      >
        {isUploading && (
          <div style={{
            position: 'absolute', bottom: 0, left: 0, height: 3,
            width: `${progress}%`, background: 'var(--accent)',
            transition: 'width 0.3s ease', borderRadius: 2,
            boxShadow: '0 0 12px var(--accent)',
          }}/>
        )}
        <div style={{ fontSize: 36, marginBottom: 12, filter: dragging ? 'brightness(1.5)' : 'none' }}>
          {isUploading ? '⟳' : '↑'}
        </div>
        <div style={{ fontSize: 15, color: 'var(--text-0)', fontWeight: 500, marginBottom: 8 }}>
          {isUploading ? `Scan progress ${progress}%` : 'Drop dependency files here'}
        </div>
        <div style={{ fontSize: 13, color: 'var(--text-2)', marginBottom: 8 }}>
          {isUploading
            ? phase
              ? `Phase: ${phase.replace(/_/g, ' ')}`
              : 'Waiting for server…'
            : 'or click to browse files'}
        </div>
        {isUploading && liveLogs.length > 0 && (
          <div
            style={{
              textAlign: 'left',
              maxHeight: 120,
              overflowY: 'auto',
              marginBottom: 12,
              padding: '10px 12px',
              borderRadius: 8,
              background: 'var(--bg-2)',
              border: '1px solid var(--border)',
              fontSize: 11,
              fontFamily: 'var(--font-mono)',
              color: 'var(--text-1)',
              lineHeight: 1.45,
            }}
          >
            {liveLogs.slice(-12).map((line, i) => (
              <div key={`${i}-${line.slice(0, 24)}`}>{line}</div>
            ))}
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap' }}>
          {ACCEPTED_FILE_NAMES.map(name => (
            <span key={name} style={{
              fontSize: 11, fontFamily: 'var(--font-mono)', padding: '3px 8px',
              background: 'var(--bg-2)', border: '1px solid var(--border)',
              borderRadius: 4, color: 'var(--text-1)',
            }}>{name}</span>
          ))}
        </div>
        <input ref={inputRef} type="file" multiple style={{ display: 'none' }} onChange={handleInput}/>
      </div>

      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <input
          type="text" placeholder="Project name (optional)"
          value={projectName} onChange={e => setProjectName(e.target.value)}
          style={{
            flex: 1, background: 'var(--bg-3)', border: '1px solid var(--border)',
            borderRadius: 8, padding: '10px 14px', color: 'var(--text-0)',
            fontSize: 13, outline: 'none', fontFamily: 'var(--font-sans)',
          }}
        />
      </div>

      {droppedFiles.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {droppedFiles.map(f => (
            <div key={f.name} style={{
              display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px',
              background: 'var(--bg-3)', border: '1px solid var(--border)',
              borderRadius: 8,
            }}>
              <span style={{ fontSize: 14 }}>📄</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontFamily: 'var(--font-mono)', color: 'var(--text-0)' }}>{f.name}</div>
                <div style={{ fontSize: 11, color: 'var(--text-2)' }}>
                  {FILE_DESCRIPTIONS[f.name] ?? 'Dependency file'} · {(f.size / 1024).toFixed(1)} KB
                </div>
              </div>
              <button onClick={e => { e.stopPropagation(); removeFile(f.name); }} style={{
                background: 'none', border: 'none', color: 'var(--text-2)',
                cursor: 'pointer', fontSize: 16, padding: '2px 4px',
              }}>×</button>
            </div>
          ))}
        </div>
      )}

      <button onClick={() => canScan && onFiles(droppedFiles, projectName)} disabled={!canScan} style={{
        padding: '12px 24px', background: canScan ? 'var(--accent)' : 'var(--bg-3)',
        border: 'none', borderRadius: 8, color: canScan ? 'var(--bg-0)' : 'var(--text-2)',
        fontSize: 14, fontWeight: 600, cursor: canScan ? 'pointer' : 'not-allowed',
        transition: 'all 0.2s', fontFamily: 'var(--font-sans)',
        boxShadow: canScan ? '0 0 20px rgba(0,212,255,0.3)' : 'none',
      }}>
        {isUploading ? `Scanning... ${progress}%` : `Scan ${droppedFiles.length > 0 ? droppedFiles.length + ' file(s)' : 'Dependencies'}`}
      </button>
    </div>
  );
}
