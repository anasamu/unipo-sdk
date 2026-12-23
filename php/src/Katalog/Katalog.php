<?php

declare(strict_types=1);

namespace Unipo\Siakad\Katalog;

use Unipo\Siakad\Exceptions\SiakadException;

/**
 * Daftar semua endpoint API SIAKAD yang dikenal SDK.
 *
 *     $e = Katalog::cari('mahasiswa.getByNim');   // atau 'GET /v1/mahasiswa/{nim}'
 *     $r = $siakad->panggil('mahasiswa.getByNim', ['nim' => '2025001']);
 */
final class Katalog
{
    /** @var array<string, array{0: string, 1: string, 2: string, 3: list<string>, 4: string, 5: bool, 6: list<string>}>|null */
    private static ?array $data = null;

    /** @return list<string> semua kode endpoint */
    public static function kode(?string $modul = null): array
    {
        $semua = array_keys(self::data());

        return $modul === null ? $semua : array_values(array_filter($semua, static fn (string $k): bool => str_starts_with($k, $modul . '.')));
    }

    /** Cari lewat kode SDK atau "METODE /v1/jalur". */
    public static function cari(string $kode): Endpoint
    {
        $data = self::data();
        if (!isset($data[$kode]) && str_contains($kode, ' ')) {
            [$metode, $jalur] = explode(' ', $kode, 2);
            foreach ($data as $k => $d) {
                if ($d[0] === strtoupper($metode) && $d[1] === trim($jalur)) {
                    $kode = $k;
                    break;
                }
            }
        }
        if (!isset($data[$kode])) {
            throw new SiakadException(sprintf('Endpoint "%s" tidak ada di katalog SDK.', $kode));
        }

        return new Endpoint($kode, ...$data[$kode]);
    }

    /** @return array<string, array{0: string, 1: string, 2: string, 3: list<string>, 4: string, 5: bool, 6: list<string>}> */
    private static function data(): array
    {
        return self::$data ??= require __DIR__ . '/data-endpoint.php';
    }
}
