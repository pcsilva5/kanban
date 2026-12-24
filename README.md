# Kanban com login — GitHub Pages + Supabase

Sistema Kanban (quadros, listas, cartões, Timeline, Calendário, Tabela, Dashboard e Mapa) com **base de usuários própria**: você, administrador, cadastra e-mail e senha de cada pessoa dentro do próprio sistema. Quem não tem login não entra, e o **servidor** (não o navegador) decide quem vê e edita cada quadro.

```
Navegador (GitHub Pages)  ──►  Supabase: Auth (login) + Postgres (dados, com RLS) + Edge Function (cadastro de usuários)
```

Tempo estimado: 30 a 40 minutos, sem programar. Você precisa de uma conta no **Supabase** (gratuita) e de uma no **GitHub**.

---

## Passo 1 — Criar o projeto no Supabase
1. Entre em https://supabase.com e clique em **New project**.
2. Escolha nome, **região** (ex.: *South America – São Paulo*) e uma senha forte para o banco (guarde-a; este sistema não a usa).
3. Aguarde o projeto ficar pronto (1–2 min).

## Passo 2 — Criar as tabelas e as regras de segurança
1. No menu lateral: **SQL Editor › New query**.
2. Abra o arquivo `supabase/schema.sql` deste pacote, copie **todo** o conteúdo, cole e clique em **Run**.
3. Deve aparecer "Success". Pode executar de novo sem problema (é repetível).

## Passo 3 — Fechar o cadastro público
**Authentication › Sign In / Providers** (ou *Settings*) → desligue **Allow new users to sign up**. Assim ninguém cria conta sozinho; só você, pelo sistema.
Confirme que o provedor **Email** está ligado.

## Passo 4 — Criar o seu usuário (o primeiro vira administrador)
1. **Authentication › Users › Add user › Create new user**.
2. Informe seu e-mail e uma senha, e **marque "Auto Confirm User"**.
3. O primeiro usuário criado se torna **administrador** automaticamente. Os demais serão cadastrados depois pelo próprio sistema.

## Passo 5 — Endereço do site (para "esqueci minha senha")
Depois de publicar no GitHub Pages (passo 8), volte em **Authentication › URL Configuration** e coloque em **Site URL** o endereço final, por exemplo `https://SEU-USUARIO.github.io/NOME-DO-REPO/`. Também adicione o mesmo endereço em **Redirect URLs**.

## Passo 6 — Publicar a função que cadastra usuários
Ela roda no servidor (usa a chave secreta com segurança) e só obedece administradores.

**Pelo painel (mais simples):**
1. **Edge Functions › Deploy a new function › Via Editor**.
2. Nome da função: `admin-users` (exatamente).
3. Apague o exemplo, cole o conteúdo de `supabase/functions/admin-users/index.ts` e clique em **Deploy**.
4. Nas opções da função, deixe **"Verify JWT"** ligado (padrão).

**Ou pela linha de comando (opcional):**
```
npm i -g supabase
supabase login
supabase link --project-ref SEU_PROJECT_REF
supabase functions deploy admin-users
```
As variáveis `SUPABASE_URL`, `SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY` já existem automaticamente dentro da função; você não precisa configurá-las.

## Passo 7 — Ligar o site ao seu projeto
1. **Project Settings › API** (ou o botão **Connect**): copie a **Project URL** e a chave **anon / publishable**.
2. Edite o arquivo `config.js`:
```js
window.KB_CONFIG = {
  SUPABASE_URL: 'https://xxxxxxxx.supabase.co',
  SUPABASE_ANON_KEY: 'eyJ... (chave pública)'
};
```
> ⚠️ Use **somente** a chave pública (*anon/publishable*). **Nunca** coloque a `service_role` (secreta) aqui: o site é público. A anon é feita para ficar no site; quem protege os dados são as regras do banco (RLS) do passo 2.

## Passo 8 — Publicar no GitHub Pages
1. No GitHub: **New repository** (pode ser **privado** com o seu plano pago). Dê um nome, por exemplo `kanban`.
2. Envie para o repositório todos os arquivos deste pacote (arraste na tela **Add file › Upload files**): `index.html`, `style.css`, `config.js`, `core.js`, `ops.js`, `views.js`, `card.js`, `dialogs.js`, `auth.js`, `app.js`, `.nojekyll`, a pasta `supabase/` e este README.
3. **Settings › Pages › Build and deployment**: *Source* = **Deploy from a branch**, branch **main**, pasta **/ (root)** → **Save**.
4. Em 1–2 minutos o endereço aparece: `https://SEU-USUARIO.github.io/kanban/`.

> Mesmo com repositório privado, o **site** fica acessível pela internet — mas só mostra a tela de login. Os dados ficam no Supabase, protegidos por senha e regras.

## Passo 9 — Primeiro acesso
1. Abra o endereço do site e entre com o e-mail e a senha do passo 4.
2. Crie o **workspace** (tela de boas-vindas).
3. Vá em **Início › Membros › Cadastrar usuário**: nome, e-mail, senha inicial (há o botão **Gerar senha**) e papel. O sistema mostra o endereço, o e-mail e a senha para você enviar à pessoa.
4. Em **Membros** você também: troca o papel, renomeia, **redefine a senha**, **desativa/reativa** o acesso e remove o usuário. **Acesso aos quadros** libera ou bloqueia quadro por quadro, para cada pessoa.

---

## Papéis
| Papel | Pode |
|---|---|
| **Administrador** | Tudo, inclusive cadastrar usuários, criar workspace, mudar acesso e visibilidade de qualquer quadro |
| **Membro** | Criar quadros; editar quadros do workspace; ser administrador de quadros que criou |
| **Convidado** | Só vê quadros em que foi adicionado (pode ser "somente leitura"); não cria quadros |

Por quadro: *Administrador, Membro, Somente leitura* ou *Sem acesso* (bloqueio explícito). Tudo isso é **verificado no servidor**: mesmo alterando o site no navegador, ninguém consegue ver ou editar o que não pode.

## Limites e cuidados
- **Plano gratuito do Supabase**: 50.000 usuários ativos/mês, 500 MB de banco, 5 GB de tráfego. Projetos gratuitos são **pausados após ~1 semana sem uso** (o plano Pro, US$ 25/mês, evita isso). Confira os valores atuais em supabase.com/pricing.
- **E-mails de "esqueci minha senha"**: o envio padrão do Supabase tem limite baixo. Para uso real, configure um SMTP próprio em *Authentication › SMTP Settings*. Sempre dá para o administrador redefinir a senha manualmente.
- **A senha inicial** que o administrador define fica visível para ele na hora do cadastro; peça para a pessoa trocá-la (menu do avatar › *Alterar minha senha*).
- **Convidados** conseguem ver a lista de pessoas do sistema (nome/e-mail), necessária para mostrar membros nos cartões.
- O **plano/contagem de automações** é uma demonstração gravada no workspace (qualquer membro consegue alterar); não substitui cobrança real.
- **Captura rápida**: nesta versão usa análise simples do texto (não usa IA externa).
- **Envio de arquivos** (anexo/capa) está desativado; use links do Drive, Dropbox ou OneDrive. (Dá para acrescentar com o Supabase Storage depois.)
- Faça **backup** de vez em quando: *Início › Configurações › Exportar tudo (JSON)*.

## Problemas comuns
| Sintoma | Causa / solução |
|---|---|
| "Configuração pendente" | `config.js` sem URL/chave (passo 7) |
| "E-mail ou senha incorretos" | Confira e-mail e senha; o usuário deve ter sido criado com *Auto Confirm* |
| "Sem acesso" ao entrar | O usuário foi criado antes de rodar o `schema.sql` (sem perfil) ou está desativado. Rode o passo 2 e recrie o usuário |
| "A função admin-users não respondeu" | Passo 6 não feito, ou nome da função diferente |
| "Sem permissão para essa alteração" | Seu papel no quadro é somente leitura ou foi bloqueado |
| Site em branco / 404 | Pages ainda publicando, ou arquivos dentro de uma subpasta no repositório |

## Estrutura do pacote
`index.html`, `style.css`, `config.js` (suas chaves públicas), `auth.js` (login e cadastro de usuários), `core.js`/`ops.js`/`views.js`/`card.js`/`dialogs.js`/`app.js` (o sistema), `supabase/schema.sql` (tabelas e segurança), `supabase/functions/admin-users/index.ts` (função de administração).
