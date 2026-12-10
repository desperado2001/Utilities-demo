from datetime import datetime, timezone
import importlib
import httpx
import pytest
from fastapi.testclient import TestClient
from backend.weather import FIELDS

m=importlib.import_module('backend.main')

@pytest.fixture
def weather_client(tmp_path,monkeypatch):
    monkeypatch.setenv('DEMO_DB',str(tmp_path/'weather.db'))
    monkeypatch.delenv('OPEN_METEO_API_KEY',raising=False)
    with TestClient(m.app) as c:
        yield c

def payload():
    return {'current':dict(zip(FIELDS,[28.5,80,0.2,3,12,20]),time=datetime.now(timezone.utc).isoformat()),
        'current_units':dict(zip(FIELDS,['°C','%','mm','wmo code','km/h','km/h']))}

def test_live_weather_cache_and_location_bounds(weather_client,monkeypatch):
    calls=[]
    async def get(self,url,**kwargs):
        calls.append(kwargs['params'])
        return httpx.Response(200,json=payload(),request=httpx.Request('GET',url))
    monkeypatch.setattr(httpx.AsyncClient,'get',get)
    first=weather_client.get('/api/weather').json()
    second=weather_client.get('/api/weather').json()
    assert first['status']=='current' and first['synthetic'] is False
    assert second['cached'] and len(calls)==1
    assert calls[0]['latitude']==14.676 and calls[0]['timezone']=='Asia/Manila'
    assert weather_client.get('/api/weather?location=arbitrary').status_code==422
    assert len(calls)==1

def test_failure_never_fabricates_and_throttles(weather_client,monkeypatch):
    calls=[]
    async def get(*a,**k):
        calls.append(1)
        raise httpx.ConnectError('offline')
    monkeypatch.setattr(httpx.AsyncClient,'get',get)
    for _ in range(2):
        result=weather_client.get('/api/weather').json()
        assert result['status']=='unavailable' and result['current'] is None
    assert len(calls)==1

def test_expired_cache_is_labeled_stale(weather_client,monkeypatch):
    async def get(self,url,**kwargs):
        return httpx.Response(200,json=payload(),request=httpx.Request('GET',url))
    monkeypatch.setattr(httpx.AsyncClient,'get',get)
    first=weather_client.get('/api/weather').json()
    _,data=m.app.state.weather.cache['quezon_city']
    m.app.state.weather.cache['quezon_city']=(-10000,data)
    m.app.state.weather.attempts.clear()
    async def fail(*a,**k):raise httpx.ConnectError('offline')
    monkeypatch.setattr(httpx.AsyncClient,'get',fail)
    result=weather_client.get('/api/weather').json()
    assert result['status']=='stale' and result['current']==first['current']
    assert result['fetched_at']==first['fetched_at']

@pytest.mark.parametrize('bad',['units','timestamp','reading'])
def test_invalid_upstream_data_is_unavailable(weather_client,monkeypatch,bad):
    data=payload()
    if bad=='units':data['current_units']['temperature_2m']='F'
    if bad=='timestamp':data['current']['time']='2000-01-01T12:00'
    if bad=='reading':data['current']['temperature_2m']=None
    async def get(self,url,**kwargs):return httpx.Response(200,json=data,request=httpx.Request('GET',url))
    monkeypatch.setattr(httpx.AsyncClient,'get',get)
    assert weather_client.get('/api/weather').json()['status']=='unavailable'

def test_commercial_key_stays_server_side(weather_client,monkeypatch):
    monkeypatch.setenv('OPEN_METEO_API_KEY','test-only-secret')
    async def get(self,url,**kwargs):
        assert url.startswith('https://customer-api.open-meteo.com/')
        assert kwargs['params']['apikey']=='test-only-secret'
        return httpx.Response(200,json=payload(),request=httpx.Request('GET',url))
    monkeypatch.setattr(httpx.AsyncClient,'get',get)
    response=weather_client.get('/api/weather')
    assert response.json()['status']=='current' and 'test-only-secret' not in response.text
