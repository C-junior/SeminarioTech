# Sistema de Gestão do Teletrabalho (SGT-TO) — API REST

**Instituição Parceira:** Agência de Tecnologia da Informação do Estado do Tocantins (ATI-TO)  
**Curso:** TECNOLOGIA EM ANÁLISE E DESENVOLVIMENTO DE SISTEMAS - TADS (UNITINS — Programação para Web II / 2026.2)  
**Repositório:** https://github.com/C-junior/SeminarioTech

API REST desenvolvida para gerenciar a pactuação de **Planos de Trabalho** e o acompanhamento de **Metas de Atividade** de servidores públicos estaduais em regime de teletrabalho (em conformidade com o Decreto Estadual nº 6.795/2024 e a Resolução CAST nº 01/2024), contando com autenticação JWT, controle de acesso baseado em perfis (RBAC), trilha de auditoria e fluxo completo de recuperação de senha.

> **Interface Web Opcional:** Ao iniciar o servidor, o projeto também disponibiliza uma interface web opcional em `http://localhost:3000` para visualização e testes interativos. Conforme o briefing da disciplina, toda a avaliação é realizada diretamente pelas rotas da API e pela coleção JSON.

---

## Integrantes da Equipe e Responsabilidades

| Integrante (Nome Completo) | CRUD Responsável | Rotas Principais |
| :--- | :--- | :--- |
| **Cristóvão Rodrigues de Carvalho Junior** | CRUD de Planos de Trabalho | `/planos` (`POST`, `GET`, `GET /:id`, `PUT /:id`, `DELETE /:id` e `POST /:id/clonar`) |
| **Wendell Magalhães** | CRUD de Metas de Atividade | `/metas` (`POST`, `GET`, `GET /:id`, `PUT /:id`, `DELETE /:id`) |

---

## Tecnologias Utilizadas

- **Runtime:** Node.js `v24.20.0` (ES Modules)
- **Framework Web:** Express `^4.21.2`
- **ORM e Banco de Dados:** Prisma ORM `^6.19.3` com **SQLite** (`prisma/schema.prisma` + migrations versionadas em `prisma/migrations/`)
- **Autenticação e Segurança:** `bcryptjs` (criptografia de senhas) e `jsonwebtoken` (JWT)
- **Validação de Dados:** `zod`
- **Variáveis de Ambiente e CORS:** `dotenv` e `cors`

---

## Passo a Passo de Instalação e Execução

1. **Clonar o repositório:**
   ```bash
   git clone https://github.com/C-junior/SeminarioTech.git
   cd SeminarioTech
   ```

2. **Instalar as dependências:**
   ```bash
   npm install
   ```

3. **Configurar as variáveis de ambiente:**
   Crie o arquivo `.env` na raiz do projeto a partir do `.env.example`:
   ```bash
   cp .env.example .env
   ```
   *(No Windows PowerShell: `Copy-Item .env.example .env`)*

4. **Aplicar as migrations do Prisma e popular o banco SQLite inicial (`seed`):**
   ```bash
   npx prisma migrate dev
   npx prisma db seed
   ```
   > O comando `npx prisma migrate dev` cria o banco SQLite local (`prisma/dev.db`) e executa automaticamente o script `prisma/seed.js`, populando a unidade **ATI-TO**, os **parâmetros de complexidade** (`BAIXA`, `MEDIA`, `ALTA`), dois **usuários de teste** (Chefia Imediata e Servidor), um **Plano de Trabalho** e uma **Meta de Atividade**.

5. **Iniciar o servidor em modo de desenvolvimento:**
   ```bash
   npm run dev
   ```
   A API ficará disponível na porta **3000**: `http://localhost:3000`.

---

## Lista de Rotas

Todas as rotas protegidas exigem o cabeçalho:
```http
Authorization: Bearer <TOKEN_JWT>
```

### Autenticação e Recuperação de Senha (Públicas)

| Método | URL | Descrição | Exige Token |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Verifica se a API está ativa | Não |
| `POST` | `/auth/register` | Cadastra um novo usuário (`servidor`) com senha criptografada (`bcrypt`) | Não |
| `POST` | `/auth/login` | Autentica e-mail/senha e retorna o token JWT | Não |
| `POST` | `/auth/forgot-password` | Gera token de recuperação com validade de 15 minutos e salva no banco | Não |
| `POST` | `/auth/reset-password` | Valida token/expiração, atualiza a senha criptografada e invalida o token | Não |

**Exemplos de corpo (`JSON`):**

- `POST /auth/register`:
  ```json
  {
    "nomeCompleto": "Tutor Avaliador ATI-TO",
    "email": "tutor.chefia@ati.to.gov.br",
    "senha": "Senha@123",
    "cpf": "33333333333",
    "matricula": "ATI-0003",
    "cargoFuncao": "Coordenador de Desenvolvimento",
    "perfilRbac": "CHEFIA_IMEDIATA",
    "emTeletrabalho": false,
    "unidadeId": "11111111-1111-4111-8111-111111111111"
  }
  ```
- `POST /auth/login`:
  ```json
  {
    "email": "tutor.chefia@ati.to.gov.br",
    "senha": "Senha@123"
  }
  ```
- `POST /auth/forgot-password`:
  ```json
  {
    "email": "tutor.chefia@ati.to.gov.br"
  }
  ```
- `POST /auth/reset-password`:
  ```json
  {
    "token": "<TOKEN_RECEBIDO>",
    "novaSenha": "NovaSenha@123"
  }
  ```

### Consultas Auxiliares (Protegidas por JWT)

| Método | URL | Descrição | Exige Token |
| :--- | :--- | :--- | :--- |
| `GET` | `/unidades` | Lista as unidades de lotação cadastradas | Sim |
| `GET` | `/parametros-complexidade` | Lista as faixas de complexidade (`BAIXA`, `MEDIA`, `ALTA`) | Sim |
| `GET` | `/servidores` | Lista os servidores cadastrados (sem expor `senhaHash`) | Sim |

### CRUD 1 — Planos de Trabalho (Responsável: Cristóvão Rodrigues de Carvalho Junior)

> **Regra de Perfil (RBAC — Importante):** Todas as operações de criação e modificação em `/planos` (`POST /planos`, `PUT /planos/:id`, `DELETE /planos/:id` e `POST /planos/:id/clonar`) **devem ser executadas por um usuário autenticado com perfil de chefia** (`CHEFIA_IMEDIATA` ou `GESTOR_ESTRATEGICO`). Usuários com perfil `SERVIDOR` têm acesso somente leitura (`GET`) em `/planos` e recebem `403 Forbidden` ao tentar criar, editar, clonar ou excluir um plano.

| Método | URL | Descrição | Exige Token |
| :--- | :--- | :--- | :--- |
| `POST` | `/planos` | Cria um novo plano de trabalho mensal | Sim (`CHEFIA_IMEDIATA` / `GESTOR_ESTRATEGICO`) |
| `GET` | `/planos` | Lista todos os planos (aceita filtros `servidorId`, `anoCompetencia`, `mesCompetencia`, `status`) | Sim |
| `GET` | `/planos/:id` | Busca um plano de trabalho específico pelo ID com suas metas | Sim |
| `PUT` | `/planos/:id` | Atualiza dados, horas, status e ciência eletrônica de um plano | Sim (`CHEFIA_IMEDIATA` / `GESTOR_ESTRATEGICO`) |
| `DELETE` | `/planos/:id` | Exclui um plano de trabalho pelo ID | Sim (`CHEFIA_IMEDIATA` / `GESTOR_ESTRATEGICO`) |
| `POST` | `/planos/:id/clonar` | Clona o plano e suas metas para uma nova competência (`anoCompetencia`/`mesCompetencia`) | Sim (`CHEFIA_IMEDIATA` / `GESTOR_ESTRATEGICO`) |

**Exemplos de corpo (`JSON`):**

- `POST /planos`:
  ```json
  {
    "servidorId": "33333333-3333-4333-8333-333333333302",
    "anoCompetencia": 2026,
    "mesCompetencia": 11,
    "modalidade": "PARCIAL",
    "horasPresenciais": 40,
    "horasTeletrabalho": 120,
    "status": "RASCUNHO",
    "aceiteChefia": true
  }
  ```
- `PUT /planos/:id`:
  ```json
  {
    "status": "ATIVO",
    "horasPresenciais": 32,
    "horasTeletrabalho": 128,
    "aceiteServidor": true,
    "aceiteChefia": true
  }
  ```
- `POST /planos/:id/clonar`:
  ```json
  {
    "anoCompetencia": 2026,
    "mesCompetencia": 12
  }
  ```

### CRUD 2 — Metas de Atividade (Responsável: Wendell Magalhães)

| Método | URL | Descrição | Exige Token |
| :--- | :--- | :--- | :--- |
| `POST` | `/metas` | Cadastra uma nova meta vinculada a um plano e a um parâmetro de complexidade | Sim |
| `GET` | `/metas` | Lista todas as metas (aceita filtros `planoId`, `statusExecucao`, `parametroComplexidadeId`) | Sim |
| `GET` | `/metas/:id` | Busca uma meta específica pelo ID | Sim |
| `PUT` | `/metas/:id` | Atualiza título, descrição, horas, prazo ou status de execução da meta | Sim |
| `DELETE` | `/metas/:id` | Exclui uma meta pelo ID | Sim |

**Exemplos de corpo (`JSON`):**

- `POST /metas`:
  ```json
  {
    "planoId": "<ID_DO_PLANO>",
    "parametroComplexidadeId": "22222222-2222-4222-8222-222222222202",
    "tituloMeta": "Desenvolver módulo de relatórios CAST",
    "descricaoEntrega": "Endpoints de consulta agregada para cumprimento do Art. 18 do Decreto nº 6.795/2024.",
    "horasEstimadas": 16,
    "dataPrazo": "2026-11-28T23:59:59.000Z",
    "statusExecucao": "A_FAZER"
  }
  ```
- `PUT /metas/:id`:
  ```json
  {
    "statusExecucao": "CONCLUIDA",
    "horasEstimadas": 14
  }
  ```

---

## Roteiro de Testes para o Tutor

O arquivo de coleção de requisições está localizado em:
> `collections/sgt-to-api.postman_collection.json`

### Como importar o arquivo JSON
1. Abra o **Postman**, **Insomnia** ou **Thunder Client**.
2. Clique em **Import** e selecione o arquivo `collections/sgt-to-api.postman_collection.json`.
3. A coleção já possui variáveis configuradas (`baseUrl`, `token`, `planoId`, `planoClonadoId`, `metaId`, `resetToken`, além dos UUIDs do `seed`).

### Usuários pré-cadastrados pelo Seed (opcional)
- **Chefia Imediata (`CHEFIA_IMEDIATA` — pode criar/alterar/excluir planos):** `chefia@ati.to.gov.br` | Senha: `Senha@123`
- **Servidor (`SERVIDOR` — somente leitura em `/planos`):** `servidor@ati.to.gov.br` | Senha: `Senha@123`

### Ordem recomendada de execução

1. **Pasta `01 - Autenticação`:**
   - Execute `1. Cadastrar Usuário (Chefia Imediata)` (`POST /auth/register`) — espera `201 Created`.
   - **Atenção ao perfil de chefia:** Para testar criação, atualização, clonagem e exclusão de **Planos de Trabalho** (`/planos`), o usuário logado **deve possuir perfil `CHEFIA_IMEDIATA` (ou `GESTOR_ESTRATEGICO`)**. A requisição `POST /auth/register` da coleção já envia `"perfilRbac": "CHEFIA_IMEDIATA"` preenchido; caso cadastre manualmente outro usuário, certifique-se de informar esse perfil (ou faça login com `chefia@ati.to.gov.br`).
   - Execute `2. Login (Gera Token JWT)` (`POST /auth/login`) — espera `200 OK` e salva automaticamente a variável `{{token}}` no Postman (se usar Insomnia/Thunder Client, copie o `token` retornado para a variável `token`).
   - *(Opcional)* Execute `3. Login com Senha Incorreta` para validar o retorno `401 Unauthorized`.

2. **Pasta `02 - Consultas Auxiliares`:**
   - Execute `GET /health` e as listagens autenticadas (`/unidades`, `/parametros-complexidade`, `/servidores`) para confirmar o funcionamento do middleware JWT e os IDs do seed.

3. **Pasta `03 - CRUD Planos de Trabalho (Cristóvão)`:**
   - Execute na ordem `1` -> `6` utilizando o token do perfil de chefia: `POST /planos` (`201`, salva `{{planoId}}`), `GET /planos` (`200`), `GET /planos/{{planoId}}` (`200`), `PUT /planos/{{planoId}}` (`200`), `POST /planos/{{planoId}}/clonar` (`201`, salva `{{planoClonadoId}}`) e `DELETE /planos/{{planoClonadoId}}` (`200`).

4. **Pasta `04 - CRUD Metas de Atividade (Wendell)`:**
   - Execute na ordem `1` -> `5`: `POST /metas` (`201`, vinculada a `{{planoId}}` e salva `{{metaId}}`), `GET /metas` (`200`), `GET /metas/{{metaId}}` (`200`), `PUT /metas/{{metaId}}` (`200`) e `DELETE /metas/{{metaId}}` (`200`).

5. **Pasta `05 - Recuperação de Senha`:**
   - Execute `1. Solicitar Recuperação de Senha` (`POST /auth/forgot-password`).
   - **Onde encontrar o token de recuperação:** O token é retornado diretamente no **corpo JSON da resposta** (`campo "token"`) **e também é impresso no console do servidor** onde `npm run dev` está rodando (`[RECUPERAÇÃO DE SENHA] ... Token: ...`). No Postman, a variável `{{resetToken}}` é preenchida automaticamente pelo script da requisição.
   - Execute `2. Redefinir Senha com Token` (`POST /auth/reset-password`) — espera `200 OK`.
   - Execute `3. Tentar Reutilizar Token` — espera `400 Bad Request` confirmando que o token foi invalidado após o uso.
   - Execute `4. Login com a Nova Senha` (`NovaSenha@123`) — espera `200 OK`.
