# LinkedIn Connector

Phase 1 uses the shared [MockConnector](../mock/MockConnector.ts). In Phase 2, replace it with a real connector class implementing [SocialConnector](../base/SocialConnector.ts) that wraps the LinkedIn Marketing API (Company shares, comments).

The registry in [../base/registry.ts](../base/registry.ts) is the single switchboard — no other file changes when the implementation is swapped.
