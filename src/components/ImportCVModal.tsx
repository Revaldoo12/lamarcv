import React, { useEffect, useState } from 'react';
import { CVData } from '../types/cv';
import { extractTextFromPdfFile, parseRawCVText } from '../utils/cvImporter';

interface ImportCVModalProps {
  open: boolean;
  onClose: () => void;
  onImportCV: (imported: CVData) => void;
}

export const ImportCVModal: React.FC<ImportCVModalProps> = ({ open, onClose, onImportCV }) => {
  const [rawText, setRawText] = useState('');
  const [loadingPdf, setLoadingPdf] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setErrorMsg(null);
      setLoadingPdf(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);

    if (file.name.toLowerCase().endsWith('.txt') || file.type === 'text/plain') {
      const text = await file.text();
      setRawText(text.slice(0, 20000));
      e.target.value = '';
      return;
    }

    setLoadingPdf(true);
    try {
      const res = await extractTextFromPdfFile(file);
      if (res.ok) {
        setRawText(res.text);
      } else {
        setErrorMsg(res.error);
      }
    } finally {
      setLoadingPdf(false);
      e.target.value = '';
    }
  };

  const handleParseAndImport = () => {
    if (rawText.trim().length < 20) {
      setErrorMsg('Unggah file PDF/TXT atau tempel minimal beberapa baris teks CV lama kamu.');
      return;
    }
    const parsed = parseRawCVText(rawText);
    onImportCV(parsed);
    setRawText('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-cv-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#18181B]/55 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-lg border border-[#E4E1D8] bg-[#F6F4EF] p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E4E1D8] pb-3">
          <div>
            <h2 id="import-cv-title" className="font-display text-xl font-medium text-[#18181B]">
              Impor CV Lama (PDF atau Teks)
            </h2>
            <p className="mt-0.5 text-xs text-[#52525B]">
              Ekstrak data dari PDF lama atau tempel teks CV agar formulir otomatis terisi tanpa ketik ulang.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela impor CV"
            className="min-h-[36px] min-w-[36px] rounded-md border border-[#D6D3C9] bg-white text-sm font-semibold text-[#3F3F46] hover:bg-[#EDEAE2]"
          >
            ×
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {errorMsg && (
            <div role="alert" className="rounded border border-[#B91C1C]/30 bg-[#FEE2E2] px-3 py-2 text-xs text-[#991B1B]">
              {errorMsg}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-dashed border-[#0F5132]/50 bg-white p-4">
            <div className="text-xs text-[#3F3F46]">
              <div className="font-semibold text-[#18181B]">Unggah File CV (.pdf atau .txt)</div>
              <div className="text-[11px] text-[#52525B]">Diproses langsung di browser, maks 5 MB.</div>
            </div>
            <label className="inline-flex min-h-[40px] items-center rounded-md bg-[#0F5132] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B3D26]">
              {loadingPdf ? 'Membaca PDF...' : 'Pilih File PDF / TXT'}
              <input
                type="file"
                accept=".pdf,.txt,application/pdf,text/plain"
                disabled={loadingPdf}
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="import-raw-text" className="block text-xs font-semibold text-[#3F3F46]">
              Atau tempel teks CV di bawah ini (bisa diedit sebelum diimpor):
            </label>
            <textarea
              id="import-raw-text"
              rows={8}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={`Contoh:\nBudi Santoso\nbudi@email.com | +62 812-1111-2222\n\nPENGALAMAN\nMarketing Intern, PT Karya Maju\n- Mengelola kampanye Instagram dan meningkatkan klik 25%\n\nKEAHLIAN\nSEO, Copywriting, Excel, Google Analytics`}
              className="w-full rounded-md border border-[#D6D3C9] bg-white p-3 font-mono text-xs leading-relaxed text-[#18181B] focus:border-[#0F5132] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] rounded-md border border-[#D6D3C9] bg-white px-4 py-2 text-xs font-semibold text-[#3F3F46] hover:bg-[#EDEAE2]"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={loadingPdf}
              onClick={handleParseAndImport}
              className="min-h-[40px] rounded-md bg-[#0F5132] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B3D26] disabled:opacity-60"
            >
              Isi Formulir Otomatis
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
