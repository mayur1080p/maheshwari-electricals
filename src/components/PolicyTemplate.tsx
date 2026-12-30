import React from "react";

export function PolicyTemplate({
  title,
  updated,
  sections,
}: {
  title: string;
  updated: string;
  sections: { heading: string; body: string }[];
}) {
  return (
    <div className="bg-[#f5f5f7] min-h-screen py-14 sm:py-20">
      <article className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-white border border-[#e5e5e7] p-8 sm:p-12 shadow-sm">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#a6802e] mb-2">
            Legal &amp; Store Policies
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#08080a] mb-2">{title}</h1>
          <p className="text-xs text-[#62656d] mb-8 pb-6 border-b border-[#e5e5e7]">
            Template draft — review with legal counsel and replace placeholders before launch. Last updated: {updated}
          </p>
          <div className="space-y-8">
            {sections.map((s) => (
              <section key={s.heading}>
                <h2 className="text-lg font-bold text-[#08080a] mb-2">{s.heading}</h2>
                <p className="text-sm text-[#464952] leading-relaxed">{s.body}</p>
              </section>
            ))}
          </div>
        </div>
      </article>
    </div>
  );
}
