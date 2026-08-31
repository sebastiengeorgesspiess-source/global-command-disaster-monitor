# Evidence sources

| Source | Product used | Evidence class | Unit / resolution | Essential limitation |
|---|---|---|---|---|
| NASA FIRMS | NOAA-20 and NOAA-21 VIIRS Collection 2 Global 24 h | Hazard observation | Satellite observations; nominal 375 m at nadir; 0.5° display aggregation | Thermal anomaly is not a confirmed or unique fire; clouds and orbital sampling affect detection |
| USGS | M2.5+ earthquakes, past seven days | Instrumental event | Earthquake event, magnitude, depth in km | Feed threshold and seven-day source window limit coverage |
| NASA EONET | Open events API | Curated event metadata | Source event record and latest published geometry | Open status does not prove continuing physical activity |
| GDACS | RSS and CAP | Humanitarian impact alert | Alert record, level, exposure statement | Alert and exposure are not confirmed casualty counts |
| Copernicus GWIS | ECMWF FWI and seven-day burned area through OGC WMS | Environmental condition / mapped extent | Official raster layer | FWI is danger, not ignition; burned area is not an active front |
| Copernicus EFFIS | Near-real-time European fire perimeters through OGC WMS | Mapped impact extent | Official raster layer | Coverage and mapping criteria differ from thermal detection products |

## Fire Weather Index classes

The harmonized GWIS classes used by the interface are: low below 11.2,
moderate 11.2–21.3, high 21.3–38.0, very high 38.0–50.0, extreme 50.0–70.0,
and very extreme above 70.0.

## Primary service addresses

- <https://firms.modaps.eosdis.nasa.gov/>
- <https://earthquake.usgs.gov/earthquakes/feed/>
- <https://eonet.gsfc.nasa.gov/>
- <https://www.gdacs.org/>
- <https://gwis.jrc.ec.europa.eu/>
- <https://forest-fire.emergency.copernicus.eu/>

