import React from "react";
import { TicketList } from "../features/tickets/components/TicketList";

export const TicketsPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <TicketList />
    </div>
  );
};
