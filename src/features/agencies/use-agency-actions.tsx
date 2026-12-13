'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeftRight,
  Ban,
  Eye,
  Pencil,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { SwitchDialog } from '@/components/layout/switch-dialog';
import { ActionMenuItem } from '@/components/ui/action-menu';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { ApiClientError } from '@/core/api/http-client';
import { useAuth } from '@/core/auth/auth.provider';
import { AgencyEditDrawer } from './agency-edit-drawer';
import { AgencyViewDrawer } from './agency-view-drawer';
import { agenciesService, AgencyRecord } from './agencies.service';

export function useAgencyActions(options?: { afterDelete?: () => void }) {
  const { switchAccount } = useAuth();
  const queryClient = useQueryClient();
  const [switchAgency, setSwitchAgency] = useState<AgencyRecord | null>(null);
  const [viewAgency, setViewAgency] = useState<AgencyRecord | null>(null);
  const [editAgency, setEditAgency] = useState<AgencyRecord | null>(null);
  const [statusAgency, setStatusAgency] = useState<AgencyRecord | null>(null);
  const [deleteAgency, setDeleteAgency] = useState<AgencyRecord | null>(null);
  const [switching, setSwitching] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['agencies'] });

  const viewQuery = useQuery({
    queryKey: ['agencies', viewAgency?._id],
    queryFn: () => agenciesService.getById(viewAgency!._id),
    enabled: Boolean(viewAgency?._id),
  });

  const editMutation = useMutation({
    mutationFn: (payload: Parameters<typeof agenciesService.update>[1]) =>
      agenciesService.update(editAgency!._id, payload),
    onSuccess: () => {
      invalidate();
      setEditAgency(null);
      setEditError(null);
    },
    onError: (err) => {
      setEditError(err instanceof ApiClientError ? err.message : 'Could not save agency');
    },
  });

  const statusMutation = useMutation({
    mutationFn: () =>
      agenciesService.update(statusAgency!._id, {
        status: statusAgency?.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE',
      }),
    onSuccess: () => {
      invalidate();
      setStatusAgency(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => agenciesService.remove(deleteAgency!._id),
    onSuccess: () => {
      invalidate();
      setDeleteAgency(null);
      options?.afterDelete?.();
    },
  });

  const confirmSwitch = async () => {
    if (!switchAgency) return;
    setSwitching(true);
    try {
      await switchAccount({ agencyId: switchAgency._id });
    } finally {
      setSwitching(false);
    }
  };

  const itemsFor = (
    agency: AgencyRecord,
    opts?: { includeViewDetails?: boolean },
  ): ActionMenuItem[] => [
    {
      key: 'switch',
      label: 'Switch',
      icon: <ArrowLeftRight className="h-3.5 w-3.5" />,
      disabled: agency.status !== 'ACTIVE',
      onClick: () => setSwitchAgency(agency),
    },
    {
      key: 'details',
      label: 'View details',
      icon: <Eye className="h-3.5 w-3.5" />,
      hidden: opts?.includeViewDetails === false,
      onClick: () => setViewAgency(agency),
    },
    {
      key: 'edit',
      label: 'Edit',
      icon: <Pencil className="h-3.5 w-3.5" />,
      onClick: () => {
        setEditError(null);
        setEditAgency(agency);
      },
    },
    {
      key: 'status',
      label: agency.status === 'ACTIVE' ? 'Deactivate' : 'Activate',
      icon: <Ban className="h-3.5 w-3.5" />,
      onClick: () => setStatusAgency(agency),
    },
    {
      key: 'delete',
      label: 'Delete',
      icon: <Trash2 className="h-3.5 w-3.5" />,
      tone: 'danger',
      onClick: () => setDeleteAgency(agency),
    },
  ];

  const dialogs = (
    <>
      <SwitchDialog
        open={Boolean(switchAgency)}
        agency={switchAgency}
        loading={switching}
        onClose={() => setSwitchAgency(null)}
        onConfirm={confirmSwitch}
      />
      <AgencyViewDrawer
        agency={viewQuery.data ?? viewAgency}
        open={Boolean(viewAgency)}
        loading={viewQuery.isLoading}
        onClose={() => setViewAgency(null)}
      />
      <AgencyEditDrawer
        agency={editAgency}
        open={Boolean(editAgency)}
        loading={editMutation.isPending}
        error={editError}
        onClose={() => setEditAgency(null)}
        onSave={(payload) => editMutation.mutate(payload)}
      />
      <ConfirmDialog
        open={Boolean(statusAgency)}
        title={statusAgency?.status === 'ACTIVE' ? 'Deactivate agency' : 'Activate agency'}
        description={
          statusAgency?.status === 'ACTIVE'
            ? `${statusAgency.agencyName} will lose owner and staff sign-in until you activate it again.`
            : `${statusAgency?.agencyName ?? 'This agency'} will be able to sign in again.`
        }
        confirmLabel={statusAgency?.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
        tone="amber"
        loading={statusMutation.isPending}
        onClose={() => setStatusAgency(null)}
        onConfirm={() => statusMutation.mutate()}
      />
      <ConfirmDialog
        open={Boolean(deleteAgency)}
        title="Delete agency"
        description={`${deleteAgency?.agencyName ?? 'This agency'} will be removed from the platform list. Staff logins for this client will be suspended.`}
        confirmLabel="Delete"
        loading={deleteMutation.isPending}
        onClose={() => setDeleteAgency(null)}
        onConfirm={() => deleteMutation.mutate()}
      />
    </>
  );

  return { itemsFor, dialogs, openView: setViewAgency };
}
