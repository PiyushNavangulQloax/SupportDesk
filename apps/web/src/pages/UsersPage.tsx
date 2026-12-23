import React, { useState } from "react";
import { UserPlus, Users, UserCheck, Shield } from "lucide-react";
import { UserListTable } from "../features/users/components/UserListTable";
import { CreateUserModal } from "../features/users/components/CreateUserModal";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { useUsers } from "../features/users/hooks/useUsers";

export const UsersPage: React.FC = () => {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const { data, refetch } = useUsers({ limit: 100 });

  const allUsers = data?.users || [];
  const totalUsers = data?.pagination.total || 0;
  const adminCount = allUsers.filter((u) => u.role === "ADMIN").length;
  const agentCount = allUsers.filter((u) => u.role === "AGENT").length;
  const customerCount = allUsers.filter((u) => u.role === "CUSTOMER").length;

  return (
    <div className="space-y-6" data-testid="admin-users-page">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">User Management</h1>
          <p className="text-sm text-gray-500 mt-1">
            Administer platform user accounts, manage agent staff assignments, and configure account access.
          </p>
        </div>

        <Button
          variant="primary"
          onClick={() => setIsCreateModalOpen(true)}
          className="gap-2 shadow-sm shrink-0"
          data-testid="open-create-user-modal-btn"
        >
          <UserPlus className="w-4 h-4" />
          <span>Create User</span>
        </Button>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="flex items-center gap-3.5 p-4">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Total Users</p>
            <p className="text-lg font-bold text-gray-900">{totalUsers}</p>
          </div>
        </Card>

        <Card className="flex items-center gap-3.5 p-4">
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Administrators</p>
            <p className="text-lg font-bold text-gray-900">{adminCount}</p>
          </div>
        </Card>

        <Card className="flex items-center gap-3.5 p-4">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Support Agents</p>
            <p className="text-lg font-bold text-gray-900">{agentCount}</p>
          </div>
        </Card>

        <Card className="flex items-center gap-3.5 p-4">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Customers</p>
            <p className="text-lg font-bold text-gray-900">{customerCount}</p>
          </div>
        </Card>
      </div>

      {/* User Directory Table */}
      <UserListTable />

      {/* Create User Dialog */}
      <CreateUserModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={() => refetch()}
      />
    </div>
  );
};
