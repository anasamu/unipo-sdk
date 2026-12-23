import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { Siakad } from '../dist/index.js';
import { JUMLAH_ENDPOINT, MODUL_API, bidangDari, bidangParameter, cariEndpoint, muatModul, panggilEndpoint } from '../dist/katalog.js';

const spec = JSON.parse(readFileSync(new URL('../../openapi.json', import.meta.url), 'utf8'));
const operasi = Object.entries(spec.paths).flatMap(([p, o]) =>
  Object.entries(o).filter(([, x]) => x?.operationId).map(([m]) => `${m.toUpperCase()} ${p}`));

/** Klien yang hanya mencatat permintaan. */
function pencatat() {
  const panggilan = [];
  const fetch = async (url, init = {}) => {
    panggilan.push({ rute: `${init.method} ${new URL(url).pathname}`, query: new URL(url).search, body: init.body });
    return Response.json({ data: {} });
  };
  return { siakad: new Siakad({ baseUrl: 'https://contoh.test', accessToken: 't', clientId: 'c', clientSecret: 's', fetch }), panggilan };
}

test('setiap operasi OpenAPI punya metode SDK yang memanggil metode dan jalur yang benar', async () => {
  const { siakad, panggilan } = pencatat();
  const tercakup = new Set();
  let n = 0;
  for (const m of MODUL_API) {
    const { endpoint } = await muatModul(m.modul);
    assert.equal(endpoint.length, m.jumlah, m.modul);
    for (const e of endpoint) {
      n++;
      const [modul, metode] = e.kode.split('.');
      assert.equal(typeof siakad[modul]?.[metode], 'function', e.kode);
      const nilai = (e.paramJalur ?? []).map((_, i) => `n${i}`);
      await siakad[modul][metode](...nilai, {});
      let i = 0;
      const jalur = e.jalur.replace(/\{[^}]+\}/g, () => `n${i++}`);
      assert.equal(panggilan.at(-1).rute, `${e.metode} ${jalur}`, e.kode);
      tercakup.add(`${e.metode} ${e.jalur}`);
    }
  }
  assert.equal(n, JUMLAH_ENDPOINT);

  // /v1/auth/* ditulis tangan di AuthResource.
  const awal = panggilan.length;
  await siakad.auth.clientCredentials();
  await siakad.auth.me();
  await siakad.auth.revoke();
  await siakad.auth.forgotPassword('u', '1.1.1.1');
  await siakad.auth.resetPassword('u', 't', 'p', '1.1.1.1');
  await siakad.auth.tukarMenyamar('tiket', 'admin', { userIp: '1.1.1.1' });
  await siakad.auth.selesaiMenyamar(1);
  for (const p of panggilan.slice(awal)) tercakup.add(p.rute);

  assert.deepEqual(operasi.filter((o) => !tercakup.has(o)), [], 'operasi tanpa metode SDK');
  assert.ok(operasi.length > 4600);
});

test('panggilEndpoint: lewat kode, lewat metode + jalur, dan parameter jalur wajib', async () => {
  const { siakad, panggilan } = pencatat();
  await panggilEndpoint(siakad, 'mahasiswa.getByNim', { jalur: { nim: '20/1' } });
  assert.equal(panggilan.at(-1).rute, 'GET /v1/mahasiswa/20%2F1');
  await panggilEndpoint(siakad, 'GET /v1/mahasiswa', { query: { q: 'andi' } });
  assert.equal(panggilan.at(-1).query, '?q=andi');
  await assert.rejects(panggilEndpoint(siakad, 'mahasiswa.getByNim'), { code: 'missing_parameter' });
  await assert.rejects(cariEndpoint('mahasiswa.tidakAda'), { code: 'endpoint_tidak_dikenal' });
  await assert.rejects(cariEndpoint('constructor.x'), { code: 'endpoint_tidak_dikenal' });
  await assert.rejects(muatModul('toString'), { code: 'modul_tidak_dikenal' });
});

test('bidangDari menguraikan $ref menjadi kolom dan isian', async () => {
  const e = await cariEndpoint('mahasiswa.list');
  const kolom = bidangDari(e.hasil.skema, e.skema);
  assert.ok(e.hasil.daftar);
  assert.ok(kolom.some((k) => k.nama === 'nim' && k.jenis === 'teks'));
  assert.ok(bidangParameter(e.paramQuery, e.skema).some((k) => k.nama === 'page' && k.jenis === 'bulat'));
});

test('paket CommonJS memuat katalog', async () => {
  const k = createRequire(import.meta.url)('../dist/katalog.cjs');
  assert.equal((await k.cariEndpoint('mahasiswa.list')).jalur, '/v1/mahasiswa');
});
