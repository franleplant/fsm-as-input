"use client";

import { useState, useCallback, FormEvent } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { useTodo } from "@/lib/todo-context";

export function TodoInput() {
  const { state, addTodo } = useTodo();
  const [text, setText] = useState("");

  const isCreating = state.value === "creating";

  const handleSubmit = useCallback(
    async (e: FormEvent) => {
      e.preventDefault();
      if (!text.trim() || isCreating) return;

      await addTodo(text);
      setText("");
    },
    [text, isCreating, addTodo]
  );

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <Input
        type="text"
        placeholder="What needs to be done?"
        value={text}
        onChange={(e) => setText(e.target.value)}
        disabled={isCreating}
        data-testid="todo-input"
        className="flex-1"
      />
      <Button
        type="submit"
        disabled={!text.trim() || isCreating}
        data-testid="add-todo-button"
      >
        {isCreating ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Adding...
          </>
        ) : (
          "Add"
        )}
      </Button>
    </form>
  );
}
