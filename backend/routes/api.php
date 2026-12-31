<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\CustomerController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\SettingController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Veloura REST API  ->  semua URL diawali /api
|--------------------------------------------------------------------------
| Alur: Frontend (fetch) -> [CORS] -> Route -> [JWT / admin middleware] -> Controller
|                        -> Validation -> Model (Eloquent) -> Database -> JSON response
|
| PUBLIK    GET  /products, /products/{id}, /categories      (storefront boleh membaca katalog)
|           POST /auth/login (maks. 10x/menit), /auth/register
| LOGIN     (header  Authorization: Bearer <token>)
|           GET /auth/me | POST /auth/logout | POST /auth/change-password
|           POST /orders | GET /my-orders, /my-orders/{id}
| ADMIN     POST|PUT|PATCH|DELETE /products ... , /categories ..., /orders ..., /customers ...,
|           GET /admin/dashboard, GET|PATCH /admin/settings
|
| Tanpa / salah token -> 401   |   bukan admin -> 403   |   tidak ada -> 404   |   validasi gagal -> 422
*/

Route::get('store', [SettingController::class, 'store']);

Route::prefix('auth')->group(function () {
    Route::get('google', [AuthController::class, 'googleConfig']);
    Route::post('google', [AuthController::class, 'google'])->middleware('throttle:10,1');
    Route::post('register', [AuthController::class, 'register'])->middleware('throttle:20,1');
    Route::post('login', [AuthController::class, 'login'])->middleware('throttle:10,1');

    Route::middleware('jwt')->group(function () {
        Route::get('me', [AuthController::class, 'me']);
        Route::patch('profile', [AuthController::class, 'updateProfile']);
        Route::post('logout', [AuthController::class, 'logout']);
        Route::post('change-password', [AuthController::class, 'changePassword']);
    });
});

// ---- Katalog (publik: dibaca) ----
Route::get('products', [ProductController::class, 'index']);
Route::get('products/{id}', [ProductController::class, 'show'])->whereNumber('id');
Route::get('categories', [CategoryController::class, 'index']);

// ---- Pelanggan login ----
Route::middleware('jwt')->group(function () {
    Route::post('orders', [OrderController::class, 'store']);
    Route::get('my-orders', [OrderController::class, 'myOrders']);
    Route::get('my-orders/{id}', [OrderController::class, 'myOrder'])->whereNumber('id');
});

// ---- Admin ----
Route::middleware(['jwt', 'admin'])->group(function () {
    // Products (tambah / ubah / hapus). Ubah memakai PUT atau PATCH; untuk ganti gambar: POST + _method=PATCH
    Route::post('products', [ProductController::class, 'store']);
    Route::match(['put', 'patch'], 'products/{id}', [ProductController::class, 'update'])->whereNumber('id');
    Route::delete('products/{id}', [ProductController::class, 'destroy'])->whereNumber('id');
    // Kirim FormData: POST /products/{id} + field _method=PATCH -> Laravel (method spoofing) memperlakukannya sebagai PATCH.

    Route::post('categories', [CategoryController::class, 'store']);
    Route::match(['put', 'patch'], 'categories/{id}', [CategoryController::class, 'update'])->whereNumber('id');
    Route::delete('categories/{id}', [CategoryController::class, 'destroy'])->whereNumber('id');

    Route::get('orders', [OrderController::class, 'index']);
    Route::get('orders/{id}', [OrderController::class, 'show'])->whereNumber('id');
    Route::patch('orders/{id}/status', [OrderController::class, 'updateStatus'])->whereNumber('id');
    Route::delete('orders/{id}', [OrderController::class, 'destroy'])->whereNumber('id');

    Route::get('customers', [CustomerController::class, 'index']);
    Route::get('customers/{id}', [CustomerController::class, 'show'])->whereNumber('id');
    Route::match(['put', 'patch'], 'customers/{id}', [CustomerController::class, 'update'])->whereNumber('id');
    Route::delete('customers/{id}', [CustomerController::class, 'destroy'])->whereNumber('id');

    Route::get('admin/dashboard', [DashboardController::class, 'index']);
    Route::get('admin/settings', [SettingController::class, 'index']);
    Route::patch('admin/settings', [SettingController::class, 'update']);
});

Route::middleware('jwt')->group(function () {
    Route::get('address', [\App\Http\Controllers\Api\CheckoutController::class, 'address']);
    Route::put('address', [\App\Http\Controllers\Api\CheckoutController::class, 'saveAddress']);
    Route::post('orders/{id}/proof', [\App\Http\Controllers\Api\CheckoutController::class, 'proof']);
});

Route::middleware('jwt')->prefix('addresses')->group(function () {
    $c = \App\Http\Controllers\Api\AddressController::class;
    Route::get('/', [$c, 'index']);
    Route::post('/', [$c, 'save']);
    Route::put('{id}', [$c, 'save']);
    Route::post('{id}/primary', [$c, 'primary']);
    Route::delete('{id}', [$c, 'destroy']);
});

Route::middleware(['jwt', 'admin'])->group(function () {
    Route::get('orders/{id}/proof', [\App\Http\Controllers\Api\CheckoutController::class, 'showProof']);
    Route::post('orders/{id}/confirm-payment', [\App\Http\Controllers\Api\CheckoutController::class, 'confirm']);
});

Route::get('products/{id}/detail', [\App\Http\Controllers\Api\ProductDetailController::class, 'show']);
Route::post('products/{id}/detail', [\App\Http\Controllers\Api\ProductDetailController::class, 'save'])->middleware(['jwt', 'admin']);
