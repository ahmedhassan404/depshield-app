import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { PackageHeaderSection } from './sections/PackageHeaderSection';
import { TyposquattingSection } from './sections/TyposquattingSection';
import { VulnerabilitySection } from './sections/VulnerabilitySection';
import { MetadataSection } from './sections/MetadataSection';
import { VersionTimelineSection } from './sections/VersionTimelineSection';
import { MaintainerSection } from './sections/MaintainerSection';
import { MaintainerAlertSection } from './sections/MaintainerAlertSection';
import { VersionAlertSection } from './sections/VersionAlertSection';
import { MLAnomalySection } from './sections/MLAnomalySection';
import { MLFeatureSection } from './sections/MLFeatureSection';
import { RiskScoreSection } from './sections/RiskScoreSection';
import { ExplainabilitySection } from './sections/ExplainabilitySection';
import { PackageRemediationSection } from './sections/PackageRemediationSection';
import { usePackageDetail } from '@/hooks/usePackageDetail';
import { getNpmPackageMetadata, type NpmPackageMetadata } from '@/services/npmMetadata.service';
import { NpmMetadataPanel } from '@/components/package/NpmMetadataPanel';
import { ComingSoonCard } from '@/components/ui/ComingSoonCard';

export function PackageDetailPage() {
  const { packageName = '' } = useParams<{ packageName: string }>();
  const {
    metadata, vulnerabilities, analysisMeta, vulnScannedVersion, vulnLatestVersion, vulnError, maintainerAlerts, versionAlerts,
    analysis, riskScore, explanation, loading,
  } = usePackageDetail(packageName);

  const [npmMeta, setNpmMeta] = useState<NpmPackageMetadata | null>(null);
  const [npmMetaLoading, setNpmMetaLoading] = useState(false);

  useEffect(() => {
    const name = (packageName || '').trim();
    if (!name) return;
    // If rich metadata exists (old model), keep it. Otherwise fall back to npm metadata endpoint.
    if (metadata) return;
    let cancelled = false;
    setNpmMetaLoading(true);
    getNpmPackageMetadata(name)
      .then((m) => {
        if (!cancelled) setNpmMeta(m);
      })
      .catch(() => {
        if (!cancelled) setNpmMeta(null);
      })
      .finally(() => {
        if (!cancelled) setNpmMetaLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [metadata, packageName]);

  if (loading) {
    return (
      <AppLayout>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', flexDirection: 'column', gap: 16 }}>
          <div style={{ width: 40, height: 40, border: '3px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }}/>
          <span style={{ color: 'var(--text-2)', fontSize: 13 }}>Analyzing {packageName}...</span>
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
      </AppLayout>
    );
  }

  const hasTyposquat = Boolean(analysis?.isTyposquat && analysis.typosquatTarget);
  const hasAnalysis = Boolean(analysis && riskScore);
  const hasMetadata = Boolean(metadata);
  const hasNpmMeta = Boolean(npmMeta);
  const headerVersion = metadata?.version || npmMeta?.version;

  return (
    <AppLayout>
      <div className="animate-in" style={{ maxWidth: 900, margin: '0 auto' }}>
        <PackageHeaderSection
          packageName={packageName}
          version={headerVersion}
          riskLevel={riskScore?.finalRiskLevel}
          score={riskScore?.totalScore}
        />

        {/* Top-priority: typosquatting banner */}
        {hasTyposquat ? (
          <TyposquattingSection
            isTyposquat={true}
            target={analysis?.typosquatTarget}
            similarity={analysis?.typosquatSimilarity}
            packageName={packageName}
          />
        ) : (
          <ComingSoonCard title="Typosquatting" subtitle="Coming soon"/>
        )}

        {/* 2-column layout */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 20, alignItems: 'start' }}>
          {/* Left column — main detail */}
          <div>
            <VulnerabilitySection
              packageName={packageName}
              vulnerabilities={vulnerabilities}
              analysisMeta={analysisMeta}
              scannedVersion={vulnScannedVersion}
              latestVersion={vulnLatestVersion}
              error={vulnError}
            />
            <MaintainerAlertSection alerts={maintainerAlerts}/>
            <VersionAlertSection alerts={versionAlerts}/>
            {hasAnalysis ? (
              <>
                <MLAnomalySection analysis={analysis!} riskLevel={riskScore!.finalRiskLevel}/>
                <MLFeatureSection features={analysis!.featureImportances}/>
              </>
            ) : (
              <>
                <ComingSoonCard title="ML Anomaly Detection" subtitle="Coming soon"/>
                <ComingSoonCard title="Feature Importance (SHAP)" subtitle="Coming soon"/>
              </>
            )}
            <ExplainabilitySection reasons={explanation?.reasons || []}/>
            <PackageRemediationSection remediations={explanation?.remediations || []}/>
          </div>

          {/* Right column — metadata + scoring */}
          <div>
            {riskScore ? <RiskScoreSection riskScore={riskScore}/> : <ComingSoonCard title="Risk Score Breakdown" subtitle="Coming soon"/>}
            {hasMetadata ? (
              <>
                <MetadataSection metadata={metadata!}/>
                <VersionTimelineSection metadata={metadata!}/>
                <MaintainerSection maintainers={metadata!.maintainers}/>
              </>
            ) : (
              <div className="card" style={{ marginBottom: 16 }}>
                <div className="card-title">Package Metadata</div>
                {npmMetaLoading && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text-2)', fontSize: 12 }}>
                    <div style={{ width: 16, height: 16, border: '2px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }}/>
                    Loading metadata…
                    <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
                  </div>
                )}
                {hasNpmMeta ? <NpmMetadataPanel metadata={npmMeta!}/> : (!npmMetaLoading && <div style={{ padding: '14px 0', textAlign: 'center', color: 'var(--text-2)', fontSize: 12 }}>Coming soon</div>)}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
