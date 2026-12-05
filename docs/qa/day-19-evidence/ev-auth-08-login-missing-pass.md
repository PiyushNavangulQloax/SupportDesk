# Evidence: Login Missing Password

**Date:** 2026-11-30 05:36:54 UTC
**Request:** `POST /api/v1/auth/login`
**Response Status:** `400`
**Latency:** `1.22 ms`

## Request Headers
```json
{}
```

## Request Body
```json
{"email": "admin@supportdesk.com"}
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
  "X-Request-Id": "778cc59a-a64e-480d-b3c7-6b6c5dfae5d4",
  "RateLimit-Policy": "5;w=900",
  "RateLimit-Limit": "5",
  "RateLimit-Remaining": "2",
  "RateLimit-Reset": "900",
  "Content-Type": "application/json; charset=utf-8",
  "Content-Length": "187",
  "ETag": "W/\"bb-g/rEbg1+yfaNoES9OtbDsKxgJVA\"",
  "Date": "Mon, 30 Nov 2026 05:36:54 GMT",
  "Connection": "close"
}
```

## Response Body
```
{"data":null,"error":{"code":"VALIDATION_ERROR","message":"Invalid request data","details":[{"path":"password","message":"Invalid input: expected string, received undefined"}]},"meta":{}}
```
