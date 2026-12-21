import React, { useMemo, useState } from 'react';
import { ApplicationStatus, CVData, JobApplication } from '../types/cv';
import { sanitizeLink, sanitizeText } from '../utils/security';

interface JobTrackerPanelProps {
  applications: JobApplication[];
  profiles: CVData[];
  onChange: (next: JobApplication[]) => void;
}

const STATUS_META: Record<ApplicationStatus, { label: string; style: string }> = {
  draft: { label: 'Draft', style: 'bg-[#EDEAE2] text-[#3F3F46]' },
  applied: { label: 'Dilamar', style: 'bg-[#E0F2FE] text-[#075985]' },
  interview: { label: 'Tes / Interview', style: 'bg-[#FEF3C7] text-[#92400E]' },
  offer: { label: 'Offering', style: 'bg-[#E9F3EE] text-[#0F5132]' },
  rejected: { label: 'Ditolak', style: 'bg-[#FEE2E2] text-[#991B1B]' },
};

export const JobTrackerPanel: React.FC<JobTrackerPanelProps> = ({
  applications,
  profiles,
  onChange,
}) => {
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [cvId, setCvId] = useState(profiles[0]?.id || '');
  const [status, setStatus] = useState<ApplicationStatus>('applied');
  const [appliedDate, setAppliedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [jobUrl, setJobUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | ApplicationStatus>('all');
  const [formError, setFormError] = useState<string | null>(null);

  const counts = useMemo(() => {
    return {
      total: applications.length,
      applied: applications.filter((a) => a.status === 'applied').length,
      interview: applications.filter((a) => a.status === 'interview').length,
      offer: applications.filter((a) => a.status === 'offer').length,
    };
  }, [applications]);

  const filtered = useMemo(
    () =>
      filterStatus === 'all'
        ? applications
        : applications.filter((a) => a.status === filterStatus),
    [applications, filterStatus]
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCompany = sanitizeText(company, 100).trim();
    const cleanRole = sanitizeText(role, 100).trim();
    if (!cleanCompany || !cleanRole) {
      setFormError('Nama perusahaan dan posisi wajib diisi.');
      return;
    }
    setFormError(null);
    const chosenCV = profiles.find((p) => p.id === cvId) || profiles[0];
    const entry: JobApplication = {
      id: `job-${Date.now()}`,
      company: cleanCompany,
      role: cleanRole,
      cvId: chosenCV?.id || '',
      cvTitle: chosenCV?.title || 'CV Utama',
      status,
      appliedDate,
      jobUrl: sanitizeLink(jobUrl),
      notes: sanitizeText(notes, 300).trim(),
    };
    onChange([entry, ...applications]);
    setCompany('');
    setRole('');
    setJobUrl('');
    setNotes('');
  };

  const updateStatus = (id: string, nextStatus: ApplicationStatus) => {
    onChange(applications.map((a) => (a.id === id ? { ...a, status: nextStatus } : a)));
  };

  const removeApp = (id: string) => {
    onChange(applications.filter((a) => a.id !== id));
  };

  const inputClass =
    'w-full rounded-md border border-[#D6D3C9] bg-white px-3 py-2 text-xs text-[#18181B] placeholder:text-[#71717A] focus:border-[#0F5132] focus:outline-none';

  return (
    <div className="space-y-5">
      {/* Real user-derived summary counters */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-md border border-[#E4E1D8] bg-white p-3">
          <div className="text-[11px] font-medium text-[#52525B]">Total Lamaran</div>
          <div className="mt-1 font-display text-2xl font-semibold text-[#18181B]">{counts.total}</div>
        </div>
        <div className="rounded-md border border-[#E4E1D8] bg-white p-3">
          <div className="text-[11px] font-medium text-[#52525B]">Dilamar</div>
          <div className="mt-1 font-display text-2xl font-semibold text-[#075985]">{counts.applied}</div>
        </div>
        <div className="rounded-md border border-[#E4E1D8] bg-white p-3">
          <div className="text-[11px] font-medium text-[#52525B]">Interview</div>
          <div className="mt-1 font-display text-2xl font-semibold text-[#92400E]">{counts.interview}</div>
        </div>
        <div className="rounded-md border border-[#E4E1D8] bg-white p-3">
          <div className="text-[11px] font-medium text-[#52525B]">Offering</div>
          <div className="mt-1 font-display text-2xl font-semibold text-[#0F5132]">{counts.offer}</div>
        </div>
      </div>

      {/* Add Application Form */}
      <form onSubmit={handleAdd} className="space-y-3 rounded-md border border-[#E4E1D8] bg-white p-4">
        <div className="text-xs font-bold text-[#18181B]">Catat Lamaran Baru</div>
        {formError && (
          <div role="alert" className="rounded bg-[#FEE2E2] px-3 py-1.5 text-xs text-[#991B1B]">
            {formError}
          </div>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="jt-company" className="mb-1 block text-xs font-semibold text-[#3F3F46]">
              Perusahaan
            </label>
            <input
              id="jt-company"
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Contoh: PT Bank Mandiri / GoTo"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="jt-role" className="mb-1 block text-xs font-semibold text-[#3F3F46]">
              Posisi
            </label>
            <input
              id="jt-role"
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="Contoh: Frontend Intern"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="jt-cv" className="mb-1 block text-xs font-semibold text-[#3F3F46]">
              Versi CV yang Dikirim
            </label>
            <select
              id="jt-cv"
              value={cvId}
              onChange={(e) => setCvId(e.target.value)}
              className={inputClass}
            >
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="jt-status" className="mb-1 block text-xs font-semibold text-[#3F3F46]">
                Status
              </label>
              <select
                id="jt-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ApplicationStatus)}
                className={inputClass}
              >
                {(Object.keys(STATUS_META) as ApplicationStatus[]).map((k) => (
                  <option key={k} value={k}>
                    {STATUS_META[k].label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="jt-date" className="mb-1 block text-xs font-semibold text-[#3F3F46]">
                Tanggal
              </label>
              <input
                id="jt-date"
                type="date"
                value={appliedDate}
                onChange={(e) => setAppliedDate(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
          <div>
            <label htmlFor="jt-url" className="mb-1 block text-xs font-semibold text-[#3F3F46]">
              Link Lowongan (opsional)
            </label>
            <input
              id="jt-url"
              type="text"
              value={jobUrl}
              onChange={(e) => setJobUrl(e.target.value)}
              placeholder="https://linkedin.com/jobs/..."
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="jt-notes" className="mb-1 block text-xs font-semibold text-[#3F3F46]">
              Catatan (opsional)
            </label>
            <input
              id="jt-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Jadwal psikotes, nama HR, dll."
              className={inputClass}
            />
          </div>
        </div>
        <button
          type="submit"
          className="min-h-[42px] w-full rounded-md bg-[#0F5132] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B3D26]"
        >
          + Simpan ke Tracker Lamaran
        </button>
      </form>

      {/* Filter & List */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'applied', 'interview', 'offer', 'rejected'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilterStatus(f)}
                className={`min-h-[34px] rounded px-2.5 text-xs font-semibold ${
                  filterStatus === f
                    ? 'bg-[#0F5132] text-white'
                    : 'border border-[#D6D3C9] bg-white text-[#3F3F46] hover:bg-[#EDEAE2]'
                }`}
              >
                {f === 'all' ? 'Semua' : STATUS_META[f].label}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-md border border-dashed border-[#D6D3C9] bg-white p-6 text-center text-xs text-[#52525B]">
            {applications.length === 0
              ? 'Belum ada lamaran yang dicatat. Tambahkan lamaran pertamamu di formulir atas agar progres melamar lebih terpantau.'
              : 'Tidak ada lamaran pada filter status ini.'}
          </div>
        ) : (
          <div className="space-y-2.5">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-start justify-between gap-3 rounded-md border border-[#E4E1D8] bg-white p-3.5"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-[#18181B]">{item.role}</span>
                    <span className="text-xs text-[#52525B]">di {item.company}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#52525B]">
                    <span>Tanggal: {item.appliedDate}</span>
                    <span>·</span>
                    <span>CV: {item.cvTitle}</span>
                    {item.jobUrl && item.jobUrl.startsWith('http') && (
                      <>
                        <span>·</span>
                        <a
                          href={item.jobUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-[#0F5132] underline"
                        >
                          Buka Lowongan
                        </a>
                      </>
                    )}
                  </div>
                  {item.notes && <p className="text-xs text-[#3F3F46]">{item.notes}</p>}
                </div>

                <div className="flex items-center gap-2">
                  <label htmlFor={`st-${item.id}`} className="sr-only">
                    Ubah status lamaran {item.company}
                  </label>
                  <select
                    id={`st-${item.id}`}
                    value={item.status}
                    onChange={(e) => updateStatus(item.id, e.target.value as ApplicationStatus)}
                    className={`min-h-[34px] rounded border border-[#D6D3C9] px-2 text-xs font-semibold ${STATUS_META[item.status].style}`}
                  >
                    {(Object.keys(STATUS_META) as ApplicationStatus[]).map((k) => (
                      <option key={k} value={k} className="bg-white text-[#18181B]">
                        {STATUS_META[k].label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => removeApp(item.id)}
                    className="text-xs font-medium text-[#B91C1C] hover:underline"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
