# Evidence: Customer Registration

**Date:** 2026-11-30 05:36:54 UTC
**Request:** `POST /api/v1/auth/register`
**Response Status:** `201`
**Latency:** `295.54 ms`

## Request Headers
```json
{}
```

## Request Body
```json
{"name": "QA Alice Customer", "email": "qa.customer.1796017013995@example.com", "password": "[REDACTED]"}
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
  "X-Request-Id": "2bf4a3ac-0e34-433f-82b6-70437b507727",
  "Content-Type": "application/json; charset=utf-8",
  "Content-Length": "570",
  "ETag": "W/\"23a-gXw/MNiYl1wMN+fK3yBp1KmAO0I\"",
  "Date": "Mon, 30 Nov 2026 05:36:54 GMT",
  "Connection": "close"
}
```

## Response Body
```
{"data":{"user":{"id":"1a629992-6057-4085-8ddd-17a99e8828c3","name":"QA Alice Customer","email":"qa.customer.1796017013995@example.com","role":"CUSTOMER","isActive":true,"createdAt":"2026-11-30T05:36:54.285Z","updatedAt":"2026-11-30T05:36:54.285Z"},"accessToken":"eyJ***[REDACTED_JWT]***"},"error":null,"meta":{}}
```
