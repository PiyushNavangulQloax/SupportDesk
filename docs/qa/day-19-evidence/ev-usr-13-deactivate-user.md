# Evidence: Admin Deactivate Other User

**Date:** 2026-11-30 05:36:55 UTC
**Request:** `PATCH /api/v1/users/6d2b5550-9cd7-484f-9a5b-b63c04023fda/status`
**Response Status:** `200`
**Latency:** `5.16 ms`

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
  "X-Request-Id": "1f72bae8-6315-4fe1-aedb-45a8a8555df5",
  "Content-Type": "application/json; charset=utf-8",
  "Content-Length": "277",
  "ETag": "W/\"115-6KU/7dtZMMVKoWL41LnnsltGx4I\"",
  "Date": "Mon, 30 Nov 2026 05:36:55 GMT",
  "Connection": "close"
}
```

## Response Body
```
{"data":{"id":"6d2b5550-9cd7-484f-9a5b-b63c04023fda","name":"QA Managed Agent (Updated)","email":"qa.agent.1796017015084@supportdesk.internal","role":"AGENT","isActive":false,"createdAt":"2026-11-30T05:36:55.336Z","updatedAt":"2026-11-30T05:36:55.621Z"},"error":null,"meta":{}}
```
