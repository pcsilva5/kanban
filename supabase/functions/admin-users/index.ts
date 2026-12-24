// Edge Function "admin-users": cadastro e gestão de usuários (somente administradores).
// Usa a chave de serviço, que NUNCA deve ir para o site: ela fica só aqui, no servidor.
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const ROLES = ['admin', 'member', 'guest'];
const slug = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Método não permitido' }, 405);
  try {
    const url = Deno.env.get('SUPABASE_URL')!;
    const anon = Deno.env.get('SUPABASE_ANON_KEY')!;
    const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    // 1) Quem está chamando?
    const authHeader = req.headers.get('Authorization') ?? '';
    const userClient = createClient(url, anon, { global: { headers: { Authorization: authHeader } } });
    const { data: { user } } = await userClient.auth.getUser();
    if (!user) return json({ error: 'Não autenticado.' }, 401);

    // 2) É administrador ativo?
    const admin = createClient(url, service, { auth: { persistSession: false } });
    const { data: caller } = await admin.from('profiles').select('role,active').eq('id', user.id).single();
    if (!caller || !caller.active || caller.role !== 'admin') {
      return json({ error: 'Somente administradores podem gerenciar usuários.' }, 403);
    }

    const body = await req.json().catch(() => ({}));
    const action = String(body.action ?? '');

    // ---- criar usuário ----
    if (action === 'create') {
      const name = String(body.name ?? '').trim().slice(0, 80);
      const email = String(body.email ?? '').trim().toLowerCase();
      const password = String(body.password ?? '');
      const role = String(body.role ?? 'member');
      if (!name) return json({ error: 'Informe o nome.' }, 400);
      if (!emailOk(email)) return json({ error: 'E-mail inválido.' }, 400);
      if (password.length < 8) return json({ error: 'A senha precisa ter pelo menos 8 caracteres.' }, 400);
      if (!ROLES.includes(role)) return json({ error: 'Papel inválido.' }, 400);

      const { data: taken } = await admin.from('profiles').select('handle');
      const used = new Set((taken ?? []).map((p: { handle: string }) => p.handle));
      const base = slug(name) || slug(email.split('@')[0]) || 'user';
      let handle = base, i = 1;
      while (used.has(handle)) { i++; handle = base + i; }

      const { data, error } = await admin.auth.admin.createUser({
        email, password, email_confirm: true,
        app_metadata: { role, name, handle },
        user_metadata: { name },
      });
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true, id: data.user?.id });
    }

    const id = String(body.id ?? '');
    if (!id) return json({ error: 'Usuário não informado.' }, 400);

    // ---- mudar papel ----
    if (action === 'setRole') {
      const role = String(body.role ?? '');
      if (!ROLES.includes(role)) return json({ error: 'Papel inválido.' }, 400);
      if (id === user.id) return json({ error: 'Você não pode alterar o seu próprio papel.' }, 400);
      const { error } = await admin.from('profiles').update({ role }).eq('id', id);
      if (error) return json({ error: error.message }, 400);
      await admin.auth.admin.updateUserById(id, { app_metadata: { role } });
      return json({ ok: true });
    }

    // ---- renomear ----
    if (action === 'rename') {
      const name = String(body.name ?? '').trim().slice(0, 80);
      if (!name) return json({ error: 'Informe o nome.' }, 400);
      const { error } = await admin.from('profiles').update({ name }).eq('id', id);
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true });
    }

    // ---- redefinir senha ----
    if (action === 'resetPassword') {
      const password = String(body.password ?? '');
      if (password.length < 8) return json({ error: 'A senha precisa ter pelo menos 8 caracteres.' }, 400);
      const { error } = await admin.auth.admin.updateUserById(id, { password });
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true });
    }

    // ---- ativar / desativar (bloqueia o login sem apagar o histórico) ----
    if (action === 'setActive') {
      if (id === user.id) return json({ error: 'Você não pode desativar a si mesmo.' }, 400);
      const active = !!body.active;
      const { error } = await admin.from('profiles').update({ active }).eq('id', id);
      if (error) return json({ error: error.message }, 400);
      await admin.auth.admin.updateUserById(id, { ban_duration: active ? 'none' : '876000h' });
      return json({ ok: true });
    }

    // ---- remover ----
    if (action === 'remove') {
      if (id === user.id) return json({ error: 'Você não pode remover a si mesmo.' }, 400);
      const { error } = await admin.auth.admin.deleteUser(id);
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true });
    }

    return json({ error: 'Ação desconhecida.' }, 400);
  } catch (e) {
    return json({ error: (e as Error).message ?? 'Erro interno' }, 500);
  }
});
