import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Terjadi kesalahan tampilan yang tidak terduga.',
    };
  }

  handleRecover = () => {
    this.setState({ hasError: false, message: '' });
  };

  handleHardReset = () => {
    try {
      localStorage.removeItem('lamarcv_profiles_v2');
      localStorage.removeItem('lamarcv_draft_v1');
    } catch {
      // Ignore storage error
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F6F4EF] p-6 text-[#18181B]">
          <div className="w-full max-w-md rounded-lg border border-[#E4E1D8] bg-white p-6 shadow-sm">
            <h1 className="font-display text-2xl font-medium text-[#18181B]">
              Terjadi Gangguan Sementara
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-[#52525B]">
              Aplikasi menangkap kesalahan tak terduga agar data kamu tetap aman. Kamu bisa mencoba memuat ulang tampilan atau mereset cache lokal.
            </p>
            <div className="mt-3 rounded bg-[#F9F8F4] p-2.5 font-mono text-[11px] text-[#991B1B]">
              {this.state.message}
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={this.handleRecover}
                className="min-h-[40px] rounded-md bg-[#0F5132] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B3D26]"
              >
                Coba Lanjutkan
              </button>
              <button
                type="button"
                onClick={this.handleHardReset}
                className="min-h-[40px] rounded-md border border-[#D6D3C9] bg-white px-4 py-2 text-xs font-semibold text-[#3F3F46] hover:bg-[#F6F4EF]"
              >
                Reset Data Lokal
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
