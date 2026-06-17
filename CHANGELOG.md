# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [0.2.0] - 2026-06-17

### Added
- **Authentication Foundation (A1)**: Initialized core modules for auth structures, types, and secure token/lockout constants.
- **Database Schemas & Lineage (A2)**: Extended the database schemas to support table-based refresh token session families (`sessions`) and user brute-force lockout, email verification, and password recovery columns (`users`).
- **Argon2id Password Cryptography (A3)**: Configured password hashing and comparisons using Argon2id algorithm.
- **Asymmetric RSA Key Providers (A3)**: Implemented cryptographic key loaders and PEM validation routines. The application fails-fast during boot verification if private/public keys are missing or malformed.
- **JWT Infrastructure (A4)**: Configured asymmetric RS256 JWT generation, signature verification, and payload decode helpers using 100% native Node.js crypto packages.
- **Dev Key Generation Script (A4)**: Created `pnpm generate:keys` development utility outputting local public/private PEM RSA keys inside git-ignored directories.
- **Secure Registration (A5)**: Created `POST /auth/register` validating candidate payloads via Zod, hashing passwords with Argon2id, and automatically establishing sessions returning secure HTTP-only cookies.
- **Secure Login & Lockouts (A6)**: Created `POST /auth/login` evaluating brute-force thresholds (5 consecutive attempts triggers a 15-minute temporary lockout), returning secure access/refresh token cookies.

---

## [0.1.0] - 2026-06-16

### Added
- **Bootstrap (T3.1)**: Scaffolding for `apps/api/`, Fastify initialization, trust proxy configuration, and body size limits.
- **Graceful Shutdown (T3.1)**: Isolated startup and shutdown logic under `src/runtime/`, supporting signal listeners (SIGINT/SIGTERM) and connection drainage limits.
- **Configuration (T3.2)**: Environment variables validation schema using Zod, exposing typed configurations via `fastify.config`.
- **Plugin Contracts & Registry (T3.2)**: Core plugin registry controlling registration order and checking dependencies programmatically before boot.
- **Pino Log Redaction (T3.3)**: Configured asynchronous Pino logger for production and human-readable formatting in development, with strict redaction of sensitive credentials (tokens, authorization headers, passwords).
- **Liveness & Readiness Probes (T3.5)**: Implemented split health routes: `/health/liveness` for process diagnostics, and `/health/readiness` checking database status, redis socket connection latency, and system configs.
- **Global Error Handling (T3.6)**: Maps runtime errors to standard envelope response formats, hiding raw stack traces in production and translating DB unique/foreign constraints into HTTP 400/409 codes.
- **Request Context & Hooks (T3.7)**: Configured AsyncLocalStorage context store tracing correlation IDs (`traceId`, `requestId`) through request lifecycle hooks (`onRequest`, `preValidation`, `preHandler`, `onResponse`, `onError`).
- **Security Headers & CORS (T3.7)**: Integrated Helmet headers plugin and CORS origin access policies protecting incoming browser request channels.
- **Lifecycle Telemetry (T3.7)**: Structured metrics generation (request duration, status code, method, route) inside request response hooks.

### Removed
- Redundant logging plugin `/plugins/logging.ts` (replaced by the request context and lifecycle hook plugin).
