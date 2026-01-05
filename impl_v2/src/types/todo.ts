import { z } from 'zod'

export const TodoItemSchema = z.object({
  id: z.string(),
  text: z.string().min(1),
  completed: z.boolean(),
  createdAt: z.string(),
})

export const CreateTodoSchema = z.object({
  text: z.string().min(1, 'Todo text is required'),
})

export const UpdateTodoSchema = z.object({
  text: z.string().min(1).optional(),
  completed: z.boolean().optional(),
})

export type TodoItem = z.infer<typeof TodoItemSchema>
export type CreateTodoInput = z.infer<typeof CreateTodoSchema>
export type UpdateTodoInput = z.infer<typeof UpdateTodoSchema>

export type FilterType = 'all' | 'active' | 'completed'
