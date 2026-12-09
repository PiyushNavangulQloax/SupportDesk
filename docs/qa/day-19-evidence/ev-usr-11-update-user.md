# Evidence: Admin Update User Profile

**Date:** 2026-11-30 05:36:55 UTC
**Request:** `PATCH /api/v1/users/6d2b5550-9cd7-484f-9a5b-b63c04023fda`
**Response Status:** `200`
**Latency:** `5.63 ms`

## Request Headers
```json
{
  "Authorization": "[REDACTED_BEARER]"
}
```

## Request Body
```json
{"name": "QA Managed Agent (Updated)"}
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
  "X-Request-Id": "a3dfc53d-9ee4-4fdc-bfe4-13123071e1e9",
  "Content-Type": "application/json; charset=utf-8",
  "Content-Length": "276",
  "ETag": "W/\"114-nGkn5XvsSMHRcPV/QAkvPAyU7Rw\"",
  "Date": "Mon, 30 Nov 2026 05:36:55 GMT",
  "Connection": "close"
}
```

## Response Body
```
{"data":{"id":"6d2b5550-9cd7-484f-9a5b-b63c04023fda","name":"QA Managed Agent (Updated)","email":"qa.agent.1796017015084@supportdesk.internal","role":"AGENT","isActive":true,"createdAt":"2026-11-30T05:36:55.336Z","updatedAt":"2026-11-30T05:36:55.356Z"},"error":null,"meta":{}}
```
