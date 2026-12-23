# Evidence: Staff AI Suggest Reply Stream (SSE)

**Date:** 2026-11-30 05:36:57 UTC
**Request:** `POST /api/v1/tickets/6624b716-8087-400d-9d3d-9a87a0e56d3b/ai/suggest-reply`
**Response Status:** `200`
**Latency:** `596.67 ms`

## Request Headers
```json
{
  "Authorization": "[REDACTED_BEARER]"
}
```

## Request Body
```json
{"instructions": "Be polite and explain that the billing permission was updated."}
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
  "X-Request-Id": "9ed9377c-c1bc-4b30-aeab-fc2c4ca20af2",
  "RateLimit-Policy": "10;w=60",
  "RateLimit-Limit": "10",
  "RateLimit-Remaining": "8",
  "RateLimit-Reset": "59",
  "Content-Type": "text/event-stream; charset=utf-8",
  "Cache-Control": "no-cache, no-transform",
  "Connection": "keep-alive",
  "X-Accel-Buffering": "no",
  "Date": "Mon, 30 Nov 2026 05:36:57 GMT",
  "Transfer-Encoding": "chunked"
}
```

## Response Body
```
data: {"chunk":"Hi Alice"}

data: {"chunk":",\n\nThank you for reaching out to SupportDesk. I understand you have been experiencing issues downloading your November"}

data: {"chunk":" invoice PDF, and I apologize for any inconvenience this has caused. \n\nI want to let you know that we have updated your billing permissions on"}

data: {"chunk":" your account to resolve this access issue. \n\nPlease try the following steps to download your invoice again:\n1. Log out of your"}

data: {"chunk":" SupportDesk account and log back in to refresh your session.\n2. Navigate to the Billing section of your dashboard.\n3"}

data: {"chunk":". Locate the November invoice and click the download link.\n\nIf you are still receiving the error or if you need any further assistance, please let"}

data: {"chunk":" me know. I'll be more than happy to help!\n\nBest regards,\n\nSupportDesk Specialist  \nSupportDesk Customer"}

data: {"chunk":" Care"}

data: {"done":true,"model":"gemini-3.5-flash-lite","promptVersion":"2.0.0","usage":{"promptTokens":538,"candidatesTokens":162,"totalTokens":700,"estimatedCostUsd":0.000566,"durationMs":1036}}

data: [DONE]


```
