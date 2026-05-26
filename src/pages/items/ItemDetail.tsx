import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Minus, Pencil, Plus, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import type { Borrow, Cupboard, Item, ItemStatus, Place } from "@/api/types";
import { itemsApi } from "@/api/items";
import { borrowsApi } from "@/api/borrows";
import { cupboardsApi, placesApi } from "@/api/cupboards";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const STATUSES: ItemStatus[] = ["In-Store", "Borrowed", "Damaged", "Missing"];

export default function ItemDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [item, setItem] = useState<Item | null>(null);
  const [place, setPlace] = useState<Place | null>(null);
  const [cupboard, setCupboard] = useState<Cupboard | null>(null);
  const [borrows, setBorrows] = useState<Borrow[]>([]);

  const load = async () => {
    if (!id) return;
    const it = await itemsApi.get(id);
    setItem(it);
    const places = await placesApi.listAll();
    const p = places.find((x) => x.id === it.place_id) ?? null;
    setPlace(p);
    if (p) {
      const c = await cupboardsApi.get(p.cupboard_id);
      setCupboard(c);
    }
    setBorrows(await borrowsApi.listForItem(it.id));
  };

  useEffect(() => {
    load().catch((e) => toast.error(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (!item) return <div className="text-muted-foreground">Loading…</div>;

  const adjust = async (delta: number) => {
    try {
      const updated = await itemsApi.adjustQuantity(item.id, delta);
      setItem(updated);
      toast.success(`Quantity ${delta > 0 ? "+" : ""}${delta}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  };

  const setStatus = async (s: ItemStatus) => {
    try {
      const updated = await itemsApi.update(item.id, { status: s });
      setItem(updated);
      toast.success(`Status set to ${s}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  };

  const remove = async () => {
    try {
      await itemsApi.remove(item.id);
      toast.success("Item deleted");
      navigate("/items");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={item.name}
        description={`Code ${item.code}`}
        actions={
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => navigate("/items")}>
              <ArrowLeft className="mr-2 h-4 w-4" /> Back
            </Button>
            <Button variant="outline" asChild>
              <Link to={`/items/${item.id}/edit`}>
                <Pencil className="mr-2 h-4 w-4" /> Edit
              </Link>
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive">
                  <Trash2 className="mr-2 h-4 w-4" /> Delete
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete this item?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This action cannot be undone. The item record will be
                    removed and an audit entry will be written.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={remove}>
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-lg border border-border bg-card p-5">
            <div className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm sm:grid-cols-3">
              <Field label="Status">
                <StatusBadge status={item.status} />
              </Field>
              <Field label="Quantity">
                <span className="font-mono text-base">{item.quantity}</span>
              </Field>
              <Field label="Serial number">
                {item.serial_number || "—"}
              </Field>
              <Field label="Cupboard">{cupboard?.name ?? "—"}</Field>
              <Field label="Place">{place?.name ?? "—"}</Field>
              <Field label="Updated">
                {format(new Date(item.updated_at), "PP p")}
              </Field>
            </div>
            {item.description && (
              <div className="mt-4 border-t border-border pt-4 text-sm">
                <p className="text-muted-foreground">{item.description}</p>
              </div>
            )}
          </div>

          <div className="rounded-lg border border-border bg-card p-5">
            <h2 className="mb-3 text-sm font-medium">Quantity & status</h2>
            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => adjust(-1)}
                disabled={item.quantity === 0}
              >
                <Minus className="h-4 w-4" />
              </Button>
              <span className="min-w-12 text-center font-mono text-lg">
                {item.quantity}
              </span>
              <Button variant="outline" size="sm" onClick={() => adjust(1)}>
                <Plus className="h-4 w-4" />
              </Button>
              <div className="ml-auto flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Status</span>
                <Select
                  value={item.status}
                  onValueChange={(v) => setStatus(v as ItemStatus)}
                >
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-border bg-card p-5">
            <h2 className="mb-3 text-sm font-medium">Borrow history</h2>
            {borrows.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No borrow records for this item yet.
              </p>
            ) : (
              <ul className="divide-y divide-border text-sm">
                {borrows.map((b) => (
                  <li
                    key={b.id}
                    className="flex items-center justify-between py-2"
                  >
                    <div>
                      <div className="font-medium">{b.borrower_name}</div>
                      <div className="text-xs text-muted-foreground">
                        Qty {b.quantity} ·{" "}
                        {format(new Date(b.borrow_date), "PP")} → due{" "}
                        {format(new Date(b.expected_return_date), "PP")}
                      </div>
                    </div>
                    <StatusBadge status={b.status} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-lg border border-border bg-card p-3">
            {item.image ? (
              <img
                src={item.image}
                alt={item.name}
                className="aspect-square w-full rounded-md object-cover"
              />
            ) : (
              <div className="flex aspect-square items-center justify-center rounded-md bg-muted text-sm text-muted-foreground">
                No image
              </div>
            )}
          </div>
          <Button asChild className="w-full">
            <Link to={`/borrows/new?item=${item.id}`}>Borrow this item</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wide text-muted-foreground">
        {label}
      </div>
      <div className="mt-0.5">{children}</div>
    </div>
  );
}
