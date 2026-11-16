import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";
import { AppError } from "../lib/errors.js";

export const notFoundHandler: RequestHandler = (_req, _res, next) => {
  next(new AppError(404, "Rota não encontrada."));
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ZodError) {
    res.status(400).json({
      error: "Dados inválidos.",
      details: error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
    return;
  }

  if (error instanceof AppError) {
    res.status(error.status).json({ error: error.message });
    return;
  }

  if (error?.type === "entity.parse.failed") {
    res.status(400).json({ error: "JSON inválido." });
    return;
  }

  console.error(error);
  res.status(500).json({ error: "Erro interno do servidor." });
};
