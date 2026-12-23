# Evidence: Valid Login Admin

**Date:** 2026-11-30 05:36:54 UTC
**Request:** `POST /api/v1/auth/login`
**Response Status:** `200`
**Latency:** `253.32 ms`

## Request Headers
```json
{}
```

## Request Body
```json
{"email": "admin@supportdesk.com", "password": "[REDACTED]"}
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
  "X-Request-Id": "6ffcb677-4889-4d9b-b0ec-47c6a907373a",
  "RateLimit-Policy": "5;w=900",
  "RateLimit-Limit": "5",
  "RateLimit-Remaining": "4",
  "RateLimit-Reset": "900",
  "Content-Type": "application/json; charset=utf-8",
  "Content-Length": "526",
  "ETag": "W/\"20e-IT3nqeG1/uTaTGWE8QhLtWTcdjs\"",
  "Date": "Mon, 30 Nov 2026 05:36:54 GMT",
  "Connection": "close"
}
```

## Response Body
```
{"data":{"user":{"id":"00000001-0000-0000-0000-000000000008","name":"SupportDesk Admin","email":"admin@supportdesk.com","role":"ADMIN","isActive":true,"createdAt":"2026-11-27T04:49:51.360Z","updatedAt":"2026-11-27T05:07:33.349Z"},"accessToken":"eyJ***[REDACTED_JWT]***"},"error":null,"meta":{}}
```
