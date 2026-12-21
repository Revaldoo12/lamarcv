import React from 'react';
import { CVData } from '../types/cv';

interface CVPreviewProps {
  cv: CVData;
  isPro: boolean;
}

const LABELS = {
  en: {
    summary: 'Professional Summary',
    experience: 'Experience',
    education: 'Education',
    projects: 'Selected Projects',
    skills: 'Skills',
    certifications: 'Certifications',
    gpa: 'GPA',
    emptyTitle: 'Draft CV masih kosong',
    emptyDesc: 'Isi data diri, pengalaman, atau klik "Muat Contoh" di panel kiri untuk melihat pratinjau A4 secara langsung.',
  },
  id: {
    summary: 'Ringkasan Profesional',
    experience: 'Pengalaman',
    education: 'Pendidikan',
    projects: 'Proyek Pilihan',
    skills: 'Keahlian',
    certifications: 'Sertifikasi',
    gpa: 'IPK',
    emptyTitle: 'Draft CV masih kosong',
    emptyDesc: 'Isi data diri, pengalaman, atau klik "Muat Contoh" di panel kiri untuk melihat pratinjau A4 secara langsung.',
  },
};

export const CVPreview: React.FC<CVPreviewProps> = ({ cv, isPro }) => {
  const t = LABELS[cv.language];
  const isClassic = cv.template === 'classic-ats';
  const isCompact = cv.template === 'executive-compact';
  const isLocalPhoto = cv.template === 'local-photo';
  const fontScale = cv.fontScale || 'standard';

  const bodyScaleClass =
    fontScale === 'compact'
      ? 'mt-3.5 space-y-3 text-[11.2px] leading-[1.38]'
      : fontScale === 'relaxed'
        ? 'mt-6 space-y-5.5 text-[13.2px] leading-[1.58]'
        : isCompact
          ? 'mt-3.5 space-y-3.5 text-[11.5px] leading-[1.4]'
          : 'mt-5 space-y-5 text-[12.5px] leading-[1.52]';

  const hasAnyContent =
    Boolean(cv.personal.fullName.trim()) ||
    Boolean(cv.personal.summary.trim()) ||
    cv.experiences.length > 0 ||
    cv.education.length > 0 ||
    cv.projects.length > 0 ||
    cv.skills.length > 0;

  if (!hasAnyContent) {
    return (
      <div className="mx-auto flex aspect-[210/297] w-full max-w-[680px] flex-col items-center justify-center rounded-md border border-dashed border-[#D6D3C9] bg-white p-10 text-center shadow-sm">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-md bg-[#F6F4EF] text-sm font-semibold text-[#52525B]">
          A4
        </div>
        <h3 className="font-display text-xl font-medium text-[#18181B]">{t.emptyTitle}</h3>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-[#52525B]">{t.emptyDesc}</p>
      </div>
    );
  }

  const contactParts = [
    cv.personal.location,
    cv.personal.phone,
    cv.personal.email,
    cv.personal.linkedin,
    cv.personal.portfolio,
  ].filter((item) => item && item.trim().length > 0);

  const sectionHeadingClass = isClassic
    ? 'mb-1.5 border-b border-[#D4D4D8] pb-0.5 text-[12px] font-bold uppercase tracking-wider text-[#18181B]'
    : isCompact
      ? 'mb-1 border-b border-[#18181B] pb-0.5 text-[11px] font-bold uppercase tracking-wider text-[#18181B]'
      : 'mb-1.5 text-[11.5px] font-bold uppercase tracking-wider text-[#0F5132]';

  return (
    <article
      aria-label="Pratinjau Dokumen CV A4"
      className={`relative mx-auto min-h-[820px] w-full max-w-[700px] overflow-hidden rounded-sm border border-[#E4E1D8] bg-white text-[#18181B] shadow-[0_8px_30px_rgba(24,24,27,0.06)] ${
        isCompact ? 'px-6 py-7 sm:px-8 sm:py-8' : 'px-8 py-9 sm:px-11 sm:py-11'
      }`}
      style={{
        fontFamily: isClassic
          ? 'Georgia, "Times New Roman", serif'
          : 'Arial, Helvetica, sans-serif',
      }}
    >
      {/* Header */}
      {isLocalPhoto ? (
        <header className="flex items-start justify-between gap-5 border-b-2 border-[#0F5132] pb-4 text-left">
          <div className="min-w-0 flex-1">
            <h2
              className="text-2xl font-bold tracking-tight text-[#111827]"
              style={{ fontFamily: 'inherit' }}
            >
              {cv.personal.fullName || 'Nama Lengkap Anda'}
            </h2>
            {cv.personal.headline && (
              <p className="mt-1 text-[13px] font-medium text-[#3F3F46]">{cv.personal.headline}</p>
            )}
            {contactParts.length > 0 && (
              <p className="mt-2 text-[11.5px] leading-relaxed text-[#52525B]">
                {contactParts.join('  |  ')}
              </p>
            )}
          </div>
          {cv.personal.photoDataUrl ? (
            <img
              src={cv.personal.photoDataUrl}
              alt={`Pas foto ${cv.personal.fullName || 'pelamar'}`}
              width={76}
              height={96}
              className="h-24 w-[76px] shrink-0 rounded-xs border border-[#D4D4D8] object-cover"
            />
          ) : (
            <div className="flex h-24 w-[76px] shrink-0 flex-col items-center justify-center rounded-xs border border-dashed border-[#A1A1AA] bg-[#F4F4F5] p-1 text-center text-[9.5px] font-medium text-[#52525B]">
              Pas Foto 3x4
            </div>
          )}
        </header>
      ) : (
        <header
          className={
            isClassic
              ? 'border-b border-[#18181B] pb-3.5 text-center'
              : isCompact
                ? 'border-b-2 border-[#18181B] pb-2.5 text-left'
                : 'border-b-2 border-[#0F5132] pb-4 text-left'
          }
        >
          <h2
            className={
              isClassic
                ? 'text-2xl font-bold tracking-tight text-[#111827]'
                : isCompact
                  ? 'text-xl font-bold tracking-tight text-[#111827]'
                  : 'text-2xl font-bold tracking-tight text-[#0F5132]'
            }
            style={{ fontFamily: 'inherit' }}
          >
            {cv.personal.fullName || 'Nama Lengkap Anda'}
          </h2>
          {cv.personal.headline && (
            <p className={`mt-0.5 font-medium text-[#3F3F46] ${isCompact ? 'text-[12px]' : 'text-[13px]'}`}>
              {cv.personal.headline}
            </p>
          )}
          {contactParts.length > 0 && (
            <p className={`leading-relaxed text-[#52525B] ${isCompact ? 'mt-1 text-[10.5px]' : 'mt-2 text-[11.5px]'}`}>
              {contactParts.join('  |  ')}
            </p>
          )}
        </header>
      )}

      <div className={`${bodyScaleClass} text-[#27272A]`}>
        {cv.personal.summary.trim() && (
          <section>
            <h3 className={sectionHeadingClass}>{t.summary}</h3>
            <p className="text-[#27272A]">{cv.personal.summary}</p>
          </section>
        )}

        {cv.experiences.length > 0 && (
          <section>
            <h3 className={sectionHeadingClass}>{t.experience}</h3>
            <div className={isCompact ? 'space-y-2.5' : 'space-y-3.5'}>
              {cv.experiences.map((exp) => (
                <div key={exp.id}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                    <div className="font-bold text-[#18181B]">
                      {exp.role || 'Posisi'}
                      {exp.company ? <span className="font-normal text-[#3F3F46]">, {exp.company}</span> : null}
                    </div>
                    <div className="text-[11px] text-[#52525B]">
                      {[exp.startDate, exp.endDate].filter(Boolean).join(' - ')}
                    </div>
                  </div>
                  {exp.location && (
                    <div className="text-[11px] italic text-[#52525B]">{exp.location}</div>
                  )}
                  {exp.bullets.filter((b) => b.trim()).length > 0 && (
                    <ul className={`list-disc pl-4 text-[#27272A] ${isCompact ? 'mt-1 space-y-0.5' : 'mt-1.5 space-y-1'}`}>
                      {exp.bullets
                        .filter((b) => b.trim())
                        .map((bullet, idx) => (
                          <li key={idx}>{bullet}</li>
                        ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {cv.education.length > 0 && (
          <section>
            <h3 className={sectionHeadingClass}>{t.education}</h3>
            <div className={isCompact ? 'space-y-2' : 'space-y-2.5'}>
              {cv.education.map((edu) => (
                <div key={edu.id}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                    <div className="font-bold text-[#18181B]">{edu.institution || 'Institusi'}</div>
                    <div className="text-[11px] text-[#52525B]">
                      {[edu.startDate, edu.endDate].filter(Boolean).join(' - ')}
                    </div>
                  </div>
                  <div className="text-[#3F3F46]">
                    {edu.degree}
                    {edu.gpa ? ` (${t.gpa}: ${edu.gpa})` : ''}
                  </div>
                  {edu.highlights && (
                    <p className="mt-0.5 text-[11px] text-[#52525B]">{edu.highlights}</p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {cv.projects.length > 0 && (
          <section>
            <h3 className={sectionHeadingClass}>{t.projects}</h3>
            <div className={isCompact ? 'space-y-2' : 'space-y-2.5'}>
              {cv.projects.map((proj) => (
                <div key={proj.id}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                    <div className="font-bold text-[#18181B]">
                      {proj.name || 'Nama Proyek'}
                      {proj.role ? <span className="font-normal text-[#3F3F46]"> | {proj.role}</span> : null}
                    </div>
                    <div className="text-[11px] text-[#52525B]">{proj.period}</div>
                  </div>
                  {proj.link && <div className="text-[11px] text-[#52525B]">{proj.link}</div>}
                  {proj.description && <p className="mt-0.5 text-[#27272A]">{proj.description}</p>}
                </div>
              ))}
            </div>
          </section>
        )}

        {cv.skills.filter((s) => s.trim()).length > 0 && (
          <section>
            <h3 className={sectionHeadingClass}>{t.skills}</h3>
            <p className="text-[#27272A]">{cv.skills.filter((s) => s.trim()).join(', ')}</p>
          </section>
        )}

        {cv.certifications.filter((c) => c.trim()).length > 0 && (
          <section>
            <h3 className={sectionHeadingClass}>{t.certifications}</h3>
            <ul className="list-disc space-y-0.5 pl-4 text-[#27272A]">
              {cv.certifications
                .filter((c) => c.trim())
                .map((cert, i) => (
                  <li key={i}>{cert}</li>
                ))}
            </ul>
          </section>
        )}
      </div>

      {/* Subtle A4 Page 1 Break Indicator (visible only if document spills past ~1 A4 page) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-[985px] flex items-center gap-2 px-4 opacity-80"
      >
        <div className="h-px flex-1 border-t border-dashed border-[#B45309]/50" />
        <span className="rounded bg-[#FEF3C7] px-2 py-0.5 text-[9.5px] font-semibold text-[#92400E]">
          Batas Estimasi Halaman 1 A4
        </span>
        <div className="h-px flex-1 border-t border-dashed border-[#B45309]/50" />
      </div>

      {!isPro && (
        <footer className="mt-8 border-t border-dashed border-[#E4E1D8] pt-2.5 text-center text-[10.5px] text-[#71717A]">
          Dibuat dengan LamarCV (Versi Gratis) - Upgrade ke Pro untuk ekspor PDF bebas watermark
        </footer>
      )}
    </article>
  );
};
