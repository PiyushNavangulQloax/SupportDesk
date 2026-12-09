# Evidence: Admin Delete Disposable Ticket

**Date:** 2026-11-30 05:36:55 UTC
**Request:** `DELETE /api/v1/tickets/24d5f848-2291-4dbe-b2a8-e9dbd6960f7f`
**Response Status:** `200`
**Latency:** `3.88 ms`

## Request Headers
```json
{
  "Authorization": "[REDACTED_BEARER]"
}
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
  "X-Request-Id": "5c397004-bcce-443d-8787-b17a4be509bc",
  "Content-Type": "application/json; charset=utf-8",
  "Content-Length": "92",
  "ETag": "W/\"5c-M4FyJuiPSLG/0dgpy0+hyMPVEGE\"",
  "Date": "Mon, 30 Nov 2026 05:36:55 GMT",
  "Connection": "close"
}
```

## Response Body
```
{"data":{"id":"24d5f848-2291-4dbe-b2a8-e9dbd6960f7f","deleted":true},"error":null,"meta":{}}
```
