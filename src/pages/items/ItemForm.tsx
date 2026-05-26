import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { ArrowLeft, ImagePlus, X } from "lucide-react";
import type { Cupboard, Item, ItemStatus, Place } from "@/api/types";
import { itemsApi, type ItemInput } from "@/api/items";
import { cupboardsApi, placesApi } from "@/api/cupboards";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const STATUSES: ItemStatus[] = ["In-Store", "Borrowed", "Damaged", "Missing"];

const schema = z.object({
  name: z.string().trim().min(1, "Name required").max(120),
  code: z
    .string()
    .trim()
    .min(1, "Code required")
    .max(60)
    .regex(/^[\w\-./]+$/i, "Letters, numbers and -._/ only"),
  quantity: z.coerce.number().int("Whole number").min(0, "Cannot be negative"),
  serial_number: z.string().trim().max(120).optional().or(z.literal("")),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  place_id: z.string().min(1, "Select a place"),
  status: z.enum(["In-Store", "Borrowed", "Damaged", "Missing"]),
  image: z.string().optional().or(z.literal("")),
});

type FormValues = z.infer<typeof schema>;

async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

export default function ItemForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const [cupboards, setCupboards] = useState<Cupboard[]>([]);
  const [places, setPlaces] = useState<Place[]>([]);
  const [item, setItem] = useState<Item | null>(null);
  const [loading, setLoading] = useState(true);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      code: "",
      quantity: 0,
      serial_number: "",
      description: "",
      place_id: "",
      status: "In-Store",
      image: "",
    },
  });

  useEffect(() => {
    Promise.all([cupboardsApi.list(), placesApi.listAll()]).then(([c, p]) => {
      setCupboards(c);
      setPlaces(p);
    });
  }, []);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }
    itemsApi
      .get(id)
      .then((it) => {
        setItem(it);
        form.reset({
          name: it.name,
          code: it.code,
          quantity: it.quantity,
          serial_number: it.serial_number ?? "",
          description: it.description ?? "",
          place_id: it.place_id,
          status: it.status,
          image: it.image ?? "",
        });
      })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, [id, form]);

  const placesByCupboard = useMemo(() => {
    const map = new Map<string, Place[]>();
    for (const p of places) {
      const arr = map.get(p.cupboard_id) ?? [];
      arr.push(p);
      map.set(p.cupboard_id, arr);
    }
    return map;
  }, [places]);

  const onSubmit = async (values: FormValues) => {
    const payload: ItemInput = {
      name: values.name,
      code: values.code,
      quantity: values.quantity,
      serial_number: values.serial_number || null,
      description: values.description || null,
      place_id: values.place_id,
      status: values.status,
      image: values.image || null,
    };
    try {
      if (editing && item) {
        await itemsApi.update(item.id, payload);
        toast.success("Item updated");
      } else {
        const created = await itemsApi.create(payload);
        toast.success("Item created");
        navigate(`/items/${created.id}`, { replace: true });
        return;
      }
      navigate(`/items/${item!.id}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Save failed");
    }
  };

  if (loading) return <div className="text-muted-foreground">Loading…</div>;

  const imageValue = form.watch("image");

  return (
    <div className="space-y-6">
      <PageHeader
        title={editing ? "Edit item" : "New item"}
        description={
          editing ? "Update inventory record details." : "Add an item to inventory."
        }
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
                <Label>Name</Label>
                <Input {...form.register("name")} />
                {form.formState.errors.name && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.name.message}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label>Code (unique)</Label>
                <Input {...form.register("code")} className="font-mono" />
                {form.formState.errors.code && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.code.message}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label>Serial number (optional)</Label>
                <Input {...form.register("serial_number")} />
              </div>
              <div className="space-y-1.5">
                <Label>Quantity</Label>
                <Input
                  type="number"
                  min={0}
                  {...form.register("quantity")}
                />
                {form.formState.errors.quantity && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.quantity.message}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select
                  value={form.watch("status")}
                  onValueChange={(v) =>
                    form.setValue("status", v as ItemStatus)
                  }
                >
                  <SelectTrigger>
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
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Stored place</Label>
                <Select
                  value={form.watch("place_id")}
                  onValueChange={(v) => form.setValue("place_id", v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a place…" />
                  </SelectTrigger>
                  <SelectContent>
                    {cupboards.map((c) => {
                      const ps = placesByCupboard.get(c.id) ?? [];
                      if (ps.length === 0) return null;
                      return (
                        <div key={c.id}>
                          <div className="px-2 py-1 text-xs font-medium text-muted-foreground">
                            {c.name}
                          </div>
                          {ps.map((p) => (
                            <SelectItem key={p.id} value={p.id}>
                              {p.name}
                            </SelectItem>
                          ))}
                        </div>
                      );
                    })}
                  </SelectContent>
                </Select>
                {form.formState.errors.place_id && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.place_id.message}
                  </p>
                )}
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Description</Label>
                <Textarea rows={4} {...form.register("description")} />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-lg border border-border bg-card p-5">
            <Label className="mb-2 block">Image</Label>
            {imageValue ? (
              <div className="relative">
                <img
                  src={imageValue}
                  alt="Item preview"
                  className="aspect-square w-full rounded-md border border-border object-cover"
                />
                <Button
                  type="button"
                  size="icon"
                  variant="secondary"
                  className="absolute right-2 top-2"
                  onClick={() => form.setValue("image", "")}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <label className="flex aspect-square cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-border bg-muted/30 text-sm text-muted-foreground hover:bg-muted/50">
                <ImagePlus className="mb-2 h-6 w-6" />
                Click to upload
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    if (f.size > 2 * 1024 * 1024) {
                      toast.error("Image must be under 2 MB");
                      return;
                    }
                    const dataUrl = await fileToDataUrl(f);
                    form.setValue("image", dataUrl);
                  }}
                />
              </label>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {editing ? "Save changes" : "Create item"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate(-1)}
            >
              Cancel
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
