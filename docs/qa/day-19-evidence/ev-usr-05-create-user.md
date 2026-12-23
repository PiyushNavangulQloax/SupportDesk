# Evidence: Admin Create User

**Date:** 2026-11-30 05:36:55 UTC
**Request:** `POST /api/v1/users`
**Response Status:** `201`
**Latency:** `259.49 ms`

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
  "X-Request-Id": "d82f44cc-0297-46a9-9d1e-a4b17dc810d2",
  "Content-Type": "application/json; charset=utf-8",
  "Content-Length": "266",
  "ETag": "W/\"10a-oPHbGL/oZZ/unLKU3m0VRhgF31E\"",
  "Date": "Mon, 30 Nov 2026 05:36:55 GMT",
  "Connection": "close"
}
```

## Response Body
```
{"data":{"id":"6d2b5550-9cd7-484f-9a5b-b63c04023fda","name":"QA Managed Agent","email":"qa.agent.1796017015084@supportdesk.internal","role":"AGENT","isActive":true,"createdAt":"2026-11-30T05:36:55.336Z","updatedAt":"2026-11-30T05:36:55.336Z"},"error":null,"meta":{}}
```
