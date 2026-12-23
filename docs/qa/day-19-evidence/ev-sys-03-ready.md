# Evidence: Readiness Probe

**Date:** 2026-11-30 05:36:53 UTC
**Request:** `GET /health/ready`
**Response Status:** `200`
**Latency:** `1.96 ms`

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
  "X-Request-Id": "ecc7e392-402f-4b1a-ae48-812b9eebe40a",
  "Content-Type": "application/json; charset=utf-8",
  "Content-Length": "118",
  "ETag": "W/\"76-M+HP5upGOpxfZ/6Sb1BgES8Y+pc\"",
  "Date": "Mon, 30 Nov 2026 05:36:53 GMT",
  "Connection": "close"
}
```

## Response Body
```
{"data":{"status":"ready","database":"up","redis":"up","timestamp":"2026-11-30T05:36:53.992Z"},"error":null,"meta":{}}
```
