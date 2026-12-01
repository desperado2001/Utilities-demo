import importlib

import httpx
import pytest
from fastapi.testclient import TestClient

m = importlib.import_module('backend.main')


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setenv('DEMO_DB', str(tmp_path / 'events.db'))
    with TestClient(m.app) as c:
        yield c


def test_fault_detected_by_actual_model(client):
    healthy = client.get('/api/state').json()['sites'][0]
    assert not healthy['anomaly']
    damaged = client.post('/api/sites/1/fault').json()['sites'][0]
    assert damaged['anomaly'] and damaged['score'] < 0
    assert not client.post('/api/sites/1/fault').json()['sites'][0]['anomaly']


def test_fleet_bounds_and_missing_site(client):
    assert len(client.post('/api/controls', json={'sites':100,'wan':True}).json()['sites']) == 100
    assert client.post('/api/controls', json={'sites':101}).status_code == 422
    assert client.post('/api/sites/101/fault').status_code == 404
    assert client.post('/api/analyze', json={'site_id':101}).status_code == 422
    client.post('/api/controls', json={'sites':20,'wan':True})
    assert client.post('/api/analyze', json={'site_id':99}).status_code == 404


def test_wan_queue_and_recovery(client):
    client.post('/api/controls', json={'sites':20,'wan':False})
    offline = client.post('/api/sites/1/fault').json()
    assert offline['pending'] > 0
    before = offline['pending']
    m.engine.tick()
    assert m.engine.snapshot()['pending'] > before
    online = client.post('/api/controls', json={'sites':20,'wan':True}).json()
    assert online['pending'] == 0 and online['synced'] >= before


def test_queue_survives_restart(tmp_path):
    path = str(tmp_path / 'queue.db')
    first = m.Engine(path)
    first.wan = False
    first.faults.add(1)
    first.tick()
    count = first.snapshot()['pending']
    first.db.close()
    # Startup online replays persisted pending events into the simulated sink.
    second = m.Engine(path)
    assert second.snapshot()['pending'] == 0
    assert second.snapshot()['synced'] >= count > 0
    second.db.close()


def test_remote_offline_never_calls_network(client, monkeypatch):
    client.post('/api/controls', json={'sites':20,'wan':False})
    def forbidden(*a, **k):
        raise AssertionError('Network called during virtual outage')
    monkeypatch.setattr(httpx.AsyncClient, 'post', forbidden)
    result = client.post('/api/analyze', json={'site_id':1,'target':'remote'}).json()
    assert result['source'] == 'fallback' and 'offline' in result['reason']


@pytest.mark.parametrize('target', ['local','remote'])
def test_unavailable_llm_falls_back(client, monkeypatch, target):
    monkeypatch.setenv('REMOTE_LLM_URL','https://example.invalid/v1/chat/completions')
    async def fail(*args, **kwargs):
        raise httpx.ConnectError('unavailable')
    monkeypatch.setattr(httpx.AsyncClient, 'post', fail)
    result = client.post('/api/analyze', json={'site_id':1,'target':target}).json()
    assert result['source'] == 'fallback' and 'no LLM inference' in result['text']


@pytest.mark.parametrize('target', ['local','remote'])
def test_model_response_and_cpu_request(client, monkeypatch, target):
    monkeypatch.setenv('REMOTE_LLM_URL','https://example.invalid/v1/chat/completions')
    async def respond(self, url, **kwargs):
        if target == 'local':
            assert kwargs['json']['options']['num_gpu'] == 0
            payload = {'response':'Inspect synthetic temperature trend.'}
        else:
            payload = {'choices':[{'message':{'content':'Compare synthetic incidents.'}}]}
        return httpx.Response(200,json=payload,request=httpx.Request('POST',url))
    monkeypatch.setattr(httpx.AsyncClient, 'post', respond)
    result = client.post('/api/analyze', json={'site_id':1,'target':target}).json()
    assert 'Actual' in result['source']
