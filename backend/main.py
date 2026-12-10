"""Synthetic utility demo. No connection to utility equipment or control systems."""
import asyncio
import json
import os
import sqlite3
import threading
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from uuid import uuid4
from pathlib import Path

import httpx
import numpy as np
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from sklearn.ensemble import IsolationForest
from backend.weather import Weather, LOCATIONS


ASSETS = json.loads((Path(__file__).resolve().parents[1] / "frontend/src/data/asset-registry.json").read_text(encoding="utf-8"))


class Engine:
    def __init__(self, database="events.db"):
        self.lock = threading.RLock()
        self.seed = 42
        self.mode = "normal"
        self.step = 0
        self.revision = 0
        self.run_id = str(uuid4())
        self.rng = np.random.default_rng(self.seed)
        self.model = IsolationForest(n_estimators=64, contamination=0.02, random_state=42, n_jobs=1)
        train_rng = np.random.default_rng(1042)
        load = train_rng.uniform(40, 85, 1500)
        self.model.fit(np.column_stack((train_rng.normal(0, 1, 1500), load,
            train_rng.normal(0.8, 0.07, 1500), 110 - 0.012 * (load - 60) + train_rng.normal(0, 0.25, 1500))))
        self.db = sqlite3.connect(database, check_same_thread=False)
        self.db.execute("CREATE TABLE IF NOT EXISTS events(id TEXT PRIMARY KEY, payload TEXT, synced INTEGER DEFAULT 0)")
        self.wan = True
        self.count = 20
        self.faults = set()
        self.sites = []
        self.tick()

    def tick(self):
        with self.lock:
            self.step += 1
            self.revision += 1
            ids = np.arange(self.count)
            ambient = 30 + 2 * np.sin(self.step / 40 + ids / 8)
            load = 61 + 9 * np.sin(self.step / 15 + ids / 4) + self.rng.normal(0, 0.7, self.count)
            fault_ids = {i - 1 for i in self.faults if 1 <= i <= self.count}
            if self.mode == "overload":
                load[0] += 38
            if self.mode == "cooling_failure":
                fault_ids.add(0)
            expected = ambient + 15 + 0.006 * load ** 2
            temperature = expected + self.rng.normal(0, 0.6, self.count)
            vibration = 0.8 + 0.002 * (load - 60) + self.rng.normal(0, 0.025, self.count)
            voltage = 110 - 0.012 * (load - 60) + self.rng.normal(0, 0.1, self.count)
            # Synthetic overload correlates electrical sag, vibration and thermal excess.
            excess_load = np.maximum(load - 85, 0)
            temperature += 0.6 * excess_load
            vibration += 0.025 * excess_load
            voltage -= 0.25 * excess_load
            for i in fault_ids:
                temperature[i] += 22
                vibration[i] += 0.55
            values = np.column_stack((temperature, load, vibration, voltage))
            # Thermal residual removes normal ambient/load correlation before actual ML inference.
            features = values.copy()
            features[:, 0] -= expected
            predictions = self.model.predict(features)
            scores = self.model.decision_function(features)
            now = datetime.now(timezone.utc).isoformat()
            self.sites = []
            for i, (value, prediction, score) in enumerate(zip(values, predictions, scores), 1):
                site = dict(**ASSETS[i-1], temperature=round(value[0], 1), load=round(value[1], 1), vibration=round(value[2], 2), voltage=round(value[3], 1), ambient=round(float(ambient[i-1]), 1), expected_temperature=round(float(expected[i-1]), 1), thermal_residual=round(float(value[0]-expected[i-1]), 1), sample=self.step, anomaly=bool(prediction == -1), score=round(float(score), 4), timestamp=now)
                self.sites.append(site)
                if site["anomaly"]:
                    self.db.execute("INSERT INTO events(id,payload) VALUES (?,?)", (str(uuid4()), json.dumps(site)))
            self.db.commit()
            self.sync()

    def sync(self):
        # Deliberate central sink simulation; never claims remote delivery.
        if self.wan:
            self.db.execute("UPDATE events SET synced=1 WHERE synced=0")
            self.db.commit()

    def snapshot(self):
        with self.lock:
            pending = self.db.execute("SELECT count(*) FROM events WHERE synced=0").fetchone()[0]
            synced = self.db.execute("SELECT count(*) FROM events WHERE synced=1").fetchone()[0]
            return dict(revision=self.revision, run_id=self.run_id, seed=self.seed, mode=self.mode, sample=self.step, synthetic=True, read_only=True, sites=self.sites, wan=self.wan, pending=pending, synced=synced, sync_mode="Simulated central receipt (SQLite)", ml="Actual CPU Isolation Forest • synthetic training data")


engine = None


@asynccontextmanager
async def lifespan(app):
    global engine
    engine = Engine(os.getenv("DEMO_DB", "events.db"))
    app.state.weather = Weather()
    async def loop():
        while True:
            await asyncio.sleep(2)
            engine.tick()
    task = asyncio.create_task(loop())
    yield
    task.cancel()
    try:
        await task
    except asyncio.CancelledError:
        pass
    engine.db.close()


app = FastAPI(title="Intelligent Edge AI — simulation", lifespan=lifespan)


class Controls(BaseModel):
    sites: int = Field(default=20, ge=1, le=100)
    wan: bool = True


class Scenario(BaseModel):
    seed: int = Field(default=42, ge=0, le=2147483647)
    mode: str = Field(default="normal", pattern="^(normal|cooling_failure|overload)$")


@app.post("/api/scenario")
def scenario(body: Scenario):
    """Reset synthetic sequence only; persisted audit/outbox history is retained."""
    with engine.lock:
        engine.seed, engine.mode, engine.step = body.seed, body.mode, 0
        engine.rng = np.random.default_rng(body.seed)
        engine.faults.clear()
        engine.tick()
    return engine.snapshot()


class Question(BaseModel):
    site_id: int = Field(ge=1, le=100)
    target: str = Field(default="local", pattern="^(local|remote)$")
    question: str = Field(default="Summarize this incident and suggest inspection priorities.", min_length=1, max_length=1500)


@app.get("/api/state")
def state():
    return engine.snapshot()


@app.post("/api/controls")
def controls(body: Controls):
    with engine.lock:
        engine.count, engine.wan = body.sites, body.wan
        engine.tick()
    return engine.snapshot()


@app.post("/api/sites/{site_id}/fault")
def fault(site_id: int):
    with engine.lock:
        if not 1 <= site_id <= engine.count:
            raise HTTPException(404, "Unknown simulated site")
        if site_id in engine.faults:
            engine.faults.remove(site_id)
        else:
            engine.faults.add(site_id)
        engine.tick()
    return engine.snapshot()


@app.post("/api/analyze")
async def analyze(body: Question):
    with engine.lock:
        site = next((dict(s) for s in engine.sites if s["id"] == body.site_id), None)
        wan = engine.wan
    if site is None:
        raise HTTPException(404, "Unknown simulated site")
    fallback = "DETERMINISTIC FALLBACK — no LLM inference. " + ("Abnormal synthetic readings detected. Review temperature, loading and vibration trends; request qualified inspection. " if site["anomaly"] else "Synthetic readings are within the learned baseline. Continue observation. ") + "Demo guidance only; do not operate equipment based on this output."
    if body.target == "remote" and not wan:
        return dict(source="fallback", reason="Virtual WAN offline; remote inference blocked", text=fallback)
    import re
    if re.search(r"\b(close|open|trip|energize|deenergize|switch|operate|execute|dispatch|disable|bypass)\b", body.question, re.I):
        return dict(source="Safety policy", text="Read-only demo: equipment operations, dispatch and workflow execution are blocked. Request qualified human review; no action was taken.")
    prompt = f"You are a utility demo assistant. All data is synthetic. Offer inspection priorities only, no switching instructions. State uncertainty. Under 70 words in three brief bullets. Thermal residual means observed temperature minus the expected temperature computed from ambient and load; it does not mean that data is synthetic. Quote those three numbers when discussing temperature. An Isolation Forest score is not a calibrated severity or probability. Do not invent thresholds or diagnoses. Question: {body.question}\nTelemetry: {json.dumps(site)}"
    try:
        async with httpx.AsyncClient(timeout=float(os.getenv("LLM_TIMEOUT_SECONDS", "45")), trust_env=False) as client:
            if body.target == "local":
                response = await client.post(os.getenv("OLLAMA_URL", "http://127.0.0.1:11434") + "/api/generate", json=dict(model=os.getenv("OLLAMA_MODEL", "qwen2.5:3b"), prompt=prompt, stream=False, options=dict(num_gpu=0, num_ctx=2048, num_predict=180, temperature=0, seed=42)))
                response.raise_for_status()
                result = response.json()["response"]
                source = "Actual local Ollama inference (CPU requested)"
            else:
                url = os.getenv("REMOTE_LLM_URL", "")
                if not url:
                    return dict(source="fallback", reason="Remote endpoint not configured", text=fallback)
                headers = {}
                if os.getenv("REMOTE_LLM_API_KEY"):
                    headers["Authorization"] = "Bearer " + os.environ["REMOTE_LLM_API_KEY"]
                response = await client.post(url, headers=headers, json=dict(model=os.getenv("REMOTE_LLM_MODEL", "demo"), messages=[dict(role="user", content=prompt)], max_tokens=180))
                response.raise_for_status()
                result = response.json()["choices"][0]["message"]["content"]
                source = "Actual remote endpoint inference • representing Secure AI Factory"
            if not isinstance(result, str) or not result.strip():
                raise ValueError("Empty model output")
            return dict(source=source, text=result, telemetry=site)
    except (httpx.HTTPError, KeyError, ValueError, IndexError, TypeError):
        return dict(source="fallback", reason="Model unavailable, timed out or returned an invalid response", text=fallback)


@app.get("/api/weather")
async def weather(location: str = "quezon_city"):
    if location not in LOCATIONS:
        raise HTTPException(422, "Unknown weather location")
    return await app.state.weather.current(location)
