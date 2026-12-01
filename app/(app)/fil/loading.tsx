/** Squelettes de chargement du fil (3 colonnes, comme LinkedIn). */
export default function ChargementFil() {
  return (
    <div className="grid gap-6 md:grid-cols-[225px_minmax(0,1fr)] lg:grid-cols-[225px_minmax(0,555px)_300px]" aria-busy="true" aria-label="Chargement du fil">
      <div className="hidden space-y-2 md:block">
        <div className="h-56 rounded-[16px] border border-bordure bg-white p-4">
          <div className="squelette mx-auto mt-6 h-20 w-20 rounded-full" />
          <div className="squelette mx-auto mt-4 h-4 w-32" />
          <div className="squelette mx-auto mt-2 h-3 w-40" />
        </div>
      </div>
      <div className="space-y-2">
        <div className="h-20 rounded-[16px] border border-bordure bg-white p-4">
          <div className="flex gap-3">
            <div className="squelette h-12 w-12 rounded-full" />
            <div className="squelette h-12 flex-1 rounded-full" />
          </div>
        </div>
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-3 rounded-[16px] border border-bordure bg-white p-4">
            <div className="flex gap-3">
              <div className="squelette h-12 w-12 rounded-full" />
              <div className="flex-1 space-y-2">
                <div className="squelette h-3 w-40" />
                <div className="squelette h-3 w-24" />
              </div>
            </div>
            <div className="squelette h-3 w-full" />
            <div className="squelette h-3 w-5/6" />
            <div className="squelette h-40 w-full rounded-[12px]" />
          </div>
        ))}
      </div>
      <div className="hidden space-y-2 lg:block">
        <div className="squelette h-48 rounded-[16px]" />
        <div className="squelette h-56 rounded-[16px]" />
      </div>
    </div>
  );
}
