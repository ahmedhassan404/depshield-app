import { useEffect, useMemo, useRef, useState } from 'react';
import type { DependencyGraph as DependencyGraphType } from '@/types';

const RISK_COLORS = { safe: '#00e676', suspicious: '#ffb300', high_risk: '#ff3d6d' };

type Viewport = { x: number; y: number; k: number };

interface Props {
  graph: DependencyGraphType;
  onNodeClick?: (nodeName: string) => void;
  highlightNodeIds?: Set<string>;
  focusNodeId?: string | null;
  command?: { type: 'expandAll' | 'collapseAll' | 'zoomIn' | 'zoomOut' | 'resetView'; nonce: number } | null;
}

export function DependencyGraph({ graph, onNodeClick, highlightNodeIds, focusNodeId, command }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [viewport, setViewport] = useState<Viewport>({ x: 0, y: 0, k: 1 });
  const [dragging, setDragging] = useState<{ id: string; dx: number; dy: number } | null>(null);
  const [panning, setPanning] = useState<{ sx: number; sy: number; vx: number; vy: number } | null>(null);
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  const [canvasSize, setCanvasSize] = useState<{ w: number; h: number }>({ w: 700, h: 420 });
  const [pos, setPos] = useState<Record<string, { x: number; y: number }>>({});

  const { nodes, edges } = graph;

  const layout = useMemo(() => {
    const W = canvasSize.w;
    const H = canvasSize.h;
    const cx = W / 2;
    const cy = H / 2;

    const byDepth: Record<number, typeof nodes> = {};
    nodes.forEach((n) => {
      if (!byDepth[n.depth]) byDepth[n.depth] = [];
      byDepth[n.depth].push(n);
    });

    const positions: Record<string, { x: number; y: number }> = {};
    Object.entries(byDepth).forEach(([depthStr, depthNodes]) => {
      const depth = Number(depthStr);
      const numNodes = depthNodes.length;
      const baseR = depth === 0 ? 0 : depth * 150; // Increased base spacing
      const minDistance = 60; // Minimum distance between nodes
      const circumference = numNodes * minDistance;
      const minR = circumference / (2 * Math.PI);
      const r = Math.max(baseR, minR);

      depthNodes.forEach((n, i) => {
        const angle = (i / numNodes) * Math.PI * 2 - Math.PI / 2;
        positions[n.id] = { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
      });
    });

    return { positions, W, H };
  }, [canvasSize.h, canvasSize.w, nodes]);

  const filtered = useMemo(() => {
    if (!collapsed.size) return { nodes, edges };
    const hidden = new Set<string>();
    const bySource = new Map<string, string[]>();
    for (const e of edges) {
      if (!bySource.has(e.source)) bySource.set(e.source, []);
      bySource.get(e.source)!.push(e.target);
    }

    const q: string[] = [];
    collapsed.forEach((id) => q.push(id));
    while (q.length) {
      const cur = q.shift()!;
      const children = bySource.get(cur) || [];
      for (const c of children) {
        if (hidden.has(c)) continue;
        hidden.add(c);
        q.push(c);
      }
    }

    const visibleNodes = nodes.filter((n) => n.id === 'root' || !hidden.has(n.id));
    const visible = new Set(visibleNodes.map((n) => n.id));
    const visibleEdges = edges.filter((e) => visible.has(e.source) && visible.has(e.target));
    return { nodes: visibleNodes, edges: visibleEdges };
  }, [collapsed, edges, nodes]);

  // Expand/collapse all commands from parent
  useEffect(() => {
    if (!command) return;
    if (command.type === 'expandAll') setCollapsed(new Set());
    if (command.type === 'collapseAll') {

      const next = new Set<string>();
      for (const n of nodes) if (n.id !== 'root') next.add(n.id);
      setCollapsed(next);
    }
    if (command.type === 'resetView') {
      setViewport({ x: 0, y: 0, k: 1 });
      return;
    }
    if (command.type === 'zoomIn' || command.type === 'zoomOut') {
      const factor = command.type === 'zoomIn' ? 1.18 : 0.85;
      const nextK = Math.max(0.4, Math.min(3, viewport.k * factor));
      // Zoom around canvas center
      const cx = viewport.x + (layout.W / viewport.k) / 2;
      const cy = viewport.y + (layout.H / viewport.k) / 2;
      const vbW2 = layout.W / nextK;
      const vbH2 = layout.H / nextK;
      setViewport({ x: cx - vbW2 / 2, y: cy - vbH2 / 2, k: nextK });
    }
  }, [command?.nonce]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep the SVG viewBox in sync with viewport.
  useEffect(() => {
    if (!svgRef.current) return;
    const svg = svgRef.current;
    const vbW = layout.W / viewport.k;
    const vbH = layout.H / viewport.k;
    svg.setAttribute('viewBox', `${viewport.x} ${viewport.y} ${vbW} ${vbH}`);
  }, [layout.H, layout.W, viewport.k, viewport.x, viewport.y]);

  // Track actual rendered SVG size (for correct zoom/pan math)
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const ro = new ResizeObserver(() => {
      const w = svg.clientWidth || 700;
      const h = svg.clientHeight || 420;
      setCanvasSize({ w, h });
    });
    ro.observe(svg);
    return () => ro.disconnect();
  }, []);

  // Focus (center) a specific node, used by search "jump"
  useEffect(() => {
    if (!focusNodeId) return;
    const p = pos[focusNodeId] || layout.positions[focusNodeId];
    if (!p) return;
    const nextK = Math.max(0.6, Math.min(2.4, viewport.k < 1.4 ? 1.6 : viewport.k));
    const vbW = layout.W / nextK;
    const vbH = layout.H / nextK;
    setViewport({ x: p.x - vbW / 2, y: p.y - vbH / 2, k: nextK });
  }, [focusNodeId, layout.H, layout.W, layout.positions, pos, viewport.k]);

  function svgPoint(evt: PointerEvent | WheelEvent) {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const pt = svg.createSVGPoint();
    pt.x = 'clientX' in evt ? evt.clientX : 0;
    pt.y = 'clientY' in evt ? evt.clientY : 0;
    const ctm = svg.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    const inv = ctm.inverse();
    const p = pt.matrixTransform(inv);
    return { x: p.x, y: p.y };
  }

  function handleWheel(e: React.WheelEvent<SVGSVGElement>) {
    e.preventDefault();
    const delta = -e.deltaY;
    const zoomFactor = delta > 0 ? 1.12 : 0.89;
    const nextK = Math.max(0.4, Math.min(3, viewport.k * zoomFactor));
    const p = svgPoint(e.nativeEvent);
    const vbW = layout.W / viewport.k;
    const vbH = layout.H / viewport.k;
    const vbW2 = layout.W / nextK;
    const vbH2 = layout.H / nextK;

    // Zoom around pointer position.
    const relX = (p.x - viewport.x) / vbW;
    const relY = (p.y - viewport.y) / vbH;
    const nextX = p.x - relX * vbW2;
    const nextY = p.y - relY * vbH2;
    setViewport({ x: nextX, y: nextY, k: nextK });
  }

  useEffect(() => {
    // Reset node positions when graph/layout changes
    setPos({ ...layout.positions });
    setSelectedId(null);
    setCollapsed(new Set());
    setViewport({ x: 0, y: 0, k: 1 });
  }, [layout.positions]);

  function onPointerDownNode(e: React.PointerEvent, id: string) {
    if (id === 'root') return;
    e.stopPropagation();
    const p = svgPoint(e.nativeEvent);
    const cur = pos[id];
    if (!cur) return;
    (e.currentTarget as SVGGElement).setPointerCapture(e.pointerId);
    setDragging({ id, dx: p.x - cur.x, dy: p.y - cur.y });
  }

  function onPointerMoveSvg(e: React.PointerEvent<SVGSVGElement>) {
    if (dragging) {
      const p = svgPoint(e.nativeEvent);
      const next = { x: p.x - dragging.dx, y: p.y - dragging.dy };
      setPos((prev) => ({ ...prev, [dragging.id]: next }));
      return;
    }

    if (panning) {
      const dxPx = e.clientX - panning.sx;
      const dyPx = e.clientY - panning.sy;
      // Convert screen pixels to viewBox units at current zoom
      const scaleX = (layout.W / viewport.k) / (canvasSize.w || layout.W);
      const scaleY = (layout.H / viewport.k) / (canvasSize.h || layout.H);
      setViewport({
        x: panning.vx - dxPx * scaleX,
        y: panning.vy - dyPx * scaleY,
        k: viewport.k,
      });
    }
  }

  function onPointerUpSvg() {
    if (dragging) setDragging(null);
    if (panning) setPanning(null);
  }

  function toggleCollapse(id: string) {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <svg
      ref={svgRef}
      width="100%"
      height="420"
      onWheel={handleWheel}
      onPointerDown={(e) => {
        if (dragging) return;
        if (e.button !== 0) return;
        setPanning({ sx: e.clientX, sy: e.clientY, vx: viewport.x, vy: viewport.y });
      }}
      onPointerMove={onPointerMoveSvg}
      onPointerUp={onPointerUpSvg}
      onPointerCancel={onPointerUpSvg}
      style={{ background: 'transparent', display: 'block', touchAction: 'none' }}
    >
      <defs>
        <filter id="glow">
          <feGaussianBlur stdDeviation="3" result="blur"/>
          <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>
      {/* Edges */}
      {filtered.edges.map((e) => {
        const s = pos[e.source] || layout.positions[e.source];
        const t = pos[e.target] || layout.positions[e.target];
        if (!s || !t) return null;
        const isSelected = selectedId && (e.source === selectedId || e.target === selectedId);
        return (
          <line
            key={`${e.source}->${e.target}`}
            x1={s.x}
            y1={s.y}
            x2={t.x}
            y2={t.y}
            stroke={isSelected ? 'var(--graph-edge-active)' : 'var(--graph-edge)'}
            strokeWidth={isSelected ? 2.5 : 1.4}
          />
        );
      })}

      {/* Nodes */}
      {filtered.nodes.map((n) => {
        const p = pos[n.id] || layout.positions[n.id];
        if (!p) return null;
        const isRoot = n.id === 'root';
        const r = isRoot ? 22 : 16;
        const color = RISK_COLORS[n.riskLevel];
        const selected = selectedId === n.id;
        const highlighted = highlightNodeIds?.has(n.id) === true;

        const label = n.name.length > 12 ? `${n.name.slice(0, 11)}…` : n.name;
        return (
          <g
            key={n.id}
            transform={`translate(${p.x},${p.y})`}
            style={{ cursor: isRoot ? 'default' : dragging?.id === n.id ? 'grabbing' : 'pointer' }}
            onPointerDown={(e) => onPointerDownNode(e, n.id)}
            onClick={() => {
              if (isRoot) return;
              setSelectedId(n.id);
              if ((window.event as MouseEvent | undefined)?.shiftKey) toggleCollapse(n.id);
              onNodeClick?.(n.name);
            }}
          >
            <circle
              r={r}
              fill={selected ? `${color}45` : highlighted ? `${color}30` : `${color}15`}
              stroke={highlighted ? 'var(--graph-edge-active)' : color}
              strokeWidth={isRoot ? 2.5 : selected ? 3 : highlighted ? 2.5 : 1.5}
              filter={selected || highlighted ? 'url(#glow)' : undefined}
            />
            {isRoot ? (
              <path
                d="M0 -9.5 L8.2 -4.75 L8.2 4.75 L0 9.5 L-8.2 4.75 L-8.2 -4.75 Z"
                fill="none"
                stroke={color}
                strokeWidth={1.35}
                strokeLinejoin="round"
              />
            ) : (
              <circle r={4} fill={color} opacity={0.85} />
            )}
            <text
              textAnchor="middle"
              y={r + 14}
              fontSize="11"
              fontFamily="var(--font-mono), 'JetBrains Mono', monospace"
              fill="currentColor"
              style={{ color: 'var(--graph-label)' }}
            >
              {label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
