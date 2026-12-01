# Evidence: Register Missing Name (OpenAPI Mismatch)

**Date:** 2026-11-30 05:36:54 UTC
**Request:** `POST /api/v1/auth/register`
**Response Status:** `400`
**Latency:** `1.71 ms`

## Request Headers
```json
{}
```

## Request Body
```json
{"email": "qa.noname.1796017014291@example.com", "password": "[REDACTED]"}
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
  "X-Request-Id": "6207a313-17c7-4abb-83bd-ac93def038cf",
  "Content-Type": "application/json; charset=utf-8",
  "Content-Length": "183",
  "ETag": "W/\"b7-CgkX7EuEx2BDPui6Cnp7K6ifEOQ\"",
  "Date": "Mon, 30 Nov 2026 05:36:54 GMT",
  "Connection": "close"
}
```

## Response Body
```
{"data":null,"error":{"code":"VALIDATION_ERROR","message":"Invalid request data","details":[{"path":"name","message":"Invalid input: expected string, received undefined"}]},"meta":{}}
```
