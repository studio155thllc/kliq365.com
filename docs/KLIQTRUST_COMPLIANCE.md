# KliqTrust — SOC 2 / ISO 27001 / HIPAA readiness (Vanta-like)

KliqTrust is **continuous compliance automation** built into KLIQ365. It maps security controls to:

- **SOC 2** Trust Services Criteria (Security-focused readiness)
- **ISO/IEC 27001** Annex A–aligned controls
- **HIPAA Security Rule** safeguards (only if you become a CE/BA handling PHI)

> **Not a certification.** Passing automated checks does not mean you are SOC 2 / ISO 27001 / HIPAA certified. You still need policies in practice, evidence, and an independent auditor (and for HIPAA, legal applicability + BAAs).

## Product surfaces

| Surface | URL | Who |
|--------|-----|-----|
| Public Trust Center | `/trust` | Everyone |
| Admin Security Center | `/admin/security` | Admins |
| API summary | `GET /api/compliance/summary` | Public scores |
| API full scan | `GET /api/compliance/scan` | Admin JWT in production |

## What is automated today

- HTTPS / HSTS, CSP & security headers
- JWT secret hygiene, bcrypt usage, rate limits, Mongo/Redis config
- `security.txt`, brand JSON, health/metrics probes
- Public policy page reachability (privacy, terms, cookies, health notice, LE)

## What remains manual (by design)

- Access reviews, vendor risk, IR tabletops, backup restores
- Training records, formal risk assessment
- HIPAA BAA decision & durable audit-log retention
- External pen tests / auditor evidence packages

## Ops

1. Keep `KLIQ365_BACKEND_URL` set on Vercel so `/api/compliance/*` proxies to Express.
2. Set `COMPLIANCE_SCAN_ORIGIN=https://kliq365.com` on the API host.
3. Run scans from `/admin/security` before audits; export screenshots + JSON as evidence.
4. Engage counsel before claiming HIPAA coverage or accepting PHI.

## Code

- Catalog: `backend/lib/compliance/catalog.js`
- Scanner: `backend/lib/compliance/scanner.js`
- UI: `src/pages/AdminSecurityCenter.jsx`, `src/pages/TrustCenterPage.jsx`
