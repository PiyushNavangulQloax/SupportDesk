# Evidence: Create Ticket Missing Description

**Date:** 2026-11-30 05:36:55 UTC
**Request:** `POST /api/v1/tickets`
**Response Status:** `400`
**Latency:** `0.63 ms`

## Request Headers
```json
{
  "Authorization": "[REDACTED_BEARER]"
}
```

## Request Body
```json
{"title": "Valid Ticket Title"}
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
  "X-Request-Id": "77a15a0b-12e4-4217-8542-5f36caf9b604",
  "Content-Type": "application/json; charset=utf-8",
  "Content-Length": "190",
  "ETag": "W/\"be-O9rBuiA8o9VdRErO/lbqBrJidXQ\"",
  "Date": "Mon, 30 Nov 2026 05:36:55 GMT",
  "Connection": "close"
}
```

## Response Body
```
{"data":null,"error":{"code":"VALIDATION_ERROR","message":"Invalid request data","details":[{"path":"description","message":"Invalid input: expected string, received undefined"}]},"meta":{}}
```
