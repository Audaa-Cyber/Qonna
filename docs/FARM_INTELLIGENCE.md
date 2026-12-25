# Farm intelligence data layer

QONNA fetches area observations server-side and passes a compact, caveated summary into typed chat, voice chat and photo analysis.

## Sources

| Source | Data used | Resolution / limits |
|---|---|---|
| Open-Meteo forecast | Current conditions and seven-day forecast | Forecast grid, not an on-farm sensor |
| Open-Meteo archive | Previous 30 days of rainfall, mean temperature and elevation | Gridded reanalysis; not a rain gauge |
| FEWS NET Data Warehouse | Administrative polygons and livelihood-zone characteristics intersecting the device GPS point, including wider-area main crops and livestock | Geographic/livelihood-zone context, not a verified crop inventory for an individual farm |
| Microsoft Planetary Computer, Sentinel-2 L2A | Red/NIR reflectance, SCL cloud/land mask and calculated NDVI | One nearest 10 m pixel; scene-level cloud percentage; no field polygon |
| FAO WaPOR v3 | Relative soil moisture, actual evapotranspiration and net primary production | Nearest 100 m pixel; latest available dekad can be delayed |
| MoA-ATI EthioSIS / NSIS | Total nitrogen, exchangeable potassium, pH, CEC and organic matter | National model maps derived from Ethiopian field-lab samples and satellite covariates; underlying sample campaigns include 2012-2017 |
| ISRIC SoilGrids | Topsoil pH, clay, sand and soil organic carbon | Modelled 250 m estimates at 0-5 cm, not a lab test |

## Request flow

1. The browser requests device GPS using high-accuracy geolocation. It does not silently substitute Bishoftu or another town.
2. GET /api/location?lat=...&lon=... reverse-geocodes the coordinates to a nearby administrative place label. GPS coordinates and reported accuracy remain the location source; the label is approximate.
3. The browser requests GET /api/farm-intelligence?lat=...&lon=... for those device coordinates.
4. The server validates Ethiopia-bounded coordinates.
5. Sentinel-2 scene metadata is searched through the public STAC catalogue. The server signs asset URLs, checks the scene-classification pixel, samples B04/B08 and calculates NDVI.
6. FEWS NET geographic-unit lookup identifies intersecting administrative and livelihood-zone polygons; wider-area crop/livestock context is passed to the assistant.
7. FAO WaPOR metadata identifies the latest raster for each selected mapset. The server reads only the nearest COG pixel with HTTP range requests.
8. MoA-ATI EthioSIS WMS GetFeatureInfo samples the Ethiopian national soil-fertility map layers.
9. SoilGrids WCS returns a small GeoTIFF window for the selected coordinate.
7. The response is displayed in the area-intelligence card and summarized for the assistant.

## AI integration

The same area summary is supplied to POST /api/chat, POST /api/voice/stream, POST /api/voice/turn and POST /api/plant/analyze.

The assistant must distinguish observation date, forecast, modelled soil estimate and local pixel sample. It must not infer disease, crop identity, fertilizer requirement or irrigation amount from NDVI or one satellite pixel.

## Important limits

- Browser GPS accuracy depends on the device, permission, operating system and nearby satellite/network reception. A browser location is not guaranteed to be survey-grade.
- Place labels from reverse geocoding are approximate administrative labels.
- FEWS NET livelihood-zone crops and livestock describe a wider zone, not an individual farm.
- QONNA stores a farm point and farm size, not a polygon. A point sample cannot describe every part of a field.
- Sentinel-2 NDVI is a greenness indicator, not a disease diagnosis. A newer scene may be cloudy at the selected pixel, so the most recent usable observation can be older.
- WaPOR products can be weeks behind. Each observation carries its period and stale flag; stale values must never be described as current.
- EthioSIS and SoilGrids are modelled map estimates, not fresh soil samples. EthioSIS source campaigns include 2012-2017; confirm soil properties with current field sampling before input decisions.
- Never calculate fertilizer or lime rates from one mapped soil point. Use a current lab test and local extension recommendations.
- Historical weather is a gridded estimate. Local rain gauges and farmer observations take priority.

## Source references

- MoA-ATI EthioSIS Total Nitrogen map: https://data.moa.gov.et/dataset/total-nitrogen
- MoA-ATI EthioSIS CEC map: https://data.moa.gov.et/dataset/cec
- Ethiopian National Soil Information System: https://nsis.moa.gov.et/data/ethiosis/
- FAO WaPOR: https://data.apps.fao.org/wapor/
- Sentinel-2 L2A on Microsoft Planetary Computer: https://planetarycomputer.microsoft.com/dataset/sentinel-2-l2a
- ISRIC SoilGrids: https://soilgrids.org
- Open-Meteo: https://open-meteo.com

## Configuration

No provider API key is required for the public STAC, WaPOR, NSIS WMS, SoilGrids, FEWS NET geographic-unit API or OpenStreetMap Nominatim reverse-geocoding endpoint. Keep all provider calls server-side. The implementation uses geotiff for COG/GeoTIFF point sampling and proj4 to transform WGS84 coordinates to the Sentinel-2 UTM grid.

## Location selection and coordinate authority

- On first use, QONNA requests browser/device GPS. A saved farm point is restored first and is not silently overwritten by GPS on later visits.
- The location control opens a searchable map of Ethiopia. Search results use OpenStreetMap Nominatim place centroids; they are approximate and should be refined by moving the pin.
- Farmers can click the map, drag the pin, or enter latitude and longitude directly. The selected point is stored in browser local storage as `qonna-location-v1`.
- The numeric coordinates are authoritative. Reverse-geocoded place names are display labels only and must never replace or shift the selected point.
- Weather and farm-intelligence requests use the selected latitude/longitude. The farm-intelligence response includes the exact input coordinates for traceability.
- If GPS permission is denied or unavailable and no saved point exists, QONNA must not substitute Bishoftu or another town. The farmer can choose a point manually.
- Current point-data coverage is limited to Ethiopia (latitude 3–15, longitude 33–48). A map pin is a point, not a surveyed field boundary.
