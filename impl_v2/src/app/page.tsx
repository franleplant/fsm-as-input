import { TodoApp } from '@/components/TodoApp'

export default function Home() {
  return (
    <main className="min-h-screen py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-4xl font-bold text-center mb-8">Todos</h1>
        <TodoApp />
      </div>
    </main>
  )
}
