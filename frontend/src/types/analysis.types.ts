export interface MaintainerInfo {
  name: string;
  email: string;
  emailDomain: string;
  accountAgeDays: number;
  lastActivity: string;
  isSuspicious: boolean;
}

export interface VersionEntry {
  version: string;
  publishedAt: string;
  sizeBytes: number;
  integrityHash?: string;
}

export interface Analysis {
  analysisId: string;
  dependencyId: string;
  anomalyScore: number;
  isTyposquat: boolean;
  typosquatTarget?: string;
  typosquatSimilarity?: number;
  behaviorRisk: number;
  modelVersion: string;
  analyzedAt: string;
  featureImportances: Record<string, number>;
}
