"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html>
      <body className="bg-gray-50">
        <div className="flex min-h-screen items-center justify-center p-6">
          <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
            <div className="mb-6 overflow-hidden rounded-2xl shadow-lg ring-1 ring-gray-200">
              <img
                src="https://media1.giphy.com/media/v1.Y2lkPTc5MGI3NjExZnNpdGIxbnZzaXJ4anc5ajlpdDIxN3czd3ZlajVqNm5mcWN0YmljcyZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/3o7abKhOpuCzNvXHlm/giphy.gif"
                alt="Fixing things..."
                className="h-48 w-80 max-w-full object-cover"
                loading="lazy"
              />
            </div>
            <h3 className="mb-1 text-lg font-semibold text-gray-900">Critical Error</h3>
            <p className="mb-6 max-w-sm text-sm text-gray-500">
              Something went terribly wrong. Our engineers are on it.
            </p>
            <button
              onClick={() => reset()}
              className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 shadow-sm"
            >
              Try Again
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
