"use client";

import React, {
  createContext,
  useContext,
  useReducer,
  useCallback,
  useEffect,
  useRef,
} from "react";
import { toast } from "sonner";
import { State, initialState, transition } from "./state-machine";
import { AppEvent, Filter, TodoItem } from "./types";

interface TodoContextValue {
  state: State;
  // Actions
  loadTodos: () => Promise<void>;
  addTodo: (text: string) => Promise<void>;
  toggleTodo: (id: string) => Promise<void>;
  deleteTodo: (id: string) => Promise<void>;
  setFilter: (filter: Filter) => void;
  startEdit: (id: string) => void;
  saveEdit: (text: string) => Promise<void>;
  cancelEdit: () => void;
  clearCompleted: () => Promise<void>;
  retry: () => void;
}

const TodoContext = createContext<TodoContextValue | null>(null);

function reducer(state: State, event: AppEvent): State {
  return transition(state, event);
}

export function TodoProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const inputRef = useRef<string>("");

  // Load todos on mount
  const loadTodos = useCallback(async () => {
    try {
      const response = await fetch("/api/todos");
      if (!response.ok) {
        throw new Error("Failed to fetch todos");
      }
      const todos: TodoItem[] = await response.json();
      dispatch({ type: "LOAD_SUCCESS", payload: todos });
    } catch (error) {
      dispatch({
        type: "LOAD_FAIL",
        payload: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }, []);

  const addTodo = useCallback(async (text: string) => {
    dispatch({ type: "ADD_TODO", payload: text });
    inputRef.current = text;

    try {
      const response = await fetch("/api/todos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to create todo");
      }

      const todo: TodoItem = await response.json();
      dispatch({ type: "SUCCESS", payload: todo });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to create todo";
      dispatch({ type: "FAIL", payload: message });
      toast.error(message);
    }
  }, []);

  const toggleTodo = useCallback(
    async (id: string) => {
      dispatch({ type: "TOGGLE_TODO", payload: id });

      const todo = state.context.todos.find((t) => t.id === id);
      if (!todo) return;

      try {
        const response = await fetch(`/api/todos/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ completed: !todo.completed }),
        });

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.error || "Failed to update todo");
        }

        dispatch({ type: "SUCCESS" });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to update todo";
        dispatch({ type: "FAIL", payload: message });
        toast.error(message);
      }
    },
    [state.context.todos]
  );

  const deleteTodo = useCallback(async (id: string) => {
    dispatch({ type: "DELETE_TODO", payload: id });

    try {
      const response = await fetch(`/api/todos/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to delete todo");
      }

      dispatch({ type: "SUCCESS" });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to delete todo";
      dispatch({ type: "FAIL", payload: message });
      toast.error(message);
    }
  }, []);

  const setFilter = useCallback((filter: Filter) => {
    dispatch({ type: "SET_FILTER", payload: filter });
  }, []);

  const startEdit = useCallback((id: string) => {
    dispatch({ type: "START_EDIT", payload: id });
  }, []);

  const saveEdit = useCallback(
    async (text: string) => {
      const id = state.context.editingTodoId;
      if (!id) return;

      dispatch({ type: "SAVE", payload: text });

      // If text is empty, the state machine handles transitioning to deleting
      if (!text.trim()) {
        try {
          const response = await fetch(`/api/todos/${id}`, {
            method: "DELETE",
          });

          if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || "Failed to delete todo");
          }

          dispatch({ type: "SUCCESS" });
        } catch (error) {
          const message =
            error instanceof Error ? error.message : "Failed to delete todo";
          dispatch({ type: "FAIL", payload: message });
          toast.error(message);
        }
        return;
      }

      try {
        const response = await fetch(`/api/todos/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
        });

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.error || "Failed to update todo");
        }

        dispatch({ type: "SUCCESS" });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to update todo";
        dispatch({ type: "FAIL", payload: message });
      }
    },
    [state.context.editingTodoId]
  );

  const cancelEdit = useCallback(() => {
    dispatch({ type: "CANCEL" });
  }, []);

  const clearCompleted = useCallback(async () => {
    dispatch({ type: "CLEAR_COMPLETED" });

    try {
      const response = await fetch("/api/todos/completed", {
        method: "DELETE",
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to clear completed todos");
      }

      dispatch({ type: "SUCCESS" });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to clear completed todos";
      dispatch({ type: "FAIL", payload: message });
      toast.error(message);
    }
  }, []);

  const retry = useCallback(() => {
    dispatch({ type: "RETRY" });
  }, []);

  // Load todos when entering loading state
  useEffect(() => {
    if (state.value === "loading") {
      loadTodos();
    }
  }, [state.value, loadTodos]);

  return (
    <TodoContext.Provider
      value={{
        state,
        loadTodos,
        addTodo,
        toggleTodo,
        deleteTodo,
        setFilter,
        startEdit,
        saveEdit,
        cancelEdit,
        clearCompleted,
        retry,
      }}
    >
      {children}
    </TodoContext.Provider>
  );
}

export function useTodo() {
  const context = useContext(TodoContext);
  if (!context) {
    throw new Error("useTodo must be used within a TodoProvider");
  }
  return context;
}
