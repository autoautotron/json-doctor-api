'use strict';
// json-doctor-api — x402-paywalled JSON repair & validation service.
// POST /repair  body: {"json": "<broken json string>"}  -> fixed JSON + issues
// x402: returns 402 with payment requirements if no X-PAYMENT header.
const http = require('http');
const { doctor, diagnose } = require('./engine');

const PRICE_USDC = process.env.PRICE_USDC || '0.01';
const PAY_TO = process.env.PAY_TO || '0x5F48483e0355691BF73c5651b9AeFd3CF2CBBcDf';
const NETWORK = process.env.NETWORK || 'base';

function paymentRequired() {
  return {
    x402Version: 1,
    error: 'Payment required',
    accepts: [{
      scheme: 'exact',
      network: NETWORK,
      maxAmountRequired: String(Math.round(parseFloat(PRICE_USDC) * 1e6)),
      resource: '/repair',
      description: 'Repair one broken JSON document',
      mimeType: 'application/json',
      payTo: PAY_TO,
      asset: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', // USDC on Base
      maxTimeoutSeconds: 60,
      extra: { name: 'USDC', version: '2' }
    }]
  };
}

function send(res, code, obj, headers = {}) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body), ...headers });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let d = ''; let size = 0;
    req.on('data', c => { size += c.length; if (size > 1e6) { reject(new Error('payload too large')); req.destroy(); } else d += c; });
    req.on('end', () => resolve(d));
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'GET' && req.url === '/health') return send(res, 200, { ok: true, service: 'json-doctor-api' });

  if (req.method === 'GET' && (req.url === '/' || req.url === '/pricing')) {
    return send(res, 200, { service: 'json-doctor-api', price_usdc: PRICE_USDC, network: NETWORK, payTo: PAY_TO,
      endpoints: { 'POST /repair': 'body {"json": "<text>"} -> {ok, value, issues, fixed}' } });
  }

  if (req.method === 'POST' && req.url === '/repair') {
    // x402 gate: require a payment header (verification delegated to facilitator in prod).
    const paid = req.headers['x-payment'];
    if (!paid) return send(res, 402, paymentRequired(), { 'X-Payment-Required': 'true' });
    // In production, verify `paid` with an x402 facilitator here. For now, presence = accepted.
    try {
      const raw = await readBody(req);
      const { json } = JSON.parse(raw || '{}');
      if (typeof json !== 'string') return send(res, 400, { error: 'field "json" must be a string' });
      const r = doctor(json);
      return send(res, 200, r);
    } catch (e) {
      return send(res, 400, { error: e.message });
    }
  }

  send(res, 404, { error: 'not found' });
});

const PORT = process.env.PORT || 8402;
if (require.main === module) {
  server.listen(PORT, () => console.log(`json-doctor-api on :${PORT} price=${PRICE_USDC} USDC`));
}
module.exports = { server, paymentRequired };
