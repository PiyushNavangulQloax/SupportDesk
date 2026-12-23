# Evidence: Staff AI Auto-Categorize

**Date:** 2026-11-30 05:36:56 UTC
**Request:** `POST /api/v1/tickets/6624b716-8087-400d-9d3d-9a87a0e56d3b/ai/categorize`
**Response Status:** `200`
**Latency:** `1170.63 ms`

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
  "X-Request-Id": "17964588-f580-4d34-b8d2-3f2feebdee78",
  "RateLimit-Policy": "10;w=60",
  "RateLimit-Limit": "10",
  "RateLimit-Remaining": "9",
  "RateLimit-Reset": "60",
  "Content-Type": "application/json; charset=utf-8",
  "Content-Length": "440",
  "ETag": "W/\"1b8-Nm4BI8KGweusGKXNOR1E79/DN9g\"",
  "Date": "Mon, 30 Nov 2026 05:36:56 GMT",
  "Connection": "close"
}
```

## Response Body
```
{"data":{"category":"Billing","priority":"P3","reasoning":"The issue involves downloading a billing invoice PDF resulting in a 403 error. This is a normal operational issue impacting financial documents with a standard workaround or fix needed."},"error":null,"meta":{"model":"gemini-3.5-flash-lite","promptVersion":"2.0.0","usage":{"promptTokens":541,"candidatesTokens":61,"totalTokens":602,"estimatedCostUsd":0.000315},"durationMs":1166}}
```
