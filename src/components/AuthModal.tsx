import React, { useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';

interface AuthModalProps {
  open: boolean;
  userEmail: string | null;
  onClose: () => void;
  onSignOut: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ open, userEmail, onClose, onSignOut }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (!open) {
      setFeedback(null);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    if (!email.trim() || password.length < 6) {
      setFeedback({ kind: 'err', text: 'Masukkan email valid dan password minimal 6 karakter.' });
      return;
    }
    setLoading(true);
    setFeedback(null);
    try {
      const result =
        mode === 'signin'
          ? await supabase.auth.signInWithPassword({ email: email.trim(), password })
          : await supabase.auth.signUp({ email: email.trim(), password });

      if (result.error) {
        setFeedback({ kind: 'err', text: result.error.message });
      } else {
        setFeedback({
          kind: 'ok',
          text:
            mode === 'signin'
              ? 'Berhasil masuk. Data CV kamu disinkronkan dengan cloud.'
              : 'Pendaftaran berhasil. Cek inbox email untuk verifikasi akun.',
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (!supabase) return;
    setLoading(true);
    setFeedback(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    if (error) {
      setFeedback({ kind: 'err', text: error.message });
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#18181B]/55 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-lg border border-[#E4E1D8] bg-[#F6F4EF] p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E4E1D8] pb-3">
          <div>
            <h2 id="auth-modal-title" className="font-display text-xl font-medium text-[#18181B]">
              Akun &amp; Sinkronisasi Cloud
            </h2>
            <p className="mt-0.5 text-xs text-[#52525B]">
              Simpan semua versi CV dan tracker lamaran antar perangkat lewat Supabase.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela akun"
            className="min-h-[36px] min-w-[36px] rounded-md border border-[#D6D3C9] bg-white text-sm font-semibold text-[#3F3F46] hover:bg-[#EDEAE2]"
          >
            ×
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {!isSupabaseConfigured ? (
            <div className="space-y-3 rounded-md border border-[#E4E1D8] bg-white p-4 text-xs text-[#3F3F46]">
              <div className="font-bold text-[#0F5132]">Mode Lokal Aktif (Belum Terhubung ke Supabase)</div>
              <p className="leading-relaxed">
                Aplikasi tetap bisa dipakai penuh secara offline di browser ini. Untuk mengaktifkan Login Google &amp; Cloud Sync di produksi:
              </p>
              <ol className="list-decimal space-y-1 pl-4 text-[11px] text-[#52525B]">
                <li>Jalankan file <code>supabase/schema.sql</code> di SQL Editor Supabase (sudah termasuk RLS aman).</li>
                <li>Salin <code>.env.example</code> menjadi <code>.env</code> lalu isi <code>VITE_SUPABASE_URL</code> dan <code>VITE_SUPABASE_ANON_KEY</code>.</li>
                <li>Restart server Vite dan tombol Login Google akan langsung aktif.</li>
              </ol>
            </div>
          ) : userEmail ? (
            <div className="space-y-3 rounded-md border border-[#E4E1D8] bg-white p-4 text-xs">
              <div className="text-[#52525B]">Masuk sebagai:</div>
              <div className="text-sm font-bold text-[#18181B]">{userEmail}</div>
              <button
                type="button"
                onClick={() => {
                  onSignOut();
                  onClose();
                }}
                className="min-h-[40px] w-full rounded-md border border-[#B91C1C]/40 bg-white px-4 py-2 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEE2E2]"
              >
                Keluar Akun
              </button>
            </div>
          ) : (
            <div className="space-y-4 rounded-md border border-[#E4E1D8] bg-white p-4">
              {feedback && (
                <div
                  role="status"
                  className={`rounded px-3 py-2 text-xs ${
                    feedback.kind === 'ok'
                      ? 'bg-[#E9F3EE] text-[#0F5132]'
                      : 'bg-[#FEE2E2] text-[#991B1B]'
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              <button
                type="button"
                disabled={loading}
                onClick={handleGoogleLogin}
                className="min-h-[44px] w-full rounded-md border border-[#D6D3C9] bg-white px-4 py-2 text-xs font-semibold text-[#18181B] hover:bg-[#F6F4EF]"
              >
                Lanjutkan dengan Google
              </button>

              <div className="text-center text-[11px] text-[#71717A]">atau pakai email</div>

              <form onSubmit={handleEmailAuth} className="space-y-3">
                <div>
                  <label htmlFor="auth-email" className="mb-1 block text-xs font-semibold text-[#3F3F46]">
                    Email
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-md border border-[#D6D3C9] px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="auth-pass" className="mb-1 block text-xs font-semibold text-[#3F3F46]">
                    Password
                  </label>
                  <input
                    id="auth-pass"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-md border border-[#D6D3C9] px-3 py-2 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="min-h-[44px] w-full rounded-md bg-[#0F5132] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B3D26] disabled:opacity-60"
                >
                  {loading ? 'Memproses...' : mode === 'signin' ? 'Masuk' : 'Daftar Akun'}
                </button>
              </form>

              <button
                type="button"
                onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}
                className="w-full text-center text-xs font-semibold text-[#0F5132] hover:underline"
              >
                {mode === 'signin' ? 'Belum punya akun? Daftar di sini' : 'Sudah punya akun? Masuk'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
