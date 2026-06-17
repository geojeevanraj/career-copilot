# ADR-002: Authentication & Identity Architecture (Revised)

* **Status**: Accepted
* **Decided by**: Principal Backend Engineer, Security Engineer, Antigravity, USER
* **Date**: 2026-06-16

---

## Context
Career Copilot needs to authenticate users, protect access to candidate data (resumes, interview history, reports), and verify identities across the Core API and the web client. As an enterprise-grade platform, security considerations around credential theft, replay attacks, session hijacking, and brute-force cracking must be designed into the core identity foundation.

## Problem
Storing raw JSON Web Tokens (JWT) in client-side browser storage (e.g. `localStorage`) exposes the tokens to extraction via Cross-Site Scripting (XSS) attacks. Using stateful sessions backed by database queries on every API request introduces latency. Furthermore, credentials stored with outdated algorithms (like bcrypt or SHA-256) are vulnerable to GPU/ASIC-assisted brute force cracking.

## Decision
We will implement an asymmetric authentication system using **RS256 JSON Web Tokens (JWT)** paired with **Refresh Token Families** and **Argon2id** password hashing.

### 1. Password Hashing: Argon2id
We select **Argon2id** (configured according to RFC 9106 profile recommendations: $m=65536$ (64MB), $t=3$ iterations, $p=4$ parallelism lanes) as the only supported password hashing algorithm.
* **Why Argon2id over bcrypt**: Argon2id is the winner of the Password Hashing Competition. It offers parameterizable memory-hard functions that defend against highly parallelized GPU/ASIC brute force attacks. It also provides robust defense against cache-timing and side-channel timing attacks by combining Argon2d (data-dependent) and Argon2i (data-independent) processing passes.

### 2. Cryptographic Key Management (RS256)
* **Algorithm**: RS256 asymmetric signing. The API private key signs the access token, and downstream microservices (such as the FastAPI AI service) verify the token signature offline using the public key.
* **Key Generation Utility**: In development environments, keys will be generated as PEM files (`private.pem` and `public.pem`) inside a `/keys` directory using a development utility command (`pnpm generate:keys`). The server will read these files on boot. Automatic in-memory key generation is disabled to maintain predictability.
* **Production Storage**: Production environments will load keys solely from environment variables (`JWT_PRIVATE_KEY` / `JWT_PUBLIC_KEY`) or secrets managers.
* **Boot Validation**: The API server will fail-fast at boot time with a fatal exit code (1) if required keys are missing or cryptographically malformed.
* **JWKS Endpoint**: The JWKS (`/.well-known/jwks.json`) endpoint is deferred to the *Distributed Services & AI Gateway* milestone to align with distributed token verification.

### 3. Session Management & Refresh Token Families (RTR)
To mitigate refresh token theft, we will implement **Refresh Token Families** with strict lineage tracking:
* **Lineage Tracking**: Each session forms a token family. The `sessions` table tracks `familyId`, `parentTokenId` (previous token ID), `rotatedFrom` (hash of parent token), and `lastUsedAt`.
* **Replay Attack Mitigation**: If a client attempts to refresh a session using a previously rotated (already used) Refresh Token, the system flags a replay attack. It will immediately revoke the entire token family (invalidating all active refresh tokens in that family) and force full re-authentication, logging a critical security event.
* **Session Metadata**: The `sessions` table captures `deviceName`, `browser`, `operatingSystem`, `createdIp`, `lastSeenIp`, and `lastSeenAt` to power a future device management console.

### 4. Cookie Strategy & CSRF Mitigation
* **Cookie Parameters**: Access and Refresh tokens are returned in HTTP-only, Secure, `SameSite=Lax` cookies (`__Host-access` and `__Host-refresh` or similar).
* **SameSite=Lax Rationale**: Using `SameSite=Lax` prevents CSRF attacks on GET navigations while allowing candidates to remain authenticated when clicking external email invite links or redirections to the platform.
* **CSRF Mitigation**: To prevent CSRF attacks on state-changing requests (POST, PUT, DELETE, PATCH), the backend middleware will verify that the incoming `Origin` and `Host` headers match the application domains. Cross-origin request forgery is blocked immediately at the gateway level.

### 5. Authentication Rate Limits
To defend against brute-force attacks and credential stuffing, we enforce the following endpoint-specific limits:
* `POST /auth/login`: 5 requests/minute/IP
* `POST /auth/register`: 3 requests/hour/IP
* `POST /auth/refresh`: 30 requests/minute/session
* `POST /auth/logout`: 60 requests/minute/session

## Alternatives Considered
* **HS256 (Symmetric)**: Rejected. Sharing a single private key between the Core API and the Python AI service introduces key leak exposure.
* **Stateful Sessions (Redis-backed)**: Rejected for basic request checks due to networking round-trip latencies, but used via database sessions for long-lived refresh tokens.
* **Bcrypt**: Rejected due to lack of ASIC/GPU resistance and maximum password length limits (72 characters).

## Consequences
* **Positive**:
  - Secure offline verification across the monorepo.
  - Highly robust security defending against token extraction (HttpOnly), token theft (RTR families), brute force (lockouts, limits), and cracking (Argon2id).
* **Negative**:
  - Requires database queries to rotate refresh tokens (mitigated by short access token lifetimes reducing rotation frequencies).
  - Key rotation must be handled securely in production configs.
