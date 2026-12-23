# Evidence: Unauthenticated Audit Logs

**Date:** 2026-11-30 05:36:57 UTC
**Request:** `GET /api/v1/audit-logs`
**Response Status:** `401`
**Latency:** `0.86 ms`

## Request Headers
```json
{}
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
  "X-Request-Id": "8dc9368a-27da-4c91-b10a-d5ed4bebc20e",
  "Content-Type": "application/json; charset=utf-8",
  "Content-Length": "99",
  "ETag": "W/\"63-JxsFiVHfs+HG5KWEgo3unDksfbg\"",
  "Date": "Mon, 30 Nov 2026 05:36:57 GMT",
  "Connection": "close"
}
```

## Response Body
```
{"data":null,"error":{"code":"UNAUTHORIZED","message":"Authorization header is missing"},"meta":{}}
```
