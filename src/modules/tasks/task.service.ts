import type { DB } from "../../db.js";
import { notFound } from "../../lib/errors.js";
import { createTaskRepository, type Task } from "./task.repository.js";
import { statuses, type CreateTaskInput, type ListTasksQuery, type Status, type UpdateTaskInput } from "./task.schemas.js";

export function createTaskService(db: DB) {
  const repository = createTaskRepository(db);

  const ensure = <T>(value: T | null | false): T => {
    if (!value) throw notFound("Tarefa");
    return value;
  };

  return {
    list(userId: number, query: ListTasksQuery) {
      const { data, total } = repository.list(userId, query);
      return {
        data,
        meta: { page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) },
      };
    },

    board(userId: number) {
      const board = Object.fromEntries(statuses.map((status) => [status, [] as Task[]]));
      for (const task of repository.all(userId)) board[task.status].push(task);
      return board as Record<Status, Task[]>;
    },

    get: (userId: number, id: number) => ensure(repository.find(userId, id)),
    create: (userId: number, input: CreateTaskInput) => repository.create(userId, input),
    update: (userId: number, id: number, input: UpdateTaskInput) =>
      ensure(repository.update(userId, id, input)),
    remove: (userId: number, id: number) => void ensure(repository.delete(userId, id)),
  };
}
