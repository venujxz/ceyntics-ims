import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/auth/AuthContext";
import { ArrowLeft } from "lucide-react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { format } from "date-fns";
import type { Item, User } from "@/api/types";
import { itemsApi } from "@/api/items";
import { borrowsApi } from "@/api/borrows";
import { usersApi } from "@/api/auth";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  RadioGroup,
  RadioGroupItem,
} from "@/components/ui/radio-group";

const schema = z
  .object({
    item_id: z.string().min(1, "Pick an item"),
    borrower_kind: z.enum(["internal", "external"]),
    borrower_user_id: z.string().optional().or(z.literal("")),
    borrower_name: z.string().trim().min(1, "Required").max(120),
    borrower_contact: z.string().trim().max(120).optional().or(z.literal("")),
    quantity: z.coerce.number().int().min(1, "At least 1"),
    borrow_date: z.string().min(1),
    expected_return_date: z.string().min(1),
  })
  .refine(
    (v) => new Date(v.expected_return_date) >= new Date(v.borrow_date),
    { message: "Return date must be on or after borrow date", path: ["expected_return_date"] },
  );

type FormValues = z.infer<typeof schema>;

export default function NewBorrow() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { hasRole } = useAuth();
  const isAdmin = hasRole("Admin");
  const presetItem = params.get("item") ?? "";

  const [items, setItems] = useState<Item[]>([]);
  const [users, setUsers] = useState<User[]>([]);

  const today = format(new Date(), "yyyy-MM-dd");
  const due = format(
    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    "yyyy-MM-dd",
  );

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      item_id: presetItem,
      borrower_kind: "external",
      borrower_user_id: "",
      borrower_name: "",
      borrower_contact: "",
      quantity: 1,
      borrow_date: today,
      expected_return_date: due,
    },
  });

  useEffect(() => {
    // Load items independently so a 403 on the users endpoint (Staff role)
    // does not break the item list. GET /users is Admin-only.
    itemsApi.list().then(setItems).catch(console.error);
    if (isAdmin) {
      usersApi.list().then(setUsers).catch(console.error);
    }
  }, [isAdmin]);

  const itemId = form.watch("item_id");
  const kind = form.watch("borrower_kind");
  const selectedItem = useMemo(
    () => items.find((i) => i.id === itemId),
    [items, itemId],
  );

  const onSubmit = async (v: FormValues) => {
    let borrowerName = v.borrower_name;
    let borrowerContact = v.borrower_contact || null;
    let borrowerUserId: string | null = null;

    if (v.borrower_kind === "internal") {
      const u = users.find((x) => x.id === v.borrower_user_id);
      if (!u) {
        toast.error("Select a staff member");
        return;
      }
      borrowerUserId = u.id;
      borrowerName = u.name;
      borrowerContact = u.email;
    }

    try {
      await borrowsApi.create({
        item_id: v.item_id,
        borrower_kind: v.borrower_kind,
        borrower_user_id: borrowerUserId,
        borrower_name: borrowerName,
        borrower_contact: borrowerContact,
        quantity: v.quantity,
        borrow_date: v.borrow_date,
        expected_return_date: v.expected_return_date,
      });
      toast.success("Borrow recorded");
      navigate("/borrows");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="New borrow"
        description="Lend an item to a staff member or third party."
        actions={
          <Button variant="outline" onClick={() => navigate(-1)}>
            <ArrowLeft className="mr-2 h-4 w-4" /> Back
          </Button>
        }
      />

      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="grid grid-cols-1 gap-6 lg:grid-cols-3"
      >
        <div className="space-y-4 lg:col-span-2">
          <div className="rounded-lg border border-border bg-card p-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Item</Label>
                <Select
                  value={form.watch("item_id")}
                  onValueChange={(v) => form.setValue("item_id", v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Pick an item…" />
                  </SelectTrigger>
                  <SelectContent>
                    {items.map((it) => (
                      <SelectItem
                        key={it.id}
                        value={it.id}
                        // Mirrors the backend guard: only In-Store and Borrowed
                        // items are borrowable; Damaged/Missing are rejected by the API.
                        disabled={
                          it.quantity === 0 ||
                          (it.status !== "In-Store" && it.status !== "Borrowed")
                        }
                      >
                        {it.name} ({it.code})
                        {it.status === "Damaged" || it.status === "Missing"
                          ? ` · ${it.status}`
                          : ` · ${it.quantity} avail`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {form.formState.errors.item_id && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.item_id.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>Quantity</Label>
                <Input
                  type="number"
                  min={1}
                  max={selectedItem?.quantity ?? 1}
                  {...form.register("quantity")}
                />
                {selectedItem && (
                  <p className="text-xs text-muted-foreground">
                    {selectedItem.quantity} available in stock
                  </p>
                )}
                {form.formState.errors.quantity && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.quantity.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>Borrow date</Label>
                <Input type="date" {...form.register("borrow_date")} />
              </div>
              <div className="space-y-1.5">
                <Label>Expected return date</Label>
                <Input
                  type="date"
                  {...form.register("expected_return_date")}
                />
                {form.formState.errors.expected_return_date && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.expected_return_date.message}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-border bg-card p-5">
            <Label className="mb-3 block">Borrower</Label>
            <RadioGroup
              value={kind}
              onValueChange={(v) =>
                form.setValue("borrower_kind", v as "internal" | "external")
              }
              className="mb-4 flex gap-4"
            >
              <label className="flex items-center gap-2 text-sm">
                <RadioGroupItem value="external" id="ext" /> External party
              </label>
              <label className="flex items-center gap-2 text-sm">
                <RadioGroupItem value="internal" id="int" /> Internal staff
              </label>
            </RadioGroup>

            {kind === "external" ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Borrower name</Label>
                  <Input {...form.register("borrower_name")} />
                  {form.formState.errors.borrower_name && (
                    <p className="text-xs text-destructive">
                      {form.formState.errors.borrower_name.message}
                    </p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label>Contact (phone or email)</Label>
                  <Input {...form.register("borrower_contact")} />
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label>Staff member</Label>
                <Select
                  value={form.watch("borrower_user_id") ?? ""}
                  onValueChange={(v) => {
                    form.setValue("borrower_user_id", v);
                    const u = users.find((x) => x.id === v);
                    if (u) form.setValue("borrower_name", u.name);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Pick a staff user…" />
                  </SelectTrigger>
                  <SelectContent>
                    {users
                      .filter((u) => u.active)
                      .map((u) => (
                        <SelectItem key={u.id} value={u.id}>
                          {u.name} · {u.email}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <Button type="submit" className="w-full">
            Create borrow
          </Button>
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={() => navigate(-1)}
          >
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}
