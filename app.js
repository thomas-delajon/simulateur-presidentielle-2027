const portraitFiles=Object.freeze({"x19": ["Natacha Polony", "x19.webp"], "x13": ["François Ruffin", "x13.webp"], "x20": ["Karim Bouamrane", "x20.webp"], "x17": ["Juan Branco", "x17.webp"], "c2": ["Jean-Luc Mélenchon", "c2.webp"], "x18": ["Ségolène Royal", "x18.webp"], "x16": ["Dominique de Villepin", "x16.webp"], "c0": ["Marine Le Pen", "c0.webp"], "x14": ["François Hollande", "x14.webp"], "x15": ["Olivier Faure", "x15.webp"], "c5": ["Éric Zemmour", "c5.webp"], "c3": ["Raphaël Glucksmann", "c3.webp"], "c4": ["Bruno Retailleau", "c4.webp"], "c1": ["Édouard Philippe", "c1.webp"], "c6": ["Marine Tondelier", "c6.webp"], "c9": ["Nathalie Arthaud", "c9.webp"], "c8": ["Nicolas Dupont-Aignan", "c8.webp"], "c7": ["Fabien Roussel", "c7.webp"], "x12": ["David Lisnard", "x12.webp"], "x11": ["Gabriel Attal", "x11.webp"], "x22": ["Bruno Le Maire", "x22.webp"], "x23": ["Jean Lassalle", "x23.webp"], "x21": ["Xavier Bertrand", "x21.webp"], "x10": ["Jordan Bardella", "x10.webp"], "x24": ["Teddy Riner", "x24.webp"], "x25": ["François Asselineau", "x25.webp"]});
function portrait(c){const entry=c&&Object.hasOwn(portraitFiles,c.id)&&portraitFiles[c.id];if(!entry||entry[0]!==c.name)return '';return `<img class="candidate-portrait" src="/portraits/${entry[1]}" alt="" width="44" height="44" decoding="async" loading="lazy">`}
function setPortrait(id,c){const slot=document.getElementById(id);const content=portrait(c);if(slot.dataset.portrait!==content){slot.innerHTML=content;slot.dataset.portrait=content}slot.hidden=!content}

(async function boot(){
'use strict';
const [candidateData,pollData,scenarioData]=await Promise.all(['/data/candidates.json','/data/polls.json','/data/scenarios.json'].map(url=>fetch(url).then(r=>{if(!r.ok)throw Error('Chargement des données impossible : '+url);return r.json()})));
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
  const dateLabel=config.automaticFor?'Moyenne mise à jour le':'Publié le';
  document.getElementById('poll-base').textContent=`${dateLabel} ${dateFR(config.sourceDate)} · Terrain ${field}`;
  if(sourceNote.lastChild?.nodeType===Node.TEXT_NODE)sourceNote.lastChild.textContent=` · ${dateLabel} ${dateFR(config.sourceDate)}.`;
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
let flowEditorId=null;
function transferInputs(c,a,b,scope){
 const rates=state.transfers[c.id];
 return `<div class="transfer-grid">${[a,b].map((name,i)=>`<div><label for="${scope}-${esc(c.id)}-${i}">Vers ${esc(name)} <strong data-rate="${esc(c.id)}:${i}">${rates[i]} %</strong></label><input id="${scope}-${esc(c.id)}-${i}" type="range" min="0" max="100" step="5" value="${rates[i]}" data-transfer="${esc(c.id)}" data-side="${i}" aria-label="Report ${esc(c.name)} vers ${esc(name)}"></div>`).join('')}</div><div class="muted transfer-remainder">Blanc / nul / abstention : <strong data-remainder="${esc(c.id)}">${100-rates[0]-rates[1]} %</strong></div>`;
}
function renderTransfers(vals){
 const a=vals[0],b=vals[1];
 $('transfers').innerHTML=vals.filter(c=>c.id!==state.a&&c.id!==state.b).map(c=>`<div class="transfer"><h3 class="transfer-identity">${portrait(c)}<span>${esc(c.name)} · ${fmt(c.p)} % au premier tour</span></h3>${transferInputs(c,a.name,b.name,'report')}</div>`).join('');
 renderFlowEditor(vals);
}
function renderFlowEditor(vals){
 const editor=$('flow-editor'),fields=$('flow-editor-fields');
 const choice=vals.find(c=>c.id===flowEditorId&&c.id!==state.a&&c.id!==state.b&&c.p>0);
 if(!choice){
  flowEditorId=null;editor.hidden=true;fields.replaceChildren();return;
 }
 $('flow-editor-heading').textContent='Reports · '+choice.name;
 fields.innerHTML=transferInputs(choice,vals[0].name,vals[1].name,'quick-report');
 editor.hidden=false;
}
function toggleFlowEditor(id,keyboard=false){
 const previous=flowEditorId;
 flowEditorId=flowEditorId===id?null:id;
 renderFlowEditor(shares());drawVoteFlow();
 if(flowEditorId){
  $('flow-editor').scrollIntoView({block:'nearest'});
  if(keyboard)$('flow-editor-fields').querySelector('input')?.focus({preventScroll:true});
 }else if(keyboard&&previous){
  $('flow-chart').querySelector(`[data-flow-source="${CSS.escape(previous)}"]`)?.focus();
 }
}
$('flow-chart').addEventListener('click',e=>{
 const button=e.target.closest('[data-flow-source]');
 if(button)toggleFlowEditor(button.dataset.flowSource);
});
$('flow-chart').addEventListener('keydown',e=>{
 const button=e.target.closest('[data-flow-source]');
 if(button&&(e.key==='Enter'||e.key===' ')){e.preventDefault();toggleFlowEditor(button.dataset.flowSource,true)}
});
$('flow-editor').querySelector('.flow-editor-close').addEventListener('click',e=>toggleFlowEditor(flowEditorId,e.detail===0));
$('flow-editor').addEventListener('keydown',e=>{
 if(e.key==='Escape'){e.preventDefault();toggleFlowEditor(flowEditorId,true)}
});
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
 const focusedSource=chart.contains(document.activeElement)?document.activeElement?.dataset?.flowSource:null;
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
 const sourceHeight=rows.reduce((s,r)=>s+Math.max(r.eliminated?20:14,r.p*scale),0)+Math.max(0,rows.length-1)*sourceGap;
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
   const height=r.p*scale,slot=Math.max(r.eliminated?20:14,height),y=sy+(slot-height)/2;
   let from=y;
   for(let j=0;j<3;j++){
     const v=r.values[j];
     if(v<=0)continue;
     const target=targets[j],end=target.next,k=v*scale, x=left+bw;
     paths.push(`<path class="flow-ribbon${flowEditorId?(r.id===flowEditorId?' is-selected':' is-other'):''}" fill="${flowColors[j]}" d="M${x},${from} C${m1},${from} ${m2},${end} ${right},${end} L${right},${end+k} C${m2},${end+k} ${m1},${from+k} ${x},${from+k} Z"><title>${esc(r.name)} → ${esc(names[j])} : ${fmt(v)} voix sur 100 au premier tour</title></path>`);
     from+=k;target.next+=k;
   }
   const label=fit(short?flowName(r.name):r.name,left-6);
   const interactive=r.eliminated;
   const node=`<rect class="flow-source-node" x="${left}" y="${y}" width="${bw}" height="${height}" rx="1"/>`;
   const labelText=`<text x="${left-5}" y="${sy+slot/2}" text-anchor="end" dominant-baseline="central"><title>${esc(r.name)}</title>${esc(label)}</text>`;
   if(interactive){
    sources.push(`<g class="flow-source-button" tabindex="0" role="button" aria-label="Régler les reports de ${esc(r.name)}" aria-controls="flow-editor" aria-expanded="${r.id===flowEditorId}" data-flow-source="${esc(r.id)}"><rect class="flow-source-hit" x="1" y="${sy-1.5}" width="${left-2}" height="${slot+3}" rx="5"/>${labelText}</g>${node}`);
   }else sources.push(node+labelText);
   sy+=slot+sourceGap;
 }
 targets.forEach((t,j)=>{
   const label=j===2?'Non exprimés':(short?flowName(names[j]):names[j]);
   const tx=right+bw+4, mid=t.y+t.height/2;
   const content=short&&j===2?`<tspan x="${tx}" y="${mid-6}">Non</tspan><tspan x="${tx}" y="${mid+6}">exprimés</tspan>`:esc(fit(label,w-right-bw-5));
   targetNodes.push(`<rect x="${right}" y="${t.y}" width="${bw}" height="${t.height}" rx="1" fill="${flowColors[j]}"/><text x="${tx}" y="${mid}" dominant-baseline="central"><title>${esc(names[j])}</title>${content}</text>`);
 });
 chart.innerHTML=`<title id="flow-title">Graphique des reports de voix</title><desc id="flow-description">Les bandes relient chaque électorat du premier tour à sa destination au second tour. Les chiffres détaillés sont disponibles sous le graphique.</desc>${paths.join('')}${sources.join('')}${targetNodes.join('')}`;
 if(focusedSource)chart.querySelector(`[data-flow-source="${CSS.escape(focusedSource)}"]`)?.focus({preventScroll:true});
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
   return {id:c.id,name:c.name,p:c.p,eliminated:c.id!==a.id&&c.id!==b.id,values:rates.map(v=>c.p*v/100)};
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
function syncStickyResult(){
 const scores=$('main-result-bar'),sticky=$('sticky-result');
 const visible=scores.getBoundingClientRect().bottom<=0;
 if(sticky.classList.contains('visible')===visible)return;
 sticky.classList.toggle('visible',visible);
 sticky.inert=!visible;
 sticky.setAttribute('aria-hidden',String(!visible));
}
function syncStickyClearance(){
 document.documentElement.style.setProperty('--sticky-clearance',`${Math.ceil($('sticky-result').getBoundingClientRect().height)+12}px`);
 syncStickyResult();
}
syncStickyClearance();
if(typeof ResizeObserver==='function')new ResizeObserver(syncStickyClearance).observe($('sticky-result'));
function add(name){if(!name||state.candidates.some(c=>c.name.toLowerCase()===name.toLowerCase()))return;if(state.candidates.length>=50){alert('Un scénario peut contenir jusqu’à 50 candidats.');return}const known=candidateData.candidates.find(c=>c.name.toLowerCase()===name.toLowerCase());while(state.candidates.some(c=>c.id==='custom'+counter))counter++;state.candidates.push({id:known?.id||'custom'+counter++,name,v:0,status:known?.status||'envisaged'});render()}
$('candidates').addEventListener('input',e=>{let id=e.target.dataset.id;if(!id)return;let c=state.candidates.find(c=>c.id===id);if(!c)return;c.v=Math.min(100,Math.max(0,Number(e.target.value)||0));let peer=$('candidates').querySelector(`[data-id="${id}"][data-kind="${e.target.dataset.kind==='range'?'number':'range'}"]`);if(peer)peer.value=c.v;updateWithoutCandidates()});
function updateWithoutCandidates(){ensure();const vals=shares();renderRoundLeaders(vals);$('finalistNameA').textContent=vals[0]?.name||'—';$('finalistNameB').textContent=vals[1]?.name||'—';$('finalistPctA').textContent=fmt(vals[0]?.p||0)+' % au premier tour';$('finalistPctB').textContent=fmt(vals[1]?.p||0)+' % au premier tour';$('total').textContent=fmt(sum())+' %';$('status').textContent=Math.abs(sum()-100)<.11?'≈ 100 %':'Recalibré';$('bars').innerHTML=vals.map(c=>`<div class="barline"><div class="barhead"><span>${esc(c.name)}</span><b>${fmt(c.p)} %</b></div><div class="track"><div class="fill" style="width:${c.p}%"></div></div></div>`).join('');renderTransfers(vals);renderResult(vals)}
$('candidates').addEventListener('click',e=>{let id=e.target.dataset.remove;if(!id||state.candidates.length<=2)return;state.candidates=state.candidates.filter(c=>c.id!==id);delete state.transfers[id];let vals=shares();if(!state.candidates.some(c=>c.id===state.a)||!state.candidates.some(c=>c.id===state.b)) {state.a=vals[0].id;state.b=vals[1].id}render()});
function updateTransfer(e){
 const input=e.target,id=input.dataset.transfer,side=Number(input.dataset.side);
 if(!id||(side!==0&&side!==1)||!Object.hasOwn(state.transfers,id)||id===state.a||id===state.b)return;
 const t=state.transfers[id];
 t[side]=Number(input.value);
 if(t[0]+t[1]>100)t[1-side]=100-t[side];
 const key=CSS.escape(id);
 for(const el of [$('transfers'),$('flow-editor-fields')]){
  for(let k=0;k<2;k++){
   const slider=el.querySelector(`input[data-transfer="${key}"][data-side="${k}"]`);
   if(slider&&slider!==input)slider.value=t[k];
   const rate=el.querySelector(`[data-rate="${CSS.escape(id+':'+k)}"]`);
   if(rate)rate.textContent=t[k]+' %';
  }
  const remaining=el.querySelector(`[data-remainder="${key}"]`);
  if(remaining)remaining.textContent=(100-t[0]-t[1])+' %';
 }
 renderResult(shares());
}
$('transfers').addEventListener('input',updateTransfer);
$('flow-editor').addEventListener('input',updateTransfer);
let configSelector;
if(pollData.configurations.length>1){configSelector=document.createElement('select');configSelector.id='pollConfiguration';configSelector.setAttribute('aria-label','Configuration de candidatures des sondages');configSelector.className='poll-config-selector';pollData.configurations.forEach(config=>{const option=document.createElement('option');option.value=config.id;option.textContent=`${config.label} · ${config.sourceDate}`;configSelector.appendChild(option)});configSelector.value=activeConfig.id;document.querySelector('.top').appendChild(configSelector);configSelector.addEventListener('change',()=>{activeConfig=pollData.configurations.find(c=>c.id===configSelector.value);defaults=defaultsFor(activeConfig);state=structuredClone(defaults);flowEditorId=null;updateConfigurationMetadata(activeConfig);render()})}
window.addEventListener('scroll',syncStickyResult,{passive:true});window.addEventListener('resize',()=>{
 const a=state.candidates.find(c=>c.id===state.a),b=state.candidates.find(c=>c.id===state.b);
 if(a&&b){renderStickyFinalist('a',a);renderStickyFinalist('b',b)}
 syncStickyClearance();
});
function jumpToFlow(e){
 if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
 e.preventDefault();
 const heading=$('flow-heading');
 heading.scrollIntoView({block:'start'});
 heading.focus({preventScroll:true});
 syncStickyResult();
}
document.querySelector('.jump-reports').addEventListener('click',jumpToFlow);
$('sticky-flow-toggle').addEventListener('click',jumpToFlow);
function renderPresets(){const el=$('preset'),prior=el.value;
  el.replaceChildren(new Option('Ajouter une personnalité envisagée…',''));
  const added=new Set(state.candidates.map(c=>c.id));
  const names=candidateData.candidates.filter(c=>!added.has(c.id)).map(c=>c.name).sort((a,b)=>a.localeCompare(b,'fr'));
  for(const name of names)el.add(new Option(name,name));
  if(names.includes(prior))el.value=prior;
}$('addPreset').onclick=()=>add($('preset').value);$('addCustom').onclick=()=>{add($('custom').value.trim());$('custom').value=''};
$('custom').addEventListener('keydown',e=>{if(e.key==='Enter')$('addCustom').click()});$('reset').onclick=()=>{state=structuredClone(defaults);flowEditorId=null;counter=10;try{history.replaceState(null,'',location.pathname.startsWith('/s/')?'/':location.pathname+location.search)}catch(e){}render()};
// v1 wire format: config ID then ordered candidates with scores and both transfer rates.
const shareStatuses=['envisaged','official','declared','withdrawn','ineligible'];
const shareId=/^[A-Za-z0-9][A-Za-z0-9_-]{0,29}$/;
function encodeShare(s){
 const out=[], encoder=new TextEncoder(), float=new DataView(new ArrayBuffer(8));
 const str=value=>{let b=encoder.encode(value);if(b.length>255)throw Error('Texte trop long');out.push(b.length,...b)};
 const f64=value=>{float.setFloat64(0,value);for(let i=0;i<8;i++)out.push(float.getUint8(i))};
 const rate=value=>{if(Number.isInteger(value))out.push(value);else {out.push(255);f64(value)}};
 str(s.configurationId||'');out.push(s.candidates.length);
 for(const c of s.candidates){
  const n=Number(c.id.slice(1)), short=Number.isInteger(n)&&n>=0&&n<=253&&c.id===(n<10?'c':'x')+n;
  if(short)out.push(n);else{out.push(255);str(c.id)}
  const literal=candidateById[c.id]?.name!==c.name;
  const q=Math.round(c.v*10), score=q/10===c.v?q:1023;
  const bits=score|(Math.max(0,shareStatuses.indexOf(c.status))<<10)|(literal?8192:0);
  out.push(bits>>8,bits&255);if(score===1023)f64(c.v);
  if(literal)str(c.name);
  for(const v of (s.transfers[c.id]||defaultTransfer(c.id)))rate(v);
 }
 return '#v1='+btoa(String.fromCharCode(...out)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
function decodeShare(hash){
 if(hash.startsWith('#s=')&&hash.length<=128000)return JSON.parse(decodeURIComponent(hash.slice(3)));
 if(!hash.startsWith('#v1='))return null;
 const encoded=hash.slice(4);
 if(!/^[A-Za-z0-9_-]{1,16384}$/.test(encoded))throw Error('Lien trop long ou invalide');
 const bytes=Uint8Array.from(atob(encoded.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
 const decoder=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});
 const view=new DataView(bytes.buffer);let i=0;
 const take=n=>{if(i+n>bytes.length)throw Error('Lien tronqué');const start=i;i+=n;return start};
 const u8=()=>bytes[take(1)];
 const str=()=>{const n=u8(),start=take(n);return decoder.decode(bytes.subarray(start,start+n))};
 const f64=()=>view.getFloat64(take(8));
 const rate=()=>{const v=u8();return v===255?f64():v};
 const configurationId=str(),count=u8(),candidates=[],transfers=Object.create(null);
 if(count<2||count>50)throw Error('Nombre de candidats invalide');
 for(let j=0;j<count;j++){
  const code=u8(),id=code===255?str():(code<10?'c':'x')+code;
  const bits=view.getUint16(take(2)),score=bits&1023,status=shareStatuses[(bits>>10)&7];
  if(code===254||!status||(bits>>14)!==0||(score>1000&&score!==1023))throw Error('Candidat invalide');
  const v=score===1023?f64():score/10;
  const name=bits&8192?str():candidateById[id]?.name;
  candidates.push({id,name,v,status});
  transfers[id]=[rate(),rate()];
 }
 if(i!==bytes.length)throw Error('Lien invalide');
 return {configurationId,candidates,transfers};
}
function loadSharedScenario(shared){
 if(!shared)return;
 if(!Array.isArray(shared.candidates)||shared.candidates.length<2||shared.candidates.length>50)throw Error('Nombre de candidats invalide');
 const ids=new Set(),transfers=Object.create(null);
 const candidates=shared.candidates.map(c=>{
  if(!c||typeof c.id!=='string'||!shareId.test(c.id)||Object.hasOwn(Object.prototype,c.id)||ids.has(c.id)
    ||typeof c.name!=='string'||!c.name.trim()||!['string','number'].includes(typeof c.v)||!Number.isFinite(+c.v))throw Error('Candidat invalide');
  ids.add(c.id);
  const t=shared.transfers&&Object.hasOwn(shared.transfers,c.id)?shared.transfers[c.id]:null;
  if(Array.isArray(t)&&t.length===2&&t.every(x=>Number.isFinite(x)&&x>=0&&x<=100)&&t[0]+t[1]<=100)transfers[c.id]=t;
  return {id:c.id,name:c.name.slice(0,60),v:Math.min(100,Math.max(0,+c.v)),status:shareStatuses.includes(c.status)?c.status:candidateById[c.id]?.status||'envisaged'};
 });
 const config=pollData.configurations.find(c=>c.id===shared.configurationId);
 if(config){
  activeConfig=config;defaults=defaultsFor(config);updateConfigurationMetadata(config);
  if(configSelector)configSelector.value=config.id;
 }
 state={configurationId:config?.id||activeConfig.id,candidates,transfers};
 counter=100;
}
const shareButton=$('share'), shareNotice=$('share-notice');
const codePattern=/^[A-Za-z0-9_-]{9}$/;
function showShareNotice(message){
 shareNotice.textContent=message;
 shareNotice.hidden=!message;
}
function scenarioToShare(){
 return {
  version:1,configurationId:state.configurationId,
  candidates:state.candidates.map(({id,name,status,v})=>({id,name,status,v})),
  transfers:Object.fromEntries(state.candidates.map(({id})=>[id,state.transfers[id]||defaultTransfer(id)]))
 };
}
async function requestScenario(url,options={}){
 const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),3500);
 try{
  const response=await fetch(url,{...options,signal:abort.signal,redirect:'error'});
  if(!response.ok){const error=new Error('Lien indisponible');error.status=response.status;throw error}
  return await response.json();
 }finally{clearTimeout(timer)}
}
function compactLink(snapshot){
 const base=new URL('/',location.origin).href;
 try{
  const hash=encodeShare(snapshot);
  if(hash.length>16388)throw Error('Lien trop long');
  return base+hash;
 }catch(e){return base+'#s='+encodeURIComponent(JSON.stringify(snapshot))}
}
let copiedTimer;
shareButton.onclick=async()=>{
 clearTimeout(copiedTimer);
 shareButton.disabled=true;
 showShareNotice('');
 const snapshot=scenarioToShare();
 const fallback=compactLink(snapshot);
 shareButton.textContent='Création…';
 const link=requestScenario('/api/scenarios',{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(snapshot)
 }).then(({code})=>typeof code==='string'&&codePattern.test(code)
  ?{url:new URL('/s/'+code,location.origin).href,short:true}:{url:fallback,short:false},
 ()=>({url:fallback,short:false}));
 let clipboard;
 try{
  // Register clipboard access within the click on Safari, before the network response.
  if(typeof ClipboardItem==='function'&&navigator.clipboard?.write){
   try{clipboard=navigator.clipboard.write([new ClipboardItem({'text/plain':link.then(({url})=>new Blob([url],{type:'text/plain'}))})])
    .then(()=>true,()=>false)}catch(e){}
  }
  const {url,short}=await link;
  let copied=await clipboard;
  if(!copied){
   try{await navigator.clipboard.writeText(url);copied=true}catch(e){prompt('Copie ce lien :',url)}
  }
  shareButton.textContent=copied?'✓ Lien copié':'Partager ma config';
  if(!short)showShareNotice('Lien court indisponible. Le lien de secours ouvre le même scénario.');
  copiedTimer=setTimeout(()=>{shareButton.textContent='Partager ma config'},1800);
 }finally{shareButton.disabled=false}
};
const shortPath=location.pathname.match(/^\/s\/([A-Za-z0-9_-]{9})\/?$/);
if(shortPath){
 try{
  const saved=await requestScenario('/api/scenarios/'+shortPath[1]);
  if(saved?.version!==1)throw Error('Version de lien inconnue');
  loadSharedScenario(saved);
 }catch(e){
  showShareNotice(e.status===404?'Ce lien court n’existe pas. Le scénario par défaut est affiché.'
   :'Impossible de charger le lien court. Réessaie en actualisant la page.');
 }
}else if(location.hash){
 try{loadSharedScenario(decodeShare(location.hash))}catch(e){console.warn('Lien invalide, valeurs initiales utilisées')}
}
render();
})().catch(error=>{console.error(error);const message=document.createElement('p');message.className='notice warning';message.textContent='Impossible de charger les fichiers de données. Ouvre le simulateur avec un serveur web local ou sur Netlify.';document.querySelector('main')?.prepend(message)});

