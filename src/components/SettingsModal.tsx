import React, { useEffect, useState } from 'react';
import { PlanType } from '../types/cv';

interface SettingsModalProps {
  open: boolean;
  geminiApiKey: string;
  plan: PlanType;
  onSaveApiKey: (key: string) => void;
  onResetPlan: () => void;
  onExportJson: () => void;
  onImportJson: (jsonText: string) => { ok: boolean; error?: string };
  onWipeAllLocalData: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  geminiApiKey,
  plan,
  onSaveApiKey,
  onResetPlan,
  onExportJson,
  onImportJson,
  onWipeAllLocalData,
  onClose,
}) => {
  const [keyInput, setKeyInput] = useState(geminiApiKey);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setKeyInput(geminiApiKey);
    setConfirmWipe(false);
    setStatusMsg(null);
  }, [geminiApiKey, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveApiKey(keyInput.trim());
    setStatusMsg({
      kind: 'ok',
      text: keyInput.trim()
        ? 'API key disimpan sementara di sessionStorage (otomatis terhapus saat tab ditutup).'
        : 'API key dihapus dari sesi ini.',
    });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 512 * 1024) {
      setStatusMsg({ kind: 'err', text: 'Ukuran file melebihi batas aman 512 KB.' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const res = onImportJson(String(reader.result || ''));
      setStatusMsg(
        res.ok
          ? { kind: 'ok', text: 'Backup JSON tervalidasi dan berhasil dimuat.' }
          : { kind: 'err', text: res.error || 'File JSON tidak valid.' }
      );
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#18181B]/55 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-lg border border-[#E4E1D8] bg-[#F6F4EF] p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E4E1D8] pb-3">
          <div>
            <h2 id="settings-modal-title" className="font-display text-xl font-medium text-[#18181B]">
              Pengaturan, Keamanan &amp; Backup
            </h2>
            <p className="mt-0.5 text-xs text-[#52525B]">
              Draft CV disimpan lokal di browser. Impor JSON dibatasi 512 KB dan disanitasi otomatis.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengaturan"
            className="min-h-[36px] min-w-[36px] rounded-md border border-[#D6D3C9] bg-white text-sm font-semibold text-[#3F3F46] hover:bg-[#EDEAE2]"
          >
            ×
          </button>
        </div>

        <div className="mt-4 space-y-5">
          {statusMsg && (
            <div
              role="status"
              className={`rounded border px-3 py-2 text-xs ${
                statusMsg.kind === 'ok'
                  ? 'border-[#0F5132]/30 bg-[#E9F3EE] text-[#0F5132]'
                  : 'border-[#B91C1C]/30 bg-[#FEE2E2] text-[#991B1B]'
              }`}
            >
              {statusMsg.text}
            </div>
          )}

          {/* Optional Gemini API key in sessionStorage */}
          <form onSubmit={handleSave} className="space-y-2.5 rounded-md border border-[#E4E1D8] bg-white p-4">
            <label htmlFor="gemini-key-input" className="block text-xs font-bold text-[#18181B]">
              Gemini API Key (Opsional, Hanya Sesi Tab Ini)
            </label>
            <p className="text-[11px] leading-relaxed text-[#52525B]">
              Disimpan di <code>sessionStorage</code> saja agar otomatis hilang saat tab ditutup. Untuk rilis publik, gunakan proxy server di <code>api/polish.ts</code>.
            </p>
            <div className="flex gap-2">
              <input
                id="gemini-key-input"
                type="password"
                autoComplete="off"
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                placeholder="AIza..."
                className="w-full rounded-md border border-[#D6D3C9] bg-white px-3 py-2 text-xs text-[#18181B]"
              />
              <button
                type="submit"
                className="min-h-[38px] shrink-0 rounded-md bg-[#0F5132] px-4 text-xs font-semibold text-white hover:bg-[#0B3D26]"
              >
                Simpan
              </button>
            </div>
          </form>

          {/* Backup JSON */}
          <div className="space-y-3 rounded-md border border-[#E4E1D8] bg-white p-4">
            <div className="text-xs font-bold text-[#18181B]">Cadangkan / Pindahkan Draft CV</div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onExportJson}
                className="min-h-[40px] rounded-md border border-[#D6D3C9] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#18181B] hover:bg-[#F6F4EF]"
              >
                Unduh Backup (.json)
              </button>
              <label className="inline-flex min-h-[40px] items-center rounded-md border border-[#D6D3C9] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#18181B] hover:bg-[#F6F4EF]">
                Muat Backup (.json)
                <input type="file" accept=".json,application/json" onChange={handleFileUpload} className="sr-only" />
              </label>
            </div>
          </div>

          {plan !== 'free' && (
            <div className="flex items-center justify-between rounded-md border border-[#E4E1D8] bg-white p-4">
              <div className="text-xs text-[#3F3F46]">
                Status aktif: <strong className="text-[#0F5132]">{plan === 'pass-14d' ? 'Paket 14 Hari' : 'Pro Bulanan'}</strong>
              </div>
              <button
                type="button"
                onClick={() => {
                  onResetPlan();
                  setStatusMsg({ kind: 'ok', text: 'Status dikembalikan ke Versi Gratis untuk pengujian.' });
                }}
                className="text-xs font-semibold text-[#B91C1C] hover:underline"
              >
                Reset ke Gratis (Uji Coba)
              </button>
            </div>
          )}
          {/* Full Local Data Wipe Control */}
          <div className="rounded-md border border-[#B91C1C]/25 bg-white p-4 space-y-2">
            <div className="text-xs font-bold text-[#991B1B]">Kontrol Privasi: Hapus Semua Data Lokal</div>
            <p className="text-[11px] text-[#52525B]">
              Menghapus seluruh versi CV, pas foto, tracker lamaran, dan API key dari browser ini.
            </p>
            {!confirmWipe ? (
              <button
                type="button"
                onClick={() => setConfirmWipe(true)}
                className="min-h-[38px] rounded border border-[#B91C1C]/40 px-3 py-1 text-xs font-semibold text-[#991B1B] hover:bg-[#FEE2E2]"
              >
                Hapus Semua Data Lokal
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onWipeAllLocalData();
                    setConfirmWipe(false);
                    onClose();
                  }}
                  className="min-h-[38px] rounded bg-[#991B1B] px-3.5 py-1 text-xs font-semibold text-white hover:bg-[#7F1D1D]"
                >
                  Ya, Hapus Permanen
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmWipe(false)}
                  className="min-h-[38px] rounded border border-[#D6D3C9] px-3 py-1 text-xs font-semibold text-[#3F3F46]"
                >
                  Batal
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
