import { NextRequest, NextResponse } from "next/server";
import { getTodos, addTodo } from "@/lib/storage";
import { CreateTodoRequestSchema } from "@/lib/types";

export async function GET() {
  try {
    // Simulate network delay for realistic testing
    await new Promise((resolve) => setTimeout(resolve, 300));
    const todos = await getTodos();
    return NextResponse.json(todos);
  } catch (error) {
    console.error("Failed to get todos:", error);
    return NextResponse.json(
      { error: "Failed to fetch todos" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // Simulate network delay
    await new Promise((resolve) => setTimeout(resolve, 300));

    const body = await request.json();
    const parsed = CreateTodoRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid request" },
        { status: 400 }
      );
    }

    const todo = await addTodo(parsed.data.text);
    return NextResponse.json(todo, { status: 201 });
  } catch (error) {
    console.error("Failed to create todo:", error);
    return NextResponse.json(
      { error: "Failed to create todo" },
      { status: 500 }
    );
  }
}
