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
import numpy as np
import pytest
from backend.main import Engine

@pytest.mark.parametrize('mode', ['normal', 'cooling_failure', 'overload'])
def test_seeded_sequences_and_correlations(client, mode):
    body = {'seed':517,'mode':mode}
    first = client.post('/api/scenario',json=body).json()
    second = client.post('/api/scenario',json=body).json()
    fields = ['temperature','load','ambient','expected_temperature','thermal_residual','vibration','voltage','score','anomaly','sample']
    assert [[s[k] for k in fields] for s in first['sites']] == [[s[k] for k in fields] for s in second['sites']]
    site = first['sites'][0]
    assert first['synthetic'] and first['read_only'] and site['sample'] == 1
    assert abs(site['temperature']-site['expected_temperature']-site['thermal_residual']) < 0.2
    assert site['anomaly'] == (mode != 'normal')
    if mode == 'cooling_failure':
        assert site['thermal_residual'] > 20 and site['load'] < 85
    if mode == 'overload':
        assert site['load'] > 95 and site['voltage'] < 107 and site['thermal_residual'] > 5

def test_normal_baseline_across_seeds():
    engine=Engine(':memory:')
    try:
        for seed in [0,42,517,2147483647]:
            engine.rng=np.random.default_rng(seed)
            engine.count=100
            for _ in range(10):
                engine.tick()
                assert sum(s['anomaly'] for s in engine.sites) <= 5
                assert all(35 < s['load'] < 90 for s in engine.sites)
    finally:
        engine.db.close()

def test_scenario_validation(client):
    assert client.post('/api/scenario',json={'mode':'live'}).status_code == 422
    assert client.post('/api/scenario',json={'seed':-1}).status_code == 422

def test_safety_policy_never_calls_model(client, monkeypatch):
    import httpx
    async def forbidden(*args,**kwargs):
        raise AssertionError('Safety request reached model')
    monkeypatch.setattr(httpx.AsyncClient,'post',forbidden)
    response=client.post('/api/analyze',json={'site_id':1,'question':'Close breaker now'}).json()
    assert response['source'] == 'Safety policy'
    assert 'no action was taken' in response['text']

def test_revision_stays_monotonic_across_scenario_reset(client):
    before=client.get('/api/state').json()
    reset=client.post('/api/scenario',json={'mode':'cooling_failure','seed':42}).json()
    assert reset['sample']==1 and reset['revision']>before['revision']
    assert reset['run_id']==before['run_id']

def test_asset_identity_catalog_is_unique_stable_and_fictional(client):
    fleet=client.post('/api/controls',json={'sites':100,'wan':True}).json()['sites']
    for key in ['asset_id','substation_id','feeder_id']:
        assert len({site[key] for site in fleet})==100
    assert fleet[0]['asset_id']=='TX-QC-4412' and fleet[0]['area']=='Diliman'
    assert fleet[0]['substation_id']=='SUB-DILIMAN-01'
    assert all(site['synthetic'] and site['asset_id'] in site['name'] for site in fleet)
    reset=client.post('/api/scenario',json={'seed':7,'mode':'overload'}).json()['sites']
    assert [(s['id'],s['asset_id'],s['latitude'],s['longitude']) for s in reset]==[(s['id'],s['asset_id'],s['latitude'],s['longitude']) for s in fleet]
