'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Sliders, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ColumnDef, DataTable } from '@/components/data-table/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { PageTransition } from '@/components/motion/primitives';
import { ActionMenu } from '@/components/ui/action-menu';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Drawer } from '@/components/ui/drawer';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { ApiClientError } from '@/core/api/http-client';
import { useAuth } from '@/core/auth/auth.provider';
import { Can } from '@/core/auth/can.component';
import { roleLabel } from '@/core/utils/modules';
import { rolesService } from '@/features/roles/roles.service';
import {
  PermissionOverride,
  UserRecord,
  usersService,
} from '@/features/users/users.service';

export default function UsersPage() {
  const { isSuperAdmin, user, can } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [overrideUser, setOverrideUser] = useState<UserRecord | null>(null);
  const [editUser, setEditUser] = useState<UserRecord | null>(null);
  const [deleteUser, setDeleteUser] = useState<UserRecord | null>(null);
  const [overrides, setOverrides] = useState<PermissionOverride[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ fullName: '', phone: '', roleId: '' });
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    roleId: '',
  });

  useEffect(() => {
    if (isSuperAdmin) router.replace('/dashboard');
  }, [isSuperAdmin, router]);

  const usersQuery = useQuery({
    queryKey: ['users', page, search],
    queryFn: () => usersService.list({ page, limit: 10, search }),
    enabled: !isSuperAdmin,
  });

  const rolesQuery = useQuery({
    queryKey: ['roles', 'list'],
    queryFn: () => rolesService.list(),
    enabled: !isSuperAdmin,
  });

  const schemaQuery = useQuery({
    queryKey: ['access-control-schema'],
    queryFn: () => rolesService.getSchema(),
    enabled: !isSuperAdmin,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      usersService.create({
        fullName: form.fullName,
        email: form.email,
        phone: form.phone || undefined,
        password: form.password,
        roleId: form.roleId,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setCreateOpen(false);
      setError(null);
      setForm({ fullName: '', email: '', phone: '', password: '', roleId: '' });
    },
    onError: (err) => {
      setError(err instanceof ApiClientError ? err.message : 'Failed to create staff');
    },
  });

  const saveOverridesMutation = useMutation({
    mutationFn: () => usersService.updatePermissions(overrideUser!._id, overrides),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setOverrideUser(null);
    },
  });

  const updateMutation = useMutation({
    mutationFn: () =>
      usersService.update(editUser!._id, {
        fullName: editForm.fullName,
        phone: editForm.phone,
        roleId: editForm.roleId,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setEditUser(null);
      setEditError(null);
    },
    onError: (err) => {
      setEditError(err instanceof ApiClientError ? err.message : 'Failed to update staff');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => usersService.remove(deleteUser!._id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setDeleteUser(null);
    },
  });

  if (isSuperAdmin) return null;

  const columns: ColumnDef<UserRecord>[] = [
    {
      key: 'user',
      header: 'Staff member',
      render: (row) => (
        <div>
          <p className="font-medium">{row.fullName}</p>
          <p className="text-xs text-[var(--text-muted)]">{row.email}</p>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      render: (row) => <Badge tone="amber">{roleLabel(row.roleCode)}</Badge>,
    },
    {
      key: 'overrides',
      header: 'Custom access',
      render: (row) => <Badge tone="stone">{row.permissionOverrides?.length ?? 0} rules</Badge>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge tone={row.status === 'ACTIVE' ? 'emerald' : 'danger'}>{row.status}</Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (row) => (
        <ActionMenu
          items={[
            {
              key: 'edit',
              label: 'Edit',
              icon: <Pencil className="h-3.5 w-3.5" />,
              hidden: !can('manage_users', 'edit'),
              onClick: () => {
                setEditError(null);
                setEditForm({
                  fullName: row.fullName,
                  phone: row.phone ?? '',
                  roleId: row.roleId,
                });
                setEditUser(row);
              },
            },
            {
              key: 'access',
              label: 'Access',
              icon: <Sliders className="h-3.5 w-3.5" />,
              hidden: !can('manage_users', 'edit'),
              onClick: () => {
                setOverrideUser(row);
                setOverrides(row.permissionOverrides ?? []);
              },
            },
            {
              key: 'delete',
              label: 'Delete',
              icon: <Trash2 className="h-3.5 w-3.5" />,
              tone: 'danger',
              hidden: !can('manage_users', 'delete'),
              disabled: row._id === user?.id,
              onClick: () => setDeleteUser(row),
            },
          ]}
        />
      ),
    },
  ];

  return (
    <PageTransition>
      <div className="space-y-6">
        <PageHeader
          eyebrow={user?.agency?.agencyName ?? 'Workspace'}
          title="Team"
          description="Create staff logins with email and password, assign a role, and fine-tune access for one person when needed."
          actions={
            <Can module="manage_users" action="add">
              <Button onClick={() => setCreateOpen(true)}>
                <Plus className="h-4 w-4" /> Add staff
              </Button>
            </Can>
          }
        />

        <DataTable
          columns={columns}
          data={usersQuery.data?.items ?? []}
          rowKey={(r) => r._id}
          isLoading={usersQuery.isLoading}
          search={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          searchPlaceholder="Search name or email..."
          emptyMessage="No staff yet. Add the first team member."
          page={page}
          totalPages={usersQuery.data?.meta.totalPages ?? 1}
          onPageChange={setPage}
        />

        <Drawer
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          title="Add staff member"
          subtitle="They will sign in with this email and password"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createMutation.mutate();
            }}
            className="space-y-4"
          >
            {error && (
              <div className="rounded-xl bg-[var(--danger-soft)] px-3.5 py-2.5 text-xs text-[var(--danger)]">
                {error}
              </div>
            )}
            <Input label="Full name *" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
            <Input label="Login email *" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <Input label="Password *" type="password" minLength={8} required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            <Select label="Role *" required value={form.roleId} onChange={(e) => setForm({ ...form, roleId: e.target.value })}>
              <option value="">Select role...</option>
              {(rolesQuery.data ?? [])
                .filter((r) => r.code !== 'SUPER_ADMIN')
                .map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.name}
                  </option>
                ))}
            </Select>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={createMutation.isPending}>
                Create staff login
              </Button>
            </div>
          </form>
        </Drawer>

        <Drawer
          open={Boolean(overrideUser)}
          onClose={() => setOverrideUser(null)}
          title={`Access for ${overrideUser?.fullName ?? ''}`}
          subtitle="GRANT or DENY a module action for this person only"
          widthClass="max-w-2xl"
        >
          <div className="space-y-3">
            {overrides.map((ov, idx) => (
              <div key={idx} className="grid grid-cols-12 items-center gap-2 rounded-xl border border-[var(--border-subtle)] p-3">
                <select
                  value={ov.module}
                  onChange={(e) =>
                    setOverrides((prev) => prev.map((item, i) => (i === idx ? { ...item, module: e.target.value } : item)))
                  }
                  className="col-span-4 h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 text-xs"
                >
                  {(schemaQuery.data?.modules ?? []).map((m) => (
                    <option key={m.key} value={m.key}>{m.label}</option>
                  ))}
                </select>
                <select
                  value={ov.action}
                  onChange={(e) =>
                    setOverrides((prev) => prev.map((item, i) => (i === idx ? { ...item, action: e.target.value } : item)))
                  }
                  className="col-span-3 h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 text-xs"
                >
                  {(schemaQuery.data?.actions ?? ['add', 'read', 'edit', 'delete']).map((a) => (
                    <option key={a} value={a}>{a}</option>
                  ))}
                </select>
                <select
                  value={ov.effect}
                  onChange={(e) =>
                    setOverrides((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, effect: e.target.value as 'GRANT' | 'DENY' } : item,
                      ),
                    )
                  }
                  className="col-span-2 h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 text-xs"
                >
                  <option value="GRANT">GRANT</option>
                  <option value="DENY">DENY</option>
                </select>
                <select
                  value={ov.dataScope ?? 'ALL'}
                  onChange={(e) =>
                    setOverrides((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, dataScope: e.target.value as 'ALL' | 'OWN' } : item,
                      ),
                    )
                  }
                  className="col-span-2 h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 text-xs"
                >
                  <option value="ALL">ALL</option>
                  <option value="OWN">OWN</option>
                </select>
                <button
                  onClick={() => setOverrides((prev) => prev.filter((_, i) => i !== idx))}
                  className="col-span-1 text-xs text-[var(--danger)]"
                >
                  ×
                </button>
              </div>
            ))}
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                const firstMod = schemaQuery.data?.modules[0]?.key ?? 'manage_packages';
                setOverrides((prev) => [...prev, { module: firstMod, action: 'read', effect: 'GRANT', dataScope: 'ALL' }]);
              }}
            >
              <Plus className="h-3.5 w-3.5" /> Add rule
            </Button>
            <div className="flex justify-end gap-2 border-t border-[var(--border-subtle)] pt-4">
              <Button variant="secondary" onClick={() => setOverrideUser(null)}>Cancel</Button>
              <Button loading={saveOverridesMutation.isPending} onClick={() => saveOverridesMutation.mutate()}>
                Save access
              </Button>
            </div>
          </div>
        </Drawer>

        <Drawer
          open={Boolean(editUser)}
          onClose={() => setEditUser(null)}
          title={`Edit ${editUser?.fullName ?? 'staff'}`}
          subtitle="Update name, phone, or role for this staff member."
        >
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              updateMutation.mutate();
            }}
          >
            {editError && (
              <div className="rounded-xl bg-[var(--danger-soft)] px-3.5 py-2.5 text-xs text-[var(--danger)]">
                {editError}
              </div>
            )}
            <Input label="Full name *" required value={editForm.fullName} onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })} />
            <Input label="Phone" value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} />
            <Select label="Role *" required value={editForm.roleId} onChange={(e) => setEditForm({ ...editForm, roleId: e.target.value })}>
              <option value="">Select role...</option>
              {(rolesQuery.data ?? [])
                .filter((r) => r.code !== 'SUPER_ADMIN')
                .map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.name}
                  </option>
                ))}
            </Select>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setEditUser(null)}>
                Cancel
              </Button>
              <Button type="submit" loading={updateMutation.isPending}>
                Save staff
              </Button>
            </div>
          </form>
        </Drawer>

        <ConfirmDialog
          open={Boolean(deleteUser)}
          title="Delete staff member"
          description={`${deleteUser?.fullName ?? 'This person'} will lose access to this agency workspace.`}
          confirmLabel="Delete"
          loading={deleteMutation.isPending}
          onClose={() => setDeleteUser(null)}
          onConfirm={() => deleteMutation.mutate()}
        />
      </div>
    </PageTransition>
  );
}
