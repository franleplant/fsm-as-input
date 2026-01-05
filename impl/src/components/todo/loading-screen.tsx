"use client";

import { Skeleton } from "@/components/ui/skeleton";

export function LoadingScreen() {
  return (
    <div
      className="flex flex-col items-center justify-center min-h-screen p-4"
      data-testid="loading-screen"
    >
      <div className="w-full max-w-md space-y-4">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <div className="flex justify-center gap-4">
          <Skeleton className="h-8 w-16" />
          <Skeleton className="h-8 w-16" />
          <Skeleton className="h-8 w-16" />
        </div>
      </div>
    </div>
  );
}
