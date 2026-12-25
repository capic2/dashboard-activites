export function SettingsPage({ onOpenGlobalLayout }: { onOpenGlobalLayout: () => void }) {
  return <div className="content-wrap">
    <section className="page-heading"><div><div className="eyebrow">PRÉFÉRENCES · KARTING</div><h1>Paramètres</h1><p>Configure les réglages partagés par tes sessions.</p></div></section>
    <button className="flex w-full items-center justify-between gap-4 rounded-2xl border border-[#373b31] bg-[#171a17] p-4 text-left text-[#e8ecdf] transition-colors hover:bg-[#20241e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b9da61]" onClick={onOpenGlobalLayout}>
      <span><span className="block font-semibold">Overlay dynamique</span><span className="mt-1 block text-sm text-[#92988c]">Configure les instruments, leur position, leur style et la vidéo de référence pour tous les runs.</span></span>
      <span className="shrink-0 text-sm font-semibold text-[#c2ed48]">Configurer →</span>
    </button>
  </div>;
}
