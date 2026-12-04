# Security Policy

## Scope & Principles

- **No Secrets in Source Code:** API keys, Cloudflare tokens, GitHub tokens, and local `.dev.vars` files must never be committed.
- **Strict CORS Policy:** Production API responses restrict CORS origins to the deployed JATAYU web origin (`https://jatayu-5dm.pages.dev` and official preview subdomains).
- **Civil Signals Only:** JATAYU explicitly prohibits any code or documentation attempting to access, decode, or spoof restricted or encrypted satellite signals.
- **No Fabricated Telemetry:** Placeholder endpoints must report unimplemented hardware states clearly rather than returning mock coordinates disguised as live observations.

## Reporting a Vulnerability

If you discover a security issue in JATAYU:
1. Do **not** open a public issue containing exploit details or credentials.
2. Report the issue privately via GitHub Security Advisories on the official `jatayu` repository.
3. Include steps to reproduce, affected files/endpoints, and suggested remediation if known.
