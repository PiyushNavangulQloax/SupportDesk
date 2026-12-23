# Evidence: Customer Audit Logs Forbidden

**Date:** 2026-11-30 05:36:57 UTC
**Request:** `GET /api/v1/audit-logs`
**Response Status:** `403`
**Latency:** `2.94 ms`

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
  "X-Request-Id": "0ff7d086-b01e-4a71-99b6-9314e2268065",
  "Content-Type": "application/json; charset=utf-8",
  "Content-Length": "207",
  "ETag": "W/\"cf-E3S1DD60fbLf4HW08+vmH7Z/uxo\"",
  "Date": "Mon, 30 Nov 2026 05:36:57 GMT",
  "Connection": "close"
}
```

## Response Body
```
{"data":null,"error":{"code":"FORBIDDEN","message":"Access forbidden: user role 'CUSTOMER' is not permitted to access this resource","details":{"requiredRoles":["ADMIN"],"currentRole":"CUSTOMER"}},"meta":{}}
```
