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

export type OperationType = 'add' | 'edit' | 'delete' | 'toggle' | 'clear_completed';

// ============= States =============

export type State =
  | { type: 'initializing' }
  | { type: 'load_failed'; error: string }
  | { type: 'empty' }
  | { type: 'idle' }
  | { type: 'adding' }
  | { type: 'editing'; todoId: string }
  | { type: 'confirming_delete'; todoId: string }
  | { type: 'saving'; operation: OperationType }
  | { type: 'save_failed'; error: string; operation: OperationType };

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

export interface Context {
  todos: Todo[];
  filter: FilterType;
  pendingTodo: { text: string } | null;
  pendingEdit: { todoId: string; text: string } | null;
  pendingDeleteId: string | null;
}

// ============= Guards =============

type Guard = (ctx: Context, event: Event) => boolean;

const isValidText: Guard = (ctx, event) => {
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

type ContextUpdate = (ctx: Context, event: Event, state: State) => Partial<Context>;

const updateOnLoadSuccess: ContextUpdate = (ctx, event) => {
  if (event.type !== 'LOAD_SUCCESS') return {};
  return { todos: event.todos };
};

const updateOnStartAdd: ContextUpdate = () => ({
  pendingTodo: { text: '' },
});

const updateOnCancelAdd: ContextUpdate = () => ({
  pendingTodo: null,
});

const updateOnSubmitAdd: ContextUpdate = (ctx, event) => {
  if (event.type !== 'SUBMIT_ADD') return {};
  return { pendingTodo: { text: event.text.trim() } };
};

const updateOnStartEdit: ContextUpdate = (ctx, event) => {
  if (event.type !== 'START_EDIT') return {};
  const todo = ctx.todos.find((t) => t.id === event.todoId);
  return {
    pendingEdit: todo ? { todoId: event.todoId, text: todo.text } : null,
  };
};

const updateOnCancelEdit: ContextUpdate = () => ({
  pendingEdit: null,
});

const updateOnSubmitEdit: ContextUpdate = (ctx, event) => {
  if (event.type !== 'SUBMIT_EDIT') return {};
  return {
    pendingEdit: ctx.pendingEdit
      ? { ...ctx.pendingEdit, text: event.text.trim() }
      : null,
  };
};

const updateOnRequestDelete: ContextUpdate = (ctx, event) => {
  if (event.type !== 'REQUEST_DELETE') return {};
  return { pendingDeleteId: event.todoId };
};

const updateOnCancelDelete: ContextUpdate = () => ({
  pendingDeleteId: null,
});

const updateOnSaveSuccess: ContextUpdate = (ctx, event) => {
  if (event.type !== 'SAVE_SUCCESS') return {};
  return {
    todos: event.todos,
    pendingTodo: null,
    pendingEdit: null,
    pendingDeleteId: null,
  };
};

const updateOnSetFilter: ContextUpdate = (ctx, event) => {
  if (event.type !== 'SET_FILTER') return {};
  return { filter: event.filter };
};

// ============= Machine Definition =============

export interface Transition {
  target: State['type'];
  guard?: Guard;
  updateContext?: ContextUpdate;
  assignState?: Partial<State>;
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
    pendingTodo: null,
    pendingEdit: null,
    pendingDeleteId: null,
  },
  states: {
    initializing: {
      on: {
        LOAD_SUCCESS: [
          { target: 'idle', guard: hasTodos, updateContext: updateOnLoadSuccess },
          { target: 'empty', guard: hasNoTodos, updateContext: updateOnLoadSuccess },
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
        START_ADD: { target: 'adding', updateContext: updateOnStartAdd },
        SET_FILTER: { target: 'empty', updateContext: updateOnSetFilter },
      },
    },

    idle: {
      on: {
        START_ADD: { target: 'adding', updateContext: updateOnStartAdd },
        START_EDIT: {
          target: 'editing',
          guard: todoExists,
          updateContext: updateOnStartEdit,
        },
        TOGGLE_TODO: {
          target: 'saving',
          guard: todoExists,
          assignState: { operation: 'toggle' },
        },
        REQUEST_DELETE: {
          target: 'confirming_delete',
          guard: todoExists,
          updateContext: updateOnRequestDelete,
        },
        SET_FILTER: { target: 'idle', updateContext: updateOnSetFilter },
        CLEAR_COMPLETED: {
          target: 'saving',
          guard: hasCompletedTodos,
          assignState: { operation: 'clear_completed' },
        },
      },
    },

    adding: {
      on: {
        CANCEL_ADD: [
          { target: 'idle', guard: hasTodos, updateContext: updateOnCancelAdd },
          { target: 'empty', guard: hasNoTodos, updateContext: updateOnCancelAdd },
        ],
        SUBMIT_ADD: {
          target: 'saving',
          guard: isValidText,
          updateContext: updateOnSubmitAdd,
          assignState: { operation: 'add' },
        },
      },
    },

    editing: {
      on: {
        CANCEL_EDIT: { target: 'idle', updateContext: updateOnCancelEdit },
        SUBMIT_EDIT: {
          target: 'saving',
          guard: isValidText,
          updateContext: updateOnSubmitEdit,
          assignState: { operation: 'edit' },
        },
      },
    },

    confirming_delete: {
      on: {
        CANCEL_DELETE: { target: 'idle', updateContext: updateOnCancelDelete },
        CONFIRM_DELETE: {
          target: 'saving',
          assignState: { operation: 'delete' },
        },
      },
    },

    saving: {
      on: {
        SAVE_SUCCESS: [
          { target: 'idle', guard: hasTodos, updateContext: updateOnSaveSuccess },
          { target: 'empty', guard: hasNoTodos, updateContext: updateOnSaveSuccess },
        ],
        SAVE_FAILURE: { target: 'save_failed' },
      },
    },

    save_failed: {
      on: {
        DISMISS_ERROR: [
          { target: 'idle', guard: hasTodos },
          { target: 'empty', guard: hasNoTodos },
        ],
      },
    },
  },
};
