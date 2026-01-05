import { TodoItem, CreateTodoInput, UpdateTodoInput } from '@/types/todo'

const API_BASE = '/api/todos'

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message)
    this.name = 'ApiError'
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }))
    throw new ApiError(response.status, error.error || 'Request failed')
  }
  return response.json()
}

export const todosApi = {
  // GET /api/todos
  async getAll(): Promise<TodoItem[]> {
    const response = await fetch(API_BASE)
    return handleResponse<TodoItem[]>(response)
  },

  // POST /api/todos
  async create(input: CreateTodoInput): Promise<TodoItem> {
    const response = await fetch(API_BASE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    })
    return handleResponse<TodoItem>(response)
  },

  // PATCH /api/todos/:id
  async update(id: string, input: UpdateTodoInput): Promise<TodoItem> {
    const response = await fetch(`${API_BASE}/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    })
    return handleResponse<TodoItem>(response)
  },

  // DELETE /api/todos/:id
  async delete(id: string): Promise<{ success: boolean }> {
    const response = await fetch(`${API_BASE}/${id}`, {
      method: 'DELETE',
    })
    return handleResponse<{ success: boolean }>(response)
  },

  // DELETE /api/todos?action=clear-completed
  async clearCompleted(): Promise<{ success: boolean }> {
    const response = await fetch(`${API_BASE}?action=clear-completed`, {
      method: 'DELETE',
    })
    return handleResponse<{ success: boolean }>(response)
  },
}
