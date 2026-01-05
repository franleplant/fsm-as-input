"use client";

import { Button } from "@/components/ui/button";
import { useTodo } from "@/lib/todo-context";

export function ErrorScreen() {
  const { state, retry } = useTodo();

  return (
    <div
      className="flex flex-col items-center justify-center min-h-screen p-4"
      data-testid="error-screen"
    >
      <div className="text-center space-y-4">
        <h1 className="text-2xl font-bold text-destructive">
          Something went wrong
        </h1>
        <p className="text-muted-foreground" data-testid="error-message">
          {state.context.errorMessage || "An unexpected error occurred"}
        </p>
        <Button onClick={retry} data-testid="retry-button">
          Retry
        </Button>
      </div>
    </div>
  );
}
