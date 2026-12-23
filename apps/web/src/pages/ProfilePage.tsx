import React from "react";
import { User, Mail, Shield, CheckCircle, Clock } from "lucide-react";
import { useAuth } from "../lib/auth";
import { Card } from "../components/ui/Card";
import { RoleBadge } from "../components/ui/RoleBadge";
import { Avatar } from "../components/ui/Avatar";

export const ProfilePage: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="space-y-6" data-testid="profile-page">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">
          User Profile
        </h1>
        <p className="text-sm text-gray-500">
          Your active account details and authentication session information
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-1 text-center py-8 space-y-4">
          <div className="flex justify-center">
            <Avatar name={user?.name || "User"} role={user?.role} size="lg" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-gray-900">{user?.name}</h2>
            <p className="text-xs text-gray-500">{user?.email}</p>
          </div>
          <div className="flex justify-center pt-2">
            <RoleBadge role={user?.role || "CUSTOMER"} showIcon size="md" />
          </div>
        </Card>

        <Card className="md:col-span-2 space-y-4">
          <h3 className="text-sm font-semibold text-gray-900 border-b border-gray-100 pb-3">
            Account Attributes & Permissions
          </h3>

          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between py-1">
              <span className="text-gray-500 flex items-center gap-2">
                <User className="w-4 h-4 text-gray-400" />
                <span>Full Name</span>
              </span>
              <span className="font-medium text-gray-900">{user?.name}</span>
            </div>

            <div className="flex items-center justify-between py-1 border-t border-gray-50">
              <span className="text-gray-500 flex items-center gap-2">
                <Mail className="w-4 h-4 text-gray-400" />
                <span>Email Address</span>
              </span>
              <span className="font-medium text-gray-900">{user?.email}</span>
            </div>

            <div className="flex items-center justify-between py-1 border-t border-gray-50">
              <span className="text-gray-500 flex items-center gap-2">
                <Shield className="w-4 h-4 text-gray-400" />
                <span>Account Role</span>
              </span>
              <span className="font-semibold text-brand-700">{user?.role}</span>
            </div>

            <div className="flex items-center justify-between py-1 border-t border-gray-50">
              <span className="text-gray-500 flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-500" />
                <span>Account Status</span>
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded text-xs">
                Active &bull; Verified
              </span>
            </div>

            <div className="flex items-center justify-between py-1 border-t border-gray-50">
              <span className="text-gray-500 flex items-center gap-2">
                <Clock className="w-4 h-4 text-gray-400" />
                <span>Session Storage</span>
              </span>
              <span className="font-mono text-xs text-gray-600">sessionStorage (Isolated)</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
