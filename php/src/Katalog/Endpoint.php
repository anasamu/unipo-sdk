<?php

declare(strict_types=1);

namespace Unipo\Siakad\Katalog;

/** Keterangan satu endpoint API SIAKAD. */
final class Endpoint
{
    /**
     * @param string $kode modul.metode, sama dengan pemanggilan SDK, mis. mahasiswa.getByNim
     * @param list<string> $scope
     * @param string $token publik (tanpa token), pengguna (hanya token pengguna), atau semua
     * @param list<string> $paramQuery
     */
    public function __construct(
        public readonly string $kode,
        public readonly string $metode,
        public readonly string $jalur,
        public readonly string $judul,
        public readonly array $scope,
        public readonly string $token,
        public readonly bool $multipart,
        public readonly array $paramQuery,
    ) {
    }

    /** @return list<string> nama parameter {..} di jalur */
    public function paramJalur(): array
    {
        preg_match_all('/\{([A-Za-z0-9_]+)\}/', $this->jalur, $m);

        return $m[1];
    }

    public function publik(): bool
    {
        return $this->token === 'publik';
    }
}
