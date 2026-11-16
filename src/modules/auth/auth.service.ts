import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { DB } from "../../db.js";
import { AppError } from "../../lib/errors.js";
import type { LoginInput, RegisterInput } from "./auth.schemas.js";

type UserRow = { id: number; name: string; email: string; password_hash: string; created_at: string };

const toPublicUser = (row: UserRow) => ({
  id: row.id,
  name: row.name,
  email: row.email,
  createdAt: row.created_at,
});

export function createAuthService(db: DB, jwtSecret: string) {
  const findByEmail = db.prepare<[string], UserRow>("SELECT * FROM users WHERE email = ?");
  const findById = db.prepare<[number], UserRow>("SELECT * FROM users WHERE id = ?");
  const insert = db.prepare<[string, string, string]>(
    "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
  );

  const issueToken = (userId: number) =>
    jwt.sign({}, jwtSecret, { subject: String(userId), expiresIn: "1h" });

  return {
    async register(input: RegisterInput) {
      if (findByEmail.get(input.email)) {
        throw new AppError(409, "Este email já está cadastrado.");
      }
      const hash = await bcrypt.hash(input.password, 10);
      const { lastInsertRowid } = insert.run(input.name, input.email, hash);
      const user = findById.get(Number(lastInsertRowid))!;
      return { user: toPublicUser(user), token: issueToken(user.id) };
    },

    async login(input: LoginInput) {
      const user = findByEmail.get(input.email);

      const valid = user && (await bcrypt.compare(input.password, user.password_hash));
      if (!user || !valid) {
        throw new AppError(401, "Email ou senha incorretos.");
      }
      return { user: toPublicUser(user), token: issueToken(user.id) };
    },

    me(userId: number) {
      const user = findById.get(userId);
      if (!user) throw new AppError(401, "Usuário não existe mais.");
      return toPublicUser(user);
    },
  };
}
