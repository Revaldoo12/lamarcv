import React, { useState } from 'react';
import { SAMPLE_CV_EN } from '../data/defaultCV';
import { CVPreview } from './CVPreview';

interface LandingPageProps {
  onOpenEditor: () => void;
  onOpenImport: () => void;
  onOpenPricing: () => void;
  onOpenLegal: (tab: 'privacy' | 'terms') => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onOpenEditor,
  onOpenImport,
  onOpenPricing,
  onOpenLegal,
}) => {
  const [compareMode, setCompareMode] = useState<'before' | 'after'>('before');
  return (
    <div className="min-h-screen bg-[#F6F4EF] text-[#18181B]">
      {/* Header */}
      <header className="border-b border-[#E4E1D8] bg-[#FCFBF8]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-4">
          <a href="#top" className="font-display text-2xl font-semibold tracking-tight text-[#0F5132]">
            LamarCV
          </a>
          <nav aria-label="Navigasi Beranda" className="flex flex-wrap items-center gap-5 text-xs font-semibold text-[#3F3F46]">
            <a href="#fitur" className="hover:text-[#0F5132]">
              Fitur Utama
            </a>
            <a href="#harga" className="hover:text-[#0F5132]">
              Harga Lokal
            </a>
            <button
              type="button"
              onClick={onOpenEditor}
              className="min-h-[40px] rounded-md bg-[#0F5132] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B3D26]"
            >
              Buka Editor CV
            </button>
          </nav>
        </div>
      </header>

      <main id="top">
        {/* Hero Split: Editorial Copy Left, Real Live CV Document Right */}
        <section className="mx-auto grid max-w-6xl grid-cols-1 items-start gap-10 px-5 py-12 lg:grid-cols-12 lg:py-16">
          <div className="space-y-6 lg:col-span-6 lg:pt-4">
            <h1 className="font-display text-4xl font-medium leading-[1.15] tracking-tight text-[#18181B] sm:text-5xl">
              Susun CV ATS bilingual yang terbaca mesin dan rapi di mata HRD.
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-[#52525B] sm:text-base">
              Isi data sekali atau impor PDF lama, cek kecocokan keyword terhadap lowongan kerja, buat Cover Letter otomatis, lalu ekspor ke PDF teks asli dan Word (.doc). Dirancang khusus untuk pelamar kerja Indonesia dan luar negeri.
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={onOpenEditor}
                className="min-h-[46px] rounded-md bg-[#0F5132] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#0B3D26]"
              >
                Mulai Susun CV Gratis
              </button>
              <button
                type="button"
                onClick={onOpenImport}
                className="min-h-[46px] rounded-md border border-[#18181B]/25 bg-white px-5 py-2.5 text-sm font-semibold text-[#18181B] hover:bg-[#EDEAE2]"
              >
                Impor PDF CV Lama
              </button>
            </div>

            <div className="border-t border-[#E4E1D8] pt-5 text-xs leading-relaxed text-[#52525B]">
              Tanpa wajib daftar untuk mencoba. Tersedia 4 template (Classic ATS, Modern Clean, Executive Compact, dan Lokal ATS + Foto untuk BUMN/perusahaan lokal).
            </div>
          </div>

          {/* Live scaled real CV preview (never a grey skeleton box) */}
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-lg border border-[#D6D3C9] bg-[#EBE8DF] p-3 sm:p-5">
              <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-[#52525B]">
                <span>Contoh Output A4 (Teks Asli Terbaca ATS)</span>
                <button
                  type="button"
                  onClick={onOpenEditor}
                  className="text-[#0F5132] underline"
                >
                  Edit langsung
                </button>
              </div>
              <div className="max-h-[500px] overflow-hidden rounded-sm">
                <div className="origin-top-left scale-[0.78] sm:scale-[0.82]" style={{ width: '122%' }}>
                  <CVPreview cv={SAMPLE_CV_EN} isPro={true} />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Editorial Section (Asymmetric 2-column narrative, not generic 3 identical cards) */}
        <section id="fitur" className="border-y border-[#E4E1D8] bg-[#FCFBF8] py-14">
          <div className="mx-auto max-w-6xl px-5">
            <div className="max-w-2xl">
              <h2 className="font-display text-3xl font-medium text-[#18181B]">
                Alat lengkap dari draf pertama sampai wawancara.
              </h2>
              <p className="mt-2 text-sm text-[#52525B]">
                Setiap fitur di LamarCV dibuat untuk memangkas waktu melamar kerja tanpa mengorbankan keterbacaan sistem seleksi.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-2">
              <div className="space-y-2 border-t-2 border-[#0F5132] pt-4">
                <h3 className="font-display text-xl font-medium text-[#18181B]">
                  ATS Job Match &amp; Simulasi Baca Mesin
                </h3>
                <p className="text-sm leading-relaxed text-[#52525B]">
                  Tempel deskripsi lowongan dari LinkedIn, Glints, atau JobStreet. Lihat skor kecocokan, daftar keyword yang belum masuk (klik sekali untuk tambah ke keahlian), dan pratinjau teks polos persis seperti yang dibaca perangkat lunak HR.
                </p>
              </div>

              <div className="space-y-2 border-t border-[#D6D3C9] pt-4">
                <h3 className="font-display text-xl font-medium text-[#18181B]">
                  Poles Poin Pengalaman ID ke EN
                </h3>
                <p className="text-sm leading-relaxed text-[#52525B]">
                  Tulis pengalaman dalam bahasa santai sehari-hari lalu klik Poles. Sistem menawarkan versi kalimat aktif bergaya ATS dalam Bahasa Inggris atau Indonesia dengan perbandingan sebelum-sesudah.
                </p>
              </div>

              <div className="space-y-2 border-t border-[#D6D3C9] pt-4">
                <h3 className="font-display text-xl font-medium text-[#18181B]">
                  Impor PDF Lama &amp; Template BUMN + Foto
                </h3>
                <p className="text-sm leading-relaxed text-[#52525B]">
                  Tidak perlu mengetik ulang dari nol: unggah PDF CV lama untuk mengisi formulir otomatis. Tersedia pula template Lokal ATS + Pas Foto 3x4 untuk melamar ke instansi atau perusahaan dalam negeri.
                </p>
              </div>

              <div className="space-y-2 border-t border-[#D6D3C9] pt-4">
                <h3 className="font-display text-xl font-medium text-[#18181B]">
                  Multi-Versi CV, Cover Letter &amp; Tracker Lamaran
                </h3>
                <p className="text-sm leading-relaxed text-[#52525B]">
                  Duplikasi CV untuk tiap posisi berbeda, susun Cover Letter otomatis, lalu catat status setiap lamaran (Dilamar, Interview, Offering) di satu tempat.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Before vs After ATS Parser Comparison */}
        <section aria-labelledby="compare-heading" className="mx-auto max-w-6xl px-5 py-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <h2 id="compare-heading" className="font-display text-3xl font-medium text-[#18181B]">
                Lihat bedanya saat CV dibaca sistem seleksi ATS.
              </h2>
              <p className="mt-1.5 text-sm text-[#52525B]">
                Banyak CV bergaya desain 2 kolom terlihat bagus di layar, tetapi teksnya bercampur acak saat dipindai sistem rekrutmen.
              </p>
            </div>
            <div role="tablist" aria-label="Perbandingan Sebelum dan Sesudah" className="flex gap-1.5 rounded-md bg-[#EDEAE2] p-1">
              <button
                type="button"
                role="tab"
                aria-selected={compareMode === 'before'}
                onClick={() => setCompareMode('before')}
                className={`min-h-[40px] rounded px-3.5 text-xs font-semibold ${
                  compareMode === 'before'
                    ? 'bg-white text-[#991B1B] shadow-xs'
                    : 'text-[#3F3F46] hover:text-[#18181B]'
                }`}
              >
                Sebelum (CV 2 Kolom Grafis)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={compareMode === 'after'}
                onClick={() => setCompareMode('after')}
                className={`min-h-[40px] rounded px-3.5 text-xs font-semibold ${
                  compareMode === 'after'
                    ? 'bg-white text-[#0F5132] shadow-xs'
                    : 'text-[#3F3F46] hover:text-[#18181B]'
                }`}
              >
                Sesudah (Format LamarCV)
              </button>
            </div>
          </div>

          <div className="mt-6 rounded-md border border-[#E4E1D8] bg-white p-5 sm:p-6">
            {compareMode === 'before' ? (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wide text-[#991B1B]">
                    Hasil Pembacaan Mesin ATS (Tercampur)
                  </div>
                  <pre className="overflow-auto whitespace-pre-wrap rounded border border-[#B91C1C]/25 bg-[#FEF2F2] p-3.5 font-mono text-[11px] leading-relaxed text-[#7F1D1D]">
{`RAKA PRATAMA   SKILL: ████░ React
Jakarta 0812-  Frontend Intern Feb 2026
3456-7890      SQL ███░░  PT Solusi Digital
raka@mail      • Built dashboard...`}
                  </pre>
                </div>
                <div className="space-y-2.5 text-xs leading-relaxed text-[#3F3F46]">
                  <div className="font-bold text-[#18181B]">Kenapa sering gagal di tahap awal?</div>
                  <ul className="list-disc space-y-1.5 pl-4">
                    <li>Kolom kiri dan kanan digabung jadi satu baris sehingga nomor HP, tanggal, dan skill saling bertabrakan.</li>
                    <li>Grafik bar skill (<code>████░</code>) tidak terbaca sebagai kata kunci oleh parser ATS.</li>
                    <li>Ekspor PDF berbasis gambar/kanvas membuat mesin membaca 0 kata.</li>
                  </ul>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wide text-[#0F5132]">
                    Hasil Pembacaan Mesin ATS (Bersih &amp; Terstruktur)
                  </div>
                  <pre className="overflow-auto whitespace-pre-wrap rounded border border-[#0F5132]/25 bg-[#E9F3EE] p-3.5 font-mono text-[11px] leading-relaxed text-[#0F5132]">
{`RAKA PRATAMA
Jakarta, Indonesia | +62 812-3456-7890 | raka.pratama@example.com

EXPERIENCE
Frontend Developer Intern, PT Solusi Digital Nusantara (Feb 2026 - Aug 2026)
- Built reusable dashboard components in React and TypeScript...

SKILLS
TypeScript, React, Next.js, Tailwind CSS, SQL, REST API`}
                  </pre>
                </div>
                <div className="space-y-2.5 text-xs leading-relaxed text-[#3F3F46]">
                  <div className="font-bold text-[#18181B]">Keunggulan dokumen output LamarCV:</div>
                  <ul className="list-disc space-y-1.5 pl-4">
                    <li>Alur satu kolom linear: judul bagian, jabatan, dan periode terbaca tepat di kolom yang benar.</li>
                    <li>PDF teks asli (*text-selectable*) plus opsi ekspor Word (<code>.doc</code>) untuk portal rekrutmen.</li>
                    <li>Dilengkapi skor kecocokan keyword dan panduan latihan interview STAR dari CV yang sama.</li>
                  </ul>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Honest 2-Tier Local Pricing */}
        <section id="harga" className="mx-auto max-w-5xl px-5 py-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-3xl font-medium text-[#18181B]">
                Harga transparan untuk pelamar lokal.
              </h2>
              <p className="mt-1.5 text-sm text-[#52525B]">
                Gratis untuk menyusun CV, cek ATS, dan unduh PDF ber-watermark. Upgrade kapan saja via QRIS atau e-wallet.
              </p>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="flex flex-col justify-between rounded-md border border-[#D6D3C9] bg-white p-6">
              <div>
                <div className="text-xs font-bold uppercase tracking-wide text-[#52525B]">Sekali Bayar</div>
                <h3 className="mt-1 font-display text-2xl font-medium text-[#18181B]">Paket Lamar 14 Hari</h3>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-3xl font-bold text-[#18181B]">Rp19.000</span>
                  <span className="text-xs text-[#52525B]">/ 14 hari</span>
                </div>
                <ul className="mt-5 space-y-2 text-xs text-[#3F3F46]">
                  <li>✓ Unduh PDF CV &amp; Word (.doc) bebas watermark</li>
                  <li>✓ Unduh PDF Cover Letter bebas watermark</li>
                  <li>✓ Simpan banyak versi CV untuk beda lowongan</li>
                  <li>✓ Tanpa perpanjangan otomatis</li>
                </ul>
              </div>
              <button
                type="button"
                onClick={onOpenPricing}
                className="mt-6 min-h-[44px] w-full rounded-md border border-[#0F5132] bg-white px-4 py-2 text-xs font-semibold text-[#0F5132] hover:bg-[#E9F3EE]"
              >
                Lihat Simulasi Checkout 14 Hari
              </button>
            </div>

            <div className="flex flex-col justify-between rounded-md border-2 border-[#0F5132] bg-white p-6">
              <div>
                <div className="text-xs font-bold uppercase tracking-wide text-[#0F5132]">Pelamar Aktif</div>
                <h3 className="mt-1 font-display text-2xl font-medium text-[#18181B]">LamarCV Pro Bulanan</h3>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-3xl font-bold text-[#18181B]">Rp29.000</span>
                  <span className="text-xs text-[#52525B]">/ bulan</span>
                </div>
                <ul className="mt-5 space-y-2 text-xs text-[#3F3F46]">
                  <li>✓ Semua fitur Paket 14 Hari</li>
                  <li>✓ Versi CV &amp; Tracker Lamaran tanpa batas</li>
                  <li>✓ Panduan Latihan Interview (Metode STAR)</li>
                  <li>✓ Ekspor PDF &amp; Word tanpa batas</li>
                  <li>✓ Siap sinkronisasi cloud Supabase</li>
                </ul>
              </div>
              <button
                type="button"
                onClick={onOpenPricing}
                className="mt-6 min-h-[44px] w-full rounded-md bg-[#0F5132] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B3D26]"
              >
                Pilih Pro Bulanan
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E4E1D8] bg-[#FCFBF8] px-5 py-6 text-xs text-[#52525B]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <span>LamarCV: Pembuat CV ATS Bilingual, Cover Letter, dan Tracker Lamaran Kerja.</span>
          <div className="flex items-center gap-4 font-semibold">
            <button type="button" onClick={() => onOpenLegal('privacy')} className="hover:text-[#0F5132] underline">
              Kebijakan Privasi
            </button>
            <button type="button" onClick={() => onOpenLegal('terms')} className="hover:text-[#0F5132] underline">
              Syarat &amp; Ketentuan
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
