# ADR-006: Authentication Audit Events

* **Status**: Accepted
* **Decided by**: Principal Backend Engineer, Security Engineer, Antigravity, USER
* **Date**: 2026-06-16

---

## Context
As an enterprise-ready career development platform, Career Copilot processes sensitive personal data, candidate resumes, and interview evaluations. Tracking security-related operations (such as authentication failures, token reuse anomalies, and lockouts) is critical for system auditing, real-time threat detection, and forensic analysis.

## Problem
In the event of an authentication compromise (e.g. credential stuffing or stolen refresh token reuse), we need a centralized trail of occurrences to trace the attack vectors. Simply writing unstructured text logs makes it difficult to parse event patterns, trigger automated threat alerts, or aggregate audit histories per candidate profile.

## Decision
We will design a unified **Authentication Audit System** to track and store critical security events. 

### 1. Audit Event Types
The system will capture the following event types:
- `LOGIN_SUCCESS`: Issued when candidate credentials verify successfully.
- `LOGIN_FAILED`: Issued when password verification fails or username does not exist.
- `ACCOUNT_LOCKED`: Issued when a user exceeds the consecutive failed attempts limit.
- `PASSWORD_CHANGED`: Issued when password updates are executed.
- `TOKEN_ROTATED`: Issued when a valid refresh token family is rotated.
- `TOKEN_REPLAY_DETECTED`: Issued when a previously used (rotated) refresh token is presented (potential replay attack).
- `SESSION_REVOKED`: Issued when an active session is manually killed via device management.
- `LOGOUT`: Issued when a user logs out cleanly.

### 2. Audit Schema (Conceptual)
Each event will store:
- `id` (UUID primary key)
- `userId` (UUID of the user, nullable if username not found)
- `eventType` (Enum of the event types above)
- `ipAddress` (IP address of request)
- `userAgent` (User Agent string of request)
- `deviceName` / `browser` / `operatingSystem` (Parsed user agent parameters)
- `metadata` (JSONB field for audit-specific details, e.g., failed attempt count or revoked sessionId)
- `createdAt` (Timestamp)

### 3. Execution Flow
- Security events are dispatched asynchronously during the request hook lifecycle so they do not block API latency.
- Replay attack triggers (`TOKEN_REPLAY_DETECTED`) immediately execute session family invalidation in a single transaction, locking out the compromised session lineage.

## Alternatives Considered
- **Standard Application Logs (Stdout)**: Rejected because log streams can be rotated or pruned, and querying standard text logs is too slow to power interactive "Recent Security Activity" user dashboards or real-time alert hooks.

## Consequences
- **Positive**:
  - **Audit Trail**: Security teams can query historical authentication changes.
  - **Threat Alerting**: Integration with tools like Datadog or AWS CloudWatch can trigger alerts instantly when `TOKEN_REPLAY_DETECTED` or `ACCOUNT_LOCKED` spikes occur.
- **Negative**:
  - Introduces additional write operations (mitigated by asynchronous/non-blocking database insertions).
