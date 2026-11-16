const isProduction = process.env.NODE_ENV === "production";

if (isProduction && !process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET é obrigatório em produção.");
}

export const config = {
  port: Number(process.env.PORT ?? 3333),
  jwtSecret: process.env.JWT_SECRET ?? "segredo-apenas-para-desenvolvimento",
  databaseFile: process.env.DATABASE_FILE ?? "kanban.db",
};
