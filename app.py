from flask import Flask, Response, abort, jsonify, request
import csv, hashlib, io, json, math, os, threading, time, urllib.request, xml.etree.ElementTree as ET
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime

app = Flask(__name__, static_folder="assets")
CACHE_FILE = "/var/www/monitor/nasa_multidata_cache.json"
CACHE_DURATION = 3600
UPDATE_LOCK = threading.Lock()
USER_AGENT = "Sebastien-Spiess-Global-Disaster-Monitor/4.0"

def utc_iso(epoch=None):
    return datetime.fromtimestamp(epoch or time.time(), timezone.utc).isoformat()

def get_json(url, timeout=25):
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=timeout) as response:
        return json.loads(response.read().decode("utf-8"))

def source_state(source_id, label, url):
    return {"id": source_id, "label": label, "url": url, "status": "pending", "last_success": None,
            "records": 0, "latency_ms": None, "message": None}

def fetch_eonet():
    url = "https://eonet.gsfc.nasa.gov/api/v3/events?status=open"
    started = time.time(); state = source_state("eonet", "NASA EONET", "https://eonet.gsfc.nasa.gov/"); events = []
    payload = get_json(url)
    mapping = {"wildfires": "wildfire_event", "floods": "flood", "severeStorms": "storm", "volcanoes": "volcano", "earthquakes": "earthquake"}
    for row in payload.get("events", []):
        categories = [c.get("id") for c in row.get("categories", [])]
        event_type = next((mapping[c] for c in categories if c in mapping), None)
        geometry = row.get("geometry") or []
        if not event_type or not geometry: continue
        latest = geometry[-1]; coordinates = latest.get("coordinates") or []
        if len(coordinates) < 2 or isinstance(coordinates[0], list): continue
        sources = row.get("sources") or []; source_url = next((s.get("url") for s in sources if s.get("url")), url)
        events.append({"id": f"EONET:{row.get('id')}", "lat": coordinates[1], "lon": coordinates[0], "type": event_type,
                       "name": row.get("title") or "Natural event", "source": "NASA EONET", "source_url": source_url,
                       "observed_at": latest.get("date"), "updated_at": latest.get("date"),
                       "classification": "Official curated event metadata", "detail": f"Open EONET event · category: {', '.join(categories)}"})
    state.update(status="online", last_success=utc_iso(), records=len(events), latency_ms=round((time.time()-started)*1000))
    return events, state

def fetch_usgs():
    url = "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_week.geojson"
    started = time.time(); state = source_state("usgs", "USGS Earthquake Hazards", "https://earthquake.usgs.gov/earthquakes/feed/"); events = []
    payload = get_json(url)
    for feature in payload.get("features", []):
        coordinates = (feature.get("geometry") or {}).get("coordinates") or []; props = feature.get("properties") or {}
        if len(coordinates) < 3: continue
        magnitude = props.get("mag")
        events.append({"id": f"USGS:{feature.get('id')}", "lat": coordinates[1], "lon": coordinates[0], "type": "earthquake",
                       "name": f"Earthquake M{magnitude if magnitude is not None else '—'}", "source": "USGS", "source_url": props.get("url") or url,
                       "observed_at": utc_iso(props["time"]/1000) if props.get("time") else None,
                       "updated_at": utc_iso(props["updated"]/1000) if props.get("updated") else None,
                       "classification": "Instrumental earthquake event", "magnitude": magnitude, "depth_km": coordinates[2],
                       "tsunami": bool(props.get("tsunami")), "status": props.get("status"), "detail": props.get("place") or "Location not supplied"})
    state.update(status="online", last_success=utc_iso(), records=len(events), latency_ms=round((time.time()-started)*1000))
    return events, state

def fetch_firms():
    key = os.environ.get("NASA_FIRMS_MAP_KEY", "").strip()
    earthdata_token = os.environ.get("NASA_EARTHDATA_TOKEN", "").strip()
    state = source_state("firms", "NASA FIRMS", "https://firms.modaps.eosdis.nasa.gov/")
    if not key and not earthdata_token:
        state.update(status="not_configured", message="NASA FIRMS MAP_KEY or Earthdata token required; no thermal detections published")
        return [], state
    if key:
        feeds = [("NOAA-20", f"https://firms.modaps.eosdis.nasa.gov/api/area/csv/{key}/VIIRS_NOAA20_NRT/world/1"),
                 ("NOAA-21", f"https://firms.modaps.eosdis.nasa.gov/api/area/csv/{key}/VIIRS_NOAA21_NRT/world/1")]
        access_method = "FIRMS area API · NOAA-20 + NOAA-21 VIIRS NRT · MAP_KEY"
        headers = {"User-Agent": USER_AGENT}
    else:
        feeds = [("NOAA-20", "https://firms.modaps.eosdis.nasa.gov/data/active_fire/noaa-20-viirs-c2/csv/J1_VIIRS_C2_Global_24h.csv"),
                 ("NOAA-21", "https://firms.modaps.eosdis.nasa.gov/data/active_fire/noaa-21-viirs-c2/csv/J2_VIIRS_C2_Global_24h.csv")]
        access_method = "FIRMS Collection 2 Global_24h · NOAA-20 + NOAA-21 VIIRS · Earthdata authentication"
        headers = {"User-Agent": USER_AGENT, "Authorization": f"Bearer {earthdata_token}"}
    started = time.time()
    cells = {}
    for sensor_label, url in feeds:
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=60) as response: text = response.read().decode("utf-8", errors="replace")
        for row in csv.DictReader(io.StringIO(text)):
            try: lat, lon = float(row["latitude"]), float(row["longitude"])
            except (KeyError, TypeError, ValueError): continue
            hhmm = (row.get("acq_time") or "0000").zfill(4); acquired = f"{row.get('acq_date','')}T{hhmm[:2]}:{hhmm[2:]}:00Z"
            cell_key = (round(lat * 2) / 2, round(lon * 2) / 2)
            cell = cells.setdefault(cell_key, {"count": 0, "lat_sum": 0.0, "lon_sum": 0.0, "frp_sum": 0.0,
                                              "latest": acquired, "satellites": set(), "daynight": set(),
                                              "confidence": {"low":0,"nominal":0,"high":0,"unknown":0}})
            cell["count"] += 1; cell["lat_sum"] += lat; cell["lon_sum"] += lon; cell["latest"] = max(cell["latest"], acquired)
            try: cell["frp_sum"] += float(row.get("frp") or 0)
            except ValueError: pass
            cell["satellites"].add(sensor_label)
            if row.get("daynight"): cell["daynight"].add(row["daynight"])
            confidence={"l":"low","n":"nominal","h":"high"}.get((row.get("confidence") or "").lower(),"unknown")
            cell["confidence"][confidence]+=1
    events = []
    for (cell_lat, cell_lon), cell in cells.items():
        count = cell["count"]
        events.append({"id": f"FIRMS:CELL:{cell_lat}:{cell_lon}:{cell['latest']}", "lat": round(cell["lat_sum"]/count,5),
                       "lon": round(cell["lon_sum"]/count,5), "type": "thermal_detection",
                       "name": f"VIIRS thermal-detection cluster · {count:,}", "source": "NASA FIRMS",
                       "source_url": "https://firms.modaps.eosdis.nasa.gov/map/", "observed_at": cell["latest"], "updated_at": cell["latest"],
                       "classification": "0.5° spatial aggregation of satellite thermal anomalies; not confirmed wildfires",
                       "detection_count": count, "frp": round(cell["frp_sum"],2), "satellite": ", ".join(sorted(cell["satellites"])),
                       "instrument": "VIIRS (nominal 375 m at nadir)", "daynight": "/".join(sorted(cell["daynight"])),
                       "confidence_counts": cell["confidence"],
                       "detail": f"{count:,} satellite observations aggregated within one 0.5° display cell; not unique fire incidents"})
    state.update(status="online", last_success=utc_iso(), records=sum(c["count"] for c in cells.values()),
                 published_features=len(events), latency_ms=round((time.time()-started)*1000), message=access_method,
                 dataset="VIIRS Collection 2 near-real-time active fire / thermal anomalies", sensors=["NOAA-20","NOAA-21"],
                 spatial_resolution="nominal 375 m pixel at nadir; displayed as 0.5° aggregate cells", unit="satellite observations",
                 transformation="Counts and FRP summed by 0.5° display cell; acquisition timestamps preserved",
                 limitations="Clouds and orbital sampling can hide activity; hotspots may include volcanoes, gas flares or other heat sources")
    return events, state

def fetch_gdacs():
    url = "https://www.gdacs.org/xml/rss.xml"; started=time.time()
    state=source_state("gdacs","GDACS Humanitarian Alerts","https://www.gdacs.org/"); events=[]
    req=urllib.request.Request(url,headers={"User-Agent":USER_AGENT})
    with urllib.request.urlopen(req,timeout=35) as response: raw=response.read().decode("utf-8-sig")
    root=ET.fromstring(raw); ns={"gdacs":"http://www.gdacs.org","georss":"http://www.georss.org/georss"}
    def text(item,path,default=None):
        node=item.find(path,ns); return (node.text or "").strip() if node is not None else default
    type_map={"EQ":"earthquake","TC":"storm","FL":"flood","VO":"volcano","WF":"wildfire_event","DR":"drought"}
    for item in root.findall("./channel/item"):
        point=(text(item,"georss:point","") or "").split()
        if len(point)!=2: continue
        try: lat,lon=float(point[0]),float(point[1])
        except ValueError: continue
        eventtype=text(item,"gdacs:eventtype",""); alert=text(item,"gdacs:alertlevel","Green")
        bbox=[]
        try: bbox=[float(v) for v in (text(item,"gdacs:bbox","") or "").split()]
        except ValueError: bbox=[]
        events.append({"id":f"GDACS:{eventtype}:{text(item,'gdacs:eventid','')}","lat":lat,"lon":lon,"type":"impact_alert",
            "hazard_type":type_map.get(eventtype,eventtype.lower()),"event_type_code":eventtype,"name":text(item,"title","GDACS event"),
            "source":"GDACS","source_url":text(item,"link",url),"cap_url":text(item,"gdacs:cap"),
            "observed_at":parsedate_to_datetime(text(item,"gdacs:fromdate")).astimezone(timezone.utc).isoformat() if text(item,"gdacs:fromdate") else None,
            "updated_at":parsedate_to_datetime(text(item,"gdacs:datemodified")).astimezone(timezone.utc).isoformat() if text(item,"gdacs:datemodified") else None,
            "classification":"Official humanitarian impact alert","alert_level":alert,"alert_score":text(item,"gdacs:alertscore"),
            "severity":text(item,"gdacs:severity"),"population_exposure":text(item,"gdacs:population"),
            "country":text(item,"gdacs:country"),"iso3":text(item,"gdacs:iso3"),"glide":text(item,"gdacs:glide"),
            "bbox":bbox,"detail":text(item,"description","")})
    state.update(status="online",last_success=utc_iso(),records=len(events),latency_ms=round((time.time()-started)*1000),message="Official RSS/CAP event feed")
    return events,state

def fetch_wms_state(source_id,label,url,required_layers):
    started=time.time(); state=source_state(source_id,label,url)
    capabilities=url+"?SERVICE=WMS&REQUEST=GetCapabilities"
    req=urllib.request.Request(capabilities,headers={"User-Agent":USER_AGENT})
    with urllib.request.urlopen(req,timeout=35) as response: raw=response.read()
    root=ET.fromstring(raw); names={node.text.strip() for node in root.iter() if node.tag.split('}')[-1]=="Name" and node.text}
    missing=[layer for layer in required_layers if layer not in names]
    if missing: raise RuntimeError("Required WMS layers missing: "+", ".join(missing))
    state.update(status="online",last_success=utc_iso(),records=len(required_layers),latency_ms=round((time.time()-started)*1000),
                 message="OGC WMS capabilities verified · "+", ".join(required_layers), dataset="OGC WMS operational layers",
                 unit="raster map layers", transformation="Rendered by the official Copernicus WMS; no local rescaling")
    return [],state

def fetch_gwis():
    return fetch_wms_state("gwis","Copernicus GWIS WMS","https://maps.effis.emergency.copernicus.eu/gwis",["ecmwf.fwi","nrt.ba.week"])

def fetch_effis():
    return fetch_wms_state("effis","Copernicus EFFIS WMS","https://maps.effis.emergency.copernicus.eu/effis",["effis.nrt.ba.poly","modis.ba.week"])

def haversine(a,b):
    p1,p2=math.radians(a["lat"]),math.radians(b["lat"]); dp=p2-p1; dl=math.radians(b["lon"]-a["lon"])
    return 6371*2*math.asin(math.sqrt(math.sin(dp/2)**2+math.cos(p1)*math.cos(p2)*math.sin(dl/2)**2))

def link_related(events):
    usgs=[e for e in events if e["id"].startswith("USGS:")]; gdacs=[e for e in events if e["id"].startswith("GDACS:EQ:")]
    for g in gdacs:
        if not g.get("observed_at"): continue
        gt=datetime.fromisoformat(g["observed_at"].replace("Z","+00:00"))
        candidates=[]
        for u in usgs:
            if not u.get("observed_at"): continue
            ut=datetime.fromisoformat(u["observed_at"].replace("Z","+00:00"))
            if abs((ut-gt).total_seconds())<=12*3600 and haversine(g,u)<=300: candidates.append((haversine(g,u),u))
        if candidates:
            _,u=min(candidates,key=lambda x:x[0]); g["related_event_ids"]=[u["id"]]; u.setdefault("related_event_ids",[]).append(g["id"])

def failed_state(source_id, label, url, error):
    state = source_state(source_id, label, url); state.update(status="failed", message=str(error)[:180]); return state

def update_disaster_cache():
    with UPDATE_LOCK:
        events, sources, online = [], [], set()
        feeds = [("eonet","NASA EONET","https://eonet.gsfc.nasa.gov/",fetch_eonet),
                 ("usgs","USGS Earthquake Hazards","https://earthquake.usgs.gov/earthquakes/feed/",fetch_usgs),
                 ("firms","NASA FIRMS","https://firms.modaps.eosdis.nasa.gov/",fetch_firms),
                 ("gdacs","GDACS Humanitarian Alerts","https://www.gdacs.org/",fetch_gdacs),
                 ("gwis","Copernicus GWIS WMS","https://maps.effis.emergency.copernicus.eu/gwis",fetch_gwis),
                 ("effis","Copernicus EFFIS WMS","https://maps.effis.emergency.copernicus.eu/effis",fetch_effis)]
        for source_id, label, url, fetcher in feeds:
            try:
                rows, state = fetcher(); events.extend(rows); sources.append(state)
                if state["status"] == "online": online.add(source_id)
            except Exception as error: sources.append(failed_state(source_id,label,url,error))
        if not {"eonet","usgs","firms","gdacs","gwis","effis"}.issubset(online): raise RuntimeError("Release gate failed: all six official source services must be online; verified cache preserved")
        link_related(events)
        now = time.time(); payload = {"schema":"global-disaster-monitor-5.2","release":"5.2.0","generated_at":utc_iso(now),"timestamp":now,
            "classification":"Near-real-time official and satellite event evidence","events":events,"sources":sources,
            "method_note":"Hazard detections, curated events and humanitarian impact alerts remain separate. Linked records are not merged or double-count corrected. Event counts are source records, not casualties or severity. Missing feeds are not interpreted as zero."}
        temporary = f"{CACHE_FILE}.tmp"
        with open(temporary,"w",encoding="utf-8") as handle: json.dump(payload,handle,ensure_ascii=False,separators=(",",":"))
        os.replace(temporary,CACHE_FILE); os.chmod(CACHE_FILE,0o640); return payload

def load_cache():
    if not os.path.exists(CACHE_FILE): return update_disaster_cache()
    with open(CACHE_FILE,encoding="utf-8") as handle: return json.load(handle)

def background_scheduler():
    while True:
        try:
            if not os.path.exists(CACHE_FILE) or time.time()-os.path.getmtime(CACHE_FILE)>CACHE_DURATION: update_disaster_cache()
        except Exception as error: app.logger.error("Scheduled refresh failed: %s",error)
        time.sleep(300)

threading.Thread(target=background_scheduler,daemon=True).start()

@app.get("/")
def index():
    with open("index.html",encoding="utf-8") as handle: return handle.read()

@app.post("/api/refresh")
def manual_refresh():
    if UPDATE_LOCK.locked(): return jsonify({"status":"busy"}),409
    try:
        payload=update_disaster_cache(); return jsonify({"status":"success","generated_at":payload["generated_at"],"event_count":len(payload["events"]),"sources":payload["sources"]})
    except Exception as error:
        app.logger.exception("Manual refresh failed"); return jsonify({"status":"degraded","message":str(error),"cached":os.path.exists(CACHE_FILE)}),502

@app.get("/api/anomalies")
def get_anomalies():
    continent=request.args.get("continent","Europe"); data=load_cache()
    bounds={"Europe":(34,72,-25,45),"NorthAmerica":(15,72,-170,-50),"SouthAmerica":(-56,13,-82,-34),"Asia":(-10,80,26,180),"Africa":(-35,37,-18,52),"Global":(-90,90,-180,180)}
    min_lat,max_lat,min_lon,max_lon=bounds.get(continent,bounds["Europe"])
    events=[row for row in data.get("events",[]) if min_lat<=row.get("lat",999)<=max_lat and min_lon<=row.get("lon",999)<=max_lon]
    return jsonify({"schema":data.get("schema"),"release":data.get("release"),"events":events,"last_update":data.get("timestamp"),"generated_at":data.get("generated_at"),"sources":data.get("sources",[]),"method_note":data.get("method_note")})

@app.get("/api/health")
def health():
    data=load_cache(); return jsonify({"status":"ok","generated_at":data.get("generated_at"),"events":len(data.get("events",[])),"sources":data.get("sources",[])})

@app.get("/api/evidence")
def evidence():
    data=load_cache(); digest=hashlib.sha256(open(CACHE_FILE,"rb").read()).hexdigest()
    return jsonify({"schema":"global-disaster-evidence-1.0","release":data.get("release"),"generated_at":data.get("generated_at"),
        "artifact":{"name":"nasa_multidata_cache.json","sha256":digest},"sources":data.get("sources"),
        "classes":[{"id":"hazard_detection","examples":["USGS earthquake","FIRMS NOAA-20/21 VIIRS thermal anomaly"]},
                   {"id":"curated_event","examples":["NASA EONET open event"]},
                   {"id":"environmental_condition","examples":["GWIS Fire Weather Index"]},
                   {"id":"mapped_impact_extent","examples":["GWIS burned area","EFFIS fire perimeter"]},
                   {"id":"impact_alert","examples":["GDACS humanitarian alert","GDACS CAP"]}],
        "principles":["No composite disaster score","No thermal detection equals confirmed wildfire","Fire Weather Index describes meteorological danger, not ignition","Mapped burned area does not equal an active flame front","No missing feed equals zero","Hazard and impact remain separate","Cross-source links preserve original records"]})

@app.get("/api/export.geojson")
def export_geojson():
    data=load_cache(); features=[]
    for event in data.get("events",[]):
        props={k:v for k,v in event.items() if k not in {"lat","lon"}}
        features.append({"type":"Feature","id":event.get("id"),"geometry":{"type":"Point","coordinates":[event["lon"],event["lat"]]},"properties":props})
    return jsonify({"type":"FeatureCollection","features":features,"generated_at":data.get("generated_at"),"release":data.get("release")})

@app.get("/api/event/<path:event_id>.json")
def event_json(event_id):
    event=next((e for e in load_cache().get("events",[]) if e.get("id")==event_id),None)
    if not event: abort(404)
    return jsonify(event)

@app.get("/api/country/<iso3>.json")
def country_brief(iso3):
    rows=[e for e in load_cache().get("events",[]) if e.get("iso3")==iso3.upper()]
    if not rows: abort(404)
    levels={"Green":1,"Orange":2,"Red":3}; highest=max(rows,key=lambda e:levels.get(e.get("alert_level"),0)).get("alert_level")
    return jsonify({"iso3":iso3.upper(),"country":rows[0].get("country"),"gdacs_alerts":len(rows),"highest_alert_level":highest,
                    "events":rows,"interpretation":"GDACS situation brief only; absence of a GDACS alert is not absence of hazard or impact"})

@app.get("/api/release")
def release():
    return jsonify({"release":"5.2.0","released_at":load_cache().get("generated_at"),"title":"Global Command & Disaster Monitor",
                    "author":"Sebastien Spiess","doi":"10.5281/zenodo.22165392","doi_status":"published",
                    "archive_url":"https://zenodo.org/records/22165392","url":"https://sebastienspiess.ch/monitor/"})

@app.get("/api/changelog")
def changelog():
    return jsonify({"current":"5.2.0","changes":[
        {"version":"5.2.0","date":"2026-08-29","changes":["Replaced Suomi-NPP-only feed with NOAA-20 and NOAA-21 VIIRS Collection 2 observations","Added FIRMS confidence-count metadata","Corrected evidence-time filtering semantics","Made counters independent of layer visibility and defined their units","Added official WMS legends and quantitative FWI classes"]},
        {"version":"5.1.0","date":"2026-08-29","changes":["Copernicus GWIS Fire Weather Index overlay","GWIS seven-day burned-area overlay","EFFIS European fire-perimeter overlay","EONET fire events reclassified as an optional open-event archive","Fire danger, thermal anomaly and burned-area semantics separated"]},
        {"version":"5.0.0","date":"2026-08-29","changes":["GDACS humanitarian impact alerts and CAP links","Operational seven-day default","Hazard/impact separation","Cross-source earthquake linkage","Country situation briefs","Evidence registry, GeoJSON and event exports","Methods and reproducibility statement"]},
        {"version":"4.1.0","date":"2026-08-29","changes":["NASA FIRMS authenticated Global_24h product","Exact UTC temporal filters","0.5-degree transparent aggregation","USGS seven-day feed"]},
        {"version":"4.0.0","date":"2026-08-29","changes":["Removed synthetic radiation and weather records","Per-source health","Production WSGI service and release gate"]}]})

@app.get("/api/citation.bib")
def citation():
    return Response("""@software{SpiessDisasterMonitor2026,\n  author={Spiess, Sebastien},\n  title={Global Command and Disaster Monitor},\n  year={2026},\n  version={5.2.0},\n  doi={10.5281/zenodo.22165392},\n  url={https://zenodo.org/records/22165392}\n}\n""",mimetype="application/x-bibtex")

@app.get("/methods/")
def methods():
    with open("methods.html",encoding="utf-8") as handle: return handle.read()

if __name__ == "__main__": app.run(host="127.0.0.1",port=5000)
