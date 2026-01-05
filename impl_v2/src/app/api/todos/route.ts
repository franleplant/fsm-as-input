import { NextRequest, NextResponse } from 'next/server'
import { readTodos, writeTodos, generateId } from '@/lib/storage'
import { CreateTodoSchema, TodoItem } from '@/types/todo'

// Simulate network delay for testing
const SIMULATE_DELAY = process.env.SIMULATE_DELAY === 'true'
const DELAY_MS = parseInt(process.env.DELAY_MS || '500', 10)

async function delay() {
  if (SIMULATE_DELAY) {
    await new Promise(resolve => setTimeout(resolve, DELAY_MS))
  }
}

// GET /api/todos - List all todos
export async function GET() {
  try {
    await delay()

    // Simulate random failure for testing
    if (process.env.SIMULATE_FAILURE === 'true' && Math.random() < 0.3) {
      return NextResponse.json(
        { error: 'Network error' },
        { status: 500 }
      )
    }

    const todos = readTodos()
    return NextResponse.json(todos)
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch todos' },
      { status: 500 }
    )
  }
}

// POST /api/todos - Create a new todo
export async function POST(request: NextRequest) {
  try {
    await delay()

    const body = await request.json()
    const parsed = CreateTodoSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid input', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const todos = readTodos()
    const newTodo: TodoItem = {
      id: generateId(),
      text: parsed.data.text,
      completed: false,
      createdAt: new Date().toISOString(),
    }

    todos.push(newTodo)
    writeTodos(todos)

    return NextResponse.json(newTodo, { status: 201 })
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to create todo' },
      { status: 500 }
    )
  }
}

// DELETE /api/todos - Clear completed todos (when query param action=clear-completed)
export async function DELETE(request: NextRequest) {
  try {
    await delay()

    const { searchParams } = new URL(request.url)
    const action = searchParams.get('action')

    if (action === 'clear-completed') {
      const todos = readTodos()
      const activeTodos = todos.filter(todo => !todo.completed)
      writeTodos(activeTodos)
      return NextResponse.json({ success: true, remaining: activeTodos.length })
    }

    return NextResponse.json(
      { error: 'Invalid action' },
      { status: 400 }
    )
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to clear completed todos' },
      { status: 500 }
    )
  }
}
