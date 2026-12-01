# Rehearsal checklist

## Verified on December 1, 2026

- 9 backend tests passed, including actual Isolation Forest scoring and mocked LLM contracts.
- 3 frontend tests passed; Vite production build passed (large Three.js bundle advisory).
- Running browser check: transformer rendered, synthetic fault produced a negative ML score, virtual outage queued events, remote inference showed explicit fallback, and recovery drained pending events to zero.
- Python 3.14.6 / Node 24.19.0 used locally. Windows CI also targets Python 3.13 / Node 22; its results must be checked after publishing.
- Ollama installed, but its local service did not respond. No successful live LLM inference or laptop performance benchmark is claimed. No remote endpoint or key was supplied.

## Remaining presentation rehearsal

- Start both services; confirm no stale-data warning.
- Confirm the browser can orbit, zoom and select transformer components.
- Select 100 sites; verify responsiveness on the presentation laptop.
- Toggle a fault and show the actual ML score changing.
- Ask local Ollama and record observed latency; confirm the result is not fallback.
- Test the approved remote endpoint separately; no endpoint is provisioned by this repository.
- Disconnect virtual WAN, generate faults, ask both AI targets, then restore WAN and show zero pending events.
- Restart with pending rows and verify replay; event synchronization is explicitly simulated.
- Rehearse without internet after package/model installation. Keep deterministic fallback ready and clearly labeled.

Automated checks do not establish Cisco platform performance, real substation fault accuracy, or live model availability.
