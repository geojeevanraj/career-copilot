# ADR-005: Unified Request Context & Asynchronous Trace Propagation

* **Status**: Accepted
* **Decided by**: Antigravity, USER
* **Date**: 2026-06-16

---

## Context
As Career Copilot scales, the application will handle complex, multi-step execution flows per candidate request. This is especially true for AI workflows (e.g., matching resumes against job descriptions or evaluating mock interviews). A single candidate request will trigger nested operations including S3 document download, AI parser parsing, semantic skill matching, and LLM text generation. 

Tracing these calls end-to-end requires propagating request metadata—specifically correlation IDs (`requestId`), authenticated candidate credentials (`userId`), request-scoped `logger` instances, `traceId` values, and environment configurations—throughout the execution stack.

## Problem
Passing context parameters (such as the logger or candidate ID) explicitly through every function signature down the call stack is highly coupling and error-prone. In an AI platform, it leads to:
1. Polluted business logic signatures (e.g., passing `requestId` and `logger` through parser functions, prompt builders, and LLM gateway clients).
2. Fragmented logs where LLM API traces are decoupled from the candidate request that triggered them.
3. Lack of unified auditing when writing telemetry records or saving intermediate AI completion states to database tables.

## Decision
We will establish a unified **Request Context** propagated using Node.js's native `AsyncLocalStorage` (ALS) from `node:async_hooks`.

* **Context Lifecycle**: A Fastify middleware or request hook (`onRequest`) will initialize the context store, generating a unique `traceId` and binding `requestId`, `userId` (after authentication), the request-scoped child `logger`, and active `configuration` values.
* **Access Control**: A central `RequestContext` utility will export a thread-safe static getter (e.g., `RequestContext.current()`) to read active variables from the store.
* **AI Tracing Hook**: The AI Gateway client and custom logging plugins will hook into this context to attach correlation headers to LLM gateway payloads and trace spans.

## Alternatives Considered
* **Explicit Parameter Threading**: Rejected because it pollutes clean business interfaces and degrades developer productivity.
* **Fastify Request Decorators**: Rejected because decorators are only accessible where the `request` object is in scope (controllers/hooks), but cannot be accessed inside deep business services, repositories, or isolated AI utility files.

## Consequences
* **Positive**:
  - **Clean Codebases**: Downstream services, utilities, and ORM interceptors can access request metadata dynamically without signature changes.
  - **Robust Telemetry**: End-to-end tracing links LLM prompts, latency costs, token usages, and database mutations back to the candidate's request ID.
  - **Scoped Logging**: Errors thrown deep inside parser or database layers inherit the correlation ID automatically.
* **Negative**:
  - Slight performance overhead of tracking async context boundaries (negligible in standard HTTP apps).
  - Developers must ensure async context is not lost during detached background queues (e.g., BullMQ workers must initialize their own contexts).

## Future Considerations
* Standardize open-telemetry instrumentation hooks using this context to push trace payloads directly to Sentry/Jaeger services.
