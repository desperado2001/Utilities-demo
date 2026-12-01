"""Synthetic utility demo. No connection to utility equipment or control systems."""
import asyncio
import json
import os
import sqlite3
import threading
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from uuid import uuid4

import httpx
import numpy as np
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from sklearn.ensemble import IsolationForest


class Engine:
    def __init__(self, database="events.db"):
        self.lock = threading.RLock()
        self.rng = np.random.default_rng(42)
        self.model = IsolationForest(n_estimators=64, contamination=0.02, random_state=42, n_jobs=1)
        self.mean = np.array([65, 60, 0.8, 110])
        self.scale = np.array([6, 10, 0.15, 2])
        self.model.fit(self.rng.normal(self.mean, self.scale, (1500, 4)))
        self.db = sqlite3.connect(database, check_same_thread=False)
        self.db.execute("CREATE TABLE IF NOT EXISTS events(id TEXT PRIMARY KEY, payload TEXT, synced INTEGER DEFAULT 0)")
        self.wan = True
        self.count = 20
        self.faults = set()
        self.sites = []
        self.tick()

    def tick(self):
        with self.lock:
            values = self.rng.normal(self.mean, self.scale * 0.55, (self.count, 4))
            for i in self.faults:
                if i <= self.count:
                    values[i-1] += [40, 45, 1.5, -12]
            predictions = self.model.predict(values)
            scores = self.model.decision_function(values)
            now = datetime.now(timezone.utc).isoformat()
            self.sites = []
            for i, (value, prediction, score) in enumerate(zip(values, predictions, scores), 1):
                site = dict(id=i, name=f"SIM Substation {i:03}", temperature=round(value[0], 1), load=round(value[1], 1), vibration=round(value[2], 2), voltage=round(value[3], 1), anomaly=bool(prediction == -1), score=round(float(score), 4), timestamp=now)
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
            return dict(sites=self.sites, wan=self.wan, pending=pending, synced=synced, sync_mode="Simulated central receipt (SQLite)", ml="Actual CPU Isolation Forest • synthetic training data")


engine = None


@asynccontextmanager
async def lifespan(app):
    global engine
    engine = Engine(os.getenv("DEMO_DB", "events.db"))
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
    prompt = f"You are a utility demo assistant. All data is synthetic. Offer inspection priorities only, no switching instructions. State uncertainty. Under 120 words. Question: {body.question}\nTelemetry: {json.dumps(site)}"
    try:
        async with httpx.AsyncClient(timeout=float(os.getenv("LLM_TIMEOUT_SECONDS", "45")), trust_env=False) as client:
            if body.target == "local":
                response = await client.post(os.getenv("OLLAMA_URL", "http://127.0.0.1:11434") + "/api/generate", json=dict(model=os.getenv("OLLAMA_MODEL", "qwen2.5:3b"), prompt=prompt, stream=False, options=dict(num_gpu=0, num_ctx=2048, num_predict=180)))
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
            return dict(source=source, text=result)
    except (httpx.HTTPError, KeyError, ValueError, IndexError, TypeError):
        return dict(source="fallback", reason="Model unavailable, timed out or returned an invalid response", text=fallback)
