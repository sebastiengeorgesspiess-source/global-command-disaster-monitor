# Global Command & Disaster Monitor

## Browser interface · 24 December 2026

Replay a selected time window, filter by hazard, and inspect a regional summary and individual observations.

See the [interface code and integration notes](interface/README.md) or [open the website](https://sebastienspiess.ch/monitor/). This source update is separate from the dated research releases below. It does not include a dataset or change the archived methodology.

## How far apart are two observations?

Two points a degree apart on the equator are about 111 km apart, even when the interval crosses the date line. A close pair is a reason to look at source records. It cannot establish that a quake and an alert describe the same incident.

[Open the related dashboard or methods page](https://sebastienspiess.ch/monitor/methods/)

### Local check · 18 December 2026

From the repository root, use Flask to check coincident points, the date line and polar convergence with the network scheduler disabled.

~~~sh
python test_distance.py
~~~

### Background map

The source copy starts without a background tile layer. To enable one, configure **window.observatoryTiles.dark** with an authorised dark tile URL template before the map script runs. Keep provider credentials on the server and check the required attribution when changing providers.

Earlier release manifests and citations refer to their dated snapshots. The local check covers the source in this branch.

The public dashboard at <https://sebastienspiess.ch/monitor/> was updated to **5.3.0 on 9 September 2026**.
Read the [corrections, verification results and deployment fingerprints](CHANGELOG.md).

The September documentation update recorded production changes separately from the archived application.
The repository retains its existing source snapshot; the archived scientific release is **5.2.0**.
The description below distinguishes that earlier implementation from the corrected live deployment.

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
0.5-degree display cells. The earlier implementation retained a cell's latest
acquisition timestamp, not enough information for exact observation-level
filtering. Live 5.3.0 corrects this by filtering retained observations before
aggregation; see [the changelog](CHANGELOG.md).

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
services. In the earlier implementation, a failed required source refresh
preserved the whole previous cache. Live 5.3.0 instead updates sources
independently and exposes retained, failed and stale states; the combined
cache is still replaced atomically. The live evidence endpoint exposes source status and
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
