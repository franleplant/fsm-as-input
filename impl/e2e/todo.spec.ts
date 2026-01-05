import { test, expect } from "@playwright/test";
import fs from "fs/promises";
import path from "path";

const DATA_FILE = path.join(process.cwd(), "data", "todos.json");

// Helper to reset data between tests
async function resetData() {
  try {
    await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
    await fs.writeFile(DATA_FILE, "[]");
  } catch {
    // Ignore errors
  }
}

// Helper to seed data
async function seedData(todos: Array<{ id: string; text: string; completed: boolean; createdAt: string }>) {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(todos));
}

test.describe("State Machine: Loading State", () => {
  test.beforeEach(async () => {
    await resetData();
  });

  test("LOAD_SUCCESS: loading -> ready with todos", async ({ page }) => {
    // Seed some initial data
    await seedData([
      { id: "1", text: "Test todo 1", completed: false, createdAt: new Date().toISOString() },
      { id: "2", text: "Test todo 2", completed: true, createdAt: new Date().toISOString() },
    ]);

    await page.goto("/");

    // Should transition to ready state with todos
    await expect(page.getByTestId("todo-app")).toBeVisible({ timeout: 10000 });
    await expect(page.getByTestId("todo-list")).toBeVisible();
    await expect(page.getByText("Test todo 1")).toBeVisible();
    await expect(page.getByText("Test todo 2")).toBeVisible();
  });

  test("LOAD_SUCCESS: loading -> ready with empty list", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByTestId("todo-app")).toBeVisible({ timeout: 10000 });
    // When there are no todos, we show the empty list message
    await expect(page.getByText("No todos yet")).toBeVisible();
  });
});

test.describe("State Machine: Ready State - ADD_TODO", () => {
  test.beforeEach(async () => {
    await resetData();
  });

  test("ADD_TODO with hasContent: ready -> creating -> SUCCESS -> ready", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("todo-app")).toBeVisible({ timeout: 10000 });

    const input = page.getByTestId("todo-input");
    const addButton = page.getByTestId("add-todo-button");

    // Type a todo
    await input.fill("New todo item");
    await addButton.click();

    // Button should show loading state (creating)
    await expect(addButton).toContainText("Adding");
    await expect(input).toBeDisabled();

    // After success, should show the new todo
    await expect(page.getByText("New todo item")).toBeVisible({ timeout: 10000 });
    await expect(input).toHaveValue("");
    await expect(input).not.toBeDisabled();
  });

  test("ADD_TODO guard: empty content should not trigger transition", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("todo-app")).toBeVisible({ timeout: 10000 });

    const addButton = page.getByTestId("add-todo-button");

    // Button should be disabled when input is empty
    await expect(addButton).toBeDisabled();
  });

  test("ADD_TODO: multiple todos can be added", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("todo-app")).toBeVisible({ timeout: 10000 });

    const input = page.getByTestId("todo-input");
    const addButton = page.getByTestId("add-todo-button");

    // Add first todo
    await input.fill("First todo");
    await addButton.click();
    await expect(page.getByText("First todo")).toBeVisible({ timeout: 10000 });

    // Add second todo
    await input.fill("Second todo");
    await addButton.click();
    await expect(page.getByText("Second todo")).toBeVisible({ timeout: 10000 });

    // Both should be visible
    await expect(page.getByText("First todo")).toBeVisible();
    await expect(page.getByText("Second todo")).toBeVisible();
  });
});

test.describe("State Machine: Ready State - TOGGLE_TODO", () => {
  test.beforeEach(async () => {
    await resetData();
  });

  test("TOGGLE_TODO: ready -> syncing_toggle -> SUCCESS -> ready (complete)", async ({ page }) => {
    await seedData([
      { id: "todo-1", text: "Toggle me", completed: false, createdAt: new Date().toISOString() },
    ]);

    await page.goto("/");
    await expect(page.getByTestId("todo-app")).toBeVisible({ timeout: 10000 });
    await expect(page.getByText("Toggle me")).toBeVisible();

    const todoItem = page.getByTestId("todo-item-todo-1");
    const checkbox = todoItem.getByTestId("todo-checkbox");
    const todoText = todoItem.getByTestId("todo-text");

    // Initially not completed - no line-through class
    await expect(todoText).not.toHaveClass(/line-through/);

    // Toggle
    await checkbox.click();

    // After success, should be completed - has line-through class
    await expect(todoText).toHaveClass(/line-through/, { timeout: 10000 });
  });

  test("TOGGLE_TODO: ready -> syncing_toggle -> SUCCESS -> ready (uncomplete)", async ({ page }) => {
    await seedData([
      { id: "todo-1", text: "Toggle me", completed: true, createdAt: new Date().toISOString() },
    ]);

    await page.goto("/");
    await expect(page.getByTestId("todo-app")).toBeVisible({ timeout: 10000 });
    await expect(page.getByText("Toggle me")).toBeVisible();

    const todoItem = page.getByTestId("todo-item-todo-1");
    const checkbox = todoItem.getByTestId("todo-checkbox");
    const todoText = todoItem.getByTestId("todo-text");

    // Initially completed - has line-through class
    await expect(todoText).toHaveClass(/line-through/);

    // Toggle
    await checkbox.click();

    // After success, should not be completed
    await expect(todoText).not.toHaveClass(/line-through/, { timeout: 10000 });
  });
});

test.describe("State Machine: Ready State - DELETE_TODO", () => {
  test.beforeEach(async () => {
    await resetData();
  });

  test("DELETE_TODO: ready -> deleting -> SUCCESS -> ready", async ({ page }) => {
    await seedData([
      { id: "todo-1", text: "Delete me", completed: false, createdAt: new Date().toISOString() },
    ]);

    await page.goto("/");
    await expect(page.getByTestId("todo-app")).toBeVisible({ timeout: 10000 });
    await expect(page.getByText("Delete me")).toBeVisible();

    const todoItem = page.getByTestId("todo-item-todo-1");
    const deleteButton = todoItem.getByTestId("delete-todo-button");

    await deleteButton.click();

    // After success, should be removed
    await expect(page.getByText("Delete me")).not.toBeVisible({ timeout: 10000 });
    await expect(page.getByText("No todos yet")).toBeVisible();
  });
});

test.describe("State Machine: Ready State - SET_FILTER", () => {
  test.beforeEach(async () => {
    await resetData();
  });

  test("SET_FILTER: filter all", async ({ page }) => {
    await seedData([
      { id: "todo-1", text: "Active todo", completed: false, createdAt: new Date().toISOString() },
      { id: "todo-2", text: "Completed todo", completed: true, createdAt: new Date().toISOString() },
    ]);

    await page.goto("/");
    await expect(page.getByTestId("todo-app")).toBeVisible({ timeout: 10000 });
    await expect(page.getByText("Active todo")).toBeVisible();
    await expect(page.getByText("Completed todo")).toBeVisible();

    // Default filter is "all"
    await expect(page.getByText("Active todo")).toBeVisible();
    await expect(page.getByText("Completed todo")).toBeVisible();
  });

  test("SET_FILTER: filter active", async ({ page }) => {
    await seedData([
      { id: "todo-1", text: "Active todo", completed: false, createdAt: new Date().toISOString() },
      { id: "todo-2", text: "Completed todo", completed: true, createdAt: new Date().toISOString() },
    ]);

    await page.goto("/");
    await expect(page.getByTestId("todo-app")).toBeVisible({ timeout: 10000 });
    await expect(page.getByText("Active todo")).toBeVisible();

    await page.getByTestId("filter-active").click();

    await expect(page.getByText("Active todo")).toBeVisible();
    await expect(page.getByText("Completed todo")).not.toBeVisible();
  });

  test("SET_FILTER: filter completed", async ({ page }) => {
    await seedData([
      { id: "todo-1", text: "Active todo", completed: false, createdAt: new Date().toISOString() },
      { id: "todo-2", text: "Completed todo", completed: true, createdAt: new Date().toISOString() },
    ]);

    await page.goto("/");
    await expect(page.getByTestId("todo-app")).toBeVisible({ timeout: 10000 });
    await expect(page.getByText("Completed todo")).toBeVisible();

    await page.getByTestId("filter-completed").click();

    await expect(page.getByText("Active todo")).not.toBeVisible();
    await expect(page.getByText("Completed todo")).toBeVisible();
  });

  test("SET_FILTER: shows empty message when no matches", async ({ page }) => {
    await seedData([
      { id: "todo-1", text: "Active todo", completed: false, createdAt: new Date().toISOString() },
    ]);

    await page.goto("/");
    await expect(page.getByTestId("todo-app")).toBeVisible({ timeout: 10000 });
    await expect(page.getByText("Active todo")).toBeVisible();

    await page.getByTestId("filter-completed").click();

    await expect(page.getByText("No todos match")).toBeVisible();
  });
});

test.describe("State Machine: Ready State - START_EDIT / Editing State", () => {
  test.beforeEach(async () => {
    await resetData();
  });

  test("START_EDIT: ready -> editing (double click)", async ({ page }) => {
    await seedData([
      { id: "todo-1", text: "Edit me", completed: false, createdAt: new Date().toISOString() },
    ]);

    await page.goto("/");
    await expect(page.getByTestId("todo-app")).toBeVisible({ timeout: 10000 });
    await expect(page.getByText("Edit me")).toBeVisible();

    const todoText = page.getByTestId("todo-text");

    await todoText.dblclick();

    // Should be in editing mode
    await expect(page.getByTestId("edit-input")).toBeVisible();
    await expect(page.getByTestId("edit-input")).toHaveValue("Edit me");
  });

  test("CANCEL: editing -> ready (Escape key)", async ({ page }) => {
    await seedData([
      { id: "todo-1", text: "Edit me", completed: false, createdAt: new Date().toISOString() },
    ]);

    await page.goto("/");
    await expect(page.getByTestId("todo-app")).toBeVisible({ timeout: 10000 });
    await expect(page.getByText("Edit me")).toBeVisible();

    const todoText = page.getByTestId("todo-text");

    await todoText.dblclick();
    await expect(page.getByTestId("edit-input")).toBeVisible();

    // Press Escape
    await page.keyboard.press("Escape");

    // Should exit editing mode
    await expect(page.getByTestId("edit-input")).not.toBeVisible();
    await expect(page.getByText("Edit me")).toBeVisible();
  });

  test("CANCEL: editing -> ready (click cancel button)", async ({ page }) => {
    await seedData([
      { id: "todo-1", text: "Edit me", completed: false, createdAt: new Date().toISOString() },
    ]);

    await page.goto("/");
    await expect(page.getByTestId("todo-app")).toBeVisible({ timeout: 10000 });
    await expect(page.getByText("Edit me")).toBeVisible();

    const todoText = page.getByTestId("todo-text");

    await todoText.dblclick();
    await expect(page.getByTestId("edit-input")).toBeVisible();

    await page.getByTestId("cancel-edit-button").click();

    await expect(page.getByTestId("edit-input")).not.toBeVisible();
    await expect(page.getByText("Edit me")).toBeVisible();
  });

  test("SAVE (hasContent): editing -> saving_edit -> SUCCESS -> ready", async ({ page }) => {
    await seedData([
      { id: "todo-1", text: "Edit me", completed: false, createdAt: new Date().toISOString() },
    ]);

    await page.goto("/");
    await expect(page.getByTestId("todo-app")).toBeVisible({ timeout: 10000 });
    await expect(page.getByText("Edit me")).toBeVisible();

    const todoText = page.getByTestId("todo-text");

    await todoText.dblclick();

    const editInput = page.getByTestId("edit-input");
    await editInput.fill("Updated text");
    await page.keyboard.press("Enter");

    // After success, should show updated text
    await expect(page.getByText("Updated text")).toBeVisible({ timeout: 10000 });
    await expect(page.getByText("Edit me")).not.toBeVisible();
  });

  test("SAVE (hasContent): save with button click", async ({ page }) => {
    await seedData([
      { id: "todo-1", text: "Edit me", completed: false, createdAt: new Date().toISOString() },
    ]);

    await page.goto("/");
    await expect(page.getByTestId("todo-app")).toBeVisible({ timeout: 10000 });
    await expect(page.getByText("Edit me")).toBeVisible();

    const todoText = page.getByTestId("todo-text");

    await todoText.dblclick();

    const editInput = page.getByTestId("edit-input");
    await editInput.fill("Updated via button");
    await page.getByTestId("save-edit-button").click();

    await expect(page.getByText("Updated via button")).toBeVisible({ timeout: 10000 });
  });

  test("SAVE (isEmpty): editing -> deleting -> SUCCESS -> ready", async ({ page }) => {
    await seedData([
      { id: "todo-1", text: "Delete by empty", completed: false, createdAt: new Date().toISOString() },
    ]);

    await page.goto("/");
    await expect(page.getByTestId("todo-app")).toBeVisible({ timeout: 10000 });
    await expect(page.getByText("Delete by empty")).toBeVisible();

    const todoText = page.getByTestId("todo-text");

    await todoText.dblclick();

    const editInput = page.getByTestId("edit-input");
    await editInput.fill("");
    await page.keyboard.press("Enter");

    // Should delete the todo
    await expect(page.getByText("Delete by empty")).not.toBeVisible({ timeout: 10000 });
    await expect(page.getByText("No todos yet")).toBeVisible();
  });
});

test.describe("State Machine: Ready State - CLEAR_COMPLETED", () => {
  test.beforeEach(async () => {
    await resetData();
  });

  test("CLEAR_COMPLETED: ready -> deleting_batch -> SUCCESS -> ready", async ({ page }) => {
    await seedData([
      { id: "todo-1", text: "Active todo", completed: false, createdAt: new Date().toISOString() },
      { id: "todo-2", text: "Completed 1", completed: true, createdAt: new Date().toISOString() },
      { id: "todo-3", text: "Completed 2", completed: true, createdAt: new Date().toISOString() },
    ]);

    await page.goto("/");
    await expect(page.getByTestId("todo-app")).toBeVisible({ timeout: 10000 });

    await expect(page.getByText("Active todo")).toBeVisible();
    await expect(page.getByText("Completed 1")).toBeVisible();
    await expect(page.getByText("Completed 2")).toBeVisible();

    await page.getByTestId("clear-completed-button").click();

    // After success, completed todos should be removed
    await expect(page.getByText("Active todo")).toBeVisible();
    await expect(page.getByText("Completed 1")).not.toBeVisible({ timeout: 10000 });
    await expect(page.getByText("Completed 2")).not.toBeVisible();
  });

  test("Clear completed button hidden when no completed todos", async ({ page }) => {
    await seedData([
      { id: "todo-1", text: "Active todo", completed: false, createdAt: new Date().toISOString() },
    ]);

    await page.goto("/");
    await expect(page.getByTestId("todo-app")).toBeVisible({ timeout: 10000 });
    await expect(page.getByText("Active todo")).toBeVisible();

    await expect(page.getByTestId("clear-completed-button")).not.toBeVisible();
  });
});

test.describe("State Machine: Items Left Counter", () => {
  test.beforeEach(async () => {
    await resetData();
  });

  test("Shows correct items left count", async ({ page }) => {
    await seedData([
      { id: "todo-1", text: "Active 1", completed: false, createdAt: new Date().toISOString() },
      { id: "todo-2", text: "Active 2", completed: false, createdAt: new Date().toISOString() },
      { id: "todo-3", text: "Completed", completed: true, createdAt: new Date().toISOString() },
    ]);

    await page.goto("/");
    await expect(page.getByTestId("todo-app")).toBeVisible({ timeout: 10000 });
    await expect(page.getByText("Active 1")).toBeVisible();

    await expect(page.getByTestId("items-left")).toContainText("2 items left");
  });

  test("Updates items left when toggling", async ({ page }) => {
    await seedData([
      { id: "todo-1", text: "My task", completed: false, createdAt: new Date().toISOString() },
    ]);

    await page.goto("/");
    await expect(page.getByTestId("todo-app")).toBeVisible({ timeout: 10000 });
    await expect(page.getByText("My task")).toBeVisible();
    await expect(page.getByTestId("items-left")).toContainText("1 item left");

    const checkbox = page.getByTestId("todo-item-todo-1").getByTestId("todo-checkbox");
    await checkbox.click();

    await expect(page.getByTestId("items-left")).toContainText("0 items left", { timeout: 10000 });
  });
});

test.describe("State Machine: Error State", () => {
  test("RETRY: error -> loading -> ready", async ({ page }) => {
    // Mock the API to fail initially
    await page.route("**/api/todos", async (route) => {
      await route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ error: "Server error" }),
      });
    });

    await page.goto("/");

    await expect(page.getByTestId("error-screen")).toBeVisible({ timeout: 10000 });
    await expect(page.getByTestId("error-message")).toBeVisible();

    // Unroute to allow retry to work
    await page.unroute("**/api/todos");
    await resetData();

    await page.getByTestId("retry-button").click();

    // Should show ready state after retry
    await expect(page.getByTestId("todo-app")).toBeVisible({ timeout: 10000 });
  });
});

test.describe("Integration: Complete User Flows", () => {
  test.beforeEach(async () => {
    await resetData();
  });

  test("Full CRUD flow", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("todo-app")).toBeVisible({ timeout: 10000 });

    // Create
    await page.getByTestId("todo-input").fill("Buy groceries");
    await page.getByTestId("add-todo-button").click();
    await expect(page.getByText("Buy groceries")).toBeVisible({ timeout: 10000 });

    // Toggle complete
    await page.getByTestId("todo-checkbox").click();
    await expect(page.getByTestId("todo-text")).toHaveClass(/line-through/, { timeout: 10000 });

    // Edit
    await page.getByTestId("todo-text").dblclick();
    await page.getByTestId("edit-input").fill("Buy groceries and milk");
    await page.keyboard.press("Enter");
    await expect(page.getByText("Buy groceries and milk")).toBeVisible({ timeout: 10000 });

    // Delete
    await page.getByTestId("delete-todo-button").click();
    await expect(page.getByText("Buy groceries and milk")).not.toBeVisible({ timeout: 10000 });
  });

  test("Multi-todo workflow with filtering", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("todo-app")).toBeVisible({ timeout: 10000 });

    // Add multiple todos
    const input = page.getByTestId("todo-input");
    const addButton = page.getByTestId("add-todo-button");

    await input.fill("Task 1");
    await addButton.click();
    await expect(page.getByText("Task 1")).toBeVisible({ timeout: 10000 });

    await input.fill("Task 2");
    await addButton.click();
    await expect(page.getByText("Task 2")).toBeVisible({ timeout: 10000 });

    await input.fill("Task 3");
    await addButton.click();
    await expect(page.getByText("Task 3")).toBeVisible({ timeout: 10000 });

    // Complete Task 2 - find by text content
    const task2Row = page.locator('[data-testid^="todo-item-"]', { has: page.getByText("Task 2", { exact: true }) });
    await task2Row.getByTestId("todo-checkbox").click();

    // Wait for toggle to complete
    await expect(task2Row.getByTestId("todo-text")).toHaveClass(/line-through/, { timeout: 10000 });

    // Filter to active only
    await page.getByTestId("filter-active").click();
    await expect(page.getByText("Task 1")).toBeVisible();
    await expect(page.getByText("Task 2")).not.toBeVisible();
    await expect(page.getByText("Task 3")).toBeVisible();

    // Filter to completed only
    await page.getByTestId("filter-completed").click();
    await expect(page.getByText("Task 1")).not.toBeVisible();
    await expect(page.getByText("Task 2")).toBeVisible();
    await expect(page.getByText("Task 3")).not.toBeVisible();

    // Back to all
    await page.getByTestId("filter-all").click();
    await expect(page.getByText("Task 1")).toBeVisible();
    await expect(page.getByText("Task 2")).toBeVisible();
    await expect(page.getByText("Task 3")).toBeVisible();

    // Clear completed
    await page.getByTestId("clear-completed-button").click();
    await expect(page.getByText("Task 1")).toBeVisible();
    await expect(page.getByText("Task 2")).not.toBeVisible({ timeout: 10000 });
    await expect(page.getByText("Task 3")).toBeVisible();
  });
});
