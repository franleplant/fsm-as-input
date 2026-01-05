"use client";

import { TodoItem } from "./todo-item";
import { useTodo } from "@/lib/todo-context";
import { getFilteredTodos } from "@/lib/state-machine";

export function TodoList() {
  const { state } = useTodo();
  const filteredTodos = getFilteredTodos(state.context);

  if (filteredTodos.length === 0) {
    return (
      <div
        className="text-center py-8 text-muted-foreground"
        data-testid="empty-list"
      >
        {state.context.todos.length === 0
          ? "No todos yet. Add one above!"
          : "No todos match the current filter."}
      </div>
    );
  }

  return (
    <div className="space-y-2" data-testid="todo-list">
      {filteredTodos.map((todo) => (
        <TodoItem key={todo.id} todo={todo} />
      ))}
    </div>
  );
}
