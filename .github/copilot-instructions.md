# Copilot Instructions

- Use English for code, names, comments, and commits.
- Use the modular monolith architecture. Modules communicate only through public module services or events.
- Every organization-owned table must contain `organization_id`. Every query must be restricted by RLS and service-level checks.
- Never physically delete data. Use statuses or versions. Signed documents and audit records are immutable.
- Every state change, document view, signature, upload, and administrative action writes an audit record.
- Secrets belong only in environment variables. Never log personal data or document contents.
- Portal integration must use the `PortalGateway` interface and an adapter. Do not invent real Portal APIs or parse them.
- Do not implement automated expert decisions or AI expertise.
- Implement code, tests, migrations, and OpenAPI for every task.
- For ambiguous requirements, add `// TODO(spec): question` and list the question in the final response.
