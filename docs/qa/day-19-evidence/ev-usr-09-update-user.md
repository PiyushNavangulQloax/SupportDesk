# Evidence: Admin Update User Profile

**Date:** 2026-11-30 05:18:09 UTC
**Request:** `PATCH /api/v1/users/2d284522-36bf-4e85-90fd-e422007f6ac1`
**Response Status:** `200`
**Latency:** `6.49 ms`

## Request Headers
```json
{
  "Authorization": "[REDACTED_BEARER]"
}
```

## Request Body
```json
{"name": "QA Senior Agent (Promoted)"}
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
  "X-Request-Id": "23dcd0da-a9e8-48cc-bf25-4ea678890e85",
  "Content-Type": "application/json; charset=utf-8",
  "Content-Length": "276",
  "ETag": "W/\"114-R0ZBuIy7+hoffKpsq8TUCVQ30zQ\"",
  "Date": "Mon, 30 Nov 2026 05:18:09 GMT",
  "Connection": "close"
}
```

## Response Body
```
{"data":{"id":"2d284522-36bf-4e85-90fd-e422007f6ac1","name":"QA Senior Agent (Promoted)","email":"qa.agent.1796015889449@supportdesk.internal","role":"AGENT","isActive":true,"createdAt":"2026-11-30T05:18:09.702Z","updatedAt":"2026-11-30T05:18:09.723Z"},"error":null,"meta":{}}
```
