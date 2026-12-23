# Evidence: Register Duplicate Email Conflict

**Date:** 2026-11-30 05:36:54 UTC
**Request:** `POST /api/v1/auth/register`
**Response Status:** `409`
**Latency:** `2.89 ms`

## Request Headers
```json
{}
```

## Request Body
```json
{"name": "QA Alice Customer", "email": "qa.customer.1796017013995@example.com", "password": "[REDACTED]"}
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
  "X-Request-Id": "5108367a-4886-4289-a234-81a535063442",
  "Content-Type": "application/json; charset=utf-8",
  "Content-Length": "99",
  "ETag": "W/\"63-QTuYsERbTTsbF3TeJ7Z2fxwMNz8\"",
  "Date": "Mon, 30 Nov 2026 05:36:54 GMT",
  "Connection": "close"
}
```

## Response Body
```
{"data":null,"error":{"code":"CONFLICT","message":"User with this email already exists"},"meta":{}}
```
