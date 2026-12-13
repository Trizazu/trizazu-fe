'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Edit3, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { AnimatedCard, PageTransition } from '@/components/motion/primitives';
import { ActionMenu } from '@/components/ui/action-menu';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Drawer } from '@/components/ui/drawer';
import { Input } from '@/components/ui/input';
import { ApiClientError } from '@/core/api/http-client';
import {
  RoleModulePermission,
  RoleRecord,
  rolesService,
} from '@/features/roles/roles.service';

export default function RolesPage() {
  const queryClient = useQueryClient();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<RoleRecord | null>(null);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [matrix, setMatrix] = useState<Record<string, { actions: string[]; dataScope: 'ALL' | 'OWN' }>>({});
  const [error, setError] = useState<string | null>(null);
  const [deleteRole, setDeleteRole] = useState<RoleRecord | null>(null);

  const schemaQuery = useQuery({
    queryKey: ['access-control-schema'],
    queryFn: () => rolesService.getSchema(),
  });

  const rolesQuery = useQuery({
    queryKey: ['roles', 'list'],
    queryFn: () => rolesService.list(),
  });

  const openCreate = () => {
    setEditingRole(null);
    setCode('');
    setName('');
    setDescription('');
    setMatrix({});
    setError(null);
    setDrawerOpen(true);
  };

  const openEdit = (role: RoleRecord) => {
    setEditingRole(role);
    setCode(role.code);
    setName(role.name);
    setDescription(role.description);
    const next: Record<string, { actions: string[]; dataScope: 'ALL' | 'OWN' }> = {};
    for (const p of role.modulePermissions) {
      next[p.module] = { actions: [...p.actions], dataScope: p.dataScope ?? 'ALL' };
    }
    setMatrix(next);
    setError(null);
    setDrawerOpen(true);
  };

  const toggleAction = (modKey: string, action: string) => {
    setMatrix((prev) => {
      const current = prev[modKey] ?? { actions: [], dataScope: 'ALL' };
      const exists = current.actions.includes(action);
      const actions = exists
        ? current.actions.filter((a) => a !== action)
        : [...current.actions, action];
      return { ...prev, [modKey]: { ...current, actions } };
    });
  };

  const toggleScope = (modKey: string, dataScope: 'ALL' | 'OWN') => {
    setMatrix((prev) => {
      const current = prev[modKey] ?? { actions: [], dataScope: 'ALL' };
      return { ...prev, [modKey]: { ...current, dataScope } };
    });
  };

  const saveMutation = useMutation({
    mutationFn: () => {
      const modulePermissions: RoleModulePermission[] = Object.entries(matrix)
        .filter(([, v]) => v.actions.length > 0)
        .map(([module, v]) => ({ module, actions: v.actions, dataScope: v.dataScope }));

      if (editingRole) {
        return rolesService.update(editingRole._id, {
          name,
          description,
          modulePermissions,
        });
      }
      return rolesService.create({ code, name, description, modulePermissions });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles'] });
      setDrawerOpen(false);
    },
    onError: (err) => {
      setError(err instanceof ApiClientError ? err.message : 'Failed to save role');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => rolesService.remove(deleteRole!._id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles'] });
      setDeleteRole(null);
    },
  });

  const modules = schemaQuery.data?.modules ?? [];

  return (
    <PageTransition>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Platform"
          title="Roles & access"
          description="These roles are assigned by agencies when they add staff. Super Admin defines what each role can do."
          actions={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" /> Create role
            </Button>
          }
        />

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {(rolesQuery.data ?? []).map((role, idx) => (
            <AnimatedCard key={role._id} delay={idx * 0.04} className="flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-[var(--brand-primary)]" />
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                      {role.name}
                    </h3>
                  </div>
                  <Badge tone={role.isSystem ? 'amber' : 'emerald'}>
                    {role.isSystem ? 'System' : 'Custom'}
                  </Badge>
                </div>
                <p className="mt-1 text-xs font-mono text-[var(--text-muted)]">{role.code}</p>
                <p className="mt-2 text-xs text-[var(--text-secondary)]">
                  {role.description || 'Custom permission profile'}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {role.modulePermissions.slice(0, 4).map((p) => (
                    <Badge key={p.module} tone="stone">
                      {p.module.replace('manage_', '')}: {p.actions.length}
                    </Badge>
                  ))}
                  {role.modulePermissions.length > 4 && (
                    <Badge tone="stone">+{role.modulePermissions.length - 4} more</Badge>
                  )}
                </div>
              </div>

              {role.code !== 'SUPER_ADMIN' && (
                <div className="mt-4 flex justify-end border-t border-[var(--border-subtle)] pt-3">
                  <ActionMenu
                    items={[
                      {
                        key: 'edit',
                        label: 'Edit',
                        icon: <Edit3 className="h-3.5 w-3.5" />,
                        onClick: () => openEdit(role),
                      },
                      {
                        key: 'delete',
                        label: 'Delete',
                        icon: <Trash2 className="h-3.5 w-3.5" />,
                        tone: 'danger',
                        hidden: role.isSystem,
                        onClick: () => setDeleteRole(role),
                      },
                    ]}
                  />
                </div>
              )}
            </AnimatedCard>
          ))}
        </div>

        <Drawer
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          title={editingRole ? `Edit Role — ${editingRole.name}` : 'Create New Role'}
          subtitle="Select module CRUD actions and ALL/OWN data scope"
          widthClass="max-w-2xl"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveMutation.mutate();
            }}
            className="space-y-5"
          >
            {error && (
              <div className="rounded-xl bg-[var(--danger-soft)] px-3.5 py-2.5 text-xs text-[var(--danger)]">
                {error}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              {!editingRole && (
                <Input
                  label="Role Code (UPPER_SNAKE) *"
                  placeholder="VISA_COORDINATOR"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                />
              )}
              <Input
                label="Display Name *"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <Input
              label="Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />

            <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-primary)]">
                Module &amp; CRUD Matrix
              </p>
              {modules.map((mod) => {
                const entry = matrix[mod.key] ?? { actions: [], dataScope: 'ALL' };
                return (
                  <div
                    key={mod.key}
                    className="rounded-xl border border-[var(--border-subtle)] p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium text-[var(--text-primary)]">
                          {mod.label}
                        </p>
                        <p className="text-[11px] font-mono text-[var(--text-muted)]">
                          {mod.key}
                        </p>
                      </div>
                      <select
                        value={entry.dataScope}
                        onChange={(e) =>
                          toggleScope(mod.key, e.target.value as 'ALL' | 'OWN')
                        }
                        className="h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 text-xs text-[var(--text-primary)]"
                      >
                        <option value="ALL">Scope: ALL</option>
                        <option value="OWN">Scope: OWN</option>
                      </select>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {mod.actions.map((action) => {
                        const active = entry.actions.includes(action);
                        return (
                          <button
                            type="button"
                            key={action}
                            onClick={() => toggleAction(mod.key, action)}
                            className={`rounded-lg px-2.5 py-1 text-xs font-medium capitalize transition cursor-pointer ${
                              active
                                ? 'bg-[var(--brand-primary)] text-white dark:text-stone-950'
                                : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {action}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setDrawerOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={saveMutation.isPending}>
                {editingRole ? 'Update Role' : 'Create Role'}
              </Button>
            </div>
          </form>
        </Drawer>
        <ConfirmDialog
          open={Boolean(deleteRole)}
          title="Delete role"
          description={`${deleteRole?.name ?? 'This role'} will be removed. Staff still assigned to it must be moved first.`}
          confirmLabel="Delete"
          loading={deleteMutation.isPending}
          onClose={() => setDeleteRole(null)}
          onConfirm={() => deleteMutation.mutate()}
        />
      </div>
    </PageTransition>
  );
}
