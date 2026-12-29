# Kanban API

![CI](https://github.com/Sophiakemidev/kanban-api/actions/workflows/ci.yml/badge.svg)

API REST para organizar tarefas em um quadro Kanban (**a fazer → fazendo → feito**), com cadastro, login por JWT e dados separados por usuário.

## Tecnologias

- **Node.js + TypeScript** com Express 5
- **SQLite** (better-sqlite3) com consultas parametrizadas
- **Zod** para validar tudo o que entra na API
- **JWT + bcrypt** para autenticação
- **Vitest + Supertest** para testes de integração
- **GitHub Actions** rodando tipos, testes e build a cada push

## Arquitetura

Cada funcionalidade é um módulo dividido em camadas, e cada camada tem uma responsabilidade só:

```
requisição → routes → service → repository → SQLite
             (HTTP)   (regras)   (SQL)
```

```
src/
├── app.ts              monta o Express recebendo o banco por parâmetro
├── server.ts           sobe o servidor
├── db.ts               conexão e criação das tabelas
├── middleware/         autenticação e tratamento central de erros
└── modules/
    ├── auth/           cadastro, login e /me
    └── tasks/          CRUD, filtros, paginação e quadro
```

## Como rodar

```bash
npm install
cp .env.example .env   # opcional
npm run dev            # http://localhost:3333
```

## Endpoints

| Método | Rota | Descrição |
|---|---|---|
| GET | `/health` | Verifica se a API está no ar |
| POST | `/auth/register` | Cria conta e devolve o token |
| POST | `/auth/login` | Faz login e devolve o token |
| GET | `/auth/me` | Dados do usuário logado |
| GET | `/tasks` | Lista com filtros `status`, `priority`, `search`, `page` e `limit` |
| GET | `/tasks/board` | Tarefas agrupadas por status |
| GET | `/tasks/:id` | Uma tarefa |
| POST | `/tasks` | Cria tarefa |
| PATCH | `/tasks/:id` | Atualiza campos (ex.: mover de coluna) |
| DELETE | `/tasks/:id` | Remove tarefa |

As rotas de `/tasks` exigem o cabeçalho `Authorization: Bearer <token>`. O arquivo [`requests.http`](requests.http) tem exemplos prontos.

```bash
curl -X POST http://localhost:3333/tasks \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"title":"Escrever testes","priority":"high"}'
```

### Erros

Todos os erros seguem o mesmo formato. Erros de validação listam o campo:

```json
{ "error": "Dados inválidos.", "details": [{ "field": "title", "message": "O título é obrigatório." }] }
```

## Testes

```bash
npm test
```

Os testes sobem a aplicação com um banco **em memória**, então rodam em cerca de 1 segundo sem afetar dados reais. Eles cobrem cadastro, login, validação, CRUD, filtros, paginação e o isolamento entre usuários.

## Decisões técnicas

- **Injeção de dependência simples:** `createApp({ db })` recebe o banco, o que facilita os testes.
- **Segurança:**
  - Senhas com bcrypt.
  - Mesma mensagem para email ou senha errados.
  - Responde 404 (não 403) para a tarefa de outro usuário, sem revelar que ela existe.
- **SQL seguro:** valores sempre como parâmetros. Os nomes de coluna do update vêm de uma lista fixa.
- **Erros centralizados:** as rotas só lançam erros, e um middleware transforma tudo em respostas padronizadas.

## Próximos passos

- [ ] Refresh token
- [ ] Documentação OpenAPI/Swagger
- [ ] Rate limit no login
- [ ] Deploy com PostgreSQL
