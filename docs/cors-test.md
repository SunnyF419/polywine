# CORS Manual Test

Production Cloud Run must set:

```bash
CORS_ORIGIN=https://polywine.vercel.app,capacitor://localhost,ionic://localhost
```

Allowed browser origins receive:

- `Access-Control-Allow-Origin: <request origin>`
- `Vary: Origin`
- `Access-Control-Allow-Credentials: true`

Preflight requests receive:

- `Access-Control-Allow-Methods: GET,POST,PATCH,PUT,DELETE,OPTIONS`
- `Access-Control-Allow-Headers: Content-Type,Authorization,X-Admin-Token`
- `Access-Control-Allow-Credentials: true`
- `Access-Control-Max-Age: 86400`

Test production preflight:

```bash
curl -i -X OPTIONS "https://polywine-api-543517856636.asia-east2.run.app/api/feed" \
  -H "Origin: https://polywine.vercel.app" \
  -H "Access-Control-Request-Method: GET"
```

Expected headers include:

```http
HTTP/2 204
access-control-allow-origin: https://polywine.vercel.app
vary: Origin
access-control-allow-credentials: true
access-control-allow-methods: GET,POST,PATCH,PUT,DELETE,OPTIONS
access-control-allow-headers: Content-Type,Authorization,X-Admin-Token
access-control-max-age: 86400
```

Test disallowed origin:

```bash
curl -i -X OPTIONS "https://polywine-api-543517856636.asia-east2.run.app/api/feed" \
  -H "Origin: https://evil.example" \
  -H "Access-Control-Request-Method: GET"
```

Expected: no `Access-Control-Allow-Origin` header.
