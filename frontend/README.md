# DepShield — Frontend

AI-powered Supply Chain Security Scanner for Web Applications.

## Quick Start

```bash
npm install
npm run dev
```

## Tech Stack

- **React 18** + **TypeScript** + **Vite**
- **React Router v6** — client-side routing
- **Zustand** — global state (auth, scan, dependencies)
- **Recharts** — charts (version timeline, ML features, risk bars)

## Project Structure

```
src/
├── types/           # TypeScript interfaces (mirrors ERD entities)
├── constants/       # Risk levels enum, accepted file types
├── store/           # Zustand stores: auth, scan, dependency
├── services/        # API layer (one file per engine/concern)
├── hooks/           # Custom hooks: useAuth, useUpload, useDashboard…
├── router/          # React Router route definitions + guards
├── components/
│   ├── layout/      # NavBar, AppLayout, AuthLayout, ProtectedRoute
│   ├── ui/          # RiskBadge, SummaryStatCard, AnomalyAlertCard…
│   ├── charts/      # DependencyGraph, VersionTimeline, MLFeatureChart…
│   ├── package/     # PackageRow, MetadataPanel, ExplainabilityPanel…
│   └── upload/      # FileUploadZone
└── pages/
    ├── login/       # LoginPage
    ├── upload/      # UploadPage
    ├── dashboard/   # DashboardPage + 6 sections
    └── package-detail/ # PackageDetailPage + 12 sections
```

## Routes

| Route | Page | Guard |
|-------|------|-------|
| `/login` | LoginPage | Public |
| `/scan` | UploadPage | Auth required |
| `/dashboard` | DashboardPage | Auth required |
| `/package/:packageName` | PackageDetailPage | Auth required |

## Data Sources

- Dependency graph and auth data come from backend API routes.
- Package metadata is fetched through `/api/package/:name`.
- Security detail sections return empty states until dedicated backend endpoints are added.
