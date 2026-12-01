# Evidence: System Health Check

**Date:** 2026-11-30 05:36:53 UTC
**Request:** `GET /health`
**Response Status:** `200`
**Latency:** `79.71 ms`

## Request Headers
```json
{}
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
  "X-Request-Id": "3a20f095-4a3e-4ca4-b7fe-81bc91bd3c78",
  "Content-Type": "application/json; charset=utf-8",
  "Content-Length": "200",
  "ETag": "W/\"c8-pNaEJc+TP9erUaUbQ00lDomuMMA\"",
  "Date": "Mon, 30 Nov 2026 05:36:53 GMT",
  "Connection": "close"
}
```

## Response Body
```
{"data":{"status":"ok","uptime":18.249423458,"timestamp":"2026-11-30T05:36:53.986Z","checks":{"database":{"status":"up","latencyMs":64},"redis":{"status":"up","latencyMs":58}}},"error":null,"meta":{}}
```
