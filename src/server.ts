import { createApp } from "./app.js";
import { createDatabase } from "./db.js";
import { config } from "./lib/config.js";

const db = createDatabase(config.databaseFile);
const app = createApp({ db, jwtSecret: config.jwtSecret });

const server = app.listen(config.port, () => {
  console.log(`Kanban API rodando em http://localhost:${config.port}`);
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    server.close(() => {
      db.close();
      process.exit(0);
    });
  });
}
