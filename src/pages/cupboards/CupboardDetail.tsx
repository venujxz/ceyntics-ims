import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Pencil, Plus, Trash2 } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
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

const placeSchema = z.object({
  name: z.string().trim().min(1, "Required").max(80),
  description: z.string().trim().max(300).optional().or(z.literal("")),
});
type PlaceForm = z.infer<typeof placeSchema>;

export default function CupboardDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const isAdmin = hasRole("Admin");

  const [cupboard, setCupboard] = useState<Cupboard | null>(null);
  const [places, setPlaces] = useState<Place[]>([]);
  const [itemCounts, setItemCounts] = useState<Record<string, number>>({});

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Place | null>(null);

  const form = useForm<PlaceForm>({
    resolver: zodResolver(placeSchema),
    defaultValues: { name: "", description: "" },
  });

  const load = async () => {
    if (!id) return;
    const c = await cupboardsApi.get(id);
    setCupboard(c);
    const ps = await placesApi.listByCupboard(id);
    setPlaces(ps);
    const items = await itemsApi.list();
    const counts: Record<string, number> = {};
    for (const it of items) {
      counts[it.place_id] = (counts[it.place_id] ?? 0) + 1;
    }
    setItemCounts(counts);
  };

  useEffect(() => {
    load().catch((e) => toast.error(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (!cupboard) return <div className="text-muted-foreground">Loading…</div>;

  const openCreate = () => {
    setEditing(null);
    form.reset({ name: "", description: "" });
    setOpen(true);
  };
  const openEdit = (p: Place) => {
    setEditing(p);
    form.reset({ name: p.name, description: p.description ?? "" });
    setOpen(true);
  };

  const onSubmit = async (v: PlaceForm) => {
    try {
      if (editing) {
        await placesApi.update(editing.id, {
          name: v.name,
          description: v.description || null,
        });
        toast.success("Place updated");
      } else {
        await placesApi.create({
          cupboard_id: cupboard.id,
          name: v.name,
          description: v.description || undefined,
        });
        toast.success("Place added");
      }
      setOpen(false);
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Save failed");
    }
  };

  const remove = async (p: Place) => {
    try {
      await placesApi.remove(p.id);
      toast.success("Place deleted");
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Delete failed");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={cupboard.name}
        description={cupboard.location ?? "No location set"}
        actions={
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => navigate("/cupboards")}>
              <ArrowLeft className="mr-2 h-4 w-4" /> Back
            </Button>
            {isAdmin && (
              <Button onClick={openCreate}>
                <Plus className="mr-2 h-4 w-4" /> Add place
              </Button>
            )}
          </div>
        }
      />

      {places.length === 0 ? (
        <EmptyState
          title="No places yet"
          description="Add a place inside this cupboard (e.g. shelf, drawer, bin)."
          action={
            isAdmin && (
              <Button onClick={openCreate}>
                <Plus className="mr-2 h-4 w-4" /> Add place
              </Button>
            )
          }
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Place</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="text-right">Items</TableHead>
                {isAdmin && <TableHead className="w-32" />}
              </TableRow>
            </TableHeader>
            <TableBody>
              {places.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">{p.name}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {p.description ?? "—"}
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    {itemCounts[p.id] ?? 0}
                  </TableCell>
                  {isAdmin && (
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => openEdit(p)}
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
                                Delete this place?
                              </AlertDialogTitle>
                              <AlertDialogDescription>
                                Blocked if it still contains items.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => remove(p)}>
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
              {editing ? "Edit place" : "Add place"}
            </DialogTitle>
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
              <Label>Description (optional)</Label>
              <Textarea rows={3} {...form.register("description")} />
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
                {editing ? "Save changes" : "Add"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
