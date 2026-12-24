'use strict';
/* ===== helpers de render ===== */
const lblChip=l=>`<span class="chip" style="background:${l.color}" title="${esc(l.name)}">${esc(l.name)}</span>`;
function coverCss(c){const v=c.cover;if(!v)return '';return v.type==='color'?`background:${v.value}`:v.type==='img'?`background-image:url(${esc(v.url)})`:''}
function fieldVal(c,f){const v=(c.fields||{})[f.id];if(v===undefined||v===''||v===false&&f.type!=='checkbox')return '';if(f.type==='select'){const o=(f.options||[]).find(x=>x.id===v);return o?o.name:''}if(f.type==='checkbox')return v?'Sim':'Não';if(f.type==='date')return fmtD(v);if(f.type==='number')return Number(v).toLocaleString('pt-BR');return String(v)}
function cardFace(p){
 const c=p.card,b=S.boards[c.boardId],{t,d}=clProg(c);const cvr=c.cover;
 const lbls=(c.labels||[]).map(labelById).filter(Boolean);const mem=(c.members||[]).map(memberById).filter(Boolean);
 const fronts=(b?.fields||[]).filter(f=>f.front).map(f=>({f,v:fieldVal(c,f)})).filter(x=>x.v);
 let bd='';
 if((c.followers||[]).includes(UI.me))bd+=`<span class="bd" title="Seguindo">👁</span>`;
 if((c.votes||[]).length)bd+=`<span class="bd" title="Votos">👍 ${c.votes.length}</span>`;
 if(c.due)bd+=`<span class="bd due ${dueState(c)}" title="Entrega">🕒 ${fmtD(c.due,1)}</span>`;else if(c.start)bd+=`<span class="bd" title="Início">▶ ${fmtD(c.start)}</span>`;
 if(c.desc)bd+=`<span class="bd" title="Tem descrição">≡</span>`;
 if((c.comments||[]).length)bd+=`<span class="bd">💬 ${c.comments.length}</span>`;
 if((c.attachments||[]).length)bd+=`<span class="bd">📎 ${c.attachments.length}</span>`;
 if(t)bd+=`<span class="bd cl ${d===t?'full':''}">☑ ${d}/${t}</span>`;
 if(c.loc)bd+=`<span class="bd" title="${esc(c.loc.name||'')}">📍</span>`;
 if((c.mirrors||[]).length||p.mirror)bd+=`<span class="bd" title="${p.mirror?'Espelho do quadro '+esc(S.boards[c.boardId]?.name||''):'Espelhado em outros quadros'}">🔁</span>`;
 if((c.deps||[]).length)bd+=`<span class="bd" title="Depende de outros cartões">⛓ ${c.deps.length}</span>`;
 for(const x of fronts)bd+=`<span class="bd" title="${esc(x.f.name)}">${esc(x.f.name)}: <b>${esc(x.v)}</b></span>`;
 const cover=cvr?(cvr.type==='color'?`<div class="cv" style="background:${cvr.value}"></div>`:`<div class="cvimg" style="background-image:url(${esc(cvr.url)})"></div>`):'';
 return `<div class="card ${c.dueDone&&c.due?'done':''}" data-act="opencard" data-id="${c.id}" ${canEdit(b)?'data-drag="card"':''} ${p.mirror?'data-mirror="1"':''}>${cover}<div class="cb">${lbls.length?`<div class="chips">${lbls.map(lblChip).join('')}</div>`:''}<div class="ct">${esc(c.title)}</div>${bd||mem.length?`<div class="badges">${bd}<span class="avatars">${mem.map(m=>avatar(m,'sm')).join('')}</span></div>`:''}</div></div>`}

function scopeBoards(){return UI.scope==='all'?visibleBoards().filter(b=>!b.archived):[S.boards[UI.boardId]].filter(Boolean)}
function scopeCards(){const seen=new Set(),out=[];for(const b of scopeBoards())for(const p of placements(b.id)){if(p.card.archived||!cardMatches(p.card))continue;if(seen.has(p.card.id))continue;seen.add(p.card.id);out.push(p)}return out}
const sortLists=(b)=>listsOf(b);

/* ===== quadro (kanban) ===== */
function renderBoardCols(b){
 const edit=canEdit(b);const pls=placements(b.id).filter(p=>!p.card.archived&&cardMatches(p.card));
 const me_=UI.me;
 let h=`<div class="lists">`;
 for(const l of sortLists(b)){
  const items=pls.filter(p=>p.listId===l.id).sort((a,b)=>a.pos-b.pos);const total=placements(b.id).filter(p=>p.listId===l.id&&!p.card.archived).length;
  const over=l.wip&&total>l.wip;
  h+=`<div class="list" data-id="${l.id}"><div class="lhead" ${edit?'data-drag="list" data-id="'+l.id+'"':''}><input value="${esc(l.name)}" data-act="renlist" data-id="${l.id}" ${edit?'':'readonly'} aria-label="Nome da lista"><span class="lcount ${over?'over':''}" title="${l.wip?'Limite WIP: '+l.wip:''}">${filterOn()?items.length+'/':''}${total}${l.wip?'/'+l.wip:''}</span>${(l.followers||[]).includes(me_)?'<span title="Seguindo">👁</span>':''}<button class="btn ghost iconbtn" data-act="listmenu" data-id="${l.id}" aria-label="Menu da lista">⋯</button></div>
  <div class="cards" data-list="${l.id}">${items.map(cardFace).join('')}</div>
  ${UI.composer===l.id?`<div class="composer"><textarea data-keep id="newcard" placeholder="Título do cartão… (Enter para criar)" data-list="${l.id}"></textarea><div class="row" style="margin-top:6px"><button class="btn primary sm" data-act="addcard" data-id="${l.id}">Adicionar</button><button class="btn ghost sm" data-act="closecomposer">✕</button>${(b.cardTemplates||[]).length?`<button class="btn sm grow" data-act="ctplpick" data-id="${l.id}">Usar modelo…</button>`:''}</div></div>`:edit?`<button class="add" data-act="opencomposer" data-id="${l.id}">＋ Adicionar cartão</button>`:''}</div>`}
 h+=edit?(UI.addingList?`<div class="addlist-form"><input data-keep id="newlist" placeholder="Nome da lista…" style="width:100%"><div class="row" style="margin-top:6px"><button class="btn primary sm" data-act="addlist">Adicionar lista</button><button class="btn ghost sm" data-act="closeaddlist">✕</button></div></div>`:`<button class="addlist" data-act="openaddlist">＋ Adicionar outra lista</button>`):'';
 return h+'</div>'}

/* ===== tabela ===== */
function renderTable(b){
 const ps=scopeCards();const fields=UI.scope==='board'?(b.fields||[]):[];
 const cols=[['title','Cartão'],['board','Quadro'],['list','Lista'],['members','Membros'],['labels','Etiquetas'],['start','Início'],['due','Entrega'],['check','Checklist'],['votes','Votos'],...fields.map(f=>['f:'+f.id,f.name])];
 const key=(p,k)=>{const c=p.card;if(k==='title')return c.title.toLowerCase();if(k==='board')return (S.boards[p.boardId]?.name||'').toLowerCase();if(k==='list')return listName(p.boardId,p.listId).toLowerCase();if(k==='members')return (c.members||[]).map(i=>memberById(i)?.name||'').join(',');if(k==='labels')return (c.labels||[]).map(i=>labelById(i)?.name||'').join(',');if(k==='start')return c.start||'9';if(k==='due')return c.due||'9';if(k==='check'){const x=clProg(c);return x.t?x.d/x.t:-1}if(k==='votes')return (c.votes||[]).length;if(k.startsWith('f:')){const f=fields.find(x=>x.id===k.slice(2));const v=fieldVal(c,f);return f.type==='number'?+(c.fields[f.id]||0):v.toLowerCase()}return ''};
 const {k,d}=UI.sort;ps.sort((a,b)=>{const x=key(a,k),y=key(b,k);return (x>y?1:x<y?-1:0)*d});
 return `<div class="tbl-wrap"><table class="tbl"><thead><tr>${cols.map(([ck,n])=>`<th data-act="sort" data-k="${ck}">${esc(n)}${UI.sort.k===ck?(UI.sort.d>0?' ▲':' ▼'):''}</th>`).join('')}</tr></thead><tbody>${ps.map(p=>{const c=p.card;return `<tr data-act="opencard" data-id="${c.id}"><td><b>${esc(c.title)}</b></td><td>${esc(S.boards[p.boardId]?.name||'')}</td><td>${esc(listName(p.boardId,p.listId))}</td><td><span class="avatars">${(c.members||[]).map(i=>avatar(memberById(i),'sm')).join('')}</span></td><td>${(c.labels||[]).map(labelById).filter(Boolean).map(lblChip).join(' ')}</td><td>${fmtD(c.start)}</td><td>${c.due?`<span class="bd due ${dueState(c)}">${fmtD(c.due,1)}</span>`:''}</td><td>${(()=>{const x=clProg(c);return x.t?x.d+'/'+x.t:''})()}</td><td>${(c.votes||[]).length||''}</td>${fields.map(f=>`<td>${esc(fieldVal(c,f))}</td>`).join('')}</tr>`}).join('')||`<tr><td colspan="${cols.length}" class="empty">Nenhum cartão encontrado.</td></tr>`}</tbody></table></div>`}

/* ===== calendário ===== */
function renderCalendar(b){
 const ps=scopeCards().filter(p=>p.card.due);const by={};ps.forEach(p=>{const k=p.card.due.slice(0,10);(by[k]=by[k]||[]).push(p.card)});
 const d0=new Date(UI.calDate);let start,n,title;
 if(UI.calMode==='month'){const f=new Date(d0.getFullYear(),d0.getMonth(),1);start=addDays(f,-f.getDay());n=42;title=MONTHS[d0.getMonth()][0].toUpperCase()+MONTHS[d0.getMonth()].slice(1)+' de '+d0.getFullYear()}
 else{start=addDays(d0,-d0.getDay());n=7;const e=addDays(start,6);title=fmtD(ymd(start))+' – '+fmtD(ymd(e))}
 const today=ymd(new Date());let cells='';
 for(let i=0;i<n;i++){const d=addDays(start,i),k=ymd(d);const evs=(by[k]||[]).sort((a,b)=>a.due>b.due?1:-1);
  cells+=`<div class="day ${UI.calMode==='month'&&d.getMonth()!==d0.getMonth()?'other':''} ${k===today?'today':''}" data-day="${k}"><span class="dn">${d.getDate()}</span>${evs.map(c=>{const lb=(c.labels||[]).map(labelById).find(Boolean);return `<span class="cev ${c.dueDone?'done':''}" style="${lb?'background:'+lb.color+(lb.color==='#f2d600'?';color:#333':''):''}" data-act="opencard" data-id="${c.id}" ${canEdit(S.boards[c.boardId])?'data-drag="cal"':''} title="${esc(c.title)}">${c.due.length>10?c.due.slice(11,16)+' ':''}${esc(c.title)}</span>`}).join('')}</div>`}
 return `<div class="cal"><div class="row" style="margin-bottom:8px"><button class="btn sm" data-act="calprev">‹</button><button class="btn sm" data-act="caltoday">Hoje</button><button class="btn sm" data-act="calnext">›</button><b style="margin-left:6px">${esc(title)}</b><span class="grow"></span><div class="views" style="background:var(--surface3)"><button class="${UI.calMode==='month'?'on':''}" style="color:var(--text)" data-act="calmode" data-m="month">Mês</button><button class="${UI.calMode==='week'?'on':''}" style="color:var(--text)" data-act="calmode" data-m="week">Semana</button></div></div><div class="calgrid" style="${UI.calMode==='week'?'grid-auto-rows:minmax(300px,1fr)':''}">${['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'].map(x=>`<div class="dow">${x}</div>`).join('')}${cells}</div><div class="small muted" style="margin-top:6px">Arraste um cartão para outro dia para mudar a data de entrega. ${ps.length?'':'Nenhum cartão com data de entrega no escopo atual.'}</div></div>`}

/* ===== timeline ===== */
const TLW={day:38,week:16,month:5};
function tlRange(ps){let mn=null,mx=null;const t=new Date();t.setHours(0,0,0,0);ps.forEach(p=>{const s=parseD(p.card.start||p.card.due),e=parseD(p.card.due||p.card.start);if(!mn||s<mn)mn=s;if(!mx||e>mx)mx=e});if(!mn){mn=t;mx=addDays(t,30)}if(t<mn)mn=t;if(t>mx)mx=t;mn=addDays(mn,-7);mx=addDays(mx,21);mn.setHours(0,0,0,0);mx.setHours(0,0,0,0);return[mn,mx]}
function renderTimeline(b){
 const all=scopeCards();const ps=all.filter(p=>p.card.start||p.card.due);const nod=all.length-ps.length;const W=TLW[UI.tlZoom],LW=230;
 const [mn,mx]=tlRange(ps);const days=Math.round((mx-mn)/864e5)+1;const tw=days*W;
 const dayX=d=>Math.round((new Date(d.getFullYear(),d.getMonth(),d.getDate())-mn)/864e5)*W;
 let scale='';for(let i=0;i<days;i++){const d=addDays(mn,i);let lab=null;if(UI.tlZoom==='day')lab=d.getDate()+' '+['D','S','T','Q','Q','S','S'][d.getDay()]+(d.getDate()===1?' '+MONTHS[d.getMonth()].slice(0,3):'');else if(UI.tlZoom==='week'&&d.getDay()===1)lab=fmtD(ymd(d));else if(UI.tlZoom==='month'&&d.getDate()===1)lab=MONTHS[d.getMonth()].slice(0,3)+' '+String(d.getFullYear()).slice(2);if(lab)scale+=`<div class="tl-scale" style="left:${LW+i*W}px">${esc(lab)}</div>`}
 const rows=[],pos={};let y=44;
 const groups=UI.scope==='all'?scopeBoards().map(bb=>({name:bb.name,items:ps.filter(p=>p.boardId===bb.id)})):sortLists(b).map(l=>({name:l.name,items:ps.filter(p=>p.listId===l.id)}));
 let body='';
 for(const g of groups){if(!g.items.length)continue;body+=`<div class="tl-rowx gh" style="width:${LW+tw}px"><div class="tl-lab gh">${esc(g.name)}</div></div>`;y+=34;
  for(const p of g.items.sort((a,b)=>(a.card.start||a.card.due)>(b.card.start||b.card.due)?1:-1)){const c=p.card;const s=parseD(c.start||c.due),e=parseD(c.due||c.start);const x=dayX(s),w=Math.max(W,dayX(e)-x+W);const lb=(c.labels||[]).map(labelById).find(Boolean);pos[c.id]={x:LW+x,w,y:y+17};
   body+=`<div class="tl-rowx" style="width:${LW+tw}px"><div class="tl-lab" data-act="opencard" data-id="${c.id}" title="${esc(c.title)}">${esc(c.title)}</div><div class="tl-bar" data-id="${c.id}" data-x="${x}" style="left:${LW+x}px;width:${w}px;top:6px;${lb?'background:'+lb.color+(lb.color==='#f2d600'?';color:#333':''):''};${c.dueDone?'opacity:.55':''}" title="${esc(c.title)}">${w<110?`<span class="tx">${esc(c.title)}</span>`:esc(c.title)}<span class="rs"></span></div></div>`;y+=34}}
 let svg='';const lines=[];
 for(const p of ps){const c=p.card;for(const d of c.deps||[]){const a=pos[d],bb=pos[c.id];if(a&&bb){const x1=a.x+a.w,y1=a.y,x2=bb.x,y2=bb.y;const mx_=Math.max(x1+10,x2-10);lines.push(`<path d="M${x1} ${y1} H${mx_} V${y2} H${x2}" fill="none" stroke="#7c3aed" stroke-width="1.6" marker-end="url(#ar)"/>`)}}}
 svg=`<svg style="position:absolute;left:0;top:0;pointer-events:none;z-index:3" width="${LW+tw}" height="${y}"><defs><marker id="ar" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8z" fill="#7c3aed"/></marker></defs>${lines.join('')}</svg>`;
 const tx=LW+dayX(new Date());
 return `<div class="vbar"><span class="muted">Zoom:</span>${['day','week','month'].map(z=>`<button class="pill ${UI.tlZoom===z?'on':''}" data-act="tlzoom" data-z="${z}">${{day:'Dia',week:'Semana',month:'Mês'}[z]}</button>`).join('')}<span class="small muted">Arraste a barra para mover as datas; puxe a borda direita para alterar o prazo. Dependências são definidas no cartão.${nod?` ${nod} cartão(ões) sem datas não aparecem aqui.`:''}</span></div><div style="height:calc(100% - 45px)"><div class="tl" id="tl"><div class="tl-in" style="width:${LW+tw}px"><div class="tl-head" style="width:${LW+tw}px"><div class="tl-lab" style="position:sticky;left:0;height:44px;z-index:7;color:var(--text2)">Cartões</div>${scale}</div><div class="tl-today" style="left:${tx}px"></div>${body||'<div class="empty">Nenhum cartão com datas. Defina início/entrega nos cartões.</div>'}${svg}</div></div></div>`}
function bindTimeline(){
 const tl=$('#tl');if(!tl)return;const W=TLW[UI.tlZoom];
 $$('.tl-bar',tl).forEach(bar=>{bar.addEventListener('pointerdown',e=>{const c=S.cards[bar.dataset.id];if(!c||!canEdit(S.boards[c.boardId]))return;e.preventDefault();const rs=e.target.classList.contains('rs');const x0=e.clientX,l0=parseFloat(bar.style.left),w0=parseFloat(bar.style.width);let dd=0,moved=false;
  const mv=ev=>{const dx=ev.clientX-x0;if(Math.abs(dx)>3)moved=true;dd=Math.round(dx/W);if(rs)bar.style.width=Math.max(W,w0+dd*W)+'px';else bar.style.left=(l0+dd*W)+'px'};
  const up=ev=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);if(!moved){openCard(c.id);return}if(!dd)return;const sh=(s)=>{const d=parseD(s);if(!d)return s;const n=addDays(d,dd);return s.length>10?ymd(n)+s.slice(10):ymd(n)};
   if(rs){if(c.due)c.due=sh(c.due);else c.start=sh(c.start)}else{if(c.start)c.start=sh(c.start);if(c.due)c.due=sh(c.due)}
   if(c.start&&c.due&&c.start>c.due.slice(0,10))c.start=c.due.slice(0,10);logAct(c,'ajustou as datas na timeline');saveCard(c.id);rerender()};
  addEventListener('pointermove',mv);addEventListener('pointerup',up)})})}

/* ===== dashboard ===== */
function barChart(title,rows,colorFn){const mx=Math.max(1,...rows.map(r=>r.v));return `<div class="chartc"><h4>${esc(title)}</h4>${rows.length?rows.map(r=>`<div class="bar" title="${esc(r.n)}: ${r.v}"><span class="lab">${esc(r.n)}</span><div class="trk"><div class="fill" style="width:${r.v/mx*100}%;${colorFn?'background:'+colorFn(r):''}"></div></div><span class="v">${r.v}</span></div>`).join(''):'<div class="muted small">Sem dados.</div>'}</div>`}
function renderDashboard(b){
 const ps=scopeCards();const t=new Date();const tot=ps.length;const done=ps.filter(p=>p.card.dueDone&&p.card.due).length;const over=ps.filter(p=>dueState(p.card)==='over').length;const noMem=ps.filter(p=>!(p.card.members||[]).length).length;const noDue=ps.filter(p=>!p.card.due).length;
 const byList={};ps.forEach(p=>{const k=UI.scope==='all'?(S.boards[p.boardId]?.name+' › '+listName(p.boardId,p.listId)):listName(p.boardId,p.listId);byList[k]=(byList[k]||0)+1});
 const listRows=UI.scope==='all'?Object.entries(byList).map(([n,v])=>({n,v})):sortLists(b).map(l=>({n:l.name,v:byList[l.name]||0}));
 const mem={};ps.forEach(p=>{(p.card.members||[]).forEach(i=>mem[i]=(mem[i]||0)+1);if(!(p.card.members||[]).length)mem['—']=(mem['—']||0)+1});
 const memRows=Object.entries(mem).map(([i,v])=>({n:memberById(i)?.name||'Sem responsável',v,c:memberById(i)?.color})).sort((a,b)=>b.v-a.v);
 const lb={};ps.forEach(p=>{const ls=(p.card.labels||[]).map(labelById).filter(Boolean);if(!ls.length)lb['Sem etiqueta|#8a91a1']=(lb['Sem etiqueta|#8a91a1']||0)+1;ls.forEach(l=>{const k=l.name+'|'+l.color;lb[k]=(lb[k]||0)+1})});
 const lbRows=Object.entries(lb).map(([k,v])=>({n:k.split('|')[0],v,c:k.split('|')[1]})).sort((a,b)=>b.v-a.v);
 const bk={'Atrasados':0,'Hoje':0,'Próximos 7 dias':0,'Depois':0,'Concluídos':0,'Sem data':0};
 ps.forEach(p=>{const c=p.card;if(!c.due){bk['Sem data']++;return}if(c.dueDone){bk['Concluídos']++;return}const d=parseD(c.due);if(d<t)bk['Atrasados']++;else if(ymd(d)===ymd(t))bk['Hoje']++;else if(d<addDays(t,8))bk['Próximos 7 dias']++;else bk['Depois']++});
 const dueRows=Object.entries(bk).map(([n,v])=>({n,v}));
 return `<div class="dash"><div class="kpis"><div class="kpi"><b>${tot}</b><span>Cartões</span></div><div class="kpi"><b>${done}</b><span>Concluídos</span></div><div class="kpi"><b style="color:${over?'var(--danger)':'inherit'}">${over}</b><span>Atrasados</span></div><div class="kpi"><b>${noMem}</b><span>Sem responsável</span></div><div class="kpi"><b>${noDue}</b><span>Sem data</span></div></div>
 ${barChart('Cartões por lista',listRows)}${barChart('Cartões por membro',memRows,r=>r.c)}${barChart('Cartões por etiqueta',lbRows,r=>r.c)}${barChart('Cartões por data de entrega',dueRows,r=>r.n==='Atrasados'?'#ec4647':r.n==='Concluídos'?'#008a17':r.n==='Sem data'?'#8a91a1':'#257de0')}</div>`}

/* ===== mapa ===== */
const proj=(lng,lat)=>[(lng+180)/360*1000,(90-lat)/180*500];
function renderMap(b){
 const ps=scopeCards();const loc=ps.filter(p=>p.card.loc),no=ps.filter(p=>!p.card.loc);const edit=canEdit(b);
 const land=LAND.map(poly=>`<polygon class="land" points="${poly.map(([x,y])=>proj(x,y).join(',')).join(' ')}"/>`).join('');
 let grid='';for(let lng=-150;lng<=180;lng+=30){const x=proj(lng,0)[0];grid+=`<line x1="${x}" x2="${x}" y1="0" y2="500" stroke="var(--line)" stroke-width=".3"/>`}for(let lat=-60;lat<=90;lat+=30){const y=proj(0,lat)[1];grid+=`<line y1="${y}" y2="${y}" x1="0" x2="1000" stroke="var(--line)" stroke-width=".3"/>`}
 const pins=loc.map(p=>{const[c_x,c_y]=proj(p.card.loc.lng,p.card.loc.lat);const lb=(p.card.labels||[]).map(labelById).find(Boolean);return `<g class="pin" data-act="opencard" data-id="${p.card.id}"><title>${esc(p.card.title)}${p.card.loc.name?' — '+esc(p.card.loc.name):''}</title><circle cx="${c_x}" cy="${c_y}" r="7" fill="${lb?lb.color:'#2563eb'}"/></g>`}).join('');
 return `<div class="mapv"><div class="mapside"><b>Sem localização (${no.length})</b><div class="small muted" style="margin:4px 0 8px">${edit?'Selecione um cartão e clique no mapa para posicioná-lo.':''}</div>${no.map(p=>`<div class="mapitem ${UI.mapSel===p.card.id?'sel':''}" data-act="mapsel" data-id="${p.card.id}">${esc(p.card.title)}</div>`).join('')||'<div class="muted small">Todos os cartões têm local.</div>'}<hr style="border:0;border-top:1px solid var(--line);margin:12px 0"><b>Com localização (${loc.length})</b>${loc.map(p=>`<div class="mapitem" data-act="opencard" data-id="${p.card.id}">📍 ${esc(p.card.title)}<div class="small muted">${esc(p.card.loc.name||p.card.loc.lat.toFixed(2)+', '+p.card.loc.lng.toFixed(2))}</div></div>`).join('')}</div>
 <div class="mapmain"><svg id="mapsvg" viewBox="0 0 1000 500" preserveAspectRatio="xMidYMid meet" style="cursor:${UI.mapSel?'crosshair':'default'}"><rect width="1000" height="500" fill="transparent" id="maprect"/>${grid}${land}${pins}</svg><div class="small muted" style="position:absolute;left:10px;bottom:6px">Mapa esquemático (sem imagens externas) · cada ponto usa a cor da primeira etiqueta</div></div></div>`}
function bindMap(){const sv=$('#mapsvg');if(!sv)return;sv.addEventListener('click',e=>{if(!UI.mapSel||e.target.closest('.pin'))return;const c=S.cards[UI.mapSel];if(!c||!canEdit(S.boards[c.boardId]))return;const pt=sv.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const q=pt.matrixTransform(sv.getScreenCTM().inverse());const lng=q.x/1000*360-180,lat=90-q.y/500*180;if(lng<-180||lng>180||lat<-90||lat>90)return;c.loc={lat:+lat.toFixed(3),lng:+lng.toFixed(3),name:''};logAct(c,'definiu a localização no mapa');saveCard(c.id);UI.mapSel=null;rerender()})}
