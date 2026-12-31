"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Building2, Loader2, Pencil, Plus, RotateCcw, Trash2, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import Reveal from "@/components/shared/Reveal";
import { useAdminDepartments, useCreateAdminDepartment, useDeleteAdminDepartment, useUpdateAdminDepartment } from "@/hooks/useAdmin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const schema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100, "Name must be 100 characters or fewer"),
  description: z.string().trim().max(500, "Description must be 500 characters or fewer").optional().or(z.literal("")),
});

export default function AdminDepartmentsPage() {
  const { data, isLoading, isError, error, refetch } = useAdminDepartments();
  const createDept = useCreateAdminDepartment();
  const updateDept = useUpdateAdminDepartment();
  const deleteDept = useDeleteAdminDepartment();

  const [dialogState, setDialogState] = useState(null); // {mode:'create'} | {mode:'edit', dept}
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: "", description: "" },
  });

  useEffect(() => {
    if (dialogState?.mode === "edit" && dialogState.dept) {
      reset({ name: dialogState.dept.name || "", description: dialogState.dept.description || "" });
    } else if (dialogState?.mode === "create") {
      reset({ name: "", description: "" });
    }
  }, [dialogState, reset]);

  const departments = data?.data || [];

  const onSubmit = async (values) => {
    const payload = { name: values.name.trim(), description: values.description?.trim() || null };
    try {
      if (dialogState?.mode === "edit") {
        await updateDept.mutateAsync({ id: dialogState.dept.id, ...payload });
        toast.success("Department updated");
      } else {
        await createDept.mutateAsync(payload);
        toast.success("Department created");
      }
      setDialogState(null);
    } catch (err) {
      const status = err?.response?.status;
      const msg = err?.response?.data?.message || (status === 409 ? "A department with this slug already exists." : "Could not save department. Please try again.");
      toast.error(msg);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteDept.mutateAsync({ id: deleteTarget.id });
      toast.success("Department deleted");
      setDeleteTarget(null);
    } catch (err) {
      const status = err?.response?.status;
      const msg = status === 409
        ? "This department is referenced by doctors and cannot be deleted."
        : status === 404
          ? "Department not found."
          : err?.response?.data?.message || "Could not delete department. Please try again.";
      toast.error(msg);
      if (status === 404) setDeleteTarget(null);
    }
  };

  const saving = createDept.isPending || updateDept.isPending;

  return (
    <div>
      <Reveal>
        <p className="text-sm font-semibold tracking-widest text-primary uppercase">Admin dashboard</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">Department management</h1>
        <p className="mt-2 max-w-2xl text-base text-muted-foreground">
          Create and manage the departments available to doctors.
        </p>
      </Reveal>

      <div className="mt-6 flex justify-end">
        <Button type="button" onClick={() => setDialogState({ mode: "create" })} disabled={saving}>
          <Plus className="size-4" aria-hidden="true" />
          New department
        </Button>
      </div>

      {isError ? (
        <div role="alert" className="mt-6 rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center">
          <TriangleAlert className="mx-auto size-10 text-destructive" aria-hidden="true" />
          <h2 className="mt-4 font-semibold">Could not load departments</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            {error?.response?.data?.message || "We could not load departments right now. Please try again."}
          </p>
          <Button variant="outline" className="mt-5" onClick={() => refetch()}>
            <RotateCcw className="size-4" aria-hidden="true" />
            Retry
          </Button>
        </div>
      ) : isLoading ? (
        <div className="mt-6 space-y-3" aria-busy="true">
          <span className="sr-only">Loading departments…</span>
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-2xl" />
          ))}
        </div>
      ) : departments.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed bg-card p-10 text-center">
          <h2 className="font-semibold">No departments yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">Create your first department to get started.</p>
        </div>
      ) : (
        <div className="mt-6 rounded-2xl border bg-card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/40">
              <tr>
                <th className="text-left px-4 py-3 font-semibold">Name</th>
                <th className="text-left px-4 py-3 font-semibold">Slug</th>
                <th className="text-left px-4 py-3 font-semibold hidden md:table-cell">Description</th>
                <th className="text-left px-4 py-3 font-semibold">Doctors</th>
                <th className="text-right px-4 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {departments.map((d) => (
                <tr key={d.id} className="border-b last:border-0">
                  <td className="px-4 py-3 font-medium">{d.name}</td>
                  <td className="px-4 py-3 text-muted-foreground">{d.slug}</td>
                  <td className="px-4 py-3 text-muted-foreground hidden md:table-cell">{d.description || "—"}</td>
                  <td className="px-4 py-3">
                    <Badge variant="secondary">{d.doctorCount ?? 0}</Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <Button type="button" variant="outline" size="sm" disabled={saving || deleteDept.isPending} onClick={() => setDialogState({ mode: "edit", dept: d })}>
                        <Pencil className="size-4" aria-hidden="true" />
                      </Button>
                      <Button type="button" variant="outline" size="sm" className="border-destructive/40 text-destructive hover:bg-destructive/10" disabled={saving || deleteDept.isPending} onClick={() => setDeleteTarget(d)}>
                        <Trash2 className="size-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={Boolean(dialogState)} onOpenChange={(open) => { if (!open && !saving) setDialogState(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{dialogState?.mode === "edit" ? "Edit department" : "Create department"}</DialogTitle>
            <DialogDescription>
              {dialogState?.mode === "edit"
                ? "Update the department name and description. The slug cannot be changed."
                : "Add a new department. The slug is generated from the name."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-4 space-y-4">
            <div>
              <Label htmlFor="dept-name">Name *</Label>
              <Input id="dept-name" maxLength={100} disabled={saving} {...register("name")} />
              {errors.name ? <p role="alert" className="mt-1.5 text-sm text-destructive">{errors.name.message}</p> : null}
            </div>
            <div>
              <Label htmlFor="dept-description">Description</Label>
              <Textarea id="dept-description" rows={3} maxLength={500} disabled={saving} {...register("description")} />
              {errors.description ? <p role="alert" className="mt-1.5 text-sm text-destructive">{errors.description.message}</p> : null}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" disabled={saving} onClick={() => setDialogState(null)}>Cancel</Button>
              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Building2 className="size-4" aria-hidden="true" />}
                {saving ? "Saving…" : dialogState?.mode === "edit" ? "Save changes" : "Create department"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => { if (!open && !deleteDept.isPending) setDeleteTarget(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete department?</DialogTitle>
            <DialogDescription>
              {deleteTarget ? `"${deleteTarget.name}" will be permanently removed. Departments referenced by doctors cannot be deleted.` : ""}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={deleteDept.isPending} onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button type="button" variant="destructive" disabled={deleteDept.isPending} onClick={handleDelete}>
              {deleteDept.isPending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Trash2 className="size-4" aria-hidden="true" />}
              {deleteDept.isPending ? "Deleting…" : "Delete department"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
