import { NextRequest, NextResponse } from 'next/server'
import { readTodos, writeTodos } from '@/lib/storage'
import { UpdateTodoSchema } from '@/types/todo'

// Simulate network delay for testing
const SIMULATE_DELAY = process.env.SIMULATE_DELAY === 'true'
const DELAY_MS = parseInt(process.env.DELAY_MS || '500', 10)

async function delay() {
  if (SIMULATE_DELAY) {
    await new Promise(resolve => setTimeout(resolve, DELAY_MS))
  }
}

// GET /api/todos/[id] - Get single todo
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await delay()

    const todos = readTodos()
    const todo = todos.find(t => t.id === params.id)

    if (!todo) {
      return NextResponse.json(
        { error: 'Todo not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(todo)
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch todo' },
      { status: 500 }
    )
  }
}

// PATCH /api/todos/[id] - Update todo (toggle completion or edit text)
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await delay()

    const body = await request.json()
    const parsed = UpdateTodoSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid input', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const todos = readTodos()
    const index = todos.findIndex(t => t.id === params.id)

    if (index === -1) {
      return NextResponse.json(
        { error: 'Todo not found' },
        { status: 404 }
      )
    }

    const updatedTodo = {
      ...todos[index],
      ...parsed.data,
    }

    todos[index] = updatedTodo
    writeTodos(todos)

    return NextResponse.json(updatedTodo)
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to update todo' },
      { status: 500 }
    )
  }
}

// DELETE /api/todos/[id] - Delete single todo
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await delay()

    const todos = readTodos()
    const index = todos.findIndex(t => t.id === params.id)

    if (index === -1) {
      return NextResponse.json(
        { error: 'Todo not found' },
        { status: 404 }
      )
    }

    const deletedTodo = todos[index]
    todos.splice(index, 1)
    writeTodos(todos)

    return NextResponse.json({ success: true, deleted: deletedTodo })
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to delete todo' },
      { status: 500 }
    )
  }
}
