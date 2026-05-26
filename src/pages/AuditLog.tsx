import React, { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import type { AuditEntry, User } from "@/api/types";
import { auditApi } from "@/api/audit";
import { usersApi } from "@/api/auth";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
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
import { Search } from "lucide-react";

const ACTIONS = [
  "all",
  "item.created",
  "item.updated",
  "item.deleted",
  "item.quantity_changed",
  "item.status_changed",
  "borrow.created",
  "borrow.returned",
  "user.created",
  "user.updated",
  "cupboard.created",
  "cupboard.updated",
  "cupboard.deleted",
  "place.created",
  "place.updated",
  "place.deleted",
];

function diff(before: unknown, after: unknown) {
  const b = (before ?? {}) as Record<string, unknown>;
  const a = (after ?? {}) as Record<string, unknown>;
  const keys = Array.from(new Set([...Object.keys(b), ...Object.keys(a)]));
  return keys
    .filter((k) => JSON.stringify(b[k]) !== JSON.stringify(a[k]))
    .map((k) => ({ key: k, before: b[k], after: a[k] }));
}

function fmt(v: unknown) {
  if (v === null || v === undefined) return "—";
  if (typeof v === "string") {
    if (v.length > 60) return v.slice(0, 57) + "…";
    return v;
  }
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

export default function AuditLog() {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("all");
  const [actorFilter, setActorFilter] = useState("all");
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([auditApi.list(), usersApi.list()]).then(([e, u]) => {
      setEntries(e);
      setUsers(u);
    });
  }, []);

  const filtered = useMemo(() => {
    return entries.filter((e) => {
      if (actionFilter !== "all" && e.action !== actionFilter) return false;
      if (actorFilter !== "all" && e.actor_user_id !== actorFilter) return false;
      if (search) {
        const hay = `${e.action} ${e.entity_type} ${e.entity_id} ${e.actor_name}`.toLowerCase();
        if (!hay.includes(search.toLowerCase())) return false;
      }
      return true;
    });
  }, [entries, actionFilter, actorFilter, search]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit log"
        description="Every mutation is recorded with actor, timestamp and before → after diff."
      />

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search actions, entity ids, actors…"
            className="pl-9"
          />
        </div>
        <Select value={actionFilter} onValueChange={setActionFilter}>
          <SelectTrigger className="sm:w-56">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ACTIONS.map((a) => (
              <SelectItem key={a} value={a}>
                {a === "all" ? "All actions" : a}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={actorFilter} onValueChange={setActorFilter}>
          <SelectTrigger className="sm:w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All actors</SelectItem>
            {users.map((u) => (
              <SelectItem key={u.id} value={u.id}>
                {u.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No audit entries"
          description="Mutations across the app will appear here."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-44">When</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Entity</TableHead>
                <TableHead className="w-20" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((e) => {
                const open = expanded === e.id;
                const changes = diff(e.before, e.after);
                return (
                  // React.Fragment (not shorthand <>) so we can attach the key.
                  // Shorthand <> can't take a key prop, which causes rendering
                  // bugs when expand/collapse rows are toggled.
                  <React.Fragment key={e.id}>
                    <TableRow
                      className="cursor-pointer"
                      onClick={() => setExpanded(open ? null : e.id)}
                    >
                      <TableCell className="text-xs text-muted-foreground">
                        {format(new Date(e.created_at), "PP p")}
                      </TableCell>
                      <TableCell className="text-sm">{e.actor_name}</TableCell>
                      <TableCell>
                        <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
                          {e.action}
                        </code>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {e.entity_type} · {e.entity_id.slice(0, 8)}
                      </TableCell>
                      <TableCell className="text-right text-xs text-primary">
                        {open ? "Hide" : "Diff"}
                      </TableCell>
                    </TableRow>
                    {open && (
                      <TableRow className="bg-muted/30">
                        <TableCell colSpan={5} className="p-4">
                          {changes.length === 0 ? (
                            <p className="text-xs text-muted-foreground">
                              No field-level changes recorded.
                            </p>
                          ) : (
                            <div className="overflow-hidden rounded-md border border-border bg-card">
                              <table className="w-full text-xs">
                                <thead className="bg-muted/50 text-muted-foreground">
                                  <tr>
                                    <th className="px-3 py-2 text-left font-medium">
                                      Field
                                    </th>
                                    <th className="px-3 py-2 text-left font-medium">
                                      Previous
                                    </th>
                                    <th className="px-3 py-2 text-left font-medium">
                                      New
                                    </th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {changes.map((c) => (
                                    <tr
                                      key={c.key}
                                      className="border-t border-border"
                                    >
                                      <td className="px-3 py-2 font-mono">
                                        {c.key}
                                      </td>
                                      <td className="px-3 py-2 font-mono text-destructive">
                                        {fmt(c.before)}
                                      </td>
                                      <td className="px-3 py-2 font-mono text-success">
                                        {fmt(c.after)}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    )}
                  </React.Fragment>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
