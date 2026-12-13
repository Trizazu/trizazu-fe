'use client';

import React from 'react';
import { useAuth } from './auth.provider';

interface CanProps {
  module: string;
  action?: string;
  superAdminOnly?: boolean;
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

export function Can({
  module,
  action = 'read',
  superAdminOnly = false,
  fallback = null,
  children,
}: CanProps) {
  const { can, isSuperAdmin } = useAuth();

  if (superAdminOnly && !isSuperAdmin) {
    return <>{fallback}</>;
  }

  if (!can(module, action)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
