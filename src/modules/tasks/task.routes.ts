import { Router } from "express";
import type { DB } from "../../db.js";
import { authenticate } from "../../middleware/authenticate.js";
import { createTaskSchema, idParamSchema, listTasksSchema, updateTaskSchema } from "./task.schemas.js";
import { createTaskService } from "./task.service.js";

export function taskRoutes(db: DB, jwtSecret: string) {
  const service = createTaskService(db);
  const router = Router();

  router.use(authenticate(jwtSecret));

  router.get("/", (req, res) => {
    res.json(service.list(res.locals.userId, listTasksSchema.parse(req.query)));
  });

  router.get("/board", (_req, res) => {
    res.json(service.board(res.locals.userId));
  });

  router.get("/:id", (req, res) => {
    const { id } = idParamSchema.parse(req.params);
    res.json(service.get(res.locals.userId, id));
  });

  router.post("/", (req, res) => {
    res.status(201).json(service.create(res.locals.userId, createTaskSchema.parse(req.body)));
  });

  router.patch("/:id", (req, res) => {
    const { id } = idParamSchema.parse(req.params);
    res.json(service.update(res.locals.userId, id, updateTaskSchema.parse(req.body)));
  });

  router.delete("/:id", (req, res) => {
    const { id } = idParamSchema.parse(req.params);
    service.remove(res.locals.userId, id);
    res.status(204).end();
  });

  return router;
}
