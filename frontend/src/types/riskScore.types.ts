export type RiskLevel = 'safe' | 'suspicious' | 'high_risk';

export interface RiskScore {
  riskId: string;
  packageName: string;
  totalScore: number;
  cvssComponent: number;
  anomalyComponent: number;
  typosquatComponent: number;
  maintainerComponent: number;
  versionComponent: number;
  finalRiskLevel: RiskLevel;
  analysisId: string;
}
