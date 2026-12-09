# Evidence: Customer Update Status Forbidden

**Date:** 2026-11-30 05:36:55 UTC
**Request:** `PATCH /api/v1/tickets/6624b716-8087-400d-9d3d-9a87a0e56d3b`
**Response Status:** `403`
**Latency:** `2.03 ms`

## Request Headers
```json
{
  "Authorization": "[REDACTED_BEARER]"
}
```

## Request Body
```json
{"status": "RESOLVED"}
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
  "X-Request-Id": "a655151b-2359-4c87-98ea-8b531ae842c0",
  "Content-Type": "application/json; charset=utf-8",
  "Content-Length": "114",
  "ETag": "W/\"72-N6f9va+0GrCiurPvCT66mS5Jaeg\"",
  "Date": "Mon, 30 Nov 2026 05:36:55 GMT",
  "Connection": "close"
}
```

## Response Body
```
{"data":null,"error":{"code":"FORBIDDEN","message":"Customers cannot update ticket status or assignee"},"meta":{}}
```
