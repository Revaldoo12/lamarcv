import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { pdf } from '@react-pdf/renderer';
import { CVData, CVLanguage, FontScale, JobApplication, PlanType, TemplateId } from './types/cv';
import { createEmptyCV, SAMPLE_CV_EN } from './data/defaultCV';
import { LandingPage } from './components/LandingPage';
import { CVEditorForm } from './components/CVEditorForm';
import { CVPreview } from './components/CVPreview';
import { ATSPanel } from './components/ATSPanel';
import { JobTrackerPanel } from './components/JobTrackerPanel';
import { CVPdfDocument } from './components/CVPdfDocument';
import { PricingModal } from './components/PricingModal';
import { SettingsModal } from './components/SettingsModal';
import { ImportCVModal } from './components/ImportCVModal';
import { AuthModal } from './components/AuthModal';
import { LegalModal } from './components/LegalModal';
import {
  isValidPlan,
  safeJsonParse,
  sanitizeFilename,
  validateAndSanitizeCV,
} from './utils/security';
import { downloadWordDoc, getCVWordMetrics } from './utils/exportDoc';
import { isSupabaseConfigured, supabase } from './lib/supabaseClient';
import {
  deleteResumeFromCloud,
  fetchCloudSnapshot,
  syncJobsToCloud,
  syncResumeToCloud,
} from './lib/cloudSync';

const SUPPORT_WA = (import.meta.env.VITE_SUPPORT_WHATSAPP as string | undefined) || '';

const STORAGE_PROFILES_KEY = 'lamarcv_profiles_v2';
const STORAGE_JOBS_KEY = 'lamarcv_jobs_v1';
const STORAGE_PLAN_KEY = 'lamarcv_plan_v1';
const SESSION_API_KEY = 'lamarcv_gemini_session_key_v1';
const FREE_PROFILE_LIMIT = 2;
const MAX_HISTORY = 30;

type AppScreen = 'landing' | 'workspace';
type LeftTab = 'editor' | 'ats' | 'tracker';
type MobileTab = 'editor' | 'preview' | 'ats' | 'tracker';

function loadInitialProfiles(): CVData[] {
  try {
    const raw = localStorage.getItem(STORAGE_PROFILES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const sanitized = parsed
          .map((item) => validateAndSanitizeCV(item))
          .filter((item): item is CVData => item !== null);
        if (sanitized.length > 0) return sanitized;
      }
    }
  } catch {
    // Fallback cleanly
  }
  return [SAMPLE_CV_EN];
}

function loadInitialJobs(): JobApplication[] {
  try {
    const raw = localStorage.getItem(STORAGE_JOBS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Fallback
  }
  return [];
}

function loadInitialPlan(): PlanType {
  try {
    const raw = localStorage.getItem(STORAGE_PLAN_KEY);
    if (isValidPlan(raw)) return raw;
  } catch {
    // Fallback
  }
  return 'free';
}

export default function App() {
  const [screen, setScreen] = useState<AppScreen>(() =>
    window.location.hash === '#editor' ? 'workspace' : 'landing'
  );
  const [profiles, setProfiles] = useState<CVData[]>(loadInitialProfiles);
  const [activeId, setActiveId] = useState<string>(() => loadInitialProfiles()[0].id);
  const [jobs, setJobs] = useState<JobApplication[]>(loadInitialJobs);
  const [past, setPast] = useState<CVData[]>([]);
  const [future, setFuture] = useState<CVData[]>([]);

  const [plan, setPlan] = useState<PlanType>(loadInitialPlan);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<'local' | 'syncing' | 'synced'>('local');
  const [geminiApiKey, setGeminiApiKey] = useState<string>(() => {
    try {
      return sessionStorage.getItem(SESSION_API_KEY) || '';
    } catch {
      return '';
    }
  });

  const [leftTab, setLeftTab] = useState<LeftTab>('editor');
  const [mobileTab, setMobileTab] = useState<MobileTab>('editor');
  const [pricingOpen, setPricingOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [legalOpen, setLegalOpen] = useState(false);
  const [legalTab, setLegalTab] = useState<'privacy' | 'terms'>('privacy');
  const [exportingPdf, setExportingPdf] = useState(false);
  const [toast, setToast] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const isPro = plan !== 'free';
  const cv = useMemo(
    () => profiles.find((p) => p.id === activeId) || profiles[0],
    [profiles, activeId]
  );
  const wordMetrics = useMemo(() => getCVWordMetrics(cv), [cv]);

  // Supabase session & cloud snapshot hydration (when .env is configured)
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    const hydrateUser = async (uid: string | null, email: string | null) => {
      setUserId(uid);
      setUserEmail(email);
      if (!uid) {
        setSyncStatus('local');
        return;
      }
      setSyncStatus('syncing');
      const snapshot = await fetchCloudSnapshot(uid);
      if (snapshot) {
        if (snapshot.profiles.length > 0) {
          setProfiles(snapshot.profiles);
          setActiveId(snapshot.profiles[0].id);
        }
        if (snapshot.jobs.length > 0) {
          setJobs(snapshot.jobs);
        }
        setPlan(snapshot.plan);
      }
      setSyncStatus('synced');
    };

    supabase.auth.getSession().then(({ data }) => {
      hydrateUser(data.session?.user?.id || null, data.session?.user?.email || null);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      hydrateUser(session?.user?.id || null, session?.user?.email || null);
    });
    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);

  // Debounced auto-sync active CV to Supabase when logged in
  useEffect(() => {
    if (!userId || !isSupabaseConfigured) return;
    setSyncStatus('syncing');
    const timer = setTimeout(async () => {
      const ok = await syncResumeToCloud(userId, cv);
      setSyncStatus(ok ? 'synced' : 'local');
    }, 900);
    return () => clearTimeout(timer);
  }, [userId, cv]);

  // Debounced auto-sync job applications to Supabase when logged in
  useEffect(() => {
    if (!userId || !isSupabaseConfigured) return;
    const timer = setTimeout(() => {
      syncJobsToCloud(userId, jobs);
    }, 900);
    return () => clearTimeout(timer);
  }, [userId, jobs]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PROFILES_KEY, JSON.stringify(profiles));
    } catch {
      // Ignore storage quota errors
    }
  }, [profiles]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_JOBS_KEY, JSON.stringify(jobs));
    } catch {
      // Ignore
    }
  }, [jobs]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PLAN_KEY, plan);
    } catch {
      // Ignore
    }
  }, [plan]);

  const showToast = useCallback((kind: 'ok' | 'err', text: string) => {
    setToast({ kind, text });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4000);
  }, []);

  const openWorkspace = useCallback(() => {
    setScreen('workspace');
    window.history.replaceState(null, '', '#editor');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const openLanding = useCallback(() => {
    setScreen('landing');
    window.history.replaceState(null, '', window.location.pathname);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const updateCurrentCV = useCallback(
    (next: CVData, recordHistory = true) => {
      if (recordHistory) {
        setPast((prev) => [...prev.slice(-(MAX_HISTORY - 1)), cv]);
        setFuture([]);
      }
      setProfiles((prev) => prev.map((item) => (item.id === cv.id ? next : item)));
    },
    [cv]
  );

  const handleUndo = useCallback(() => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    setPast((prev) => prev.slice(0, -1));
    setFuture((prev) => [cv, ...prev.slice(0, MAX_HISTORY - 1)]);
    setProfiles((prev) => prev.map((item) => (item.id === cv.id ? previous : item)));
  }, [past, cv]);

  const handleRedo = useCallback(() => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((prev) => prev.slice(1));
    setPast((prev) => [...prev.slice(-(MAX_HISTORY - 1)), cv]);
    setProfiles((prev) => prev.map((item) => (item.id === cv.id ? next : item)));
  }, [future, cv]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inEditable =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable;
      if (inEditable) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (
        (e.ctrlKey || e.metaKey) &&
        (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))
      ) {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  const handleSwitchProfile = (nextId: string) => {
    setActiveId(nextId);
    setPast([]);
    setFuture([]);
  };

  const handleCreateProfile = (duplicateCurrent: boolean) => {
    if (!isPro && profiles.length >= FREE_PROFILE_LIMIT) {
      showToast('err', `Versi gratis dibatasi ${FREE_PROFILE_LIMIT} versi CV. Upgrade ke Pro untuk versi tanpa batas.`);
      setPricingOpen(true);
      return;
    }
    const newId = `cv-${Date.now()}`;
    const newCV: CVData = duplicateCurrent
      ? {
          ...structuredClone(cv),
          id: newId,
          title: `${cv.title} (Salinan)`,
          updatedAt: new Date().toISOString(),
        }
      : {
          ...createEmptyCV(newId),
          title: `CV Baru #${profiles.length + 1}`,
        };

    setProfiles((prev) => [...prev, newCV]);
    setActiveId(newId);
    setPast([]);
    setFuture([]);
    showToast('ok', duplicateCurrent ? 'Versi CV berhasil diduplikasi.' : 'Versi CV baru dibuat.');
  };

  const handleDeleteProfile = () => {
    if (profiles.length <= 1) {
      showToast('err', 'Minimal harus ada 1 draft CV. Gunakan "Kosongkan" untuk mereset isinya.');
      return;
    }
    const remaining = profiles.filter((p) => p.id !== cv.id);
    if (userId && isSupabaseConfigured) {
      deleteResumeFromCloud(userId, cv.id);
    }
    setProfiles(remaining);
    setActiveId(remaining[0].id);
    setPast([]);
    setFuture([]);
    showToast('ok', 'Versi CV dihapus.');
  };

  const handleImportParsedCV = (imported: CVData) => {
    updateCurrentCV({ ...imported, id: cv.id });
    setScreen('workspace');
    setLeftTab('editor');
    setMobileTab('editor');
    showToast('ok', 'Data dari CV lama berhasil diekstrak ke formulir.');
  };

  const handleSaveApiKey = (key: string) => {
    setGeminiApiKey(key);
    try {
      if (key) sessionStorage.setItem(SESSION_API_KEY, key);
      else sessionStorage.removeItem(SESSION_API_KEY);
    } catch {
      // Ignore
    }
  };

  const handleExportPdf = async () => {
    if (!cv.personal.fullName.trim() && cv.experiences.length === 0) {
      showToast('err', 'Isi minimal Nama Lengkap atau Pengalaman sebelum mengunduh PDF.');
      return;
    }
    setExportingPdf(true);
    try {
      const blob = await pdf(<CVPdfDocument cv={cv} isPro={isPro} />).toBlob();
      const url = URL.createObjectURL(blob);
      const safeName = sanitizeFilename(cv.personal.fullName || cv.title, 'CV-ATS');
      const a = document.createElement('a');
      a.href = url;
      a.download = `${safeName}-${cv.language.toUpperCase()}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      showToast(
        'ok',
        isPro
          ? 'PDF CV ATS (bebas watermark) berhasil diunduh.'
          : 'PDF CV ATS berhasil diunduh (versi gratis dengan watermark kecil).'
      );
    } catch {
      showToast('err', 'Gagal membuat file PDF. Periksa kembali isian teks dan coba lagi.');
    } finally {
      setExportingPdf(false);
    }
  };

  const handleExportDoc = () => {
    if (!cv.personal.fullName.trim() && cv.experiences.length === 0) {
      showToast('err', 'Isi minimal Nama Lengkap atau Pengalaman sebelum mengunduh file Word.');
      return;
    }
    downloadWordDoc(cv, isPro);
    showToast('ok', 'File CV format Word (.doc) berhasil diunduh.');
  };

  const handleAddSkillFromATS = (skill: string) => {
    const exists = cv.skills.some((s) => s.toLowerCase() === skill.toLowerCase());
    if (exists) return;
    updateCurrentCV({
      ...cv,
      skills: [...cv.skills, skill],
      updatedAt: new Date().toISOString(),
    });
    showToast('ok', `"${skill}" ditambahkan ke daftar Keahlian CV.`);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(cv, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lamarcv-${sanitizeFilename(cv.title, 'backup')}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (jsonText: string): { ok: boolean; error?: string } => {
    const parsed = safeJsonParse<unknown>(jsonText);
    if (!parsed.ok) return { ok: false, error: parsed.error };
    const sanitized = validateAndSanitizeCV(parsed.data);
    if (!sanitized) {
      return { ok: false, error: 'Struktur data CV tidak sesuai format LamarCV.' };
    }
    updateCurrentCV({ ...sanitized, id: cv.id });
    return { ok: true };
  };

  const handleOpenLegal = (tab: 'privacy' | 'terms') => {
    setLegalTab(tab);
    setLegalOpen(true);
  };

  const handleWipeAllLocalData = () => {
    try {
      localStorage.removeItem(STORAGE_PROFILES_KEY);
      localStorage.removeItem(STORAGE_JOBS_KEY);
      localStorage.removeItem(STORAGE_PLAN_KEY);
      sessionStorage.removeItem(SESSION_API_KEY);
    } catch {
      // Ignore
    }
    const blank = createEmptyCV(`cv-${Date.now()}`);
    setProfiles([blank]);
    setActiveId(blank.id);
    setJobs([]);
    setPlan('free');
    setGeminiApiKey('');
    setPast([]);
    setFuture([]);
    showToast('ok', 'Seluruh data lokal berhasil dihapus dari browser ini.');
  };

  const densityBadgeClass =
    wordMetrics.status === 'ideal'
      ? 'bg-[#E9F3EE] text-[#0F5132]'
      : wordMetrics.status === 'empty'
        ? 'bg-[#EDEAE2] text-[#52525B]'
        : 'bg-[#FEF3C7] text-[#92400E]';

  if (screen === 'landing') {
    return (
      <>
        <LandingPage
          onOpenEditor={openWorkspace}
          onOpenImport={() => setImportOpen(true)}
          onOpenPricing={() => setPricingOpen(true)}
          onOpenLegal={handleOpenLegal}
        />
        <LegalModal
          open={legalOpen}
          tab={legalTab}
          onTabChange={setLegalTab}
          onClose={() => setLegalOpen(false)}
        />
        <ImportCVModal
          open={importOpen}
          onClose={() => setImportOpen(false)}
          onImportCV={handleImportParsedCV}
        />
        <PricingModal
          open={pricingOpen}
          currentPlan={plan}
          onClose={() => setPricingOpen(false)}
          onSelectPlan={(nextPlan) => {
            setPlan(nextPlan);
            openWorkspace();
            showToast('ok', 'Pembayaran simulasi berhasil! Ekspor PDF bebas watermark aktif.');
          }}
        />
      </>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F4EF] text-[#18181B]">
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-[#E4E1D8] bg-[#FCFBF8]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 sm:px-6">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={openLanding}
              title="Kembali ke Beranda LamarCV"
              className="font-display text-2xl font-semibold tracking-tight text-[#0F5132] hover:opacity-80"
            >
              LamarCV
            </button>

            {/* Multi-CV Profile Switcher */}
            <div className="flex items-center gap-1.5 border-l border-[#E4E1D8] pl-3">
              <label htmlFor="profile-select" className="sr-only">
                Pilih Versi CV
              </label>
              <select
                id="profile-select"
                value={cv.id}
                onChange={(e) => handleSwitchProfile(e.target.value)}
                className="min-h-[36px] max-w-[170px] truncate rounded border border-[#D6D3C9] bg-white px-2 text-xs font-semibold text-[#18181B]"
              >
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => handleCreateProfile(true)}
                title="Duplikat CV untuk melamar posisi lain"
                className="min-h-[36px] rounded border border-[#D6D3C9] bg-white px-2 text-xs font-semibold text-[#3F3F46] hover:bg-[#EDEAE2]"
              >
                + Duplikat
              </button>
              <button
                type="button"
                onClick={() => setImportOpen(true)}
                className="min-h-[36px] rounded border border-[#D6D3C9] bg-white px-2.5 text-xs font-semibold text-[#3F3F46] hover:bg-[#EDEAE2]"
              >
                Impor PDF
              </button>
            </div>
          </div>

          <nav aria-label="Aksi Utama" className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAuthOpen(true)}
              className="min-h-[38px] rounded-md border border-[#D6D3C9] bg-white px-3 py-1 text-xs font-semibold text-[#3F3F46] hover:bg-[#EDEAE2]"
            >
              {userEmail ? 'Akun Cloud' : 'Masuk / Cloud'}
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="min-h-[38px] rounded-md border border-[#D6D3C9] bg-white px-3 py-1 text-xs font-semibold text-[#3F3F46] hover:bg-[#EDEAE2]"
            >
              Pengaturan
            </button>

            <button
              type="button"
              onClick={() => setPricingOpen(true)}
              className={`min-h-[38px] rounded-md px-3 py-1 text-xs font-semibold ${
                isPro
                  ? 'border border-[#0F5132]/30 bg-[#E9F3EE] text-[#0F5132]'
                  : 'border border-[#0F5132] bg-white text-[#0F5132] hover:bg-[#E9F3EE]'
              }`}
            >
              {isPro ? 'Pro Aktif' : 'Hapus Watermark (Rp19rb)'}
            </button>

            <button
              type="button"
              onClick={handleExportDoc}
              className="min-h-[38px] rounded-md border border-[#D6D3C9] bg-white px-3 py-1 text-xs font-semibold text-[#18181B] hover:bg-[#EDEAE2]"
            >
              Word (.doc)
            </button>

            <button
              type="button"
              disabled={exportingPdf}
              onClick={handleExportPdf}
              className="min-h-[38px] rounded-md bg-[#0F5132] px-4 py-1 text-xs font-semibold text-white hover:bg-[#0B3D26] disabled:opacity-60"
            >
              {exportingPdf ? 'Menyiapkan PDF...' : 'Unduh PDF CV'}
            </button>
          </nav>
        </div>

        {/* Mobile View Switcher */}
        <div className="flex border-t border-[#E4E1D8] bg-[#F6F4EF] px-2.5 py-2 lg:hidden">
          <div role="tablist" aria-label="Tampilan Mobile" className="grid w-full grid-cols-4 gap-1">
            {(
              [
                { id: 'editor', label: 'Isi CV' },
                { id: 'preview', label: 'Preview' },
                { id: 'ats', label: 'ATS' },
                { id: 'tracker', label: 'Tracker' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={mobileTab === tab.id}
                onClick={() => {
                  setMobileTab(tab.id);
                  if (tab.id !== 'preview') setLeftTab(tab.id);
                }}
                className={`min-h-[44px] rounded-md px-1.5 text-xs font-semibold ${
                  mobileTab === tab.id
                    ? 'bg-[#0F5132] text-white'
                    : 'border border-[#E4E1D8] bg-white text-[#3F3F46]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-4 right-4 z-50 max-w-sm rounded-md border px-4 py-3 text-xs font-medium shadow-lg ${
            toast.kind === 'ok'
              ? 'border-[#0F5132]/30 bg-[#0F5132] text-white'
              : 'border-[#B91C1C]/30 bg-[#991B1B] text-white'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Main Split Workspace */}
      <main id="workspace" className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col lg:flex-row">
        {/* Left Pane */}
        <section
          aria-label="Panel Kerja CV"
          className={`w-full border-r border-[#E4E1D8] bg-[#FCFBF8] p-4 sm:p-6 lg:w-[46%] xl:w-[44%] ${
            mobileTab === 'preview' ? 'hidden lg:block' : 'block'
          }`}
        >
          {/* Intro + Rename Profile + Undo/Redo */}
          <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h1 className="font-display text-2xl font-medium text-[#18181B]">
                Susun CV Siap Lolos ATS
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <label htmlFor="cv-title-input" className="sr-only">
                  Nama Versi CV
                </label>
                <input
                  id="cv-title-input"
                  type="text"
                  maxLength={60}
                  value={cv.title}
                  onChange={(e) =>
                    updateCurrentCV({ ...cv, title: e.target.value, updatedAt: new Date().toISOString() }, false)
                  }
                  className="rounded border border-transparent bg-transparent px-1 py-0.5 text-xs font-semibold text-[#0F5132] hover:border-[#D6D3C9] focus:border-[#0F5132] focus:bg-white focus:outline-none"
                />
                {profiles.length > 1 && (
                  <button
                    type="button"
                    onClick={handleDeleteProfile}
                    className="text-[11px] font-medium text-[#B91C1C] hover:underline"
                  >
                    Hapus Versi Ini
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={past.length === 0}
                onClick={handleUndo}
                title="Batalkan perubahan terakhir (Ctrl+Z)"
                className="min-h-[34px] rounded border border-[#D6D3C9] bg-white px-2.5 text-xs font-semibold text-[#3F3F46] hover:bg-[#EDEAE2] disabled:opacity-40"
              >
                Undo
              </button>
              <button
                type="button"
                disabled={future.length === 0}
                onClick={handleRedo}
                title="Ulangi perubahan (Ctrl+Y)"
                className="min-h-[34px] rounded border border-[#D6D3C9] bg-white px-2.5 text-xs font-semibold text-[#3F3F46] hover:bg-[#EDEAE2] disabled:opacity-40"
              >
                Redo
              </button>
            </div>
          </div>

          {/* Desktop Primary Mode Tabs */}
          <div
            role="tablist"
            aria-label="Mode Panel Kiri"
            className="mb-5 hidden gap-1.5 rounded-md bg-[#EDEAE2] p-1 lg:flex"
          >
            {(
              [
                { id: 'editor', label: 'Isi Data CV' },
                { id: 'ats', label: 'ATS & Cover Letter' },
                { id: 'tracker', label: `Tracker (${jobs.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={leftTab === tab.id}
                onClick={() => setLeftTab(tab.id)}
                className={`min-h-[40px] flex-1 rounded px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  leftTab === tab.id
                    ? 'bg-white text-[#0F5132] shadow-xs'
                    : 'text-[#3F3F46] hover:text-[#18181B]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {leftTab === 'editor' && (
            <CVEditorForm cv={cv} onChange={(next) => updateCurrentCV(next)} geminiApiKey={geminiApiKey} />
          )}
          {leftTab === 'ats' && (
            <ATSPanel
              cv={cv}
              isPro={isPro}
              onAddSkill={handleAddSkillFromATS}
              onOpenPricing={() => setPricingOpen(true)}
            />
          )}
          {leftTab === 'tracker' && (
            <JobTrackerPanel applications={jobs} profiles={profiles} onChange={setJobs} />
          )}
        </section>

        {/* Right Pane: Live A4 Preview + Document Controls */}
        <section
          aria-label="Pratinjau CV Langsung"
          className={`flex-1 bg-[#F1EFE9] p-4 sm:p-6 lg:p-8 ${
            mobileTab === 'preview' ? 'block' : 'hidden lg:block'
          }`}
        >
          {/* Preview Toolbar */}
          <div className="mx-auto mb-3 flex max-w-[700px] flex-wrap items-center justify-between gap-3 rounded-md border border-[#E4E1D8] bg-white px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5">
                <label htmlFor="template-select" className="text-xs font-semibold text-[#52525B]">
                  Template:
                </label>
                <select
                  id="template-select"
                  value={cv.template}
                  onChange={(e) =>
                    updateCurrentCV({ ...cv, template: e.target.value as TemplateId })
                  }
                  className="min-h-[36px] rounded border border-[#D6D3C9] bg-[#FCFBF8] px-2.5 text-xs font-semibold text-[#18181B]"
                >
                  <option value="classic-ats">Classic ATS (Serif)</option>
                  <option value="modern-clean">Modern Clean (Sans)</option>
                  <option value="executive-compact">Executive Compact (Padat)</option>
                  <option value="local-photo">Lokal ATS + Foto (BUMN)</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <label htmlFor="lang-select" className="text-xs font-semibold text-[#52525B]">
                  Bahasa:
                </label>
                <select
                  id="lang-select"
                  value={cv.language}
                  onChange={(e) =>
                    updateCurrentCV({ ...cv, language: e.target.value as CVLanguage })
                  }
                  className="min-h-[36px] rounded border border-[#D6D3C9] bg-[#FCFBF8] px-2 text-xs font-semibold text-[#18181B]"
                >
                  <option value="en">English</option>
                  <option value="id">Indonesia</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <label htmlFor="scale-select" className="text-xs font-semibold text-[#52525B]">
                  Skala:
                </label>
                <select
                  id="scale-select"
                  value={cv.fontScale || 'standard'}
                  onChange={(e) =>
                    updateCurrentCV({ ...cv, fontScale: e.target.value as FontScale })
                  }
                  className="min-h-[36px] rounded border border-[#D6D3C9] bg-[#FCFBF8] px-2 text-xs font-semibold text-[#18181B]"
                >
                  <option value="compact">Kompak</option>
                  <option value="standard">Standar</option>
                  <option value="relaxed">Lega</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  updateCurrentCV({ ...SAMPLE_CV_EN, id: cv.id, title: cv.title });
                  showToast('ok', 'Contoh CV dimuat.');
                }}
                className="text-xs font-semibold text-[#0F5132] hover:underline"
              >
                Muat Contoh
              </button>
              <button
                type="button"
                onClick={() => {
                  updateCurrentCV({ ...createEmptyCV(cv.id), title: cv.title });
                  showToast('ok', 'Formulir dikosongkan.');
                }}
                className="text-xs font-medium text-[#52525B] hover:text-[#B91C1C]"
              >
                Kosongkan
              </button>
            </div>
          </div>

          {/* Word Count & Page Density Meter */}
          <div className="mx-auto mb-4 flex max-w-[700px] items-center justify-between gap-2 px-1 text-[11px]">
            <span className={`rounded px-2.5 py-1 font-semibold ${densityBadgeClass}`}>
              {wordMetrics.label}
            </span>
            <span className="text-[#52525B]">
              {syncStatus === 'synced'
                ? `Tersinkron ke Cloud (${profiles.length} versi)`
                : syncStatus === 'syncing'
                  ? 'Menyimpan ke Cloud...'
                  : `Tersimpan lokal (${profiles.length} versi)`}
            </span>
          </div>

          <CVPreview cv={cv} isPro={isPro} />
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#E4E1D8] bg-[#FCFBF8] px-4 py-3 text-xs text-[#52525B]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2">
          <span>LamarCV: Ekspor PDF teks asli &amp; Word (.doc) aman untuk sistem ATS.</span>
          <div className="flex items-center gap-4 font-semibold">
            {SUPPORT_WA && (
              <a
                href={`https://wa.me/${SUPPORT_WA.replace(/\D/g, '')}?text=Halo%20LamarCV%2C%20saya%20butuh%20bantuan`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#0F5132] underline"
              >
                Bantuan CS
              </a>
            )}
            <button type="button" onClick={() => handleOpenLegal('privacy')} className="hover:text-[#0F5132] underline">
              Kebijakan Privasi
            </button>
            <button type="button" onClick={() => handleOpenLegal('terms')} className="hover:text-[#0F5132] underline">
              Syarat &amp; Ketentuan
            </button>
          </div>
        </div>
      </footer>

      <LegalModal
        open={legalOpen}
        tab={legalTab}
        onTabChange={setLegalTab}
        onClose={() => setLegalOpen(false)}
      />

      {/* Modals */}
      <ImportCVModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImportCV={handleImportParsedCV}
      />

      <AuthModal
        open={authOpen}
        userEmail={userEmail}
        onClose={() => setAuthOpen(false)}
        onSignOut={async () => {
          if (supabase) await supabase.auth.signOut();
          setUserEmail(null);
          showToast('ok', 'Berhasil keluar akun.');
        }}
      />

      <PricingModal
        open={pricingOpen}
        currentPlan={plan}
        onClose={() => setPricingOpen(false)}
        onSelectPlan={(nextPlan) => {
          setPlan(nextPlan);
          showToast('ok', 'Pembayaran simulasi berhasil! Ekspor PDF bebas watermark dan versi CV tanpa batas sudah aktif.');
        }}
      />

      <SettingsModal
        open={settingsOpen}
        geminiApiKey={geminiApiKey}
        plan={plan}
        onSaveApiKey={handleSaveApiKey}
        onResetPlan={() => setPlan('free')}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
        onWipeAllLocalData={handleWipeAllLocalData}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}
