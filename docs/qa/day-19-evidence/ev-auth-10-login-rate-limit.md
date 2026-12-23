# Evidence: Login Rate Limit Exceeded (429)

**Date:** 2026-11-30 05:36:55 UTC
**Request:** `POST /api/v1/auth/login`
**Response Status:** `429`
**Latency:** `1.31 ms`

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
  "X-Request-Id": "3485a1c6-4842-4edf-b117-d2bfbc63e53c",
  "RateLimit-Policy": "5;w=900",
  "RateLimit-Limit": "5",
  "RateLimit-Remaining": "0",
  "RateLimit-Reset": "900",
  "Retry-After": "900",
  "Content-Type": "application/json; charset=utf-8",
  "Content-Length": "144",
  "ETag": "W/\"90-NjyhPu3zy8AGBRqj9i/tMciQlmM\"",
  "Date": "Mon, 30 Nov 2026 05:36:55 GMT",
  "Connection": "close"
}
```

## Response Body
```
{"data":null,"error":{"code":"TOO_MANY_REQUESTS","message":"Too many login attempts from this IP, please try again after 15 minutes"},"meta":{}}
```
