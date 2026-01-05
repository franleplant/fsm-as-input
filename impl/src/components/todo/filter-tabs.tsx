"use client";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { useTodo } from "@/lib/todo-context";
import { Filter } from "@/lib/types";
import {
  getActiveTodoCount,
  getCompletedTodoCount,
} from "@/lib/state-machine";

export function FilterTabs() {
  const { state, setFilter, clearCompleted } = useTodo();

  const activeCount = getActiveTodoCount(state.context);
  const completedCount = getCompletedTodoCount(state.context);
  const isDeletingBatch = state.value === "deleting_batch";

  const handleFilterChange = (value: string) => {
    setFilter(value as Filter);
  };

  return (
    <div
      className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t"
      data-testid="filter-tabs"
    >
      <span className="text-sm text-muted-foreground" data-testid="items-left">
        {activeCount} item{activeCount !== 1 ? "s" : ""} left
      </span>

      <Tabs
        value={state.context.filter}
        onValueChange={handleFilterChange}
        className="w-auto"
      >
        <TabsList>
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

      {completedCount > 0 && (
        <Button
          variant="ghost"
          size="sm"
          onClick={clearCompleted}
          disabled={isDeletingBatch}
          data-testid="clear-completed-button"
        >
          {isDeletingBatch ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Clearing...
            </>
          ) : (
            "Clear completed"
          )}
        </Button>
      )}
    </div>
  );
}
