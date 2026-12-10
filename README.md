# Intelligent Edge AI — Utilities Digital Twin

Meralco Cisco Day demonstration for a Windows ThinkPad X1 Carbon, 32 GB RAM, without a dedicated GPU. Cisco dark blue React dashboard, lightweight Three.js transformer, and FastAPI edge engine. No real Meralco sites, telemetry, credentials, GIS coordinates, or control-system connections are included.

## What is real and what is simulated?

| Component | Implementation |
| --- | --- |
| Substations and faults | 1–100 synthetic sites, new samples every two seconds; fault toggle changes sensor distributions |
| Anomaly detection | Actual scikit-learn Isolation Forest inference on CPU; seeded synthetic training set, 64 trees, one worker |
| Local AI | Actual Ollama `qwen2.5:3b` calls; CPU requested with `num_gpu=0`, bounded context/output |
| Central AI | Actual configurable OpenAI-compatible API; represents Secure AI Factory, without claiming Cisco deployment or validation |
| WAN outage | Application-level switch blocks remote inference; does not disconnect Windows networking or local Ollama |
| Event synchronization | Persistent SQLite outbox with simulated central receipt; no real remote telemetry delivery |
| Emergency advice | Deterministic text, prominently labeled fallback; never presented as model inference |

The ML model detects deviation from a synthetic baseline. It is not a validated fault predictor or predictive-maintenance product. Voltage values are illustrative. AI advice is for demo discussion and requires qualified review. This is laptop emulation, not a Cisco hardware benchmark.

## Windows setup

Prerequisites: Python 3.11 or newer (3.12/3.13 recommended), Node.js 22.12 or newer, and optionally Ollama for Windows. Internet access is needed once to install packages and download the model. No dedicated GPU is required; 3D uses browser WebGL on integrated graphics.

From the repository directory in PowerShell:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
npm --prefix frontend ci
Copy-Item .env.example .env
```

The backend reads environment variables, not `.env` automatically. To load the supplied simple KEY=VALUE format into the current PowerShell session:

```powershell
Get-Content .env | ForEach-Object {
    if ($_ -match '^([A-Z_]+)=(.*)$') {
        [Environment]::SetEnvironmentVariable($Matches[1], $Matches[2], 'Process')
    }
}
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

In a second PowerShell window from the repository:

```powershell
npm --prefix frontend run dev
```

Open [the dashboard](http://127.0.0.1:5173). Keep both windows running. API documentation: [FastAPI docs](http://127.0.0.1:8000/docs). The Vite proxy keeps API calls on the same browser origin. Both servers bind to localhost; this is a development demo, not an exposed production service.

## Local Ollama

Install Ollama for Windows from the official Ollama website, then:

```powershell
ollama pull qwen2.5:3b
ollama run qwen2.5:3b
```

Ollama normally serves on port 11434. Use “Ask local Qwen” in the dashboard. The response identifies actual local inference or explicitly labeled fallback. Check `ollama ps` to inspect processor use and measure response time on the actual laptop. Model download, installed runtime and live inference are separate from automated mocked integration tests. The AgenticOps integration rehearsal measured approximately 14–29 seconds for warm CPU Qwen replies on this laptop; see the integration validation notes. This is not a latency guarantee. A 45-second default timeout protects the presentation flow; raise it if necessary. Close heavy applications before presenting.

## Central endpoint

Set `REMOTE_LLM_URL` to the full approved chat-completions URL, plus `REMOTE_LLM_MODEL` and, if required, `REMOTE_LLM_API_KEY`. Restart the backend after changing environment variables. Keys stay server-side; never put them in frontend configuration, screenshots, commits or PRs. Only synthetic selected-site data and the entered question are sent. Do not enter customer-sensitive information. Empty/unreachable endpoints produce labeled fallback. HTTPS certificate verification remains enabled.

## Five-minute demonstration

### Philippine fleet map

The geographic fleet view includes an offline Philippine coastline and a close-up of illustrative city areas in Metro Manila, Bulacan, Cavite, Rizal, Laguna and Batangas. Up to 100 deterministic fictional site coordinates are generated. These are not actual Meralco substations or verified service boundaries. Select a marker (mouse, or Tab then Enter/Space) to update the selected site's telemetry and transformer view. Green indicates a sample within the learned baseline; orange indicates an ML anomaly. The ring identifies the selected site. Use the view buttons to switch between the Philippines and the close-up. No map tiles, credentials or internet connection are needed after installation. Coastline source and attribution are in [map data notes](frontend/src/data/README.md).

1. Show the synthetic fleet; select 100 sites to demonstrate fleet scale.
2. Select a site, orbit the 3D transformer, click its bushings or cooling radiator.
3. Toggle a synthetic fault. Temperature, load and vibration change; actual CPU Isolation Forest flags the sample. Show its negative decision score.
4. Ask the local model for an incident summary. Explain the source label. Ask central AI if an approved endpoint is configured.
5. Disconnect virtual WAN. Toggle a fault and watch pending events grow. Local ML and local Ollama continue; central AI returns labeled fallback.
6. Restore WAN. The persistent queue drains into the **simulated** central sink. Explain that actual remote telemetry synchronization would be a separate integration.

Events are stored in `events.db`, ignored by Git. They survive backend restart; restarting defaults WAN to online and replays queued events. One SQLite row is recorded per anomalous site per sample, not per unique incident. For long-running use, add retention and a real acknowledged receiver. Do not run multiple backend workers: the simulator is a single-process demo. Site fault state is in memory. Fleet selections and WAN state reset at restart.

## Verification

```powershell
.\.venv\Scripts\python.exe -m pytest backend -q
npm --prefix frontend test
npm --prefix frontend run build
```

Tests cover actual ML response to synthetic faults, fleet bounds, missing sites, offline network blocking, persisted queue/recovery, unavailable inference fallback, and mocked local/remote API contracts. Frontend tests cover API failure and fleet aggregation. Live Ollama/approved remote inference and visual behavior require a rehearsal on the target laptop. See [validation notes](docs/VALIDATION.md).

## AgenticOps command center

Open `/agenticops.html` on the Vite server, or follow **Open AgenticOps command center** from the original dashboard. All operational pages now share the same backend fleet and selected asset. The original demo at `/` remains available and uses the same asset catalog and reusable part-inspection component.

| Page | Current behavior |
| --- | --- |
| Executive Command | Actual synthetic fleet and anomaly counts, selected temperatures/residual, queue/WAN state, offline geographic map, received-sample chart and telemetry table |
| 3D Grid Digital Twin | Clickable transformer tank, cooling radiator, bushings, cabinet and foundation; health/evidence panel tied to selected asset |
| Load & Thermal Analytics | Actual loading, expected/observed temperature, thermal residual, voltage and ML scores; no fabricated loss/recovery figures |
| Outage & Weather Ops | Live regional weather plus actual virtual WAN/outbox status and ML anomalies; no invented outages, customers interrupted, restoration times or storm probabilities |
| Asset Health & Catalog | Shared asset IDs, locations, feeder/substation relationships; inspect in 3D or record a local inspection review |
| Inspection Review & Events | Browser-only review records and received anomalous samples; SQLite outbox totals are shown separately |

Inspection reviews clear on browser reload. Marking a review records a local decision only. There are no dispatch, SOAR, SSO, Splunk, message-sending or equipment-control connections. Unsupported AHI, RUL, loss, recovery and outage probability figures from the uploaded design have been removed from active pages.

### Asset identities and map

`frontend/src/data/asset-registry.json` is the shared 100-asset catalog read by the backend and original frontend map. For example, asset 1 is **TX-QC-4412 · Diliman**, associated with **SUB-DILIMAN-01** and **FDR-DILIMAN-01**. Numeric internal site IDs remain stable for API compatibility. IDs follow the uploaded dashboard's style; all assets and coordinates are fictional, not verified Meralco infrastructure.

The existing 20 city-area anchors and deterministic offsets are preserved. `frontend/src/locations.js` supplies the fictional positions. Regenerate catalog/map assets after changing them:

```powershell
node scripts/create_asset_registry.mjs
node scripts/export_fleet_map.mjs
```

Changing catalog identities does not rewrite historical SQLite event payloads. Current pages use the current catalog; the outbox retains its history.

### 3D component inspection

In **3D Grid Digital Twin**, select an asset and click directly on a component. The selected part glows blue and its panel shows associated asset readings. Drag to orbit; scroll to zoom. Accessible part buttons provide the same selection when using a keyboard or if WebGL is unavailable. Telemetry updates do not rebuild the renderer or reset its camera/selected part.

Temperature, residual and loading are asset-level synthetic measurements. The radiator panel exposes thermal evidence; bushing inspection exposes electrical evidence. Cabinet and foundation condition are explicitly **not assessed** because no component sensors exist. An asset ML anomaly is not a confirmed component fault. Both the AgenticOps 3D page and original demo use the same `Twin.jsx` implementation. `twin.html` is a separate Vite build entry embedded in the AgenticOps tab; it subscribes to the parent's shared state without another telemetry poll.

### Shared telemetry and CPU AI

`POST /api/scenario` accepts `{ "seed": 42, "mode": "normal" }`; modes are `normal`, `cooling_failure`, and `overload`. It resets the pseudo-random generator, sample counter and manual fault toggles, preserving fleet size, WAN and outbox history. Fault modes affect the first catalog asset. Values repeat for the same seed/mode/fleet/sequence of ticks and controls; wall-clock timestamps, UUIDs and cumulative queue totals do not repeat.

Ambient conditions and load evolve smoothly with noise. Expected oil temperature is `ambient + 15 + 0.006 * load²`. Cooling failure adds thermal excess and vibration; overload adds correlated thermal excess, sag and vibration. Equations are illustrative assumptions, not calibrated transformer physics. Actual CPU Isolation Forest scores thermal residual, load, vibration and voltage against synthetic training data. Scores are not fault probabilities or severity estimates.

One browser state receives `/api/state` and control responses. A monotonic `revision` and process `run_id` reject late snapshots and distinguish sample resets from restarts. Map/selector/table interactions update one selected asset. Both executive and live controls show stale status together during failures. Charts include only actually received samples. The Copilot captures the asset when a question is submitted and shows the API's captured telemetry separately from generated advice. A selection change during inference cannot relabel an old answer as a new asset.

Local questions use actual server-side Ollama Qwen with CPU requested. Fallback is explicit; operational requests are blocked before inference. Small model responses remain unvalidated and can misinterpret evidence. No additional live Qwen benchmark is implied by automated mocked tests.

### Live regional weather

Executive and weather pages include real [Open-Meteo](https://open-meteo.com/en/docs) current weather-model estimates for eight Metro Manila city centres. They are not substation measurements, official PAGASA warnings or live radar. Source/model time and fetch time appear in Asia/Manila time; weather stays separate from seeded telemetry.

Each location is cached for ten minutes; failures retry no more than once per minute. The UI distinguishes current, stale and unavailable data without generating fallback weather. Only allowlisted public coordinates are sent; no asset telemetry or questions are transmitted. Actual internet remains necessary when the demo WAN switch is offline.

The public endpoint is for evaluation/prototyping under [provider terms](https://open-meteo.com/en/pricing). For commercial/promotional use, supply licensed `OPEN_METEO_API_KEY` to the backend process, enabling the customer endpoint without exposing the key in the browser. No subscription was purchased. Restart the backend after configuration changes; `.env` is not loaded automatically.

### Browser regression checks

With both services running, optional checks require Playwright available to Node and installed Microsoft Edge:

```powershell
node scripts/check_part_inspection.cjs
node scripts/check_executive_sync.cjs
node scripts/check_weather.cjs
```

Checks default to `http://127.0.0.1:5180`; set `DEMO_BROWSER_URL` to change the base URL. They use real mesh clicks/shared telemetry and mocked failure/model responses where appropriate. They write local evidence to `output/`. The separate `check_agenticops.cjs` check makes one actual local Qwen request.

For concurrent demos, set `DEMO_BACKEND_URL` before starting Vite to override the default backend proxy (`http://127.0.0.1:8000`) and use a matching backend port. Use a separate `DEMO_DB` to preserve another session's event history. See [integration validation](docs/AGENTICOPS_INTEGRATION.md).
