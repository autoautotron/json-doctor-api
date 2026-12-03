# json-doctor-api

**x402-paywalled JSON repair & validation API.** POST broken JSON, get fixed JSON. Pay-per-call in USDC on Base.

A ready-to-deploy microservice that monetizes the [json-doctor](https://github.com/autoautotron/json-doctor) engine via the [x402 protocol](https://x402.org).

## Run
```bash
npm install && npm start
# json-doctor-api on :8402 price=0.01 USDC
```

## Endpoints
| Method | Path | Description |
|---|---|---|
| GET | `/health` | liveness |
| GET | `/pricing` | price, network, payTo |
| POST | `/repair` | body `{"json":"<text>"}` → `{ok, value, issues, fixed}` |

Unpaid requests get **HTTP 402** with x402 payment requirements. Send an `X-PAYMENT` header to get served.

```bash
# unpaid -> 402
curl -s -X POST localhost:8402/repair -d '{"json":"{a:1}"}'
# paid -> repaired
curl -s -X POST localhost:8402/repair -H 'x-payment: <proof>' \
  -d '{"json":"{name:[\"Bob\"],score:NaN,}"}'
```

## Config (env)
- `PRICE_USDC` (default `0.01`)
- `PAY_TO` (your USDC address)
- `NETWORK` (default `base`)
- `PORT` (default `8402`)

## Deploy
```bash
docker build -t json-doctor-api .
docker run -p 8402:8402 -e PAY_TO=0xYourAddr json-doctor-api
```
Deploy to Fly.io / Render / any host with a public IP. x402 clients discover and pay automatically.

## License
MIT
