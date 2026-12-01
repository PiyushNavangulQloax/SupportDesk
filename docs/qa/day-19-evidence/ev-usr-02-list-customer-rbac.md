# Evidence: Customer List Users RBAC Blocked

**Date:** 2026-11-30 05:36:55 UTC
**Request:** `GET /api/v1/users`
**Response Status:** `403`
**Latency:** `1.08 ms`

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
  "X-Request-Id": "4a25468a-a829-4398-b7bf-5b988f89ae74",
  "Content-Type": "application/json; charset=utf-8",
  "Content-Length": "207",
  "ETag": "W/\"cf-E3S1DD60fbLf4HW08+vmH7Z/uxo\"",
  "Date": "Mon, 30 Nov 2026 05:36:55 GMT",
  "Connection": "close"
}
```

## Response Body
```
{"data":null,"error":{"code":"FORBIDDEN","message":"Access forbidden: user role 'CUSTOMER' is not permitted to access this resource","details":{"requiredRoles":["ADMIN"],"currentRole":"CUSTOMER"}},"meta":{}}
```
