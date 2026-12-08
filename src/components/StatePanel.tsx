export function EmptyState({ title, description }: { title: string; description: string }) {
  return <div className="rounded-md border border-dashed border-border bg-surface p-10 text-center"><p className="font-medium text-foreground">{title}</p><p className="mt-1 text-sm text-muted">{description}</p></div>;
}

export function ErrorState({ message = "We could not load this screen. Please refresh and try again." }: { message?: string }) {
  return <div className="rounded-md border border-danger/30 bg-danger/10 p-4 text-sm text-danger" role="alert">{message}</div>;
}

export function LoadingRows({ rows = 5 }: { rows?: number }) {
  return <div className="space-y-3" aria-label="Loading"><div className="h-5 w-36 animate-pulse rounded bg-background" />{Array.from({ length: rows }).map((_, index) => <div className="h-12 animate-pulse rounded-md bg-background" key={index} />)}</div>;
}
