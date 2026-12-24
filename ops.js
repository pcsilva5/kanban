'use strict';
/* ===== automações ===== */
const Auto={depth:0,
 month(){const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)},
 used(){const u=S.ws.usage;return u&&u.month===this.month()?u.runs:0},
 limit(){return PLANS[S.ws.plan||'free'].runs},
 count(){S.ws.usage={month:this.month(),runs:this.used()+1};saveWs()},
 fire(type,card,ctx={}){
  const b=S.boards[card.boardId];if(!b||!(b.rules||[]).length||this.depth>2)return;
  for(const r of b.rules){if(!r.on||r.when.type!==type)continue;if(r.when.listId&&r.when.listId!==ctx.listId)continue;
   if(this.used()>=this.limit()){toast('Limite mensal de execuções de automação atingido ('+PLANS[S.ws.plan||'free'].name+'). Faça upgrade para Premium para execuções ilimitadas.',5000);return}
   this.count();this.depth++;for(const a of r.then)this.apply(a,card,r);this.depth--;saveCard(card.id)}},
 apply(a,c,r){const v=a.value;
  if(a.type==='label+'&&v&&!c.labels.includes(v))c.labels.push(v);
  if(a.type==='label-')c.labels=c.labels.filter(x=>x!==v);
  if(a.type==='member+'&&v&&!c.members.includes(v))c.members.push(v);
  if(a.type==='due+'){const d=addDays(new Date(),+v||0);d.setHours(18,0,0,0);c.due=ymd(d)+'T18:00'}
  if(a.type==='complete'){c.dueDone=true}
  if(a.type==='uncomplete'){c.dueDone=false}
  if(a.type==='archive'){c.archived=true}
  if(a.type==='comment'&&v)c.comments.push({id:uid(),by:null,at:now(),text:v,auto:true});
  if(a.type==='move'&&v){const b=S.boards[c.boardId];if((b.lists||[]).some(l=>l.id===v)){const sib=placements(c.boardId).filter(p=>p.listId===v&&p.card.id!==c.id).sort((x,y)=>x.pos-y.pos);c.listId=v;c.pos=newPos(sib,sib.length)}}
  logAct(c,'Automação "'+(r.name||'regra')+'": '+AUTO_ACT[a.type])}};
const AUTO_ACT={'label+':'adicionou etiqueta','label-':'removeu etiqueta','member+':'adicionou membro','due+':'definiu data de entrega','complete':'marcou como concluído','uncomplete':'reabriu','archive':'arquivou','comment':'comentou','move':'moveu para outra lista'};
const AUTO_WHEN={'created-in':'Um cartão é criado na lista','moved-to':'Um cartão é movido para a lista','checklist-done':'Todos os itens do checklist são concluídos','marked-complete':'A data de entrega é marcada como concluída'};

/* ===== operações de cartão/lista/quadro ===== */
function moveCard(cardId,toListId,idx,boardId,mirrorRef){
  const c=S.cards[cardId],b=S.boards[boardId];if(!c||!b||!canEdit(b))return;
  const sib=placements(boardId).filter(p=>p.listId===toListId&&!(p.card.id===cardId&&(!!p.mirror)===(!!mirrorRef))).sort((a,b)=>a.pos-b.pos);
  const pos=newPos(sib,Math.max(0,Math.min(idx,sib.length)));
  const from=mirrorRef?mirrorRef.listId:c.listId;
  if(mirrorRef){mirrorRef.listId=toListId;mirrorRef.pos=pos}else{c.listId=toListId;c.pos=pos}
  if(from!==toListId){logAct(c,`moveu este cartão de ${listName(boardId,from)} para ${listName(boardId,toListId)}`);saveCard(cardId);Auto.fire('moved-to',c,{listId:toListId})}
  saveCard(cardId);rerender()}
function copyCardTo(card,boardId,listId){const n=clone(card);n.id=uid();n.boardId=boardId;n.listId=listId;n.title=card.title+' (cópia)';n.activity=[];n.comments=[];n.mirrors=[];n.followers=[];n.votes=[];n.created=now();n.creator=UI.me;n.checklists.forEach(k=>{k.id=uid();k.items.forEach(i=>{i.id=uid();i.done=false})});n.attachments.forEach(a=>a.id=uid());n.deps=[];
  const sib=placements(boardId).filter(p=>p.listId===listId).sort((a,b)=>a.pos-b.pos);n.pos=newPos(sib,sib.length);logAct(n,'copiou de "'+card.title+'"');S.cards[n.id]=n;saveCard(n.id);return n}
function addList(b,name){const ls=listsOf(b,true);const l={id:uid(),name,pos:ls.length?ls[ls.length-1].pos+1024:1024,archived:false,followers:[],wip:0};b.lists.push(l);saveBoard(b.id);return l}
function copyList(b,list){const ls=listsOf(b,true);const l=clone(list);l.id=uid();l.name=list.name+' (cópia)';l.pos=ls[ls.length-1].pos+1024;l.followers=[];b.lists.push(l);Object.values(S.cards).filter(c=>c.boardId===b.id&&c.listId===list.id&&!c.archived).forEach(c=>copyCardTo(c,b.id,l.id));saveBoard(b.id)}
function blankBoard(name,bg){const m=UI.me;return{id:uid(),name,bg:bg||BGS[0],visibility:'workspace',owner:m,members:[{id:m,role:'admin'}],lists:[],labels:[],fields:[],rules:[],cardTemplates:[],starred:[],followers:[],archived:false,created:now(),log:[]}}
function copyBoard(b,name){const nb=clone(b);nb.id=uid();nb.name=name||b.name+' (cópia)';nb.owner=UI.me;nb.members=[{id:UI.me,role:'admin'}];nb.starred=[];nb.followers=[];nb.archived=false;nb.created=now();nb.log=[];const lm={},lb={};nb.lists.forEach(l=>{const o=l.id;l.id=uid();lm[o]=l.id;l.followers=[]});nb.labels.forEach(l=>{const o=l.id;l.id=uid();lb[o]=l.id});nb.fields.forEach(f=>{f._o=f.id;f.id=uid()});
 (nb.rules||[]).forEach(r=>{r.id=uid();if(r.when.listId)r.when.listId=lm[r.when.listId];r.then.forEach(a=>{if(a.type==='move')a.value=lm[a.value];if(a.type==='label+'||a.type==='label-')a.value=lb[a.value]})});
 S.boards[nb.id]=nb;const cm={};
 Object.values(S.cards).filter(c=>c.boardId===b.id&&!c.archived).forEach(c=>{const n=clone(c);cm[c.id]=n.id=uid();n.boardId=nb.id;n.listId=lm[c.listId];n.labels=n.labels.map(x=>lb[x]).filter(Boolean);n.activity=[];n.comments=[];n.mirrors=[];n.followers=[];n.votes=[];n.created=now();const nf={};nb.fields.forEach(f=>{if(c.fields&&c.fields[f._o]!==undefined)nf[f.id]=c.fields[f._o]});n.fields=nf;n.checklists.forEach(k=>{k.id=uid();k.items.forEach(i=>{i.id=uid();i.done=false})});n.dueDone=false;logAct(n,'copiado do quadro "'+b.name+'"');S.cards[n.id]=n});
 Object.values(S.cards).filter(c=>c.boardId===nb.id).forEach(c=>{c.deps=(c.deps||[]).map(d=>cm[d]).filter(Boolean)});
 nb.fields.forEach(f=>delete f._o);saveBoard(nb.id);Object.values(S.cards).filter(c=>c.boardId===nb.id).forEach(c=>saveCard(c.id));return nb}
function deleteBoard(id){Object.values(S.cards).forEach(c=>{if(c.boardId===id)delCard(c.id);else if((c.mirrors||[]).some(m=>m.boardId===id)){c.mirrors=c.mirrors.filter(m=>m.boardId!==id);saveCard(c.id)}});delDoc('board',id)}
function delCard(id){const c=S.cards[id];if(!c)return;Object.values(S.cards).forEach(o=>{if((o.deps||[]).includes(id)){o.deps=o.deps.filter(x=>x!==id);saveCard(o.id)}});delDoc('card',id)}

/* ===== modelos de quadro ===== */
const TPL=[
 {key:'blank',name:'Quadro em branco',desc:'Comece do zero',lists:[],colors:['#0079bf'],bg:BGS[0]},
 {key:'kanban',name:'Kanban simples',desc:'A fazer → Em andamento → Concluído',bg:BGS[0],lists:['A fazer','Em andamento','Concluído'],labels:[['Urgente',3],['Ideia',4],['Pessoal',0]],
  cards:[[0,'Bem-vindo! Arraste este cartão para "Em andamento"',[2],2,['Abra este cartão para ver descrição, checklist e comentários']],[0,'Criar um cartão novo com o botão "+ Adicionar cartão"',[],4],[1,'Experimentar as visões Calendário, Timeline e Tabela',[1],5],[2,'Criar meu primeiro quadro',[],-1]]},
 {key:'sprint',name:'Sprint de desenvolvimento',desc:'Backlog, desenvolvimento, revisão e pronto',bg:BGS[7],lists:['Backlog','Sprint atual','Em desenvolvimento','Em revisão','Pronto'],labels:[['Bug',3],['Feature',5],['Débito técnico',2],['Bloqueado',4]],
  fields:[{name:'Pontos',type:'number',front:true},{name:'Prioridade',type:'select',options:[['Alta',3],['Média',1],['Baixa',0]],front:true}],
  cards:[[0,'Login com SSO',[1],10,['Definir provedores','Implementar callback','Testes e2e'],{Pontos:8,Prioridade:'Alta'}],[1,'Corrigir erro 500 ao exportar relatório',[0],3,[],{Pontos:3,Prioridade:'Alta'}],[2,'Refatorar módulo de notificações',[2],6,['Mapear dependências','Extrair serviço'],{Pontos:5,Prioridade:'Média'}],[3,'Atualizar dependências de segurança',[2],2,[],{Pontos:2,Prioridade:'Baixa'}],[4,'Página de configurações do perfil',[1],-2,[],{Pontos:3,Prioridade:'Média'}]],
  ctpl:[{name:'Relato de bug',title:'[Bug] ',desc:'**Passos para reproduzir**\n1. \n\n**Resultado esperado**\n\n**Resultado atual**',cl:['Reproduzir','Corrigir','Teste de regressão'],labels:[0]}],
  rules:[{name:'Concluir ao mover para Pronto',when:{type:'moved-to',list:4},then:[{type:'complete'}]}]},
 {key:'crm',name:'CRM de vendas',desc:'Funil de leads até o fechamento',bg:BGS[2],lists:['Leads','Contato feito','Proposta enviada','Negociação','Ganho','Perdido'],labels:[['Quente',3],['Morno',2],['Frio',6],['Recorrente',5]],
  fields:[{name:'Valor (R$)',type:'number',front:true},{name:'Empresa',type:'text',front:true},{name:'Origem',type:'select',options:[['Indicação',0],['Site',5],['Evento',4],['Outbound',2]]},{name:'Contrato assinado',type:'checkbox'}],
  cards:[[0,'Padaria Central – interesse em plano anual',[2],5,[],{'Valor (R$)':4800,Empresa:'Padaria Central',Origem:'Site'}],[1,'Clínica Vida – reunião de apresentação',[1],2,['Enviar apresentação','Agendar demo'],{'Valor (R$)':12000,Empresa:'Clínica Vida',Origem:'Indicação'}],[2,'Studio Pixel – proposta v2',[0],1,[],{'Valor (R$)':25000,Empresa:'Studio Pixel',Origem:'Evento'}],[3,'LogTech – revisão de contrato',[0,3],4,[],{'Valor (R$)':60000,Empresa:'LogTech',Origem:'Outbound'}],[4,'Mercado Bom Preço – fechado',[3],-3,[],{'Valor (R$)':9000,Empresa:'Mercado Bom Preço','Contrato assinado':true}]],
  rules:[{name:'Marcar como concluído ao ganhar',when:{type:'moved-to',list:4},then:[{type:'complete'},{type:'comment',value:'Negócio ganho! 🎉'}]}]},
 {key:'editorial',name:'Plano editorial',desc:'Ideias até publicação, por canal',bg:BGS[4],lists:['Ideias','Pauta aprovada','Em produção','Revisão','Agendado','Publicado'],labels:[['Blog',5],['Instagram',8],['Newsletter',2],['Vídeo',3]],
  fields:[{name:'Canal',type:'select',options:[['Blog',5],['Instagram',8],['Newsletter',2],['YouTube',3]],front:true},{name:'Data de publicação',type:'date',front:true},{name:'Link final',type:'text'}],
  cards:[[0,'Bastidores da equipe',[1],12,[],{Canal:'Instagram'}],[1,'Guia: como organizar projetos com Kanban',[0],9,['Pesquisar palavras-chave','Escrever rascunho','Selecionar imagens'],{Canal:'Blog'}],[2,'Newsletter de janeiro',[2],6,['Curadoria de links','Escrever intro'],{Canal:'Newsletter'}],[4,'Reels: 5 dicas de produtividade',[1,3],3,[],{Canal:'Instagram'}],[5,'Retrospectiva do ano',[0],-4,[],{Canal:'Blog'}]]},
 {key:'casa',name:'Reformas da casa',desc:'Orçamentos, obras e compras',bg:BGS[1],lists:['Ideias','Orçar','Contratado','Em obra','Concluído'],labels:[['Cozinha',2],['Banheiro',6],['Quarto',4],['Externo',0]],
  fields:[{name:'Orçamento (R$)',type:'number',front:true},{name:'Aprovado',type:'checkbox',front:true}],
  cards:[[0,'Trocar piso da sala',[],20,[],{'Orçamento (R$)':8000}],[1,'Pintura do quarto',[2],10,['Pedir 3 orçamentos','Escolher cor'],{'Orçamento (R$)':2500}],[2,'Armários da cozinha',[0],15,[],{'Orçamento (R$)':18000,Aprovado:true}],[3,'Reforma do banheiro social',[1],5,['Demolição','Hidráulica','Revestimento'],{'Orçamento (R$)':14000,Aprovado:true}]]}];
function instantiateTemplate(t,name,bg){
  const b=blankBoard(name,bg||t.bg);const lm=[];
  (t.lists||[]).forEach(n=>lm.push(addListRaw(b,n)));
  const lb=(t.labels||[]).map(([n,ci])=>{const l={id:uid(),name:n,color:COLORS[ci]};b.labels.push(l);return l});
  const fm={};(t.fields||[]).forEach(f=>{const x={id:uid(),name:f.name,type:f.type,front:!!f.front,options:(f.options||[]).map(([n,ci])=>({id:uid(),name:n,color:COLORS[ci]}))};b.fields.push(x);fm[f.name]=x});
  (t.rules||[]).forEach(r=>b.rules.push({id:uid(),name:r.name,on:true,when:{type:r.when.type,listId:lm[r.when.list]},then:clone(r.then)}));
  (t.ctpl||[]).forEach(ct=>b.cardTemplates.push({id:uid(),name:ct.name,title:ct.title,desc:ct.desc,cl:ct.cl,labels:ct.labels.map(i=>lb[i].id)}));
  S.boards[b.id]=b;saveBoard(b.id);
  (t.cards||[]).forEach(([li,title,lbs,days,cl,f])=>{const c=newCard(b.id,lm[li],title,{labels:(lbs||[]).map(i=>lb[i].id)});
   if(days!==undefined&&days!==null){const d=addDays(new Date(),days);d.setHours(18,0,0,0);c.due=ymd(d)+'T18:00';if(days<0)c.dueDone=true}
   if(cl&&cl.length)c.checklists=[{id:uid(),name:'Checklist',items:cl.map(x=>({id:uid(),t:x,done:false}))}];
   if(f)Object.entries(f).forEach(([k,v])=>{const fd=fm[k];if(!fd)return;c.fields[fd.id]=fd.type==='select'?fd.options.find(o=>o.name===v)?.id:v});
   c.activity=[];logAct(c,'criou este cartão a partir do modelo');saveCard(c.id)});
  return b}
function addListRaw(b,name){const ls=b.lists;const l={id:uid(),name,pos:(ls.length?ls[ls.length-1].pos:0)+1024,archived:false,followers:[],wip:0};ls.push(l);return l.id}
function saveAsTemplate(b,name){const snap=clone(b);const cards=Object.values(S.cards).filter(c=>c.boardId===b.id&&!c.archived).map(c=>{const n=clone(c);n.activity=[];n.comments=[];n.mirrors=[];n.followers=[];n.votes=[];n.dueDone=false;n.members=[];return n});
  S.ws.templates=(S.ws.templates||[]).concat([{id:uid(),name,board:snap,cards}]);saveWs()}
function fromUserTemplate(t,name){const nb=blankBoard(name,t.board.bg);Object.assign(nb,{lists:clone(t.board.lists),labels:clone(t.board.labels),fields:clone(t.board.fields),rules:clone(t.board.rules||[]),cardTemplates:clone(t.board.cardTemplates||[])});
  const lm={},lb={},fm={};nb.lists.forEach(l=>{const o=l.id;l.id=uid();lm[o]=l.id;l.followers=[]});nb.labels.forEach(l=>{const o=l.id;l.id=uid();lb[o]=l.id});nb.fields.forEach(f=>{fm[f.id]=uid();f.id=fm[f.id]});
  nb.rules.forEach(r=>{r.id=uid();if(r.when.listId)r.when.listId=lm[r.when.listId];r.then.forEach(a=>{if(a.type==='move')a.value=lm[a.value];if(a.type==='label+'||a.type==='label-')a.value=lb[a.value]})});
  S.boards[nb.id]=nb;saveBoard(nb.id);
  t.cards.forEach(c=>{const n=clone(c);n.id=uid();n.boardId=nb.id;n.listId=lm[c.listId];n.labels=n.labels.map(x=>lb[x]).filter(Boolean);const nf={};Object.entries(n.fields||{}).forEach(([k,v])=>{if(fm[k])nf[fm[k]]=v});n.fields=nf;n.checklists.forEach(k=>{k.id=uid();k.items.forEach(i=>{i.id=uid();i.done=false})});n.deps=[];n.created=now();n.creator=UI.me;n.activity=[];logAct(n,'criou este cartão a partir de um modelo');S.cards[n.id]=n;saveCard(n.id)});return nb}

/* ===== arrastar e soltar (ponteiro) ===== */
const DnD={s:null,
 init(){document.addEventListener('pointerdown',e=>{const el=e.target.closest('[data-drag]');if(!el||e.button>0)return;if(e.target.closest('input,textarea,select,button,a')&&!e.target.matches('.lhead input:not(:focus)'))return;this.s={el:el.dataset.drag==='list'?el.closest('.list'):el,kind:el.dataset.drag,x:e.clientX,y:e.clientY,on:false};},false);
  document.addEventListener('pointermove',e=>this.move(e));document.addEventListener('pointerup',e=>this.up(e));document.addEventListener('pointercancel',()=>this.cancel());
  document.addEventListener('keydown',e=>{if(e.key==='Escape')this.cancel()})},
 move(e){const s=this.s;if(!s)return;if(!s.on){if(Math.hypot(e.clientX-s.x,e.clientY-s.y)<7)return;s.on=true;closePop();const r=s.el.getBoundingClientRect();s.dx=e.clientX-r.left;s.dy=e.clientY-r.top;const g=s.el.cloneNode(true);g.classList.add('dragghost');g.style.width=r.width+'px';g.removeAttribute('data-drag');document.body.append(g);s.g=g;s.el.classList.add('dragging');document.body.style.userSelect='none';document.body.style.cursor='grabbing';
   if(s.kind==='card'||s.kind==='list'){s.ph=document.createElement('div');s.ph.className='ph';s.ph.style.height=r.height+'px';if(s.kind==='list')s.ph.style.width=r.width+'px',s.ph.style.borderRadius='12px'}}
  s.g.style.left=(e.clientX-s.dx)+'px';s.g.style.top=(e.clientY-s.dy)+'px';
  s.g.style.display='none';const t=document.elementFromPoint(e.clientX,e.clientY);s.g.style.display='';
  if(s.kind==='card'&&t){const lst=t.closest('.list');const cont=lst&&$('.cards',lst);if(cont){const kids=[...cont.children].filter(k=>k.classList.contains('card')&&k!==s.el);let before=null;for(const k of kids){const r=k.getBoundingClientRect();if(e.clientY<r.top+r.height/2){before=k;break}}cont.insertBefore(s.ph,before);s.cont=cont}else if(s.ph.parentNode){s.ph.remove();s.cont=null}}
  if(s.kind==='list'){const ls=$('.lists');if(ls){const kids=[...ls.children].filter(k=>k.classList.contains('list')&&k!==s.el);let before=null;for(const k of kids){const r=k.getBoundingClientRect();if(e.clientX<r.left+r.width/2){before=k;break}}const add=ls.querySelector('.addlist,.addlist-form');ls.insertBefore(s.ph,before||add)}}
  if(s.kind==='cal'){$$('.day.dropt').forEach(d=>d.classList.remove('dropt'));const d=t&&t.closest('.day');if(d){d.classList.add('dropt');s.day=d.dataset.day}else s.day=null}
  const sc=$('.lists');if(sc&&(s.kind==='card'||s.kind==='list')){const r=sc.getBoundingClientRect();if(e.clientX>r.right-50)sc.scrollLeft+=16;else if(e.clientX<r.left+50)sc.scrollLeft-=16}},
 up(e){const s=this.s;if(!s)return;this.s=null;if(!s.on)return;
  const fin=()=>{s.g&&s.g.remove();s.el.classList.remove('dragging');s.ph&&s.ph.remove();$$('.day.dropt').forEach(d=>d.classList.remove('dropt'));document.body.style.userSelect='';document.body.style.cursor=''};
  s.el.addEventListener('click',ev=>ev.stopPropagation(),{once:true,capture:true});setTimeout(()=>{},0);
  if(s.kind==='card'&&s.cont&&s.ph.parentNode){const cont=s.cont;const idx=[...cont.children].filter(k=>(k.classList.contains('card')&&k!==s.el)||k===s.ph).indexOf(s.ph);const lid=cont.dataset.list;const id=s.el.dataset.id,bid=UI.boardId;const c=S.cards[id];const mref=s.el.dataset.mirror?(c.mirrors||[]).find(m=>m.boardId===bid):null;fin();moveCard(id,lid,idx,bid,mref);return}
  if(s.kind==='list'&&s.ph.parentNode){const ls=$('.lists');const order=[...ls.children].filter(k=>k.classList.contains('list')&&k!==s.el||k===s.ph).map(k=>k===s.ph?s.el.dataset.id:k.dataset.id);fin();const b=S.boards[UI.boardId];if(canEdit(b)){const mv=order.indexOf(s.el.dataset.id);const others=listsOf(b).filter(l=>l.id!==s.el.dataset.id);const l=b.lists.find(x=>x.id===s.el.dataset.id);l.pos=newPos(others,mv);saveBoard(b.id)}rerender();return}
  if(s.kind==='cal'&&s.day){const c=S.cards[s.el.dataset.id];fin();if(c&&canEdit(S.boards[c.boardId])){const old=parseD(c.due);const t=old&&c.due.length>10?c.due.slice(10):'T18:00';c.due=s.day+t;logAct(c,'alterou a data de entrega para '+fmtD(c.due));saveCard(c.id);rerender()}return}
  fin()},
 cancel(){const s=this.s;this.s=null;if(s&&s.on){s.g&&s.g.remove();s.el.classList.remove('dragging');s.ph&&s.ph.remove();document.body.style.userSelect='';document.body.style.cursor=''}}};

/* ===== exportação CSV ===== */
function csvOf(rows){return rows.map(r=>r.map(v=>{v=String(v??'');return /[",\n;]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}).join(',')).join('\n')}
