<?php

declare(strict_types=1);

namespace Unipo\Siakad\Tests;

use GuzzleHttp\Client;
use GuzzleHttp\Psr7\Response;
use PHPUnit\Framework\TestCase;
use Psr\Http\Message\RequestInterface;
use Unipo\Siakad\Auth\MemoryTokenStore;
use Unipo\Siakad\Exceptions\SiakadException;
use Unipo\Siakad\Katalog\Katalog;
use Unipo\Siakad\Siakad;

final class KatalogTest extends TestCase
{
    /** @var list<string> */
    private array $panggilan = [];

    private function klien(): Siakad
    {
        $this->panggilan = [];
        $handler = function (RequestInterface $r): \GuzzleHttp\Promise\PromiseInterface {
            $this->panggilan[] = $r->getMethod() . ' ' . $r->getUri()->getPath();

            return \GuzzleHttp\Promise\Create::promiseFor(new Response(200, ['Content-Type' => 'application/json'], '{"data":{}}'));
        };

        return new Siakad([
            'base_url' => 'https://contoh.test',
            'client_id' => 'c',
            'client_secret' => 's',
            'access_token' => 't',
            'token_store' => new MemoryTokenStore(),
            'http_client' => new Client(['handler' => $handler]),
        ]);
    }

    public function testSetiapOperasiOpenApiPunyaMetodeYangBenar(): void
    {
        $s = $this->klien();
        $tercakup = [];
        foreach (Katalog::kode() as $kode) {
            $e = Katalog::cari($kode);
            [$modul, $metode] = explode('.', $kode);
            $sumber = $s->{$modul}();
            $nilai = array_map(static fn (int $i): string => 'n' . $i, array_keys($e->paramJalur()));
            $sumber->{$metode}(...$nilai, ...[[]]);
            $i = 0;
            $jalur = preg_replace_callback('/\{[^}]+\}/', static function () use (&$i): string {
                return 'n' . $i++;
            }, $e->jalur);
            $this->assertSame($e->metode . ' ' . $jalur, end($this->panggilan), $kode);
            $tercakup[$e->metode . ' ' . $e->jalur] = true;
        }

        $awal = count($this->panggilan);
        $a = $s->auth();
        $a->me();
        $a->revoke();
        $a->forgotPassword('u', '1.1.1.1');
        $a->resetPassword('u', 't', 'p', '1.1.1.1');
        $a->tukarMenyamar('tiket', 'admin', '1.1.1.1');
        $a->selesaiMenyamar(1);
        foreach (array_slice($this->panggilan, $awal) as $r) {
            $tercakup[$r] = true;
        }
        $tercakup['POST /v1/auth/token'] = true; // SiakadTest memeriksa permintaan token.

        $spec = json_decode((string) file_get_contents(__DIR__ . '/../../openapi.json'), true);
        $hilang = [];
        foreach ($spec['paths'] as $jalur => $operasi) {
            foreach (array_keys($operasi) as $m) {
                if (!isset($tercakup[strtoupper($m) . ' ' . $jalur])) {
                    $hilang[] = strtoupper($m) . ' ' . $jalur;
                }
            }
        }
        $this->assertSame([], $hilang);
    }

    public function testPanggilLewatKodeAtauJalur(): void
    {
        $s = $this->klien();
        $s->panggil('mahasiswa.getByNim', ['nim' => '2025001']);
        $s->panggil('GET /v1/mahasiswa', query: ['q' => 'andi']);
        $this->assertSame(['GET /v1/mahasiswa/2025001', 'GET /v1/mahasiswa'], $this->panggilan);

        $this->expectException(SiakadException::class);
        $s->panggil('mahasiswa.tidakAda');
    }
}
