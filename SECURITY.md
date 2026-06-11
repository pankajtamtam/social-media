# Security Policy

We take the security of the ORM Platform seriously. Thank you for helping keep it safe.

## Reporting a vulnerability

**Do not open a public GitHub issue for security reports.**

Email **security@orm.example** (replace with your real address) with:

- A description of the vulnerability and its potential impact
- Steps to reproduce (proof-of-concept or video where possible)
- The commit SHA / version where you observed it
- Your name + handle for credit (optional)

You should receive an acknowledgement within **2 business days**. We aim to provide a status update within **7 business days** and a fix or mitigation timeline within **30 days** for confirmed issues. We're happy to coordinate disclosure with you.

## Scope

In scope:

- The Express API (`/api/*`)
- The React SPA
- The BullMQ workers
- The Dockerfiles, Compose files, Nginx config, and Helm chart shipped in this repository

Out of scope:

- DoS against the public demo (rate-limit testing must be coordinated)
- Vulnerabilities in third-party dependencies that have a public CVE we have not yet patched — please open a Dependabot/Renovate-style PR instead
- Findings that require physical access to a server or credential theft outside the application

## Supported versions

We patch security issues against the latest minor version on `main`. Older tagged releases will receive critical-severity patches at maintainer discretion.

## Hardening reference

[docs/SECURITY_GUIDE.md](docs/SECURITY_GUIDE.md) documents the platform's threat model and built-in controls — useful context when assessing a finding.

## Acknowledgements

Researchers who follow this policy will be listed in release notes (with permission) once a fix has shipped.
