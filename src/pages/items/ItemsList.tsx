import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Search } from "lucide-react";
import type { Item, ItemStatus } from "@/api/types";
import { itemsApi } from "@/api/items";
import { cupboardsApi, placesApi } from "@/api/cupboards";
import type { Cupboard, Place } from "@/api/types";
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

const STATUSES: (ItemStatus | "all")[] = [
  "all",
  "In-Store",
  "Borrowed",
  "Damaged",
  "Missing",
];

export default function ItemsList() {
  const [items, setItems] = useState<Item[]>([]);
  const [cupboards, setCupboards] = useState<Cupboard[]>([]);
  const [places, setPlaces] = useState<Place[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [cupboardFilter, setCupboardFilter] = useState<string>("all");

  useEffect(() => {
    Promise.all([
      itemsApi.list(),
      cupboardsApi.list(),
      placesApi.listAll(),
    ]).then(([i, c, p]) => {
      setItems(i);
      setCupboards(c);
      setPlaces(p);
    });
  }, []);

  const placeMap = new Map(places.map((p) => [p.id, p]));
  const cupboardMap = new Map(cupboards.map((c) => [c.id, c]));

  const filtered = items.filter((it) => {
    if (statusFilter !== "all" && it.status !== statusFilter) return false;
    if (cupboardFilter !== "all") {
      const place = placeMap.get(it.place_id);
      if (!place || place.cupboard_id !== cupboardFilter) return false;
    }
    if (search) {
      const q = search.toLowerCase();
      const hay = `${it.name} ${it.code} ${it.serial_number ?? ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory"
        description="All tools, products and electronic components."
        actions={
          <Button asChild>
            <Link to="/items/new">
              <Plus className="mr-2 h-4 w-4" /> New item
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
            placeholder="Search by name, code or serial…"
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="sm:w-44">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            {STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {s === "all" ? "All statuses" : s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={cupboardFilter} onValueChange={setCupboardFilter}>
          <SelectTrigger className="sm:w-56">
            <SelectValue placeholder="Cupboard" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All cupboards</SelectItem>
            {cupboards.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No items match"
          description="Try adjusting your filters or add a new item."
          action={
            <Button asChild>
              <Link to="/items/new">
                <Plus className="mr-2 h-4 w-4" /> New item
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead>Code</TableHead>
                <TableHead>Location</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((it) => {
                const place = placeMap.get(it.place_id);
                const cup = place ? cupboardMap.get(place.cupboard_id) : null;
                return (
                  <TableRow key={it.id} className="cursor-pointer">
                    <TableCell className="font-medium">
                      <Link
                        to={`/items/${it.id}`}
                        className="hover:underline"
                      >
                        {it.name}
                      </Link>
                      {it.serial_number && (
                        <div className="text-xs text-muted-foreground">
                          SN: {it.serial_number}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {it.code}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {cup?.name ?? "—"} / {place?.name ?? "—"}
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      {it.quantity}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={it.status} />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
