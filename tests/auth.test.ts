import request from "supertest";
import { describe, expect, it } from "vitest";
import { setup } from "./helpers.js";

describe("autenticação", () => {
  it("cadastra um usuário e devolve token sem expor a senha", async () => {
    const { app } = setup();
    const res = await request(app)
      .post("/auth/register")
      .send({ name: "Sophia", email: "Sophia@Exemplo.com", password: "senha-segura" });

    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ name: "Sophia", email: "sophia@exemplo.com" });
    expect(res.body.user).not.toHaveProperty("password_hash");
  });

  it("recusa email duplicado", async () => {
    const { app, registerUser } = setup();
    await registerUser();
    const res = await request(app)
      .post("/auth/register")
      .send({ name: "Outra", email: "sophia@exemplo.com", password: "senha-segura" });
    expect(res.status).toBe(409);
  });

  it("valida os campos do cadastro", async () => {
    const { app } = setup();
    const res = await request(app)
      .post("/auth/register")
      .send({ name: "S", email: "não-é-email", password: "123" });

    expect(res.status).toBe(400);
    expect(res.body.details.map((d: { field: string }) => d.field).sort()).toEqual([
      "email",
      "name",
      "password",
    ]);
  });

  it("faz login com a senha certa e recusa a errada", async () => {
    const { app, registerUser } = setup();
    await registerUser();

    const ok = await request(app)
      .post("/auth/login")
      .send({ email: "sophia@exemplo.com", password: "senha-segura" });
    expect(ok.status).toBe(200);

    const wrong = await request(app)
      .post("/auth/login")
      .send({ email: "sophia@exemplo.com", password: "senha-errada" });
    expect(wrong.status).toBe(401);
  });

  it("protege /auth/me com token", async () => {
    const { app, registerUser } = setup();
    const { token } = await registerUser();

    expect((await request(app).get("/auth/me")).status).toBe(401);
    expect((await request(app).get("/auth/me").auth("token-falso", { type: "bearer" })).status).toBe(401);

    const res = await request(app).get("/auth/me").auth(token, { type: "bearer" });
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe("sophia@exemplo.com");
  });
});
