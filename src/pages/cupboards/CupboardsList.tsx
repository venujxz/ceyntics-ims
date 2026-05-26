import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import type { Cupboard, Place } from "@/api/types";
import { cupboardsApi, placesApi } from "@/api/cupboards";
import { itemsApi } from "@/api/items";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAuth } from "@/auth/AuthContext";

const schema = z.object({
  name: z.string().trim().min(1, "Required").max(80),
  location: z.string().trim().max(120).optional().or(z.literal("")),
});
type FormValues = z.infer<typeof schema>;

export default function CupboardsList() {
  const { hasRole } = useAuth();
  const isAdmin = hasRole("Admin");
  const [cupboards, setCupboards] = useState<Cupboard[]>([]);
  const [places, setPlaces] = useState<Place[]>([]);
  const [items, setItems] = useState<{ place_id: string }[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Cupboard | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", location: "" },
  });

  const load = async () => {
    const [c, p, it] = await Promise.all([
      cupboardsApi.list(),
      placesApi.listAll(),
      itemsApi.list(),
    ]);
    setCupboards(c);
    setPlaces(p);
    setItems(it);
  };
  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    form.reset({ name: "", location: "" });
    setOpen(true);
  };
  const openEdit = (c: Cupboard) => {
    setEditing(c);
    form.reset({ name: c.name, location: c.location ?? "" });
    setOpen(true);
  };

  const onSubmit = async (v: FormValues) => {
    try {
      if (editing) {
        await cupboardsApi.update(editing.id, {
          name: v.name,
          location: v.location || null,
        });
        toast.success("Cupboard updated");
      } else {
        await cupboardsApi.create({
          name: v.name,
          location: v.location || undefined,
        });
        toast.success("Cupboard created");
      }
      setOpen(false);
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Save failed");
    }
  };

  const remove = async (c: Cupboard) => {
    try {
      await cupboardsApi.remove(c.id);
      toast.success("Cupboard deleted");
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Delete failed");
    }
  };

  const placeCount = (id: string) =>
    places.filter((p) => p.cupboard_id === id).length;
  const itemCount = (id: string) => {
    const ps = new Set(
      places.filter((p) => p.cupboard_id === id).map((p) => p.id),
    );
    return items.filter((it) => ps.has(it.place_id)).length;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cupboards"
        description="Top-level storage units. Each cupboard contains one or more places."
        actions={
          isAdmin && (
            <Button onClick={openCreate}>
              <Plus className="mr-2 h-4 w-4" /> New cupboard
            </Button>
          )
        }
      />

      {cupboards.length === 0 ? (
        <EmptyState
          title="No cupboards yet"
          description="Create your first cupboard to start organizing storage places."
          action={
            isAdmin && (
              <Button onClick={openCreate}>
                <Plus className="mr-2 h-4 w-4" /> New cupboard
              </Button>
            )
          }
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Location</TableHead>
                <TableHead className="text-right">Places</TableHead>
                <TableHead className="text-right">Items</TableHead>
                {isAdmin && <TableHead className="w-32" />}
              </TableRow>
            </TableHeader>
            <TableBody>
              {cupboards.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-medium">
                    <Link
                      to={`/cupboards/${c.id}`}
                      className="hover:underline"
                    >
                      {c.name}
                    </Link>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {c.location ?? "—"}
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    {placeCount(c.id)}
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    {itemCount(c.id)}
                  </TableCell>
                  {isAdmin && (
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => openEdit(c)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button size="icon" variant="ghost">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>
                                Delete this cupboard?
                              </AlertDialogTitle>
                              <AlertDialogDescription>
                                Deletes the cupboard and all its places. Blocked
                                if any items are still stored inside.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => remove(c)}>
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit cupboard" : "New cupboard"}
            </DialogTitle>
            <DialogDescription>
              Cupboards group physical storage places together.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
            <div className="space-y-1.5">
              <Label>Name</Label>
              <Input {...form.register("name")} autoFocus />
              {form.formState.errors.name && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.name.message}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label>Location (optional)</Label>
              <Input {...form.register("location")} />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">
                {editing ? "Save changes" : "Create"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
