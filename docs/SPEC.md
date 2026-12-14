# NCIS-KVE MVP Specification

The implementation follows the accepted system specification attached to this workspace.

Open questions remain in the original specification and must not be invented.

## Additional requirements

- Authentication supports EDS for physical persons and legal entities. Individual entrepreneurs are a separate subject type.
- The official EDS provider and browser/signing integration are not specified.
- Customers and executors are stored in separate registry entries.
- The service workflow is:
  `APPLICATION -> CONTRACT_SIGNING -> IN_PROGRESS -> ACT_SIGNING -> COMPLETED`.
- Contract and Act of Completed Work (AWR) signatures are organizationally immutable once signed.
- Required document lists remain configurable until the authoritative lists are provided.
- Document automation uses versioned templates and required-field validation; no document content is parsed from a Portal API.

// TODO(spec): Which exact document types are required for applications and contract execution?
// TODO(spec): What certificate/NCA compatibility and signing protocol must be used for physical, IP and legal entity EDS?
// TODO(spec): What fields, signatures and approval rules are required for the AWR and contract?

## Search

Search is organization-scoped and paginated. Supported entity types:

- `PROJECT`
- `EXPERT_CASE`
- `REMARK`
- `CONCLUSION`
- `CUSTOMER`
- `EXECUTOR`

Search queries must include the organization context and cannot return entities outside it. Results contain only identifiers, entity type, status and an excerpt.

// TODO(spec): Which fields have the highest ranking priority, and should search support synonyms or fuzzy matching?
