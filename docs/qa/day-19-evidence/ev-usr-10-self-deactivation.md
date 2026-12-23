# Evidence: Admin Self-Deactivation Guard

**Date:** 2026-11-30 05:18:09 UTC
**Request:** `PATCH /api/v1/users/00000001-0000-0000-0000-000000000008/status`
**Response Status:** `400`
**Latency:** `1.1 ms`

## Request Headers
```json
{
  "Authorization": "[REDACTED_BEARER]"
}
```

## Request Body
```json
{"isActive": false}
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
  "X-Request-Id": "38fabd82-ff9e-4533-a38c-9c3f871b47d1",
  "Content-Type": "application/json; charset=utf-8",
  "Content-Length": "175",
  "ETag": "W/\"af-q9RKHKLjLFbZ7UdfPF9K3DmuQJk\"",
  "Date": "Mon, 30 Nov 2026 05:18:09 GMT",
  "Connection": "close"
}
```

## Response Body
```
{"data":null,"error":{"code":"VALIDATION_ERROR","message":"Invalid request data","details":[{"path":"id","message":"Invalid user ID format: must be a valid UUID"}]},"meta":{}}
```
