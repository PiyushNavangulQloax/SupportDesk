# Evidence: Agent Create User Forbidden

**Date:** 2026-11-30 05:36:55 UTC
**Request:** `POST /api/v1/users`
**Response Status:** `403`
**Latency:** `1.21 ms`

## Request Headers
```json
{
  "Authorization": "[REDACTED_BEARER]"
}
```

## Request Body
```json
{"name": "QA Managed Agent", "email": "qa.agent.1796017015084@supportdesk.internal", "password": "[REDACTED]", "role": "AGENT"}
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
  "X-Request-Id": "3a17fdec-611d-40fe-b1f6-0b3ba8024766",
  "Content-Type": "application/json; charset=utf-8",
  "Content-Length": "201",
  "ETag": "W/\"c9-oaUaMmuR7YeKh228nVKE/aKZJ+E\"",
  "Date": "Mon, 30 Nov 2026 05:36:55 GMT",
  "Connection": "close"
}
```

## Response Body
```
{"data":null,"error":{"code":"FORBIDDEN","message":"Access forbidden: user role 'AGENT' is not permitted to access this resource","details":{"requiredRoles":["ADMIN"],"currentRole":"AGENT"}},"meta":{}}
```
