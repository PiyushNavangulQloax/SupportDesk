# Evidence: Admin Audit Logs Allowed

**Date:** 2026-11-30 05:36:57 UTC
**Request:** `GET /api/v1/audit-logs`
**Response Status:** `200`
**Latency:** `8.14 ms`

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
  "X-Request-Id": "22bc4bcc-9476-4c60-8401-0d74c7129a34",
  "Content-Type": "application/json; charset=utf-8",
  "Content-Length": "4688",
  "ETag": "W/\"1250-n/ZAunoRueZMrX3Xa9DGwc5c3p0\"",
  "Date": "Mon, 30 Nov 2026 05:36:57 GMT",
  "Connection": "close"
}
```

## Response Body
```
{"data":[{"id":"753719a4-1b78-4b53-a079-78ad9a75acd4","actorId":"00000001-0000-0000-0000-000000000001","action":"TICKET_DELETED","targetType":"TICKET","targetId":"24d5f848-2291-4dbe-b2a8-e9dbd6960f7f","details":{"title":"Disposable Ticket"},"createdAt":"2026-11-30T05:36:55.707Z","actor":{"id":"00000001-0000-0000-0000-000000000001","name":"Alice Moreau","email":"alice.moreau@example.com","role":"CUSTOMER"}},{"id":"ef7a926e-5bd0-44a8-b6fa-968270b76fbe","actorId":"00000001-0000-0000-0000-000000000001","action":"TICKET_CREATED","targetType":"TICKET","targetId":"24d5f848-2291-4dbe-b2a8-e9dbd6960f7f","details":{"title":"Disposable Ticket","category":null,"priority":"P3"},"createdAt":"2026-11-30T05:36:55.703Z","actor":{"id":"00000001-0000-0000-0000-000000000001","name":"Alice Moreau","email":"alice.moreau@example.com","role":"CUSTOMER"}},{"id":"3fc704c0-8b53-4709-9278-14e9f11b16fc","actorId":"00000001-0000-0000-0000-000000000002","action":"TICKET_UPDATED","targetType":"TICKET","targetId":"6624b716-8087-400d-9d3d-9a87a0e56d3b","details":{"newStatus":"IN_PROGRESS","newAssigneeId":"00000001-0000-0000-0000-000000000002","previousStatus":"OPEN","previousAssigneeId":null},"createdAt":"2026-11-30T05:36:55.688Z","actor":{"id":"00000001-0000-0000-0000-000000000002","name":"Ben Okafor","email":"ben.okafor@example.com","role":"CUSTOMER"}},{"id":"fd0cdbc1-977d-475f-ac41-2767bda0927d","actorId":"1a629992-6057-4085-8ddd-17a99e8828c3","action":"TICKET_CREATED","targetType":"TICKET","targetId":"6624b716-8087-400d-9d3d-9a87a0e56d3b","details":{"title":"Cannot download billing invoice PDF","category":"Billing","priority":"P2"},"createdAt":"2026-11-30T05:36:55.641Z","actor":{"id":"1a629992-6057-4085-8ddd-17a99e8828c3","name":"QA Alice Customer","email":"qa.customer.1796017013995@example.com","role":"CUSTOMER"}},{"id":"7ab3dbb1-7a6d-4a35-afb1-c003db2596a3","actorId":"00000001-0000-0000-0000-000000000001","action":"USER_DEACTIVATED","targetType":"User","targetId":"6d2b5550-9cd7-484f-9a5b-b63c04023fda","details":{"email":"qa.agent.1796017015084@supportdesk.internal","newState":false,"actorEmail":"admin@supportdesk.com","previousState":true},"createdAt":"2026-11-30T05:36:55.622Z","actor":{"id":"00000001-0000-0000-0000-000000000001","name":"Alice Moreau","email":"alice.moreau@example.com","role":"CUSTOMER"}},{"id":"63217c7e-d66e-44b6-98d7-10569392fda7","actorId":"00000001-0000-0000-0000-000000000001","action":"USER_CREATED","targetType":"User","targetId":"6426da64-bf30-4f73-b35c-321b53536db4","details":{"role":"ADMIN","email":"self.deact.1796017015358@supportdesk.internal","createdBy":"admin@supportdesk.com"},"createdAt":"2026-11-30T05:36:55.615Z","actor":{"id":"00000001-0000-0000-0000-000000000001","name":"Alice Moreau","email":"alice.moreau@example.com","role":"CUSTOMER"}},{"id":"2203a77f-0e2f-41d2-be2f-8c156c1b400e","actorId":"00000001-0000-0000-0000-000000000001","action":"USER_CREATED","targetType":"User","targetId":"6d2b5550-9cd7-484f-9a5b-b63c04023fda","details":{"role":"AGENT","email":"qa.agent.1796017015084@supportdesk.internal","createdBy":"admin@supportdesk.com"},"createdAt":"2026-11-30T05:36:55.341Z","actor":{"id":"00000001-0000-0000-0000-000000000001","name":"Alice Moreau","email":"alice.moreau@example.com","role":"CUSTOMER"}},{"id":"5df426f4-64be-41ac-946b-a0c1f2da2850","actorId":"00000001-0000-0000-0000-000000000001","action":"TICKET_DELETED","targetType":"TICKET","targetId":"e834b2c3-b98f-4300-bb9f-5ece8e05f73f","details":{"title":"Disposable Ticket"},"createdAt":"2026-11-30T05:36:20.720Z","actor":{"id":"00000001-0000-0000-0000-000000000001","name":"Alice Moreau","email":"alice.moreau@example.com","role":"CUSTOMER"}},{"id":"12f3da1c-1c61-40b2-88d8-19eefb2feee6","actorId":"00000001-0000-0000-0000-000000000001","action":"TICKET_CREATED","targetType":"TICKET","targetId":"e834b2c3-b98f-4300-bb9f-5ece8e05f73f","details":{"title":"Disposable Ticket","category":null,"priority":"P3"},"createdAt":"2026-11-30T05:36:20.717Z","actor":{"id":"00000001-0000-0000-0000-000000000001","name":"Alice Moreau","email":"alice.moreau@example.com","role":"CUSTOMER"}},{"id":"4f74207b-73bb-44aa-b09b-47818e0721d3","actorId":"00000001-0000-0000-0000-000000000002","action":"TICKET_UPDATED","targetType":"TICKET","targetId":"ec47d6ec-9548-4628-81e5-e4d416874cdf","details":{"newStatus":"IN_PROGRESS","newAssigneeId":"00000001-0000-0000-0000-000000000002","previousStatus":"OPEN","previousAssigneeId":null},"createdAt":"2026-11-30T05:36:20.704Z","actor":{"id":"00000001-0000-0000-0000-000000000002","name":"Ben Okafor","email":"ben.okafor@example.com","role":"CUSTOMER"}}],"error":null,"meta":{"pagination":{"page":1,"limit":10,"total":91,"totalPages":10}}}
```
