import React from 'react';
import { Sparkles, RotateCcw } from 'lucide-react';
import { BRAND_NAME } from '../data/presets';

const STEPS = [
  { id: 'capture', label: '1. Ảnh' },
  { id: 'edit', label: '2. Frame' },
  { id: 'result', label: '3. Lưu' },
];

export default function Header({ step, onResetHome }) {
  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-cream/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <button
          type="button"
          onClick={onResetHome}
          className="group flex items-center gap-2 text-left focus:outline-none"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-ink text-cream shadow-sm transition-transform group-hover:scale-105">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <span className="block font-serif text-xl font-bold leading-none tracking-tight text-ink">
              {BRAND_NAME}
            </span>
            <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-muted">
              seoul booth · free
            </span>
          </div>
        </button>

        {step !== 'landing' ? (
          <div className="flex items-center gap-1.5">
            <div className="hidden items-center gap-1 rounded-full bg-sand/80 p-1 sm:flex">
              {STEPS.map((item) => {
                const active = item.id === step;
                return (
                  <span
                    key={item.id}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                      active ? 'bg-ink text-cream shadow-sm' : 'text-muted'
                    }`}
                  >
                    {item.label}
                  </span>
                );
              })}
            </div>
            <button
              type="button"
              onClick={onResetHome}
              className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-ink shadow-sm transition hover:bg-stone-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Làm mới</span>
            </button>
          </div>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-xmas ring-1 ring-red-200/80">
            🎄 BST Noel &amp; Tết 2027
          </span>
        )}
      </div>
    </header>
  );
}
