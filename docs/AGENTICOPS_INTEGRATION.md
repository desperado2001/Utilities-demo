# AgenticOps integration and validation

## Source

Actual uploaded `Meralco_AgenticOps_Dashboard(1).html`, 1,468,603 bytes; original SHA-256 `518cd5906e435719f108ca5c1b1e2bb0f9d131782ce2030cce399de988a86ff3`. The supplied Linux path was absent on Windows; the cached attachment from the referenced chat was inspected. It is a self-contained minified React/Three.js/chart bundle, without original application source.

The imported shell retains navigation and Copilot, while active page contents now use maintainable bridge/source files and the real synthetic backend. Its old static components remain in the supplied bundle as unused code; no active page uses their fabricated asset metrics. Future replacement of the uploaded bundle must preserve the route slots and script hooks and rerun browser checks.

## Current implementation

- `backend/main.py`: actual CPU Isolation Forest, correlated seeded scenarios, persistent SQLite outbox/simulated receipt, validated controls, read-only AI policy, actual local/optional remote inference, revision/run identifiers and shared catalog metadata.
- `frontend/src/data/asset-registry.json`: 100 unique fictional transformer/substation/feeder identities and location metadata. Numeric API IDs are preserved. First asset: `TX-QC-4412`, `SUB-DILIMAN-01`, `FDR-DILIMAN-01` in Diliman.
- `locations.js`, `geography.js`, catalog/map export scripts and `fleet-map.json`: original fictional city anchors/offsets and offline Natural Earth coastline; no real utility locations or topology.
- `utility-state.js`, `agenticops-bridge.js`, `executive-bridge.js`: one snapshot, shared selection, late-response protection, synchronized metrics/maps/tables, received-sample charts and correctly attributed Copilot responses.
- `Twin.jsx`, `part-health.js`, `twin.css`, `twin-entry.jsx`, `twin.html`: reusable part picking and health/evidence display. Renderer/camera are retained during samples and asset changes. Native Raycaster selection distinguishes clicks from drags; five accessible part buttons provide the same behavior. The AgenticOps iframe consumes the parent state without independently polling telemetry; the original demo shares the component.
- `operations-bridge.js`: actual load/thermal analytics, catalog, edge continuity, browser-only reviews and received anomalous sample stream. No dispatch/playbook execution. Removed unsupported AHI, RUL, loss/recovery and outage prediction figures from active dashboards.
- `weather.py`, `weather-bridge.js`: real external Open-Meteo model estimates, allowlisted public city-centre coordinates, ten-minute cache, retry backoff, freshness/unit/value checks and stale/unavailable states. Licensed customer endpoint support stays server-side.
- `vite.config.js`: original dashboard and `twin.html` are both production build entries. `DEMO_BACKEND_URL` permits isolated preview ports.

Component health is not independently validated. Thermal/electrical evidence comes from the associated asset. Cabinet/foundation condition is not assessed because no component sensor exists. ML deviations are not calibrated fault probabilities, severity or component diagnoses. Weather does not drive asset physics or imply an outage prediction. Local Qwen can produce incorrect interpretations; captured telemetry is displayed separately.

## Verification - December 10, 2026, Asia/Manila

**Backend:** 24 tests passed, covering existing behavior, correlated/repeatable scenarios, revision/reset handling, unique stable catalog identity, persistence, WAN/LLM boundaries, and weather cache/stale/invalid-data/key handling.

**Frontend:** 17 tests passed, including shared-state ordering/restarts/selection/stale behavior, canonical map alignment, asset ID uniqueness and component evidence boundaries. Production build passed; the shared Three.js/React chunk still exceeds Vite's 500 kB advisory threshold.

**3D browser check:** installed Edge headless at 1440 px width. Actual mesh clicks selected radiator, bushing, cabinet, foundation and tank. The radiator panel matched the current thermal residual during a cooling fault. Renderer identity and selected component survived telemetry updates and switching to another asset. The original demo's part-inspection panel also worked. The complete part/dashboard check also passed against the production build served separately on port 5181. No browser errors.

**Other dashboards:** catalog IDs and locations matched the selected backend asset. Catalog-to-3D navigation worked; local review records could be created and marked reviewed without dispatch. Executive and live rows matched every site through normal, cooling-failure, overload, manual faults, selection changes, navigation and stale/recovery states. A mocked in-flight Copilot response retained the requested asset identity. Real Quezon City/Pasig weather and unavailable-state handling passed browser checks.

**Actual CPU inference evidence from the integration rehearsal:** installed `qwen2.5:3b` completed real browser/backend calls in approximately 14–29 seconds warm; `ollama ps` reported 100% CPU, 2048 context, approximately 2.1 GB residency. This is observed laptop behavior, not a guarantee or Cisco hardware benchmark. Component/browser regression checks do not imply an additional live model benchmark.

Local screenshots/results are under `output/`, excluded from task commits. Preview uses localhost 8010/5180 and separate ignored `agenticops-test.db`; the earlier 8000/5173 demo was not replaced. Pre-existing modifications to `docs/VALIDATION.md`, benchmark notes/scripts and output were preserved outside task commits. No synced project `sources/` files were changed. Historical SQLite event payloads are preserved rather than rewritten with new catalog names.

## Reproduce

Run the setup and services in README, then:

```powershell
.\.venv\Scripts\python.exe -m pytest backend -q
npm --prefix frontend test
npm --prefix frontend run build
node scripts/check_part_inspection.cjs
node scripts/check_executive_sync.cjs
node scripts/check_weather.cjs
```

Browser checks require Playwright and Microsoft Edge and default to `http://127.0.0.1:5180`; set `DEMO_BROWSER_URL` for a different base. Weather needs internet. Public/free weather was tested; customer-key behavior was mocked, not exercised with a paid key. No real utility/SCADA, Splunk, SOAR, SSO, dispatch, notification or approved remote AI service was connected or tested.
