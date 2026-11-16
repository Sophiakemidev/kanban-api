import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { setup } from "./helpers.js";

describe("tarefas", () => {
  let app: ReturnType<typeof setup>["app"];
  let token: string;
  const api = () => ({
    get: (url: string) => request(app).get(url).auth(token, { type: "bearer" }),
    post: (url: string, body: object) => request(app).post(url).auth(token, { type: "bearer" }).send(body),
    patch: (url: string, body: object) => request(app).patch(url).auth(token, { type: "bearer" }).send(body),
    delete: (url: string) => request(app).delete(url).auth(token, { type: "bearer" }),
  });

  beforeEach(async () => {
    const ctx = setup();
    app = ctx.app;
    token = (await ctx.registerUser()).token;
  });

  it("exige autenticação", async () => {
    expect((await request(app).get("/tasks")).status).toBe(401);
  });

  it("cria uma tarefa com valores padrão", async () => {
    const res = await api().post("/tasks", { title: "Estudar SQL" });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: "Estudar SQL",
      description: "",
      status: "todo",
      priority: "medium",
      dueDate: null,
    });
  });

  it("valida a criação", async () => {
    const res = await api().post("/tasks", { title: "", status: "pausada", dueDate: "31/12/2026" });
    expect(res.status).toBe(400);
    expect(res.body.details).toHaveLength(3);
  });

  it("lê, atualiza e apaga uma tarefa", async () => {
    const { body: task } = await api().post("/tasks", { title: "Criar API" });

    expect((await api().get(`/tasks/${task.id}`)).body.title).toBe("Criar API");

    const updated = await api().patch(`/tasks/${task.id}`, { status: "doing", dueDate: "2026-12-01" });
    expect(updated.status).toBe(200);
    expect(updated.body).toMatchObject({ status: "doing", dueDate: "2026-12-01", title: "Criar API" });

    expect((await api().delete(`/tasks/${task.id}`)).status).toBe(204);
    expect((await api().get(`/tasks/${task.id}`)).status).toBe(404);
  });

  it("recusa atualização vazia e id inválido", async () => {
    const { body: task } = await api().post("/tasks", { title: "Tarefa" });
    expect((await api().patch(`/tasks/${task.id}`, {})).status).toBe(400);
    expect((await api().get("/tasks/abc")).status).toBe(400);
  });

  it("não deixa um usuário ver ou mexer na tarefa de outro", async () => {
    const { body: task } = await api().post("/tasks", { title: "Privada" });

    const other = await request(app)
      .post("/auth/register")
      .send({ name: "Outra", email: "outra@exemplo.com", password: "senha-segura" });
    const asOther = (req: request.Test) => req.auth(other.body.token, { type: "bearer" });

    expect((await asOther(request(app).get(`/tasks/${task.id}`))).status).toBe(404);
    expect((await asOther(request(app).patch(`/tasks/${task.id}`)).send({ title: "x" })).status).toBe(404);
    expect((await asOther(request(app).delete(`/tasks/${task.id}`))).status).toBe(404);
    expect((await asOther(request(app).get("/tasks"))).body.meta.total).toBe(0);
  });

  it("filtra, busca e pagina, com as de alta prioridade primeiro", async () => {
    await api().post("/tasks", { title: "Ler documentação", priority: "low" });
    await api().post("/tasks", { title: "Corrigir bug no login", priority: "high", status: "doing" });
    await api().post("/tasks", { title: "Escrever testes", priority: "high" });

    const all = await api().get("/tasks");
    expect(all.body.data.map((t: { title: string }) => t.title)).toEqual([
      "Corrigir bug no login",
      "Escrever testes",
      "Ler documentação",
    ]);

    expect((await api().get("/tasks?status=doing")).body.meta.total).toBe(1);
    expect((await api().get("/tasks?search=testes")).body.data[0].title).toBe("Escrever testes");

    const page2 = await api().get("/tasks?limit=2&page=2");
    expect(page2.body.data).toHaveLength(1);
    expect(page2.body.meta).toEqual({ page: 2, limit: 2, total: 3, pages: 2 });
  });

  it("agrupa as tarefas no quadro por status", async () => {
    await api().post("/tasks", { title: "A" });
    await api().post("/tasks", { title: "B", status: "done" });

    const { body } = await api().get("/tasks/board");
    expect(body.todo).toHaveLength(1);
    expect(body.doing).toHaveLength(0);
    expect(body.done[0].title).toBe("B");
  });

  it("responde 400 para JSON malformado e 404 para rota inexistente", async () => {
    const bad = await request(app)
      .post("/tasks")
      .auth(token, { type: "bearer" })
      .set("Content-Type", "application/json")
      .send("{ title: ");
    expect(bad.status).toBe(400);
    expect((await request(app).get("/nao-existe")).status).toBe(404);
  });
});
