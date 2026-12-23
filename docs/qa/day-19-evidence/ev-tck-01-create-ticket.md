# Evidence: Customer Create Ticket

**Date:** 2026-11-30 05:36:55 UTC
**Request:** `POST /api/v1/tickets`
**Response Status:** `201`
**Latency:** `8.8 ms`

## Request Headers
```json
{
  "Authorization": "[REDACTED_BEARER]"
}
```

## Request Body
```json
{"title": "Cannot download billing invoice PDF", "description": "Getting error 403 when trying to download November invoice PDF.", "priority": "P2", "category": "Billing"}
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
  "X-Request-Id": "700e3c71-0050-4821-847f-8a69e334470b",
  "Content-Type": "application/json; charset=utf-8",
  "Content-Length": "570",
  "ETag": "W/\"23a-98nJwDaSjz77pX4RXaGYJB9/Ldg\"",
  "Date": "Mon, 30 Nov 2026 05:36:55 GMT",
  "Connection": "close"
}
```

## Response Body
```
{"data":{"id":"6624b716-8087-400d-9d3d-9a87a0e56d3b","title":"Cannot download billing invoice PDF","description":"Getting error 403 when trying to download November invoice PDF.","status":"OPEN","priority":"P2","category":"Billing","createdById":"1a629992-6057-4085-8ddd-17a99e8828c3","assigneeId":null,"slaDueAt":null,"createdAt":"2026-11-30T05:36:55.635Z","updatedAt":"2026-11-30T05:36:55.635Z","createdBy":{"id":"1a629992-6057-4085-8ddd-17a99e8828c3","name":"QA Alice Customer","email":"qa.customer.1796017013995@example.com"},"assignee":null},"error":null,"meta":{}}
```
