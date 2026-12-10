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

## AgenticOps command center (December 10, 2026)

Open `/agenticops.html` on the same Vite server, or follow **Open AgenticOps command center** from the original dashboard. The imported GUI retains its navigation, 3D reference view and Copilot. Its executive view now uses the shared backend fleet instead of the original scripted KPIs and assets. The executive workspace now includes live backend telemetry, seed/scenario controls, selected-site CPU Qwen inspection advice, and virtual WAN controls. The existing map and transformer demo remain available at `/`.

The executive command and live workspace share one authoritative synthetic backend state and selected site. Other reference pages retain illustrative business-center names, KPI/loss estimates, storm controls, outages, event streams and approval queues. The reference storm switch does not change the backend scenario. Copilot always analyzes the selected **SIM Substation** from the live selector, including questions opened from reference assets; reference asset IDs are not actual backend assets. Splunk, DSDL, SOAR and SSO are not connected. Approval controls display a review-only notice and cannot dispatch or operate anything.

`POST /api/scenario` accepts `{ "seed": 42, "mode": "normal" }`; modes are `normal`, `cooling_failure`, and `overload`. It resets the pseudo-random generator, sample counter and manual fault toggles, while preserving fleet size, WAN state and persisted outbox history. Sensor values repeat for the same seed, mode, fleet size and sequence of ticks/control operations. Wall-clock timestamps, event UUIDs and accumulated queue totals do not repeat. The two-second background clock continues after reset.

Ambient conditions and load evolve smoothly with bounded noise. Expected temperature is `ambient + 15 + 0.006 * load²`; observed temperature includes sensor noise and scenario effects. Cooling failure adds thermal excess and vibration at SIM 001; overload adds correlated loading, thermal excess, voltage sag and vibration there. These equations and amplitudes are illustrative engineering assumptions, not calibrated transformer physics. Actual CPU Isolation Forest scores thermal residual, load, vibration and voltage against a synthetic training set. Scores are not calibrated fault probabilities or severity estimates.

The same backend `/api/analyze` endpoint serves both dashboards. Local requests use installed Ollama Qwen with `num_gpu=0`; the API returns the exact telemetry captured for that inference separately from generated advice. Unavailable inference remains explicitly labeled fallback. Operational verb requests are blocked deterministically before model invocation. This conservative word filter is a demo policy, not a natural-language security classifier. There are no equipment-control or playbook-execution tools behind the assistant. Treat generated advice as unverified; small local models can misinterpret readings and scores.

For concurrent demos, set `DEMO_BACKEND_URL` before starting Vite to override its default `http://127.0.0.1:8000` proxy, and select a matching backend port. This variable belongs to the Vite server process, not browser configuration. Use a separate `DEMO_DB` for rehearsal if you want to preserve another session's event history.

See [AgenticOps integration and validation](docs/AGENTICOPS_INTEGRATION.md) for exact checks, source fingerprint and limitations.

## Live regional weather

Executive Command and Outage & Weather Ops now include live external weather for eight public Metro Manila city centres, using the server-side `GET /api/weather?location=quezon_city` bridge to [Open-Meteo](https://open-meteo.com/en/docs). Readings include temperature, relative humidity, precipitation, wind, gusts and WMO weather condition. These are current **weather-model estimates**, not actual substation sensor measurements, official PAGASA alerts or live radar. Source/model time and fetch time appear in Asia/Manila time. City selection is independent of the synthetic fleet and reference franchise filter.

Each location is cached for ten minutes; failed refreshes retry no more than once per minute. The UI distinguishes current, stale and unavailable responses. Cached readings retain their original timestamps. No random fallback weather is generated. Only eight allowlisted public coordinates are sent to the provider; no utility telemetry or user question is transmitted. Real internet is required even when the demo's simulated WAN is offline. Synthetic scenarios remain seeded and unchanged by real weather.

The default public endpoint is suitable for evaluation/prototyping under the [provider's current pricing terms](https://open-meteo.com/en/pricing). For commercial deployment or promotional use, configure a licensed `OPEN_METEO_API_KEY` in the backend process; this switches to the dedicated customer endpoint and keeps the key out of the browser. No subscription was purchased or key supplied. Attribution is displayed in the weather card. Restart the backend after configuration changes; `.env` is not loaded automatically.


## Unified executive state

Executive Grid Intelligence Command, the live telemetry table, both site selectors, executive map markers and Copilot selection now use one browser state populated only by `/api/state` and existing scenario/control responses. Executive cards show actual synthetic fleet size, current ML anomaly count, selected observed/expected temperature and residual, virtual WAN status and actual SQLite queue totals. Unsupported loss, SAIDI, customer outage counts and probability figures have been removed from the executive view. A received-sample temperature chart shows selected-site observed versus expected readings; it resets with the scenario and does not fabricate history.

The executive map uses the same fictional geographic points and offline Natural Earth coastline as the original demo, joined to backend sites by numeric site ID. The public map asset is generated by `node scripts/export_fleet_map.mjs`; regenerate it when changing `frontend/src/geography.js` or its coastline. A test ensures the generated asset matches the original geography. These are illustrative positions, not utility infrastructure data.

Snapshots include a process `run_id` and monotonically increasing `revision` independent of the resettable scenario sample number. The shared state rejects late older snapshots, preserves selection across refreshes/navigation, and marks both views stale together if fetching fails. A Copilot request captures the selected site when submitted, so changing the selector during inference cannot relabel its response as another site. The response's sample number identifies its captured telemetry even while the live feed advances.

Optional regression rehearsal: `node scripts/check_executive_sync.cjs` against the running preview (`DEMO_BROWSER_URL` defaults to `http://127.0.0.1:5180`). It compares executive/live rows and metrics with the same snapshot, exercises scenario modes and site selection, verifies trend points, checks stale/recovery behavior and tests an in-flight Copilot selection change with a mocked model response. It does not require another live Ollama call.
