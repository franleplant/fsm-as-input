"use client";

import { useState, useCallback, useEffect, useRef, KeyboardEvent } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, X, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTodo } from "@/lib/todo-context";
import { TodoItem as TodoItemType } from "@/lib/types";

interface TodoItemProps {
  todo: TodoItemType;
}

export function TodoItem({ todo }: TodoItemProps) {
  const { state, toggleTodo, deleteTodo, startEdit, saveEdit, cancelEdit } =
    useTodo();
  const [editText, setEditText] = useState(todo.text);
  const inputRef = useRef<HTMLInputElement>(null);

  const isEditing = state.context.editingTodoId === todo.id;
  const isPending = state.context.pendingOp === todo.id;
  const isSyncing = state.value === "syncing_toggle" && isPending;
  const isDeleting = state.value === "deleting" && isPending;
  const isSavingEdit = state.value === "saving_edit" && isEditing;

  // Focus input when editing starts
  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  // Reset edit text when editing starts
  useEffect(() => {
    if (isEditing) {
      setEditText(todo.text);
    }
  }, [isEditing, todo.text]);

  const handleToggle = useCallback(() => {
    if (isSyncing || isDeleting) return;
    toggleTodo(todo.id);
  }, [todo.id, toggleTodo, isSyncing, isDeleting]);

  const handleDelete = useCallback(() => {
    if (isDeleting) return;
    deleteTodo(todo.id);
  }, [todo.id, deleteTodo, isDeleting]);

  const handleDoubleClick = useCallback(() => {
    if (state.value !== "ready") return;
    startEdit(todo.id);
  }, [todo.id, startEdit, state.value]);

  const handleSave = useCallback(() => {
    saveEdit(editText);
  }, [editText, saveEdit]);

  const handleCancel = useCallback(() => {
    cancelEdit();
  }, [cancelEdit]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") {
        handleSave();
      } else if (e.key === "Escape") {
        handleCancel();
      }
    },
    [handleSave, handleCancel]
  );

  if (isEditing) {
    return (
      <div
        className="flex items-center gap-2 p-2 border rounded-lg bg-background"
        data-testid={`todo-item-${todo.id}`}
        data-editing="true"
      >
        <Input
          ref={inputRef}
          type="text"
          value={editText}
          onChange={(e) => setEditText(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isSavingEdit}
          data-testid="edit-input"
          className="flex-1"
        />
        <Button
          size="icon"
          variant="ghost"
          onClick={handleSave}
          disabled={isSavingEdit}
          data-testid="save-edit-button"
        >
          {isSavingEdit ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Check className="h-4 w-4" />
          )}
        </Button>
        <Button
          size="icon"
          variant="ghost"
          onClick={handleCancel}
          disabled={isSavingEdit}
          data-testid="cancel-edit-button"
        >
          <X className="h-4 w-4" />
        </Button>
        {state.context.errorMessage && state.value === "editing" && (
          <p
            className="text-sm text-destructive mt-1"
            data-testid="inline-error"
          >
            {state.context.errorMessage}
          </p>
        )}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex items-center gap-2 p-2 border rounded-lg transition-opacity",
        (isSyncing || isDeleting) && "opacity-50"
      )}
      data-testid={`todo-item-${todo.id}`}
      data-pending={isPending ? "true" : undefined}
    >
      <div className="relative">
        <Checkbox
          checked={todo.completed}
          onCheckedChange={handleToggle}
          disabled={isSyncing || isDeleting}
          data-testid="todo-checkbox"
        />
        {isSyncing && (
          <div className="absolute inset-0 flex items-center justify-center">
            <Loader2 className="h-4 w-4 animate-spin" />
          </div>
        )}
      </div>
      <span
        className={cn(
          "flex-1 cursor-pointer",
          todo.completed && "line-through text-muted-foreground"
        )}
        onDoubleClick={handleDoubleClick}
        data-testid="todo-text"
      >
        {todo.text}
      </span>
      <Button
        size="icon"
        variant="ghost"
        onClick={handleDelete}
        disabled={isDeleting}
        data-testid="delete-todo-button"
      >
        {isDeleting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <X className="h-4 w-4" />
        )}
      </Button>
    </div>
  );
}
