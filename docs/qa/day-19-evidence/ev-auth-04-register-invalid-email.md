# Evidence: Register Invalid Email Format

**Date:** 2026-11-30 05:36:54 UTC
**Request:** `POST /api/v1/auth/register`
**Response Status:** `400`
**Latency:** `1.21 ms`

## Request Headers
```json
{}
```

## Request Body
```json
{"name": "Charlie", "email": "not-an-email", "password": "[REDACTED]"}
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
  "X-Request-Id": "c884c7eb-3725-43d7-9ba9-04f1d6092f2d",
  "Content-Type": "application/json; charset=utf-8",
  "Content-Length": "155",
  "ETag": "W/\"9b-YGK1bakHU9TsMhwplpmkzoxPafg\"",
  "Date": "Mon, 30 Nov 2026 05:36:54 GMT",
  "Connection": "close"
}
```

## Response Body
```
{"data":null,"error":{"code":"VALIDATION_ERROR","message":"Invalid request data","details":[{"path":"email","message":"Invalid email address"}]},"meta":{}}
```
