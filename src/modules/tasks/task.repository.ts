import type { DB } from "../../db.js";
import type { CreateTaskInput, ListTasksQuery, Status, UpdateTaskInput } from "./task.schemas.js";

type TaskRow = {
  id: number;
  user_id: number;
  title: string;
  description: string;
  status: Status;
  priority: "low" | "medium" | "high";
  due_date: string | null;
  created_at: string;
  updated_at: string;
};

export type Task = ReturnType<typeof toTask>;

const toTask = (row: TaskRow) => ({
  id: row.id,
  title: row.title,
  description: row.description,
  status: row.status,
  priority: row.priority,
  dueDate: row.due_date,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const columns: Record<keyof UpdateTaskInput, string> = {
  title: "title",
  description: "description",
  status: "status",
  priority: "priority",
  dueDate: "due_date",
};

const priorityOrder = "CASE priority WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END";

export function createTaskRepository(db: DB) {
  const findStmt = db.prepare<[number, number], TaskRow>(
    "SELECT * FROM tasks WHERE id = ? AND user_id = ?",
  );
  const insertStmt = db.prepare(
    `INSERT INTO tasks (user_id, title, description, status, priority, due_date)
     VALUES (@userId, @title, @description, @status, @priority, @dueDate)`,
  );
  const deleteStmt = db.prepare<[number, number]>("DELETE FROM tasks WHERE id = ? AND user_id = ?");
  const allStmt = db.prepare<[number], TaskRow>(
    `SELECT * FROM tasks WHERE user_id = ? ORDER BY ${priorityOrder}, id`,
  );

  return {
    find(userId: number, id: number) {
      const row = findStmt.get(id, userId);
      return row ? toTask(row) : null;
    },

    create(userId: number, input: CreateTaskInput) {
      const { lastInsertRowid } = insertStmt.run({ userId, ...input });
      return this.find(userId, Number(lastInsertRowid))!;
    },

    update(userId: number, id: number, input: UpdateTaskInput) {
      const keys = Object.keys(input) as (keyof UpdateTaskInput)[];
      const assignments = keys.map((key) => `${columns[key]} = @${key}`).join(", ");
      const result = db
        .prepare(
          `UPDATE tasks SET ${assignments}, updated_at = datetime('now')
           WHERE id = @id AND user_id = @userId`,
        )
        .run({ ...input, id, userId });
      return result.changes ? this.find(userId, id) : null;
    },

    delete(userId: number, id: number) {
      return deleteStmt.run(id, userId).changes > 0;
    },

    list(userId: number, query: ListTasksQuery) {
      const where = ["user_id = @userId"];
      if (query.status) where.push("status = @status");
      if (query.priority) where.push("priority = @priority");
      if (query.search) where.push("(title LIKE @search OR description LIKE @search)");

      const params = {
        userId,
        status: query.status,
        priority: query.priority,
        search: query.search ? `%${query.search}%` : undefined,
        limit: query.limit,
        offset: (query.page - 1) * query.limit,
      };
      const filter = where.join(" AND ");
      const { total } = db
        .prepare(`SELECT COUNT(*) AS total FROM tasks WHERE ${filter}`)
        .get(params) as { total: number };
      const rows = db
        .prepare(
          `SELECT * FROM tasks WHERE ${filter}
           ORDER BY ${priorityOrder}, id LIMIT @limit OFFSET @offset`,
        )
        .all(params) as TaskRow[];

      return { data: rows.map(toTask), total };
    },

    all(userId: number) {
      return allStmt.all(userId).map(toTask);
    },
  };
}
