import type { RiskLevel } from '@/types';

export const RISK_LEVELS: Record<RiskLevel, { label: string; color: string; bg: string; border: string }> = {
  safe: {
    label: 'Safe',
    color: 'var(--success)',
    bg: 'var(--success-dim)',
    border: 'rgba(0,230,118,0.3)',
  },
  suspicious: {
    label: 'Suspicious',
    color: 'var(--warning)',
    bg: 'var(--warning-dim)',
    border: 'rgba(255,179,0,0.3)',
  },
  high_risk: {
    label: 'High Risk',
    color: 'var(--danger)',
    bg: 'var(--danger-dim)',
    border: 'rgba(255,61,109,0.3)',
  },
};

export const RISK_THRESHOLDS = {
  safe: { min: 0, max: 39 },
  suspicious: { min: 40, max: 69 },
  high_risk: { min: 70, max: 100 },
};
