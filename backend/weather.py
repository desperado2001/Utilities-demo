"""Public city-centre weather context; never utility sensor measurements."""
import asyncio
import math
import os
import time
from datetime import datetime, timezone

import httpx

LOCATIONS = {
    'quezon_city': ('Quezon City', 14.676, 121.044),
    'marikina': ('Marikina', 14.650, 121.103),
    'manila': ('Manila', 14.599, 120.984),
    'pasig': ('Pasig', 14.577, 121.085),
    'makati': ('Makati', 14.554, 121.024),
    'taguig': ('Taguig', 14.518, 121.050),
    'caloocan': ('Caloocan', 14.650, 120.967),
    'paranaque': ('Paranaque', 14.480, 121.019),
}
FIELDS = ('temperature_2m', 'relative_humidity_2m', 'precipitation', 'weather_code', 'wind_speed_10m', 'wind_gusts_10m')


class Weather:
    def __init__(self):
        self.cache = {}
        self.attempts = {}
        self.lock = asyncio.Lock()

    async def current(self, location):
        name, lat, lon = LOCATIONS[location]
        async with self.lock:
            now = time.monotonic()
            cached = self.cache.get(location)
            if cached and now - cached[0] < 600:
                return dict(cached[1], status='current', cached=True)
            if now - self.attempts.get(location, -math.inf) >= 60:
                self.attempts[location] = now
                try:
                    async with httpx.AsyncClient(timeout=12, trust_env=False) as client:
                        key = os.getenv('OPEN_METEO_API_KEY', '')
                        endpoint = 'https://customer-api.open-meteo.com/v1/forecast' if key else 'https://api.open-meteo.com/v1/forecast'
                        response = await client.get(endpoint, params={
                            'latitude': lat, 'longitude': lon, 'current': ','.join(FIELDS),
                            'timezone': 'Asia/Manila', 'forecast_days': 1,
                            **({'apikey': key} if key else {}),
                        })
                        response.raise_for_status()
                        data = response.json()
                    current = data['current']
                    for field in FIELDS:
                        if isinstance(current[field], bool) or not isinstance(current[field], (int, float)) or not math.isfinite(current[field]):
                            raise ValueError('Invalid weather reading')
                    stamp = datetime.fromisoformat(current['time'])
                    if stamp.tzinfo is None:
                        # Open-Meteo timestamps use the requested Asia/Manila timezone.
                        from datetime import timedelta
                        stamp = stamp.replace(tzinfo=timezone(timedelta(hours=8)))
                    age = (datetime.now(timezone.utc) - stamp.astimezone(timezone.utc)).total_seconds()
                    if age > 7200 or age < -3600:
                        raise ValueError('Weather timestamp outside freshness window')
                    units = data['current_units']
                    expected = {'temperature_2m':'°C','relative_humidity_2m':'%','precipitation':'mm', 'wind_speed_10m':'km/h','wind_gusts_10m':'km/h'}
                    if any(units[k] != v for k,v in expected.items()):
                        raise ValueError('Unexpected weather units')
                    result = dict(location=location, name=name, latitude=lat, longitude=lon,
                        source='Open-Meteo', source_url='https://open-meteo.com/',
                        data_kind='Live external weather model estimate; not an on-site observation or PAGASA warning',
                        current={k:current[k] for k in FIELDS}, units={k:units[k] for k in FIELDS},
                        valid_at=stamp.isoformat(), fetched_at=datetime.now(timezone.utc).isoformat(),
                        refresh_seconds=600, synthetic=False)
                    self.cache[location] = (time.monotonic(), result)
                    return dict(result, status='current', cached=False)
                except (httpx.HTTPError, ValueError, KeyError, TypeError, OverflowError):
                    pass
            if cached:
                return dict(cached[1], status='stale', cached=True,
                    message='Weather refresh failed. Last successful data shown; do not treat as current.')
            return dict(location=location, name=name, source='Open-Meteo', status='unavailable',
                current=None, synthetic=False, message='Live weather unavailable. Internet access is required; no simulated weather substituted.', refresh_seconds=60)
