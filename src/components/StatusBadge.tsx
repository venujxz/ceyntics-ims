import { cn } from "@/lib/utils";
import type { ItemStatus, BorrowStatus } from "@/api/types";

export function StatusBadge({
  status,
  className,
}: {
  status: ItemStatus | BorrowStatus | "Overdue";
  className?: string;
}) {
  const styles: Record<string, string> = {
    "In-Store": "bg-success/10 text-success border-success/20",
    Borrowed: "bg-warning/10 text-warning border-warning/30",
    Damaged: "bg-destructive/10 text-destructive border-destructive/20",
    Missing: "bg-muted text-muted-foreground border-border",
    Active: "bg-primary-soft text-primary border-primary/20",
    Returned: "bg-success/10 text-success border-success/20",
    Overdue: "bg-destructive/10 text-destructive border-destructive/30",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium",
        styles[status] ?? "bg-muted text-muted-foreground border-border",
        className,
      )}
    >
      {status}
    </span>
  );
}
