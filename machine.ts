// State Machine Definition for Todo Application

// ============= Domain Types =============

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
  | { type: 'initializing' }
  | { type: 'load_failed'; error: string }
  | { type: 'empty' }
  | { type: 'idle' }
  | { type: 'adding' }
  | { type: 'editing'; todoId: string }
  | { type: 'confirming_delete'; todoId: string }
  | { type: 'saving' }
  | { type: 'save_failed'; error: string };

// ============= Events =============

export type Event =
  | { type: 'LOAD_SUCCESS'; todos: Todo[] }
  | { type: 'LOAD_FAILURE'; error: string }
  | { type: 'RELOAD' }
  | { type: 'START_ADD' }
  | { type: 'CANCEL_ADD' }
  | { type: 'SUBMIT_ADD'; text: string }
  | { type: 'START_EDIT'; todoId: string }
  | { type: 'CANCEL_EDIT' }
  | { type: 'SUBMIT_EDIT'; text: string }
  | { type: 'REQUEST_DELETE'; todoId: string }
  | { type: 'CANCEL_DELETE' }
  | { type: 'CONFIRM_DELETE' }
  | { type: 'TOGGLE_TODO'; todoId: string }
  | { type: 'SAVE_SUCCESS'; todos: Todo[] }
  | { type: 'SAVE_FAILURE'; error: string }
  | { type: 'DISMISS_ERROR' }
  | { type: 'SET_FILTER'; filter: FilterType }
  | { type: 'CLEAR_COMPLETED' };

// ============= Context =============

// Pending fields tell the interpreter what operation to perform when in `saving` state
export interface Context {
  todos: Todo[];
  filter: FilterType;
  pendingAdd: { text: string } | null;
  pendingEdit: { todoId: string; text: string } | null;
  pendingDeleteId: string | null;
  pendingToggleId: string | null;
  pendingClearCompleted: boolean;
}

// ============= Guards =============

type Guard = (ctx: Context, event: Event) => boolean;

const isValidText: Guard = (_, event) => {
  if (event.type === 'SUBMIT_ADD' || event.type === 'SUBMIT_EDIT') {
    const text = event.text.trim();
    return text.length > 0 && text.length <= 280;
  }
  return false;
};

const hasTodos: Guard = (ctx) => ctx.todos.length > 0;

const hasNoTodos: Guard = (ctx) => ctx.todos.length === 0;

const hasCompletedTodos: Guard = (ctx) =>
  ctx.todos.some((t) => t.status === 'completed');

const todoExists: Guard = (ctx, event) => {
  if ('todoId' in event) {
    return ctx.todos.some((t) => t.id === (event as { todoId: string }).todoId);
  }
  return false;
};

// ============= Context Updates =============

type Update = (ctx: Context, event: Event) => Partial<Context>;

const setTodos: Update = (_, event) => {
  if (event.type === 'LOAD_SUCCESS' || event.type === 'SAVE_SUCCESS') {
    return { todos: event.todos };
  }
  return {};
};

const setPendingAdd: Update = () => ({
  pendingAdd: { text: '' },
});

const clearPendingAdd: Update = () => ({
  pendingAdd: null,
});

const submitAdd: Update = (_, event) => {
  if (event.type !== 'SUBMIT_ADD') return {};
  return { pendingAdd: { text: event.text.trim() } };
};

const setPendingEdit: Update = (ctx, event) => {
  if (event.type !== 'START_EDIT') return {};
  const todo = ctx.todos.find((t) => t.id === event.todoId);
  return {
    pendingEdit: todo ? { todoId: event.todoId, text: todo.text } : null,
  };
};

const clearPendingEdit: Update = () => ({
  pendingEdit: null,
});

const submitEdit: Update = (ctx, event) => {
  if (event.type !== 'SUBMIT_EDIT') return {};
  return {
    pendingEdit: ctx.pendingEdit
      ? { ...ctx.pendingEdit, text: event.text.trim() }
      : null,
  };
};

const setPendingDelete: Update = (_, event) => {
  if (event.type !== 'REQUEST_DELETE') return {};
  return { pendingDeleteId: event.todoId };
};

const clearPendingDelete: Update = () => ({
  pendingDeleteId: null,
});

const setPendingToggle: Update = (_, event) => {
  if (event.type !== 'TOGGLE_TODO') return {};
  return { pendingToggleId: event.todoId };
};

const setPendingClearCompleted: Update = () => ({
  pendingClearCompleted: true,
});

const clearAllPending: Update = () => ({
  pendingAdd: null,
  pendingEdit: null,
  pendingDeleteId: null,
  pendingToggleId: null,
  pendingClearCompleted: false,
});

const onSaveSuccess: Update = (ctx, event) => ({
  ...setTodos(ctx, event),
  ...clearAllPending(),
});

const setFilter: Update = (_, event) => {
  if (event.type !== 'SET_FILTER') return {};
  return { filter: event.filter };
};

// ============= Machine Definition =============

export interface Transition {
  target: State['type'];
  guard?: Guard;
  update?: Update;
}

export interface StateNode {
  on?: {
    [E in Event['type']]?: Transition | Transition[];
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

export const todoMachine: MachineDefinition = {
  id: 'todoApp',
  initial: 'initializing',
  context: {
    todos: [],
    filter: 'all',
    pendingAdd: null,
    pendingEdit: null,
    pendingDeleteId: null,
    pendingToggleId: null,
    pendingClearCompleted: false,
  },
  states: {
    initializing: {
      on: {
        LOAD_SUCCESS: [
          { target: 'idle', guard: hasTodos, update: setTodos },
          { target: 'empty', guard: hasNoTodos, update: setTodos },
        ],
        LOAD_FAILURE: { target: 'load_failed' },
      },
    },

    load_failed: {
      on: {
        RELOAD: { target: 'initializing' },
      },
    },

    empty: {
      on: {
        START_ADD: { target: 'adding', update: setPendingAdd },
        SET_FILTER: { target: 'empty', update: setFilter },
      },
    },

    idle: {
      on: {
        START_ADD: { target: 'adding', update: setPendingAdd },
        START_EDIT: { target: 'editing', guard: todoExists, update: setPendingEdit },
        TOGGLE_TODO: { target: 'saving', guard: todoExists, update: setPendingToggle },
        REQUEST_DELETE: { target: 'confirming_delete', guard: todoExists, update: setPendingDelete },
        SET_FILTER: { target: 'idle', update: setFilter },
        CLEAR_COMPLETED: { target: 'saving', guard: hasCompletedTodos, update: setPendingClearCompleted },
      },
    },

    adding: {
      on: {
        CANCEL_ADD: [
          { target: 'idle', guard: hasTodos, update: clearPendingAdd },
          { target: 'empty', guard: hasNoTodos, update: clearPendingAdd },
        ],
        SUBMIT_ADD: { target: 'saving', guard: isValidText, update: submitAdd },
      },
    },

    editing: {
      on: {
        CANCEL_EDIT: { target: 'idle', update: clearPendingEdit },
        SUBMIT_EDIT: { target: 'saving', guard: isValidText, update: submitEdit },
      },
    },

    confirming_delete: {
      on: {
        CANCEL_DELETE: { target: 'idle', update: clearPendingDelete },
        CONFIRM_DELETE: { target: 'saving' },
      },
    },

    saving: {
      on: {
        SAVE_SUCCESS: [
          { target: 'idle', guard: hasTodos, update: onSaveSuccess },
          { target: 'empty', guard: hasNoTodos, update: onSaveSuccess },
        ],
        SAVE_FAILURE: { target: 'save_failed' },
      },
    },

    save_failed: {
      on: {
        DISMISS_ERROR: [
          { target: 'idle', guard: hasTodos, update: clearAllPending },
          { target: 'empty', guard: hasNoTodos, update: clearAllPending },
        ],
      },
    },
  },
};
