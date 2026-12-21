import React, { useState } from 'react';
import { CVData, ExperienceItem, EducationItem, ProjectItem } from '../types/cv';
import { polishBulletPoint } from '../utils/polisher';

interface CVEditorFormProps {
  cv: CVData;
  onChange: (next: CVData) => void;
  geminiApiKey: string;
}

type SectionKey = 'personal' | 'experience' | 'education' | 'projects' | 'skills';

interface PolishProposal {
  expId: string;
  bulletIdx: number;
  original: string;
  suggested: string;
  source: 'server' | 'gemini' | 'local';
}

const SECTIONS: Array<{ key: SectionKey; label: string }> = [
  { key: 'personal', label: 'Data Diri' },
  { key: 'experience', label: 'Pengalaman' },
  { key: 'education', label: 'Pendidikan' },
  { key: 'projects', label: 'Proyek' },
  { key: 'skills', label: 'Skill & Sertifikasi' },
];

function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const copy = [...list];
  const [picked] = copy.splice(from, 1);
  copy.splice(to, 0, picked);
  return copy;
}

export const CVEditorForm: React.FC<CVEditorFormProps> = ({ cv, onChange, geminiApiKey }) => {
  const [activeSection, setActiveSection] = useState<SectionKey>('personal');
  const [skillInput, setSkillInput] = useState('');
  const [certInput, setCertInput] = useState('');
  const [polishingKey, setPolishingKey] = useState<string | null>(null);
  const [proposal, setProposal] = useState<PolishProposal | null>(null);
  const [polishNotice, setPolishNotice] = useState<string | null>(null);

  const updatePersonal = (field: keyof CVData['personal'], value: string) => {
    onChange({
      ...cv,
      personal: { ...cv.personal, [field]: value },
      updatedAt: new Date().toISOString(),
    });
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setPolishNotice('Format pas foto harus JPG, PNG, atau WebP.');
      e.target.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setPolishNotice('Ukuran pas foto maksimal 2 MB.');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        // Resize cleanly to 3x4 portrait JPEG (240x320) to keep storage & PDF lightweight
        const canvas = document.createElement('canvas');
        canvas.width = 240;
        canvas.height = 320;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const srcRatio = img.width / img.height;
        const dstRatio = 240 / 320;
        let sx = 0;
        let sy = 0;
        let sw = img.width;
        let sh = img.height;
        if (srcRatio > dstRatio) {
          sw = img.height * dstRatio;
          sx = (img.width - sw) / 2;
        } else {
          sh = img.width / dstRatio;
          sy = (img.height - sh) / 2;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, 240, 320);
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, 240, 320);
        const compressed = canvas.toDataURL('image/jpeg', 0.85);
        updatePersonal('photoDataUrl', compressed);
        setPolishNotice('Pas foto 3x4 terpasang (tampil pada template Lokal ATS + Foto).');
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const addExperience = () => {
    const item: ExperienceItem = {
      id: `exp-${Date.now()}`,
      role: '',
      company: '',
      location: '',
      startDate: '',
      endDate: '',
      bullets: [''],
    };
    onChange({ ...cv, experiences: [...cv.experiences, item], updatedAt: new Date().toISOString() });
  };

  const updateExperience = (id: string, patch: Partial<ExperienceItem>) => {
    onChange({
      ...cv,
      experiences: cv.experiences.map((e) => (e.id === id ? { ...e, ...patch } : e)),
      updatedAt: new Date().toISOString(),
    });
  };

  const removeExperience = (id: string) => {
    onChange({
      ...cv,
      experiences: cv.experiences.filter((e) => e.id !== id),
      updatedAt: new Date().toISOString(),
    });
  };

  const handlePolishBullet = async (expId: string, bulletIdx: number, raw: string) => {
    if (!raw.trim()) {
      setPolishNotice('Tulis dulu poin pengalaman singkat sebelum dipoles.');
      return;
    }
    const key = `${expId}-${bulletIdx}`;
    setPolishingKey(key);
    setPolishNotice(null);
    setProposal(null);
    try {
      const { text, source } = await polishBulletPoint(raw, cv.language, geminiApiKey);
      if (text) {
        setProposal({
          expId,
          bulletIdx,
          original: raw,
          suggested: text,
          source,
        });
      }
    } finally {
      setPolishingKey(null);
    }
  };

  const applyProposal = () => {
    if (!proposal) return;
    const targetExp = cv.experiences.find((e) => e.id === proposal.expId);
    if (targetExp) {
      const nextBullets = [...targetExp.bullets];
      nextBullets[proposal.bulletIdx] = proposal.suggested;
      updateExperience(proposal.expId, { bullets: nextBullets });
      setPolishNotice(
        proposal.source === 'server'
          ? 'Saran kalimat dari AI server diterapkan.'
          : proposal.source === 'gemini'
            ? 'Saran kalimat dari Gemini API diterapkan.'
            : 'Saran kalimat ATS diterapkan.'
      );
    }
    setProposal(null);
  };

  const addEducation = () => {
    const item: EducationItem = {
      id: `edu-${Date.now()}`,
      institution: '',
      degree: '',
      gpa: '',
      startDate: '',
      endDate: '',
      highlights: '',
    };
    onChange({ ...cv, education: [...cv.education, item], updatedAt: new Date().toISOString() });
  };

  const updateEducation = (id: string, patch: Partial<EducationItem>) => {
    onChange({
      ...cv,
      education: cv.education.map((e) => (e.id === id ? { ...e, ...patch } : e)),
      updatedAt: new Date().toISOString(),
    });
  };

  const removeEducation = (id: string) => {
    onChange({
      ...cv,
      education: cv.education.filter((e) => e.id !== id),
      updatedAt: new Date().toISOString(),
    });
  };

  const addProject = () => {
    const item: ProjectItem = {
      id: `proj-${Date.now()}`,
      name: '',
      role: '',
      link: '',
      period: '',
      description: '',
    };
    onChange({ ...cv, projects: [...cv.projects, item], updatedAt: new Date().toISOString() });
  };

  const updateProject = (id: string, patch: Partial<ProjectItem>) => {
    onChange({
      ...cv,
      projects: cv.projects.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      updatedAt: new Date().toISOString(),
    });
  };

  const removeProject = (id: string) => {
    onChange({
      ...cv,
      projects: cv.projects.filter((p) => p.id !== id),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    const parts = skillInput
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && !cv.skills.some((ex) => ex.toLowerCase() === s.toLowerCase()));
    if (parts.length > 0) {
      onChange({ ...cv, skills: [...cv.skills, ...parts], updatedAt: new Date().toISOString() });
      setSkillInput('');
    }
  };

  const handleAddCert = (e: React.FormEvent) => {
    e.preventDefault();
    const val = certInput.trim();
    if (val) {
      onChange({ ...cv, certifications: [...cv.certifications, val], updatedAt: new Date().toISOString() });
      setCertInput('');
    }
  };

  const inputClass =
    'w-full rounded-md border border-[#D6D3C9] bg-white px-3 py-2 text-sm text-[#18181B] placeholder:text-[#71717A] focus:border-[#0F5132] focus:outline-none';
  const labelClass = 'mb-1 block text-xs font-semibold text-[#3F3F46]';

  return (
    <div className="space-y-5">
      {/* Section Tabs */}
      <div
        role="tablist"
        aria-label="Bagian Formulir CV"
        className="flex flex-wrap gap-1.5 border-b border-[#E4E1D8] pb-3"
      >
        {SECTIONS.map((sec) => {
          const active = activeSection === sec.key;
          return (
            <button
              key={sec.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveSection(sec.key)}
              className={`min-h-[40px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? 'bg-[#0F5132] text-white'
                  : 'bg-[#EDEAE2] text-[#3F3F46] hover:bg-[#E2DFD5]'
              }`}
            >
              {sec.label}
            </button>
          );
        })}
      </div>

      {polishNotice && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-md border border-[#0F5132]/25 bg-[#E9F3EE] px-3 py-2 text-xs text-[#0F5132]"
        >
          <span>{polishNotice}</span>
          <button type="button" onClick={() => setPolishNotice(null)} className="font-semibold underline">
            Tutup
          </button>
        </div>
      )}

      {/* PERSONAL INFO */}
      {activeSection === 'personal' && (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="cv-fullname" className={labelClass}>
              Nama Lengkap
            </label>
            <input
              id="cv-fullname"
              type="text"
              maxLength={120}
              value={cv.personal.fullName}
              onChange={(e) => updatePersonal('fullName', e.target.value)}
              placeholder="Contoh: Raka Pratama"
              className={inputClass}
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="cv-headline" className={labelClass}>
              Judul Profil / Target Posisi
            </label>
            <input
              id="cv-headline"
              type="text"
              maxLength={160}
              value={cv.personal.headline}
              onChange={(e) => updatePersonal('headline', e.target.value)}
              placeholder="Contoh: Fresh Graduate Informatika | Frontend Developer"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="cv-email" className={labelClass}>
              Email Aktif
            </label>
            <input
              id="cv-email"
              type="email"
              maxLength={120}
              value={cv.personal.email}
              onChange={(e) => updatePersonal('email', e.target.value)}
              placeholder="nama@email.com"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="cv-phone" className={labelClass}>
              Nomor WhatsApp / HP
            </label>
            <input
              id="cv-phone"
              type="tel"
              maxLength={40}
              value={cv.personal.phone}
              onChange={(e) => updatePersonal('phone', e.target.value)}
              placeholder="+62 812-xxxx-xxxx"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="cv-location" className={labelClass}>
              Domisili (Kota)
            </label>
            <input
              id="cv-location"
              type="text"
              maxLength={120}
              value={cv.personal.location}
              onChange={(e) => updatePersonal('location', e.target.value)}
              placeholder="Jakarta, Indonesia"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="cv-linkedin" className={labelClass}>
              LinkedIn (opsional)
            </label>
            <input
              id="cv-linkedin"
              type="text"
              maxLength={180}
              value={cv.personal.linkedin}
              onChange={(e) => updatePersonal('linkedin', e.target.value)}
              placeholder="linkedin.com/in/username"
              className={inputClass}
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="cv-portfolio" className={labelClass}>
              Portofolio / GitHub (opsional)
            </label>
            <input
              id="cv-portfolio"
              type="text"
              maxLength={180}
              value={cv.personal.portfolio}
              onChange={(e) => updatePersonal('portfolio', e.target.value)}
              placeholder="github.com/username atau domain.com"
              className={inputClass}
            />
          </div>

          <div className="sm:col-span-2 rounded-md border border-[#E4E1D8] bg-[#F9F8F4] p-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-[#18181B]">
                  Pas Foto 3x4 (Opsional untuk BUMN / Perusahaan Lokal)
                </div>
                <p className="mt-0.5 text-[11px] text-[#52525B]">
                  Ditampilkan otomatis saat kamu memilih template <strong>Lokal ATS + Foto</strong>. Maks 2 MB (JPG/PNG).
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label className="inline-flex min-h-[36px] items-center rounded border border-[#0F5132] bg-white px-3 py-1 text-xs font-semibold text-[#0F5132] hover:bg-[#E9F3EE]">
                  {cv.personal.photoDataUrl ? 'Ganti Foto' : 'Unggah Foto'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoUpload}
                    className="sr-only"
                  />
                </label>
                {cv.personal.photoDataUrl && (
                  <button
                    type="button"
                    onClick={() => updatePersonal('photoDataUrl', '')}
                    className="text-xs font-medium text-[#B91C1C] hover:underline"
                  >
                    Hapus
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="cv-summary" className={labelClass}>
              Ringkasan Profesional (2 sampai 3 kalimat singkat)
            </label>
            <textarea
              id="cv-summary"
              rows={4}
              maxLength={1200}
              value={cv.personal.summary}
              onChange={(e) => updatePersonal('summary', e.target.value)}
              placeholder="Ceritakan latar belakang singkat, keahlian utama, dan hasil konkret yang pernah dicapai."
              className={inputClass}
            />
            <p className="mt-1 text-[11px] text-[#52525B]">
              {cv.personal.summary.length} karakter (ideal: 120 sampai 380 karakter)
            </p>
          </div>
        </div>
      )}

      {/* EXPERIENCE */}
      {activeSection === 'experience' && (
        <div className="space-y-4">
          {cv.experiences.length === 0 ? (
            <div className="rounded-md border border-dashed border-[#D6D3C9] bg-white p-6 text-center">
              <p className="text-sm font-medium text-[#18181B]">Belum ada pengalaman yang ditambahkan</p>
              <p className="mt-1 text-xs text-[#52525B]">
                Masukkan pengalaman magang, kerja paruh waktu, freelance, atau kepanitiaan kampus.
              </p>
              <button
                type="button"
                onClick={addExperience}
                className="mt-4 min-h-[44px] rounded-md bg-[#0F5132] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B3D26]"
              >
                + Tambah Pengalaman Pertama
              </button>
            </div>
          ) : (
            <>
              {cv.experiences.map((exp, expIdx) => (
                <div key={exp.id} className="space-y-3 rounded-md border border-[#E4E1D8] bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1EFE9] pb-2">
                    <span className="text-xs font-bold text-[#0F5132]">Pengalaman #{expIdx + 1}</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={expIdx === 0}
                        onClick={() =>
                          onChange({
                            ...cv,
                            experiences: moveItem(cv.experiences, expIdx, expIdx - 1),
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        className="rounded border border-[#D6D3C9] px-2 py-0.5 text-[11px] font-medium text-[#3F3F46] hover:bg-[#F6F4EF] disabled:opacity-40"
                      >
                        Naik
                      </button>
                      <button
                        type="button"
                        disabled={expIdx === cv.experiences.length - 1}
                        onClick={() =>
                          onChange({
                            ...cv,
                            experiences: moveItem(cv.experiences, expIdx, expIdx + 1),
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        className="rounded border border-[#D6D3C9] px-2 py-0.5 text-[11px] font-medium text-[#3F3F46] hover:bg-[#F6F4EF] disabled:opacity-40"
                      >
                        Turun
                      </button>
                      <button
                        type="button"
                        onClick={() => removeExperience(exp.id)}
                        className="text-xs font-medium text-[#B91C1C] hover:underline"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor={`role-${exp.id}`} className={labelClass}>Posisi / Peran</label>
                      <input
                        id={`role-${exp.id}`}
                        type="text"
                        value={exp.role}
                        onChange={(e) => updateExperience(exp.id, { role: e.target.value })}
                        placeholder="Frontend Developer Intern"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor={`comp-${exp.id}`} className={labelClass}>Perusahaan / Organisasi</label>
                      <input
                        id={`comp-${exp.id}`}
                        type="text"
                        value={exp.company}
                        onChange={(e) => updateExperience(exp.id, { company: e.target.value })}
                        placeholder="PT Contoh Teknologi"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor={`loc-${exp.id}`} className={labelClass}>Lokasi</label>
                      <input
                        id={`loc-${exp.id}`}
                        type="text"
                        value={exp.location}
                        onChange={(e) => updateExperience(exp.id, { location: e.target.value })}
                        placeholder="Jakarta / Remote"
                        className={inputClass}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label htmlFor={`start-${exp.id}`} className={labelClass}>Mulai</label>
                        <input
                          id={`start-${exp.id}`}
                          type="text"
                          value={exp.startDate}
                          onChange={(e) => updateExperience(exp.id, { startDate: e.target.value })}
                          placeholder="Feb 2026"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label htmlFor={`end-${exp.id}`} className={labelClass}>Selesai</label>
                        <input
                          id={`end-${exp.id}`}
                          type="text"
                          value={exp.endDate}
                          onChange={(e) => updateExperience(exp.id, { endDate: e.target.value })}
                          placeholder="Agu 2026"
                          className={inputClass}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2 pt-1">
                    <span className={labelClass}>Poin Pencapaian (bisa tulis santai lalu klik Poles)</span>
                    {exp.bullets.map((bullet, bIdx) => {
                      const isPolishing = polishingKey === `${exp.id}-${bIdx}`;
                      const hasProposal =
                        proposal && proposal.expId === exp.id && proposal.bulletIdx === bIdx;

                      return (
                        <div key={bIdx} className="space-y-2 rounded-md border border-[#ECE9E0] bg-[#F9F8F4] p-2.5">
                          <label htmlFor={`bullet-${exp.id}-${bIdx}`} className="sr-only">
                            Poin pencapaian {bIdx + 1}
                          </label>
                          <textarea
                            id={`bullet-${exp.id}-${bIdx}`}
                            rows={2}
                            maxLength={600}
                            value={bullet}
                            onChange={(e) => {
                              const next = [...exp.bullets];
                              next[bIdx] = e.target.value;
                              updateExperience(exp.id, { bullets: next });
                            }}
                            placeholder="Contoh santai: ngurus acara kampus 300 peserta dan atur anggaran"
                            className={inputClass}
                          />
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <button
                              type="button"
                              disabled={isPolishing}
                              onClick={() => handlePolishBullet(exp.id, bIdx, bullet)}
                              className="min-h-[34px] rounded border border-[#0F5132] bg-white px-2.5 py-1 text-xs font-semibold text-[#0F5132] hover:bg-[#E9F3EE] disabled:opacity-60"
                            >
                              {isPolishing
                                ? 'Memoles...'
                                : `Poles ke Bahasa ${cv.language === 'en' ? 'Inggris' : 'Indonesia'} ATS`}
                            </button>
                            {exp.bullets.length > 1 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const next = exp.bullets.filter((_, i) => i !== bIdx);
                                  updateExperience(exp.id, { bullets: next });
                                }}
                                className="text-xs text-[#52525B] hover:text-[#B91C1C]"
                              >
                                Hapus poin
                              </button>
                            )}
                          </div>

                          {/* Before / After Diff Proposal */}
                          {hasProposal && (
                            <div className="rounded border border-[#0F5132]/30 bg-[#E9F3EE] p-3 text-xs space-y-2">
                              <div className="font-bold text-[#0F5132]">
                                Saran Kalimat ATS ({proposal.source === 'gemini' ? 'Gemini API' : 'Mesin Lokal'}):
                              </div>
                              <p className="rounded bg-white p-2 text-[#18181B] border border-[#0F5132]/20">
                                {proposal.suggested}
                              </p>
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={applyProposal}
                                  className="min-h-[34px] rounded bg-[#0F5132] px-3 py-1 font-semibold text-white hover:bg-[#0B3D26]"
                                >
                                  Terapkan Saran
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setProposal(null)}
                                  className="min-h-[34px] rounded border border-[#D6D3C9] bg-white px-3 py-1 font-semibold text-[#3F3F46] hover:bg-[#F6F4EF]"
                                >
                                  Batal
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => updateExperience(exp.id, { bullets: [...exp.bullets, ''] })}
                      className="text-xs font-semibold text-[#0F5132] hover:underline"
                    >
                      + Tambah Poin Pencapaian
                    </button>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={addExperience}
                className="min-h-[44px] w-full rounded-md border border-dashed border-[#0F5132] bg-white py-2.5 text-xs font-semibold text-[#0F5132] hover:bg-[#E9F3EE]"
              >
                + Tambah Pengalaman Lain
              </button>
            </>
          )}
        </div>
      )}

      {/* EDUCATION */}
      {activeSection === 'education' && (
        <div className="space-y-4">
          {cv.education.length === 0 ? (
            <div className="rounded-md border border-dashed border-[#D6D3C9] bg-white p-6 text-center">
              <p className="text-sm font-medium text-[#18181B]">Belum ada riwayat pendidikan</p>
              <button
                type="button"
                onClick={addEducation}
                className="mt-3 min-h-[44px] rounded-md bg-[#0F5132] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B3D26]"
              >
                + Tambah Pendidikan
              </button>
            </div>
          ) : (
            <>
              {cv.education.map((edu, idx) => (
                <div key={edu.id} className="space-y-3 rounded-md border border-[#E4E1D8] bg-white p-4">
                  <div className="flex items-center justify-between border-b border-[#F1EFE9] pb-2">
                    <span className="text-xs font-bold text-[#0F5132]">Pendidikan #{idx + 1}</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() =>
                          onChange({
                            ...cv,
                            education: moveItem(cv.education, idx, idx - 1),
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        className="rounded border border-[#D6D3C9] px-2 py-0.5 text-[11px] font-medium text-[#3F3F46] hover:bg-[#F6F4EF] disabled:opacity-40"
                      >
                        Naik
                      </button>
                      <button
                        type="button"
                        disabled={idx === cv.education.length - 1}
                        onClick={() =>
                          onChange({
                            ...cv,
                            education: moveItem(cv.education, idx, idx + 1),
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        className="rounded border border-[#D6D3C9] px-2 py-0.5 text-[11px] font-medium text-[#3F3F46] hover:bg-[#F6F4EF] disabled:opacity-40"
                      >
                        Turun
                      </button>
                      <button
                        type="button"
                        onClick={() => removeEducation(edu.id)}
                        className="text-xs font-medium text-[#B91C1C] hover:underline"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label htmlFor={`inst-${edu.id}`} className={labelClass}>Universitas / Sekolah</label>
                      <input
                        id={`inst-${edu.id}`}
                        type="text"
                        value={edu.institution}
                        onChange={(e) => updateEducation(edu.id, { institution: e.target.value })}
                        placeholder="Universitas Nusantara"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor={`deg-${edu.id}`} className={labelClass}>Jurusan &amp; Gelar</label>
                      <input
                        id={`deg-${edu.id}`}
                        type="text"
                        value={edu.degree}
                        onChange={(e) => updateEducation(edu.id, { degree: e.target.value })}
                        placeholder="S1 Teknik Informatika"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor={`gpa-${edu.id}`} className={labelClass}>IPK (opsional)</label>
                      <input
                        id={`gpa-${edu.id}`}
                        type="text"
                        value={edu.gpa}
                        onChange={(e) => updateEducation(edu.id, { gpa: e.target.value })}
                        placeholder="3.75 / 4.00"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor={`estart-${edu.id}`} className={labelClass}>Tahun Masuk</label>
                      <input
                        id={`estart-${edu.id}`}
                        type="text"
                        value={edu.startDate}
                        onChange={(e) => updateEducation(edu.id, { startDate: e.target.value })}
                        placeholder="Sep 2023"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor={`eend-${edu.id}`} className={labelClass}>Tahun Lulus / Perkiraan</label>
                      <input
                        id={`eend-${edu.id}`}
                        type="text"
                        value={edu.endDate}
                        onChange={(e) => updateEducation(edu.id, { endDate: e.target.value })}
                        placeholder="Jul 2027"
                        className={inputClass}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor={`ehigh-${edu.id}`} className={labelClass}>Mata Kuliah Relevan / Prestasi</label>
                      <input
                        id={`ehigh-${edu.id}`}
                        type="text"
                        value={edu.highlights}
                        onChange={(e) => updateEducation(edu.id, { highlights: e.target.value })}
                        placeholder="Struktur Data, Rekayasa Perangkat Lunak, Asisten Lab"
                        className={inputClass}
                      />
                    </div>
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={addEducation}
                className="min-h-[44px] w-full rounded-md border border-dashed border-[#0F5132] bg-white py-2.5 text-xs font-semibold text-[#0F5132] hover:bg-[#E9F3EE]"
              >
                + Tambah Pendidikan Lain
              </button>
            </>
          )}
        </div>
      )}

      {/* PROJECTS */}
      {activeSection === 'projects' && (
        <div className="space-y-4">
          {cv.projects.length === 0 ? (
            <div className="rounded-md border border-dashed border-[#D6D3C9] bg-white p-6 text-center">
              <p className="text-sm font-medium text-[#18181B]">Belum ada proyek pilihan</p>
              <p className="mt-1 text-xs text-[#52525B]">
                Sangat disarankan untuk mahasiswa dan fresh graduate agar portofolio terlihat nyata.
              </p>
              <button
                type="button"
                onClick={addProject}
                className="mt-3 min-h-[44px] rounded-md bg-[#0F5132] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B3D26]"
              >
                + Tambah Proyek
              </button>
            </div>
          ) : (
            <>
              {cv.projects.map((proj, idx) => (
                <div key={proj.id} className="space-y-3 rounded-md border border-[#E4E1D8] bg-white p-4">
                  <div className="flex items-center justify-between border-b border-[#F1EFE9] pb-2">
                    <span className="text-xs font-bold text-[#0F5132]">Proyek #{idx + 1}</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() =>
                          onChange({
                            ...cv,
                            projects: moveItem(cv.projects, idx, idx - 1),
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        className="rounded border border-[#D6D3C9] px-2 py-0.5 text-[11px] font-medium text-[#3F3F46] hover:bg-[#F6F4EF] disabled:opacity-40"
                      >
                        Naik
                      </button>
                      <button
                        type="button"
                        disabled={idx === cv.projects.length - 1}
                        onClick={() =>
                          onChange({
                            ...cv,
                            projects: moveItem(cv.projects, idx, idx + 1),
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        className="rounded border border-[#D6D3C9] px-2 py-0.5 text-[11px] font-medium text-[#3F3F46] hover:bg-[#F6F4EF] disabled:opacity-40"
                      >
                        Turun
                      </button>
                      <button
                        type="button"
                        onClick={() => removeProject(proj.id)}
                        className="text-xs font-medium text-[#B91C1C] hover:underline"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor={`pname-${proj.id}`} className={labelClass}>Nama Proyek</label>
                      <input
                        id={`pname-${proj.id}`}
                        type="text"
                        value={proj.name}
                        onChange={(e) => updateProject(proj.id, { name: e.target.value })}
                        placeholder="Aplikasi Kasir UMKM"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor={`prole-${proj.id}`} className={labelClass}>Peran</label>
                      <input
                        id={`prole-${proj.id}`}
                        type="text"
                        value={proj.role}
                        onChange={(e) => updateProject(proj.id, { role: e.target.value })}
                        placeholder="Frontend Developer"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor={`plink-${proj.id}`} className={labelClass}>Link (opsional)</label>
                      <input
                        id={`plink-${proj.id}`}
                        type="text"
                        value={proj.link}
                        onChange={(e) => updateProject(proj.id, { link: e.target.value })}
                        placeholder="github.com/..."
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor={`pperiod-${proj.id}`} className={labelClass}>Periode</label>
                      <input
                        id={`pperiod-${proj.id}`}
                        type="text"
                        value={proj.period}
                        onChange={(e) => updateProject(proj.id, { period: e.target.value })}
                        placeholder="Jan 2026 - Mar 2026"
                        className={inputClass}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor={`pdesc-${proj.id}`} className={labelClass}>Deskripsi &amp; Hasil</label>
                      <textarea
                        id={`pdesc-${proj.id}`}
                        rows={3}
                        value={proj.description}
                        onChange={(e) => updateProject(proj.id, { description: e.target.value })}
                        placeholder="Jelaskan teknologi yang dipakai dan dampaknya."
                        className={inputClass}
                      />
                    </div>
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={addProject}
                className="min-h-[44px] w-full rounded-md border border-dashed border-[#0F5132] bg-white py-2.5 text-xs font-semibold text-[#0F5132] hover:bg-[#E9F3EE]"
              >
                + Tambah Proyek Lain
              </button>
            </>
          )}
        </div>
      )}

      {/* SKILLS & CERTIFICATIONS */}
      {activeSection === 'skills' && (
        <div className="space-y-6">
          <div className="space-y-3 rounded-md border border-[#E4E1D8] bg-white p-4">
            <form onSubmit={handleAddSkill} className="space-y-2">
              <label htmlFor="skill-input" className={labelClass}>
                Tambah Keahlian (pisahkan dengan koma untuk tambah sekaligus)
              </label>
              <div className="flex gap-2">
                <input
                  id="skill-input"
                  type="text"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  placeholder="Contoh: TypeScript, SQL, Figma, Public Speaking"
                  className={inputClass}
                />
                <button
                  type="submit"
                  className="min-h-[40px] shrink-0 rounded-md bg-[#0F5132] px-4 text-xs font-semibold text-white hover:bg-[#0B3D26]"
                >
                  Tambah
                </button>
              </div>
            </form>

            {cv.skills.length === 0 ? (
              <p className="text-xs text-[#52525B]">Belum ada skill terdaftar.</p>
            ) : (
              <div className="flex flex-wrap gap-2 pt-1">
                {cv.skills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1.5 rounded border border-[#D6D3C9] bg-[#F6F4EF] px-2.5 py-1 text-xs font-medium text-[#18181B]"
                  >
                    {skill}
                    <button
                      type="button"
                      aria-label={`Hapus skill ${skill}`}
                      onClick={() =>
                        onChange({
                          ...cv,
                          skills: cv.skills.filter((s) => s !== skill),
                          updatedAt: new Date().toISOString(),
                        })
                      }
                      className="text-[#52525B] hover:text-[#B91C1C]"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3 rounded-md border border-[#E4E1D8] bg-white p-4">
            <form onSubmit={handleAddCert} className="space-y-2">
              <label htmlFor="cert-input" className={labelClass}>
                Sertifikasi / Penghargaan (opsional)
              </label>
              <div className="flex gap-2">
                <input
                  id="cert-input"
                  type="text"
                  value={certInput}
                  onChange={(e) => setCertInput(e.target.value)}
                  placeholder="Contoh: Google Data Analytics Certificate (2026)"
                  className={inputClass}
                />
                <button
                  type="submit"
                  className="min-h-[40px] shrink-0 rounded-md bg-[#0F5132] px-4 text-xs font-semibold text-white hover:bg-[#0B3D26]"
                >
                  Tambah
                </button>
              </div>
            </form>

            {cv.certifications.length === 0 ? (
              <p className="text-xs text-[#52525B]">Belum ada sertifikasi.</p>
            ) : (
              <ul className="space-y-1.5">
                {cv.certifications.map((cert, idx) => (
                  <li
                    key={idx}
                    className="flex items-center justify-between gap-2 rounded bg-[#F9F8F4] px-3 py-2 text-xs text-[#18181B]"
                  >
                    <span>{cert}</span>
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...cv,
                          certifications: cv.certifications.filter((_, i) => i !== idx),
                          updatedAt: new Date().toISOString(),
                        })
                      }
                      className="text-[#B91C1C] hover:underline"
                    >
                      Hapus
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
