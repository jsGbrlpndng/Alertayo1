import React, { useEffect, useRef } from 'react';
import { Navigate } from 'react-router-dom';
import { useAlertayoStore } from '../../store/useAlertayoStore';
import type { StaffRole } from '../../types/domain';

interface RoleRouteGuardProps {
  allowedRole: StaffRole;
  children: React.ReactNode;
}

export function getHomePathForRole(role: StaffRole): string {
  if (role === 'cdrrmo') return '/cdrrmo/dashboard';
  if (role === 'barangay_admin') return '/bdrrmc/advisories';
  if (role === 'system_admin') return '/admin/system';
  return '/barangay/dashboard';
}

const ROLE_LABELS: Record<StaffRole, string> = {
  tanod: 'Barangay Tanod',
  barangay_admin: 'BDRRMC Admin',
  cdrrmo: 'San Pedro CDRRMO',
  system_admin: 'System Administrator',
};

/**
 * Enforces strict per-role route namespace isolation:
 * - Unauthenticated visitors are redirected to /login.
 * - Authenticated staff attempting to enter another role's route namespace
 *   are immediately redirected back to their own authorized workspace.
 */
export const RoleRouteGuard: React.FC<RoleRouteGuardProps> = ({
  allowedRole,
  children,
}) => {
  const staffUser = useAlertayoStore((s) => s.staffUser);
  const pushToast = useAlertayoStore((s) => s.pushToast);
  const notifiedRef = useRef(false);

  const isWrongRole = Boolean(staffUser && staffUser.role !== allowedRole);

  useEffect(() => {
    if (isWrongRole && !notifiedRef.current) {
      notifiedRef.current = true;
      pushToast({
        tone: 'warning',
        title: `Restricted to ${ROLE_LABELS[allowedRole]} Portal`,
        subtitle: 'Redirected back to your authorized workspace.',
      });
    }
  }, [isWrongRole, allowedRole, pushToast]);

  if (!staffUser) {
    return <Navigate to="/login" replace />;
  }

  if (staffUser.role !== allowedRole) {
    return <Navigate to={getHomePathForRole(staffUser.role)} replace />;
  }

  return <>{children}</>;
};
