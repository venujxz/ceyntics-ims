import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Search, Undo2 } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import type { Borrow, Item } from "@/api/types";
import { borrowsApi } from "@/api/borrows";
import { itemsApi } from "@/api/items";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

function isOverdue(b: Borrow) {
  return (
    b.status === "Active" && new Date(b.expected_return_date) < new Date()
  );
}

export default function BorrowsList() {
  const [borrows, setBorrows] = useState<Borrow[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "Active" | "Returned" | "Overdue">("all");

  const [returnTarget, setReturnTarget] = useState<Borrow | null>(null);
  const [returnQty, setReturnQty] = useState(1);

  const load = async () => {
    const [b, i] = await Promise.all([borrowsApi.list(), itemsApi.list()]);
    setBorrows(b);
    setItems(i);
  };
  useEffect(() => {
    load();
  }, []);

  const itemMap = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  const filtered = borrows.filter((b) => {
    if (filter === "Overdue" && !isOverdue(b)) return false;
    if (filter === "Active" && b.status !== "Active") return false;
    if (filter === "Returned" && b.status !== "Returned") return false;
    if (search) {
      const it = itemMap.get(b.item_id);
      const hay = `${b.borrower_name} ${b.borrower_contact ?? ""} ${it?.name ?? ""} ${it?.code ?? ""}`.toLowerCase();
      if (!hay.includes(search.toLowerCase())) return false;
    }
    return true;
  });

  const openReturn = (b: Borrow) => {
    setReturnTarget(b);
    setReturnQty(b.quantity - b.quantity_returned);
  };

  const submitReturn = async () => {
    if (!returnTarget) return;
    try {
      await borrowsApi.returnBorrow(returnTarget.id, returnQty);
      toast.success("Return recorded");
      setReturnTarget(null);
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Return failed");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Borrows"
        description="Track items lent out to staff and external parties."
        actions={
          <Button asChild>
            <Link to="/borrows/new">
              <Plus className="mr-2 h-4 w-4" /> New borrow
            </Link>
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by borrower or item…"
            className="pl-9"
          />
        </div>
        <Select value={filter} onValueChange={(v) => setFilter(v as typeof filter)}>
          <SelectTrigger className="sm:w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="Active">Active</SelectItem>
            <SelectItem value="Overdue">Overdue</SelectItem>
            <SelectItem value="Returned">Returned</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No borrow records"
          description="Create a borrow to lend items to staff or third parties."
          action={
            <Button asChild>
              <Link to="/borrows/new">
                <Plus className="mr-2 h-4 w-4" /> New borrow
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Borrower</TableHead>
                <TableHead>Item</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead>Borrowed</TableHead>
                <TableHead>Due</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-32" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((b) => {
                const it = itemMap.get(b.item_id);
                const overdue = isOverdue(b);
                return (
                  <TableRow key={b.id}>
                    <TableCell className="font-medium">
                      {b.borrower_name}
                      {b.borrower_contact && (
                        <div className="text-xs text-muted-foreground">
                          {b.borrower_contact}
                        </div>
                      )}
                      <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
                        {b.borrower_kind}
                      </div>
                    </TableCell>
                    <TableCell>
                      {it ? (
                        <Link
                          to={`/items/${it.id}`}
                          className="hover:underline"
                        >
                          {it.name}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      {b.quantity_returned > 0
                        ? `${b.quantity_returned}/${b.quantity}`
                        : b.quantity}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {format(new Date(b.borrow_date), "PP")}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {format(new Date(b.expected_return_date), "PP")}
                    </TableCell>
                    <TableCell>
                      <StatusBadge
                        status={overdue ? "Overdue" : b.status}
                      />
                    </TableCell>
                    <TableCell>
                      {b.status === "Active" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openReturn(b)}
                        >
                          <Undo2 className="mr-1.5 h-3.5 w-3.5" /> Return
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog
        open={Boolean(returnTarget)}
        onOpenChange={(o) => !o && setReturnTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record return</DialogTitle>
            <DialogDescription>
              {returnTarget && (
                <>
                  {returnTarget.borrower_name} — outstanding{" "}
                  {returnTarget.quantity - returnTarget.quantity_returned} of{" "}
                  {returnTarget.quantity}
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label>Quantity returning</Label>
            <Input
              type="number"
              min={1}
              max={
                returnTarget
                  ? returnTarget.quantity - returnTarget.quantity_returned
                  : 1
              }
              value={returnQty}
              onChange={(e) => setReturnQty(Number(e.target.value))}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReturnTarget(null)}>
              Cancel
            </Button>
            <Button onClick={submitReturn}>Confirm return</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
