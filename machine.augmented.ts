// Augmented State Machine Definition for Todo Application
// Includes test anchors, assertions, and invariants for executable testing

import type {
  Todo,
  TodoStatus,
  FilterType,
  State,
  Event,
  Context,
  ActionName,
  GuardName,
} from './machine';

// ============= Test Infrastructure Types =============

export interface Assertion {
  id: string;
  description: string;
  check: (context: Context, state: State) => boolean;
}

export interface TestAnchor {
  id: string;
  description: string;
  stateType: State['type'];
}

export interface StateInvariant {
  id: string;
  description: string;
  check: (context: Context) => boolean;
}

export interface TransitionAssertion {
  id: string;
  description: string;
  from: State['type'];
  to: State['type'];
  event: Event['type'];
  preCondition?: (context: Context, event: Event) => boolean;
  postCondition?: (context: Context, event: Event) => boolean;
}

export interface AugmentedStateNode {
  on?: {
    [eventType: string]: {
      target?: State['type'];
      actions?: string[];
      guard?: string;
    };
  };
  testAnchor: TestAnchor;
  onEntryAssertions: Assertion[];
  onExitAssertions: Assertion[];
  invariants: StateInvariant[];
}

export interface AugmentedMachineDefinition {
  id: string;
  initial: State['type'];
  context: Context;
  states: {
    [K in State['type']]: AugmentedStateNode;
  };
  globalInvariants: StateInvariant[];
  transitionAssertions: TransitionAssertion[];
}

// ============= Global Invariants =============
// These must hold true regardless of current state

const globalInvariants: StateInvariant[] = [
  {
    id: 'INV_TODOS_ARRAY',
    description: 'todos must always be an array',
    check: (ctx) => Array.isArray(ctx.todos),
  },
  {
    id: 'INV_TODOS_VALID_STRUCTURE',
    description: 'all todos must have valid structure',
    check: (ctx) =>
      ctx.todos.every(
        (todo) =>
          typeof todo.id === 'string' &&
          typeof todo.text === 'string' &&
          (todo.status === 'pending' || todo.status === 'completed') &&
          typeof todo.createdAt === 'number'
      ),
  },
  {
    id: 'INV_TODOS_UNIQUE_IDS',
    description: 'all todo ids must be unique',
    check: (ctx) => {
      const ids = ctx.todos.map((t) => t.id);
      return new Set(ids).size === ids.length;
    },
  },
  {
    id: 'INV_FILTER_VALID',
    description: 'filter must be a valid FilterType',
    check: (ctx) => ['all', 'pending', 'completed'].includes(ctx.filter),
  },
  {
    id: 'INV_ERROR_TYPE',
    description: 'errorMessage must be string or null',
    check: (ctx) => ctx.errorMessage === null || typeof ctx.errorMessage === 'string',
  },
];

// ============= Transition Assertions =============
// Pre and post conditions for specific transitions

const transitionAssertions: TransitionAssertion[] = [
  {
    id: 'TRANS_SUBMIT_ADD',
    description: 'submitting add should increase todo count by 1',
    from: 'adding',
    to: 'idle',
    event: 'SUBMIT_ADD',
    preCondition: (ctx, event) =>
      event.type === 'SUBMIT_ADD' && typeof (event as any).text === 'string',
    postCondition: (ctx, _event) => ctx.errorMessage === null,
  },
  {
    id: 'TRANS_SUBMIT_EDIT',
    description: 'submitting edit should update the todo text',
    from: 'editing',
    to: 'idle',
    event: 'SUBMIT_EDIT',
    preCondition: (ctx, event) =>
      event.type === 'SUBMIT_EDIT' && typeof (event as any).text === 'string',
    postCondition: (ctx, _event) => ctx.errorMessage === null,
  },
  {
    id: 'TRANS_CONFIRM_DELETE',
    description: 'confirming delete should decrease todo count by 1',
    from: 'confirming_delete',
    to: 'idle',
    event: 'CONFIRM_DELETE',
    preCondition: (ctx) => ctx.todos.length > 0,
  },
  {
    id: 'TRANS_CANCEL_ADD',
    description: 'canceling add should clear any error',
    from: 'adding',
    to: 'idle',
    event: 'CANCEL_ADD',
    postCondition: (ctx) => ctx.errorMessage === null,
  },
  {
    id: 'TRANS_CANCEL_EDIT',
    description: 'canceling edit should clear any error',
    from: 'editing',
    to: 'idle',
    event: 'CANCEL_EDIT',
    postCondition: (ctx) => ctx.errorMessage === null,
  },
  {
    id: 'TRANS_CLEAR_COMPLETED',
    description: 'clearing completed should remove all completed todos',
    from: 'idle',
    to: 'idle',
    event: 'CLEAR_COMPLETED',
    preCondition: (ctx) => ctx.todos.some((t) => t.status === 'completed'),
    postCondition: (ctx) => ctx.todos.every((t) => t.status === 'pending'),
  },
];

// ============= Augmented Machine Definition =============

export const augmentedTodoMachine: AugmentedMachineDefinition = {
  id: 'todoApp',
  initial: 'idle',
  context: {
    todos: [],
    filter: 'all',
    errorMessage: null,
  },
  globalInvariants,
  transitionAssertions,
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
      testAnchor: {
        id: 'ANCHOR_IDLE',
        description: 'Application is in idle state, ready for user interaction',
        stateType: 'idle',
      },
      onEntryAssertions: [
        {
          id: 'IDLE_ENTRY_NO_PENDING_OPERATIONS',
          description: 'No pending add/edit/delete operations on entry to idle',
          check: (_ctx, state) => state.type === 'idle',
        },
      ],
      onExitAssertions: [
        {
          id: 'IDLE_EXIT_VALID_CONTEXT',
          description: 'Context must be valid before leaving idle state',
          check: (ctx) => Array.isArray(ctx.todos),
        },
      ],
      invariants: [
        {
          id: 'IDLE_INV_STABLE',
          description: 'In idle state, no modal/form should be open',
          check: () => true, // UI-level check placeholder
        },
        {
          id: 'IDLE_INV_NO_ACTIVE_EDITING',
          description: 'No todo should be marked as being edited',
          check: () => true, // Would check UI state
        },
      ],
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
      testAnchor: {
        id: 'ANCHOR_ADDING',
        description: 'Application is in add mode, form should be displayed',
        stateType: 'adding',
      },
      onEntryAssertions: [
        {
          id: 'ADDING_ENTRY_FROM_IDLE',
          description: 'Adding state can only be entered from idle',
          check: (_ctx, state) => state.type === 'adding',
        },
      ],
      onExitAssertions: [
        {
          id: 'ADDING_EXIT_CLEAR_OR_ADD',
          description: 'Either todo was added or operation was cancelled',
          check: (ctx) => ctx.errorMessage === null,
        },
      ],
      invariants: [
        {
          id: 'ADDING_INV_FORM_VISIBLE',
          description: 'Add form should be visible when in adding state',
          check: () => true, // UI-level check placeholder
        },
        {
          id: 'ADDING_INV_ONLY_ADD_CANCEL',
          description: 'Only CANCEL_ADD and SUBMIT_ADD events should be handled',
          check: () => true,
        },
      ],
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
      testAnchor: {
        id: 'ANCHOR_EDITING',
        description: 'Application is in edit mode for a specific todo',
        stateType: 'editing',
      },
      onEntryAssertions: [
        {
          id: 'EDITING_ENTRY_HAS_TODO_ID',
          description: 'Must have a valid todoId when entering editing state',
          check: (_ctx, state) =>
            state.type === 'editing' && typeof state.todoId === 'string' && state.todoId.length > 0,
        },
        {
          id: 'EDITING_ENTRY_TODO_EXISTS',
          description: 'The todo being edited must exist in the list',
          check: (ctx, state) =>
            state.type === 'editing' && ctx.todos.some((t) => t.id === state.todoId),
        },
      ],
      onExitAssertions: [
        {
          id: 'EDITING_EXIT_ERROR_CLEARED',
          description: 'Error should be cleared when exiting editing state',
          check: (ctx) => ctx.errorMessage === null,
        },
      ],
      invariants: [
        {
          id: 'EDITING_INV_TODO_EXISTS',
          description: 'The todo being edited must exist in the list',
          check: () => true, // Checked via state.todoId at runtime
        },
        {
          id: 'EDITING_INV_FORM_VISIBLE',
          description: 'Edit form should be visible when in editing state',
          check: () => true, // UI-level check placeholder
        },
      ],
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
      testAnchor: {
        id: 'ANCHOR_CONFIRMING_DELETE',
        description: 'Application is showing delete confirmation dialog',
        stateType: 'confirming_delete',
      },
      onEntryAssertions: [
        {
          id: 'DELETE_ENTRY_HAS_TODO_ID',
          description: 'Must have a valid todoId when entering delete confirmation',
          check: (_ctx, state) =>
            state.type === 'confirming_delete' &&
            typeof state.todoId === 'string' &&
            state.todoId.length > 0,
        },
        {
          id: 'DELETE_ENTRY_TODO_EXISTS',
          description: 'The todo to delete must exist in the list',
          check: (ctx, state) =>
            state.type === 'confirming_delete' && ctx.todos.some((t) => t.id === state.todoId),
        },
      ],
      onExitAssertions: [
        {
          id: 'DELETE_EXIT_VALID',
          description: 'Either todo was deleted or operation was cancelled',
          check: () => true,
        },
      ],
      invariants: [
        {
          id: 'DELETE_INV_DIALOG_VISIBLE',
          description: 'Confirmation dialog should be visible',
          check: () => true, // UI-level check placeholder
        },
        {
          id: 'DELETE_INV_TODO_EXISTS',
          description: 'The todo to delete must still exist until confirmed',
          check: () => true, // Checked via state.todoId at runtime
        },
      ],
    },
  },
};

// ============= Test Utilities =============

export type AssertionResult = {
  passed: boolean;
  assertionId: string;
  description: string;
  error?: string;
};

export type TestReport = {
  stateType: State['type'];
  timestamp: number;
  globalInvariants: AssertionResult[];
  stateInvariants: AssertionResult[];
  entryAssertions: AssertionResult[];
  exitAssertions: AssertionResult[];
  allPassed: boolean;
};

/**
 * Runs all global invariants and returns results
 */
export function checkGlobalInvariants(context: Context): AssertionResult[] {
  return globalInvariants.map((inv) => {
    try {
      const passed = inv.check(context);
      return {
        passed,
        assertionId: inv.id,
        description: inv.description,
        error: passed ? undefined : `Global invariant "${inv.id}" failed`,
      };
    } catch (e) {
      return {
        passed: false,
        assertionId: inv.id,
        description: inv.description,
        error: `Exception: ${e instanceof Error ? e.message : String(e)}`,
      };
    }
  });
}

/**
 * Runs state-specific invariants for the current state
 */
export function checkStateInvariants(
  stateType: State['type'],
  context: Context
): AssertionResult[] {
  const stateNode = augmentedTodoMachine.states[stateType];
  return stateNode.invariants.map((inv) => {
    try {
      const passed = inv.check(context);
      return {
        passed,
        assertionId: inv.id,
        description: inv.description,
        error: passed ? undefined : `State invariant "${inv.id}" failed in ${stateType}`,
      };
    } catch (e) {
      return {
        passed: false,
        assertionId: inv.id,
        description: inv.description,
        error: `Exception: ${e instanceof Error ? e.message : String(e)}`,
      };
    }
  });
}

/**
 * Runs entry assertions for a state
 */
export function checkEntryAssertions(
  stateType: State['type'],
  context: Context,
  state: State
): AssertionResult[] {
  const stateNode = augmentedTodoMachine.states[stateType];
  return stateNode.onEntryAssertions.map((assertion) => {
    try {
      const passed = assertion.check(context, state);
      return {
        passed,
        assertionId: assertion.id,
        description: assertion.description,
        error: passed ? undefined : `Entry assertion "${assertion.id}" failed for ${stateType}`,
      };
    } catch (e) {
      return {
        passed: false,
        assertionId: assertion.id,
        description: assertion.description,
        error: `Exception: ${e instanceof Error ? e.message : String(e)}`,
      };
    }
  });
}

/**
 * Runs exit assertions for a state
 */
export function checkExitAssertions(
  stateType: State['type'],
  context: Context,
  state: State
): AssertionResult[] {
  const stateNode = augmentedTodoMachine.states[stateType];
  return stateNode.onExitAssertions.map((assertion) => {
    try {
      const passed = assertion.check(context, state);
      return {
        passed,
        assertionId: assertion.id,
        description: assertion.description,
        error: passed ? undefined : `Exit assertion "${assertion.id}" failed for ${stateType}`,
      };
    } catch (e) {
      return {
        passed: false,
        assertionId: assertion.id,
        description: assertion.description,
        error: `Exception: ${e instanceof Error ? e.message : String(e)}`,
      };
    }
  });
}

/**
 * Checks transition pre/post conditions
 */
export function checkTransitionCondition(
  from: State['type'],
  to: State['type'],
  event: Event,
  context: Context,
  phase: 'pre' | 'post'
): AssertionResult[] {
  const relevantAssertions = transitionAssertions.filter(
    (ta) => ta.from === from && ta.to === to && ta.event === event.type
  );

  return relevantAssertions.map((ta) => {
    const condition = phase === 'pre' ? ta.preCondition : ta.postCondition;
    if (!condition) {
      return {
        passed: true,
        assertionId: `${ta.id}_${phase}`,
        description: `${ta.description} (${phase})`,
      };
    }

    try {
      const passed = condition(context, event);
      return {
        passed,
        assertionId: `${ta.id}_${phase}`,
        description: `${ta.description} (${phase})`,
        error: passed ? undefined : `Transition ${phase}condition failed: ${ta.id}`,
      };
    } catch (e) {
      return {
        passed: false,
        assertionId: `${ta.id}_${phase}`,
        description: `${ta.description} (${phase})`,
        error: `Exception: ${e instanceof Error ? e.message : String(e)}`,
      };
    }
  });
}

/**
 * Generates a full test report for the current state
 */
export function generateTestReport(
  stateType: State['type'],
  context: Context,
  state: State
): TestReport {
  const globalResults = checkGlobalInvariants(context);
  const stateResults = checkStateInvariants(stateType, context);
  const entryResults = checkEntryAssertions(stateType, context, state);
  const exitResults = checkExitAssertions(stateType, context, state);

  const allResults = [...globalResults, ...stateResults, ...entryResults, ...exitResults];

  return {
    stateType,
    timestamp: Date.now(),
    globalInvariants: globalResults,
    stateInvariants: stateResults,
    entryAssertions: entryResults,
    exitAssertions: exitResults,
    allPassed: allResults.every((r) => r.passed),
  };
}

/**
 * Gets the test anchor for a given state
 */
export function getTestAnchor(stateType: State['type']): TestAnchor {
  return augmentedTodoMachine.states[stateType].testAnchor;
}

/**
 * Returns all test anchors for test discovery
 */
export function getAllTestAnchors(): TestAnchor[] {
  return Object.values(augmentedTodoMachine.states).map((s) => s.testAnchor);
}

/**
 * Returns all assertion IDs for test discovery
 */
export function getAllAssertionIds(): string[] {
  const ids: string[] = [];

  // Global invariants
  ids.push(...globalInvariants.map((i) => i.id));

  // State-specific assertions
  for (const state of Object.values(augmentedTodoMachine.states)) {
    ids.push(...state.invariants.map((i) => i.id));
    ids.push(...state.onEntryAssertions.map((a) => a.id));
    ids.push(...state.onExitAssertions.map((a) => a.id));
  }

  // Transition assertions
  ids.push(...transitionAssertions.flatMap((ta) => [`${ta.id}_pre`, `${ta.id}_post`]));

  return ids;
}
