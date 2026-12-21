import React, { useEffect, useState } from 'react';
import { PlanType } from '../types/cv';

interface PricingModalProps {
  open: boolean;
  currentPlan: PlanType;
  onClose: () => void;
  onSelectPlan: (plan: PlanType) => void;
}

export const PricingModal: React.FC<PricingModalProps> = ({
  open,
  currentPlan,
  onClose,
  onSelectPlan,
}) => {
  const [selectedCheckout, setSelectedCheckout] = useState<'pass-14d' | 'pro-monthly' | null>(null);
  const [processing, setProcessing] = useState(false);
  const [checkoutErr, setCheckoutErr] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{
    orderId: string;
    planLabel: string;
    amount: string;
    paidAt: string;
  } | null>(null);

  const useServerPayment =
    typeof import.meta !== 'undefined' &&
    (import.meta as { env?: Record<string, string> }).env?.VITE_USE_SERVER_PAYMENT === 'true';

  useEffect(() => {
    if (!open) {
      setSelectedCheckout(null);
      setProcessing(false);
      setCheckoutErr(null);
      setReceipt(null);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSimulatePay = async () => {
    if (!selectedCheckout) return;
    setProcessing(true);
    setCheckoutErr(null);

    if (useServerPayment) {
      try {
        const res = await fetch('/api/create-transaction', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ plan: selectedCheckout }),
        });
        const data = (await res.json()) as { redirectUrl?: string; error?: string };
        if (res.ok && data.redirectUrl) {
          window.location.href = data.redirectUrl;
          return;
        }
        setCheckoutErr(data.error || 'Gagal membuat transaksi pembayaran.');
      } catch {
        setCheckoutErr('Tidak dapat terhubung ke server pembayaran.');
      } finally {
        setProcessing(false);
      }
      return;
    }

    setTimeout(() => {
      onSelectPlan(selectedCheckout);
      setProcessing(false);
      setReceipt({
        orderId: `LMR-${selectedCheckout === 'pass-14d' ? '14D' : 'PRO'}-${Date.now().toString().slice(-6)}`,
        planLabel:
          selectedCheckout === 'pass-14d' ? 'Paket Lamar 14 Hari' : 'LamarCV Pro Bulanan',
        amount: selectedCheckout === 'pass-14d' ? 'Rp19.000' : 'Rp29.000',
        paidAt: new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }),
      });
    }, 650);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pricing-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#18181B]/55 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-lg border border-[#E4E1D8] bg-[#F6F4EF] p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E4E1D8] pb-4">
          <div>
            <h2 id="pricing-modal-title" className="font-display text-2xl font-medium text-[#18181B]">
              Ekspor PDF Bebas Watermark
            </h2>
            <p className="mt-1 text-xs text-[#52525B]">
              Pilih paket sesuai kebutuhan melamar kerja. Pembayaran lokal via QRIS, GoPay, OVO, atau Transfer VA.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela harga"
            className="min-h-[36px] min-w-[36px] rounded-md border border-[#D6D3C9] bg-white text-sm font-semibold text-[#3F3F46] hover:bg-[#EDEAE2]"
          >
            ×
          </button>
        </div>

        {receipt ? (
          <div className="mt-5 space-y-4 rounded-md border border-[#0F5132]/30 bg-white p-5">
            <div className="flex items-center justify-between border-b border-[#F1EFE9] pb-3">
              <div>
                <div className="text-xs font-bold uppercase tracking-wide text-[#0F5132]">
                  Pembayaran Terverifikasi (Simulasi)
                </div>
                <div className="mt-0.5 font-display text-xl font-medium text-[#18181B]">
                  Invoice #{receipt.orderId}
                </div>
              </div>
              <span className="rounded bg-[#E9F3EE] px-2.5 py-1 text-xs font-bold text-[#0F5132]">
                LUNAS
              </span>
            </div>
            <dl className="grid grid-cols-2 gap-2 text-xs">
              <dt className="text-[#52525B]">Paket</dt>
              <dd className="text-right font-semibold text-[#18181B]">{receipt.planLabel}</dd>
              <dt className="text-[#52525B]">Total Bayar</dt>
              <dd className="text-right font-semibold text-[#18181B]">{receipt.amount}</dd>
              <dt className="text-[#52525B]">Waktu</dt>
              <dd className="text-right text-[#18181B]">{receipt.paidAt}</dd>
            </dl>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] w-full rounded-md bg-[#0F5132] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B3D26]"
            >
              Lanjut ke Editor &amp; Unduh PDF Bebas Watermark
            </button>
          </div>
        ) : !selectedCheckout ? (
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Tier 1: One-time 14-day pass */}
            <div className="flex flex-col justify-between rounded-md border border-[#D6D3C9] bg-white p-5">
              <div>
                <div className="text-xs font-bold uppercase tracking-wide text-[#52525B]">
                  Sekali Bayar
                </div>
                <h3 className="mt-1 font-display text-xl font-medium text-[#18181B]">
                  Paket Lamar 14 Hari
                </h3>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-2xl font-bold text-[#18181B]">Rp19.000</span>
                  <span className="text-xs text-[#52525B]">/ 14 hari</span>
                </div>
                <ul className="mt-4 space-y-2 text-xs text-[#3F3F46]">
                  <li>✓ Unduh PDF CV ATS tanpa watermark</li>
                  <li>✓ Unduh PDF Cover Letter tanpa watermark</li>
                  <li>✓ Simpan hingga 5 versi CV untuk beda lowongan</li>
                  <li>✓ Tidak ada perpanjangan otomatis</li>
                </ul>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCheckout('pass-14d')}
                className="mt-5 min-h-[44px] w-full rounded-md border border-[#0F5132] bg-white px-4 py-2 text-xs font-semibold text-[#0F5132] hover:bg-[#E9F3EE]"
              >
                {currentPlan === 'pass-14d' ? 'Paket Sedang Aktif' : 'Pilih Paket 14 Hari'}
              </button>
            </div>

            {/* Tier 2: Monthly Pro */}
            <div className="flex flex-col justify-between rounded-md border-2 border-[#0F5132] bg-white p-5">
              <div>
                <div className="text-xs font-bold uppercase tracking-wide text-[#0F5132]">
                  Untuk Job Seeker Aktif
                </div>
                <h3 className="mt-1 font-display text-xl font-medium text-[#18181B]">
                  LamarCV Pro Bulanan
                </h3>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-2xl font-bold text-[#18181B]">Rp29.000</span>
                  <span className="text-xs text-[#52525B]">/ bulan</span>
                </div>
                <ul className="mt-4 space-y-2 text-xs text-[#3F3F46]">
                  <li>✓ Semua fitur Paket 14 Hari</li>
                  <li>✓ Versi CV tanpa batas (simpan &amp; duplikat)</li>
                  <li>✓ Ekspor PDF CV &amp; Cover Letter tanpa batas</li>
                  <li>✓ Integrasi Gemini API untuk poles kalimat</li>
                </ul>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCheckout('pro-monthly')}
                className="mt-5 min-h-[44px] w-full rounded-md bg-[#0F5132] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B3D26]"
              >
                {currentPlan === 'pro-monthly' ? 'Paket Sedang Aktif' : 'Pilih Pro Bulanan'}
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5 rounded-md border border-[#D6D3C9] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1EFE9] pb-3">
              <div>
                <div className="text-xs font-semibold text-[#52525B]">Checkout QRIS (Mode Simulasi)</div>
                <div className="text-base font-bold text-[#18181B]">
                  {selectedCheckout === 'pass-14d'
                    ? 'Paket Lamar 14 Hari - Rp19.000'
                    : 'LamarCV Pro Bulanan - Rp29.000'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCheckout(null)}
                className="text-xs font-semibold text-[#0F5132] hover:underline"
              >
                Ganti Paket
              </button>
            </div>

            <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row sm:items-start">
              {/* Honest placeholder QRIS box */}
              <div
                aria-label="Placeholder kode QRIS simulasi"
                className="flex h-36 w-36 shrink-0 flex-col items-center justify-center rounded-md border-2 border-dashed border-[#0F5132]/40 bg-[#F6F4EF] p-3 text-center"
              >
                <span className="text-xs font-bold text-[#0F5132]">QRIS DEMO</span>
                <span className="mt-1 text-[10px] leading-snug text-[#52525B]">
                  Hubungkan API Midtrans / Xendit / Mayar di produksi
                </span>
              </div>

              <div className="space-y-3 text-xs text-[#3F3F46]">
                {checkoutErr && (
                  <div role="alert" className="rounded bg-[#FEE2E2] px-3 py-2 text-[#991B1B]">
                    {checkoutErr}
                  </div>
                )}
                <p>
                  {useServerPayment
                    ? 'Kamu akan diarahkan ke halaman pembayaran QRIS / VA resmi Midtrans.'
                    : 'Ini adalah simulasi pembayaran lokal untuk menguji alur konversi dari gratis ke Pro pada MVP kamu. Di produksi, tombol ini memanggil endpoint /api/create-transaction.'}
                </p>
                <button
                  type="button"
                  disabled={processing}
                  onClick={handleSimulatePay}
                  className="min-h-[44px] rounded-md bg-[#0F5132] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0B3D26] disabled:opacity-60"
                >
                  {processing
                    ? 'Memverifikasi Pembayaran...'
                    : useServerPayment
                      ? 'Lanjut Bayar via QRIS'
                      : 'Simulasikan Pembayaran Berhasil'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
