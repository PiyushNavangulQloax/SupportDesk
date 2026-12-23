import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Modal } from "../../../components/ui/Modal";
import { Input } from "../../../components/ui/Input";
import { Select } from "../../../components/ui/Select";
import { Button } from "../../../components/ui/Button";
import { Alert } from "../../../components/ui/Alert";
import { useCreateUser } from "../hooks/useUsers";
import { ApiError } from "../../../lib/api-client";
import type { UserRole } from "../types";

const createUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must not exceed 100 characters"),
  email: z
    .string()
    .trim()
    .email("Invalid email address")
    .max(255, "Email must not exceed 255 characters"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100, "Password must not exceed 100 characters"),
  role: z.enum(["CUSTOMER", "AGENT"] as const),
});

type FormValues = z.infer<typeof createUserSchema>;

export interface CreateUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const CreateUserModal: React.FC<CreateUserModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [serverError, setServerError] = useState<string | null>(null);
  const createUserMutation = useCreateUser();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      role: "CUSTOMER",
    },
  });

  const handleClose = () => {
    reset();
    setServerError(null);
    onClose();
  };

  const onSubmit = async (values: FormValues) => {
    setServerError(null);
    try {
      await createUserMutation.mutateAsync({
        name: values.name,
        email: values.email,
        password: values.password,
        role: values.role as UserRole,
      });
      reset();
      onSuccess?.();
      onClose();
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setServerError(err.message);
      } else {
        setServerError("Failed to create user. Please try again.");
      }
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Create New User"
      description="Add a new customer or support agent to the SupportDesk platform."
      maxWidth="md"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" data-testid="create-user-form">
        {serverError && (
          <Alert variant="error" title="Creation Failed" data-testid="create-user-error">
            {serverError}
          </Alert>
        )}

        <Input
          label="Full Name"
          placeholder="e.g., Alex Johnson"
          error={errors.name?.message}
          {...register("name")}
          data-testid="create-user-name-input"
        />

        <Input
          label="Email Address"
          type="email"
          placeholder="alex@example.com"
          error={errors.email?.message}
          {...register("email")}
          data-testid="create-user-email-input"
        />

        <Input
          label="Password"
          type="password"
          placeholder="Minimum 8 characters"
          error={errors.password?.message}
          {...register("password")}
          data-testid="create-user-password-input"
        />

        <Select
          label="Platform Role"
          error={errors.role?.message}
          options={[
            { value: "CUSTOMER", label: "Customer — submits tickets and tracks progress" },
            { value: "AGENT", label: "Agent — manages tickets and responds to queries" },
          ]}
          {...register("role")}
          data-testid="create-user-role-select"
        />

        <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            disabled={isSubmitting || createUserMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            isLoading={isSubmitting || createUserMutation.isPending}
            data-testid="create-user-submit-btn"
          >
            Create User
          </Button>
        </div>
      </form>
    </Modal>
  );
};
