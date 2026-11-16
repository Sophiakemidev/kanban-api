import { z } from "zod";

export const statuses = ["todo", "doing", "done"] as const;
export const priorities = ["low", "medium", "high"] as const;

const dueDate = z.iso.date("Use o formato AAAA-MM-DD.").nullable();

export const createTaskSchema = z.object({
  title: z.string().trim().min(1, "O título é obrigatório.").max(120),
  description: z.string().trim().max(2000).default(""),
  status: z.enum(statuses).default("todo"),
  priority: z.enum(priorities).default("medium"),
  dueDate: dueDate.default(null),
});

export const updateTaskSchema = z
  .object({
    title: z.string().trim().min(1, "O título é obrigatório.").max(120),
    description: z.string().trim().max(2000),
    status: z.enum(statuses),
    priority: z.enum(priorities),
    dueDate,
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, "Envie ao menos um campo para atualizar.");

export const listTasksSchema = z.object({
  status: z.enum(statuses).optional(),
  priority: z.enum(priorities).optional(),
  search: z.string().trim().min(1).max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const idParamSchema = z.object({
  id: z.coerce.number().int().positive("Id inválido."),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type ListTasksQuery = z.infer<typeof listTasksSchema>;
export type Status = (typeof statuses)[number];
