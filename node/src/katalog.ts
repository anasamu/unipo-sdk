/**
 * Katalog endpoint API SIAKAD: `import { cariEndpoint, panggilEndpoint } from 'unipo-siakad-sdk/katalog'`.
 *
 * Berisi keterangan semua endpoint (metode, jalur, parameter, isian, hasil) sehingga alat dan komponen umum bisa
 * bekerja dengan endpoint mana pun. Data dipecah per modul dan baru dimuat saat dipakai.
 */
import type { SiakadCore } from './core.js';
import { SiakadError } from './errors.js';
import { JUMLAH_ENDPOINT, MODUL_API, PEMUAT, type KodeEndpoint } from './generated/katalog-indeks.js';
import type { ApiResult, Query, QueryValue, RequestOptions, RequestSpec } from './types.js';

export { JUMLAH_ENDPOINT, MODUL_API, type KodeEndpoint };

export interface ModulApi {
  /** Nama modul di SDK, mis. `mahasiswa` untuk `siakad.mahasiswa`. */
  modul: string;
  /** Segmen jalur, mis. `mahasiswa` untuk `/v1/mahasiswa`. */
  kunci: string;
  /** Nama kelompok di dokumentasi API. */
  kelompok: string[];
  /** Jumlah endpoint. */
  jumlah: number;
}

/** Potongan JSON Schema. `$ref` berisi nama skema di `DataModul.skema` (tanpa `#/components/...`). */
export interface SkemaApi {
  $ref?: string;
  type?: string | string[];
  format?: string;
  enum?: Array<string | number | boolean | null>;
  description?: string;
  example?: unknown;
  default?: unknown;
  readOnly?: boolean;
  required?: string[];
  minLength?: number;
  maxLength?: number;
  minimum?: number;
  maximum?: number;
  pattern?: string;
  properties?: Record<string, SkemaApi>;
  items?: SkemaApi;
  additionalProperties?: SkemaApi;
  oneOf?: SkemaApi[];
  anyOf?: SkemaApi[];
  allOf?: SkemaApi[];
}

export interface ParameterApi {
  nama: string;
  wajib?: boolean;
  ket?: string;
  skema: SkemaApi;
}

export interface EndpointApi {
  /** `modul.metode`, sama dengan pemanggilan SDK, mis. `mahasiswa.list`. */
  kode: string;
  /** operationId di OpenAPI, mis. `getMahasiswa`. */
  id: string;
  metode: RequestSpec['method'];
  /** Mis. `/v1/mahasiswa/{nim}`. */
  jalur: string;
  judul: string;
  ket?: string;
  scope?: string[];
  /** `publik` (tanpa token), `pengguna` (hanya token pengguna), atau `semua`. */
  token: string;
  paramJalur?: ParameterApi[];
  paramQuery?: ParameterApi[];
  body?: { skema: SkemaApi; multipart?: boolean };
  /** Isi `data`. Untuk `daftar`, `skema` menerangkan satu butir. */
  hasil: { skema: SkemaApi; daftar?: boolean; berhalaman?: boolean };
}

export interface DataModul {
  modul: string;
  endpoint: EndpointApi[];
  skema: Record<string, SkemaApi>;
}

/** Endpoint beserta skema yang dirujuknya. */
export interface EndpointLengkap extends EndpointApi {
  skema: Record<string, SkemaApi>;
}

/** Satu isian atau kolom hasil uraian skema. */
export interface BidangApi {
  nama: string;
  jenis: 'teks' | 'angka' | 'bulat' | 'boolean' | 'tanggal' | 'waktu' | 'berkas' | 'pilihan' | 'daftar' | 'objek';
  wajib: boolean;
  ket?: string;
  pilihan?: Array<string | number | boolean>;
  hanyaBaca?: boolean;
  skema: SkemaApi;
}

const termuat = new Map<string, Promise<DataModul>>();

/** Semua endpoint satu modul, mis. `await muatModul('mahasiswa')`. Hasilnya disimpan di memori. */
export function muatModul(modul: string): Promise<DataModul> {
  const pemuat = Object.hasOwn(PEMUAT, modul) ? PEMUAT[modul] : undefined;
  if (!pemuat) return Promise.reject(new SiakadError(`Modul "${modul}" tidak ada di katalog SDK.`, { code: 'modul_tidak_dikenal' }));
  let p = termuat.get(modul);
  if (!p) {
    p = pemuat().then((m) => m.default);
    // Gagal memuat (jaringan putus) tidak disimpan supaya bisa dicoba lagi.
    p.catch(() => termuat.delete(modul));
    termuat.set(modul, p);
  }
  return p;
}

/**
 * Cari satu endpoint lewat kode SDK (`'mahasiswa.getByNim'`) atau metode + jalur (`'GET /v1/mahasiswa/{nim}'`).
 * Melempar SiakadError bila tidak ada.
 */
export async function cariEndpoint(kode: KodeEndpoint | (string & {})): Promise<EndpointLengkap> {
  const rute = /^(GET|POST|PUT|PATCH|DELETE)\s+(\/\S+)$/i.exec(kode);
  let modul: string;
  let cocok: (e: EndpointApi) => boolean;
  if (rute) {
    const metode = rute[1]!.toUpperCase();
    const jalur = rute[2]!;
    const segmen = jalur.split('/')[2] ?? '';
    modul = MODUL_API.find((m) => m.kunci === segmen)?.modul ?? 'system';
    cocok = (e) => e.metode === metode && e.jalur === jalur;
  } else {
    modul = kode.slice(0, Math.max(0, kode.indexOf('.')));
    cocok = (e) => e.kode === kode;
  }
  const data = Object.hasOwn(PEMUAT, modul) ? await muatModul(modul) : null;
  const e = data?.endpoint.find(cocok);
  if (!data || !e) throw new SiakadError(`Endpoint "${kode}" tidak ada di katalog SDK.`, { code: 'endpoint_tidak_dikenal' });
  return { ...e, skema: data.skema };
}

export interface InputEndpoint {
  /** Nilai `{nama}` di jalur, mis. `{ nim: '2025001' }`. */
  jalur?: Record<string, string | number>;
  query?: Query;
  body?: unknown;
}

/**
 * Panggil endpoint mana pun lewat kodenya. Untuk kode aplikasi biasa, metode bertipe (`siakad.mahasiswa.list()`)
 * tetap pilihan utama; fungsi ini untuk alat dan komponen umum.
 *
 * ```ts
 * const r = await panggilEndpoint(siakad, 'mahasiswa.getByNim', { jalur: { nim: '2025001' } });
 * ```
 */
export async function panggilEndpoint<T = unknown>(
  siakad: SiakadCore,
  endpoint: EndpointApi | KodeEndpoint | (string & {}),
  input: InputEndpoint = {},
  options: RequestOptions = {},
): Promise<ApiResult<T>> {
  const e = typeof endpoint === 'string' ? await cariEndpoint(endpoint) : endpoint;
  const path = e.jalur.replace(/\{([A-Za-z0-9_]+)\}/g, (_m, nama: string) => {
    const v: QueryValue = input.jalur?.[nama];
    if (v === undefined || v === null || v === '') {
      throw new SiakadError(`Parameter jalur "${nama}" wajib diisi untuk ${e.jalur}.`, { code: 'missing_parameter' });
    }
    return encodeURIComponent(String(v));
  });
  return siakad.request<T>(
    { method: e.metode, path, query: input.query, body: input.body, multipart: e.body?.multipart, public: e.token === 'publik' },
    options,
  );
}

/** Ganti `$ref` dengan skemanya dan gabungkan `allOf`. Rujukan melingkar berhenti di kedalaman 8. */
export function uraiSkema(s: SkemaApi | undefined, skema: Record<string, SkemaApi>, dalam = 0): SkemaApi {
  if (!s || dalam > 8) return {};
  if (s.$ref) return uraiSkema(skema[s.$ref], skema, dalam + 1);
  if (s.allOf) {
    const { allOf, ...sisa } = s;
    return [...allOf, sisa].reduce<SkemaApi>((g, x) => {
      const u = x === sisa ? sisa : uraiSkema(x, skema, dalam + 1);
      return { ...g, ...u, properties: { ...g.properties, ...u.properties }, required: [...(g.required ?? []), ...(u.required ?? [])] };
    }, {});
  }
  const pilih = s.oneOf ?? s.anyOf;
  if (pilih) {
    const nyata = pilih.map((x) => uraiSkema(x, skema, dalam + 1)).filter((x) => x.type !== 'null');
    if (nyata.length === 1) return { ...nyata[0], ...(s.description ? { description: s.description } : {}) };
  }
  return s;
}

function jenisDari(s: SkemaApi): BidangApi['jenis'] {
  if (s.enum) return 'pilihan';
  const tipe = (Array.isArray(s.type) ? s.type : [s.type]).filter((t) => t && t !== 'null');
  const t = tipe[0];
  if (s.format === 'binary') return 'berkas';
  if (t === 'integer') return 'bulat';
  if (t === 'number') return 'angka';
  if (t === 'boolean') return 'boolean';
  if (t === 'array') return 'daftar';
  if (t === 'object' || s.properties) return 'objek';
  if (s.format === 'date') return 'tanggal';
  if (s.format === 'date-time') return 'waktu';
  return 'teks';
}

/** Uraikan skema objek menjadi daftar bidang (untuk kolom tabel, rincian, atau isian formulir). */
export function bidangDari(s: SkemaApi | undefined, skema: Record<string, SkemaApi>): BidangApi[] {
  const o = uraiSkema(s, skema);
  const wajib = new Set(o.required ?? []);
  return Object.entries(o.properties ?? {}).map(([nama, x]) => {
    const u = uraiSkema(x, skema);
    const ket = x.description ?? u.description;
    const pilihan = u.enum?.filter((v): v is string | number | boolean => v !== null);
    return {
      nama,
      jenis: jenisDari(u),
      wajib: wajib.has(nama),
      ...(ket ? { ket } : {}),
      ...(pilihan ? { pilihan } : {}),
      ...(u.readOnly ? { hanyaBaca: true } : {}),
      skema: u,
    };
  });
}

/** Bidang dari parameter query (saringan) atau jalur. */
export function bidangParameter(p: ParameterApi[] | undefined, skema: Record<string, SkemaApi>): BidangApi[] {
  return (p ?? []).map((x) => {
    const [b] = bidangDari({ type: 'object', properties: { [x.nama]: x.skema }, required: x.wajib ? [x.nama] : [] }, skema);
    return x.ket ? { ...b!, ket: x.ket } : b!;
  });
}
