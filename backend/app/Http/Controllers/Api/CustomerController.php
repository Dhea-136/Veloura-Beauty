<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * GET    /api/customers        daftar pelanggan (?q=) + jumlah & total pesanan
 * GET    /api/customers/{id}   detail + riwayat pesanan
 * PATCH  /api/customers/{id}   ubah nama, telepon, status aktif
 * DELETE /api/customers/{id}   hapus
 * (semuanya admin)
 */
class CustomerController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $q = trim((string) $request->query('q', ''));

        $customers = User::where('role', User::ROLE_CUSTOMER)
            ->when($q !== '', fn ($query) => $query->where(
                fn ($w) => $w->where('name', 'like', "%$q%")->orWhere('email', 'like', "%$q%")
            ))
            ->withCount('orders')
            ->withSum(['orders as total_spent' => fn ($o) => $o->where('status', '!=', 'cancelled')], 'total')
            ->orderByDesc('id')
            ->get();

        return $this->ok($customers->map(fn (User $u) => $u->toSafeArray() + [
            'orders_count' => (int) $u->orders_count,
            'total_spent'  => (int) $u->total_spent,
        ]));
    }

    public function show(int $id): JsonResponse
    {
        $user = $this->findCustomer($id);

        if (! $user) {
            return $this->notFound('Pelanggan');
        }

        $orders = $user->orders()->orderByDesc('id')->get(['id', 'code', 'total', 'status', 'created_at']);

        return $this->ok($user->toSafeArray() + ['orders' => $orders]);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $user = $this->findCustomer($id);

        if (! $user) {
            return $this->notFound('Pelanggan');
        }

        $data = $request->validate([
            'name'   => ['required', 'string', 'max:100'],
            'phone'  => ['nullable', 'string', 'max:30'],
            'active' => ['nullable', 'in:0,1'],
        ], [
            'required' => ':attribute wajib diisi.',
            'max'      => ':attribute maksimal :max karakter.',
            'in'       => 'Nilai :attribute tidak valid.',
        ], ['name' => 'Nama', 'phone' => 'Telepon', 'active' => 'Status']);

        if (isset($data['active'])) {
            $data['active'] = (bool) (int) $data['active'];
        }

        $user->update($data);

        return $this->ok($user->fresh()->toSafeArray(), 'Pelanggan diperbarui.');
    }

    public function destroy(int $id): JsonResponse
    {
        $user = $this->findCustomer($id);

        if (! $user) {
            return $this->notFound('Pelanggan');
        }

        $user->delete();

        return $this->ok(null, 'Pelanggan dihapus.');
    }

    private function findCustomer(int $id): ?User
    {
        return User::where('role', User::ROLE_CUSTOMER)->find($id);
    }
}
