# Evidence: Admin Ticket Stats (D-03)

**Date:** 2026-11-30 05:36:55 UTC
**Request:** `GET /api/v1/tickets/stats`
**Response Status:** `200`
**Latency:** `20.28 ms`

## Request Headers
```json
{
  "Authorization": "[REDACTED_BEARER]"
}
```

## Response Headers
```json
{
  "Content-Security-Policy": "default-src 'self';base-uri 'self';font-src 'self' https: data:;form-action 'self';frame-ancestors 'self';img-src 'self' data:;object-src 'none';script-src 'self';script-src-attr 'none';style-src 'self' https: 'unsafe-inline';upgrade-insecure-requests",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Resource-Policy": "same-origin",
  "Origin-Agent-Cluster": "?1",
  "Referrer-Policy": "no-referrer",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "X-Content-Type-Options": "nosniff",
  "X-DNS-Prefetch-Control": "off",
  "X-Download-Options": "noopen",
  "X-Frame-Options": "SAMEORIGIN",
  "X-Permitted-Cross-Domain-Policies": "none",
  "X-XSS-Protection": "0",
  "Vary": "Origin",
  "X-Request-Id": "6b61ba9e-2c7b-44b8-9bdd-f7b462776c68",
  "Content-Type": "application/json; charset=utf-8",
  "Content-Length": "6547",
  "ETag": "W/\"1993-3183304m41lJC6XjmW06/ST0MAw\"",
  "Date": "Mon, 30 Nov 2026 05:36:55 GMT",
  "Connection": "close"
}
```

## Response Body
```
{"data":{"role":"ADMIN","counts":{"totalTickets":68,"openCount":27,"inProgressCount":12,"pendingCount":8,"resolvedCount":21,"unassignedCount":27,"totalCustomers":20,"totalAgents":10},"workloadByAgent":[{"agentId":"00000001-0000-0000-0000-000000000006","agentName":"James Whitfield","agentEmail":"james.whitfield@supportdesk.internal","activeTickets":9},{"agentId":"00000001-0000-0000-0000-000000000005","agentName":"Priya Kapoor","agentEmail":"priya.kapoor@supportdesk.internal","activeTickets":9},{"agentId":"2d284522-36bf-4e85-90fd-e422007f6ac1","agentName":"QA Senior Agent (Promoted)","agentEmail":"qa.agent.1796015889449@supportdesk.internal","activeTickets":0},{"agentId":"2fb2fd9b-b407-4345-bf2f-d1959debf678","agentName":"Alex Senior Agent (Updated)","agentEmail":"alex.agent.qa@supportdesk.internal","activeTickets":0},{"agentId":"dcf5fc49-e28e-4d99-80c3-136cd54740bb","agentName":"Sarah Support Agent","agentEmail":"sarah.agent@supportdesk.internal","activeTickets":0},{"agentId":"00000001-0000-0000-0000-000000000009","agentName":"SupportDesk Agent","agentEmail":"agent@supportdesk.com","activeTickets":1},{"agentId":"f8c1cfd2-0a87-496f-b5a1-b308544ce9c5","agentName":"Alex Senior Agent (Updated)","agentEmail":"qa.customer.1796016554268@example.com","activeTickets":0},{"agentId":"e9753d0c-e9de-482a-a2ab-f4a8d79547f0","agentName":"Alex Senior Agent (Updated)","agentEmail":"alex.agent.1796016579917@supportdesk.internal","activeTickets":0},{"agentId":"256d8854-5876-4861-8675-41483e17f26a","agentName":"QA Managed Agent (Updated)","agentEmail":"qa.agent.1796016980117@supportdesk.internal","activeTickets":0},{"agentId":"6d2b5550-9cd7-484f-9a5b-b63c04023fda","agentName":"QA Managed Agent (Updated)","agentEmail":"qa.agent.1796017015084@supportdesk.internal","activeTickets":0}],"recentActivity":[{"id":"fd0cdbc1-977d-475f-ac41-2767bda0927d","actorId":"1a629992-6057-4085-8ddd-17a99e8828c3","action":"TICKET_CREATED","targetType":"TICKET","targetId":"6624b716-8087-400d-9d3d-9a87a0e56d3b","details":{"title":"Cannot download billing invoice PDF","category":"Billing","priority":"P2"},"createdAt":"2026-11-30T05:36:55.641Z","actor":{"id":"1a629992-6057-4085-8ddd-17a99e8828c3","name":"QA Alice Customer","email":"qa.customer.1796017013995@example.com","role":"CUSTOMER"}},{"id":"7ab3dbb1-7a6d-4a35-afb1-c003db2596a3","actorId":"00000001-0000-0000-0000-000000000001","action":"USER_DEACTIVATED","targetType":"User","targetId":"6d2b5550-9cd7-484f-9a5b-b63c04023fda","details":{"email":"qa.agent.1796017015084@supportdesk.internal","newState":false,"actorEmail":"admin@supportdesk.com","previousState":true},"createdAt":"2026-11-30T05:36:55.622Z","actor":{"id":"00000001-0000-0000-0000-000000000001","name":"Alice Moreau","email":"alice.moreau@example.com","role":"CUSTOMER"}},{"id":"63217c7e-d66e-44b6-98d7-10569392fda7","actorId":"00000001-0000-0000-0000-000000000001","action":"USER_CREATED","targetType":"User","targetId":"6426da64-bf30-4f73-b35c-321b53536db4","details":{"role":"ADMIN","email":"self.deact.1796017015358@supportdesk.internal","createdBy":"admin@supportdesk.com"},"createdAt":"2026-11-30T05:36:55.615Z","actor":{"id":"00000001-0000-0000-0000-000000000001","name":"Alice Moreau","email":"alice.moreau@example.com","role":"CUSTOMER"}},{"id":"2203a77f-0e2f-41d2-be2f-8c156c1b400e","actorId":"00000001-0000-0000-0000-000000000001","action":"USER_CREATED","targetType":"User","targetId":"6d2b5550-9cd7-484f-9a5b-b63c04023fda","details":{"role":"AGENT","email":"qa.agent.1796017015084@supportdesk.internal","createdBy":"admin@supportdesk.com"},"createdAt":"2026-11-30T05:36:55.341Z","actor":{"id":"00000001-0000-0000-0000-000000000001","name":"Alice Moreau","email":"alice.moreau@example.com","role":"CUSTOMER"}},{"id":"5df426f4-64be-41ac-946b-a0c1f2da2850","actorId":"00000001-0000-0000-0000-000000000001","action":"TICKET_DELETED","targetType":"TICKET","targetId":"e834b2c3-b98f-4300-bb9f-5ece8e05f73f","details":{"title":"Disposable Ticket"},"createdAt":"2026-11-30T05:36:20.720Z","actor":{"id":"00000001-0000-0000-0000-000000000001","name":"Alice Moreau","email":"alice.moreau@example.com","role":"CUSTOMER"}},{"id":"12f3da1c-1c61-40b2-88d8-19eefb2feee6","actorId":"00000001-0000-0000-0000-000000000001","action":"TICKET_CREATED","targetType":"TICKET","targetId":"e834b2c3-b98f-4300-bb9f-5ece8e05f73f","details":{"title":"Disposable Ticket","category":null,"priority":"P3"},"createdAt":"2026-11-30T05:36:20.717Z","actor":{"id":"00000001-0000-0000-0000-000000000001","name":"Alice Moreau","email":"alice.moreau@example.com","role":"CUSTOMER"}},{"id":"4f74207b-73bb-44aa-b09b-47818e0721d3","actorId":"00000001-0000-0000-0000-000000000002","action":"TICKET_UPDATED","targetType":"TICKET","targetId":"ec47d6ec-9548-4628-81e5-e4d416874cdf","details":{"newStatus":"IN_PROGRESS","newAssigneeId":"00000001-0000-0000-0000-000000000002","previousStatus":"OPEN","previousAssigneeId":null},"createdAt":"2026-11-30T05:36:20.704Z","actor":{"id":"00000001-0000-0000-0000-000000000002","name":"Ben Okafor","email":"ben.okafor@example.com","role":"CUSTOMER"}},{"id":"657a47d4-244b-4f21-8a95-21c9643077cc","actorId":"66453aaa-2c06-46fb-be3b-cc549796b5f8","action":"TICKET_CREATED","targetType":"TICKET","targetId":"ec47d6ec-9548-4628-81e5-e4d416874cdf","details":{"title":"Cannot download billing invoice PDF","category":"Billing","priority":"P2"},"createdAt":"2026-11-30T05:36:20.659Z","actor":{"id":"66453aaa-2c06-46fb-be3b-cc549796b5f8","name":"QA Alice Customer","email":"qa.customer.1796016979547@example.com","role":"CUSTOMER"}},{"id":"e0ca962a-0b3e-482d-a8d3-2fc8e9119ea2","actorId":"00000001-0000-0000-0000-000000000001","action":"USER_DEACTIVATED","targetType":"User","targetId":"256d8854-5876-4861-8675-41483e17f26a","details":{"email":"qa.agent.1796016980117@supportdesk.internal","newState":false,"actorEmail":"admin@supportdesk.com","previousState":true},"createdAt":"2026-11-30T05:36:20.646Z","actor":{"id":"00000001-0000-0000-0000-000000000001","name":"Alice Moreau","email":"alice.moreau@example.com","role":"CUSTOMER"}},{"id":"5e1496f5-e836-4b29-a12f-e7c92ccaaf7c","actorId":"00000001-0000-0000-0000-000000000001","action":"USER_CREATED","targetType":"User","targetId":"36d68b09-cde2-4d67-9907-73097f33f039","details":{"role":"ADMIN","email":"self.deact.1796016980384@supportdesk.internal","createdBy":"admin@supportdesk.com"},"createdAt":"2026-11-30T05:36:20.639Z","actor":{"id":"00000001-0000-0000-0000-000000000001","name":"Alice Moreau","email":"alice.moreau@example.com","role":"CUSTOMER"}}]},"error":null,"meta":{}}
```
