/** Mise en page des pages de texte (légales, explications) : colonne lisible, titres simples. */
export function PageTexte({ titre, intro, children }: { titre: string; intro?: string; children: React.ReactNode }) {
  return (
    <article className="mx-auto max-w-[720px] px-5 pb-16 pt-6">
      <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-noir">{titre}</h1>
      {intro && <p className="mt-3 text-[16px] leading-relaxed text-gris-600">{intro}</p>}
      <div className="mt-8 space-y-8 text-[15px] leading-relaxed text-noir [&_h2]:mb-2 [&_h2]:text-[18px] [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_ul]:space-y-1.5">
        {children}
      </div>
    </article>
  );
}
