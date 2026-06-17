# ADR-004: AI Gateway & Service Architecture

* **Status**: Accepted
* **Decided by**: Antigravity, USER
* **Date**: 2026-06-16

---

## Context
Career Copilot relies on LLMs for processing complex tasks: extracting skills from resumes, evaluating candidate responses during mock interviews, and mapping out personalized learning roadmaps.

## Problem
Calling LLM endpoints directly from business logic modules leads to:
1. Vendor lock-in (e.g., hardcoding OpenAI's client SDK).
2. Fragile parsing logic to handle raw markdown text responses from LLMs.
3. Lack of standardized prompt versioning.
4. Spreading Python-centric AI/ML tooling dependencies into a TypeScript runtime environment.

## Decision
We implement a dedicated, stateless AI microservice (`services/ai`) using **FastAPI** (Python).
* **LLM Abstraction**: Use **LiteLLM** as the unified client interface to route requests across providers (OpenAI, Anthropic, Gemini).
* **Structured Output Enforcer**: Use the **Instructor** library paired with **Pydantic v2** validation models to guarantee structured, valid JSON outputs from LLMs.
* **Decoupled Gateway Client**: All modules in the AI service must access LLMs strictly via the custom gateway client (`services/ai/app/core/llm_gateway.py`).
* **Prompt Management**: Prompt templates are stored as external markdown files in `services/ai/app/prompts/` under SemVer-based directories.

## Alternatives Considered
* **Calling LLMs directly in TypeScript (Fastify API)**: Rejected because the Python ecosystem has vastly superior tools (e.g., Pydantic + Instructor, sentence-transformers for vector embeddings, LangChain/LlamaIndex if needed) for working with complex LLM pipelines.
* **LangChain/LlamaIndex**: Rejected due to unnecessary abstraction layers, dependency bloat, and difficulty debugging agentic flows.

## Consequences
* **Positive**:
  * Guarantees LLM schema output correctness, eliminating JSON parsing exceptions.
  * Vendor independence: can switch providers (e.g., GPT-4o to Claude 3.5 Sonnet) via standard environment flags.
  * Clean segregation of the Python-based AI workflow from the TypeScript business logic layer.
* **Negative**:
  * Introduces an additional network hop and latency between the Core API and the AI service.

## Future Considerations
* Implement request/response caching at the AI Gateway level to decrease cost and latency for repeated query structures.
