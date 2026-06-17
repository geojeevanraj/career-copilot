# Career Copilot — Coding Standards & Engineering Handbook

This document establishes the official development standards for the Career Copilot codebase. Adherence to these guidelines is mandatory for all implementations.

---

## 1. Folder Structure & File Naming

### Folder Conventions
*   **Monorepo Apps**: All deployable services live inside `apps/` (TypeScript) and `services/` (Python).
*   **Monorepo Packages**: Reusable utilities, configurations, and shared models live inside `packages/`.
*   **Feature Modularization**: Keep features self-contained. Group related hooks, components, routes, and tests in feature directories (e.g. `features/auth/`).

### File Naming
*   **TypeScript / JavaScript / Frontend Styles**: Use `kebab-case` for all files (e.g., `login-form.tsx`, `auth.middleware.ts`, `button.module.css`).
*   **Python Code**: Use `snake_case` for all files (e.g., `llm_gateway.py`, `prompt_manager.py`).
*   **Test Files**: TS/JS tests use `[name].test.ts` or `[name].test.tsx`. Python tests use `test_[name].py`.

---

## 2. Language Conventions

### TypeScript Guidelines
*   **Strict Mode**: Strong typings must be enabled globally (`"strict": true`).
*   **No Implicit `any`**: Explicitly declare type interfaces. Avoid the `any` keyword. Use `unknown` for payloads of unknown type.
*   **API Boundaries**: All API requests, responses, and database outputs must map to explicit TypeScript interfaces (compiled from Zod schema definitions).

### Python Guidelines
*   **Type Hinting**: All function signatures must declare input and return type hints:
    ```python
    def parse_document(file_path: str) -> dict[str, Any]:
    ```
*   **Formatter & Linter**: Code formatting and linting is enforced via **Ruff**.
*   **Pydantic v2**: All service configurations, API inputs, and LLM structured outputs must use Pydantic models.

---

## 3. Framework Patterns

### FastAPI (Python)
*   **APIRouter Modularization**: Organize endpoints using router splits registered under `app/api/routes/`.
*   **Dependency Injection**: Use FastAPI's native `Depends()` for loading configurations, cache connections, and validation dependencies.
*   **Stateless Execution**: The AI service must remain stateless. Save processing outputs directly back to the database via the API or return payload streams.

### Next.js & React (Frontend)
*   **App Router**: Place routes under `apps/web/src/app/` using route groups (`(auth)`, `(platform)`) to organize navigation layouts.
*   **React Server Components (RSC)**: Make components server components by default. Use `"use client"` only for components requiring hooks (`useState`, `useEffect`), custom Zustand stores, or browser APIs.
*   **Atomic Primitive Styling**: Use Vanilla CSS Modules scoped to components (`[name].module.css`). Utility-first tools like Tailwind CSS are restricted.

---

## 4. Data Validation & Schemas

### Zod (TypeScript)
*   Define incoming REST requests, configuration blocks, and environment schemas using Zod.
*   Export TypeScript types directly from Zod models to maintain a single source of truth:
    ```typescript
    export const UserLoginSchema = zod.object({ ... });
    export type UserLogin = zod.infer<typeof UserLoginSchema>;
    ```

### Pydantic (Python)
*   Declare settings and environment configurations extending `BaseSettings`.
*   Utilize Pydantic schemas paired with **Instructor** to enforce strict JSON formats on LLM requests.

---

## 5. Database & ORM (Drizzle)

*   **TypeScript-First Schemas**: Maintain database layouts inside `packages/database/src/schema/`.
*   **Explicit Migrations**: Generate migrations using `drizzle-kit generate`. Do not use automatic schema synchronization in production.
*   **Transaction Locking**: Operations mutating relational records (e.g. updating task completion and milestone metrics) must execute inside a `db.transaction()` block.

---

## 6. Error Handling & Logging

### Error Architecture
*   **Node.js**: Extend custom root `AppError` classes with explicit HTTP status codes and validation details.
*   **Python**: Throw FastAPI `HTTPException` scopes or capture parsing failures inside gateway boundaries.
*   **Global Catch Blocks**: Global middlewares must intercept unhandled exceptions and log them to Sentry, returning a standard error wrapper.

### Logging Guidelines
*   **Structured Logging**: Outputs must compile as structured JSON strings. Core API uses **Pino**; AI Service uses standard Python JSON logs.
*   **Correlation IDs**: Prepend all requests with an `x-request-id` header generated at the proxy/gateway to trace logs across services.

---

## 7. Unified API Response Envelope

*   **Success Payload (`200 OK`, `201 Created`):**
    ```json
    {
      "success": true,
      "data": { ... },
      "meta": {
        "requestId": "req_abc123"
      }
    }
    ```
*   **Error Payload (`400 Bad Request`, `500 Internal Error`):**
    ```json
    {
      "success": false,
      "error": {
        "code": "VALIDATION_ERROR",
        "message": "Invalid input credentials",
        "details": [
          { "field": "email", "message": "Must be a valid email address" }
        ],
        "requestId": "req_abc123"
      }
    }
    ```

---

## 8. Environment Variables

*   **No Direct Env Queries**: Never query `process.env` or `os.environ` inside business logic.
*   **Validation on Startup**:
    *   Node.js validates variables during boot using a Zod schema in `src/config/env.ts`.
    *   Python validates settings on instantiation using Pydantic in `app/core/config.py`.
*   Invalid variables must crash the application instantly on startup with a clear configuration warning.

---

## 9. AI & Prompt Engineering Standards

*   **Decoupled AI Gateway**: Custom modules must call LLMs exclusively via the AI Gateway client (`services/ai/app/core/llm_gateway.py`). Litellm must not be imported in custom business logic.
*   **Prompt Versioning**: Store prompt templates in `services/ai/app/prompts/` inside SemVer directories. Templates must load dynamically at runtime using markdown file templates.
*   **No Raw Markdown Outputs**: Prompts must request structured JSON formats. Ensure validation schemas are mapped inside Pydantic structures.

---

## 10. Testing Standards

*   **Unit Tests**: Write unit tests alongside logic. Test helper functions, utilities, and parsers in isolation.
*   **Integration Tests**: Test API routes and database operations against active database/storage mock instances.
*   **End-to-End Tests**: Automated Playwright test cases must verify complete candidate lifecycles (registration $\rightarrow$ document ingestion $\rightarrow$ roadmap study $\rightarrow$ mock interview).
