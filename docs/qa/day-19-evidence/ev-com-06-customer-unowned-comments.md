# Evidence: Customer Comments Unowned Ticket Anti-Enumeration

**Date:** 2026-11-30 05:36:55 UTC
**Request:** `GET /api/v1/tickets/00000002-0000-0000-0000-000000000001/comments`
**Response Status:** `404`
**Latency:** `1.64 ms`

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
  "X-Request-Id": "d0c00a24-a599-4173-a795-a1999bc313c4",
  "Content-Type": "application/json; charset=utf-8",
  "Content-Length": "81",
  "ETag": "W/\"51-828xcEqKeV6Gby1baw4RIC3Mhg8\"",
  "Date": "Mon, 30 Nov 2026 05:36:55 GMT",
  "Connection": "close"
}
```

## Response Body
```
{"data":null,"error":{"code":"NOT_FOUND","message":"Ticket not found"},"meta":{}}
```
