import express from "express";
import type { DB } from "./db.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { authRoutes } from "./modules/auth/auth.routes.js";
import { taskRoutes } from "./modules/tasks/task.routes.js";

export function createApp({ db, jwtSecret }: { db: DB; jwtSecret: string }) {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "100kb" }));

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });
  app.use("/auth", authRoutes(db, jwtSecret));
  app.use("/tasks", taskRoutes(db, jwtSecret));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
