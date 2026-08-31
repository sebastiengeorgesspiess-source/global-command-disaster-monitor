(()=>{
  const key=document.body.dataset.observatory;
  if(!key)return;
  const configs={
    osint:{classification:'Near real-time',coverage:'Global',source:'NASA EONET · USGS · FIRMS',citation:'Sebastien Spiess. OSINT Global Command & Disaster Monitor. Live web observatory.',status:'/monitor/api/anomalies?continent=Global',data:'/monitor/api/anomalies?continent=Global'},
    nexus:{classification:'Observed events',coverage:'2019–2026',source:'ACLED',citation:'Sebastien Spiess. Global Conflict Nexus — Intelligence Dashboard. ACLED-derived event view.',status:'/nexus/api/status',data:'/nexus/api/conflicts'},
    futures:{classification:'Observed + projected',coverage:'1950–2100',source:'UN · CMIP6 · WDI',citation:'Sebastien Spiess. Humanity Futures Observatory. Evidence and scenario dashboard.',status:'/hfo/api/health',data:'/hfo/api/export/hfo-evidence.json'},
    climate:{classification:'Official observed',coverage:'Global · 1880–present',source:'NASA · NOAA · NSIDC',citation:'Sebastien Spiess. Climate Extremes & Earth System Observatory. Official planetary climate indicator view.',status:'/climate/api/health',data:'/climate/api/export.json'},
    health:{classification:'Official observed',coverage:'Global · latest available',source:'WHO DON · World Bank',citation:'Sebastien Spiess. Global Pathogen & Health Security Observatory. Official outbreak and health-system evidence view.',status:'/health/api/health',data:'/health/api/export.json'}
  };
  const c=configs[key];if(!c)return;
  const bar=document.createElement('div');bar.className='ss-trustbar';bar.setAttribute('aria-label','Data trust layer');
  bar.innerHTML=`<span class="ss-live">● <b id="ssSourceState">SOURCE CHECK</b></span><span>CLASS <b>${c.classification}</b></span><span>COVERAGE <b>${c.coverage}</b></span><span>SOURCES <b>${c.source}</b></span><span id="ssUpdated">UPDATED <b>checking…</b></span><span class="ss-trust-actions"><button type="button" id="ssCopyView">Copy view</button><button type="button" id="ssCopyCitation">Citation</button><a href="${c.data}" ${c.data.startsWith('http')?'target="_blank" rel="noopener"':''}>Data</a><a href="/about/">Methods</a></span>`;
  const ribbon=document.querySelector('.ss-ribbon');ribbon?.insertAdjacentElement('afterend',bar);
  window.dispatchEvent(new Event('observatory:trust-ready'));
  const flash=(el,label)=>{const old=el.textContent;el.textContent=label;setTimeout(()=>el.textContent=old,1400)};
  document.getElementById('ssCopyView').addEventListener('click',async e=>{try{await navigator.clipboard.writeText(location.href);flash(e.currentTarget,'Copied')}catch{flash(e.currentTarget,'Copy failed')}});
  document.getElementById('ssCopyCitation').addEventListener('click',async e=>{try{await navigator.clipboard.writeText(`${c.citation} ${location.href} (accessed ${new Date().toISOString().slice(0,10)}).`);flash(e.currentTarget,'Copied')}catch{flash(e.currentTarget,'Copy failed')}});
  const updated=document.getElementById('ssUpdated'),state=document.getElementById('ssSourceState');
  if(!c.status){state.textContent='OFFICIAL RELEASE';updated.innerHTML='RELEASE <b>10 NOV 2025</b>';return}
  fetch(`${c.status}${c.status.includes('?')?'&':'?'}_=${Date.now()}`,{cache:'no-store'}).then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(d=>{state.textContent='ONLINE';const raw=d.last_update||d.updated_at||d.database_updated||d.timestamp;updated.innerHTML=raw?`UPDATED <b>${new Date(typeof raw==='number'?raw*1000:raw).toISOString().replace('T',' ').slice(0,16)} UTC</b>`:'STATUS <b>VERIFIED</b>'}).catch(()=>{state.textContent='DEGRADED';updated.innerHTML='STATUS <b>CHECK FAILED</b>'});
})();
