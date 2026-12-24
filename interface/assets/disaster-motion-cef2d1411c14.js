(()=>{
'use strict'
const $=i=>document.getElementById(i),q=new URLSearchParams(location.search),de=(q.get('lang')||q.get('read')||navigator.language).startsWith('de'),t=(a,b)=>de?a:b,lang=t('de','en'),locale=t('de-CH','en-GB'),url='?lang='+lang
document.documentElement.lang=lang
document.querySelectorAll('[data-de]').forEach(n=>n.textContent=n.dataset[lang])
$('home').href=t('/de/','/');$('orbit').href+=url;$(lang).setAttribute('aria-current','page')
if(!$('reg')){$('other').href='/monitor/'+url;$('other').textContent='Disaster Monitor';$('paperDE').hidden=!de;$('paperEN').hidden=de;document.title=t('Methodik','Methods')+' · Disaster Monitor';return}
$('methods').href+=url;$('other').href+=url
const escape=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),link=(v,l)=>/^https:\/\//i.test(v)?'<a rel="noopener noreferrer" target="_blank" href="'+escape(v)+'">'+escape(l)+' ↗</a>':'',fmt=new Intl.DateTimeFormat(locale,{timeZone:'UTC',day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}),date=v=>v!=null&&Number.isFinite(+new Date(v))?fmt.format(new Date(v)):'—',num=n=>n==null?'—':Number(n).toLocaleString(locale),put=(id,v)=>$(id).textContent=v,html=(id,v)=>$(id).innerHTML=v
const regions={Europe:[t('Europa','Europe'),50,12],Global:[t('Weltweit','Global'),22,0],NorthAmerica:[t('Nordamerika','North America'),46,-104],SouthAmerica:[t('Südamerika','South America'),-16,-58],Asia:[t('Asien','Asia'),37,101],Africa:[t('Afrika','Africa'),2,18],Oceania:[t('Ozeanien','Oceania'),-14,168]}
const types={earthquake:[t('Erdbeben','Earthquakes'),'#ffb666','usgs'],impact_alert:[t('Warnmeldungen','Alerts'),'#85f4da','gdacs'],thermal_detection:[t('Wärmesignale','Heat detections'),'#ff8798','firms'],wildfire_event:[t('Vegetationsbrände','Wildfires'),'#ff7647'],flood:[t('Hochwasser','Floods'),'#74cbff'],storm:[t('Stürme','Storms'),'#fff198'],volcano:[t('Vulkane','Volcanoes'),'#c4a2ff']}
const names=Object.keys(types),opts=(id,obj)=>html(id,Object.entries(obj).map(([k,v])=>'<option value="'+escape(k)+'">'+escape(v[0])+'</option>').join(''))
opts('reg',regions)
if(Object.hasOwn(regions,q.get('region')))$('reg').value=q.get('region')
if(['24','168','all'].includes(q.get('hours')))$('hours').value=q.get('hours')
let data,entries=[],shown=[],filtered=[],selected,alerts=[],page=0,bin=-1,bins=[],start,step,params,off=new Set(),geo=[],land=[],lat=50,lon=12,zoom=1,flat=false,spots=[],pending=false
const codes={
  "GNQ": "GQ",
  "Svalbard & Jan Mayen": "SJ",
  "Slovenia": "SI",
  "SAU": "SA",
  "DOM": "DO",
  "MEX": "MX",
  "Bosnia & Herzegovina": "BA",
  "CYM": "KY",
  "Tunisia": "TN",
  "JEY": "JE",
  "CUB": "CU",
  "Thailand": "TH",
  "Peru": "PE",
  "SOM": "SO",
  "Mozambique": "MZ",
  "Venezuela": "VE",
  "COK": "CK",
  "MDA": "MD",
  "Vietnam": "VN",
  "Ecuador": "EC",
  "Niger": "NE",
  "SPM": "PM",
  "Congo": "CG",
  "Cameroon": "CM",
  "Anguilla": "AI",
  "KHM": "KH",
  "Antigua & Barbuda": "AG",
  "CAN": "CA",
  "Northern Mariana Islands": "MP",
  "GIN": "GN",
  "BOL": "BO",
  "Algeria": "DZ",
  "VEN": "VE",
  "ERI": "ER",
  "Brunei": "BN",
  "ASM": "AS",
  "SHN": "SH",
  "Dominica": "DM",
  "Georgia": "GE",
  "Faroe Islands": "FO",
  "STP": "ST",
  "Mexico": "MX",
  "Guyana": "GY",
  "MYS": "MY",
  "Kosovo": "XK",
  "Benin": "BJ",
  "BES": "BQ",
  "DMA": "DM",
  "KNA": "KN",
  "Albania": "AL",
  "Taiwan": "TW",
  "ZMB": "ZM",
  "Syria": "SY",
  "U.S. Outlying Islands": "UM",
  "Liechtenstein": "LI",
  "TKM": "TM",
  "New Caledonia": "NC",
  "Nigeria": "NG",
  "Sweden": "SE",
  "United Arab Emirates": "AE",
  "Jersey": "JE",
  "Azerbaijan": "AZ",
  "SMR": "SM",
  "OMN": "OM",
  "Australia": "AU",
  "Türkiye": "TR",
  "United States": "US",
  "MCO": "MC",
  "Eritrea": "ER",
  "Denmark": "DK",
  "NOR": "NO",
  "Bahamas": "BS",
  "GRD": "GD",
  "TJK": "TJ",
  "Sint Maarten": "SX",
  "GGY": "GG",
  "SVK": "SK",
  "Solomon Islands": "SB",
  "BMU": "BM",
  "Cyprus": "CY",
  "CCK": "CC",
  "MAC": "MO",
  "Guinea": "GN",
  "United Kingdom": "GB",
  "TGO": "TG",
  "American Samoa": "AS",
  "AUS": "AU",
  "PCN": "PN",
  "COD": "CD",
  "Falkland Islands": "FK",
  "HTI": "HT",
  "Singapore": "SG",
  "JPN": "JP",
  "French Polynesia": "PF",
  "Andorra": "AD",
  "IMN": "IM",
  "Mauritius": "MU",
  "British Indian Ocean Territory": "IO",
  "Costa Rica": "CR",
  "French Guiana": "GF",
  "HUN": "HU",
  "Equatorial Guinea": "GQ",
  "China": "CN",
  "CUW": "CW",
  "MNP": "MP",
  "LBY": "LY",
  "TUN": "TN",
  "Bolivia": "BO",
  "MTQ": "MQ",
  "CZE": "CZ",
  "Netherlands": "NL",
  "CMR": "CM",
  "Zambia": "ZM",
  "ZAF": "ZA",
  "Greece": "GR",
  "COM": "KM",
  "St. Martin": "MF",
  "HKG": "HK",
  "Moldova": "MD",
  "Turkmenistan": "TM",
  "PRK": "KP",
  "Colombia": "CO",
  "Mayotte": "YT",
  "Panama": "PA",
  "Cayman Islands": "KY",
  "India": "IN",
  "BGD": "BD",
  "Spain": "ES",
  "KOR": "KR",
  "North Korea": "KP",
  "Hungary": "HU",
  "CHL": "CL",
  "PSE": "PS",
  "TUR": "TR",
  "ARM": "AM",
  "MHL": "MH",
  "Cocos (Keeling) Islands": "CC",
  "Trinidad & Tobago": "TT",
  "BHR": "BH",
  "Botswana": "BW",
  "Somalia": "SO",
  "Gabon": "GA",
  "COG": "CG",
  "Slovakia": "SK",
  "Guadeloupe": "GP",
  "Egypt": "EG",
  "Turks & Caicos Islands": "TC",
  "Liberia": "LR",
  "Lebanon": "LB",
  "Chad": "TD",
  "ESP": "ES",
  "Lithuania": "LT",
  "Honduras": "HN",
  "BFA": "BF",
  "VCT": "VC",
  "GRL": "GL",
  "LKA": "LK",
  "Montserrat": "MS",
  "Gambia": "GM",
  "Nauru": "NR",
  "St Helena, Ascension, Tristan da Cunha": "SH",
  "Argentina": "AR",
  "AUT": "AT",
  "GRC": "GR",
  "SLE": "SL",
  "Rwanda": "RW",
  "THA": "TH",
  "Russia": "RU",
  "BLR": "BY",
  "BEN": "BJ",
  "Finland": "FI",
  "NIC": "NI",
  "ISR": "IL",
  "Guernsey": "GG",
  "Mongolia": "MN",
  "Jamaica": "JM",
  "Cambodia": "KH",
  "TZA": "TZ",
  "Malaysia": "MY",
  "Ethiopia": "ET",
  "SVN": "SI",
  "Cabo Verde": "CV",
  "GTM": "GT",
  "SWE": "SE",
  "Qatar": "QA",
  "UMI": "UM",
  "Jordan": "JO",
  "Indonesia": "ID",
  "Fiji": "FJ",
  "SJM": "SJ",
  "Uganda": "UG",
  "LBR": "LR",
  "Pakistan": "PK",
  "ABW": "AW",
  "TUV": "TV",
  "GUF": "GF",
  "Vatican City": "VA",
  "FRO": "FO",
  "São Tomé & Príncipe": "ST",
  "Palau": "PW",
  "Bhutan": "BT",
  "Djibouti": "DJ",
  "Oman": "OM",
  "Congo (DRC)": "CD",
  "GUM": "GU",
  "St. Lucia": "LC",
  "LSO": "LS",
  "Isle of Man": "IM",
  "ITA": "IT",
  "SUR": "SR",
  "Haiti": "HT",
  "Namibia": "NA",
  "Tajikistan": "TJ",
  "BGR": "BG",
  "IRL": "IE",
  "DJI": "DJ",
  "SWZ": "SZ",
  "NIU": "NU",
  "Belgium": "BE",
  "DNK": "DK",
  "Bonaire, Sint Eustatius and Saba": "BQ",
  "Cuba": "CU",
  "Japan": "JP",
  "Gibraltar": "GI",
  "NLD": "NL",
  "Luxembourg": "LU",
  "St. Pierre & Miquelon": "PM",
  "POL": "PL",
  "LUX": "LU",
  "Latvia": "LV",
  "MYT": "YT",
  "MDG": "MG",
  "Laos": "LA",
  "Lesotho": "LS",
  "SLV": "SV",
  "CRI": "CR",
  "BRN": "BN",
  "PYF": "PF",
  "ATG": "AG",
  "MAF": "MF",
  "NAM": "NA",
  "LBN": "LB",
  "BHS": "BS",
  "Togo": "TG",
  "Grenada": "GD",
  "Myanmar": "MM",
  "EST": "EE",
  "MOZ": "MZ",
  "NFK": "NF",
  "Yemen": "YE",
  "Belize": "BZ",
  "XKK": "XK",
  "Iran": "IR",
  "Central African Republic": "CF",
  "Serbia": "RS",
  "Vanuatu": "VU",
  "CPV": "CV",
  "Pitcairn Islands": "PN",
  "Guatemala": "GT",
  "MSR": "MS",
  "Chile": "CL",
  "U.S. Virgin Islands": "VI",
  "SSD": "SS",
  "British Virgin Islands": "VG",
  "LVA": "LV",
  "MAR": "MA",
  "Israel": "IL",
  "Norfolk Island": "NF",
  "Hong Kong SAR": "HK",
  "Brazil": "BR",
  "NER": "NE",
  "ARE": "AE",
  "Nicaragua": "NI",
  "BWA": "BW",
  "PAK": "PK",
  "LAO": "LA",
  "FJI": "FJ",
  "Marshall Islands": "MH",
  "BTN": "BT",
  "Cook Islands": "CK",
  "SYC": "SC",
  "Austria": "AT",
  "SLB": "SB",
  "NZL": "NZ",
  "EGY": "EG",
  "AIA": "AI",
  "Norway": "NO",
  "Uruguay": "UY",
  "BLM": "BL",
  "MKD": "MK",
  "CAF": "CF",
  "SYR": "SY",
  "MMR": "MM",
  "DZA": "DZ",
  "Philippines": "PH",
  "Angola": "AO",
  "Ghana": "GH",
  "GIB": "GI",
  "PAN": "PA",
  "New Zealand": "NZ",
  "Tonga": "TO",
  "TWN": "TW",
  "Timor-Leste": "TL",
  "NGA": "NG",
  "GUY": "GY",
  "KWT": "KW",
  "SRB": "RS",
  "San Marino": "SM",
  "Eswatini": "SZ",
  "VUT": "VU",
  "RUS": "RU",
  "Bermuda": "BM",
  "Armenia": "AM",
  "MWI": "MW",
  "Tokelau": "TK",
  "Samoa": "WS",
  "MNG": "MN",
  "IND": "IN",
  "PHL": "PH",
  "Guinea-Bissau": "GW",
  "TON": "TO",
  "Iceland": "IS",
  "VIR": "VI",
  "Paraguay": "PY",
  "LTU": "LT",
  "Puerto Rico": "PR",
  "KGZ": "KG",
  "Curaçao": "CW",
  "MUS": "MU",
  "Sierra Leone": "SL",
  "Tanzania": "TZ",
  "ISL": "IS",
  "Kiribati": "KI",
  "IRQ": "IQ",
  "PER": "PE",
  "ETH": "ET",
  "Monaco": "MC",
  "BLZ": "BZ",
  "COL": "CO",
  "Papua New Guinea": "PG",
  "NCL": "NC",
  "Burundi": "BI",
  "NRU": "NR",
  "St. Barthélemy": "BL",
  "HND": "HN",
  "Burkina Faso": "BF",
  "GHA": "GH",
  "FRA": "FR",
  "Palestinian Authority": "PS",
  "KIR": "KI",
  "SXM": "SX",
  "PLW": "PW",
  "FIN": "FI",
  "Romania": "RO",
  "FSM": "FM",
  "AGO": "AO",
  "MLT": "MT",
  "Nepal": "NP",
  "TKL": "TK",
  "BEL": "BE",
  "Mali": "ML",
  "ZWE": "ZW",
  "Afghanistan": "AF",
  "CHE": "CH",
  "IRN": "IR",
  "BRA": "BR",
  "AFG": "AF",
  "Mauritania": "MR",
  "Bulgaria": "BG",
  "Libya": "LY",
  "GEO": "GE",
  "Bahrain": "BH",
  "Macao SAR": "MO",
  "South Sudan": "SS",
  "South Africa": "ZA",
  "Uzbekistan": "UZ",
  "TTO": "TT",
  "St. Kitts & Nevis": "KN",
  "GAB": "GA",
  "ALA": "AX",
  "Belarus": "BY",
  "Sri Lanka": "LK",
  "Korea": "KR",
  "BIH": "BA",
  "TCA": "TC",
  "FLK": "FK",
  "Barbados": "BB",
  "CHN": "CN",
  "Switzerland": "CH",
  "IDN": "ID",
  "Martinique": "MQ",
  "QAT": "QA",
  "Tuvalu": "TV",
  "IOT": "IO",
  "GMB": "GM",
  "Malta": "MT",
  "Czechia": "CZ",
  "VAT": "VA",
  "PRT": "PT",
  "Niue": "NU",
  "Senegal": "SN",
  "PRI": "PR",
  "SGP": "SG",
  "PRY": "PY",
  "Portugal": "PT",
  "ALB": "AL",
  "WLF": "WF",
  "Bangladesh": "BD",
  "ARG": "AR",
  "Dominican Republic": "DO",
  "MRT": "MR",
  "UGA": "UG",
  "MNE": "ME",
  "CIV": "CI",
  "KEN": "KE",
  "YEM": "YE",
  "Suriname": "SR",
  "LCA": "LC",
  "Zimbabwe": "ZW",
  "Greenland": "GL",
  "Comoros": "KM",
  "Kuwait": "KW",
  "CXR": "CX",
  "UZB": "UZ",
  "Morocco": "MA",
  "ECU": "EC",
  "JAM": "JM",
  "Åland Islands": "AX",
  "GBR": "GB",
  "Wallis & Futuna": "WF",
  "Sudan": "SD",
  "URY": "UY",
  "SDN": "SD",
  "VGB": "VG",
  "NPL": "NP",
  "St. Vincent & Grenadines": "VC",
  "UKR": "UA",
  "AND": "AD",
  "Côte d’Ivoire": "CI",
  "BRB": "BB",
  "USA": "US",
  "SEN": "SN",
  "Christmas Island": "CX",
  "Seychelles": "SC",
  "Kenya": "KE",
  "Réunion": "RE",
  "Italy": "IT",
  "BDI": "BI",
  "Poland": "PL",
  "JOR": "JO",
  "Canada": "CA",
  "DEU": "DE",
  "GNB": "GW",
  "LIE": "LI",
  "REU": "RE",
  "ROU": "RO",
  "Croatia": "HR",
  "France": "FR",
  "WSM": "WS",
  "KAZ": "KZ",
  "Maldives": "MV",
  "Ukraine": "UA",
  "Guam": "GU",
  "PNG": "PG",
  "Montenegro": "ME",
  "CYP": "CY",
  "Ireland": "IE",
  "Micronesia": "FM",
  "Estonia": "EE",
  "Madagascar": "MG",
  "TCD": "TD",
  "North Macedonia": "MK",
  "RWA": "RW",
  "VNM": "VN",
  "TLS": "TL",
  "Kyrgyzstan": "KG",
  "Aruba": "AW",
  "Iraq": "IQ",
  "El Salvador": "SV",
  "HRV": "HR",
  "MDV": "MV",
  "AZE": "AZ",
  "Saudi Arabia": "SA",
  "Germany": "DE",
  "Kazakhstan": "KZ",
  "GLP": "GP",
  "Malawi": "MW",
  "MLI": "ML"
}
,countries=new Intl.DisplayNames([locale],{type:'region'}),area=e=>codes[e.iso3]?countries.of(codes[e.iso3]):e.country||e.iso3||'GDACS',hazard=e=>({FL:t('Hochwasser','Flood'),EQ:t('Erdbeben','Earthquake'),TC:t('Tropischer Wirbelsturm','Tropical cyclone'),WF:t('Vegetationsbrand','Wildfire'),DR:t('Dürre','Drought')})[e.event_type_code]||e.event_type_code
const locationName=e=>de?String(e.detail||coords(e)).replace(/([NSEW]+) of /g,(_,v)=>v.replaceAll('E','O')+' von ').replace(' region',''):e.detail||coords(e)
const thermal=e=>e.type==='thermal_detection',impact=e=>e.type==='impact_alert',when=e=>(impact(e)?e.updated_at:e.observed_at)||e.updated_at||e.observed_at,level=e=>({Green:t('Grün','Green'),Orange:'Orange',Red:t('Rot','Red')})[e.alert_level]||'—',rank=e=>['Green','Orange','Red'].indexOf(e.alert_level),fact=(k,v)=>'<div class="fact"><span>'+escape(k)+'</span><b>'+escape(v)+'</b></div>',coords=e=>Number(e.lat).toFixed(2)+'°, '+Number(e.lon).toFixed(2)+'°',title=e=>impact(e)?area(e)+' · '+level(e):thermal(e)?e.detection_count===1?t('Ein Wärmesignal','One heat detection'):t('Wärmesignale','Heat detections')+' · '+num(e.detection_count):e.type==='earthquake'?'M '+num(e.magnitude)+' · '+locationName(e):de?e.name.replace(/^Tropical Cyclone /,'Tropischer Wirbelsturm ').replace(/^Prescribed Fire /,'Kontrolliertes Feuer ').replace(/^Wildfire /,'Vegetationsbrand '):e.name,src=e=>types[e.type][2]||'eonet',feed=id=>data.sources.find(s=>s.id===id)
html('types',names.map(k=>'<label class="layer"><input type="checkbox" checked id="'+k+'"><span style="color:'+types[k][1]+'">●</span>'+types[k][0]+'<b id="n'+k+'"></b></label>').join(''))
names.forEach(k=>$(k).onchange=()=>{$(k).checked?off.delete(k):off.add(k);bin=-1;update()})
function details(){
 const e=selected
 for(const id of ['next','prev','locate'])$(id).disabled=!e
 if(!e){put('detail',t('Keine passenden Einträge. Ändern Sie die Filter oder prüfen Sie die Quellen.','No matching records. Adjust the filters or check the sources.'));return}
 let info=fact(impact(e)?t('Aktualisiert','Updated'):t('Beobachtet','Observed'),date(when(e))+' UTC')+fact(t('Position','Location'),coords(e))
 if(thermal(e))info+=(e.detection_count>1?fact(t('Erste Messung','First reading'),date(e.first_observed_at)):'')+fact('FRP · MW',num(e.frp_min)+(e.frp_min===e.frp_max?'':' – '+num(e.frp_max)))+fact('VIIRS',e.satellite)
 if(e.type==='earthquake')info+=fact(t('Tiefe','Depth'),num(e.depth_km)+' km')+(e.tsunami?'<p>'+t('USGS verweist auf Tsunami-Informationen. Das ist keine Warnung.','USGS flags tsunami information. This is not a warning.')+'</p>':'')
 if(impact(e))info+=fact(t('Warnstufe','Alert level'),level(e))+fact(t('Gefahr','Hazard'),hazard(e))
 html('detail','<p style="color:'+types[e.type][1]+'">'+src(e).toUpperCase()+'　/　'+types[e.type][0]+'</p><h3>'+escape(title(e))+'</h3>'+info+(impact(e)||thermal(e)?'<details><summary>'+t('Originalmeldung','Original record')+'</summary><p lang="en">'+escape(e.name)+'</p></details>':'')+'<p>'+link(String(e.source_url).replace(/^http:\/\/(?=(?:www\.gdacs\.org|volcano\.si\.edu|emergency\.copernicus\.eu)\/)/,'https://'),t('Quelle','Source'))+' '+link(e.cap_url,'CAP')+' <a href="/monitor/api/event/'+encodeURIComponent(e.id)+'.json?'+params+'">JSON</a></p>')
}
function list(){
 let max=Math.max(1,Math.ceil(filtered.length/7));page=Math.max(0,Math.min(page,max-1));put('total',num(filtered.length));put('page',(page+1)+' / '+max);$('back').disabled=!page;$('more').disabled=page+1>=max
 html('rows',filtered.slice(page*7,page*7+7).map((e,i)=>'<button class="record" aria-pressed="'+(e===selected)+'"><span><small style="color:'+types[e.type][1]+'">'+types[e.type][0]+'</small><br>'+escape(title(e))+'</span><time>'+date(when(e))+' UTC</time></button>').join('')||t('Keine Treffer','No matches'))
 Array.from($('rows').children).forEach((b,i)=>b.onclick=()=>{pick(filtered[page*7+i],true);$('panel').scrollIntoView({block:'center'});$('locate').focus({preventScroll:true})})
}
function pick(e,centre=false){
 $('note').hidden=true;selected=e;page=Math.max(0,Math.floor(filtered.indexOf(e)/7))
 if(e&&centre){lat=e.lat;lon=e.lon;renderTiles()}
 list();details();paint()
}
const strip=document.createElement('div'),spot=document.createElement('div')
strip.className='dm-film';strip.innerHTML='<div class="dm-row"><button id="dm-play" type="button"></button><button id="dm-speed" type="button" aria-label="'+t('Geschwindigkeit','Speed')+'">1×</button><button id="dm-all" type="button">'+t('Alle Zeiten','All times')+'</button></div><div id="dm-period"></div><input type="range" min="0" value="0" id="dm-scrub" aria-label="'+t('Zeitfenster wählen','Select interval')+'"><div id="dm-key"></div>'
$('earthBox').after(strip)
spot.id='dm-region';$('place').after(spot)
const scrub=$('dm-scrub'),play=$('dm-play'),speed=$('dm-speed')
let animation=null,pace=1
function pause(){
 clearInterval(animation);animation=null
 play.textContent=t('▶ Zeitraffer','▶ Play');play.setAttribute('aria-pressed','false')
}
function moveTo(i){
 if(!data||i>=bins.length)return
 bin=i;update()
}
function run(){
 if(pending||!data||!bins.some(Boolean))return
 if(bin<0||bin>=bins.length-1)moveTo(0)
 play.textContent=t('Ⅱ Pause','Ⅱ Pause');play.setAttribute('aria-pressed','true')
 animation=setInterval(()=>{moveTo(bin+1);if(bin===bins.length-1)pause()},1650/pace)
}
pause()
play.disabled=scrub.disabled=$('dm-all').disabled=true
play.onclick=()=>animation?pause():run()
speed.onclick=()=>{pace=pace===1?2:pace===2?0.5:1;speed.textContent=num(pace)+'×';speed.setAttribute('aria-label',t('Geschwindigkeit ','Speed ')+speed.textContent);if(animation){pause();run()}}
scrub.oninput=()=>{pause();moveTo(+scrub.value)}
$('dm-all').onclick=()=>{pause();moveTo(-1)}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
new IntersectionObserver(([e])=>{if(!e.isIntersecting)pause()}).observe(strip)
for(const name of ['pointerdown','keydown','input','click'])document.addEventListener(name,e=>{
 if(animation&&!strip.contains(e.target)&&e.target.closest('button,input,select,canvas,summary,a'))pause()
},true)
function regional(){
 const known=bins.reduce((s,a)=>s+a,0),i=bin>=0?bin:bins.length-1
 play.disabled=scrub.disabled=!known||pending;
 $('dm-all').disabled=bin<0||pending;
 scrub.max=bins.length-1;scrub.value=i
 const span=date(start+(bin<0?0:i)*step)+' – '+date(start+(i+1)*step)+' UTC'
 put('dm-period',span)
 scrub.setAttribute('aria-valuetext',bin<0?t('Alle Zeiten','All times'):span)
 put('dm-key',(bin<0?t('Gesamter Zeitraum','Full period'):(i+1)+' / '+bins.length)+' · '+num(filtered.length)+t(filtered.length===1?' Eintrag':' Einträge',filtered.length===1?' record':' records'))
 const items=filtered.filter(impact),highest=items.reduce((v,k)=>!v||rank(k)>rank(v)?k:v,null)
 const quake=filtered.filter(e=>e.type==='earthquake'&&Number.isFinite(e.magnitude)).reduce((p,k)=>!p||k.magnitude>p.magnitude?k:p,null)
 const cells=filtered.filter(thermal),heatSource=feed('firms'),hasHeat=!off.has('thermal_detection')&&heatSource?.records!=null&&(heatSource.data_retained||['online','stale'].includes(heatSource.status))
 const counts=names.map(k=>[k,filtered.filter(e=>e.type===k).length]).filter(v=>v[1])
 spot.innerHTML='<small>'+t('Aktuelle Auswahl','Current selection')+'</small><div class="dm-strip" aria-hidden="true">'+counts.map(([k,v])=>'<i style="flex:'+v+';background:'+types[k][1]+'"></i>').join('')+'</div>'+
  '<div class="dm-stats"><div><b>'+num(filtered.length)+'</b>'+t('Einträge','Records')+'</div><div><b>'+(hasHeat?num(cells.length):'—')+'</b>'+t('Wärmezellen','Heat cells')+'</div></div>'+
  (quake?'<button id="dm-quake"><small>'+t('Stärkstes erfasstes Beben','Largest recorded quake')+'</small><br>'+escape(title(quake))+' ↗</button>':'')+
  (highest?'<button id="dm-alert"><small>'+t('Höchste GDACS-Stufe','Highest GDACS level')+'</small><br>'+escape(title(highest))+' ↗</button>':'')+
  '<p>'+t('Pro Wärmezelle zählt hier ein Eintrag. Die Filter darunter zählen einzelne Signale.','Each heat cell counts once here. The filters below count individual detections.')+'</p>'
 for(const [id,e] of [['dm-quake',quake],['dm-alert',highest]])if(e)$(id).onclick=()=>{pause();pick(e,true);$('panel').scrollIntoView({block:'center'});$('locate').focus({preventScroll:true})}
 alerts=items
 const keep=$('country').value
 opts('country',{'':[t('Alle Gebiete','All areas')],...Object.fromEntries(items.map(e=>[country(e),[country(e)==='*'?t('Mehrere oder unbekannt','Multiple or unknown'):area(e)+' · '+e.iso3]]).sort((a,b)=>a[1][0].localeCompare(b[1][0])))})
 if(Array.from($('country').options).some(o=>o.value===keep))$('country').value=keep
 brief()
}

function update(){
 if(!data)return
 shown=entries.filter(e=>!off.has(e.type))
 const q=$('query').value.trim().toLowerCase()
 shown=shown.filter(e=>!q||[title(e),e.name,e.iso3,e.country,types[e.type][0],src(e)].join(' ').toLowerCase().includes(q))
 const n=data.hours==24?24:data.hours==168?14:12
 const end=Date.parse(data.filtered_at)
 start=data.hours?end-data.hours*36e5:Math.min(end-864e5,...entries.map(e=>e.at).filter(Number.isFinite));step=(end-start)/n;bins=Array(n).fill(0)
 for(let e of shown){e.bin=Number.isFinite(e.at)?Math.min(n-1,Math.max(0,Math.floor((e.at-start)/step))):-1;if(e.bin>=0)bins[e.bin]++}
 const period=i=>date(start+i*step)+' – '+date(start+(i+1)*step)+' UTC · '+num(bins[i]),peak=Math.max(1,...bins)
 html('bars',bins.map((v,i)=>'<button aria-pressed="'+(bin===i)+'" title="'+period(i)+'" aria-label="'+period(i)+'"><i style="height:'+(v?Math.max(4,100*v/peak):0)+'%"></i></button>').join(''))
 Array.from($('bars').children).forEach((b,i)=>{b.onclick=()=>{bin=bin===i?-1:i;update();$('bars').children[i].focus({preventScroll:true})};b.onfocus=b.onmouseenter=()=>put('period',period(i));b.onblur=b.onmouseleave=()=>put('period',bin<0?'':period(bin))})
 put('period',bin<0?'':period(bin));html('axis','<span>'+date(start)+'</span><span>'+date(end)+' UTC</span>')
 put('explain',t('Balken auswählen, um die Ansicht einzugrenzen. Gezählt werden datierte Einträge. Pro Wärmezelle zählt der letzte Messzeitpunkt. Die Filter zählen einzelne Wärmesignale.','Select a bar to filter dated records. Each heat cell counts once at its latest observation. The filters count individual detections.'))
 filtered=shown.filter(e=>bin<0||e.bin===bin)
 names.forEach(k=>{let s=feed(types[k][2]||'eonet');put('n'+k,off.has(k)||!s||s.records==null||(!['online','stale'].includes(s.status)&&!s.data_retained)?'—':num(filtered.reduce((v,e)=>v+(e.type===k?(e.detection_count||1):0),0)))})
 pick(filtered.includes(selected)?selected:filtered[0]);regional()
}
const country=e=>/^[A-Z]{3}$/.test(e.iso3)&&!String(e.country).includes(',')?e.iso3:'*'
function brief(){
 let k=$('country').value,items=alerts.filter(e=>!k||k===country(e)),top=items.slice().sort((a,b)=>rank(b)-rank(a))[0]
 html('brief',fact(t('Meldungen','Alerts'),feed('gdacs')?.records==null?'—':num(items.length))+fact(t('Höchste Stufe','Highest level'),top?level(top):'—')+(top?'<button id="top">'+t('Meldung anzeigen','Show alert')+'</button>':'')+(k&&k!=='*'?' <a href="/monitor/api/country/'+k+'.json?'+params+'">JSON</a>':''))
 if(top)$('top').onclick=()=>{pause();pick(top,true);$('panel').scrollIntoView({block:'center'})}
}
function feeds(){
 html('feeds',data.sources.map(s=>'<div>'+link(s.url,s.label)+'<p class="'+(s.status==='online'?'':'warn')+'">'+(s.status==='online'?t('Erreichbar','Online'):s.status==='stale'?t('Daten veraltet','Stale'):t('Abruf gestört','Retrieval failed'))+'</p>'+fact(t('Letzter Versuch','Last attempt'),date(s.last_attempt))+fact(t('Erfolgreich','Last success'),date(s.last_success))+fact(t('Letzte Beobachtung','Last observation'),date(s.data_latest_observation))+'</div>').join(''))
}
async function load(){
 if(pending)return
 pause();pending=true;play.disabled=scrub.disabled=$('dm-all').disabled=true
 const reg=$('reg').value,h=$('hours').value,p='continent='+reg+'&hours='+h
 put('status',t('Daten werden geladen …','Loading data …'))
 for(const id of ['reg','hours','refresh'])$(id).disabled=true
 try{
 const r=await fetch('/monitor/api/anomalies?'+p,{cache:'no-store',signal:AbortSignal.timeout(25000)})
 if(!r.ok)throw Error()
 const result=await r.json()
 if(!Array.isArray(result.events)||!Array.isArray(result.sources)||result.region!==reg)throw Error()
 data=result;params=p;entries=data.events.filter(e=>Object.hasOwn(types,e.type)).map(e=>({...e,at:Date.parse(when(e)),point:vec(e.lat,e.lon)})).sort((a,b)=>(b.at||0)-(a.at||0));bin=-1;selected=null
 put('place',regions[reg][0]);put('status',(data.status==='ok'?'':t('Quellen prüfen · ','Check sources · '))+t('Datenstand ','Data as of ')+date(data.generated_at)+' UTC　 /　'+data.sources.filter(s=>s.status==='online').length+' / '+data.sources.length+t(' Quellen erreichbar',' sources online'))
 $('export').href='/monitor/api/export.geojson?'+p
 for(const l of ['de','en'])$(l).href='?lang='+l+'&region='+reg+'&hours='+h
 feeds();setupMaps();reset();update()
 }catch(err){if(data){$('reg').value=data.region;$('hours').value=data.hours||'all'}put('status',t('Abruf fehlgeschlagen. ','Could not load data. ')+(data?t('Letzter Datenstand bleibt sichtbar.','Showing previous data.'):t('Bitte erneut versuchen.','Please retry.')))}
 finally{pending=false;if(data){play.disabled=scrub.disabled=!bins.some(Boolean);$('dm-all').disabled=bin<0}for(const id of ['reg','hours','refresh'])$(id).disabled=false}
}
$('country').onchange=brief;$('query').oninput=()=>{bin=-1;update()};$('clear').onclick=()=>{bin=-1;update()};$('reg').onchange=$('hours').onchange=$('refresh').onclick=load
for(const [id,d,label] of [['prev',-1,t('Vorherige Meldung','Previous record')],['next',1,t('Nächste Meldung','Next record')],['minus',-1,t('Verkleinern','Zoom out')],['plus',1,t('Vergrössern','Zoom in')]]){
 $(id).setAttribute('aria-label',label);$(id).onclick=()=>id==='prev'||id==='next'?pick(filtered[(filtered.indexOf(selected)+d+filtered.length)%filtered.length],true):magnify(d)
}
$('locate').onclick=()=>pick(selected,true);$('more').onclick=()=>{page++;list()};$('back').onclick=()=>{page--;list()}
const cv=$('earth'),g=cv.getContext('2d'),rad=Math.PI/180,tau=2*Math.PI,mint='#92f4de',vec=(a,b)=>[Math.cos(a*rad)*Math.cos(b*rad),Math.cos(a*rad)*Math.sin(b*rad),Math.sin(a*rad)]
let X,Y,W,H,R,frame,rect,drag
cv.setAttribute('aria-label',t('Interaktive Weltkarte. Alle Einträge sind auch in der Liste verfügbar.','Interactive world map. All records are available in the list.'))
let ca,sa,cb,sb
function proj(v){
 const h=ca*v[0]+sa*v[1],z=cb*h+sb*v[2],u=-sa*v[0]+ca*v[1],v2=sb*h-cb*v[2]
 return [X+R*u,Y+R*v2,z]
}
function line(points,col,w){
 g.beginPath();let on=false
 for(let v of points){let [x,y,z]=proj(v);if(z>=0){on?g.lineTo(x,y):g.moveTo(x,y);on=true}else on=false}
 g.lineWidth=w;g.strokeStyle=col;g.stroke()
}
const grid=[]
for(let a=-165;a<=180;a+=15)grid.push(Array.from({length:91},(_,i)=>vec(i*2-90,a)))
for(let a=-75;a<90;a+=15)grid.push(Array.from({length:181},(_,i)=>vec(a,i*2-180)))
function circle(c,x,y,r,fill,stroke,w=1){c.beginPath();c.arc(x,y,r,0,tau);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}}
function background(){
 ca=Math.cos(lon*rad);sa=Math.sin(lon*rad);cb=Math.cos(lat*rad);sb=Math.sin(lat*rad)
 R=Math.min(W*.413,H*.421)*zoom
 g.clearRect(0,0,W,H)
 let seed=9705,rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let i=0;i<W*H/2400;i++)circle(g,rand()*W,rand()*H,rand()*.95+.18,'rgba(151,208,249,'+(.15+rand()*.62)+')')
 let halo=g.createRadialGradient(X,Y,R*.97,X,Y,R*1.25);halo.addColorStop(0,'#51dbfb6b');halo.addColorStop(.23,'#238be628');halo.addColorStop(1,'#09588f00');circle(g,X,Y,R*1.25,halo)
 for(const tilt of [-.32,.5]){
  g.beginPath();g.ellipse(X,Y,R*1.36,R*.51,tilt,0,tau);g.strokeStyle='#78cdda47';g.lineWidth=.8;g.stroke()
  circle(g,X+Math.cos(tilt)*R*1.36,Y+Math.sin(tilt)*R*1.36,2.4,mint)
 }
 circle(g,X,Y,R*1.055,null,'#86daf54a',.8)
 for(let i=0;i<120;i++){let a=i*tau/120;g.beginPath();g.moveTo(X+Math.cos(a)*R*1.052,Y+Math.sin(a)*R*1.052);g.lineTo(X+Math.cos(a)*R*(i%5?1.063:1.08),Y+Math.sin(a)*R*(i%5?1.063:1.08));g.strokeStyle=i%5?'#94d9ec40':'#9ce9ff94';g.stroke()}
 let sea=g.createRadialGradient(X-R*.34,Y-R*.45,R*.01,X,Y,R);sea.addColorStop(0,'#16435d');sea.addColorStop(.65,'#071e35');sea.addColorStop(.93,'#061528');sea.addColorStop(1,'#10466e')
 circle(g,X,Y,R,sea);g.save();g.clip()
 for(const ring of land){
  let start=-1,pts=ring.map(proj)
  for(let i=0;i<pts.length;i++)if(pts[i][2]>=0){start=i;break}
  if(start<0)continue
  g.beginPath();g.moveTo(pts[start][0],pts[start][1]);let prev=pts[start],gap=false
  for(let i=1;i<=pts.length;i++){
   let next=pts[(i+start)%pts.length];if(next[2]<0){gap=true;continue}
   if(gap){const a=Math.atan2(prev[1]-Y,prev[0]-X),b=Math.atan2(next[1]-Y,next[0]-X);g.arc(X,Y,R,a,b,Math.sin(b-a)<0);gap=false}
   g.lineTo(next[0],next[1]);prev=next
  }
  g.closePath();g.fillStyle='#175166';g.fill();g.strokeStyle='#64c7d5a8';g.lineWidth=.72;g.stroke()
 }
 for(let l of grid)line(l,'#81d9f12e',.65)
 let shade=g.createRadialGradient(X,Y,R*.5,X,Y,R);shade.addColorStop(0,'#05112500');shade.addColorStop(.86,'#03101a50');shade.addColorStop(1,'#43cfff55');circle(g,X,Y,R,shade);g.restore()

 circle(g,X,Y,R,null,'#92e6ffce',1.2);}
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),wrap=x=>((x+540)%360+360)%360-180,merc=a=>Math.log(Math.tan(Math.PI/4+clamp(a,-85.05,85.05)*rad/2))/tau+.5
function bounds(){
 let w=Math.min(1,.55/zoom),h=Math.min(1,w*H/W),x=clamp(lon/360+.5,w/2,1-w/2),y=clamp(merc(lat),h/2,1-h/2)
 return [x-w/2,y-h/2,x+w/2,y+h/2]
}
function xy(a,b){let [l,s,r,n]=rect;return [(b/360+.5-l)*W/(r-l),(n-merc(a))*H/(n-s),1]}
const maps=[['gwis','ecmwf.fwi',t('Waldbrandgefahr','Fire Weather Index')],['gwis','nrt.ba.week',t('Brandflächen der Woche','Weekly burned area')],['effis','effis.nrt.ba.poly',t('Brandflächen in Europa','European fire perimeters')]]
let tiles=[],timer,rev=0
function setupMaps(){
 html('rasters',maps.map(([id,k,name],i)=>{
 const c=feed(id)?.layer_checks?.find(x=>x.layer===k)
 return '<label><input type="checkbox" id="map'+i+'" '+(c?.map_status==='failed'||!c?'disabled':'')+'>'+name+' · '+id.toUpperCase()+' '+(i===1?'':escape(c?.requested_date))+' <a target="_blank" rel="noopener" href="https://maps.effis.emergency.copernicus.eu/'+id+'?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetLegendGraphic&FORMAT=image/png&LAYER='+k+'">'+t('Legende','Legend')+' ↗</a> <span id="mapstate'+i+'">'+(c?.map_status==='failed'||!c?t('Nicht verfügbar','Unavailable'):'')+'</span></label>'
 }).join(''))
 $('rasters').onchange=renderTiles
}
function renderTiles(){$('note').hidden=true;
 clearTimeout(timer);tiles=[];const tileRevision=++rev;paint()
 if(!flat||!data)return
 timer=setTimeout(()=>maps.forEach(([id,k],i)=>{
 let state='mapstate'+i
 if($('map'+i).disabled)return
 put(state,'');if(!$('map'+i).checked)return
 const img=new Image(),bbox=bounds().map(x=>(x-.5)*40075016.68557849).join(','),day=feed(id)?.layer_checks?.find(x=>x.layer===k)?.requested_date
 put(state,'…')
 img.onload=()=>{if(rev===tileRevision){tiles[i]=img;put(state,'✓');paint()}}
 img.onerror=()=>{if(rev===tileRevision)put(state,t('Karte nicht verfügbar','Map unavailable'))}
 img.src='https://maps.effis.emergency.copernicus.eu/'+id+'?SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&FORMAT=image/png&TRANSPARENT=true&SRS=EPSG:3857&WIDTH='+W+'&HEIGHT='+H+'&STYLES=&LAYERS='+k+'&BBOX='+bbox+(day&&i!==1?'&TIME='+day:'')
 }),280)
}
function paint(){
 if(frame)return
 frame=requestAnimationFrame(()=>{
 frame=null;W=cv.clientWidth;H=cv.clientHeight;if(!W||!H)return
 const d=Math.min(2,devicePixelRatio||1)
 cv.width=Math.round(W*d);cv.height=Math.round(H*d);g.setTransform(cv.width/W,0,0,cv.height/H,0,0);X=W/2;Y=H/2;spots=[]
 if(flat){
 rect=bounds();g.fillStyle='#071d30';g.fillRect(0,0,W,H);g.strokeStyle='#508c9b';g.fillStyle='#164655'
 for(let ring of geo){g.beginPath();for(let [b,a] of ring){let [x,y]=xy(a,b);g.lineTo(x,y)}g.closePath();g.fill();g.stroke()}
 g.globalAlpha=.72;tiles.forEach(im=>g.drawImage(im,0,0,W,H));g.globalAlpha=1
 if(selected?.bbox?.length===4){let [l,r,b,n]=selected.bbox,[x,y]=xy(n,l),[u,v]=xy(b,r);g.strokeStyle=mint;g.strokeRect(x,y,u-x,v-y)}
 }else background()
 for(let e of filtered){let [x,y,z]=flat?xy(e.lat,e.lon):proj(e.point);if(z<0||x<0||x>W||y<0||y>H)continue
 spots.push([x,y,e]);const color=types[e.type][1],r=thermal(e)?2.6:impact(e)?5:3.7
 circle(g,x,y,r+3,color+'33');circle(g,x,y,r,color,'#092236',.8)
 }
 let active=spots.find(p=>p[2]===selected)
 if(active){let [x,y]=active;circle(g,x,y,10,null,'white',2);circle(g,x,y,15,null,mint)}
 cv.dataset.visible=spots.length
 })
}
function reset(){[,lat,lon]=regions[$('reg').value];zoom=1;renderTiles()}
function magnify(d){zoom=clamp(zoom*1.35**d,.65,flat?45:6);renderTiles()}
$('flat').onclick=()=>{flat=!flat;$('wms').hidden=!flat;$('wms').open=flat;put('flat',flat?t('Globus','Globe'):t('Detailkarte','Detail map'));zoom=1;renderTiles()}
$('reset').onclick=reset
function pan(a,b){lon=wrap(lon+a/zoom);lat=clamp(lat+b/zoom,-89,89);renderTiles()}
cv.onkeydown=e=>{let d={ArrowUp:[0,12],ArrowDown:[0,-12],ArrowLeft:[-12,0],ArrowRight:[12,0]}[e.key];if(d){e.preventDefault();pan(...d)}}
function showNote(e,y){
 const note=$('note')
 let text=thermal(e)?t('In dieser Rasterzelle hat der Satellit ungewöhnliche Wärme gemessen. Das allein bestätigt keinen Brand.','The satellite detected unusual heat in this grid cell. This alone does not confirm a fire.'):impact(e)?t('GDACS bewertet die möglichen Folgen. Die Warnstufe sagt nichts über bestätigte Schäden aus.','GDACS estimates potential impact. The alert level does not establish actual damage.'):e.type==='earthquake'?t('Der USGS hat hier ein Erdbeben registriert. Tiefe: ','USGS recorded an earthquake here. Depth: ')+num(e.depth_km)+' km':t('NASA EONET führt dieses Ereignis als offen. Ob es noch andauert, ist unklar.','NASA EONET lists this event as open. It may no longer be active.')
 put('noteTitle',(impact(e)?hazard(e)+' · ':'')+title(e))
 put('noteText',text)
 put('noteWhen',src(e).toUpperCase()+' · '+date(when(e))+' UTC')
 note.classList.toggle('low',y<H/2)
 note.hidden=false
}
$('closeNote').setAttribute('aria-label',t('Schliessen','Close'))
$('closeNote').onclick=()=>{$('note').hidden=true;cv.focus({preventScroll:true})}
$('toDetail').onclick=()=>{$('note').hidden=true;$('panel').scrollIntoView({block:'center'});$('locate').focus({preventScroll:true})}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('note').hidden)$('closeNote').click()})
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,0]}
cv.onpointermove=e=>{if(!drag)return;let a=drag[0]-e.clientX,b=e.clientY-drag[1];drag=[e.clientX,e.clientY,drag[2]+Math.hypot(a,b)];if(drag[2]>4)pan(a*155/W,b*145/H)}
cv.onpointercancel=cv.onlostpointercapture=()=>drag=null
cv.onpointerup=e=>{if(drag&&drag[2]<5){let r=16,f;for(let [x,y,item] of spots){let d=Math.hypot(x-e.offsetX,y-e.offsetY);if(d<r){r=d;f=item}}if(f){pick(f);showNote(f,e.offsetY)}}drag=null}
new ResizeObserver(renderTiles).observe(cv)
fetch('/assets/cyber-continents.bf5287202d.json').then(r=>r.json()).then(m=>{geo=m.flatMap(pair=>pair[1]);land=geo.map(r=>r.map(([b,a])=>vec(a,b)));paint()}).catch(()=>put('fault',t('Landesgrenzen nicht verfügbar','Borders unavailable')))
load()
})()