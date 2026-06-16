---
name: EthioBank Lost & Found project
description: Key decisions, credentials, and quirks for the EthioBank Lost & Found portal
---

# EthioBank Lost & Found

## Default Admin Account
- Email: admin@ethiobank.com
- Password: Admin@1234
- Role: admin, Status: approved (seeded in users table)

**Why:** A default admin is needed so the first login works; no self-registration for admins.

## bcrypt hash generation quirk
When generating bcrypt hashes from the shell, use:
```
node -e "import('/home/runner/workspace/artifacts/api-server/node_modules/bcryptjs/index.js').then(b => b.default.hash('password', 12)).then(h => console.log(h))"
```
Pre-generated hashes from other sources may not match. Always generate fresh.

**Why:** The bcryptjs module path is nested under artifacts/api-server/node_modules, not workspace root.

## Session middleware
- express-session with SESSION_SECRET env var
- CORS must use `credentials: true` and `origin: true`
- Frontend axios instance must set `withCredentials: true`

## Zod schema naming convention (Orval generated)
- Request bodies: `<OperationName>Body` (e.g., `RegisterBody`, `LoginBody`, `CreateItemBody`)
- NOT `<OperationName>Input` — that name is not generated

**How to apply:** Always grep `lib/api-zod/src/generated/api.ts` for exact export names before using them in routes.

## DB Tables
- categories, items, users, claims (with enums: item_type, item_status, user_role, user_status, claim_status)

## Object Storage
- Provisioned for evidence file uploads
- Evidence file key stored in claims.evidence_file_key
- Serve via GET /api/storage/objects/{key}
