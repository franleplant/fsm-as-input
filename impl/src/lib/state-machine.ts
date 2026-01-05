import { AppState, AppContext, AppEvent, TodoItem, Filter } from "./types";

export interface State {
  value: AppState;
  context: AppContext;
}

const initialContext: AppContext = {
  todos: [],
  filter: "all",
  editingTodoId: null,
  errorMessage: null,
  pendingOp: null,
};

export const initialState: State = {
  value: "loading",
  context: initialContext,
};

// Helper to check if content is not empty
function hasContent(text: string): boolean {
  return text.trim().length > 0;
}

// State machine transition function
export function transition(state: State, event: AppEvent): State {
  const { value, context } = state;

  switch (value) {
    case "loading":
      switch (event.type) {
        case "LOAD_SUCCESS":
          return {
            value: "ready",
            context: {
              ...context,
              todos: event.payload,
              errorMessage: null,
            },
          };
        case "LOAD_FAIL":
          return {
            value: "error",
            context: {
              ...context,
              errorMessage: event.payload,
            },
          };
        default:
          return state;
      }

    case "ready":
      switch (event.type) {
        case "ADD_TODO":
          if (!hasContent(event.payload)) {
            return state;
          }
          return {
            value: "creating",
            context: {
              ...context,
              pendingOp: event.payload,
            },
          };
        case "TOGGLE_TODO":
          return {
            value: "syncing_toggle",
            context: {
              ...context,
              pendingOp: event.payload,
            },
          };
        case "DELETE_TODO":
          return {
            value: "deleting",
            context: {
              ...context,
              pendingOp: event.payload,
            },
          };
        case "SET_FILTER":
          return {
            value: "ready",
            context: {
              ...context,
              filter: event.payload,
            },
          };
        case "START_EDIT":
          return {
            value: "editing",
            context: {
              ...context,
              editingTodoId: event.payload,
            },
          };
        case "CLEAR_COMPLETED":
          return {
            value: "deleting_batch",
            context,
          };
        default:
          return state;
      }

    case "creating":
      switch (event.type) {
        case "SUCCESS":
          return {
            value: "ready",
            context: {
              ...context,
              todos: event.payload
                ? [...context.todos, event.payload]
                : context.todos,
              pendingOp: null,
            },
          };
        case "FAIL":
          return {
            value: "ready",
            context: {
              ...context,
              pendingOp: null,
              errorMessage: event.payload,
            },
          };
        default:
          return state;
      }

    case "syncing_toggle":
      switch (event.type) {
        case "SUCCESS":
          return {
            value: "ready",
            context: {
              ...context,
              todos: context.todos.map((todo) =>
                todo.id === context.pendingOp
                  ? { ...todo, completed: !todo.completed }
                  : todo
              ),
              pendingOp: null,
            },
          };
        case "FAIL":
          return {
            value: "ready",
            context: {
              ...context,
              pendingOp: null,
              errorMessage: event.payload,
            },
          };
        default:
          return state;
      }

    case "deleting":
      switch (event.type) {
        case "SUCCESS":
          return {
            value: "ready",
            context: {
              ...context,
              todos: context.todos.filter(
                (todo) => todo.id !== context.pendingOp
              ),
              pendingOp: null,
              editingTodoId: null,
            },
          };
        case "FAIL":
          return {
            value: "ready",
            context: {
              ...context,
              pendingOp: null,
              errorMessage: event.payload,
            },
          };
        default:
          return state;
      }

    case "deleting_batch":
      switch (event.type) {
        case "SUCCESS":
          return {
            value: "ready",
            context: {
              ...context,
              todos: context.todos.filter((todo) => !todo.completed),
            },
          };
        case "FAIL":
          return {
            value: "ready",
            context: {
              ...context,
              errorMessage: event.payload,
            },
          };
        default:
          return state;
      }

    case "editing":
      switch (event.type) {
        case "SAVE":
          if (!hasContent(event.payload)) {
            // Empty save triggers delete flow
            return {
              value: "deleting",
              context: {
                ...context,
                pendingOp: context.editingTodoId,
              },
            };
          }
          return {
            value: "saving_edit",
            context: {
              ...context,
              pendingOp: event.payload, // Store the new text
            },
          };
        case "CANCEL":
          return {
            value: "ready",
            context: {
              ...context,
              editingTodoId: null,
            },
          };
        default:
          return state;
      }

    case "saving_edit":
      switch (event.type) {
        case "SUCCESS":
          return {
            value: "ready",
            context: {
              ...context,
              todos: context.todos.map((todo) =>
                todo.id === context.editingTodoId
                  ? { ...todo, text: context.pendingOp || todo.text }
                  : todo
              ),
              editingTodoId: null,
              pendingOp: null,
            },
          };
        case "FAIL":
          return {
            value: "editing",
            context: {
              ...context,
              errorMessage: event.payload,
              pendingOp: null,
            },
          };
        default:
          return state;
      }

    case "error":
      switch (event.type) {
        case "RETRY":
          return {
            value: "loading",
            context: {
              ...context,
              errorMessage: null,
            },
          };
        default:
          return state;
      }

    default:
      return state;
  }
}

// Selector helpers
export function getFilteredTodos(context: AppContext): TodoItem[] {
  switch (context.filter) {
    case "active":
      return context.todos.filter((todo) => !todo.completed);
    case "completed":
      return context.todos.filter((todo) => todo.completed);
    default:
      return context.todos;
  }
}

export function getActiveTodoCount(context: AppContext): number {
  return context.todos.filter((todo) => !todo.completed).length;
}

export function getCompletedTodoCount(context: AppContext): number {
  return context.todos.filter((todo) => todo.completed).length;
}
