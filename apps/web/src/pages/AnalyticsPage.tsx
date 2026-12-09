import React from "react";
import { BarChart3, TrendingUp } from "lucide-react";
import { useTicketStats } from "../features/tickets/hooks/useTickets";
import { Card } from "../components/ui/Card";
import { LoadingState } from "../components/ui/LoadingState";

export const AnalyticsPage: React.FC = () => {
  const { data, isLoading } = useTicketStats();
  const counts = data?.counts || {};
  const workload = data?.workloadByAgent || [];

  const total = counts.totalTickets || 0;
  const resolved = counts.resolvedCount || 0;
  const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;

  return (
    <div className="space-y-6" data-testid="analytics-page">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 flex items-center gap-2">
          <BarChart3 className="w-6 h-6 text-brand-600" />
          <span>Reports &amp; Operational Analytics</span>
        </h1>
        <p className="text-sm text-gray-500">
          Executive performance summary, resolution velocity, and team operational metrics
        </p>
      </div>

      {isLoading ? (
        <LoadingState message="Aggregating performance analytics..." className="py-20" />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="border-l-4 border-l-brand-600">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Overall Resolution Rate
              </p>
              <p className="text-3xl font-extrabold text-brand-700 mt-1">
                {resolutionRate}%
              </p>
              <p className="text-xs text-emerald-600 mt-1 flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>{resolved} tickets resolved out of {total}</span>
              </p>
            </Card>

            <Card className="border-l-4 border-l-amber-500">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Active Queue Load
              </p>
              <p className="text-3xl font-extrabold text-amber-600 mt-1">
                {(counts.openCount || 0) + (counts.inProgressCount || 0)}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Open &amp; In-Progress tickets
              </p>
            </Card>

            <Card className="border-l-4 border-l-red-500">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Unassigned Inquiries
              </p>
              <p className="text-3xl font-extrabold text-red-600 mt-1">
                {counts.unassignedCount || 0}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Awaiting agent assignment
              </p>
            </Card>

            <Card className="border-l-4 border-l-purple-500">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Support Staff Count
              </p>
              <p className="text-3xl font-extrabold text-purple-700 mt-1">
                {counts.totalAgents || 0}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Serving {counts.totalCustomers || 0} registered customers
              </p>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="space-y-4">
              <h2 className="text-base font-bold text-gray-900 border-b border-gray-100 pb-3">
                Agent Resolution Capacity
              </h2>
              {workload.length === 0 ? (
                <p className="text-xs text-gray-500 py-6 text-center">No agent data available</p>
              ) : (
                <div className="space-y-3">
                  {workload.map((a: any) => {
                    const pct = total > 0 ? Math.min(100, Math.round((a.activeTickets / Math.max(1, (counts.openCount || 0) + (counts.inProgressCount || 0))) * 100)) : 0;
                    return (
                      <div key={a.agentId} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-semibold text-gray-800">{a.agentName}</span>
                          <span className="text-gray-500">{a.activeTickets} active tickets ({pct}%)</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-gray-100 overflow-hidden">
                          <div
                            className="h-full bg-brand-600 rounded-full"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>

            <Card className="space-y-4">
              <h2 className="text-base font-bold text-gray-900 border-b border-gray-100 pb-3">
                Ticket Status Distribution
              </h2>
              <div className="space-y-3 text-xs">
                <div className="flex justify-between items-center py-1">
                  <span className="text-gray-600 font-medium">Open</span>
                  <span className="font-bold text-blue-600">{counts.openCount || 0}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-t border-gray-50">
                  <span className="text-gray-600 font-medium">In Progress</span>
                  <span className="font-bold text-amber-600">{counts.inProgressCount || 0}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-t border-gray-50">
                  <span className="text-gray-600 font-medium">Waiting on Customer</span>
                  <span className="font-bold text-purple-600">{counts.pendingCount || 0}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-t border-gray-50">
                  <span className="text-gray-600 font-medium">Resolved &amp; Closed</span>
                  <span className="font-bold text-emerald-600">{counts.resolvedCount || 0}</span>
                </div>
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
};
