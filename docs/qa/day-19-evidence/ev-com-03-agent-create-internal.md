# Evidence: Agent Create Internal Note

**Date:** 2026-11-30 05:36:55 UTC
**Request:** `POST /api/v1/tickets/6624b716-8087-400d-9d3d-9a87a0e56d3b/comments`
**Response Status:** `201`
**Latency:** `3.62 ms`

## Request Headers
```json
{
  "Authorization": "[REDACTED_BEARER]"
}
```

## Request Body
```json
{"body": "Staff Internal Note: Stripe logs show webhook endpoint timeout on server EU-2.", "isInternal": true}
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
  "X-Request-Id": "5b7e07b7-2033-4c9a-b834-90746c4f6998",
  "Content-Type": "application/json; charset=utf-8",
  "Content-Length": "448",
  "ETag": "W/\"1c0-WrEviThDb+D1JIFKEuxQphYRBHk\"",
  "Date": "Mon, 30 Nov 2026 05:36:55 GMT",
  "Connection": "close"
}
```

## Response Body
```
{"data":{"id":"61940910-f844-4f85-85a9-5fbe2c73b7f8","ticketId":"6624b716-8087-400d-9d3d-9a87a0e56d3b","authorId":"00000001-0000-0000-0000-000000000002","body":"Staff Internal Note: Stripe logs show webhook endpoint timeout on server EU-2.","isInternal":true,"createdAt":"2026-11-30T05:36:55.715Z","author":{"id":"00000001-0000-0000-0000-000000000002","name":"Ben Okafor","email":"ben.okafor@example.com","role":"CUSTOMER"}},"error":null,"meta":{}}
```
