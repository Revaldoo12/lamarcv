import React, { useEffect } from 'react';

interface LegalModalProps {
  open: boolean;
  tab: 'privacy' | 'terms';
  onTabChange: (tab: 'privacy' | 'terms') => void;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ open, tab, onTabChange, onClose }) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#18181B]/55 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-lg border border-[#E4E1D8] bg-[#F6F4EF] shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E4E1D8] p-5">
          <div>
            <h2 id="legal-modal-title" className="font-display text-2xl font-medium text-[#18181B]">
              {tab === 'privacy' ? 'Kebijakan Privasi' : 'Syarat & Ketentuan'}
            </h2>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => onTabChange('privacy')}
                className={`rounded px-3 py-1 text-xs font-semibold ${
                  tab === 'privacy'
                    ? 'bg-[#0F5132] text-white'
                    : 'border border-[#D6D3C9] bg-white text-[#3F3F46]'
                }`}
              >
                Kebijakan Privasi
              </button>
              <button
                type="button"
                onClick={() => onTabChange('terms')}
                className={`rounded px-3 py-1 text-xs font-semibold ${
                  tab === 'terms'
                    ? 'bg-[#0F5132] text-white'
                    : 'border border-[#D6D3C9] bg-white text-[#3F3F46]'
                }`}
              >
                Syarat &amp; Ketentuan
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dokumen legal"
            className="min-h-[36px] min-w-[36px] rounded-md border border-[#D6D3C9] bg-white text-sm font-semibold text-[#3F3F46] hover:bg-[#EDEAE2]"
          >
            ×
          </button>
        </div>

        <div className="overflow-y-auto p-5 text-xs leading-relaxed text-[#3F3F46] space-y-4">
          {tab === 'privacy' ? (
            <>
              <section className="space-y-1">
                <h3 className="text-sm font-bold text-[#18181B]">1. Penyimpanan Data CV &amp; Pas Foto</h3>
                <p>
                  Pada mode lokal, seluruh data CV, tracker lamaran, dan pas foto 3x4 diproses dan disimpan langsung di browser perangkat kamu (<code>localStorage</code>). Tidak ada data CV yang dikirim ke server pihak ketiga tanpa tindakan aktif dari kamu.
                </p>
              </section>
              <section className="space-y-1">
                <h3 className="text-sm font-bold text-[#18181B]">2. Sinkronisasi Cloud (Jika Login Diaktifkan)</h3>
                <p>
                  Apabila kamu masuk menggunakan akun cloud Supabase, data CV disimpan di database yang dilindungi <strong>Row Level Security (RLS)</strong> sehingga hanya akun pemilik yang dapat membaca, mengubah, atau menghapus data tersebut.
                </p>
              </section>
              <section className="space-y-1">
                <h3 className="text-sm font-bold text-[#18181B]">3. Hak Hapus Data Penuh</h3>
                <p>
                  Kami tidak menjual atau membagikan data pelamar kepada rekruter maupun pengiklan. Kamu dapat menghapus seluruh data lokal kapan saja melalui tombol <strong>Hapus Semua Data Lokal</strong> di menu Pengaturan.
                </p>
              </section>
            </>
          ) : (
            <>
              <section className="space-y-1">
                <h3 className="text-sm font-bold text-[#18181B]">1. Penggunaan Layanan</h3>
                <p>
                  LamarCV adalah alat bantu penyusunan CV ATS, Cover Letter, dan persiapan wawancara. Pengguna bertanggung jawab penuh atas kebenaran informasi pengalaman kerja, pendidikan, dan kontak yang dicantumkan dalam CV.
                </p>
              </section>
              <section className="space-y-1">
                <h3 className="text-sm font-bold text-[#18181B]">2. Paket Gratis &amp; Paket Berbayar</h3>
                <p>
                  Fitur dasar penyusunan CV, ATS checker, dan ekspor PDF ber-watermark dapat digunakan gratis. Paket berbayar membuka ekspor bebas watermark, versi CV tanpa batas, serta panduan persiapan wawancara penuh. Pembayaran diproses melalui mitra payment gateway resmi.
                </p>
              </section>
              <section className="space-y-1">
                <h3 className="text-sm font-bold text-[#18181B]">3. Batasan Tanggung Jawab</h3>
                <p>
                  Skor ATS dan panduan wawancara disusun untuk membantu meningkatkan keterbacaan dokumen lamaran, namun keputusan akhir seleksi sepenuhnya berada di tangan perusahaan penerima kerja.
                </p>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
