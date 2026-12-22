/* global describe, it, expect, beforeAll, afterAll */

const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

// server.js serves <repo>/dist and indexes the compressed files once, when it's required.
const fixtureDir = path.join(__dirname, '../../dist/__server_test__');
const bodies = { '': 'plain', '.br': 'brotli', '.gz': 'gzip' };

describe('server.js static assets', () => {
  let app;

  const get = (acceptEncoding) => new Promise((resolve, reject) => {
    const headers = acceptEncoding ? { 'Accept-Encoding': acceptEncoding } : {};
    http.get({ port: app.server.address().port, path: '/__server_test__/x.js', headers, agent: false }, (res) => {
      let body = '';
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => resolve({ headers: res.headers, body }));
    }).on('error', reject);
  });

  beforeAll(() => {
    fs.mkdirSync(fixtureDir, { recursive: true });
    Object.entries(bodies).forEach(([ext, body]) => fs.writeFileSync(`${fixtureDir}/x.js${ext}`, body));
    // The nonce middleware otherwise reads dist/index.html, which an unbuilt checkout lacks
    global.html = global.ssoHtml = '<script></script>';
    process.env.PORT = '0';
    app = require('../../server.js');
  });

  afterAll((done) => {
    fs.rmSync(fixtureDir, { recursive: true, force: true });
    app.server.close(done);
  });

  it.each([
    ['gzip, deflate, br', 'br', 'brotli'],
    ['gzip', 'gzip', 'gzip'],
    [undefined, undefined, 'plain'],
  ])('Accept-Encoding %s gets Content-Encoding %s', async (acceptEncoding, encoding, body) => {
    const res = await get(acceptEncoding);
    expect(res.body).toBe(body);
    expect(res.headers['content-encoding']).toBe(encoding);
    expect(res.headers['content-type']).toBe('application/javascript; charset=UTF-8');
    expect(res.headers.vary).toBe('Accept-Encoding');
  });
});
