import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { todosApi } from '@/lib/api'
import { CreateTodoInput, TodoItem, UpdateTodoInput } from '@/types/todo'

const TODOS_KEY = ['todos']

export function useTodosQuery() {
  return useQuery({
    queryKey: TODOS_KEY,
    queryFn: todosApi.getAll,
  })
}

export function useCreateTodo() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateTodoInput) => todosApi.create(input),
    onSuccess: (newTodo) => {
      queryClient.setQueryData<TodoItem[]>(TODOS_KEY, (old) =>
        old ? [...old, newTodo] : [newTodo]
      )
    },
  })
}

export function useUpdateTodo() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateTodoInput }) =>
      todosApi.update(id, input),
    onSuccess: (updatedTodo) => {
      queryClient.setQueryData<TodoItem[]>(TODOS_KEY, (old) =>
        old?.map((todo) => (todo.id === updatedTodo.id ? updatedTodo : todo))
      )
    },
  })
}

export function useToggleTodo() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, completed }: { id: string; completed: boolean }) =>
      todosApi.update(id, { completed }),
    // Optimistic update
    onMutate: async ({ id, completed }) => {
      await queryClient.cancelQueries({ queryKey: TODOS_KEY })
      const previousTodos = queryClient.getQueryData<TodoItem[]>(TODOS_KEY)

      queryClient.setQueryData<TodoItem[]>(TODOS_KEY, (old) =>
        old?.map((todo) => (todo.id === id ? { ...todo, completed } : todo))
      )

      return { previousTodos }
    },
    onError: (_err, _variables, context) => {
      if (context?.previousTodos) {
        queryClient.setQueryData(TODOS_KEY, context.previousTodos)
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: TODOS_KEY })
    },
  })
}

export function useDeleteTodo() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => todosApi.delete(id),
    onSuccess: (_data, id) => {
      queryClient.setQueryData<TodoItem[]>(TODOS_KEY, (old) =>
        old?.filter((todo) => todo.id !== id)
      )
    },
  })
}

export function useClearCompletedTodos() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => todosApi.clearCompleted(),
    onSuccess: () => {
      queryClient.setQueryData<TodoItem[]>(TODOS_KEY, (old) =>
        old?.filter((todo) => !todo.completed)
      )
    },
  })
}
