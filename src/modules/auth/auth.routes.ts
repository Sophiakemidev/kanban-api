import { Router } from "express";
import type { DB } from "../../db.js";
import { authenticate } from "../../middleware/authenticate.js";
import { loginSchema, registerSchema } from "./auth.schemas.js";
import { createAuthService } from "./auth.service.js";

export function authRoutes(db: DB, jwtSecret: string) {
  const service = createAuthService(db, jwtSecret);
  const router = Router();

  router.post("/register", async (req, res) => {
    const result = await service.register(registerSchema.parse(req.body));
    res.status(201).json(result);
  });

  router.post("/login", async (req, res) => {
    res.json(await service.login(loginSchema.parse(req.body)));
  });

  router.get("/me", authenticate(jwtSecret), (_req, res) => {
    res.json({ user: service.me(res.locals.userId) });
  });

  return router;
}
