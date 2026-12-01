# Offline Philippines map

`philippines.json` contains only the Philippines geometry extracted from Natural Earth's 1:50m admin-0 countries dataset (ADM0_A3 = PHL).

Source: https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_50m_admin_0_countries.geojson

Natural Earth map data is public domain: https://www.naturalearthdata.com/about/terms-of-use/

Downloaded December 1, 2026. Coastlines are generalized for visualization, not surveying. The demo uses an equirectangular projection adjusted for latitude.

Markers are deterministic fictional points around illustrative city-area anchors in `../geography.js`. They are not actual substations, city boundary polygons, a complete franchise-area representation, or network topology. No real Meralco asset dataset was used.

Scenario geography was informed only by Meralco's broad public service-area description: https://www.meralco.com.ph/about . Individual demo anchors and offsets are illustrative and are not verified utility service locations.
