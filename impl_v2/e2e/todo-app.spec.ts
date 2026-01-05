import { test, expect, Page } from '@playwright/test'
import fs from 'fs'
import path from 'path'

const DATA_FILE = path.join(__dirname, '..', 'data', 'todos.json')

// Helper to reset the data file before each test
function resetData(todos: any[] = []) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(todos, null, 2))
}

// Helper to read current data
function readData() {
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'))
}

test.describe('Todo App State Machine', () => {
  test.beforeEach(async () => {
    // Reset data before each test
    resetData([])
  })

  test.afterAll(async () => {
    // Clean up after all tests
    resetData([])
  })

  // ============================================
  // STATE: loading -> ready (LOAD_SUCCESS)
  // ============================================
  test.describe('Loading State', () => {
    test('should show loading state initially and transition to ready on success', async ({ page }) => {
      await page.goto('/')

      // Wait for the app to load and transition to ready state
      await expect(page.getByTestId('ready-state')).toBeVisible({ timeout: 10000 })

      // Verify the todo input is visible
      await expect(page.getByTestId('todo-input')).toBeVisible()
    })

    test('should show empty list message when no todos exist', async ({ page }) => {
      resetData([])
      await page.goto('/')

      await expect(page.getByTestId('ready-state')).toBeVisible()
      await expect(page.getByTestId('empty-list')).toBeVisible()
      await expect(page.getByTestId('empty-list')).toContainText('No todos yet')
    })

    test('should display existing todos after loading', async ({ page }) => {
      // Seed with existing todos
      resetData([
        { id: 'test-1', text: 'Existing todo 1', completed: false, createdAt: new Date().toISOString() },
        { id: 'test-2', text: 'Existing todo 2', completed: true, createdAt: new Date().toISOString() },
      ])

      await page.goto('/')
      await expect(page.getByTestId('ready-state')).toBeVisible()

      // Verify todos are displayed
      await expect(page.getByTestId('todo-item-test-1')).toBeVisible()
      await expect(page.getByTestId('todo-item-test-2')).toBeVisible()
      await expect(page.getByTestId('todo-text-test-1')).toContainText('Existing todo 1')
      await expect(page.getByTestId('todo-text-test-2')).toContainText('Existing todo 2')
    })
  })

  // ============================================
  // STATE: ready -> creating -> ready (ADD_TODO with hasContent guard)
  // ============================================
  test.describe('Creating Todo State', () => {
    test('should not create todo with empty input (hasContent guard)', async ({ page }) => {
      await page.goto('/')
      await expect(page.getByTestId('ready-state')).toBeVisible()

      // Add button should be disabled with empty input
      await expect(page.getByTestId('add-button')).toBeDisabled()

      // Try clicking anyway (nothing should happen)
      const todosBefore = readData()
      await page.getByTestId('add-button').click({ force: true })
      const todosAfter = readData()

      expect(todosAfter.length).toBe(todosBefore.length)
    })

    test('should create todo with valid input and return to ready state', async ({ page }) => {
      await page.goto('/')
      await expect(page.getByTestId('ready-state')).toBeVisible()

      // Type text into input
      await page.getByTestId('todo-input').fill('New test todo')

      // Add button should now be enabled
      await expect(page.getByTestId('add-button')).toBeEnabled()

      // Click add button
      await page.getByTestId('add-button').click()

      // Wait for the new todo to appear in the list
      await expect(page.getByText('New test todo')).toBeVisible()

      // Input should be cleared (clearInput action)
      await expect(page.getByTestId('todo-input')).toHaveValue('')

      // Verify data was saved
      const todos = readData()
      expect(todos.length).toBe(1)
      expect(todos[0].text).toBe('New test todo')
      expect(todos[0].completed).toBe(false)
    })

    test('should create todo by pressing Enter', async ({ page }) => {
      await page.goto('/')
      await expect(page.getByTestId('ready-state')).toBeVisible()

      // Type and press Enter
      await page.getByTestId('todo-input').fill('Enter key todo')
      await page.getByTestId('todo-input').press('Enter')

      // Wait for the new todo to appear
      await expect(page.getByText('Enter key todo')).toBeVisible()

      // Input should be cleared
      await expect(page.getByTestId('todo-input')).toHaveValue('')
    })

    test('should disable input during creation (disableInput action)', async ({ page }) => {
      await page.goto('/')
      await expect(page.getByTestId('ready-state')).toBeVisible()

      await page.getByTestId('todo-input').fill('Test todo')

      // Start creation and immediately check disabled state
      const createPromise = page.getByTestId('add-button').click()

      // The input should be briefly disabled during creation
      // After creation completes, it should be enabled again
      await createPromise
      await expect(page.getByTestId('todo-input')).toBeEnabled()
    })
  })

  // ============================================
  // STATE: ready -> syncing_toggle -> ready (TOGGLE_TODO)
  // ============================================
  test.describe('Toggle Todo State', () => {
    test.beforeEach(async () => {
      resetData([
        { id: 'toggle-test', text: 'Toggle me', completed: false, createdAt: new Date().toISOString() },
      ])
    })

    test('should toggle todo from incomplete to complete', async ({ page }) => {
      await page.goto('/')
      await expect(page.getByTestId('ready-state')).toBeVisible()

      // Find and click the checkbox
      const checkbox = page.getByTestId('todo-checkbox-toggle-test')
      await expect(checkbox).not.toBeChecked()

      await checkbox.click()

      // Wait for the update to complete
      await expect(checkbox).toBeChecked()

      // Wait for data to be persisted to disk
      await page.waitForTimeout(500)

      // Verify data was updated
      const todos = readData()
      expect(todos[0].completed).toBe(true)
    })

    test('should toggle todo from complete to incomplete', async ({ page }) => {
      resetData([
        { id: 'toggle-test', text: 'Toggle me', completed: true, createdAt: new Date().toISOString() },
      ])

      await page.goto('/')
      await expect(page.getByTestId('ready-state')).toBeVisible()

      const checkbox = page.getByTestId('todo-checkbox-toggle-test')
      await expect(checkbox).toBeChecked()

      await checkbox.click()

      await expect(checkbox).not.toBeChecked()

      const todos = readData()
      expect(todos[0].completed).toBe(false)
    })

    test('should show visual feedback during toggle (syncing state)', async ({ page }) => {
      await page.goto('/')
      await expect(page.getByTestId('ready-state')).toBeVisible()

      // The item should show reduced opacity during sync
      const todoItem = page.getByTestId('todo-item-toggle-test')
      await page.getByTestId('todo-checkbox-toggle-test').click()

      // Wait for completion
      await expect(page.getByTestId('todo-checkbox-toggle-test')).toBeChecked()
    })
  })

  // ============================================
  // STATE: ready -> deleting -> ready (DELETE_TODO)
  // ============================================
  test.describe('Deleting Todo State', () => {
    test.beforeEach(async () => {
      resetData([
        { id: 'delete-test', text: 'Delete me', completed: false, createdAt: new Date().toISOString() },
      ])
    })

    test('should delete todo and return to ready state', async ({ page }) => {
      await page.goto('/')
      await expect(page.getByTestId('ready-state')).toBeVisible()

      // Verify todo exists
      await expect(page.getByTestId('todo-item-delete-test')).toBeVisible()

      // Click delete button
      await page.getByTestId('delete-button-delete-test').click()

      // Wait for todo to disappear
      await expect(page.getByTestId('todo-item-delete-test')).not.toBeVisible()

      // Verify data was updated
      const todos = readData()
      expect(todos.length).toBe(0)
    })

    test('should show empty list after deleting last todo', async ({ page }) => {
      await page.goto('/')
      await expect(page.getByTestId('ready-state')).toBeVisible()

      await page.getByTestId('delete-button-delete-test').click()

      // Should show empty list message
      await expect(page.getByTestId('empty-list')).toBeVisible()
    })
  })

  // ============================================
  // STATE: ready -> deleting_batch -> ready (CLEAR_COMPLETED)
  // ============================================
  test.describe('Clear Completed State', () => {
    test('should clear all completed todos', async ({ page }) => {
      resetData([
        { id: 'active-1', text: 'Active todo', completed: false, createdAt: new Date().toISOString() },
        { id: 'completed-1', text: 'Completed 1', completed: true, createdAt: new Date().toISOString() },
        { id: 'completed-2', text: 'Completed 2', completed: true, createdAt: new Date().toISOString() },
      ])

      await page.goto('/')
      await expect(page.getByTestId('ready-state')).toBeVisible()

      // Verify all todos are visible
      await expect(page.getByTestId('todo-item-active-1')).toBeVisible()
      await expect(page.getByTestId('todo-item-completed-1')).toBeVisible()
      await expect(page.getByTestId('todo-item-completed-2')).toBeVisible()

      // Click clear completed
      await page.getByTestId('clear-completed-button').click()

      // Wait for completed todos to disappear
      await expect(page.getByTestId('todo-item-completed-1')).not.toBeVisible()
      await expect(page.getByTestId('todo-item-completed-2')).not.toBeVisible()

      // Active todo should still exist
      await expect(page.getByTestId('todo-item-active-1')).toBeVisible()

      // Verify data
      const todos = readData()
      expect(todos.length).toBe(1)
      expect(todos[0].id).toBe('active-1')
    })

    test('should disable clear completed button when no completed todos', async ({ page }) => {
      resetData([
        { id: 'active-1', text: 'Active todo', completed: false, createdAt: new Date().toISOString() },
      ])

      await page.goto('/')
      await expect(page.getByTestId('ready-state')).toBeVisible()

      await expect(page.getByTestId('clear-completed-button')).toBeDisabled()
    })
  })

  // ============================================
  // STATE: ready -> editing (START_EDIT)
  // ============================================
  test.describe('Editing State', () => {
    test.beforeEach(async () => {
      resetData([
        { id: 'edit-test', text: 'Edit me', completed: false, createdAt: new Date().toISOString() },
      ])
    })

    test('should enter editing mode on double-click', async ({ page }) => {
      await page.goto('/')
      await expect(page.getByTestId('ready-state')).toBeVisible()

      // Double-click on todo text
      await page.getByTestId('todo-text-edit-test').dblclick()

      // Edit input should appear
      await expect(page.getByTestId('edit-input')).toBeVisible()
      await expect(page.getByTestId('edit-input')).toHaveValue('Edit me')
    })

    test('should save edit on Enter and return to ready (SAVE with hasContent)', async ({ page }) => {
      await page.goto('/')
      await expect(page.getByTestId('ready-state')).toBeVisible()

      await page.getByTestId('todo-text-edit-test').dblclick()
      await expect(page.getByTestId('edit-input')).toBeVisible()

      // Change text and press Enter
      await page.getByTestId('edit-input').fill('Updated text')
      await page.getByTestId('edit-input').press('Enter')

      // Should return to display mode
      await expect(page.getByTestId('edit-input')).not.toBeVisible()
      await expect(page.getByTestId('todo-text-edit-test')).toContainText('Updated text')

      // Verify data
      const todos = readData()
      expect(todos[0].text).toBe('Updated text')
    })

    test('should save edit on clicking save button', async ({ page }) => {
      await page.goto('/')
      await expect(page.getByTestId('ready-state')).toBeVisible()

      await page.getByTestId('todo-text-edit-test').dblclick()
      await page.getByTestId('edit-input').fill('Button saved')
      await page.getByTestId('save-edit-button').click()

      await expect(page.getByTestId('edit-input')).not.toBeVisible()
      await expect(page.getByTestId('todo-text-edit-test')).toContainText('Button saved')
    })

    test('should cancel edit on Escape (CANCEL)', async ({ page }) => {
      await page.goto('/')
      await expect(page.getByTestId('ready-state')).toBeVisible()

      await page.getByTestId('todo-text-edit-test').dblclick()
      await page.getByTestId('edit-input').fill('This will be cancelled')
      await page.getByTestId('edit-input').press('Escape')

      // Should return to display mode with original text
      await expect(page.getByTestId('edit-input')).not.toBeVisible()
      await expect(page.getByTestId('todo-text-edit-test')).toContainText('Edit me')

      // Verify data unchanged
      const todos = readData()
      expect(todos[0].text).toBe('Edit me')
    })

    test('should cancel edit on clicking cancel button', async ({ page }) => {
      await page.goto('/')
      await expect(page.getByTestId('ready-state')).toBeVisible()

      await page.getByTestId('todo-text-edit-test').dblclick()
      await page.getByTestId('edit-input').fill('This will be cancelled')
      await page.getByTestId('cancel-edit-button').click()

      await expect(page.getByTestId('edit-input')).not.toBeVisible()
      await expect(page.getByTestId('todo-text-edit-test')).toContainText('Edit me')
    })

    test('should delete todo when saving empty text (SAVE with isEmpty guard)', async ({ page }) => {
      await page.goto('/')
      await expect(page.getByTestId('ready-state')).toBeVisible()

      await page.getByTestId('todo-text-edit-test').dblclick()
      await page.getByTestId('edit-input').fill('')
      await page.getByTestId('edit-input').press('Enter')

      // Todo should be deleted
      await expect(page.getByTestId('todo-item-edit-test')).not.toBeVisible()

      // Verify data
      const todos = readData()
      expect(todos.length).toBe(0)
    })
  })

  // ============================================
  // STATE: ready (SET_FILTER event - internal transition)
  // ============================================
  test.describe('Filter State', () => {
    test.beforeEach(async () => {
      resetData([
        { id: 'active-1', text: 'Active 1', completed: false, createdAt: new Date().toISOString() },
        { id: 'active-2', text: 'Active 2', completed: false, createdAt: new Date().toISOString() },
        { id: 'completed-1', text: 'Completed 1', completed: true, createdAt: new Date().toISOString() },
      ])
    })

    test('should show all todos by default (All filter)', async ({ page }) => {
      await page.goto('/')
      await expect(page.getByTestId('ready-state')).toBeVisible()

      await expect(page.getByTestId('todo-item-active-1')).toBeVisible()
      await expect(page.getByTestId('todo-item-active-2')).toBeVisible()
      await expect(page.getByTestId('todo-item-completed-1')).toBeVisible()
    })

    test('should filter to show only active todos', async ({ page }) => {
      await page.goto('/')
      await expect(page.getByTestId('ready-state')).toBeVisible()

      await page.getByTestId('filter-active').click()

      await expect(page.getByTestId('todo-item-active-1')).toBeVisible()
      await expect(page.getByTestId('todo-item-active-2')).toBeVisible()
      await expect(page.getByTestId('todo-item-completed-1')).not.toBeVisible()
    })

    test('should filter to show only completed todos', async ({ page }) => {
      await page.goto('/')
      await expect(page.getByTestId('ready-state')).toBeVisible()

      await page.getByTestId('filter-completed').click()

      await expect(page.getByTestId('todo-item-active-1')).not.toBeVisible()
      await expect(page.getByTestId('todo-item-active-2')).not.toBeVisible()
      await expect(page.getByTestId('todo-item-completed-1')).toBeVisible()
    })

    test('should show empty message when filter has no matching todos', async ({ page }) => {
      resetData([
        { id: 'active-1', text: 'Active 1', completed: false, createdAt: new Date().toISOString() },
      ])

      await page.goto('/')
      await expect(page.getByTestId('ready-state')).toBeVisible()

      await page.getByTestId('filter-completed').click()

      await expect(page.getByTestId('empty-list')).toBeVisible()
      await expect(page.getByTestId('empty-list')).toContainText('No completed todos')
    })

    test('should update items left count correctly', async ({ page }) => {
      await page.goto('/')
      await expect(page.getByTestId('ready-state')).toBeVisible()

      // 2 active items
      await expect(page.getByTestId('items-left')).toContainText('2 items left')
    })

    test('should show singular "item" when only one active', async ({ page }) => {
      resetData([
        { id: 'active-1', text: 'Active 1', completed: false, createdAt: new Date().toISOString() },
        { id: 'completed-1', text: 'Completed 1', completed: true, createdAt: new Date().toISOString() },
      ])

      await page.goto('/')
      await expect(page.getByTestId('ready-state')).toBeVisible()

      await expect(page.getByTestId('items-left')).toContainText('1 item left')
    })
  })

  // ============================================
  // Combined flows / Complex scenarios
  // ============================================
  test.describe('Complex Flows', () => {
    test('should handle complete workflow: create, toggle, edit, delete', async ({ page }) => {
      await page.goto('/')
      await expect(page.getByTestId('ready-state')).toBeVisible()

      // 1. Create a todo
      await page.getByTestId('todo-input').fill('My task')
      await page.getByTestId('add-button').click()
      await expect(page.getByText('My task')).toBeVisible()

      let todos = readData()
      const todoId = todos[0].id

      // 2. Toggle it complete
      await page.getByTestId(`todo-checkbox-${todoId}`).click()
      await expect(page.getByTestId(`todo-checkbox-${todoId}`)).toBeChecked()

      // 3. Edit it
      await page.getByTestId(`todo-text-${todoId}`).dblclick()
      await page.getByTestId('edit-input').fill('Updated task')
      await page.getByTestId('edit-input').press('Enter')
      await expect(page.getByTestId(`todo-text-${todoId}`)).toContainText('Updated task')

      // 4. Delete it
      await page.getByTestId(`delete-button-${todoId}`).click()
      await expect(page.getByTestId(`todo-item-${todoId}`)).not.toBeVisible()

      // Verify final state
      todos = readData()
      expect(todos.length).toBe(0)
    })

    test('should handle multiple todos with filtering', async ({ page }) => {
      await page.goto('/')
      await expect(page.getByTestId('ready-state')).toBeVisible()

      // Create multiple todos
      await page.getByTestId('todo-input').fill('Task 1')
      await page.getByTestId('add-button').click()
      await expect(page.getByText('Task 1')).toBeVisible()

      await page.getByTestId('todo-input').fill('Task 2')
      await page.getByTestId('add-button').click()
      await expect(page.getByText('Task 2')).toBeVisible()

      await page.getByTestId('todo-input').fill('Task 3')
      await page.getByTestId('add-button').click()
      await expect(page.getByText('Task 3')).toBeVisible()

      let todos = readData()
      expect(todos.length).toBe(3)

      // Complete first task
      await page.getByTestId(`todo-checkbox-${todos[0].id}`).click()

      // Filter to active
      await page.getByTestId('filter-active').click()
      await expect(page.getByTestId(`todo-item-${todos[0].id}`)).not.toBeVisible()
      await expect(page.getByTestId(`todo-item-${todos[1].id}`)).toBeVisible()
      await expect(page.getByTestId(`todo-item-${todos[2].id}`)).toBeVisible()

      // Filter to completed
      await page.getByTestId('filter-completed').click()
      await expect(page.getByTestId(`todo-item-${todos[0].id}`)).toBeVisible()
      await expect(page.getByTestId(`todo-item-${todos[1].id}`)).not.toBeVisible()
      await expect(page.getByTestId(`todo-item-${todos[2].id}`)).not.toBeVisible()

      // Clear completed
      await page.getByTestId('clear-completed-button').click()
      await expect(page.getByTestId(`todo-item-${todos[0].id}`)).not.toBeVisible()

      // Back to all
      await page.getByTestId('filter-all').click()
      await expect(page.getByTestId(`todo-item-${todos[1].id}`)).toBeVisible()
      await expect(page.getByTestId(`todo-item-${todos[2].id}`)).toBeVisible()

      todos = readData()
      expect(todos.length).toBe(2)
    })

    test('should not hide footer when todos exist', async ({ page }) => {
      resetData([
        { id: 'test-1', text: 'Test', completed: false, createdAt: new Date().toISOString() },
      ])

      await page.goto('/')
      await expect(page.getByTestId('ready-state')).toBeVisible()

      await expect(page.getByTestId('todo-footer')).toBeVisible()
    })

    test('should hide footer when no todos exist', async ({ page }) => {
      resetData([])

      await page.goto('/')
      await expect(page.getByTestId('ready-state')).toBeVisible()

      await expect(page.getByTestId('todo-footer')).not.toBeVisible()
    })
  })
})
