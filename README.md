# LamarCV (MVP)

Aplikasi web pembuat **CV ATS-Friendly**, **ATS Job Match Checker**, dan **Cover Letter Generator** bilingual (Indonesia / Inggris) dengan ekspor PDF teks asli (*text-selectable*).

## Fitur MVP
- **Smart CV Editor + Live A4 Preview**: Isi data diri, pengalaman, pendidikan, proyek, keahlian, dan sertifikasi dengan pratinjau A4 langsung.
- **2 Template ATS-Friendly**: `Classic ATS (Serif)` dan `Modern Clean (Sans)`, struktur satu kolom tanpa tabel/grafis rumit agar terbaca parser ATS.
- **Bilingual (ID / EN) & Poles Kalimat**: Ubah poin pengalaman santai menjadi kalimat aktif ATS secara lokal, atau hubungkan **Gemini API Key** di menu Pengaturan untuk penulisan ulang yang lebih fleksibel.
- **ATS Job Match Checker**: Tempel deskripsi lowongan (*Job Description*) untuk melihat skor kecocokan, daftar keyword cocok vs belum ada (klik untuk tambah ke skill), serta audit 6 poin struktur ATS.
- **Cover Letter Generator**: Susun surat lamaran otomatis (ID / EN, gaya Formal / Ringkas) dari data CV, salin teks, atau unduh PDF.
- **Ekspor PDF Teks Asli**: Dibangun dengan `@react-pdf/renderer` sehingga teks bisa diseleksi dan dipindai mesin ATS.
- **Alur Monetisasi Freemium + Simulasi QRIS**: Paket Sekali Bayar 14 Hari (Rp19.000) dan Pro Bulanan (Rp29.000), siap disambungkan ke Midtrans / Xendit / Mayar.

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Build produksi:

```bash
npm run build
```

## Langkah Lanjut ke Produksi (Jual ke Pengguna)
1. **Autentikasi & Database**: Hubungkan Supabase Auth (Google Login) + tabel `resumes` dan `subscriptions`.
2. **Payment Gateway Lokal**: Ganti tombol simulasi di `src/components/PricingModal.tsx` dengan endpoint backend Midtrans Snap / Xendit Invoice / Mayar untuk pembayaran QRIS otomatis.
3. **AI Backend Proxy**: Pindahkan pemanggilan Gemini API dari browser ke serverless function (Vercel/Cloudflare Workers) agar API key aman di sisi server dan bisa dibatasi kuota per pengguna.
