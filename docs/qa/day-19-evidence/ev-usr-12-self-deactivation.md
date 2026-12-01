# Evidence: Admin Self-Deactivation Guard (v4 UUID)

**Date:** 2026-11-30 05:36:55 UTC
**Request:** `PATCH /api/v1/users/6426da64-bf30-4f73-b35c-321b53536db4/status`
**Response Status:** `400`
**Latency:** `1.32 ms`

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
  "X-Request-Id": "2a0e9fe2-fd26-47f6-8740-818822eb5170",
  "Content-Type": "application/json; charset=utf-8",
  "Content-Length": "115",
  "ETag": "W/\"73-mBHfww4Zr3KsGlHrkZ1Tw+pXeP0\"",
  "Date": "Mon, 30 Nov 2026 05:36:55 GMT",
  "Connection": "close"
}
```

## Response Body
```
{"data":null,"error":{"code":"BAD_REQUEST","message":"Cannot deactivate your own administrator account"},"meta":{}}
```
