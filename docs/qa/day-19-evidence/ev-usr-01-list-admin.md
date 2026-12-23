# Evidence: Admin List Users

**Date:** 2026-11-30 05:36:55 UTC
**Request:** `GET /api/v1/users?page=1&limit=10`
**Response Status:** `200`
**Latency:** `16.8 ms`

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
  "X-Request-Id": "374f3267-b687-47c9-b9cc-057f924dfc5c",
  "Content-Type": "application/json; charset=utf-8",
  "Content-Length": "2462",
  "ETag": "W/\"99e-mJs0DQdaVFR2CKj5jK4e6Q9PLUo\"",
  "Date": "Mon, 30 Nov 2026 05:36:55 GMT",
  "Connection": "close"
}
```

## Response Body
```
{"data":[{"id":"1a629992-6057-4085-8ddd-17a99e8828c3","name":"QA Alice Customer","email":"qa.customer.1796017013995@example.com","role":"CUSTOMER","isActive":true,"createdAt":"2026-11-30T05:36:54.285Z","updatedAt":"2026-11-30T05:36:54.285Z"},{"id":"36d68b09-cde2-4d67-9907-73097f33f039","name":"Self Deact Admin","email":"self.deact.1796016980384@supportdesk.internal","role":"ADMIN","isActive":true,"createdAt":"2026-11-30T05:36:20.636Z","updatedAt":"2026-11-30T05:36:20.636Z"},{"id":"256d8854-5876-4861-8675-41483e17f26a","name":"QA Managed Agent (Updated)","email":"qa.agent.1796016980117@supportdesk.internal","role":"AGENT","isActive":false,"createdAt":"2026-11-30T05:36:20.367Z","updatedAt":"2026-11-30T05:36:20.644Z"},{"id":"66453aaa-2c06-46fb-be3b-cc549796b5f8","name":"QA Alice Customer","email":"qa.customer.1796016979547@example.com","role":"CUSTOMER","isActive":true,"createdAt":"2026-11-30T05:36:19.822Z","updatedAt":"2026-11-30T05:36:19.822Z"},{"id":"e9753d0c-e9de-482a-a2ab-f4a8d79547f0","name":"Alex Senior Agent (Updated)","email":"alex.agent.1796016579917@supportdesk.internal","role":"AGENT","isActive":true,"createdAt":"2026-11-30T05:29:40.172Z","updatedAt":"2026-11-30T05:29:40.221Z"},{"id":"4b9b546e-f276-48ef-a3b5-a35418fe6949","name":"Jane QA Customer","email":"qa.customer.1796016579319@example.com","role":"CUSTOMER","isActive":true,"createdAt":"2026-11-30T05:29:39.608Z","updatedAt":"2026-11-30T05:29:39.608Z"},{"id":"f8c1cfd2-0a87-496f-b5a1-b308544ce9c5","name":"Alex Senior Agent (Updated)","email":"qa.customer.1796016554268@example.com","role":"AGENT","isActive":true,"createdAt":"2026-11-30T05:29:14.548Z","updatedAt":"2026-11-30T05:29:14.908Z"},{"id":"2fb2fd9b-b407-4345-bf2f-d1959debf678","name":"Alex Senior Agent (Updated)","email":"alex.agent.qa@supportdesk.internal","role":"AGENT","isActive":true,"createdAt":"2026-11-30T05:27:17.390Z","updatedAt":"2026-11-30T05:27:17.447Z"},{"id":"a066c41b-eeb9-4bd7-b965-25314fa3b733","name":"Jane QA Customer","email":"qa.customer.1796016436520@example.com","role":"CUSTOMER","isActive":true,"createdAt":"2026-11-30T05:27:16.816Z","updatedAt":"2026-11-30T05:27:16.816Z"},{"id":"2d284522-36bf-4e85-90fd-e422007f6ac1","name":"QA Senior Agent (Promoted)","email":"qa.agent.1796015889449@supportdesk.internal","role":"AGENT","isActive":false,"createdAt":"2026-11-30T05:18:09.702Z","updatedAt":"2026-11-30T05:18:09.732Z"}],"error":null,"meta":{"page":1,"limit":10,"total":33,"totalPages":4}}
```
