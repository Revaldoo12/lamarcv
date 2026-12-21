# Keamanan LamarCV (Security Architecture)

Dokumen ini menjelaskan lapisan keamanan yang sudah diterapkan di kode saat ini serta daftar wajib sebelum rilis produksi berbayar.

## 1. Perlindungan yang Sudah Aktif di Frontend
- **Anti-XSS & Safe Rendering**: Tidak menggunakan `dangerouslySetInnerHTML`. Semua teks dirender melalui React JSX escaping, dan ekspor `.doc` memakai `escapeHtml()`.
- **Validasi Skema & Anti Prototype Pollution (`src/utils/security.ts`)**:
  - Setiap impor `.json` atau pembacaan `localStorage` melewati `safeJsonParse()` yang membuang key berbahaya (`__proto__`, `constructor`, `prototype`) dan membatasi ukuran file maksimal **512 KB**.
  - `sanitizeLink()` menolak protokol berbahaya (`javascript:`, `vbscript:`, `data:`, `file:`) pada tautan LinkedIn, portofolio, dan proyek.
  - Batas panjang teks & jumlah item array diterapkan agar payload ekstrem tidak membuat browser hang.
- **Penyimpanan API Key Lebih Aman**: Opsional Gemini API Key di mode lokal disimpan di `sessionStorage` (otomatis terhapus saat tab ditutup), bukan permanen di `localStorage`.
- **HTTP Security Headers (`vercel.json`)**:
  - `Content-Security-Policy` (membatasi sumber script, font, koneksi, dan memblokir `object-src`/`frame-ancestors`).
  - `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, dan `Strict-Transport-Security`.
- **Error Boundary (`src/components/ErrorBoundary.tsx`)**: Mencegah layar putih jika terjadi error runtime tak terduga.

## 2. Wajib Diaktifkan Sebelum Jual ke Publik (Produksi)
1. **Jangan Simpan Status Pro di Client-Side Saja**:
   - Di mode MVP lokal, status Pro disimpan di browser agar kamu bisa menguji alur checkout.
   - Di produksi, simpan status langganan di **Supabase Postgres** dengan **Row Level Security (RLS)** (hanya backend `service_role` yang boleh mengubah kolom `plan_tier`).
2. **Verifikasi Webhook Pembayaran di Server (`api/midtrans-webhook.ts`)**:
   - Gunakan `verifyMidtransSignature()` dengan `crypto.timingSafeEqual` agar tidak ada yang bisa memalsukan status bayar lewat DevTools atau request palsu.
3. **Proxy AI di Server (`api/polish.ts`)**:
   - Simpan `GEMINI_API_KEY` hanya di environment variable server (Vercel/Cloudflare), aktifkan rate limiting per user/IP, dan jangan kirim API key milikmu ke browser.
