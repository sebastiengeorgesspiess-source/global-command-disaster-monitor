# Disaster Monitor · Browser interface

24 December 2026 · [Live application](https://sebastienspiess.ch/monitor/)

Replay a selected time window, filter by hazard, and inspect a regional summary and individual observations.

A thermal detection alone does not establish a wildfire. Check the source and reporting window before comparing counts or interpreting an empty view.

## Integration and manual check

This directory holds the project interface. Keep its URL paths when integrating it. It needs a compatible data service or local fixtures. The website's navigation, background jobs, full translation service, provider datasets and hosting configuration are outside this package. The older archived application remains separate.

Serve this directory at the web root with the entry point at `/monitor/`. Provide `/monitor/api/anomalies` with continent and hours parameters. Its response includes a matching region, generated_at, status, sources and events. Events use type, coordinates and an observation or update time. GeoJSON export is a separate route. Country outlines use a separately supplied `/assets/cyber-continents.bf5287202d.json` file containing pairs of identifiers and longitude/latitude rings. Optional EFFIS layers require access to the provider and compliance with its terms.

Start playback, change the region and clear all filters. Check that the time window, map and detail panel agree. A search without matches should disable playback.

For German controls append `?lang=de`.

## Integrity

From this directory on a system with GNU coreutils, run `sha256sum -c SHA256SUMS`. The hashes cover the UTF-8 files in this directory with LF line endings, except the manifest itself. Older manifests refer to their original snapshots. Data providers retain their respective rights.
