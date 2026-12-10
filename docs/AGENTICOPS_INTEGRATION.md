# AgenticOps integration and validation

## Source and scope

Imported the actual attachment recovered through the referenced chat:
`Meralco_AgenticOps_Dashboard(1).html`, 1,468,603 bytes.
Original SHA-256: `518cd5906e435719f108ca5c1b1e2bb0f9d131782ce2030cce399de988a86ff3`.
The supplied `/mnt/data` path was not present on this Windows host; the cached attachment was available and inspected. Its original application is a self-contained, minified React/Three.js/chart bundle, without external script dependencies or fetch calls. Original application source was not supplied.

`frontend/public/agenticops.html` preserves that bundled interface with narrow changes: a live executive workspace slot, external same-origin bridge, backend-connected Copilot callback replacing its scripted generator, honest welcome/status labels, and a disabled execution callback. `agenticops-bridge.js` provides the live workspace and safely displays model output as text. Existing navigation and reference views remain illustrative; they are not mapped to the generated fleet. Future changes to a newly exported minified dashboard require reapplying these integration points and browser verification.

Backend changes preserve API compatibility with the existing demo, while replacing independent random sensors with correlated seeded sequences. The existing Isolation Forest implementation now uses thermal residual as its first feature. A validated scenario-reset API and deterministic operational-request block were added. No new runtime dependency was required. Ollama remains server-side, CPU-requested; no credentials are included.

## Checks on December 10, 2026 (Asia/Manila)

- Backend: 15 pytest tests passed, including existing regression coverage plus seed replay, three scenario modes, baseline stability across four seeds and 100 sites, input bounds, and safety requests never invoking a model.
- Frontend: six Node tests passed; Vite production build passed. The existing approximately 766 kB JavaScript bundle triggers Vite's chunk-size warning.
- Browser: installed Edge in headless mode at 1440 × 1000. Imported React app and original demo mounted; no uncaught JavaScript errors. Cooling mode displayed actual negative ML score. Operational requests through both the live workspace and the imported native Copilot returned deterministic safety policy. Navigation from executive workspace to 3D and back preserved the live workspace.
- Live inference: real installed `qwen2.5:3b` through the browser bridge and FastAPI, rather than a mocked response. Multiple warm calls measured approximately 14–29 seconds. `ollama ps` reported `100% CPU`, context 2048, approximately 2.1 GB model residency. This is a local observed result, not a latency guarantee or Cisco hardware benchmark.
- Host: Windows laptop model `21KDSBPE2Z`, 33,782,067,200 bytes reported physical memory. Browser WebGL can use integrated graphics; CPU-only here describes ML/LLM execution, not software-only 3D rendering.
- Test servers used localhost ports 8010/5180 and separate ignored `agenticops-test.db`; the pre-existing server on 8000/5173 was left running.

The live model produced some incorrect interpretations of thermal residual and anomaly score. The prompt was tightened to define thermal residual, prohibit severity interpretation and request short numerical answers; the UI also shows server-captured telemetry separately from generated advice. This does not validate the model's reasoning. Responses can still be inaccurate or reach the output-token limit. No real remote endpoint, Splunk, SOAR, RAG, dispatch, SSO or utility equipment was tested or connected.

## Reproduce

Run the existing setup, backend and frontend commands in README. Tests:

```powershell
.\.venv\Scripts\python.exe -m pytest backend -q
npm --prefix frontend test
npm --prefix frontend run build
```

Optional browser rehearsal requires Playwright available to Node and installed Microsoft Edge. `scripts/check_agenticops.cjs` uses `DEMO_BROWSER_URL` (default `http://127.0.0.1:5180`), writes screenshot/result files under `output`, and invokes one actual Qwen request. Start both services first with a matching Vite backend proxy. Do not present a fallback as successful model inference. Browser output files and the separate test database are local rehearsal evidence, not committed artifacts.

## Git isolation

Started from `2549986` on `feature/meralco-edge-ai`, matching the fetched remote branch. Created `feature/agenticops-seeded-telemetry`. Pre-existing modifications to `docs/VALIDATION.md` and untracked benchmark notes, script and output were preserved and excluded from this task's commit. No changes were made under project `sources/`.
