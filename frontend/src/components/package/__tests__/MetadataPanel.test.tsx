import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MetadataPanel } from '../MetadataPanel';

describe('MetadataPanel', () => {
  const mockMetadata = {
    package_name: 'test-package',
    version: '1.2.3',
    description: 'A test description',
    license: 'MIT',
    homepage_url: 'https://example.com',
    repository_url: 'https://github.com/test/test',
    maintainer_count: 5,
    publish_date: '2024-01-01T00:00:00Z',
    weekly_downloads: 1500,
    size_bytes: 5120, // 5KB
  };

  it('renders package name and version', () => {
    render(<MetadataPanel metadata={mockMetadata as any} />);
    expect(screen.getByText('test-package')).toBeInTheDocument();
    expect(screen.getByText('v1.2.3')).toBeInTheDocument();
  });

  it('renders license information', () => {
    render(<MetadataPanel metadata={mockMetadata as any} />);
    expect(screen.getByText('MIT')).toBeInTheDocument();
  });

  it('renders repository link correctly', () => {
    render(<MetadataPanel metadata={mockMetadata as any} />);
    const link = screen.getByRole('link', { name: /github\.com\/test\/test/i });
    expect(link).toHaveAttribute('href', 'https://github.com/test/test');
  });

  it('shows correctly formatted size and downloads', () => {
    render(<MetadataPanel metadata={mockMetadata as any} />);
    expect(screen.getByText('5.0 KB')).toBeInTheDocument();
    expect(screen.getByText('1,500')).toBeInTheDocument();
  });

  it('shows placeholder for missing data', () => {
    const minimalMeta = { 
      package_name: 'pkg',
      version: '1.0.0',
      publish_date: new Date().toISOString(),
      weekly_downloads: 0,
      size_bytes: 0,
      maintainer_count: 0
    };
    render(<MetadataPanel metadata={minimalMeta as any} />);
    expect(screen.getAllByText('Unknown').length).toBeGreaterThanOrEqual(1);
  });
});
