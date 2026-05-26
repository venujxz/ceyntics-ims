import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Boxes,
  ClipboardList,
  PackageX,
  Warehouse,
} from "lucide-react";
import type { Borrow, Item } from "@/api/types";
import { itemsApi } from "@/api/items";
import { borrowsApi } from "@/api/borrows";
import { cupboardsApi } from "@/api/cupboards";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

function isOverdue(b: Borrow) {
  return (
    b.status === "Active" && new Date(b.expected_return_date) < new Date()
  );
}

export default function Dashboard() {
  const [items, setItems] = useState<Item[]>([]);
  const [borrows, setBorrows] = useState<Borrow[]>([]);
  const [cupboardCount, setCupboardCount] = useState(0);

  useEffect(() => {
    Promise.all([
      itemsApi.list(),
      borrowsApi.list(),
      cupboardsApi.list(),
    ]).then(([i, b, c]) => {
      setItems(i);
      setBorrows(b);
      setCupboardCount(c.length);
    });
  }, []);

  const totalUnits = items.reduce((sum, it) => sum + it.quantity, 0);
  const lowStock = items.filter((it) => it.quantity <= 2 && it.status !== "Damaged");
  const damagedOrMissing = items.filter(
    (it) => it.status === "Damaged" || it.status === "Missing",
  );
  const activeBorrows = borrows.filter((b) => b.status === "Active");
  const overdue = activeBorrows.filter(isOverdue);

  const stats = [
    {
      label: "Inventory items",
      value: items.length,
      sub: `${totalUnits} units in stock`,
      icon: Boxes,
    },
    {
      label: "Active borrows",
      value: activeBorrows.length,
      sub: `${overdue.length} overdue`,
      icon: ClipboardList,
    },
    {
      label: "Storage locations",
      value: cupboardCount,
      sub: "cupboards configured",
      icon: Warehouse,
    },
    {
      label: "Needs attention",
      value: damagedOrMissing.length,
      sub: "damaged or missing",
      icon: PackageX,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Overview of inventory, storage and borrow activity."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {s.label}
              </CardTitle>
              <s.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold">{s.value}</div>
              <p className="text-xs text-muted-foreground">{s.sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Low stock</CardTitle>
          </CardHeader>
          <CardContent>
            {lowStock.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                All items have healthy stock levels.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {lowStock.slice(0, 6).map((it) => (
                  <li
                    key={it.id}
                    className="flex items-center justify-between py-2 text-sm"
                  >
                    <Link
                      to={`/items/${it.id}`}
                      className="font-medium text-foreground hover:underline"
                    >
                      {it.name}{" "}
                      <span className="text-muted-foreground">({it.code})</span>
                    </Link>
                    <span className="font-mono text-xs text-muted-foreground">
                      qty {it.quantity}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertTriangle className="h-4 w-4 text-warning" /> Overdue borrows
            </CardTitle>
          </CardHeader>
          <CardContent>
            {overdue.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No overdue borrows.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {overdue.slice(0, 6).map((b) => {
                  const it = items.find((i) => i.id === b.item_id);
                  return (
                    <li
                      key={b.id}
                      className="flex items-center justify-between py-2 text-sm"
                    >
                      <span>
                        <span className="font-medium">{b.borrower_name}</span>
                        <span className="text-muted-foreground">
                          {" "}
                          · {it?.name ?? "—"}
                        </span>
                      </span>
                      <StatusBadge status="Overdue" />
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
