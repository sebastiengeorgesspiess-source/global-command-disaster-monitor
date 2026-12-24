# Changelog

## 2026-12-24 · Browser interface

Replay a selected time window, filter by hazard, and inspect a regional summary and individual observations. See [the integration notes](interface/README.md) for the required data and a manual check. Earlier release files remain in place.

## 5.3.0 — live deployment, 2026-09-09

This entry documents the corrections deployed to [the public monitor](https://sebastienspiess.ch/monitor/). It does not claim that this documentation-only commit synchronizes the repository's application files with that deployment.

### Data processing and interpretation

- **FIRMS:** retain acquisition time, coordinates, available FRP, confidence, sensor and day/night per observation in the runtime cache. Filter observations by the requested time window and rectangular region **before** forming 0.5-degree display cells. Previously, a cell's latest timestamp could cause older observations in that cell to be counted in a 24-hour view.
- Remove exact duplicate sensor/time/position records. Report the range of individual FRP measurements in MW instead of summing measurements across different overpasses. This is neither simultaneous total fire power, burned area nor energy.
- Use the same selected time window for the GDACS map, counters, country selector and country brief. GDACS uses update time; USGS and FIRMS use observation time; EONET uses its latest geometry timestamp.
- Add Oceania/Pacific coverage across the date line and label regions as overlapping rectangular extents rather than exclusive continent boundaries.
- Identify the USGS feed as M2.5+ over seven days. Clarify that its tsunami-information flag is not a warning, confirmation or all-clear.
- Distinguish EONET's potentially old open-event archive from current physical activity. Remove the unsupported aviation-coverage claim from page metadata.
- Reject invalid upstream response structures rather than interpreting them as successful empty feeds.

### Source availability and interface

- Refresh sources independently. A failed feed retains its own previous successful data where available; other feeds can still update. Replace the combined cache atomically.
- Expose last attempt, last full success and available observation dates per source. Successful checks older than two hours become stale. Missing counts remain unknown.
- Check WMS directories, representative map responses and legends for the layers actually used. Display map/tile failures and disable overlays whose map check fails.
- Show raster request dates or rolling source windows separately from the event-time selector.
- Preserve the existing dashboard design and English interface.

### FWI investigation: corrected conclusion

An initial GetMap request returned an incomplete response. Subsequent requests for 9 September 2026 succeeded, including a web-map request in EPSG:3857 and a smaller EPSG:4326 request. The official GWIS viewer uses the same `ecmwf.fwi` layer as a forecast, although its capabilities abstract describes it as reanalysis.

**No general absence of current FWI data, or universal projection failure, was established.** A returned image does not independently verify model-run time, complete coverage or the absence of hazards.

References: [GWIS forecast documentation](https://gwis.jrc.ec.europa.eu/about-gwis/technical-background/fire-danger-forecast), [official viewer](https://gwis.jrc.ec.europa.eu/apps/gwis_current_situation/index.html), [USGS field definitions](https://earthquake.usgs.gov/data/comcat/index.php).

### Verification performed

- 14 offline Python regression tests passed: time boundaries, future/missing timestamps, FIRMS pre-aggregation filtering, FRP ranges, date-line coverage, partial source failures, stale status, invalid payloads, country API filtering and incomplete WMS validation.
- JavaScript syntax and mocked interaction tests passed: filter reloads, matching country summaries, unknown counts, WMS failure handling and source details. These were not a full cross-browser visual audit.
- A complete staged source refresh succeeded for all six services. Map and legend probes passed for the three used WMS layers.
- Public page, methods, health, Oceania selection, country summary and filtered GeoJSON returned HTTP 200 after deployment.
- The preceding application files and runtime cache were backed up before publication. The application was restarted and its new health response verified.

The successful source checks describe the verification time, not guaranteed future availability.

### Deployment fingerprints

SHA-256 of the three deployed application files:

| File | SHA-256 |
| --- | --- |
| app.py | 7df7f8f18406c70ec219c5683b24bfda8eef88e420f3a50f331dad3a6c7167af |
| index.html | 0c8698c0fe5ef8bb17d8bc8f0782f08baf9c2a5efb6b8c43b6c13df891b875db |
| methods.html | 4ac50414c556ba95b5c9a98e9e4a788c7f03fa58e70134d611c777b91a7f04b0 |

These fingerprints identify the live correction, not an assertion that the current repository files have these hashes. Runtime data, credentials, logs and backups are not included in this documentation.

### Archive boundary

DOI [10.5281/zenodo.22165392](https://doi.org/10.5281/zenodo.22165392) identifies archived **5.2.0**, not 5.3.0. This update creates no new Zenodo deposit or archival DOI. Earlier citation files and archive manifests continue to describe their stated snapshots.
