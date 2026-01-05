import { z } from "zod";

// Todo Item Schema
export const TodoItemSchema = z.object({
  id: z.string(),
  text: z.string().min(1),
  completed: z.boolean(),
  createdAt: z.string().datetime(),
});

export type TodoItem = z.infer<typeof TodoItemSchema>;

// Filter type
export const FilterSchema = z.enum(["all", "active", "completed"]);
export type Filter = z.infer<typeof FilterSchema>;

// API Request Schemas
export const CreateTodoRequestSchema = z.object({
  text: z.string().min(1, "Todo text cannot be empty"),
});

export const UpdateTodoRequestSchema = z.object({
  text: z.string().min(1).optional(),
  completed: z.boolean().optional(),
});

export type CreateTodoRequest = z.infer<typeof CreateTodoRequestSchema>;
export type UpdateTodoRequest = z.infer<typeof UpdateTodoRequestSchema>;

// State Machine Types
export type AppState =
  | "loading"
  | "ready"
  | "creating"
  | "syncing_toggle"
  | "deleting"
  | "deleting_batch"
  | "editing"
  | "saving_edit"
  | "error";

export interface AppContext {
  todos: TodoItem[];
  filter: Filter;
  editingTodoId: string | null;
  errorMessage: string | null;
  pendingOp: string | null;
}

// Events
export type AppEvent =
  | { type: "LOAD_SUCCESS"; payload: TodoItem[] }
  | { type: "LOAD_FAIL"; payload: string }
  | { type: "ADD_TODO"; payload: string }
  | { type: "TOGGLE_TODO"; payload: string }
  | { type: "DELETE_TODO"; payload: string }
  | { type: "SET_FILTER"; payload: Filter }
  | { type: "START_EDIT"; payload: string }
  | { type: "CLEAR_COMPLETED" }
  | { type: "SUCCESS"; payload?: TodoItem }
  | { type: "FAIL"; payload: string }
  | { type: "SAVE"; payload: string }
  | { type: "CANCEL" }
  | { type: "RETRY" };
