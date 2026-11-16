import request from "supertest";
import { createApp } from "../src/app.js";
import { createDatabase } from "../src/db.js";

export function setup() {
  const app = createApp({ db: createDatabase(":memory:"), jwtSecret: "segredo-de-teste" });

  const registerUser = async (email = "sophia@exemplo.com") => {
    const res = await request(app)
      .post("/auth/register")
      .send({ name: "Sophia", email, password: "senha-segura" });
    return { token: res.body.token as string, user: res.body.user };
  };

  return { app, registerUser };
}
