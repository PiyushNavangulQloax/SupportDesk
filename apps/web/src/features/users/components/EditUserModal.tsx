import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Modal } from "../../../components/ui/Modal";
import { Input } from "../../../components/ui/Input";
import { Select } from "../../../components/ui/Select";
import { Button } from "../../../components/ui/Button";
import { Alert } from "../../../components/ui/Alert";
import { useUpdateUser, useUpdateUserStatus } from "../hooks/useUsers";
import { useAuth } from "../../../lib/auth";
import { ApiError } from "../../../lib/api-client";
import type { User, UserRole } from "../types";

const editUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must not exceed 100 characters"),
  role: z.enum(["CUSTOMER", "AGENT", "ADMIN"] as const),
});

type FormValues = z.infer<typeof editUserSchema>;

export interface EditUserModalProps {
  isOpen: boolean;
  user: User | null;
  onClose: () => void;
  onSuccess?: () => void;
}

export const EditUserModal: React.FC<EditUserModalProps> = ({
  isOpen,
  user,
  onClose,
  onSuccess,
}) => {
  const { user: currentUser } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);
  const [isConfirmingDeactivate, setIsConfirmingDeactivate] = useState<boolean>(false);

  const updateUserMutation = useUpdateUser(user?.id || "");
  const updateStatusMutation = useUpdateUserStatus(user?.id || "");

  const isSelf = currentUser?.id === user?.id;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(editUserSchema),
    defaultValues: {
      name: "",
      role: "CUSTOMER",
    },
  });

  useEffect(() => {
    if (user) {
      reset({
        name: user.name,
        role: user.role,
      });
      setIsConfirmingDeactivate(false);
      setServerError(null);
    }
  }, [user, reset]);

  const handleClose = () => {
    reset();
    setServerError(null);
    setIsConfirmingDeactivate(false);
    onClose();
  };

  const onSubmit = async (values: FormValues) => {
    if (!user) return;
    setServerError(null);
    try {
      await updateUserMutation.mutateAsync({
        name: values.name,
        role: values.role as UserRole,
      });
      onSuccess?.();
      onClose();
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setServerError(err.message);
      } else {
        setServerError("Failed to update user profile.");
      }
    }
  };

  const handleToggleStatus = async () => {
    if (!user) return;
    setServerError(null);

    const targetStatus = !user.isActive;

    try {
      await updateStatusMutation.mutateAsync(targetStatus);
      setIsConfirmingDeactivate(false);
      onSuccess?.();
      onClose();
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setServerError(err.message);
      } else {
        setServerError("Failed to modify user active status.");
      }
    }
  };

  if (!user) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={`Edit User: ${user.name}`}
      description="Update role permissions or manage account status."
      maxWidth="md"
    >
      <div className="space-y-6" data-testid="edit-user-container">
        {serverError && (
          <Alert variant="error" title="Error" data-testid="edit-user-error">
            {serverError}
          </Alert>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" data-testid="edit-user-form">
          <Input
            label="Full Name"
            error={errors.name?.message}
            {...register("name")}
            data-testid="edit-user-name-input"
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email Address (Immutable)
            </label>
            <input
              type="text"
              readOnly
              disabled
              value={user.email}
              className="w-full px-3 py-2 text-sm bg-gray-100 text-gray-600 rounded-lg border border-gray-200 cursor-not-allowed"
            />
          </div>

          <Select
            label="Platform Role"
            error={errors.role?.message}
            options={[
              { value: "CUSTOMER", label: "Customer" },
              { value: "AGENT", label: "Agent" },
              { value: "ADMIN", label: "Administrator" },
            ]}
            {...register("role")}
            data-testid="edit-user-role-select"
          />

          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isSubmitting || updateUserMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={isSubmitting || updateUserMutation.isPending}
              data-testid="edit-user-save-btn"
            >
              Save Changes
            </Button>
          </div>
        </form>

        {/* Account Deactivation / Activation Section */}
        <div className="pt-4 border-t border-gray-200 space-y-3">
          <h3 className="text-sm font-semibold text-gray-900">Account Access Control</h3>
          <p className="text-xs text-gray-500">
            {user.isActive
              ? "Deactivating this account prevents the user from logging in. Historical tickets, comments, and audit logs remain intact."
              : "Reactivating this account restores the user's ability to authenticate and use their assigned permissions."}
          </p>

          {isSelf ? (
            <p className="text-xs font-medium text-amber-600">
              You cannot deactivate your own active Administrator account.
            </p>
          ) : user.isActive ? (
            isConfirmingDeactivate ? (
              <div className="bg-red-50 p-4 rounded-xl border border-red-200 space-y-3" data-testid="deactivate-confirm-box">
                <p className="text-xs font-medium text-red-800">
                  Are you sure you want to deactivate <span className="font-bold">{user.email}</span>?
                </p>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={handleToggleStatus}
                    isLoading={updateStatusMutation.isPending}
                    data-testid="confirm-deactivate-btn"
                  >
                    Confirm Deactivation
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setIsConfirmingDeactivate(false)}
                    disabled={updateStatusMutation.isPending}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                type="button"
                variant="outline"
                className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
                onClick={() => setIsConfirmingDeactivate(true)}
                data-testid="trigger-deactivate-btn"
              >
                Deactivate Account
              </Button>
            )
          ) : (
            <Button
              type="button"
              variant="outline"
              className="text-emerald-600 border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
              onClick={handleToggleStatus}
              isLoading={updateStatusMutation.isPending}
              data-testid="trigger-activate-btn"
            >
              Reactivate Account
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
};
