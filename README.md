# RTS - Route Tech System

Sistema web para **gestão de frota de veículos**: cadastro de veículos e motoristas, solicitação e aprovação de reservas, controle de manutenções e alertas automáticos (manutenção por quilometragem e vencimento de CNH).

Projeto Full Stack desenvolvido como TCC, com **Front-End em HTML, CSS e JavaScript**, **Back-End em Node.js/Express no padrão MVC** e **persistência em PostgreSQL com Prisma ORM**. Front-End e Back-End ficam juntos neste repositório, cada um em sua pasta.

**Repositório:** https://github.com/Route-Tech-System/RTS-WEB-FULLSTACK.git

**Equipe:** Erick Azevedo, Matheus Almeida, Filipe Gomes, Julia Amarijo e João Victor.

---

## Sumário

1. [Tecnologias](#1-tecnologias)
2. [Estrutura do projeto](#2-estrutura-do-projeto)
3. [Arquitetura MVC do Back-End](#3-arquitetura-mvc-do-back-end)
4. [Banco de dados (Prisma)](#4-banco-de-dados-prisma)
5. [Variáveis de ambiente](#5-variáveis-de-ambiente)
6. [Como rodar o projeto](#6-como-rodar-o-projeto)
7. [Comandos do Prisma](#7-comandos-do-prisma)
8. [Endpoints da API](#8-endpoints-da-api)
9. [Integração Front-End ↔ API (Fetch)](#9-integração-front-end--api-fetch)
10. [Segurança](#10-segurança)
11. [Cuidados para a equipe](#11-cuidados-para-a-equipe)

---

## 1. Tecnologias

| Camada | Tecnologias |
|---|---|
| Front-End | HTML5, CSS3, JavaScript (Fetch API, `async/await`) |
| Back-End | Node.js, Express 5, Zod (validação), JSON Web Token (autenticação), bcryptjs (senhas) |
| Banco de dados | PostgreSQL (Neon, na nuvem) + Prisma ORM 7 (com `@prisma/adapter-pg`) |

---

## 2. Estrutura do projeto

```
RTS-Fullstack/
├── README.md                      # Este arquivo
├── backend/
│   ├── prisma/                    # O MODELO
│   │   ├── schema.prisma          #   tabelas, tipos, chaves e relacionamentos
│   │   └── migrations/            #   histórico das migrations (SQL)
│   ├── src/
│   │   ├── lib/
│   │   │   └── prisma.js          # A CONEXÃO: instância única do Prisma Client
│   │   ├── routes/                # O RECEPCIONISTA: define endpoints e direciona
│   │   ├── schemas/               # O ESCUDO: validação de entrada com Zod
│   │   ├── middlewares/           # OS INTERCEPTADORES: JSON/CORS, validação, autenticação e erros
│   │   ├── controllers/           # O GERENTE: regras de negócio, Prisma e respostas HTTP
│   │   └── server.js              # Configura o Express (CORS, JSON, rotas, erros)
│   ├── prisma7.config.ts          # Configuração do Prisma (schema, migrations, DATABASE_URL)
│   ├── .env.example               # Modelo das variáveis de ambiente (sem dados reais)
│   ├── .gitignore
│   └── package.json
│
└── frontend/
    ├── index.html                 # Página inicial
    ├── login.html / login.js      # Login de gestor e motorista
    ├── api.js                     # Comunicação com a API (usado por todas as páginas)
    ├── painel.html / painel.js    # Dashboard do gestor
    ├── reservas.html / .js        # Reservas: listar, filtrar, aprovar, recusar, excluir
    ├── veiculos.html / .js        # Veículos: CRUD completo
    ├── motoristas.html / .js      # Motoristas: cadastrar, ativar/desativar, excluir
    ├── manutencoes.html / .js     # Manutenções: alertas, histórico e exclusão
    ├── registrar-manutencao.*     # Cadastro de manutenção
    ├── notificacoes.html / .js    # Avisos do sistema para o gestor
    ├── painelMotorista.* , agendamentoMotorista.html / agendamento.js
    │                              # Área do motorista: painel e solicitação de reservas
    ├── *.css                      # Estilos (painel.css, dashboard.css, cadastro.css, landing.css)
    └── script.js                  # Script das páginas que ainda usam dados estáticos
```

---

## 3. Arquitetura MVC do Back-End

Cada requisição passa pelas camadas nesta ordem:

```
Requisição → routes → middlewares (autenticar, validarId, validar(schema)) → controller → Prisma → PostgreSQL
                                                                                 ↓
Resposta JSON  ←────────────────────────────────────────────────────────── controller
```

| Pasta | Papel | Exemplo |
|---|---|---|
| `prisma/` | **Model**: estrutura das tabelas e histórico de migrations | `schema.prisma` define `Veiculo`, `Reserva`... |
| `src/lib/` | **Conexão**: cria e exporta uma única instância do `PrismaClient` | `prisma.js` |
| `src/routes/` | Só define os endpoints e chama o controller, sem regra de negócio | `veiculo.routes.js` |
| `src/schemas/` | Contratos de validação com `z.object()`; rejeita dados inválidos antes do controller | `veiculo.schema.js` |
| `src/middlewares/` | Funções intermediárias que usam `next()` | `validar.js`, `validarId.js`, `autenticar.js`, `tratarErros.js` |
| `src/controllers/` | Regras de negócio, consultas ao Prisma (`findMany`, `findUnique`, `create`, `update`, `delete`) e respostas HTTP | `veiculo.controller.js` |

**Middlewares:**

- `config.js`: configura `cors()` e `express.json()` (chamado pelo `server.js`).
- `validar(schema)` / `validarQuery(schema)`: validam `req.body` / `req.query` (ex.: `?status=`) com Zod. Se falhar, responde **400** com a lista `detalhes: [{ campo, mensagem }]`.
- `validarId`: garante que o `:id` da URL é um número inteiro positivo.
- `autenticar` e `autorizarTipo("gestor" | "motorista")`: conferem o token JWT e o tipo de usuário (**401** / **403**).
- `tratarErros`: tratador global, que converte erros em respostas HTTP:
  - **400**: dados inválidos (Zod);
  - **404**: registro não encontrado (Prisma `P2025`);
  - **409**: valor duplicado (`P2002`) ou registro ligado a outros dados (`P2003`);
  - **500**: erro interno.

**Regras de negócio** que ficam nos controllers:

- **Reservas:**
  - não permite reserva em período que conflite com outra do mesmo veículo (**409**);
  - só aceita veículos com status `disponivel`;
  - na recusa, exige motivo.
- **Notificações:** gera alertas de manutenção vencida ou próxima (pela quilometragem) e de CNH vencida ou a vencer em 30 dias.
- **Dashboard:** calcula os indicadores da frota (disponíveis, reservas ativas e pendentes, custo de manutenção do mês, quilometragem média).

---

## 4. Banco de dados (Prisma)

Banco **PostgreSQL** hospedado no **Neon**, compartilhado pela equipe. Modelos definidos em `backend/prisma/schema.prisma`:

| Modelo | Principais campos | Relacionamentos |
|---|---|---|
| `Veiculo` | `id` (PK), `marca?`, `modelo`, `placa` (único), `ano`, `combustivel?`, `quilometragem`, `status` (enum) | 1:N com `Reserva` e `Manutencao` |
| `Motorista` | `id` (PK), `nome`, `matricula?` (único), `cnh` (único), `categoriaCnh`, `validadeCnh`, `email` (único), `telefone?`, `senha` (hash), `ativo` | 1:N com `Reserva` |
| `Gestor` | `id` (PK), `nome`, `email` (único), `senha` (hash), `ativo` | |
| `Reserva` | `id` (PK), `motoristaId` (FK), `veiculoId` (FK), `inicio`, `fim`, `destino?`, `finalidade?`, `prioridade?`, `status` (enum), `motivoRecusa?` | N:1 com `Motorista` e `Veiculo` |
| `Manutencao` | `id` (PK), `veiculoId` (FK), `tipo`, `data`, `quilometragem`, `custo` (Decimal 10,2), `proximaRevisaoKm?` | N:1 com `Veiculo` |

`?` indica campo opcional.

**Enums:**

- `StatusVeiculo`: `disponivel`, `reservado`, `em_manutencao`, `indisponivel`;
- `StatusReserva`: `pendente`, `aprovado`, `recusado`.

A migration inicial (`prisma/migrations/20261214234202_init`) cria todas as tabelas, enums, índices e chaves estrangeiras.

---

## 5. Variáveis de ambiente

O Back-End lê as variáveis do arquivo `backend/.env`. Esse arquivo **não vai para o GitHub**. Use o `.env.example` como modelo:

```env
DATABASE_URL="postgresql://USUARIO:SENHA@HOST/BANCO?sslmode=require"
JWT_SECRET="COLOQUE_SUA_CHAVE_SECRETA_AQUI"
```

| Variável | Para que serve |
|---|---|
| `DATABASE_URL` | String de conexão com o PostgreSQL (Neon). Usada pelo Prisma Client e pelas migrations. |
| `JWT_SECRET` | Chave usada para assinar e validar os tokens de login (JWT). |

> Os valores reais são passados pela responsável pelo banco por **mensagem privada**. Nunca publique o `.env`.

O Front-End não usa `.env`. O endereço da API fica no início do `frontend/api.js`:

```js
const API_URL = "http://localhost:3000";
```

---

## 6. Como rodar o projeto

### Pré-requisitos

- **Node.js 22.18 ou superior.** O Prisma Client gerado é TypeScript e é importado direto pelo Node. Confira com `node -v`.
- Git e VS Code (com a extensão **Live Server**).

### Clonar o repositório

```bash
git clone https://github.com/lipegoms/RTS-Fullstack.git
cd RTS-Fullstack
```

### Back-End

Em um terminal, a partir da pasta `RTS-Fullstack`:

```bash
cd backend

# 1. Instalar as dependências
npm install

# 2. Criar o .env a partir do modelo e preencher com os valores reais
cp .env.example .env        # no Windows: copy .env.example .env

# 3. Gerar o Prisma Client (pasta generated/, que não vai para o Git)
npx prisma generate

# 4. Aplicar as migrations pendentes (seguro, não apaga dados)
npx prisma migrate deploy

# 5. (Banco vazio) Criar o primeiro gestor
npm run seed

# 6. Iniciar o servidor
npm run dev                 # com nodemon (reinicia ao salvar)
# ou
npm start                   # sem nodemon
```

Se tudo estiver certo, aparece: `Servidor rodando na porta 3000`.

### Front-End

1. Com o Back-End rodando, abra a pasta `RTS-Fullstack` no VS Code.
2. Na pasta `frontend`, clique com o botão direito em `index.html` e escolha **Open with Live Server**.
3. Clique em **Gestor** ou **Motorista** e faça login com um usuário cadastrado no banco.

### Primeiro acesso

Todas as rotas da API, exceto o login, exigem token, e só um gestor logado cadastra outro gestor. Para criar o seu acesso:

Em um banco vazio, rode `npm run seed` na pasta `backend`. Ele cria o gestor `gestor@rts.com` com senha `rts12345` (ou os valores de `SEED_GESTOR_EMAIL`, `SEED_GESTOR_SENHA` e `SEED_GESTOR_NOME` do `.env`). Troque a senha depois. Para cadastrar outros gestores:

1. Faça login com um gestor existente em `POST /auth/gestor/login` (Thunder Client ou Postman) e copie o `token`.
2. Envie `POST /gestores` com o header `Authorization: Bearer <token>` e o corpo:
   ```json
   { "nome": "Seu Nome", "email": "voce@rts.com", "senha": "minimo8caracteres" }
   ```
3. Motoristas são cadastrados pelo gestor na própria tela **Motoristas** e depois entram pela área do motorista.

---

## 7. Comandos do Prisma

Rode todos dentro da pasta `backend`.

| Comando | Quando usar |
|---|---|
| `npx prisma generate` | Depois do `npm install` e sempre que o `schema.prisma` mudar. Gera o Prisma Client. |
| `npx prisma migrate deploy` | Depois de cada `git pull`. Aplica migrations novas sem apagar dados. |
| `npx prisma migrate status` | Mostra quais migrations já foram aplicadas no banco. |
| `npx prisma studio` | Abre uma interface no navegador para ver e editar os dados das tabelas. |
| `npx prisma migrate dev --name <nome>` | **Só a responsável pelo banco.** Cria uma nova migration depois de alterar o `schema.prisma`. |

**Rotina de cada integrante depois de `git pull`:**

```bash
npm install
npx prisma migrate deploy
npx prisma generate
```

---

## 8. Endpoints da API

URL base: `http://localhost:3000`. Exceto o login, todas as rotas exigem o header `Authorization: Bearer <token>`.

| Método | Rota | Quem pode | Descrição |
|---|---|---|---|
| POST | `/auth/gestor/login` | público | Login do gestor (retorna token) |
| POST | `/auth/motorista/login` | público | Login do motorista (retorna token) |
| GET | `/veiculos?status=` | gestor, motorista | Lista veículos (filtro opcional por status) |
| GET | `/veiculos/:id` | gestor, motorista | Busca um veículo |
| GET | `/veiculos/:id/revisao` | gestor, motorista | Próxima revisão do veículo |
| GET | `/veiculos/:id/situacao` | gestor, motorista | Situação das manutenções do veículo |
| POST | `/veiculos` | gestor | Cadastra veículo |
| PUT | `/veiculos/:id` | gestor | Atualiza veículo |
| DELETE | `/veiculos/:id` | gestor | Exclui veículo |
| GET | `/reservas?status=` | gestor, motorista | Lista reservas (filtro opcional por status) |
| GET | `/reservas/:id` | gestor, motorista | Busca uma reserva |
| POST | `/reservas` | gestor, motorista | Solicita reserva (verifica conflito de horário) |
| PATCH | `/reservas/:id/status` | gestor | Aprova ou recusa (recusa exige `motivoRecusa`) |
| DELETE | `/reservas/:id` | gestor | Exclui reserva |
| GET | `/motoristas` | gestor | Lista motoristas (com situação da CNH) |
| GET | `/motoristas/:id` | gestor | Busca um motorista |
| POST | `/motoristas` | gestor | Cadastra motorista |
| PUT | `/motoristas/:id` | gestor | Atualiza motorista (inclusive `ativo`) |
| DELETE | `/motoristas/:id` | gestor | Exclui motorista |
| GET | `/manutencoes` | gestor, motorista | Lista manutenções |
| POST | `/manutencoes` | gestor | Registra manutenção |
| PUT | `/manutencoes/:id` | gestor | Atualiza manutenção |
| DELETE | `/manutencoes/:id` | gestor | Exclui manutenção |
| GET | `/gestores` | gestor | Lista gestores |
| GET | `/gestores/:id` | gestor | Busca um gestor |
| POST | `/gestores` | gestor | Cadastra gestor |
| PUT | `/gestores/:id` | gestor | Atualiza gestor |
| DELETE | `/gestores/:id` | gestor | Exclui gestor |
| GET | `/notificacoes` | gestor, motorista | Alertas de manutenção e CNH |
| GET | `/dashboard` | gestor | Indicadores do painel |

---

## 9. Integração Front-End ↔ API (Fetch)

Toda a comunicação passa pela função `requisicao()` do `frontend/api.js`, que:

- usa `fetch()` com `async/await`;
- envia o token JWT no header `Authorization`;
- em POST, PUT e PATCH, envia o corpo com `JSON.stringify()` e o header `Content-Type: application/json`;
- trata **falha de conexão** (servidor desligado) com `try...catch`;
- trata **erros HTTP** (400, 401, 403, 404, 409, 500) verificando `response.ok`;
- em caso de token vencido (401), volta para o login.

Exemplo de uso em um controller do Front-End (`veiculos.js`):

```js
try {
    const resposta = await requisicao("/veiculos", { metodo: "POST", corpo: dados });
    mostrarMensagem(mensagem, "sucesso", resposta.mensagem);
    await carregarVeiculos();               // atualiza a tela com os dados do banco
} catch (erro) {
    mostrarErro(mensagem, erro);            // mostra os erros do Zod (detalhes[].mensagem)
}
```

**Feedback visual:** todas as telas mostram mensagens de **carregando**, **sucesso** e **erro**. Nos erros de validação, a lista de mensagens do Zod aparece campo a campo. Os formulários usam `novalidate` para que a validação seja feita pelo Zod no Back-End.

**Ciclo completo do CRUD** (exemplo: tela **Veículos**):

| Operação | Na interface | Requisição |
|---|---|---|
| Create | Formulário "Cadastrar veículo" | `POST /veiculos` |
| Read | Lista ao abrir a página e botões de filtro | `GET /veiculos?status=` |
| Update | Botão "Editar", que preenche o formulário | `PUT /veiculos/:id` |
| Delete | Botão "Excluir", que remove a linha da tela | `DELETE /veiculos/:id` |

O mesmo padrão aparece em Reservas (com `PATCH` para aprovar/recusar), Motoristas, Manutenções, Dashboard, Notificações e na área do motorista.

**Páginas com dados ilustrativos:** Relatórios, Perfil, Frotas, Check-List e Notificações do motorista ainda não têm rotas na API. Elas exigem login, mas mostram dados fixos. A página `cadastro.html` também é só um protótipo, porque não há cadastro público (gestores e motoristas são cadastrados por um gestor logado).

---

## 10. Segurança

- `DATABASE_URL` e `JWT_SECRET` ficam só no `.env`, que está no `.gitignore`.
- O `.gitignore` da pasta `backend` ignora `node_modules/`, `.env` (e variações, exceto `.env.example`) e `generated/` (Prisma Client gerado).
- Senhas são salvas com **hash bcrypt** e nunca são devolvidas pela API.
- Rotas protegidas por **JWT** (expira em 8 horas) e por **tipo de usuário** (gestor ou motorista).
- Toda entrada de dados é validada pelo **Zod** antes de chegar ao banco.

---

## 11. Cuidados para a equipe

- **Não execute** `npx prisma migrate reset` nem comandos que apaguem ou recriem tabelas. O banco é compartilhado.
- **Só a responsável pelo banco** altera o `schema.prisma` e cria migrations (`migrate dev`). Quem precisar de um campo novo pede a ela.
- Depois de cada `git pull`, use `migrate deploy` e `generate`, **nunca** `migrate dev`.
- Os dados de teste são **compartilhados**: o que um integrante cadastra aparece para todos.
- A API roda localmente (`localhost:3000`). Para acessá-la de outros computadores, ainda é preciso hospedá-la.
#   R T S - W E B - F U L L S T A C K 
 
 