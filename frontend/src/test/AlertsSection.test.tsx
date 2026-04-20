import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { AlertsSection } from '@/pages/dashboard/sections/AlertsSection';

vi.mock('react-router-dom', () => ({
  useNavigate: () => vi.fn(),
}));

describe('AlertsSection', () => {
  it('renders a summary count when flagged nodes are present', () => {
    render(
      <AlertsSection
        nodes={[
          { id: '1', name: 'left-pad', version: '1.3.0', riskLevel: 'high_risk', riskScore: 92, isDev: false, depth: 1 },
          { id: '2', name: 'isarray', version: '2.0.5', riskLevel: 'suspicious', riskScore: 55, isDev: false, depth: 2 },
          { id: 'root', name: 'project', version: '', riskLevel: 'safe', riskScore: 0, isDev: false, depth: 0 },
        ]}
      />
    );

    expect(screen.getByText('2 alerts')).toBeInTheDocument();
    expect(screen.getByText('left-pad')).toBeInTheDocument();
    expect(screen.getByText('isarray')).toBeInTheDocument();
  });

  it('renders a no-flagged-dependencies message when no alerts exist', () => {
    render(
      <AlertsSection
        nodes={[{ id: 'root', name: 'project', version: '', riskLevel: 'safe', riskScore: 0, isDev: false, depth: 0 }]}
      />
    );

    expect(screen.getByText('0 alerts')).toBeInTheDocument();
    expect(screen.getByText('No flagged dependencies')).toBeInTheDocument();
  });
});
