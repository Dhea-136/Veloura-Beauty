<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AddressController extends Controller
{
    private function mine(Request $r)
    {
        return DB::table('addresses')->where('user_id', $r->user()->id);
    }

    /** Alamat utama disalin ke tabel users; checkout & ongkir membacanya dari sana. */
    private function sync(Request $r): void
    {
        $a = $this->mine($r)->orderByDesc('is_primary')->first();
        if ($a && ! $a->is_primary) {
            $this->mine($r)->where('id', $a->id)->update(['is_primary' => true]);
        }
        $r->user()->forceFill([
            'address' => $a ? "{$a->name} ({$a->phone}), ".implode(', ', array_filter([$a->street, $a->detail ?? '', $a->city, $a->district], fn ($v) => $v && $v !== '-')) : null,
            'lat' => $a?->lat,
            'lng' => $a?->lng,
        ])->save();
    }

    public function index(Request $r): JsonResponse
    {
        return $this->ok($this->mine($r)->orderByDesc('is_primary')->orderBy('id')->get());
    }

    public function save(Request $r, ?int $id = null): JsonResponse
    {
        $data = $r->validate([
            'name' => ['required', 'string', 'max:100'],
            'phone' => ['required', 'regex:/^\+?[0-9\s-]{8,20}$/'],
            'street' => ['required', 'string', 'max:200'],
            'district' => ['required', 'string', 'max:100'],
            'city' => ['required', 'string', 'max:100'],
            'detail' => ['nullable', 'string', 'max:150'],
            'label' => ['required', 'in:Rumah,Kantor'],
            'lat' => ['required', 'numeric', 'between:-90,90'],
            'lng' => ['required', 'numeric', 'between:-180,180'],
        ], ['required' => 'Lengkapi semua kolom dan titik peta.', 'regex' => 'Nomor telepon tidak valid.']);

        if ($id) {
            $this->mine($r)->where('id', $id)->update($data);
        } else {
            $id = DB::table('addresses')->insertGetId($data + ['user_id' => $r->user()->id]);
        }
        if ($r->boolean('primary') && $this->mine($r)->where('id', $id)->exists()) {
            $this->mine($r)->update(['is_primary' => false]);
            $this->mine($r)->where('id', $id)->update(['is_primary' => true]);
        }
        $this->sync($r);

        return $this->ok(null, 'Alamat disimpan.');
    }

    public function primary(Request $r, int $id): JsonResponse
    {
        if (! $this->mine($r)->where('id', $id)->exists()) {
            return $this->notFound('Alamat');
        }
        $this->mine($r)->update(['is_primary' => false]);
        $this->mine($r)->where('id', $id)->update(['is_primary' => true]);
        $this->sync($r);

        return $this->ok(null);
    }

    public function destroy(Request $r, int $id): JsonResponse
    {
        $this->mine($r)->where('id', $id)->delete();
        $this->sync($r);

        return $this->ok(null);
    }
}
