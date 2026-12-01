import React from "react";
import { Link } from "react-router-dom";
import {
  PlusCircle,
  Ticket,
  Clock,
  CheckCircle2,
  AlertCircle,
  Inbox,
  UserCheck,
  Users,
  ShieldCheck,
  ArrowRight,
  HelpCircle,
} from "lucide-react";
import { useAuth } from "../lib/auth";
import { useTicketStats } from "../features/tickets/hooks/useTickets";
import { Card } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { StatusBadge } from "../features/tickets/components/StatusBadge";
import { PriorityBadge } from "../features/tickets/components/PriorityBadge";
import { Avatar } from "../components/ui/Avatar";
import { LoadingState } from "../components/ui/LoadingState";
import { formatTicketDate } from "../features/tickets/components/TicketList";

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const role = user?.role || "CUSTOMER";
  const { data: statsData, isLoading } = useTicketStats();

  const counts = statsData?.counts || {};
  const recentTickets = statsData?.recentTickets || [];
  const workloadByAgent = statsData?.workloadByAgent || [];
  const recentActivity = statsData?.recentActivity || [];

  return (
    <div className="space-y-6" data-testid="dashboard-container">
      {/* =========================================================================
          1. Role-Specific Header Banner
         ========================================================================= */}
      {role === "CUSTOMER" && (
        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-2xl p-6 sm:p-8 text-white shadow-md">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="max-w-xl space-y-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/20 text-white backdrop-blur-sm">
                <HelpCircle className="w-3.5 h-3.5" />
                Customer Support Portal
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Welcome back, {user?.name || "SupportDesk User"}!
              </h1>
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-200">
                Customer Support Portal &bull; Role: {user?.role}
              </p>
              <p className="text-sm text-blue-100">
                Track your active support tickets, reply to our support specialists, or create a new request.
              </p>
            </div>
            <div>
              <Link to="/tickets/new" data-testid="customer-new-ticket-btn">
                <Button variant="secondary" size="lg" className="bg-white text-blue-700 hover:bg-blue-50 font-semibold shadow">
                  <PlusCircle className="w-5 h-5 mr-1" />
                  <span>Create New Ticket</span>
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}

      {role === "AGENT" && (
        <div className="bg-gradient-to-r from-emerald-600 to-teal-800 rounded-2xl p-6 sm:p-8 text-white shadow-md">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="max-w-xl space-y-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/20 text-white backdrop-blur-sm">
                <UserCheck className="w-3.5 h-3.5" />
                Support Agent Workspace
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Welcome back, {user?.name || "SupportDesk User"}!
              </h1>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-200">
                Agent Desk &bull; Role: {user?.role}
              </p>
              <p className="text-sm text-emerald-100">
                Manage your assigned queue, triage unassigned customer requests, and resolve issues with AI assistance.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link to="/tickets?queue=unassigned">
                <Button variant="secondary" className="bg-white text-emerald-800 hover:bg-emerald-50">
                  <Inbox className="w-4 h-4 mr-1" />
                  <span>Unassigned Queue</span>
                </Button>
              </Link>
              <Link to="/tickets?queue=assigned">
                <Button variant="primary" className="bg-emerald-950 text-white hover:bg-emerald-900 border border-emerald-700">
                  <UserCheck className="w-4 h-4 mr-1" />
                  <span>My Assigned</span>
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}

      {role === "ADMIN" && (
        <div className="bg-gradient-to-r from-gray-900 via-slate-800 to-gray-900 rounded-2xl p-6 sm:p-8 text-white shadow-md border border-gray-800">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="max-w-xl space-y-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/10 text-brand-300 border border-brand-500/30">
                <ShieldCheck className="w-3.5 h-3.5" />
                Administrative Oversight Console
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Welcome back, {user?.name || "SupportDesk User"}!
              </h1>
              <p className="text-xs font-semibold uppercase tracking-wider text-purple-200">
                System Administration &bull; Role: {user?.role}
              </p>
              <p className="text-sm text-gray-300">
                Complete organisation-wide visibility across ticket volumes, agent workloads, team governance, and audit trails.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link to="/users">
                <Button variant="primary" className="bg-brand-600 hover:bg-brand-700 text-white">
                  <Users className="w-4 h-4 mr-1" />
                  <span>User Management</span>
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          2. Role-Specific Metric Cards
         ========================================================================= */}
      {role === "CUSTOMER" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" data-testid="customer-metrics">
          <Card className="flex items-center gap-4 border-l-4 border-l-blue-500">
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                My Open Tickets
              </p>
              <p className="text-2xl font-bold text-gray-900" data-testid="metric-open-count">
                {isLoading ? "—" : counts.open ?? 0}
              </p>
              <p className="text-[11px] text-gray-500">Awaiting support review</p>
            </div>
          </Card>

          <Card className="flex items-center gap-4 border-l-4 border-l-amber-500">
            <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                My In-Progress
              </p>
              <p className="text-2xl font-bold text-gray-900" data-testid="metric-in-progress-count">
                {isLoading ? "—" : counts.inProgress ?? 0}
              </p>
              <p className="text-[11px] text-gray-500">Currently being investigated</p>
            </div>
          </Card>

          <Card className="flex items-center gap-4 border-l-4 border-l-emerald-500">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                My Resolved
              </p>
              <p className="text-2xl font-bold text-gray-900" data-testid="metric-resolved-count">
                {isLoading ? "—" : counts.resolved ?? 0}
              </p>
              <p className="text-[11px] text-gray-500">Successfully closed inquiries</p>
            </div>
          </Card>

          <Card className="flex items-center gap-4 border-l-4 border-l-indigo-500">
            <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <Ticket className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                Total Submitted
              </p>
              <p className="text-2xl font-bold text-gray-900" data-testid="metric-total-count">
                {isLoading ? "—" : counts.total ?? 0}
              </p>
              <p className="text-[11px] text-gray-500">Lifetime inquiries</p>
            </div>
          </Card>
        </div>
      )}

      {role === "AGENT" && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3" data-testid="agent-metrics">
          <Link to="/tickets?queue=assigned">
            <Card className="hover:border-emerald-400 transition-colors cursor-pointer border-l-4 border-l-emerald-600">
              <p className="text-xs font-medium text-gray-500 truncate">My Assigned</p>
              <p className="text-2xl font-bold text-emerald-700 mt-1" data-testid="metric-agent-assigned">
                {isLoading ? "—" : counts.myAssigned ?? 0}
              </p>
              <p className="text-[10px] text-gray-400">Action required</p>
            </Card>
          </Link>

          <Link to="/tickets?queue=unassigned">
            <Card className="hover:border-amber-400 transition-colors cursor-pointer border-l-4 border-l-amber-500">
              <p className="text-xs font-medium text-gray-500 truncate">Unassigned</p>
              <p className="text-2xl font-bold text-amber-600 mt-1" data-testid="metric-agent-unassigned">
                {isLoading ? "—" : counts.unassigned ?? 0}
              </p>
              <p className="text-[10px] text-gray-400">Needs claim</p>
            </Card>8953
          </Link>

          <Card className="border-l-4 border-l-blue-500">
            <p className="text-xs font-medium text-gray-500 truncate">Open Tickets</p>
            <p className="text-2xl font-bold text-blue-600 mt-1" data-testid="metric-agent-open">
              {isLoading ? "—" : counts.open ?? 0}
            </p>
            <p className="text-[10px] text-gray-400">Triage queue</p>
          </Card>

          <Card className="border-l-4 border-l-purple-500">
            <p className="text-xs font-medium text-gray-500 truncate">Pending Customer</p>
            <p className="text-2xl font-bold text-purple-600 mt-1" data-testid="metric-agent-pending">
              {isLoading ? "—" : counts.pending ?? 0}
            </p>
            <p className="text-[10px] text-gray-400">Awaiting customer reply</p>
          </Card>

          <Card className="border-l-4 border-l-teal-500">
            <p className="text-xs font-medium text-gray-500 truncate">Resolved Today</p>
            <p className="text-2xl font-bold text-teal-600 mt-1" data-testid="metric-agent-resolved-today">
              {isLoading ? "—" : counts.resolvedToday ?? 0}
            </p>
            <p className="text-[10px] text-gray-400">Today's resolution</p>
          </Card>

          <Card className="border-l-4 border-l-gray-500">
            <p className="text-xs font-medium text-gray-500 truncate">Total in System</p>
            <p className="text-2xl font-bold text-gray-700 mt-1">
              {isLoading ? "—" : counts.total ?? 0}
            </p>
            <p className="text-[10px] text-gray-400">Overall volume</p>
          </Card>
        </div>
      )}

      {role === "ADMIN" && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3" data-testid="admin-metrics">
          <Card className="border-t-4 border-t-gray-800">
            <p className="text-[11px] font-medium text-gray-500 uppercase tracking-wider truncate">Total</p>
            <p className="text-2xl font-bold text-gray-900 mt-1" data-testid="metric-admin-total">
              {isLoading ? "—" : counts.totalTickets ?? 0}
            </p>
          </Card>

          <Card className="border-t-4 border-t-blue-500">
            <p className="text-[11px] font-medium text-gray-500 uppercase tracking-wider truncate">Open</p>
            <p className="text-2xl font-bold text-blue-600 mt-1" data-testid="metric-admin-open">
              {isLoading ? "—" : counts.openCount ?? 0}
            </p>
          </Card>

          <Card className="border-t-4 border-t-amber-500">
            <p className="text-[11px] font-medium text-gray-500 uppercase tracking-wider truncate">In Progress</p>
            <p className="text-2xl font-bold text-amber-600 mt-1">
              {isLoading ? "—" : counts.inProgressCount ?? 0}
            </p>
          </Card>

          <Card className="border-t-4 border-t-purple-500">
            <p className="text-[11px] font-medium text-gray-500 uppercase tracking-wider truncate">Pending</p>
            <p className="text-2xl font-bold text-purple-600 mt-1">
              {isLoading ? "—" : counts.pendingCount ?? 0}
            </p>
          </Card>

          <Card className="border-t-4 border-t-emerald-500">
            <p className="text-[11px] font-medium text-gray-500 uppercase tracking-wider truncate">Resolved</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">
              {isLoading ? "—" : counts.resolvedCount ?? 0}
            </p>
          </Card>

          <Card className="border-t-4 border-t-red-500">
            <p className="text-[11px] font-medium text-gray-500 uppercase tracking-wider truncate">Unassigned</p>
            <p className="text-2xl font-bold text-red-600 mt-1" data-testid="metric-admin-unassigned">
              {isLoading ? "—" : counts.unassignedCount ?? 0}
            </p>
          </Card>

          <Card className="border-t-4 border-t-indigo-500">
            <p className="text-[11px] font-medium text-gray-500 uppercase tracking-wider truncate">Customers</p>
            <p className="text-2xl font-bold text-indigo-600 mt-1" data-testid="metric-admin-customers">
              {isLoading ? "—" : counts.totalCustomers ?? 0}
            </p>
          </Card>

          <Card className="border-t-4 border-t-teal-500">
            <p className="text-[11px] font-medium text-gray-500 uppercase tracking-wider truncate">Agents</p>
            <p className="text-2xl font-bold text-teal-600 mt-1" data-testid="metric-admin-agents">
              {isLoading ? "—" : counts.totalAgents ?? 0}
            </p>
          </Card>
        </div>
      )}

      {/* =========================================================================
          3. Role-Specific Content Grids
         ========================================================================= */}
      {/* CUSTOMER RECENT TICKETS */}
      {role === "CUSTOMER" && (
        <Card className="space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <div>
              <h2 className="text-base font-bold text-gray-900">Recently Updated Tickets</h2>
              <p className="text-xs text-gray-500">Latest activity on your customer support inquiries</p>
            </div>
            <Link to="/tickets" className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1">
              <span>View all my tickets</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {isLoading ? (
            <LoadingState message="Loading your recent tickets..." />
          ) : recentTickets.length === 0 ? (
            <div className="text-center py-8">
              <Ticket className="w-10 h-10 text-gray-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-gray-800">You don't have any support tickets yet</p>
              <p className="text-xs text-gray-500 mt-1 mb-4">Have an issue or inquiry? Create a ticket and our team will assist you.</p>
              <Link to="/tickets/new">
                <Button variant="primary" size="sm">Create Ticket</Button>
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {recentTickets.map((t: any) => (
                <Link
                  key={t.id}
                  to={`/tickets/${t.id}`}
                  className="py-3 flex items-center justify-between gap-4 hover:bg-gray-50 rounded-lg px-2 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-gray-900 truncate">{t.title}</p>
                    <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                      <span>ID: {t.id.slice(0, 8)}...</span>
                      {t.category && <span>&bull; {t.category}</span>}
                      <span>&bull; Updated {formatTicketDate(t.updatedAt)}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <PriorityBadge priority={t.priority} size="sm" />
                    <StatusBadge status={t.status} size="sm" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* AGENT RECENT QUEUE ACTIVITY */}
      {role === "AGENT" && (
        <Card className="space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <div>
              <h2 className="text-base font-bold text-gray-900">Recent Ticket Activity</h2>
              <p className="text-xs text-gray-500">Latest tickets across support queues</p>
            </div>
            <Link to="/tickets" className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1">
              <span>Go to Full Ticket Queue</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {isLoading ? (
            <LoadingState message="Loading recent queue tickets..." />
          ) : recentTickets.length === 0 ? (
            <p className="text-xs text-gray-500 py-4 text-center">No recent tickets in queue</p>
          ) : (
            <div className="divide-y divide-gray-100">
              {recentTickets.map((t: any) => (
                <div
                  key={t.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-gray-50 rounded-lg px-2 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <Link to={`/tickets/${t.id}`} className="text-sm font-semibold text-gray-900 hover:text-brand-600 truncate block">
                      {t.title}
                    </Link>
                    <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                      <span>Requester: {t.createdBy?.name || t.createdById.slice(0, 8)}</span>
                      <span>&bull; Assignee: {t.assignee?.name || <span className="text-amber-600 font-medium">Unassigned</span>}</span>
                      <span>&bull; Updated: {formatTicketDate(t.updatedAt)}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <PriorityBadge priority={t.priority} size="sm" />
                    <StatusBadge status={t.status} size="sm" />
                    <Link to={`/tickets/${t.id}`}>
                      <Button variant="outline" size="sm" className="h-7 text-xs">
                        Open
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* ADMIN WORKLOAD & ACTIVITY */}
      {role === "ADMIN" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Agent Workload Table */}
          <Card className="space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-gray-900">Ticket Workload by Agent</h2>
                <p className="text-xs text-gray-500">Active assigned tickets per frontline agent</p>
              </div>
              <Link to="/users" className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1">
                <span>Manage Agents</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {isLoading ? (
              <LoadingState message="Calculating workload..." />
            ) : workloadByAgent.length === 0 ? (
              <p className="text-xs text-gray-500 py-6 text-center">No active agents registered in system</p>
            ) : (
              <div className="divide-y divide-gray-100">
                {workloadByAgent.map((agent: any) => (
                  <div key={agent.agentId} className="py-2.5 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={agent.agentName} role="AGENT" size="sm" />
                      <div>
                        <p className="text-xs font-semibold text-gray-900">{agent.agentName}</p>
                        <p className="text-[11px] text-gray-500">{agent.agentEmail}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {agent.activeTickets} active
                      </span>
                      <Link to={`/tickets?assigneeId=${agent.agentId}`}>
                        <Button variant="ghost" size="sm" className="h-6 px-1.5 text-[11px]">
                          View
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Recent Audit & System Activity */}
          <Card className="space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-gray-900">Recent Organisation Activity</h2>
                <p className="text-xs text-gray-500">Live audit trail of user and ticket changes</p>
              </div>
              <Link to="/activity-logs" className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1">
                <span>All Logs</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {isLoading ? (
              <LoadingState message="Loading activity logs..." />
            ) : recentActivity.length === 0 ? (
              <p className="text-xs text-gray-500 py-6 text-center">No recent audit activity recorded</p>
            ) : (
              <div className="space-y-3">
                {recentActivity.map((log: any) => (
                  <div key={log.id} className="text-xs p-2.5 rounded-lg bg-gray-50 border border-gray-100 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-gray-900 font-mono text-[11px] text-brand-700">
                        {log.action}
                      </span>
                      <span className="text-[10px] text-gray-400">
                        {formatTicketDate(log.createdAt)}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-600">
                      By <span className="font-medium text-gray-800">{log.actor?.name || "System"}</span> &bull; Target: {log.targetType} ({log.targetId ? log.targetId.slice(0, 8) : "—"})
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
};
