import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { AppError } from "../lib/errors.js";

export function authenticate(jwtSecret: string): RequestHandler {
  return (req, res, next) => {
    const [scheme, token] = req.headers.authorization?.split(" ") ?? [];
    if (scheme !== "Bearer" || !token) {
      throw new AppError(401, "Token de acesso ausente.");
    }

    try {
      const payload = jwt.verify(token, jwtSecret) as jwt.JwtPayload;
      res.locals.userId = Number(payload.sub);
    } catch {
      throw new AppError(401, "Token inválido ou expirado.");
    }
    next();
  };
}
