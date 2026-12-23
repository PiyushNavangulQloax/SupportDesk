# Evidence: Seed User UUID Validation Defect (D-08)

**Date:** 2026-11-30 05:36:55 UTC
**Request:** `GET /api/v1/users/00000001-0000-0000-0000-000000000008`
**Response Status:** `400`
**Latency:** `0.76 ms`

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
  "X-Request-Id": "b22b11df-db0f-489b-a0f4-b6674281794a",
  "Content-Type": "application/json; charset=utf-8",
  "Content-Length": "175",
  "ETag": "W/\"af-q9RKHKLjLFbZ7UdfPF9K3DmuQJk\"",
  "Date": "Mon, 30 Nov 2026 05:36:55 GMT",
  "Connection": "close"
}
```

## Response Body
```
{"data":null,"error":{"code":"VALIDATION_ERROR","message":"Invalid request data","details":[{"path":"id","message":"Invalid user ID format: must be a valid UUID"}]},"meta":{}}
```
