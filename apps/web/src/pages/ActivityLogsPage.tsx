import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { listAuditLogs } from "../features/tickets/api/tickets.api";
import { Card } from "../components/ui/Card";
import { LoadingState } from "../components/ui/LoadingState";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "../components/ui/Table";
import { RoleBadge } from "../components/ui/RoleBadge";
import { formatDateTime } from "../features/tickets/components/TicketDetail";
import { History, Shield, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "../components/ui/Button";

export const ActivityLogsPage: React.FC = () => {
  const [page, setPage] = useState<number>(1);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["audit-logs", page],
    queryFn: () => listAuditLogs({ page, limit: 15 }),
  });

  const logs = data?.logs || [];
  const pagination = data?.pagination || { page: 1, limit: 15, total: 0, totalPages: 1 };

  return (
    <div className="space-y-6" data-testid="activity-logs-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 flex items-center gap-2">
            <History className="w-6 h-6 text-brand-600" />
            <span>Activity Logs &amp; Audit Trail</span>
          </h1>
          <p className="text-sm text-gray-500">
            Immutable system audit logs recording user management, status transitions, and role modifications
          </p>
        </div>
      </div>

      <Card padding="none" className="overflow-hidden">
        {isLoading ? (
          <LoadingState message="Loading audit trail..." className="py-16" />
        ) : isError ? (
          <div className="p-8 text-center text-red-600 space-y-2">
            <p className="text-sm font-semibold">Failed to fetch activity logs</p>
            <p className="text-xs text-gray-500">{error?.message || "Internal error"}</p>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              Retry
            </Button>
          </div>
        ) : logs.length === 0 ? (
          <div className="py-16 text-center text-gray-500">
            <Shield className="w-10 h-10 text-gray-300 mx-auto mb-2" />
            <p className="text-sm font-medium text-gray-700">No activity recorded yet</p>
          </div>
        ) : (
          <div>
            <Table containerClassName="w-full">
              <TableHeader>
                <TableRow>
                  <TableHead className="py-3.5 pl-6 pr-3">Action</TableHead>
                  <TableHead>Actor / User</TableHead>
                  <TableHead>Target Type</TableHead>
                  <TableHead>Target ID</TableHead>
                  <TableHead>Details</TableHead>
                  <TableHead className="pr-6 text-right">Timestamp</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((log: any) => (
                  <TableRow key={log.id}>
                    <TableCell className="py-3 pl-6 pr-3 font-mono text-xs font-semibold text-brand-700">
                      {log.action}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {log.actor ? (
                        <div>
                          <p className="text-xs font-semibold text-gray-900">{log.actor.name}</p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[11px] text-gray-500">{log.actor.email}</span>
                            <RoleBadge role={log.actor.role} size="sm" />
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400">System / Anonymous</span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs font-medium text-gray-700">
                      {log.targetType}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-gray-500">
                      {log.targetId ? log.targetId.slice(0, 8) + "..." : "—"}
                    </TableCell>
                    <TableCell className="text-xs text-gray-600 max-w-xs truncate">
                      {log.details ? JSON.stringify(log.details) : "—"}
                    </TableCell>
                    <TableCell className="pr-6 text-right whitespace-nowrap text-xs text-gray-500">
                      {formatDateTime(log.createdAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {/* Pagination Controls */}
            <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 bg-gray-50/50">
              <div className="text-xs text-gray-500">
                Page {page} of {pagination.totalPages} ({pagination.total} total events)
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                  disabled={page >= pagination.totalPages}
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};
