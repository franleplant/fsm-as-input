// State Machine Definition for Todo Application
// No external dependencies (no xstate)

// ============= Types =============

export type TodoStatus = 'pending' | 'completed';

export interface Todo {
  id: string;
  text: string;
  status: TodoStatus;
  createdAt: number;
}

export type FilterType = 'all' | 'pending' | 'completed';

// ============= States =============

export type State =
  | { type: 'idle' }
  | { type: 'adding' }
  | { type: 'editing'; todoId: string }
  | { type: 'confirming_delete'; todoId: string };

// ============= Events =============

export type Event =
  | { type: 'START_ADD' }
  | { type: 'CANCEL_ADD' }
  | { type: 'SUBMIT_ADD'; text: string }
  | { type: 'START_EDIT'; todoId: string }
  | { type: 'CANCEL_EDIT' }
  | { type: 'SUBMIT_EDIT'; text: string }
  | { type: 'TOGGLE_TODO'; todoId: string }
  | { type: 'REQUEST_DELETE'; todoId: string }
  | { type: 'CANCEL_DELETE' }
  | { type: 'CONFIRM_DELETE' }
  | { type: 'SET_FILTER'; filter: FilterType }
  | { type: 'CLEAR_COMPLETED' };

// ============= Context =============

export interface Context {
  todos: Todo[];
  filter: FilterType;
  errorMessage: string | null;
}

// ============= Machine Definition =============

export interface StateNode {
  on?: {
    [eventType: string]: {
      target?: State['type'];
      actions?: string[];
      guard?: string;
    };
  };
}

export interface MachineDefinition {
  id: string;
  initial: State['type'];
  context: Context;
  states: {
    [K in State['type']]: StateNode;
  };
}

// ============= Actions (names only - implementation separate) =============

export type ActionName =
  | 'addTodo'
  | 'updateTodo'
  | 'deleteTodo'
  | 'toggleTodo'
  | 'setFilter'
  | 'clearCompleted'
  | 'setError'
  | 'clearError';

// ============= Guards (names only - implementation separate) =============

export type GuardName =
  | 'isValidText'
  | 'hasTodo'
  | 'hasCompletedTodos';

// ============= Machine Definition =============

export const todoMachine: MachineDefinition = {
  id: 'todoApp',
  initial: 'idle',
  context: {
    todos: [],
    filter: 'all',
    errorMessage: null,
  },
  states: {
    idle: {
      on: {
        START_ADD: {
          target: 'adding',
        },
        START_EDIT: {
          target: 'editing',
        },
        TOGGLE_TODO: {
          actions: ['toggleTodo'],
        },
        REQUEST_DELETE: {
          target: 'confirming_delete',
        },
        SET_FILTER: {
          actions: ['setFilter'],
        },
        CLEAR_COMPLETED: {
          actions: ['clearCompleted'],
          guard: 'hasCompletedTodos',
        },
      },
    },
    adding: {
      on: {
        CANCEL_ADD: {
          target: 'idle',
          actions: ['clearError'],
        },
        SUBMIT_ADD: {
          target: 'idle',
          actions: ['addTodo', 'clearError'],
          guard: 'isValidText',
        },
      },
    },
    editing: {
      on: {
        CANCEL_EDIT: {
          target: 'idle',
          actions: ['clearError'],
        },
        SUBMIT_EDIT: {
          target: 'idle',
          actions: ['updateTodo', 'clearError'],
          guard: 'isValidText',
        },
      },
    },
    confirming_delete: {
      on: {
        CANCEL_DELETE: {
          target: 'idle',
        },
        CONFIRM_DELETE: {
          target: 'idle',
          actions: ['deleteTodo'],
        },
      },
    },
  },
};

