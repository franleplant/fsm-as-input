"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useTodo } from "@/lib/todo-context";
import { LoadingScreen } from "./loading-screen";
import { ErrorScreen } from "./error-screen";
import { TodoInput } from "./todo-input";
import { TodoList } from "./todo-list";
import { FilterTabs } from "./filter-tabs";

export function TodoApp() {
  const { state } = useTodo();

  if (state.value === "loading") {
    return <LoadingScreen />;
  }

  if (state.value === "error") {
    return <ErrorScreen />;
  }

  return (
    <div className="min-h-screen p-4 flex items-start justify-center pt-16">
      <Card className="w-full max-w-lg" data-testid="todo-app">
        <CardHeader>
          <CardTitle className="text-center text-2xl">todos</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <TodoInput />
          <TodoList />
          {state.context.todos.length > 0 && <FilterTabs />}
        </CardContent>
      </Card>
    </div>
  );
}
