'use strict';
const assert = require('assert');
const http = require('http');
const { server } = require('../src/server');

function req(opts, body) {
  return new Promise((resolve) => {
    const r = http.request({ host: '127.0.0.1', port: 0, ...opts }, res => {
      let d = ''; res.on('data', c => d += c); res.on('end', () => resolve({ code: res.statusCode, body: d }));
    });
    if (body) r.write(body); r.end();
  });
}

server.listen(0, async () => {
  const port = server.address().port;
  try {
    let r = await req({ method: 'GET', path: '/health', port });
    assert.strictEqual(r.code, 200);

    r = await req({ method: 'GET', path: '/pricing', port });
    assert.ok(JSON.parse(r.body).price_usdc);

    // no payment -> 402
    r = await req({ method: 'POST', path: '/repair', port }, JSON.stringify({ json: '{a:1}' }));
    assert.strictEqual(r.code, 402);
    assert.ok(JSON.parse(r.body).accepts[0].payTo);

    // paid -> repairs
    r = await req({ method: 'POST', path: '/repair', port, headers: { 'x-payment': 'sim', 'content-type': 'application/json' } },
      JSON.stringify({ json: "{name:'Bob',tags:['x','y',],score:NaN,// c\n}" }));
    assert.strictEqual(r.code, 200);
    const out = JSON.parse(r.body);
    assert.deepStrictEqual(out.value, { name: 'Bob', tags: ['x', 'y'], score: null });

    // bad body
    r = await req({ method: 'POST', path: '/repair', port, headers: { 'x-payment': 'sim' } }, JSON.stringify({ json: 123 }));
    assert.strictEqual(r.code, 400);

    console.log('all server tests passed');
    process.exit(0);
  } catch (e) { console.error('FAIL', e.message); process.exit(1); }
});
