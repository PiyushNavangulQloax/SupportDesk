# Evidence: Staff List Comments Includes Internal

**Date:** 2026-11-30 05:36:55 UTC
**Request:** `GET /api/v1/tickets/6624b716-8087-400d-9d3d-9a87a0e56d3b/comments`
**Response Status:** `200`
**Latency:** `2.91 ms`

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
  "X-Request-Id": "446a66f2-9103-497e-9204-9ecd7401350d",
  "Content-Type": "application/json; charset=utf-8",
  "Content-Length": "1264",
  "ETag": "W/\"4f0-mZwnvJJQi29y0LfQDwJdQJ/LbGM\"",
  "Date": "Mon, 30 Nov 2026 05:36:55 GMT",
  "Connection": "close"
}
```

## Response Body
```
{"data":[{"id":"02bbf770-1de0-45aa-a3a6-c9ba7786ebb1","ticketId":"6624b716-8087-400d-9d3d-9a87a0e56d3b","authorId":"1a629992-6057-4085-8ddd-17a99e8828c3","body":"Comment protecting ticket","isInternal":false,"createdAt":"2026-11-30T05:36:55.694Z","author":{"id":"1a629992-6057-4085-8ddd-17a99e8828c3","name":"QA Alice Customer","email":"qa.customer.1796017013995@example.com","role":"CUSTOMER"}},{"id":"087467bb-a567-4943-9f3d-ab7b79c39660","ticketId":"6624b716-8087-400d-9d3d-9a87a0e56d3b","authorId":"1a629992-6057-4085-8ddd-17a99e8828c3","body":"Here is additional context regarding the payment gateway timeout.","isInternal":false,"createdAt":"2026-11-30T05:36:55.709Z","author":{"id":"1a629992-6057-4085-8ddd-17a99e8828c3","name":"QA Alice Customer","email":"qa.customer.1796017013995@example.com","role":"CUSTOMER"}},{"id":"61940910-f844-4f85-85a9-5fbe2c73b7f8","ticketId":"6624b716-8087-400d-9d3d-9a87a0e56d3b","authorId":"00000001-0000-0000-0000-000000000002","body":"Staff Internal Note: Stripe logs show webhook endpoint timeout on server EU-2.","isInternal":true,"createdAt":"2026-11-30T05:36:55.715Z","author":{"id":"00000001-0000-0000-0000-000000000002","name":"Ben Okafor","email":"ben.okafor@example.com","role":"CUSTOMER"}}],"error":null,"meta":{}}
```
