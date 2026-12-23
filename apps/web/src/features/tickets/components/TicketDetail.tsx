import React, { useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  Clock,
  MessageSquare,
  Send,
  AlertCircle,
  Lock,
  Tag,
  CheckCircle2,
  Sparkles,
  Check,
  X,
  UserCheck,
  Trash2,
  PlusCircle,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../../../lib/auth";
import { useTicket } from "../hooks/useTicket";
import { useComments, useCreateComment } from "../hooks/useComments";
import { useUpdateTicket, useDeleteTicket } from "../hooks/useTicketMutations";
import { useAiCategorize, useAiSuggestReply } from "../hooks/useAi";
import { listUsers } from "../../users/api/users.api";
import { StatusBadge } from "./StatusBadge";
import { PriorityBadge } from "./PriorityBadge";
import { Badge } from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { Textarea } from "../../../components/ui/Textarea";
import { Select } from "../../../components/ui/Select";
import { Card } from "../../../components/ui/Card";
import { Alert } from "../../../components/ui/Alert";
import { Avatar } from "../../../components/ui/Avatar";
import { RoleBadge } from "../../../components/ui/RoleBadge";
import { EmptyState } from "../../../components/ui/EmptyState";
import { LoadingState } from "../../../components/ui/LoadingState";
import { ApiError } from "../../../lib/api-client";
import type { Comment, TicketStatus, TicketPriority } from "../types";
import type { AiCategorizeResult } from "../api/ai.api";

export function formatDateTime(isoDate?: string | null): string {
  if (!isoDate) return "—";
  try {
    const d = new Date(isoDate);
    if (isNaN(d.getTime())) return isoDate;
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(d);
  } catch {
    return isoDate;
  }
}

export interface TicketDetailProps {
  ticketId?: string;
}

export const TicketDetail: React.FC<TicketDetailProps> = ({ ticketId: propTicketId }) => {
  const params = useParams<{ ticketId?: string; id?: string }>();
  const navigate = useNavigate();

  // Safely read authenticated user context
  let user: any = null;
  try {
    const auth = useAuth();
    user = auth.user;
  } catch {
    user = null;
  }
  const role = user?.role || "CUSTOMER";
  const isCustomer = role === "CUSTOMER";
  const isAgent = role === "AGENT";
  const isAdmin = role === "ADMIN";
  const isStaff = isAgent || isAdmin;

  const ticketId = propTicketId || params.ticketId || params.id;

  // Form state for comment submission
  const [commentText, setCommentText] = useState<string>("");
  const [isInternal, setIsInternal] = useState<boolean>(false);
  const [validationError, setValidationError] = useState<string>("");

  // Admin delete state
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<boolean>(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Queries & Mutations
  const {
    data: ticket,
    isLoading: isLoadingTicket,
    isError: isTicketError,
    error: ticketError,
    refetch: refetchTicket,
  } = useTicket(ticketId);

  const {
    data: comments = [],
    isLoading: isLoadingComments,
    isError: isCommentsError,
    error: commentsError,
    refetch: refetchComments,
  } = useComments(ticketId);

  const createCommentMutation = useCreateComment(ticketId || "");
  const updateTicketMutation = useUpdateTicket(ticketId || "");
  const deleteTicketMutation = useDeleteTicket();

  // Admin: Fetch list of agents for assignment
  const { data: agentsData } = useQuery({
    queryKey: ["users", "agents"],
    queryFn: () => listUsers({ role: "AGENT", limit: 100 }),
    enabled: isAdmin,
  });
  const agentsList = agentsData?.users || [];

  // AI Feature States & Hooks (Staff only)
  const [pendingAiSuggestion, setPendingAiSuggestion] = useState<AiCategorizeResult | null>(null);
  const [aiCategorizeError, setAiCategorizeError] = useState<string | null>(null);

  const aiCategorizeMutation = useAiCategorize(ticketId);
  const {
    isStreaming: isAiStreaming,
    error: aiStreamError,
    startStreaming: startSuggestReply,
    cancel: cancelSuggestReply,
    resetError: resetStreamError,
  } = useAiSuggestReply(ticketId);

  const handleSuggestReply = () => {
    resetStreamError();
    let isFirstChunk = true;
    startSuggestReply((chunk) => {
      setCommentText((prev) => {
        if (isFirstChunk) {
          isFirstChunk = false;
          if (prev.trim().length > 0) {
            const separator = prev.endsWith("\n\n") ? "" : prev.endsWith("\n") ? "\n" : "\n\n";
            return prev + separator + chunk;
          }
        }
        return prev + chunk;
      });
      if (validationError) setValidationError("");
    });
  };

  const handleAiCategorize = () => {
    setAiCategorizeError(null);
    aiCategorizeMutation.mutate(undefined, {
      onSuccess: (data) => {
        setPendingAiSuggestion(data);
      },
      onError: (err) => {
        setAiCategorizeError(err.message || "Failed to classify ticket.");
      },
    });
  };

  const handleApplyAiSuggestion = () => {
    if (!pendingAiSuggestion) return;
    setAiCategorizeError(null);
    updateTicketMutation.mutate(
      {
        category: pendingAiSuggestion.category,
        priority: pendingAiSuggestion.priority,
      },
      {
        onSuccess: () => {
          setPendingAiSuggestion(null);
        },
        onError: (err) => {
          setAiCategorizeError(err.message || "Failed to update ticket.");
        },
      }
    );
  };

  const handleDismissAiSuggestion = () => {
    setPendingAiSuggestion(null);
  };

  // Staff action: Claim unassigned ticket
  const handleClaimTicket = () => {
    if (!user?.id) return;
    updateTicketMutation.mutate({ assigneeId: user.id });
  };

  // Staff action: Status change
  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newStatus = e.target.value as TicketStatus;
    if (newStatus) {
      updateTicketMutation.mutate({ status: newStatus });
    }
  };

  // Staff action: Priority change
  const handlePriorityChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newPriority = e.target.value as TicketPriority;
    if (newPriority) {
      updateTicketMutation.mutate({ priority: newPriority });
    }
  };

  // Admin action: Reassign agent
  const handleReassignAgent = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    const newAssigneeId = val === "unassigned" ? null : val;
    updateTicketMutation.mutate({ assigneeId: newAssigneeId });
  };

  // Admin action: Delete ticket
  const handleDeleteTicket = () => {
    if (!ticket) return;
    setDeleteError(null);
    deleteTicketMutation.mutate(ticket.id, {
      onSuccess: () => {
        navigate("/tickets");
      },
      onError: (err: any) => {
        setDeleteError(err.message || "Cannot delete ticket with existing relations.");
        setShowDeleteConfirm(false);
      },
    });
  };

  // Empty or invalid ticket ID
  if (!ticketId || ticketId.trim() === "") {
    return (
      <div className="space-y-6" data-testid="ticket-invalid-id">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate("/tickets")}
          className="gap-2 text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to tickets</span>
        </Button>
        <EmptyState
          icon={<AlertCircle className="w-12 h-12 text-amber-500" />}
          title="Invalid Ticket Identifier"
          description="The requested ticket URL is missing a valid identifier."
          isDashed
          className="py-16"
          action={
            <Button variant="outline" size="sm" onClick={() => navigate("/tickets")}>
              Return to tickets list
            </Button>
          }
        />
      </div>
    );
  }

  // Loading state
  if (isLoadingTicket) {
    return (
      <LoadingState
        message="Loading ticket details..."
        size="md"
        asCard={false}
        className="py-24"
        data-testid="ticket-detail-loading"
      />
    );
  }

  // Not Found State (404)
  const is404 =
    (ticketError instanceof ApiError && ticketError.status === 404) ||
    ticketError?.message?.toLowerCase().includes("not found");

  if (isTicketError && is404) {
    return (
      <div className="space-y-6" data-testid="ticket-detail-not-found">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate("/tickets")}
          className="gap-2 text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to tickets</span>
        </Button>
        <EmptyState
          icon={<AlertCircle className="w-12 h-12 text-gray-400" />}
          title="Ticket Not Found"
          description="We couldn't find the ticket you're looking for. It may have been removed or you may not have access to view it."
          isDashed
          className="py-16"
          action={
            <Button variant="outline" size="sm" onClick={() => navigate("/tickets")}>
              Return to tickets list
            </Button>
          }
        />
      </div>
    );
  }

  // Other Error State
  if (isTicketError || !ticket) {
    return (
      <div className="space-y-6" data-testid="ticket-detail-error">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate("/tickets")}
          className="gap-2 text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to tickets</span>
        </Button>
        <Alert variant="error" title="Unable to load ticket">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm">
              {ticketError?.message || "An unexpected error occurred while fetching the ticket."}
            </p>
            <Button variant="outline" size="sm" onClick={() => refetchTicket()} className="bg-white shrink-0">
              Try again
            </Button>
          </div>
        </Alert>
      </div>
    );
  }

  // Handle comment submit
  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed) {
      setValidationError("Comment cannot be empty");
      return;
    }
    setValidationError("");

    // Customers cannot create internal notes
    const internalPayload = isStaff ? isInternal : false;

    createCommentMutation.mutate(
      {
        body: trimmed,
        isInternal: internalPayload,
      },
      {
        onSuccess: () => {
          setCommentText("");
          setIsInternal(false);
        },
      }
    );
  };

  const isTicketUnassigned = !ticket.assigneeId;

  return (
    <div className="space-y-6" data-testid="ticket-detail-container">
      {/* =========================================================================
          Top Bar: Role-Tailored Back Link & Header Actions
         ========================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/tickets"
            className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
            data-testid="back-to-tickets-link"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>
              {isCustomer ? "Back to my tickets" : "Back to all tickets"}
            </span>
          </Link>

          <span className="text-xs text-gray-400">&bull;</span>
          <span className="text-xs text-gray-500 font-mono" data-testid="ticket-id-display">
            ID: {ticket.id}
          </span>
        </div>

        {/* Role Workspace Badges and Quick Actions */}
        <div className="flex items-center gap-2.5">
          {isCustomer && (
            <Link to="/tickets/new" data-testid="customer-create-another-btn">
              <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Create another ticket</span>
              </Button>
            </Link>
          )}

          {isAgent && isTicketUnassigned && (
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={handleClaimTicket}
              isLoading={updateTicketMutation.isPending}
              className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 text-xs shadow-sm"
              data-testid="claim-ticket-btn"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Claim Ticket</span>
            </Button>
          )}

          {isAdmin && (
            <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-gray-900 text-white flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-brand-400" />
              <span>Admin Management</span>
            </span>
          )}
        </div>
      </div>

      {deleteError && (
        <Alert variant="error" onClose={() => setDeleteError(null)} title="Action blocked">
          <span>{deleteError}</span>
        </Alert>
      )}

      {/* Main Layout: 2/3 Content & 1/3 Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Column: Ticket Content & Comments (2 cols on lg) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Ticket Header & Description Card */}
          <Card className="space-y-4">
            <div className="space-y-2 border-b border-gray-100 pb-4">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={ticket.status} size="sm" />
                <PriorityBadge priority={ticket.priority} size="sm" />
                {ticket.category && (
                  <Badge variant="neutral" size="sm" className="gap-1">
                    <Tag className="w-3 h-3 text-gray-400" />
                    <span>{ticket.category}</span>
                  </Badge>
                )}
              </div>

              <h1
                className="text-xl sm:text-2xl font-bold tracking-tight text-gray-900 leading-snug"
                data-testid="ticket-title"
              >
                {ticket.title}
              </h1>
            </div>

            <div className="prose prose-sm max-w-none text-gray-800 leading-relaxed whitespace-pre-wrap" data-testid="ticket-description">
              {ticket.description}
            </div>
          </Card>

          {/* Conversation History Thread */}
          <div className="space-y-4" data-testid="ticket-comments-section">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-gray-600" />
                <h2 className="text-base font-bold text-gray-900">Conversation</h2>
                <span
                  className="ml-1 text-xs font-semibold bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full"
                  data-testid="comments-count-badge"
                >
                  {comments.length}
                </span>
              </div>
            </div>

            {/* Comments list */}
            {isLoadingComments ? (
              <LoadingState message="Loading conversation..." size="sm" asCard />
            ) : isCommentsError ? (
              <Alert variant="error" title="Failed to load comments">
                <span>{commentsError?.message || "Could not retrieve comments thread."}</span>
                <Button variant="outline" size="sm" onClick={() => refetchComments()} className="mt-2 bg-white">
                  Retry
                </Button>
              </Alert>
            ) : comments.length === 0 ? (
              <Card className="py-8 text-center text-gray-500 space-y-2" data-testid="comments-empty">
                <p className="text-sm font-medium text-gray-700">No comments yet</p>
                <p className="text-xs text-gray-500">Start the conversation by posting a reply below.</p>
              </Card>
            ) : (
              <div className="space-y-3" data-testid="comments-thread">
                {comments.map((comment: Comment) => {
                  const isCommentInternal = comment.isInternal;
                  const authorRole = comment.author?.role;

                  return (
                    <Card
                      key={comment.id}
                      padding="sm"
                      className={
                        isCommentInternal
                          ? "bg-amber-50/70 border-amber-200 space-y-2"
                          : "bg-white space-y-2"
                      }
                      data-testid={`comment-item-${comment.id}`}
                    >
                      <div className="flex items-center justify-between gap-2 border-b border-gray-100/80 pb-2">
                        <div className="flex items-center gap-2">
                          <Avatar
                            name={comment.author?.name || comment.author?.email || "Support"}
                            role={isCommentInternal ? undefined : authorRole}
                            size="sm"
                          />
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-semibold text-gray-900">
                                {comment.author?.name || comment.author?.email || "User"}
                              </span>
                              {authorRole && (
                                <RoleBadge
                                  role={authorRole}
                                  size="sm"
                                  data-testid={`comment-role-${authorRole.toLowerCase()}`}
                                />
                              )}
                              {isCommentInternal && (
                                <span
                                  className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-800 bg-amber-100 px-2 py-0.5 rounded border border-amber-300"
                                  data-testid="internal-note-badge"
                                >
                                  <Lock className="w-2.5 h-2.5" />
                                  Internal Note
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-gray-400">
                              {formatDateTime(comment.createdAt)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="text-xs sm:text-sm text-gray-800 leading-relaxed whitespace-pre-wrap pl-1">
                        {comment.body}
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}

            {/* Comment Submission Form */}
            <Card padding="md" className="space-y-3 bg-white">
              <form onSubmit={handleCommentSubmit} className="space-y-3" data-testid="add-comment-form">
                <div className="flex items-center justify-between">
                  <label htmlFor="ticket-comment-input" className="block text-xs font-semibold text-gray-700">
                    {isCustomer
                      ? "Reply to Support Team"
                      : isInternal
                      ? "Add Internal Note (Staff Only)"
                      : "Post Public Reply"}
                  </label>

                  {/* AI Suggest Reply Trigger (Staff Only) */}
                  {isStaff && (
                    <div className="flex items-center gap-2">
                      {isAiStreaming ? (
                        <div className="flex items-center gap-2 text-xs text-indigo-700 font-medium" data-testid="ai-stream-status">
                          <span className="inline-block w-2 h-2 rounded-full bg-indigo-600 animate-ping" />
                          <span>Generating draft with Gemini...</span>
                          <button
                            type="button"
                            onClick={cancelSuggestReply}
                            className="text-gray-500 hover:text-red-600 text-xs underline ml-1"
                            data-testid="suggest-reply-cancel-btn"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={handleSuggestReply}
                          disabled={createCommentMutation.isPending}
                          className="h-7 px-2 text-xs gap-1.5 text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200"
                          data-testid="suggest-reply-btn"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                          <span>AI Suggest Reply</span>
                        </Button>
                      )}
                    </div>
                  )}
                </div>

                {aiStreamError && (
                  <Alert variant="error" className="py-2 text-xs" onClose={resetStreamError} data-testid="suggest-reply-error">
                    <span>{aiStreamError}</span>
                  </Alert>
                )}

                <Textarea
                  id="ticket-comment-input"
                  placeholder={
                    isCustomer
                      ? "Describe your update or response to the support team..."
                      : isInternal
                      ? "Write an internal note visible only to agents and administrators..."
                      : "Type your public customer-facing response..."
                  }
                  rows={4}
                  value={commentText}
                  onChange={(e) => {
                    setCommentText(e.target.value);
                    if (validationError) setValidationError("");
                  }}
                  error={validationError || (createCommentMutation.isError ? createCommentMutation.error.message : undefined)}
                  maxLength={5000}
                  showCount
                  disabled={createCommentMutation.isPending}
                  data-testid="comment-textarea"
                />

                {/* Staff-only internal note toggle */}
                {isStaff && (
                  <label className="flex items-center gap-2 text-xs font-medium text-amber-900 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={isInternal}
                      onChange={(e) => setIsInternal(e.target.checked)}
                      className="rounded border-amber-300 text-amber-600 focus:ring-amber-500 w-4 h-4"
                      disabled={createCommentMutation.isPending}
                      data-testid="comment-internal-toggle"
                    />
                    <span>Make this an internal note (only visible to Agents and Admins)</span>
                  </label>
                )}

                <div className="flex items-center justify-between pt-1">
                  <div className="text-xs text-gray-500">
                    {createCommentMutation.isSuccess && (
                      <span className="inline-flex items-center gap-1 text-emerald-600 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Comment posted
                      </span>
                    )}
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    isLoading={createCommentMutation.isPending}
                    disabled={createCommentMutation.isPending || !commentText.trim()}
                    data-testid="comment-submit-btn"
                  >
                    <Send className="w-4 h-4" />
                    <span>{isInternal ? "Add internal note" : "Send response"}</span>
                  </Button>
                </div>
              </form>
            </Card>
          </div>
        </div>

        {/* Right Column: Ticket Metadata Sidebar (1 col on lg) */}
        <aside className="space-y-4" data-testid="ticket-sidebar">
          <Card className="space-y-5">
            <h3 className="text-sm font-semibold text-gray-900 border-b border-gray-100 pb-3 flex items-center justify-between">
              <span>Ticket Overview</span>
              {isCustomer ? (
                <span className="text-[11px] font-medium text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                  Customer Portal
                </span>
              ) : isAgent ? (
                <span className="text-[11px] font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">
                  Agent Workspace
                </span>
              ) : (
                <span className="text-[11px] font-medium text-purple-600 bg-purple-50 px-2 py-0.5 rounded">
                  Admin Console
                </span>
              )}
            </h3>

            {/* Status & Priority Controls */}
            <div className="space-y-3.5">
              {/* Status Section */}
              <div>
                <span className="block text-xs font-medium text-gray-500 mb-1">Status</span>
                {isStaff ? (
                  <div className="space-y-1.5">
                    <Select
                      value={ticket.status}
                      onChange={handleStatusChange}
                      disabled={updateTicketMutation.isPending}
                      aria-label="Update ticket status"
                      data-testid="agent-status-select"
                      options={[
                        { value: "OPEN", label: "Open" },
                        { value: "IN_PROGRESS", label: "In Progress" },
                        { value: "WAITING_ON_CUSTOMER", label: "Waiting on Customer" },
                        { value: "RESOLVED", label: "Resolved" },
                        { value: "CLOSED", label: "Closed" },
                      ]}
                    />
                  </div>
                ) : (
                  <StatusBadge status={ticket.status} size="md" />
                )}
              </div>

              {/* Priority Section */}
              <div>
                <span className="block text-xs font-medium text-gray-500 mb-1">Priority</span>
                {isStaff ? (
                  <div className="space-y-1.5">
                    <Select
                      value={ticket.priority}
                      onChange={handlePriorityChange}
                      disabled={updateTicketMutation.isPending}
                      aria-label="Update ticket priority"
                      data-testid="agent-priority-select"
                      options={[
                        { value: "P1", label: "P1 — Critical" },
                        { value: "P2", label: "P2 — High" },
                        { value: "P3", label: "P3 — Medium" },
                        { value: "P4", label: "P4 — Low" },
                      ]}
                    />
                  </div>
                ) : (
                  <PriorityBadge priority={ticket.priority} size="md" />
                )}
              </div>

              {/* Category */}
              <div>
                <span className="block text-xs font-medium text-gray-500 mb-1">Category</span>
                {ticket.category ? (
                  <Badge variant="neutral" size="md">
                    {ticket.category}
                  </Badge>
                ) : (
                  <span className="text-xs text-gray-400 italic">Uncategorized</span>
                )}
              </div>
            </div>

            {/* AI Categorise Feature Panel (Staff Only) */}
            {isStaff && (
              <div className="pt-3 border-t border-gray-100 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                    AI Auto-Categorisation
                  </span>

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleAiCategorize}
                    isLoading={aiCategorizeMutation.isPending}
                    disabled={aiCategorizeMutation.isPending}
                    className="h-6 px-2 text-[11px] text-indigo-700 hover:bg-indigo-50"
                    data-testid="ai-categorize-btn"
                  >
                    Classify
                  </Button>
                </div>

                {aiCategorizeError && (
                  <Alert variant="error" className="py-1 text-xs" onClose={() => setAiCategorizeError(null)} data-testid="ai-categorize-error">
                    <span>{aiCategorizeError}</span>
                  </Alert>
                )}

                {pendingAiSuggestion && (
                  <div
                    className="p-3 bg-indigo-50/70 border border-indigo-200 rounded-lg space-y-2 text-xs"
                    data-testid="ai-suggestion-card"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-gray-600 font-medium">Category:</span>
                        <Badge variant="brand" size="sm" data-testid="ai-suggested-category">
                          {pendingAiSuggestion.category}
                        </Badge>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-gray-600 font-medium">Priority:</span>
                        <div data-testid="ai-suggested-priority">
                          <PriorityBadge priority={pendingAiSuggestion.priority} size="sm" />
                        </div>
                      </div>

                      <div
                        className="pt-1.5 border-t border-indigo-100 text-[11px] text-gray-700 leading-relaxed"
                        data-testid="ai-suggested-reasoning"
                      >
                        <span className="font-semibold text-gray-800">Reasoning: </span>
                        {pendingAiSuggestion.reasoning}
                      </div>
                    </div>

                    {/* Staff Approval Actions */}
                    <div className="pt-2 flex items-center justify-end gap-2 border-t border-indigo-100">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={handleDismissAiSuggestion}
                        disabled={updateTicketMutation.isPending}
                        className="h-7 px-2 text-xs text-gray-600 hover:text-gray-900"
                        data-testid="dismiss-ai-suggestion-btn"
                      >
                        <X className="w-3 h-3 mr-1" />
                        Dismiss
                      </Button>
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={handleApplyAiSuggestion}
                        isLoading={updateTicketMutation.isPending}
                        disabled={updateTicketMutation.isPending}
                        className="h-7 px-2.5 text-xs gap-1 bg-indigo-600 hover:bg-indigo-700 text-white"
                        data-testid="apply-ai-suggestion-btn"
                      >
                        <Check className="w-3 h-3" />
                        Apply Suggestion
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* People (Requester & Assignee) */}
            <div className="pt-3 border-t border-gray-100 space-y-3">
              <div>
                <span className="block text-xs font-medium text-gray-500 mb-1">Customer / Requester</span>
                {ticket.createdBy ? (
                  <div className="flex items-center gap-2">
                    <Avatar
                      name={ticket.createdBy.name || ticket.createdBy.email}
                      role="CUSTOMER"
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-gray-900 truncate" title={ticket.createdBy.name}>
                        {ticket.createdBy.name}
                      </p>
                      <p className="text-[11px] text-gray-500 truncate" title={ticket.createdBy.email}>
                        {ticket.createdBy.email}
                      </p>
                    </div>
                  </div>
                ) : (
                  <span className="text-xs text-gray-400">Requester ID: {ticket.createdById}</span>
                )}
              </div>

              {/* Assignee Information & Controls */}
              <div>
                <span className="block text-xs font-medium text-gray-500 mb-1">Assigned Agent</span>

                {isAdmin ? (
                  /* Admin Reassignment Selector */
                  <div className="space-y-2">
                    <Select
                      value={ticket.assigneeId || "unassigned"}
                      onChange={handleReassignAgent}
                      disabled={updateTicketMutation.isPending}
                      aria-label="Reassign agent"
                      data-testid="admin-assignee-select"
                      options={[
                        { value: "unassigned", label: "Unassigned" },
                        ...agentsList.map((a: any) => ({
                          value: a.id,
                          label: `${a.name} (${a.email})`,
                        })),
                      ]}
                    />
                  </div>
                ) : (
                  /* Agent / Customer View */
                  <div className="space-y-2">
                    {ticket.assignee ? (
                      <div className="flex items-center gap-2">
                        <Avatar
                          name={ticket.assignee.name || ticket.assignee.email}
                          role="AGENT"
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-gray-900 truncate" title={ticket.assignee.name}>
                            {ticket.assignee.name}
                          </p>
                          <p className="text-[11px] text-gray-500 truncate" title={ticket.assignee.email}>
                            {ticket.assignee.email}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-amber-600 font-medium italic">
                          Unassigned
                        </span>
                        {isAgent && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={handleClaimTicket}
                            isLoading={updateTicketMutation.isPending}
                            className="h-6 px-2 text-[11px] text-emerald-700 bg-emerald-50 hover:bg-emerald-100"
                          >
                            Claim
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Timestamps */}
            <div className="pt-3 border-t border-gray-100 space-y-2.5 text-xs text-gray-600">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-gray-500">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Created</span>
                </span>
                <span className="font-medium text-gray-800" data-testid="ticket-created-at">
                  {formatDateTime(ticket.createdAt)}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-gray-500">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Updated</span>
                </span>
                <span className="font-medium text-gray-800" data-testid="ticket-updated-at">
                  {formatDateTime(ticket.updatedAt)}
                </span>
              </div>

              {ticket.slaDueAt && (
                <div className="flex items-center justify-between pt-1 border-t border-gray-50">
                  <span className="inline-flex items-center gap-1.5 text-amber-700 font-medium">
                    <Clock className="w-3.5 h-3.5" />
                    <span>SLA Due</span>
                  </span>
                  <span className="font-medium text-amber-800" data-testid="ticket-sla-due">
                    {formatDateTime(ticket.slaDueAt)}
                  </span>
                </div>
              )}
            </div>

            {/* Admin Delete Ticket Action */}
            {isAdmin && (
              <div className="pt-4 border-t border-gray-100 space-y-2">
                {!showDeleteConfirm ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowDeleteConfirm(true)}
                    className="w-full text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700 text-xs gap-1.5"
                    data-testid="admin-delete-ticket-btn"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Ticket</span>
                  </Button>
                ) : (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 space-y-2">
                    <p className="text-xs font-semibold text-red-800 flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                      <span>Confirm deletion?</span>
                    </p>
                    <p className="text-[11px] text-red-700">
                      Tickets with existing comments cannot be deleted per business policy.
                    </p>
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowDeleteConfirm(false)}
                        className="h-6 px-2 text-xs text-gray-600 hover:text-gray-900"
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={handleDeleteTicket}
                        isLoading={deleteTicketMutation.isPending}
                        className="h-6 px-2 text-xs bg-red-600 hover:bg-red-700 text-white"
                        data-testid="admin-confirm-delete-btn"
                      >
                        Confirm Delete
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
};
