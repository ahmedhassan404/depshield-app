export interface SBOMComponent {
  name: string;
  version: string;
  purl: string;
  licenses: string[];
  riskLevel: string;
}

export interface SBOMReport {
  bomFormat: 'CycloneDX';
  specVersion: '1.4';
  serialNumber: string;
  version: number;
  metadata: { timestamp: string; component: { name: string; version: string } };
  components: SBOMComponent[];
}

export interface JSONVulnerabilityReport {
  generatedAt: string;
  project: string;
  totalDependencies: number;
  vulnerabilities: Array<{
    package: string;
    version: string;
    cveId: string;
    severity: string;
    description: string;
  }>;
}
