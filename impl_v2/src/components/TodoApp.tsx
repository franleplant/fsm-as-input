'use client'

import { useState, useEffect } from 'react'
import { Loader2, Plus, X, Check, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  useTodosQuery,
  useCreateTodo,
  useToggleTodo,
  useDeleteTodo,
  useClearCompletedTodos,
  useUpdateTodo,
} from '@/hooks/useTodos'
import { FilterType, TodoItem } from '@/types/todo'
import { toast } from '@/hooks/useToast'
import { cn } from '@/lib/utils'

export function TodoApp() {
  // Local UI state
  const [filter, setFilter] = useState<FilterType>('all')
  const [newTodoText, setNewTodoText] = useState('')
  const [editingTodoId, setEditingTodoId] = useState<string | null>(null)
  const [editText, setEditText] = useState('')
  const [inlineError, setInlineError] = useState<string | null>(null)

  // TanStack Query hooks
  const todosQuery = useTodosQuery()
  const createMutation = useCreateTodo()
  const toggleMutation = useToggleTodo()
  const deleteMutation = useDeleteTodo()
  const clearCompletedMutation = useClearCompletedTodos()
  const updateMutation = useUpdateTodo()

  // Derive the current state from query/mutation states
  // STATE: loading - initial data fetch
  const isLoading = todosQuery.isLoading
  // STATE: error - global error when loading fails
  const isError = todosQuery.isError && !todosQuery.data
  // STATE: creating - creating new todo
  const isCreating = createMutation.isPending
  // STATE: syncing_toggle - toggling todo status
  const isSyncingToggle = toggleMutation.isPending
  // STATE: deleting - deleting a todo
  const isDeleting = deleteMutation.isPending
  // STATE: deleting_batch - clearing completed
  const isDeletingBatch = clearCompletedMutation.isPending
  // STATE: saving_edit - saving edited todo
  const isSavingEdit = updateMutation.isPending
  // STATE: editing - when editingTodoId is set
  const isEditing = editingTodoId !== null

  // Get the ID being operated on
  const pendingToggleId = toggleMutation.isPending
    ? (toggleMutation.variables as { id: string })?.id
    : null
  const pendingDeleteId = deleteMutation.isPending
    ? (deleteMutation.variables as string)
    : null

  // Filter todos based on current filter
  const todos = todosQuery.data ?? []
  const filteredTodos = todos.filter((todo) => {
    if (filter === 'active') return !todo.completed
    if (filter === 'completed') return todo.completed
    return true
  })

  const activeCount = todos.filter((todo) => !todo.completed).length
  const hasCompletedTodos = todos.some((todo) => todo.completed)

  // Handle create todo (ADD_TODO event with hasContent guard)
  const handleAddTodo = () => {
    const text = newTodoText.trim()
    if (!text) return // Guard: hasContent

    createMutation.mutate(
      { text },
      {
        onSuccess: () => {
          setNewTodoText('') // clearInput action
        },
        onError: (error) => {
          toast({
            variant: 'destructive',
            title: 'Failed to create todo',
            description: error.message,
          })
        },
      }
    )
  }

  // Handle toggle todo (TOGGLE_TODO event)
  const handleToggleTodo = (id: string, currentCompleted: boolean) => {
    toggleMutation.mutate(
      { id, completed: !currentCompleted },
      {
        onError: (error) => {
          toast({
            variant: 'destructive',
            title: 'Failed to update todo',
            description: error.message,
          })
        },
      }
    )
  }

  // Handle delete todo (DELETE_TODO event)
  const handleDeleteTodo = (id: string) => {
    deleteMutation.mutate(id, {
      onError: (error) => {
        toast({
          variant: 'destructive',
          title: 'Failed to delete todo',
          description: error.message,
        })
      },
    })
  }

  // Handle clear completed (CLEAR_COMPLETED event)
  const handleClearCompleted = () => {
    clearCompletedMutation.mutate(undefined, {
      onError: (error) => {
        toast({
          variant: 'destructive',
          title: 'Failed to clear completed',
          description: error.message,
        })
      },
    })
  }

  // Handle start edit (START_EDIT event)
  const handleStartEdit = (todo: TodoItem) => {
    setEditingTodoId(todo.id)
    setEditText(todo.text)
    setInlineError(null)
  }

  // Handle save edit (SAVE event)
  const handleSaveEdit = () => {
    if (!editingTodoId) return

    const text = editText.trim()

    // Guard: isEmpty - empty save triggers delete flow
    if (!text) {
      handleDeleteTodo(editingTodoId)
      setEditingTodoId(null)
      setEditText('')
      return
    }

    // Guard: hasContent - save with content
    updateMutation.mutate(
      { id: editingTodoId, input: { text } },
      {
        onSuccess: () => {
          setEditingTodoId(null)
          setEditText('')
          setInlineError(null)
        },
        onError: (error) => {
          setInlineError(error.message)
        },
      }
    )
  }

  // Handle cancel edit (CANCEL event)
  const handleCancelEdit = () => {
    setEditingTodoId(null)
    setEditText('')
    setInlineError(null)
  }

  // Handle retry (RETRY event from error state)
  const handleRetry = () => {
    todosQuery.refetch()
  }

  // Handle key press for input
  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleAddTodo()
    }
  }

  // Handle key press for edit input
  const handleEditKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSaveEdit()
    } else if (e.key === 'Escape') {
      handleCancelEdit()
    }
  }

  // STATE: loading - display skeleton loader
  if (isLoading) {
    return (
      <div
        className="flex flex-col items-center justify-center min-h-[400px]"
        data-testid="loading-state"
      >
        <Loader2 className="h-12 w-12 animate-spin text-muted-foreground" />
        <p className="mt-4 text-muted-foreground">Loading todos...</p>
      </div>
    )
  }

  // STATE: error - display error with retry
  if (isError) {
    return (
      <div
        className="flex flex-col items-center justify-center min-h-[400px]"
        data-testid="error-state"
      >
        <div className="text-center">
          <h2 className="text-xl font-semibold text-destructive">
            Something went wrong
          </h2>
          <p className="mt-2 text-muted-foreground">
            {todosQuery.error?.message || 'Failed to load todos'}
          </p>
          <Button
            onClick={handleRetry}
            className="mt-4"
            data-testid="retry-button"
          >
            <RotateCcw className="mr-2 h-4 w-4" />
            Retry
          </Button>
        </div>
      </div>
    )
  }

  // STATE: ready (and other states like creating, syncing, deleting, editing)
  return (
    <div className="w-full max-w-lg mx-auto" data-testid="ready-state">
      {/* Header with Add Todo input */}
      <div className="mb-6">
        <div className="flex gap-2">
          <Input
            type="text"
            placeholder="What needs to be done?"
            value={newTodoText}
            onChange={(e) => setNewTodoText(e.target.value)}
            onKeyPress={handleKeyPress}
            disabled={isCreating}
            data-testid="todo-input"
            className="flex-1"
          />
          <Button
            onClick={handleAddTodo}
            disabled={isCreating || !newTodoText.trim()}
            data-testid="add-button"
          >
            {isCreating ? (
              <Loader2 className="h-4 w-4 animate-spin" data-testid="creating-spinner" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>

      {/* Todo List */}
      <div className="space-y-2 mb-6" data-testid="todo-list">
        {filteredTodos.length === 0 ? (
          <p className="text-center text-muted-foreground py-8" data-testid="empty-list">
            {filter === 'all'
              ? 'No todos yet. Add one above!'
              : filter === 'active'
              ? 'No active todos'
              : 'No completed todos'}
          </p>
        ) : (
          filteredTodos.map((todo) => {
            const isPendingToggle = pendingToggleId === todo.id
            const isPendingDelete = pendingDeleteId === todo.id
            const isEditingThis = editingTodoId === todo.id

            return (
              <div
                key={todo.id}
                className={cn(
                  'flex items-center gap-3 p-3 rounded-lg border bg-card transition-opacity',
                  (isPendingToggle || isPendingDelete) && 'opacity-50',
                  isPendingDelete && 'scale-95'
                )}
                data-testid={`todo-item-${todo.id}`}
              >
                {isEditingThis ? (
                  // Editing mode
                  <div className="flex-1 flex flex-col gap-2">
                    <div className="flex gap-2">
                      <Input
                        type="text"
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        onKeyDown={handleEditKeyPress}
                        disabled={isSavingEdit}
                        autoFocus
                        data-testid="edit-input"
                        className="flex-1"
                      />
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={handleSaveEdit}
                        disabled={isSavingEdit}
                        data-testid="save-edit-button"
                      >
                        {isSavingEdit ? (
                          <Loader2 className="h-4 w-4 animate-spin" data-testid="saving-spinner" />
                        ) : (
                          <Check className="h-4 w-4" />
                        )}
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={handleCancelEdit}
                        disabled={isSavingEdit}
                        data-testid="cancel-edit-button"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                    {inlineError && (
                      <p className="text-sm text-destructive" data-testid="inline-error">
                        {inlineError}
                      </p>
                    )}
                  </div>
                ) : (
                  // Display mode
                  <>
                    <div className="relative">
                      <Checkbox
                        checked={todo.completed}
                        onCheckedChange={() =>
                          handleToggleTodo(todo.id, todo.completed)
                        }
                        disabled={isPendingToggle || isPendingDelete}
                        data-testid={`todo-checkbox-${todo.id}`}
                      />
                      {isPendingToggle && (
                        <Loader2
                          className="h-4 w-4 animate-spin absolute inset-0"
                          data-testid="toggle-spinner"
                        />
                      )}
                    </div>
                    <span
                      className={cn(
                        'flex-1 cursor-pointer',
                        todo.completed && 'line-through text-muted-foreground'
                      )}
                      onDoubleClick={() => handleStartEdit(todo)}
                      data-testid={`todo-text-${todo.id}`}
                    >
                      {todo.text}
                    </span>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => handleDeleteTodo(todo.id)}
                      disabled={isPendingToggle || isPendingDelete}
                      data-testid={`delete-button-${todo.id}`}
                    >
                      {isPendingDelete ? (
                        <Loader2 className="h-4 w-4 animate-spin" data-testid="delete-spinner" />
                      ) : (
                        <X className="h-4 w-4" />
                      )}
                    </Button>
                  </>
                )}
              </div>
            )
          })
        )}
      </div>

      {/* Footer with filter and clear completed */}
      {todos.length > 0 && (
        <div className="flex items-center justify-between border-t pt-4" data-testid="todo-footer">
          <span className="text-sm text-muted-foreground" data-testid="items-left">
            {activeCount} item{activeCount !== 1 ? 's' : ''} left
          </span>

          <Tabs value={filter} onValueChange={(v) => setFilter(v as FilterType)}>
            <TabsList data-testid="filter-tabs">
              <TabsTrigger value="all" data-testid="filter-all">
                All
              </TabsTrigger>
              <TabsTrigger value="active" data-testid="filter-active">
                Active
              </TabsTrigger>
              <TabsTrigger value="completed" data-testid="filter-completed">
                Completed
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleClearCompleted}
            disabled={!hasCompletedTodos || isDeletingBatch}
            data-testid="clear-completed-button"
          >
            {isDeletingBatch ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" data-testid="clear-spinner" />
                Clearing...
              </>
            ) : (
              'Clear completed'
            )}
          </Button>
        </div>
      )}
    </div>
  )
}
