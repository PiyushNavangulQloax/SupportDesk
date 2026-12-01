# Evidence: Customer Internal Comment Forbidden

**Date:** 2026-11-30 05:36:55 UTC
**Request:** `POST /api/v1/tickets/6624b716-8087-400d-9d3d-9a87a0e56d3b/comments`
**Response Status:** `403`
**Latency:** `1.99 ms`

## Request Headers
```json
{
  "Authorization": "[REDACTED_BEARER]"
}
```

## Request Body
```json
{"body": "Attempting to create private staff note as customer.", "isInternal": true}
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
  "X-Request-Id": "fac5b344-532b-4781-8944-a9ce9084b58a",
  "Content-Type": "application/json; charset=utf-8",
  "Content-Length": "120",
  "ETag": "W/\"78-x3JirqIxbBpvaJEvWRvsVUUxABU\"",
  "Date": "Mon, 30 Nov 2026 05:36:55 GMT",
  "Connection": "close"
}
```

## Response Body
```
{"data":null,"error":{"code":"FORBIDDEN","message":"Customers are not permitted to create internal comments"},"meta":{}}
```
