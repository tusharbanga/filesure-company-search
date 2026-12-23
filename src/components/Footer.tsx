import { memo } from 'react';

export const Footer = memo(function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200/80 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <p>
          <span className="font-semibold text-slate-700">FileSure</span> Company
          Registry Search · Built with the official 600-company fictional dataset.
        </p>
        <p className="text-slate-400">
          All fields shown verbatim from source CSV. Zero fabricated records.
        </p>
      </div>
    </footer>
  );
});
