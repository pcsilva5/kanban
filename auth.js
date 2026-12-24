'use strict';
/* ===== Autenticação (Supabase Auth) e administração de usuários ===== */
let sb=null;
const Auth={state:'loading',recovery:false,err:'',info:'',busy:false,uid:null,email:'',
 cfgOk(){const c=window.KB_CONFIG||{};return /^https:\/\/.+/.test(c.SUPABASE_URL||'')&&(c.SUPABASE_ANON_KEY||'').length>20},
 async boot(){
  if(!this.cfgOk()){this.state='config';rerender();return}
  if(!window.supabase){this.state='config';this.err='Não foi possível carregar a biblioteca do Supabase (verifique a conexão).';rerender();return}
  sb=window.supabase.createClient(KB_CONFIG.SUPABASE_URL,KB_CONFIG.SUPABASE_ANON_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  sb.auth.onAuthStateChange((ev)=>{
   if(ev==='PASSWORD_RECOVERY'){this.recovery=true;this.state='ready-pending'}
   setTimeout(()=>this.sync(ev),0)});
  await this.sync('INIT');
 },
 async sync(ev){
  const {data}=await sb.auth.getSession();const s=data&&data.session;
  if(!s){if(this.uid||this.state!=='login'){Store.clear();this.uid=null}this.state='login';rerender();return}
  if(this.uid===s.user.id&&(this.state==='ready'||this.state==='loading')&&!this.recovery)return;     // renovação de token, eventos repetidos
  this.uid=s.user.id;this.email=s.user.email||'';UI.me=s.user.id;
  if(this.recovery){this.state='recovery';rerender();return}
  await this.enter()
 },
 async enter(){
  this.state='loading';rerender();
  const ok=await Store.loadProfiles();const p=S.profiles.find(x=>x.id===this.uid);
  if(!ok||!p||p.active===false){this.state='noaccess';rerender();return}
  this.state='ready';await Store.start();
  const h=location.hash.match(/^#b-(.+)$/);if(h&&S.boards[h[1]]){UI.route='board';UI.boardId=h[1]}
  rerender()
 },
 async login(){
  const e=($('#lg-e')?.value||'').trim(),p=$('#lg-p')?.value||'';this.lastEmail=e;
  if(!e||!p){this.err='Informe e-mail e senha.';return rerender()}
  this.busy=true;this.err='';this.info='';rerender();
  const {error}=await sb.auth.signInWithPassword({email:e,password:p});
  this.busy=false;
  if(error){this.err=/invalid login/i.test(error.message)?'E-mail ou senha incorretos.':/banned|disabled/i.test(error.message)?'Este acesso está desativado.':error.message;rerender()}
  // sucesso: onAuthStateChange chama sync()
 },
 async forgot(){
  const e=($('#lg-e')?.value||'').trim();this.lastEmail=e;if(!e){this.err='Digite seu e-mail no campo acima e clique em "Esqueci minha senha".';return rerender()}
  this.err='';const {error}=await sb.auth.resetPasswordForEmail(e,{redirectTo:location.origin+location.pathname});
  if(error){this.err=/rate|seconds/i.test(error.message)?'Aguarde um pouco antes de pedir outro e-mail.':error.message}else this.info='Se este e-mail estiver cadastrado, você receberá um link para criar uma nova senha. Se não chegar, peça ao administrador para redefinir sua senha.';
  rerender()
 },
 async setNewPassword(){
  const a=$('#np-a').value,b=$('#np-b').value;
  if(a.length<8){this.err='A senha precisa ter pelo menos 8 caracteres.';return rerender()}
  if(a!==b){this.err='As senhas não conferem.';return rerender()}
  const {error}=await sb.auth.updateUser({password:a});
  if(error){this.err=error.message;return rerender()}
  this.err='';this.recovery=false;history.replaceState(null,'',location.pathname);toast('Senha alterada');await this.enter()
 },
 async logout(){await sb.auth.signOut()}
};
const authBox=(title,inner)=>`<div class="home"><div style="max-width:420px;margin:48px auto"><div class="panel"><h2 style="margin-top:0;font-size:20px">${title}</h2>${inner}</div></div></div>`;
const authMsg=()=>`${Auth.err?`<div class="small" style="color:var(--danger);margin:8px 0" role="alert">${esc(Auth.err)}</div>`:''}${Auth.info?`<div class="small" style="color:var(--ok);margin:8px 0">${esc(Auth.info)}</div>`:''}`;
function renderAuthScreen(){
 const st=Auth.state;
 if(st==='config')return authBox('Configuração pendente',`<p class="muted">${esc(Auth.err||'Este site ainda não está ligado a um projeto Supabase.')}</p><p class="small">Edite o arquivo <b>config.js</b> e preencha <b>SUPABASE_URL</b> e <b>SUPABASE_ANON_KEY</b> (chave pública). O passo a passo está no <b>README.md</b>.</p>`);
 if(st==='login')return authBox('Entrar no Kanban',`<div class="col"><div class="field"><label>E-mail</label><input id="lg-e" type="email" autocomplete="username" value="${esc(Auth.lastEmail||'')}"></div><div class="field"><label>Senha</label><input id="lg-p" type="password" autocomplete="current-password"></div>${authMsg()}<button class="btn primary" data-act="login" ${Auth.busy?'disabled':''}>${Auth.busy?'Entrando…':'Entrar'}</button><button class="btn ghost sm" data-act="forgot">Esqueci minha senha</button><div class="small muted">O acesso é liberado pelo administrador. Não há cadastro aberto.</div></div>`);
 if(st==='recovery'||Auth.recovery)return authBox('Criar nova senha',`<div class="col"><div class="field"><label>Nova senha (mín. 8 caracteres)</label><input id="np-a" type="password" autocomplete="new-password"></div><div class="field"><label>Repita a nova senha</label><input id="np-b" type="password" autocomplete="new-password"></div>${authMsg()}<button class="btn primary" data-act="setnewpass">Salvar nova senha</button></div>`);
 if(st==='noaccess')return authBox('Sem acesso',`<p class="muted">Sua conta (${esc(Auth.email)}) não está ativa neste sistema. Fale com o administrador.</p><button class="btn" data-act="logout">Sair</button>`);
 return '<div class="empty">Carregando…</div>'}
ACT.login=()=>Auth.login();ACT.forgot=()=>Auth.forgot();ACT.setnewpass=()=>Auth.setNewPassword();ACT.logout=()=>Auth.logout();
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.target.id==='lg-e'||e.target.id==='lg-p'))Auth.login();if(e.key==='Enter'&&(e.target.id==='np-a'||e.target.id==='np-b'))Auth.setNewPassword();if(e.key==='Enter'&&e.target.id==='nu-p')ACT.createuser()});

/* ===== administração de usuários (Edge Function admin-users) ===== */
async function adminCall(body){
 const {data,error}=await sb.functions.invoke('admin-users',{body});
 if(error){let msg=error.message||'Falha na chamada';try{const j=await error.context.json();if(j&&j.error)msg=j.error}catch(e){}
  if(/Failed to send|NetworkError|fetch/i.test(msg))msg='A função admin-users não respondeu. Ela foi publicada no Supabase? (veja o README, passo 6)';throw new Error(msg)}
 if(data&&data.error)throw new Error(data.error);return data||{}}
const genPass=()=>{const cs='abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';const a=new Uint32Array(12);crypto.getRandomValues(a);return [...a].map(n=>cs[n%cs.length]).join('')};
async function adminDo(fn,okMsg){try{await fn();await Store.loadProfiles();if(okMsg)toast(okMsg);rerender();return true}catch(e){toast(e.message||'Erro',6000);rerender();return false}}
ACT.genpass=()=>{const i=$('#nu-p');if(i){i.value=genPass();i.type='text'}};
ACT.createuser=async()=>{
 if(!canAdminWs())return;const name=$('#nu-n').value.trim(),email=$('#nu-e').value.trim().toLowerCase(),password=$('#nu-p').value,role=$('#nu-r').value;
 if(!name)return $('#nu-n').focus();if(!/^\S+@\S+\.\S+$/.test(email))return toast('E-mail inválido');if(password.length<8)return toast('A senha inicial precisa ter pelo menos 8 caracteres (use "Gerar senha").');
 const btn=$('[data-act=createuser]');if(btn)btn.disabled=true;
 const ok=await adminDo(()=>adminCall({action:'create',name,email,password,role}),null);
 if(ok){modal(`<div class="mhead"><h3>Usuário cadastrado</h3><button class="btn ghost iconbtn" data-x onclick="this.closest('.overlay').remove()">✕</button></div><div class="mbody"><p>Envie estes dados para <b>${esc(name)}</b>. A senha pode ser trocada depois pela própria pessoa (menu do avatar › Alterar minha senha).</p><div class="panel small" style="user-select:all"><div>Endereço: <b>${esc(location.origin+location.pathname)}</b></div><div>E-mail: <b>${esc(email)}</b></div><div>Senha inicial: <b>${esc(password)}</b></div></div></div>`,'narrow')}
 else if(btn)btn.disabled=false};
ACT.muser=el=>{const m=memberById(el.dataset.id);if(!m||!canAdminWs())return;
 pop(el,`<h4>${esc(m.name)}</h4><button class="mi" data-a="rename">✎ Renomear</button><button class="mi" data-a="reset">🔑 Redefinir senha</button>${m.id!==UI.me?`<button class="mi" data-a="active">${m.active===false?'✅ Reativar acesso':'⏸ Desativar acesso'}</button><button class="mi danger" data-a="remove">🗑 Remover usuário</button>`:''}`,p=>{p.onclick=async e=>{const a=e.target.closest('[data-a]')?.dataset.a;if(!a)return;closePop();
  if(a==='rename'){const n=await promptBox('Novo nome',m.name);if(n)adminDo(()=>adminCall({action:'rename',id:m.id,name:n}),'Nome alterado')}
  if(a==='reset'){const n=await promptBox('Nova senha para '+m.name+' (mín. 8 caracteres)',genPass(),'Redefinir');if(n){if(n.length<8)return toast('Mínimo de 8 caracteres');if(await adminDo(()=>adminCall({action:'resetPassword',id:m.id,password:n}),null))modal(`<div class="mbody"><p>Senha de <b>${esc(m.name)}</b> redefinida para:</p><div class="panel" style="user-select:all"><b>${esc(n)}</b></div><button class="btn primary" onclick="this.closest('.overlay').remove()">Fechar</button></div>`,'narrow')}}
  if(a==='active'){const to=m.active===false;adminDo(()=>adminCall({action:'setActive',id:m.id,active:to}),to?'Acesso reativado':'Acesso desativado')}
  if(a==='remove'&&await confirmBox('Remover '+m.name+' definitivamente? Ele(a) perde o acesso e sai dos cartões e quadros. Os comentários continuam no histórico.','Remover')){
   await adminDo(async()=>{Object.values(S.cards).forEach(c=>{if((c.members||[]).includes(m.id)||(c.followers||[]).includes(m.id)){c.members=(c.members||[]).filter(x=>x!==m.id);c.followers=(c.followers||[]).filter(x=>x!==m.id);saveCard(c.id)}});Object.values(S.boards).forEach(b=>{if((b.members||[]).some(x=>x.id===m.id)){b.members=b.members.filter(x=>x.id!==m.id);saveBoard(b.id)}});await adminCall({action:'remove',id:m.id})},'Usuário removido')}}})};
async function adminSetRole(id,role){await adminDo(()=>adminCall({action:'setRole',id,role}),'Papel alterado')}
ACT.mypass=async()=>{closePop();const n=await promptBox('Nova senha (mín. 8 caracteres)','','Alterar');if(!n)return;if(n.length<8)return toast('Mínimo de 8 caracteres');const {error}=await sb.auth.updateUser({password:n});toast(error?error.message:'Senha alterada',5000)};
