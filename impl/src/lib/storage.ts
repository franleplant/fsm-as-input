import fs from "fs/promises";
import path from "path";
import { TodoItem, TodoItemSchema } from "./types";
import { z } from "zod";

const DATA_DIR = path.join(process.cwd(), "data");
const TODOS_FILE = path.join(DATA_DIR, "todos.json");

async function ensureDataDir(): Promise<void> {
  try {
    await fs.access(DATA_DIR);
  } catch {
    await fs.mkdir(DATA_DIR, { recursive: true });
  }
}

export async function getTodos(): Promise<TodoItem[]> {
  await ensureDataDir();
  try {
    const data = await fs.readFile(TODOS_FILE, "utf-8");
    const parsed = JSON.parse(data);
    return z.array(TodoItemSchema).parse(parsed);
  } catch {
    return [];
  }
}

export async function saveTodos(todos: TodoItem[]): Promise<void> {
  await ensureDataDir();
  await fs.writeFile(TODOS_FILE, JSON.stringify(todos, null, 2));
}

export async function addTodo(text: string): Promise<TodoItem> {
  const todos = await getTodos();
  const newTodo: TodoItem = {
    id: crypto.randomUUID(),
    text,
    completed: false,
    createdAt: new Date().toISOString(),
  };
  todos.push(newTodo);
  await saveTodos(todos);
  return newTodo;
}

export async function updateTodo(
  id: string,
  updates: { text?: string; completed?: boolean }
): Promise<TodoItem | null> {
  const todos = await getTodos();
  const index = todos.findIndex((t) => t.id === id);
  if (index === -1) return null;

  todos[index] = { ...todos[index], ...updates };
  await saveTodos(todos);
  return todos[index];
}

export async function deleteTodo(id: string): Promise<boolean> {
  const todos = await getTodos();
  const index = todos.findIndex((t) => t.id === id);
  if (index === -1) return false;

  todos.splice(index, 1);
  await saveTodos(todos);
  return true;
}

export async function deleteCompletedTodos(): Promise<number> {
  const todos = await getTodos();
  const activeTodos = todos.filter((t) => !t.completed);
  const deletedCount = todos.length - activeTodos.length;
  await saveTodos(activeTodos);
  return deletedCount;
}
