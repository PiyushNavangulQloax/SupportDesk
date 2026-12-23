# Evidence: Customer Self-Assign Forbidden

**Date:** 2026-11-30 05:36:55 UTC
**Request:** `POST /api/v1/tickets`
**Response Status:** `403`
**Latency:** `0.86 ms`

## Request Headers
```json
{
  "Authorization": "[REDACTED_BEARER]"
}
```

## Request Body
```json
{"assigneeId": "00000001-0000-0000-0000-000000000002"}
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
  "X-Request-Id": "0eba4e09-9da0-4cc3-a1f0-249a0f761ef8",
  "Content-Type": "application/json; charset=utf-8",
  "Content-Length": "120",
  "ETag": "W/\"78-aYFEY75m78e+JXbI2+sva17T4f4\"",
  "Date": "Mon, 30 Nov 2026 05:36:55 GMT",
  "Connection": "close"
}
```

## Response Body
```
{"data":null,"error":{"code":"FORBIDDEN","message":"Customers are not permitted to assign tickets to agents"},"meta":{}}
```
