import React from 'react';
import { RefreshCw, ShieldAlert } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Eroare neașteptată în interfață.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Cronica ErrorBoundary caught:', error);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-[#1C1612] p-5 text-[#2C241E]">
        <div className="w-full max-w-sm space-y-4 rounded-3xl border-2 border-[#C8AE82] bg-[#F7F1E3] p-6 text-center shadow-2xl">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#2C241E] text-[#F2C464]">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h1 className="font-display text-lg font-bold text-[#2C241E]">Cetatea și-a pierdut busola</h1>
            <p className="text-xs leading-relaxed text-[#5C4E42]">
              Datele tale sunt 100% în siguranță în baza de date locală. Apasă butonul de mai jos pentru a reîncărca
              harta curat.
            </p>
          </div>
          {this.state.message && (
            <div className="rounded-xl bg-[#EFE7D6] p-2.5 text-left font-mono text-[10px] break-all text-[#7A3528]">
              {this.state.message}
            </div>
          )}
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#2C241E] px-4 py-3 text-xs font-bold text-[#F5D692] shadow transition hover:bg-[#3E3228]"
          >
            <RefreshCw className="h-4 w-4" /> Reîncarcă Cetatea
          </button>
        </div>
      </div>
    );
  }
}
