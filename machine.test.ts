// Test Anchors for Todo State Machine
// Single source of truth for element identifiers used by both implementation and e2e tests

import type { State } from './machine';

// State is exposed via this attribute on the root element
export const STATE_ATTR = 'data-state';

// Element identifiers - use with data-testid
export const el = {
  app: 'todo-app',

  // Loading/Error
  loader: 'loader',
  error: 'error',
  errorMessage: 'error-message',
  reloadBtn: 'reload-btn',
  dismissBtn: 'dismiss-btn',

  // Empty
  empty: 'empty-state',

  // List
  list: 'todo-list',
  item: (id: string) => `todo-${id}`,
  checkbox: (id: string) => `checkbox-${id}`,
  editBtn: (id: string) => `edit-${id}`,
  deleteBtn: (id: string) => `delete-${id}`,

  // Add
  addBtn: 'add-btn',
  addModal: 'add-modal',
  addInput: 'add-input',
  addSubmit: 'add-submit',
  addCancel: 'add-cancel',

  // Edit
  editModal: 'edit-modal',
  editInput: 'edit-input',
  editSubmit: 'edit-submit',
  editCancel: 'edit-cancel',

  // Delete
  deleteModal: 'delete-modal',
  deleteConfirm: 'delete-confirm',
  deleteCancel: 'delete-cancel',

  // Filter
  filterAll: 'filter-all',
  filterPending: 'filter-pending',
  filterCompleted: 'filter-completed',

  // Actions
  clearCompleted: 'clear-completed',
  saving: 'saving',
} as const;

// Selector helpers
export const sel = (id: string) => `[data-testid="${id}"]`;
export const inState = (s: State['type']) => `[${STATE_ATTR}="${s}"]`;
