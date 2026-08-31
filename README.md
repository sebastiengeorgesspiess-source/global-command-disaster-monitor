# Global Command & Disaster Monitor

Scientific software release **5.2.0** of the public dashboard at
<https://sebastienspiess.ch/monitor/>.

Archived release: <https://doi.org/10.5281/zenodo.22165392>

## Purpose

The application supports global situational awareness by keeping distinct
evidence classes separate:

- instrumental earthquake observations from USGS;
- NOAA-20 and NOAA-21 VIIRS thermal-anomaly observations from NASA FIRMS;
- curated open-event metadata from NASA EONET;
- humanitarian impact alerts and CAP documents from GDACS;
- the Copernicus GWIS Fire Weather Index and seven-day burned-area layer; and
- Copernicus EFFIS European fire perimeters.

It is not an emergency-warning authority, casualty registry, evacuation
service, unique-disaster census, or predictive model.

## Scientific interpretation

FIRMS detections are satellite observations of thermal anomalies, not unique
or confirmed fires. Clouds and orbital sampling can hide activity, while gas
flares, volcanoes, and other heat sources can produce detections. The source
observations use nominal 375 m VIIRS pixels at nadir and are aggregated into
0.5-degree cells only for display. Counts and acquisition timestamps remain
available in each published feature.

The GWIS Fire Weather Index describes weather-driven fire danger and does not
predict ignition. Burned-area and fire-perimeter products describe mapped
affected surfaces, not active flame fronts. GDACS alert levels describe
potential humanitarian impact and are never merged into a custom severity
score.

## Reproducibility and security

The release contains application code, interface files, methods, shared visual
assets, and service configuration. Runtime caches and third-party data are not
redistributed in this software archive. NASA credentials, API tokens, private
keys, environment files, server logs, and backup files are explicitly excluded.

At runtime, the application obtains current records from the original official
services. Publication is atomic: a failed required source refresh preserves the
previous verified cache. The live evidence endpoint exposes source status and
the SHA-256 digest of the current generated artifact.

## Runtime

- Python 3
- Flask
- Gunicorn
- Leaflet 1.9.4

Runtime secrets are provided through environment variables:
`NASA_EARTHDATA_TOKEN` or `NASA_FIRMS_MAP_KEY`. Never place these values in the
archive or source code.

## Files

- `app.py` — data retrieval, validation, aggregation, API, and release gate
- `index.html` — interactive dashboard
- `methods.html` — methods and limitations statement
- `assets/` — shared observatory interface assets
- `world-monitor.service` — hardened systemd service example
- `CITATION.cff` — machine-readable citation metadata
- `SOURCES.md` — source registry and interpretation boundaries
- `RIGHTS.md` — copyright and third-party rights notice
- `SHA256SUMS.txt` — archive-content integrity manifest

## Author

Sebastien Spiess, Switzerland.
