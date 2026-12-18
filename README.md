# RTS - Route Tech System

Sistema web para **gestão de frota de veículos**: cadastro de veículos e motoristas, solicitação e aprovação de reservas, controle de manutenções e alertas automáticos (manutenção por quilometragem e vencimento de CNH).

Projeto Full Stack desenvolvido como TCC, com **Front-End em HTML, CSS e JavaScript**, **Back-End em Node.js/Express no padrão MVC** e **persistência em PostgreSQL com Prisma ORM**. Front-End e Back-End ficam juntos neste repositório, cada um em sua pasta.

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

```text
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
