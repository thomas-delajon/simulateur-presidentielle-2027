const portraitFiles=Object.freeze({"x19": ["Natacha Polony", "x19.webp"], "x13": ["François Ruffin", "x13.webp"], "x20": ["Karim Bouamrane", "x20.webp"], "x17": ["Juan Branco", "x17.webp"], "c2": ["Jean-Luc Mélenchon", "c2.webp"], "x18": ["Ségolène Royal", "x18.webp"], "x16": ["Dominique de Villepin", "x16.webp"], "c0": ["Marine Le Pen", "c0.webp"], "x14": ["François Hollande", "x14.webp"], "x15": ["Olivier Faure", "x15.webp"], "c5": ["Éric Zemmour", "c5.webp"], "c3": ["Raphaël Glucksmann", "c3.webp"], "c4": ["Bruno Retailleau", "c4.webp"], "c1": ["Édouard Philippe", "c1.webp"], "c6": ["Marine Tondelier", "c6.webp"], "c9": ["Nathalie Arthaud", "c9.webp"], "c8": ["Nicolas Dupont-Aignan", "c8.webp"], "c7": ["Fabien Roussel", "c7.webp"], "x12": ["David Lisnard", "x12.webp"], "x11": ["Gabriel Attal", "x11.webp"], "x22": ["Bruno Le Maire", "x22.webp"], "x23": ["Jean Lassalle", "x23.webp"], "x21": ["Xavier Bertrand", "x21.webp"], "x10": ["Jordan Bardella", "x10.webp"], "x24": ["Teddy Riner", "x24.webp"], "x25": ["François Asselineau", "x25.webp"]});
function portrait(c){const entry=c&&Object.hasOwn(portraitFiles,c.id)&&portraitFiles[c.id];if(!entry||entry[0]!==c.name)return '';return `<img class="candidate-portrait" src="./portraits/${entry[1]}" alt="" width="44" height="44" decoding="async" loading="lazy">`}
function setPortrait(id,c){const slot=document.getElementById(id);const content=portrait(c);if(slot.dataset.portrait!==content){slot.innerHTML=content;slot.dataset.portrait=content}slot.hidden=!content}

(async function boot(){
'use strict';
const [candidateData,pollData,scenarioData]=await Promise.all(['./data/candidates.json','./data/polls.json','./data/scenarios.json'].map(url=>fetch(url).then(r=>{if(!r.ok)throw Error('Chargement des données impossible : '+url);return r.json()})));
const candidateById=Object.fromEntries(candidateData.candidates.map(c=>[c.id,c]));
let activeConfig=pollData.configurations.find(c=>c.id===pollData.defaultConfiguration);
if(!activeConfig)throw Error('Configuration de candidatures par défaut absente.');
const sourceNote=document.querySelector('.source');
const sourceLink=sourceNote.querySelector('a');
const methodCopy=document.getElementById('poll-method');
const dateFR=date=>date.split('-').reverse().join('/');
function updateConfigurationMetadata(config){
  const sourceUrl=config.sourceUrl||pollData.source;
  const field=config.fieldStart?`du ${dateFR(config.fieldStart)} au ${dateFR(config.fieldEnd)}`:`terminé le ${dateFR(config.fieldEnd)}`;
  document.getElementById('poll-base').textContent=`Publié le ${dateFR(config.sourceDate)} · Terrain ${field}`;
  if(sourceNote.lastChild?.nodeType===Node.TEXT_NODE)sourceNote.lastChild.textContent=` · Publié le ${dateFR(config.sourceDate)}.`;
  sourceLink.textContent=config.sourceLabel;sourceLink.href=sourceUrl;
  methodCopy.textContent=`Base active : ${config.sourceLabel}. Terrain ${field}.`+(config.sample?` ${config.sample.toLocaleString('fr-FR')} personnes certaines de voter ayant exprimé un choix.`:` ${config.pollCount} enquêtes, ${config.pollingInstitutes} instituts.`);
  document.getElementById('configurationDescription').textContent=`Configuration testée : ${config.label} (${config.candidateIds.length} noms avec un score publié). ${config.notes||''}`;
}
updateConfigurationMetadata(activeConfig);
function defaultsFor(config){const candidates=config.candidateIds.map(id=>({id,name:candidateById[id].name,v:config.values[id],status:candidateById[id].status}));return {configurationId:config.id,candidates,a:candidates[0].id,b:candidates[1].id,transfers:structuredClone(scenarioData.defaults.transfers)}}
let defaults=defaultsFor(activeConfig),state=structuredClone(defaults),counter=10;
const $=x=>document.getElementById(x),fmt=n=>Number(n).toLocaleString('fr-FR',{maximumFractionDigits:1,minimumFractionDigits:1});
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sum=()=>state.candidates.reduce((a,c)=>a+Math.max(0,Number(c.v)||0),0);
const shares=()=>{let t=sum();return state.candidates.map(c=>({...c,p:t?Math.max(0,c.v)/t*100:0})).sort((a,b)=>b.p-a.p)};
const defaultTransfer=id=>structuredClone(scenarioData.transferDefaults[id]||[30,30]);
function ensure(){let v=shares();state.a=v[0]?.id;state.b=v[1]?.id;for(let c of state.candidates)if(!state.transfers[c.id])state.transfers[c.id]=defaultTransfer(c.id)}
function statusLabel(status){return ({official:'Candidat officiel',declared:'Candidature déclarée',envisaged:'Candidature envisagée',withdrawn:'Candidature retirée',ineligible:'Inéligible'})[status]||'Statut non renseigné'}
function render(){ensure();const vals=shares(),total=sum();renderRoundLeaders(vals);$('total').textContent=fmt(total)+' %';$('count').textContent=state.candidates.length;$('status').textContent=total?Math.abs(total-100)<.11?'≈ 100 %':'Recalibré':'À saisir';$('candidates').innerHTML=vals.map(c=>`<div class="candidate"><label class="candidate-identity">${portrait(c)}<span>${esc(c.name)}<small>${esc(statusLabel(c.status))}<span class="candidate-field-hint"> · Score brut modifiable</span></small></span></label><input type="range" min="0" max="60" step="0.1" value="${c.v}" data-id="${c.id}" data-kind="range" aria-label="Score ${esc(c.name)}"><input type="number" min="0" max="100" step="0.1" value="${c.v}" data-id="${c.id}" data-kind="number" aria-label="Score pourcentage ${esc(c.name)}"><button class="remove" data-remove="${c.id}" title="Supprimer ${esc(c.name)}" aria-label="Supprimer ${esc(c.name)}">×</button></div>`).join('');
$('bars').innerHTML=vals.map(c=>`<div class="barline"><div class="barhead"><span>${esc(c.name)}</span><b>${fmt(c.p)} %</b></div><div class="track"><div class="fill" style="width:${c.p}%"></div></div></div>`).join('');$('finalistNameA').textContent=vals[0]?.name||'—';$('finalistNameB').textContent=vals[1]?.name||'—';$('finalistPctA').textContent=fmt(vals[0]?.p||0)+' % au premier tour';$('finalistPctB').textContent=fmt(vals[1]?.p||0)+' % au premier tour';$('duelNote').textContent='Sélection automatique des deux premiers après normalisation.';
renderPresets();renderTransfers(vals);renderResult(vals)}
function renderRoundLeaders(vals){
  $('round-leaders').innerHTML=vals.slice(0,3).map((c,i)=>`<span>${i+1}. ${esc(c.name)} <b>${fmt(c.p)} %</b></span>`).join('');
}
$('round-one').addEventListener('toggle',()=>{
  $('round-toggle').textContent=$('round-one').open?'Replier':'Modifier les scores';
  if($('round-one').open)render();
  syncStickyResult();
});
function renderTransfers(vals){$('transfers').innerHTML=vals.filter(c=>c.id!==state.a&&c.id!==state.b).map(c=>{let [x,y]=state.transfers[c.id],a=state.candidates.find(z=>z.id===state.a)?.name,b=state.candidates.find(z=>z.id===state.b)?.name;return `<div class="transfer"><h3 class="transfer-identity">${portrait(c)}<span>${esc(c.name)} · ${fmt(c.p)} % au premier tour</span></h3><div class="transfer-grid"><div><label>Vers ${esc(a)} <strong data-rate="${c.id}:0">${x} %</strong></label><input type="range" min="0" max="100" step="5" value="${x}" data-transfer="${c.id}" data-side="0" aria-label="Report ${esc(c.name)} vers ${esc(a)}"></div><div><label>Vers ${esc(b)} <strong data-rate="${c.id}:1">${y} %</strong></label><input type="range" min="0" max="100" step="5" value="${y}" data-transfer="${c.id}" data-side="1" aria-label="Report ${esc(c.name)} vers ${esc(b)}"></div></div><div class="muted">Blanc / nul / abstention : <strong data-remainder="${c.id}">${100-x-y} %</strong></div></div>`}).join('')}
const flowColors=['var(--finalist-a)','var(--finalist-b)','#8295b4'];
let flowView=null, flowWidth=0;
function flowName(name){
 const parts=name.trim().split(/\s+/);
 const last=parts.pop()||'';
 return /^(le|la|de|du|des|van)$/i.test(parts.at(-1)||'')?parts.at(-1)+' '+last:last;
}
function drawVoteFlow(){
 const chart=$('flow-chart');
 if(!flowView||!chart)return;
 const {rows,names,totals}=flowView;
 const w=Math.max(200,Math.round(chart.clientWidth||300));
 flowWidth=w;
 const scale=w<490?2.08:2.55;
 const short=w<650;
 const ctx=document.createElement('canvas').getContext('2d');
 if(ctx)ctx.font=`650 ${short?10:10.5}px system-ui,sans-serif`;
 const fit=(str,budget)=>{
   const measure=(value)=>ctx?ctx.measureText(value).width:value.length*6.2;
   if(measure(str)<=budget)return str;
   const letters=Array.from(str);
   while(letters.length&&measure(letters.join('')+'…')>budget)letters.pop();
   return letters.join('')+'…';
 };
 chart.classList.toggle('flow-narrow',short);
 const left=short?Math.min(70,Math.round(w*.265)):Math.min(153,Math.round(w*.22)), right=w-(short?Math.min(68,Math.round(w*.263)):Math.min(155,Math.round(w*.21)));

 const bw=7, sourceGap=4, targetGap=12, pad=5;
 const sourceHeight=rows.reduce((s,r)=>s+Math.max(14,r.p*scale),0)+Math.max(0,rows.length-1)*sourceGap;
 const targetHeight=totals.reduce((s,v)=>s+Math.max(14,v*scale),0)+targetGap*2;
 const h=Math.ceil(Math.max(sourceHeight,targetHeight)+2*pad);
 chart.setAttribute('viewBox',`0 0 ${w} ${h}`);
 if(!rows.length){
   chart.setAttribute('viewBox',`0 0 ${w} 44`);
   chart.innerHTML='<title id="flow-title">Reports de voix</title><desc id="flow-description">Aucun score positif au premier tour.</desc><text x="0" y="24">Saisis un score pour afficher les reports.</text>';
   return;
 }
 let sy=(h-sourceHeight)/2, ty=(h-targetHeight)/2;
 const targets=totals.map(v=>{const height=v*scale,slot=Math.max(14,height),y=ty+(slot-height)/2;ty+=slot+targetGap;return {y,height,next:y}});
 const paths=[],sources=[],targetNodes=[];
 const m1=left+bw+(right-left-bw)*.44,m2=right-(right-left-bw)*.44;
 for(const r of rows){
   const height=r.p*scale,slot=Math.max(14,height),y=sy+(slot-height)/2;
   let from=y;
   for(let j=0;j<3;j++){
     const v=r.values[j];
     if(v<=0)continue;
     const target=targets[j],end=target.next,k=v*scale, x=left+bw;
     paths.push(`<path class="flow-ribbon" fill="${flowColors[j]}" d="M${x},${from} C${m1},${from} ${m2},${end} ${right},${end} L${right},${end+k} C${m2},${end+k} ${m1},${from+k} ${x},${from+k} Z"><title>${esc(r.name)} → ${esc(names[j])} : ${fmt(v)} voix sur 100 au premier tour</title></path>`);
     from+=k;target.next+=k;
   }
   const label=fit(short?flowName(r.name):r.name,left-6);
   sources.push(`<rect class="flow-source-node" x="${left}" y="${y}" width="${bw}" height="${height}" rx="1"/><text x="${left-5}" y="${sy+slot/2}" text-anchor="end" dominant-baseline="central"><title>${esc(r.name)}</title>${esc(label)}</text>`);
   sy+=slot+sourceGap;
 }
 targets.forEach((t,j)=>{
   const label=j===2?'Non exprimés':(short?flowName(names[j]):names[j]);
   const tx=right+bw+4, mid=t.y+t.height/2;
   const content=short&&j===2?`<tspan x="${tx}" y="${mid-6}">Non</tspan><tspan x="${tx}" y="${mid+6}">exprimés</tspan>`:esc(fit(label,w-right-bw-5));
   targetNodes.push(`<rect x="${right}" y="${t.y}" width="${bw}" height="${t.height}" rx="1" fill="${flowColors[j]}"/><text x="${tx}" y="${mid}" dominant-baseline="central"><title>${esc(names[j])}</title>${content}</text>`);
 });
 chart.innerHTML=`<title id="flow-title">Graphique des reports de voix</title><desc id="flow-description">Les bandes relient chaque électorat du premier tour à sa destination au second tour. Les chiffres détaillés sont disponibles sous le graphique.</desc>${paths.join('')}${sources.join('')}${targetNodes.join('')}`;
}
function renderStickyFinalist(side,c){
 const name=$('sticky-name-'+side),slot=$('sticky-portrait-'+side);
 name.title=c.name;
 name.textContent=matchMedia('(max-width:540px)').matches?flowName(c.name):c.name;
 if(name.textContent!==c.name)name.setAttribute('aria-label',c.name);else name.removeAttribute('aria-label');
 const key=c.id+':'+c.name;
 if(slot.dataset.candidate!==key){
   const image=portrait(c);
   if(image)slot.innerHTML=image;
   else slot.textContent=c.name.trim().split(/\s+/).slice(0,2).map(p=>Array.from(p)[0]||'').join('').toLocaleUpperCase('fr')||'?';
   slot.dataset.candidate=key;
 }
}
function drawStickyFlow(rows,names){
 const chart=$('sticky-flow'),link=$('sticky-flow-toggle');
 // Only eliminated candidates contribute to the mini-chart, so it actually shows the reports.
 const values=[0,1,2].map(i=>rows.reduce((total,row)=>total+(row.eliminated?row.values[i]:0),0));
 const sum=values.reduce((a,b)=>a+b,0);
 const label='Voir le graphique complet des reports de voix';
 if(!sum){
   chart.innerHTML='<path d="M7 12H57" fill="none" stroke="#8295b4" stroke-width="2" stroke-dasharray="3 4"/>';
   link.setAttribute('aria-label',label+'. Aucun électorat éliminé avec un score positif.');
   return;
 }
 const thickness=14;
 const branches=values.map((v,i)=>({height:v/sum*thickness,color:flowColors[i]})).filter(x=>x.height>0);
 const gap=4.5;
 let sy=(24-thickness)/2, ty=(24-thickness-gap*(branches.length-1))/2;
 const sourceY=sy;
 const ribbons=branches.map(({height:h,color})=>{
   const d=`M7,${sy} C24,${sy} 40,${ty} 57,${ty} L57,${ty+h} C40,${ty+h} 24,${sy+h} 7,${sy+h} Z`;
   const end=`<rect x="57" y="${ty}" width="5" height="${h}" rx="1" fill="${color}"/>`;
   sy+=h;ty+=h+gap;
   return `<path d="${d}" fill="${color}" opacity=".87"/>${end}`;
 }).join('');
 chart.innerHTML=`<rect x="2" y="${sourceY}" width="5" height="${thickness}" rx="1" fill="#b0c1db"/>${ribbons}`;
 link.setAttribute('aria-label',`${label}. Parmi les voix des candidats éliminés : ${names.map((name,i)=>`${fmt(values[i]/sum*100)} % vers ${name}`).join(', ')}.`);
}
function updateVoteFlow(vals,a,b){
 const names=[a.name,b.name,'Blanc, nul ou abstention'];
 const rows=vals.filter(c=>c.p>0).map(c=>{
   const t=state.transfers[c.id]||[0,0];
   const rates=c.id===a.id?[100,0,0]:c.id===b.id?[0,100,0]:[t[0],t[1],Math.max(0,100-t[0]-t[1])];
   return {name:c.name,p:c.p,eliminated:c.id!==a.id&&c.id!==b.id,values:rates.map(v=>c.p*v/100)};
 });
 const totals=[0,0,0].map((_,i)=>rows.reduce((n,r)=>n+r.values[i],0));
 flowView={rows,names,totals};
 drawStickyFlow(rows,names);
 drawVoteFlow();
 $('flow-legend').innerHTML=rows.length?names.map((n,i)=>`<li><i aria-hidden="true" style="background:${flowColors[i]}"></i>${esc(n)} : <strong>${fmt(totals[i])}</strong></li>`).join(''):'';
 $('flow-table').innerHTML=`<caption>Voix sur 100 au premier tour</caption><thead><tr><th scope="col">Électorat</th>${names.map(n=>`<th scope="col">${esc(n)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr><th scope="row">${esc(r.name)}</th>${r.values.map(v=>`<td>${fmt(v)}</td>`).join('')}</tr>`).join('')}</tbody>`;
}
if(typeof ResizeObserver==='function')new ResizeObserver(()=>{const w=$('flow-chart').clientWidth;if(w&&w!==flowWidth)drawVoteFlow()}).observe($('flow-chart'));
function renderResult(vals){let ca=vals.find(c=>c.id===state.a),cb=vals.find(c=>c.id===state.b);if(!ca||!cb)return;let va=ca.p,vb=cb.p;for(let c of vals){if(c.id===state.a||c.id===state.b)continue;let t=state.transfers[c.id]||[0,0];va+=c.p*t[0]/100;vb+=c.p*t[1]/100}let e=va+vb,pa=e?100*va/e:0,pb=e?100*vb/e:0;$('nameA').textContent=ca.name;$('nameB').textContent=cb.name;setPortrait('portraitA',ca);setPortrait('portraitB',cb);$('scoreA').textContent=fmt(pa)+' %';$('scoreB').textContent=fmt(pb)+' %';$('votesA').textContent=fmt(va)+' voix pour 100 au premier tour';$('votesB').textContent=fmt(vb)+' voix pour 100 au premier tour';$('dualA').style.width=pa+'%';$('dualB').style.width=pb+'%';$('expressed').textContent=fmt(e)+' / 100';$('lost').textContent=fmt(100-e)+' / 100';$('gap').textContent=fmt(Math.abs(pa-pb))+' pts';renderStickyFinalist('a',ca);renderStickyFinalist('b',cb);$('sticky-score-a').textContent=fmt(pa)+' %';$('sticky-score-b').textContent=fmt(pb)+' %';$('sticky-bar-a').style.width=pa+'%';$('sticky-bar-b').style.width=pb+'%';updateVoteFlow(vals,ca,cb);syncStickyResult()}
function syncStickyResult(){const panel=$('result-section'),sticky=$('sticky-result');if(!panel||!sticky)return;const visible=panel.getBoundingClientRect().bottom<0;sticky.classList.toggle('visible',visible);sticky.inert=!visible;sticky.setAttribute('aria-hidden',String(!visible))}
function add(name){if(!name||state.candidates.some(c=>c.name.toLowerCase()===name.toLowerCase()))return;const known=candidateData.candidates.find(c=>c.name.toLowerCase()===name.toLowerCase());state.candidates.push({id:known?.id||'custom'+counter++,name,v:0,status:known?.status||'envisaged'});render()}
$('candidates').addEventListener('input',e=>{let id=e.target.dataset.id;if(!id)return;let c=state.candidates.find(c=>c.id===id);if(!c)return;c.v=Math.min(100,Math.max(0,Number(e.target.value)||0));let peer=$('candidates').querySelector(`[data-id="${id}"][data-kind="${e.target.dataset.kind==='range'?'number':'range'}"]`);if(peer)peer.value=c.v;updateWithoutCandidates()});
function updateWithoutCandidates(){ensure();const vals=shares();renderRoundLeaders(vals);$('finalistNameA').textContent=vals[0]?.name||'—';$('finalistNameB').textContent=vals[1]?.name||'—';$('finalistPctA').textContent=fmt(vals[0]?.p||0)+' % au premier tour';$('finalistPctB').textContent=fmt(vals[1]?.p||0)+' % au premier tour';$('total').textContent=fmt(sum())+' %';$('status').textContent=Math.abs(sum()-100)<.11?'≈ 100 %':'Recalibré';$('bars').innerHTML=vals.map(c=>`<div class="barline"><div class="barhead"><span>${esc(c.name)}</span><b>${fmt(c.p)} %</b></div><div class="track"><div class="fill" style="width:${c.p}%"></div></div></div>`).join('');renderTransfers(vals);renderResult(vals)}
$('candidates').addEventListener('click',e=>{let id=e.target.dataset.remove;if(!id||state.candidates.length<=2)return;state.candidates=state.candidates.filter(c=>c.id!==id);delete state.transfers[id];let vals=shares();if(!state.candidates.some(c=>c.id===state.a)||!state.candidates.some(c=>c.id===state.b)) {state.a=vals[0].id;state.b=vals[1].id}render()});
$('transfers').addEventListener('input',e=>{let id=e.target.dataset.transfer;if(!id)return;let side=+e.target.dataset.side,t=state.transfers[id];t[side]=+e.target.value;if(t[0]+t[1]>100)t[1-side]=100-t[side];const el=$('transfers');const peer=el.querySelector(`input[data-transfer="${CSS.escape(id)}"][data-side="${1-side}"]`);if(peer)peer.value=t[1-side];for(let k=0;k<2;k++){const rate=el.querySelector(`[data-rate="${CSS.escape(id+':'+k)}"]`);if(rate)rate.textContent=t[k]+' %'}const remaining=el.querySelector(`[data-remainder="${CSS.escape(id)}"]`);if(remaining)remaining.textContent=(100-t[0]-t[1])+' %';renderResult(shares())});
let configSelector;
if(pollData.configurations.length>1){configSelector=document.createElement('select');configSelector.id='pollConfiguration';configSelector.setAttribute('aria-label','Configuration de candidatures des sondages');configSelector.className='poll-config-selector';pollData.configurations.forEach(config=>{const option=document.createElement('option');option.value=config.id;option.textContent=`${config.label} · ${config.sourceDate}`;configSelector.appendChild(option)});configSelector.value=activeConfig.id;document.querySelector('.top').appendChild(configSelector);configSelector.addEventListener('change',()=>{activeConfig=pollData.configurations.find(c=>c.id===configSelector.value);defaults=defaultsFor(activeConfig);state=structuredClone(defaults);updateConfigurationMetadata(activeConfig);render()})}
document.querySelector('.jump-reports').addEventListener('click',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
  e.preventDefault();
  $('reports-section').scrollIntoView();
  $('reports-heading').focus({preventScroll:true});
});
window.addEventListener('scroll',syncStickyResult,{passive:true});window.addEventListener('resize',()=>{
 const a=state.candidates.find(c=>c.id===state.a),b=state.candidates.find(c=>c.id===state.b);
 if(a&&b){renderStickyFinalist('a',a);renderStickyFinalist('b',b)}
 syncStickyResult();
});
$('sticky-flow-toggle').addEventListener('click',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
 e.preventDefault();
 const heading=$('flow-heading');
 heading.scrollIntoView({block:'start'});
 heading.focus({preventScroll:true});
 syncStickyResult();
});
function renderPresets(){const el=$('preset'),prior=el.value;
  el.replaceChildren(new Option('Ajouter une personnalité envisagée…',''));
  const added=new Set(state.candidates.map(c=>c.id));
  const names=candidateData.candidates.filter(c=>!added.has(c.id)).map(c=>c.name).sort((a,b)=>a.localeCompare(b,'fr'));
  for(const name of names)el.add(new Option(name,name));
  if(names.includes(prior))el.value=prior;
}$('addPreset').onclick=()=>add($('preset').value);$('addCustom').onclick=()=>{add($('custom').value.trim());$('custom').value=''};
$('custom').addEventListener('keydown',e=>{if(e.key==='Enter')$('addCustom').click()});$('reset').onclick=()=>{state=structuredClone(defaults);counter=10;try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}render()};
$('share').onclick=async()=>{let url=location.href.split('#')[0]+'#s='+encodeURIComponent(JSON.stringify(state));try{await navigator.clipboard.writeText(url);$('share').textContent='✓ Lien copié';setTimeout(()=>{$('share').textContent='🔗 Copier le lien de ce scénario'},1800)}catch(e){prompt('Copie ce lien :',url)}};
try{if(location.hash.startsWith('#s=')){let s=JSON.parse(decodeURIComponent(location.hash.slice(3)));if(Array.isArray(s.candidates)&&s.candidates.length>=2&&s.candidates.length<=50&&s.candidates.every(c=>typeof c.id==='string'&&typeof c.name==='string'&&Number.isFinite(+c.v))){const sharedConfig=pollData.configurations.find(c=>c.id===s.configurationId);if(sharedConfig){activeConfig=sharedConfig;defaults=defaultsFor(activeConfig);updateConfigurationMetadata(activeConfig);if(configSelector)configSelector.value=activeConfig.id}state={configurationId:sharedConfig?.id||activeConfig.id,candidates:s.candidates.map(c=>({id:c.id.slice(0,30),name:c.name.slice(0,60),v:Math.min(100,Math.max(0,+c.v)),status:c.status||candidateById[c.id]?.status||'envisaged'})),a:s.a,b:s.b,transfers:s.transfers&&typeof s.transfers==='object'?s.transfers:{}};for(let c of state.candidates){let t=state.transfers[c.id];if(!Array.isArray(t)||t.length!==2||!t.every(x=>Number.isFinite(x)&&x>=0&&x<=100)||t[0]+t[1]>100)delete state.transfers[c.id]};counter=100}}}catch(e){console.warn('Lien invalide, valeurs initiales utilisées')};render();
})().catch(error=>{console.error(error);const message=document.createElement('p');message.className='notice warning';message.textContent='Impossible de charger les fichiers de données. Ouvre le simulateur avec un serveur web local ou sur Netlify.';document.querySelector('main')?.prepend(message)});

