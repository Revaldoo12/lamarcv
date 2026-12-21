import React, { useMemo, useState } from 'react';
import { pdf } from '@react-pdf/renderer';
import { CVData, CVLanguage } from '../types/cv';
import { analyzeATS } from '../utils/atsAnalyzer';
import { generateCoverLetterLocal } from '../utils/polisher';
import { cvToAtsPlainText } from '../utils/exportDoc';
import { formatInterviewPrepText, generateInterviewPrep } from '../utils/interviewPrep';
import { ROLE_JD_PRESETS, SAMPLE_JOB_DESCRIPTION } from '../data/defaultCV';
import { CoverLetterPdfDocument } from './CVPdfDocument';
import { sanitizeFilename } from '../utils/security';

interface ATSPanelProps {
  cv: CVData;
  isPro: boolean;
  onAddSkill: (skill: string) => void;
  onOpenPricing: () => void;
}

export const ATSPanel: React.FC<ATSPanelProps> = ({ cv, isPro, onAddSkill, onOpenPricing }) => {
  const [subTab, setSubTab] = useState<'ats' | 'cover-letter' | 'interview' | 'parser'>('ats');
  const [jobDescription, setJobDescription] = useState(SAMPLE_JOB_DESCRIPTION);

  // Cover letter state
  const [companyName, setCompanyName] = useState('PT Teknologi Nusantara');
  const [targetRole, setTargetRole] = useState('Junior Frontend Engineer');
  const [hiringManager, setHiringManager] = useState('');
  const [clLang, setClLang] = useState<CVLanguage>(cv.language);
  const [tone, setTone] = useState<'formal' | 'direct'>('formal');
  const [coverLetterText, setCoverLetterText] = useState('');
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const [parserCopyMsg, setParserCopyMsg] = useState<string | null>(null);
  const [interviewCopyMsg, setInterviewCopyMsg] = useState<string | null>(null);
  const [exportingCL, setExportingCL] = useState(false);

  const report = useMemo(() => analyzeATS(cv, jobDescription), [cv, jobDescription]);
  const atsRawText = useMemo(() => cvToAtsPlainText(cv), [cv]);
  const interviewQuestions = useMemo(
    () => generateInterviewPrep(cv, report, targetRole, companyName, clLang),
    [cv, report, targetRole, companyName, clLang]
  );

  const handleCopyInterview = async () => {
    const text = formatInterviewPrepText(interviewQuestions, targetRole, companyName);
    try {
      await navigator.clipboard.writeText(text);
      setInterviewCopyMsg('Panduan persiapan interview tersalin ke clipboard.');
    } catch {
      setInterviewCopyMsg('Gagal menyalin otomatis. Silakan salin manual.');
    }
  };

  const applyPreset = (presetId: string) => {
    const found = ROLE_JD_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setJobDescription(found.jd);
    setCompanyName(found.company);
    setTargetRole(found.role);
  };

  const handleGenerateCoverLetter = () => {
    const generated = generateCoverLetterLocal(
      cv,
      {
        companyName,
        targetRole,
        hiringManager,
        jobDescription,
        language: clLang,
        tone,
      },
      report.matchedKeywords
    );
    setCoverLetterText(generated);
    setCopyFeedback(null);
  };

  const handleCopyCoverLetter = async () => {
    if (!coverLetterText.trim()) return;
    try {
      await navigator.clipboard.writeText(coverLetterText);
      setCopyFeedback('Teks Cover Letter tersalin ke clipboard.');
    } catch {
      setCopyFeedback('Gagal menyalin otomatis. Silakan blok teks dan tekan Ctrl+C.');
    }
  };

  const handleCopyPlainText = async () => {
    if (!atsRawText) return;
    try {
      await navigator.clipboard.writeText(atsRawText);
      setParserCopyMsg('Teks polos ATS tersalin ke clipboard.');
    } catch {
      setParserCopyMsg('Gagal menyalin otomatis. Blok teks di bawah lalu tekan Ctrl+C.');
    }
  };

  const handleDownloadCoverLetterPdf = async () => {
    if (!coverLetterText.trim()) return;
    setExportingCL(true);
    try {
      const contactLine = [cv.personal.email, cv.personal.phone, cv.personal.location]
        .filter(Boolean)
        .join(' | ');
      const blob = await pdf(
        <CoverLetterPdfDocument
          fullName={cv.personal.fullName || 'Cover Letter'}
          contactLine={contactLine}
          content={coverLetterText}
          isPro={isPro}
        />
      ).toBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `CoverLetter-${sanitizeFilename(companyName, 'LamarCV')}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExportingCL(false);
    }
  };

  const scoreColor =
    report.overallScore >= 75
      ? 'text-[#0F5132] bg-[#E9F3EE] border-[#0F5132]/30'
      : report.overallScore >= 50
        ? 'text-[#92400E] bg-[#FEF3C7] border-[#B45309]/30'
        : 'text-[#991B1B] bg-[#FEE2E2] border-[#B91C1C]/30';

  return (
    <div className="space-y-5">
      {/* Sub-navigation */}
      <div role="tablist" aria-label="Mode Analisis" className="flex flex-wrap gap-1.5 border-b border-[#E4E1D8] pb-3">
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'ats'}
          onClick={() => setSubTab('ats')}
          className={`min-h-[40px] rounded-md px-3 py-1.5 text-xs font-semibold ${
            subTab === 'ats'
              ? 'bg-[#0F5132] text-white'
              : 'bg-[#EDEAE2] text-[#3F3F46] hover:bg-[#E2DFD5]'
          }`}
        >
          Skor ATS ({report.overallScore}%)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'cover-letter'}
          onClick={() => setSubTab('cover-letter')}
          className={`min-h-[40px] rounded-md px-3 py-1.5 text-xs font-semibold ${
            subTab === 'cover-letter'
              ? 'bg-[#0F5132] text-white'
              : 'bg-[#EDEAE2] text-[#3F3F46] hover:bg-[#E2DFD5]'
          }`}
        >
          Cover Letter
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'interview'}
          onClick={() => setSubTab('interview')}
          className={`min-h-[40px] rounded-md px-3 py-1.5 text-xs font-semibold ${
            subTab === 'interview'
              ? 'bg-[#0F5132] text-white'
              : 'bg-[#EDEAE2] text-[#3F3F46] hover:bg-[#E2DFD5]'
          }`}
        >
          Latihan Interview
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'parser'}
          onClick={() => setSubTab('parser')}
          className={`min-h-[40px] rounded-md px-3 py-1.5 text-xs font-semibold ${
            subTab === 'parser'
              ? 'bg-[#0F5132] text-white'
              : 'bg-[#EDEAE2] text-[#3F3F46] hover:bg-[#E2DFD5]'
          }`}
        >
          Simulasi Baca ATS
        </button>
      </div>

      {subTab === 'ats' && (
        <div className="space-y-5">
          {/* Role JD Presets */}
          <div className="space-y-1.5">
            <span className="block text-[11px] font-semibold text-[#52525B]">
              Coba cepat dengan contoh lowongan lokal:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {ROLE_JD_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset.id)}
                  className="rounded border border-[#D6D3C9] bg-white px-2.5 py-1 text-[11px] font-medium text-[#3F3F46] hover:border-[#0F5132] hover:text-[#0F5132]"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Job description input */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="jd-textarea" className="text-xs font-semibold text-[#18181B]">
                Tempel Deskripsi Lowongan (Job Description)
              </label>
              {jobDescription && (
                <button
                  type="button"
                  onClick={() => setJobDescription('')}
                  className="text-xs text-[#52525B] hover:text-[#18181B]"
                >
                  Bersihkan
                </button>
              )}
            </div>
            <textarea
              id="jd-textarea"
              rows={5}
              maxLength={4000}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Tempel kualifikasi dan tanggung jawab dari LinkedIn, Glints, Kalibrr, atau JobStreet..."
              className="w-full rounded-md border border-[#D6D3C9] bg-white p-3 text-xs leading-relaxed text-[#18181B] placeholder:text-[#71717A] focus:border-[#0F5132] focus:outline-none"
            />
          </div>

          {/* Score Summary */}
          <div className={`rounded-md border p-4 ${scoreColor}`}>
            <div className="flex items-baseline justify-between gap-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide opacity-80">
                  Skor Kecocokan ATS
                </div>
                <div className="mt-1 font-display text-3xl font-semibold">
                  {report.overallScore} / 100
                </div>
              </div>
              <div className="space-y-0.5 text-right text-xs">
                <div>Kecocokan Keyword: <strong>{report.keywordScore}%</strong></div>
                <div>Kelengkapan Struktur: <strong>{report.structureScore}%</strong></div>
              </div>
            </div>
          </div>

          {/* Keywords Breakdown */}
          {jobDescription.trim().length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-md border border-[#E4E1D8] bg-white p-3.5">
                <h3 className="text-xs font-bold text-[#0F5132]">
                  Keyword Cocok ({report.matchedKeywords.length})
                </h3>
                {report.matchedKeywords.length === 0 ? (
                  <p className="mt-2 text-xs text-[#52525B]">Belum ada keyword yang cocok.</p>
                ) : (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {report.matchedKeywords.map((kw) => (
                      <span
                        key={kw}
                        className="rounded bg-[#E9F3EE] px-2 py-0.5 text-[11px] font-medium text-[#0F5132]"
                      >
                        {kw}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-md border border-[#E4E1D8] bg-white p-3.5">
                <h3 className="text-xs font-bold text-[#92400E]">
                  Keyword Belum Ada ({report.missingKeywords.length})
                </h3>
                {report.missingKeywords.length === 0 ? (
                  <p className="mt-2 text-xs text-[#52525B]">Semua keyword utama sudah masuk di CV.</p>
                ) : (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {report.missingKeywords.map((kw) => (
                      <button
                        key={kw}
                        type="button"
                        onClick={() => onAddSkill(kw)}
                        title="Klik untuk tambahkan ke daftar Keahlian CV"
                        className="rounded border border-[#B45309]/30 bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-medium text-[#92400E] hover:bg-[#FDE68A]"
                      >
                        + {kw}
                      </button>
                    ))}
                  </div>
                )}
                <p className="mt-2 text-[11px] text-[#52525B]">
                  Klik keyword yang memang kamu kuasai untuk langsung menambahkannya ke bagian Keahlian.
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-md border border-dashed border-[#D6D3C9] bg-white p-4 text-xs text-[#52525B]">
              Tempel teks lowongan kerja di kolom atas untuk melihat daftar keyword yang cocok dan yang belum tercantum.
            </div>
          )}

          {/* Structure Hygiene Checklist */}
          <div className="rounded-md border border-[#E4E1D8] bg-white p-4">
            <h3 className="text-xs font-bold text-[#18181B]">Audit Struktur ATS</h3>
            <ul className="mt-3 space-y-2.5">
              {report.checks.map((chk) => (
                <li key={chk.id} className="flex items-start gap-2.5 text-xs">
                  <span
                    className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                      chk.passed
                        ? 'bg-[#E9F3EE] text-[#0F5132]'
                        : 'bg-[#FEF3C7] text-[#92400E]'
                    }`}
                  >
                    {chk.passed ? '✓' : '!'}
                  </span>
                  <div>
                    <div className="font-semibold text-[#18181B]">{chk.label}</div>
                    <div className="text-[#52525B]">{chk.detail}</div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {subTab === 'cover-letter' && (
        <div className="space-y-4">
          <div className="space-y-3 rounded-md border border-[#E4E1D8] bg-white p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="cl-company" className="mb-1 block text-xs font-semibold text-[#3F3F46]">
                  Nama Perusahaan
                </label>
                <input
                  id="cl-company"
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full rounded-md border border-[#D6D3C9] bg-white px-3 py-2 text-sm text-[#18181B]"
                />
              </div>
              <div>
                <label htmlFor="cl-role" className="mb-1 block text-xs font-semibold text-[#3F3F46]">
                  Posisi yang Dilamar
                </label>
                <input
                  id="cl-role"
                  type="text"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  className="w-full rounded-md border border-[#D6D3C9] bg-white px-3 py-2 text-sm text-[#18181B]"
                />
              </div>
              <div>
                <label htmlFor="cl-manager" className="mb-1 block text-xs font-semibold text-[#3F3F46]">
                  Nama HR / Recruiter (opsional)
                </label>
                <input
                  id="cl-manager"
                  type="text"
                  value={hiringManager}
                  onChange={(e) => setHiringManager(e.target.value)}
                  placeholder="Kosongkan jika tidak diketahui"
                  className="w-full rounded-md border border-[#D6D3C9] bg-white px-3 py-2 text-sm text-[#18181B]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="cl-lang" className="mb-1 block text-xs font-semibold text-[#3F3F46]">
                    Bahasa Surat
                  </label>
                  <select
                    id="cl-lang"
                    value={clLang}
                    onChange={(e) => setClLang(e.target.value as CVLanguage)}
                    className="w-full rounded-md border border-[#D6D3C9] bg-white px-2.5 py-2 text-sm text-[#18181B]"
                  >
                    <option value="en">English</option>
                    <option value="id">Indonesia</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="cl-tone" className="mb-1 block text-xs font-semibold text-[#3F3F46]">
                    Gaya Bahasa
                  </label>
                  <select
                    id="cl-tone"
                    value={tone}
                    onChange={(e) => setTone(e.target.value as 'formal' | 'direct')}
                    className="w-full rounded-md border border-[#D6D3C9] bg-white px-2.5 py-2 text-sm text-[#18181B]"
                  >
                    <option value="formal">Formal</option>
                    <option value="direct">Ringkas</option>
                  </select>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleGenerateCoverLetter}
              className="min-h-[44px] w-full rounded-md bg-[#0F5132] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B3D26]"
            >
              Susun Draft Cover Letter dari Data CV
            </button>
          </div>

          {coverLetterText ? (
            <div className="space-y-3 rounded-md border border-[#E4E1D8] bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="cl-output" className="text-xs font-bold text-[#18181B]">
                  Hasil Draft (bisa diedit langsung)
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleCopyCoverLetter}
                    className="min-h-[36px] rounded border border-[#D6D3C9] px-3 py-1 text-xs font-semibold text-[#18181B] hover:bg-[#F6F4EF]"
                  >
                    Salin Teks
                  </button>
                  <button
                    type="button"
                    disabled={exportingCL}
                    onClick={handleDownloadCoverLetterPdf}
                    className="min-h-[36px] rounded bg-[#0F5132] px-3 py-1 text-xs font-semibold text-white hover:bg-[#0B3D26] disabled:opacity-60"
                  >
                    {exportingCL ? 'Menyiapkan PDF...' : 'Unduh PDF'}
                  </button>
                </div>
              </div>
              {copyFeedback && (
                <p role="status" className="text-xs font-medium text-[#0F5132]">
                  {copyFeedback}
                </p>
              )}
              <textarea
                id="cl-output"
                rows={12}
                value={coverLetterText}
                onChange={(e) => setCoverLetterText(e.target.value)}
                className="w-full rounded-md border border-[#D6D3C9] bg-[#FCFBF8] p-3 text-xs leading-relaxed text-[#18181B] focus:border-[#0F5132] focus:outline-none"
              />
              {!isPro && (
                <p className="text-[11px] text-[#52525B]">
                  Ekspor versi gratis menyertakan catatan kaki kecil.{' '}
                  <button type="button" onClick={onOpenPricing} className="font-semibold text-[#0F5132] underline">
                    Lihat Paket Pro
                  </button>
                </p>
              )}
            </div>
          ) : (
            <div className="rounded-md border border-dashed border-[#D6D3C9] bg-white p-6 text-center text-xs text-[#52525B]">
              Isi nama perusahaan dan posisi di atas, lalu klik <strong>Susun Draft Cover Letter</strong>.
            </div>
          )}
        </div>
      )}

      {subTab === 'interview' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#E4E1D8] bg-white p-4">
            <div>
              <h3 className="text-xs font-bold text-[#18181B]">
                Prediksi Pertanyaan Interview &amp; Kerangka STAR
              </h3>
              <p className="mt-0.5 text-[11px] text-[#52525B]">
                Disusun otomatis dari isi CV kamu + deskripsi lowongan ({targetRole || 'posisi target'}).
              </p>
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="iv-lang" className="sr-only">Bahasa Interview</label>
              <select
                id="iv-lang"
                value={clLang}
                onChange={(e) => setClLang(e.target.value as CVLanguage)}
                className="min-h-[36px] rounded border border-[#D6D3C9] bg-[#FCFBF8] px-2 text-xs font-semibold text-[#18181B]"
              >
                <option value="id">Indonesia</option>
                <option value="en">English</option>
              </select>
              <button
                type="button"
                onClick={handleCopyInterview}
                className="min-h-[36px] rounded bg-[#0F5132] px-3 py-1 text-xs font-semibold text-white hover:bg-[#0B3D26]"
              >
                Salin Panduan
              </button>
            </div>
          </div>

          {interviewCopyMsg && (
            <p role="status" className="text-xs font-medium text-[#0F5132]">
              {interviewCopyMsg}
            </p>
          )}

          <div className="space-y-3">
            {interviewQuestions.map((item, idx) => (
              <details
                key={item.id}
                open={idx === 0}
                className="rounded-md border border-[#E4E1D8] bg-white p-4"
              >
                <summary className="flex items-start justify-between gap-2 text-xs font-bold text-[#18181B]">
                  <span>
                    <span className="mr-1.5 rounded bg-[#E9F3EE] px-1.5 py-0.5 text-[10px] font-semibold text-[#0F5132]">
                      {item.category}
                    </span>
                    {idx + 1}. {item.question}
                  </span>
                </summary>
                <div className="mt-3 space-y-2 border-t border-[#F1EFE9] pt-3 text-xs text-[#3F3F46]">
                  <p className="text-[11px] italic text-[#52525B]">
                    Kenapa ditanyakan: {item.whyAsked}
                  </p>
                  <ul className="space-y-1.5">
                    <li><strong>Situation:</strong> {item.starGuide.situation}</li>
                    <li><strong>Task:</strong> {item.starGuide.task}</li>
                    <li><strong>Action:</strong> {item.starGuide.action}</li>
                    <li><strong>Result:</strong> {item.starGuide.result}</li>
                  </ul>
                </div>
              </details>
            ))}
          </div>
        </div>
      )}

      {subTab === 'parser' && (
        <div className="space-y-3 rounded-md border border-[#E4E1D8] bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold text-[#18181B]">Simulasi Teks Terbaca Mesin ATS</h3>
              <p className="text-[11px] text-[#52525B]">
                Begini urutan teks murni yang dibaca sistem rekrutmen (Workday, Greenhouse, Talenta) dari CV kamu.
              </p>
            </div>
            <button
              type="button"
              disabled={!atsRawText}
              onClick={handleCopyPlainText}
              className="min-h-[36px] rounded border border-[#D6D3C9] bg-[#FCFBF8] px-3 py-1 text-xs font-semibold text-[#18181B] hover:bg-[#EDEAE2] disabled:opacity-50"
            >
              Salin Teks Polos
            </button>
          </div>
          {parserCopyMsg && (
            <p role="status" className="text-xs font-medium text-[#0F5132]">
              {parserCopyMsg}
            </p>
          )}
          <pre className="max-h-[460px] overflow-auto whitespace-pre-wrap rounded-md border border-[#E4E1D8] bg-[#F9F8F4] p-3.5 font-mono text-[11px] leading-relaxed text-[#27272A]">
            {atsRawText || '(CV masih kosong. Isi data terlebih dahulu untuk melihat hasil parsing ATS.)'}
          </pre>
        </div>
      )}
    </div>
  );
};
