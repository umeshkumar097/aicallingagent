"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

const ERROR_GIFS = [
  "https://media1.giphy.com/media/v1.Y2lkPTc5MGI3NjExZnNpdGIxbnZzaXJ4anc5ajlpdDIxN3czd3ZlajVqNm5mcWN0YmljcyZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/3o7abKhOpuCzNvXHlm/giphy.gif",
];

interface ErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
  className?: string;
}

function ErrorState({ title, description, onRetry, className }: ErrorStateProps) {
  const gif = ERROR_GIFS[0];

  return (
    <div className={cn("flex flex-col items-center justify-center py-16 px-6 text-center", className)}>
      <div className="mb-6 overflow-hidden rounded-2xl shadow-lg ring-1 ring-gray-200">
        <img
          src={gif}
          alt="Fixing things..."
          className="h-48 w-80 max-w-full object-cover"
          loading="lazy"
        />
      </div>
      <h3 className="mb-1 text-lg font-semibold text-gray-900">
        {title || "Something went wrong"}
      </h3>
      <p className="mb-6 max-w-sm text-sm text-gray-500">
        {description || "Our team is working on fixing this issue. Please try again."}
      </p>
      {onRetry && (
        <Button onClick={onRetry} size="sm">
          Try Again
        </Button>
      )}
    </div>
  );
}

export { ErrorState };
