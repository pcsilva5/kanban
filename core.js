'use strict';
/* ===== utilidades ===== */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const uid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-4);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone=o=>JSON.parse(JSON.stringify(o));
const now=()=>new Date().toISOString();
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const addDays=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const parseD=s=>{if(!s)return null;const d=new Date(s.length<=10?s+'T00:00:00':s);return isNaN(d)?null:d};
const fmtD=(s,time)=>{const d=parseD(s);if(!d)return '';const o={day:'2-digit',month:'short'};if(d.getFullYear()!==new Date().getFullYear())o.year='numeric';let r=d.toLocaleDateString('pt-BR',o).replace('.','');if(time&&s.length>10)r+=' '+pad(d.getHours())+':'+pad(d.getMinutes());return r};
const fmtDT=s=>{const d=new Date(s);return d.toLocaleDateString('pt-BR',{day:'2-digit',month:'short'}).replace('.','')+' '+pad(d.getHours())+':'+pad(d.getMinutes())};
const slug=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const initials=n=>String(n||'?').trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase();
const COLORS=['#61bd4f','#f2d600','#ff9f1a','#eb5a46','#c377e0','#0079bf','#00c2e0','#51e898','#ff78cb','#344563'];
const COLORNAMES=['Verde','Amarelo','Laranja','Vermelho','Roxo','Azul','Ciano','Menta','Rosa','Grafite'];
const AVC=['#2563eb','#c026d3','#ea580c','#059669','#7c3aed','#dc2626','#0891b2','#ca8a04','#db2777','#475569'];
const BGS=[['#0079bf,#5067c5'],['#d29034,#e2b203'],['#519839,#2f7d5b'],['#b04632,#d6593f'],['#89609e,#6a3d8c'],['#cd5a91,#e0528a'],['#4bbf6b,#1a9f9c'],['#00aecc,#0079bf'],['#838c91,#4d5b66'],['#1e293b,#334155']].map(x=>x[0]);
const bgCss=b=>!b?'':b.startsWith('img:')?`url(${b.slice(4)})`:b.startsWith('pat:')?PATS[b.slice(4)]||'':`linear-gradient(135deg,${b})`;
const PATS={dots:'radial-gradient(rgba(255,255,255,.25) 2px,transparent 2px) 0 0/22px 22px,linear-gradient(135deg,#334155,#0f172a)',grid:'linear-gradient(rgba(255,255,255,.1) 1px,transparent 1px) 0 0/24px 24px,linear-gradient(90deg,rgba(255,255,255,.1) 1px,transparent 1px) 0 0/24px 24px,linear-gradient(135deg,#0e7490,#1e3a8a)',waves:'repeating-linear-gradient(45deg,rgba(255,255,255,.08) 0 12px,transparent 12px 24px),linear-gradient(135deg,#be185d,#7c3aed)'};
const MONTHS=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const PLANS={free:{name:'Gratuito',runs:250},standard:{name:'Standard',runs:1000},premium:{name:'Premium',runs:Infinity}};
const GAZ={'São Paulo':[-23.55,-46.63],'Rio de Janeiro':[-22.9,-43.17],'Brasília':[-15.78,-47.93],'Belo Horizonte':[-19.92,-43.94],'Porto Alegre':[-30.03,-51.23],'Salvador':[-12.97,-38.5],'Recife':[-8.05,-34.9],'Fortaleza':[-3.73,-38.52],'Curitiba':[-25.43,-49.27],'Manaus':[-3.12,-60.02],'Lisboa':[38.72,-9.14],'Madri':[40.42,-3.7],'Londres':[51.5,-0.12],'Paris':[48.85,2.35],'Berlim':[52.52,13.4],'Nova York':[40.71,-74],'São Francisco':[37.77,-122.42],'Los Angeles':[34.05,-118.24],'Miami':[25.76,-80.19],'Toronto':[43.65,-79.38],'Cidade do México':[19.43,-99.13],'Buenos Aires':[-34.6,-58.38],'Santiago':[-33.45,-70.67],'Bogotá':[4.71,-74.07],'Tóquio':[35.68,139.69],'Pequim':[39.9,116.4],'Xangai':[31.23,121.47],'Dubai':[25.2,55.27],'Mumbai':[19.08,72.88],'Sydney':[-33.87,151.21],'Cidade do Cabo':[-33.92,18.42],'Lagos':[6.52,3.38],'Cairo':[30.04,31.24]};
const LAND=[[[-168,66],[-140,70],[-120,72],[-95,72],[-80,73],[-62,60],[-55,50],[-67,44],[-76,35],[-81,25],[-97,26],[-97,18],[-87,21],[-83,10],[-78,8],[-90,14],[-105,20],[-117,32],[-124,40],[-125,49],[-135,58],[-150,60],[-165,60]],[[-55,60],[-45,60],[-20,70],[-20,82],[-60,82],[-70,76]],[[-78,8],[-72,12],[-62,10],[-50,0],[-35,-6],[-39,-14],[-48,-26],[-58,-38],[-65,-42],[-68,-52],[-72,-52],[-74,-40],[-71,-18],[-81,-5]],[[-10,36],[-9,43],[-2,48],[4,52],[8,55],[10,58],[5,62],[15,69],[28,71],[40,67],[30,60],[28,45],[36,45],[26,38],[15,38],[8,44],[0,38]],[[-6,50],[2,51],[0,58],[-6,58]],[[-17,21],[-10,35],[10,37],[32,31],[35,28],[43,12],[51,12],[40,-3],[40,-15],[35,-25],[20,-35],[12,-17],[9,4],[-8,4],[-17,14]],[[28,45],[40,67],[60,70],[100,78],[140,72],[170,68],[160,55],[140,50],[130,35],[122,30],[120,22],[108,10],[100,3],[104,1],[98,8],[90,22],[78,8],[72,20],[58,24],[52,16],[43,13],[35,30],[28,38]],[[114,-22],[122,-18],[130,-12],[142,-11],[146,-19],[153,-28],[148,-38],[138,-35],[130,-32],[115,-34]]];

/* ===== estado ===== */
const S={ws:null,boards:{},cards:{},profiles:[],ready:false,mode:'supabase',loadError:false};
const UI={route:'home',homeTab:'boards',boardId:null,view:'board',scope:'board',filter:{q:'',members:[],labels:[],due:'',field:''},showFilter:false,cardId:null,me:null,calMode:'month',calDate:new Date(),tlZoom:'week',sort:{k:'due',d:1},mapSel:null,seenAt:0,boardTpl:null};
try{UI.seenAt=+localStorage.getItem('kb-seen')||0}catch(e){}

/* ===== persistência (Supabase) ===== */
const Store={pend:{},busy:{},known:new Set(),ch:null,rt:null,
 key(p){const [a,id]=p.split('/');return a==='kb'?['ws','main']:a==='kb_boards'?['board',id]:['card',id]},
 path(kind,id){return kind==='ws'?'kb/ws':kind==='board'?'kb_boards/'+id:'kb_cards/'+id},
 dirty(p){return this.pend[p]!==undefined||!!this.busy[p]},
 async fetchAll(){const rows=[];for(let from=0;;from+=1000){const {data,error}=await sb.from('docs').select('kind,id,data').order('kind').order('id').range(from,from+999);if(error)throw error;rows.push(...data);if(data.length<1000)break}return rows},
 apply(rows,full){
  const seen=new Set();
  for(const r of rows){const p=this.path(r.kind,r.id);seen.add(r.kind+':'+r.id);this.known.add(r.kind+':'+r.id);if(this.dirty(p))continue;
   if(r.kind==='ws')S.ws=clone(r.data);else if(r.kind==='board')S.boards[r.id]=clone(r.data);else S.cards[r.id]=clone(r.data)}
  if(full){
   for(const id of Object.keys(S.boards))if(!seen.has('board:'+id)&&!this.dirty('kb_boards/'+id)){delete S.boards[id];this.known.delete('board:'+id)}
   for(const id of Object.keys(S.cards))if(!seen.has('card:'+id)&&!this.dirty('kb_cards/'+id)){delete S.cards[id];this.known.delete('card:'+id)}
   if(!seen.has('ws:main')&&!this.dirty('kb/ws')){S.ws=null;this.known.delete('ws:main')}}
 },
 async reload(){try{const rows=await this.fetchAll();this.apply(rows,true);S.loadError=false}catch(e){console.warn('reload',e);if(!S.ready)S.loadError=true}S.ready=true;rerender()},
 async loadProfiles(){const {data,error}=await sb.from('profiles').select('*').order('created_at');if(error){console.warn(error);return false}S.profiles=data||[];return true},
 async start(){
  await this.loadProfiles();await this.reload();
  this.stop();
  this.ch=sb.channel('kb-live')
   .on('postgres_changes',{event:'*',schema:'public',table:'docs'},pl=>{
    if(pl.eventType==='DELETE'){const o=pl.old||{};if(!o.kind)return;const p=this.path(o.kind,o.id);if(this.dirty(p))return;this.known.delete(o.kind+':'+o.id);if(o.kind==='board')delete S.boards[o.id];else if(o.kind==='card')delete S.cards[o.id];else S.ws=null;rerender();return}
    const r=pl.new;if(r&&r.kind){this.apply([r],false);rerender()}})
   .on('postgres_changes',{event:'*',schema:'public',table:'profiles'},()=>{clearTimeout(this._pt);this._pt=setTimeout(async()=>{await this.loadProfiles();rerender()},300)})
   .subscribe();
  this.rt=setInterval(()=>{if(document.visibilityState==='visible')this.reload()},60000);
  this._vis=()=>{if(document.visibilityState==='visible'){this.loadProfiles();this.reload()}};
  document.addEventListener('visibilitychange',this._vis);
 },
 stop(){if(this.ch){try{sb.removeChannel(this.ch)}catch(e){}this.ch=null}clearInterval(this.rt);if(this._vis)document.removeEventListener('visibilitychange',this._vis);this._vis=null},
 clear(){this.stop();this.pend={};this.busy={};this.known=new Set();S.ws=null;S.boards={};S.cards={};S.profiles=[];S.ready=false;S.loadError=false;UI.me=null;UI.route='home';UI.boardId=null;UI.cardId=null;UI.cardModal=null},
 put(path,data){this.pend[path]=data===null?null:clone(data);if(!this.running)this.run()},
 /* fila única e em ordem: o quadro é gravado antes dos seus cartões (exigência das regras de segurança) */
 async run(){this.running=true;let failed=false;
  try{for(;;){const p=Object.keys(this.pend)[0];if(p===undefined)break;const d=this.pend[p];delete this.pend[p];this.busy[p]=1;const [kind,id]=this.key(p);const k=kind+':'+id;
   try{
    if(d===null){const {error}=await sb.from('docs').delete().eq('kind',kind).eq('id',id);if(error)throw error;this.known.delete(k)}
    else{
     let done=false;
     if(!this.known.has(k)){const {error}=await sb.from('docs').insert({kind,id,data:d});if(!error){done=true}else if(error.code!=='23505')throw error}
     if(!done){const {data,error}=await sb.from('docs').update({data:d}).eq('kind',kind).eq('id',id).select('id');if(error)throw error;if(!data||!data.length){const e=new Error('sem permissão');e.code='42501';throw e}}
     this.known.add(k)}
   }catch(e){failed=true;console.warn('save',p,e);toast(e&&e.code==='42501'?(e.message&&e.message!=='sem permissão'&&!/row-level/.test(e.message)?e.message:'Sem permissão para essa alteração (seu acesso é só leitura ou foi restringido).'):'Falha ao salvar. Tente de novo.',5000)}
   finally{delete this.busy[p]}}}
  finally{this.running=false}
  if(failed)this.reload()}
};
const saveWs=()=>Store.put('kb/ws',S.ws);
const saveBoard=id=>S.boards[id]&&Store.put('kb_boards/'+id,S.boards[id]);
const saveCard=id=>S.cards[id]&&Store.put('kb_cards/'+id,S.cards[id]);
const delDoc=(kind,id)=>{if(kind==='board')delete S.boards[id];else delete S.cards[id];Store.put((kind==='board'?'kb_boards/':'kb_cards/')+id,null)};

/* ===== toast / popover / modal ===== */
function toast(t,ms=3200){let c=$('#toast');if(!c)return;const e=document.createElement('div');e.className='toast';e.textContent=t;c.append(e);setTimeout(()=>e.remove(),ms)}
let popOwner=null;
function pop(anchor,html,mount,w){closePop();const p=document.createElement('div');p.id='pop';p.innerHTML=html;if(w)p.style.width=w+'px';document.body.append(p);const r=anchor.getBoundingClientRect?anchor.getBoundingClientRect():{left:anchor.x,bottom:anchor.y,top:anchor.y,right:anchor.x};
 let x=Math.min(r.left,innerWidth-p.offsetWidth-8),y=r.bottom+6;if(y+p.offsetHeight>innerHeight-8)y=Math.max(8,innerHeight-p.offsetHeight-8);p.style.left=Math.max(8,x)+'px';p.style.top=y+'px';popOwner=anchor;if(mount)mount(p);return p}
function closePop(){const p=$('#pop');if(p)p.remove();popOwner=null}
document.addEventListener('pointerdown',e=>{const p=$('#pop');if(p&&!p.contains(e.target)&&!(popOwner&&popOwner.contains&&popOwner.contains(e.target)))closePop()},true);
function modal(html,cls='',onClose){const o=document.createElement('div');o.className='overlay';o.innerHTML=`<div class="modal ${cls}" role="dialog">${html}</div>`;o.addEventListener('pointerdown',e=>{o._dn=e.target===o});o.addEventListener('click',e=>{if(e.target===o&&o._dn){o.remove();onClose&&onClose()}});document.body.append(o);o.close=()=>{o.remove();onClose&&onClose()};return o}
function confirmBox(msg,ok='Confirmar',danger=true){return new Promise(res=>{const m=modal(`<div class="mbody"><p>${esc(msg)}</p><div class="row" style="justify-content:flex-end"><button class="btn" data-x="0">Cancelar</button><button class="btn ${danger?'danger':'primary'}" data-x="1">${esc(ok)}</button></div></div>`,'narrow',()=>res(false));m.addEventListener('click',e=>{const b=e.target.closest('[data-x]');if(b){m._done=1;m.remove();res(b.dataset.x==='1')}})})}
function promptBox(title,val='',ok='Salvar'){return new Promise(res=>{const m=modal(`<div class="mbody"><h3 style="margin-top:0">${esc(title)}</h3><input style="width:100%" value="${esc(val)}" id="pbx"><div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn" data-x="0">Cancelar</button><button class="btn primary" data-x="1">${esc(ok)}</button></div></div>`,'narrow',()=>res(null));const i=$('#pbx',m);i.focus();i.select();const done=v=>{m.remove();res(v)};i.onkeydown=e=>{if(e.key==='Enter')done(i.value.trim()||null);if(e.key==='Escape')done(null)};m.addEventListener('click',e=>{const b=e.target.closest('[data-x]');if(b)done(b.dataset.x==='1'?i.value.trim()||null:null)})})}

/* ===== markdown simples ===== */
function mdInline(s){return s.replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/(^|[^*])\*([^*\n]+)\*/g,'$1<i>$2</i>').replace(/~~([^~]+)~~/g,'<s>$1</s>').replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,'<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>').replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g,'$1<a href="$2" target="_blank" rel="noopener noreferrer">$2</a>').replace(/(^|[\s(])@([a-z0-9]{2,})/gi,(m,a,h)=>{const mb=memberByHandle(h);return mb?`${a}<span class="mention">@${esc(mb.name)}</span>`:m})}
function md(src){if(!src)return '';const L=esc(src).split('\n');let o='',list=null,code=false,buf=[];const close=()=>{if(list){o+=`</${list}>`;list=null}};
 for(const l of L){if(l.startsWith('```')){if(code){o+='<pre>'+buf.join('\n')+'</pre>';buf=[];code=false}else{close();code=true}continue}if(code){buf.push(l);continue}
  let m;if(m=l.match(/^\s*[-*]\s+(.*)/)){if(list!=='ul'){close();o+='<ul>';list='ul'}o+='<li>'+mdInline(m[1])+'</li>'}
  else if(m=l.match(/^\s*\d+\.\s+(.*)/)){if(list!=='ol'){close();o+='<ol>';list='ol'}o+='<li>'+mdInline(m[1])+'</li>'}
  else{close();if(m=l.match(/^(#{1,3})\s+(.*)/))o+=`<h${m[1].length}>${mdInline(m[2])}</h${m[1].length}>`;else if(m=l.match(/^&gt;\s?(.*)/))o+='<blockquote>'+mdInline(m[1])+'</blockquote>';else if(l.trim())o+='<p>'+mdInline(l)+'</p>'}}
 close();if(code)o+='<pre>'+buf.join('\n')+'</pre>';return o}

/* ===== membros & permissões ===== */
const members=()=>S.profiles.filter(m=>m.active!==false);
const memberById=id=>S.profiles.find(m=>m.id===id);
const memberByHandle=h=>members().find(m=>m.handle===String(h).toLowerCase());
const me=()=>{const m=memberById(UI.me);return m&&m.active!==false?m:null};
const avatar=(m,cls='')=>m?`<span class="avatar ${cls}" style="background:${m.color}" title="${esc(m.name)}">${esc(initials(m.name))}</span>`:'';
function boardRole(b,mid){const e=(b.members||[]).find(x=>x.id===mid);return e?e.role:null}
function canView(b){const m=me();if(!m||!b)return false;if(m.role==='admin')return true;const r=boardRole(b,m.id);if(r==='none')return false;if(r)return true;if(b.visibility==='public')return true;if(b.visibility==='workspace')return m.role!=='guest';return false}
function canEdit(b){const m=me();if(!m||!b)return false;if(m.role==='admin')return true;const r=boardRole(b,m.id);if(r==='none')return false;if(r)return r!=='observer';return (b.visibility==='workspace'||b.visibility==='public')&&m.role==='member'}
function canAdmin(b){const m=me();if(!m||!b)return false;return m.role==='admin'||boardRole(b,m.id)==='admin'||b.owner===m.id}
const visibleBoards=()=>Object.values(S.boards).filter(canView);
function logAct(card,text,extra){const a={id:uid(),by:UI.me,at:now(),text};if(extra)Object.assign(a,extra);card.activity=[a,...(card.activity||[])].slice(0,80)}
const boardOf=id=>S.boards[id];
const labelById=id=>{for(const b of Object.values(S.boards)){const l=(b.labels||[]).find(x=>x.id===id);if(l)return l}return null};
const fieldDef=(card,fid)=>(S.boards[card.boardId]?.fields||[]).find(f=>f.id===fid);

/* ===== placements (cartões + espelhos) ===== */
function placements(boardId){const out=[];for(const c of Object.values(S.cards)){if(c.boardId===boardId)out.push({card:c,boardId,listId:c.listId,pos:c.pos,mirror:false});for(const m of c.mirrors||[])if(m.boardId===boardId)out.push({card:c,boardId,listId:m.listId,pos:m.pos,mirror:true,mref:m})}return out}
function listsOf(b,incArch){return (b.lists||[]).filter(l=>incArch||!l.archived).slice().sort((a,b)=>a.pos-b.pos)}
function listName(boardId,listId){return (S.boards[boardId]?.lists||[]).find(l=>l.id===listId)?.name||'?'}
function newPos(arr,idx){const a=arr[idx-1]?.pos,b=arr[idx]?.pos;if(a===undefined&&b===undefined)return 1024;if(a===undefined)return b/2;if(b===undefined)return a+1024;return (a+b)/2}
function cardMatches(c,f){f=f||UI.filter;if(f.q){const q=f.q.toLowerCase();const hay=(c.title+' '+(c.desc||'')+' '+(c.comments||[]).map(x=>x.text).join(' ')+' '+(c.checklists||[]).map(k=>k.items.map(i=>i.t).join(' ')).join(' ')).toLowerCase();if(!hay.includes(q))return false}
 if(f.members.length&&!f.members.some(m=>m==='none'?!(c.members||[]).length:(c.members||[]).includes(m)))return false;
 if(f.labels.length&&!f.labels.some(l=>l==='none'?!(c.labels||[]).length:(c.labels||[]).includes(l)))return false;
 if(f.due){const d=parseD(c.due),t=new Date(),td=new Date(t.getFullYear(),t.getMonth(),t.getDate());const k=f.due;
  if(k==='none'){if(d)return false}else if(!d)return false;else if(k==='done'){if(!c.dueDone)return false}else if(k==='over'){if(c.dueDone||d>=t)return false}else if(k==='today'){if(ymd(d)!==ymd(t))return false}else if(k==='week'){if(d<td||d>addDays(td,8))return false}}
 if(f.field){const q=f.field.toLowerCase();if(!Object.values(c.fields||{}).some(v=>String(v).toLowerCase().includes(q)))return false}
 return true}
const filterOn=()=>{const f=UI.filter;return !!(f.q||f.members.length||f.labels.length||f.due||f.field)};
function dueState(c){if(!c.due)return '';if(c.dueDone)return 'ok';const d=parseD(c.due),t=new Date();if(d<t)return 'over';if(d-t<864e5)return 'soon';return ''}
function clProg(c){let t=0,d=0;for(const k of c.checklists||[])for(const i of k.items){t++;if(i.done)d++}return{t,d}}
function newCard(boardId,listId,title,extra){const b=S.boards[boardId];const sib=placements(boardId).filter(p=>p.listId===listId).sort((a,b)=>a.pos-b.pos);const c=Object.assign({id:uid(),title,desc:'',boardId,listId,pos:newPos(sib,sib.length),members:[],labels:[],start:'',due:'',dueDone:false,reminder:'',checklists:[],attachments:[],cover:null,fields:{},comments:[],activity:[],followers:[],votes:[],archived:false,mirrors:[],loc:null,deps:[],created:now(),creator:UI.me},extra||{});
 logAct(c,'criou este cartão em '+listName(boardId,listId));S.cards[c.id]=c;saveCard(c.id);Auto.fire('created-in',c,{listId});return c}
