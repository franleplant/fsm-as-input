import { NextResponse } from "next/server";
import { deleteCompletedTodos } from "@/lib/storage";

export async function DELETE() {
  try {
    // Simulate network delay
    await new Promise((resolve) => setTimeout(resolve, 300));

    const deletedCount = await deleteCompletedTodos();
    return NextResponse.json({ deletedCount });
  } catch (error) {
    console.error("Failed to clear completed todos:", error);
    return NextResponse.json(
      { error: "Failed to clear completed todos" },
      { status: 500 }
    );
  }
}
