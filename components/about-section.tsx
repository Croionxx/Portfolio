import { PixelLed } from "@/components/pixel-micro-ui";
import facts from "@/data/facts.json";
import { COMPETITION_RESULTS, siteConfig } from "@/lib/site";

export function AboutSection() {
  const { profile } = siteConfig;

  const rows = [
    {
      label: "Availability",
      value: "2027 Engineering Internships & Scoped R&D Collaborations",
    },
    {
      label: "Degrees",
      value: `${facts.education.nitc.short} B.Tech Mechanical '28 (${facts.education.nitc.cgpa}) · ${facts.education.iitm.short} B.S. Electronic Systems (${facts.education.iitm.cgpa})`,
    },
    {
      label: "Leadership",
      value: "Structures & Vehicle Integration Head · Team Unwired (Baja / e-ATVC)",
      anchor: { href: "#hub", label: "See 3D Baja vehicle ↑" },
    },
    {
      label: "Core Stack",
      value:
        "COMSOL · ANSYS Explicit · OpenFOAM · SolidWorks · PyTorch · STM32 · ESP32-C3",
    },
    ...(COMPETITION_RESULTS
      ? COMPETITION_RESULTS.map((item) => ({
          label: item.event,
          value: item.rank,
        }))
      : []),
  ];

  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="sheet border-t border-hairline px-5 py-16 md:px-8 md:py-24"
    >
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-10 md:grid-cols-12 md:gap-12">
        <div className="md:col-span-7">
          <p className="font-mono text-[11px] tracking-wider text-ink-muted">
            {profile.institution}
          </p>
          <h2
            id="about-heading"
            className="mt-3 text-3xl font-extrabold tracking-tight text-ink-primary md:text-4xl"
          >
            Mechanical systems, built with electronics &amp; ML.
          </h2>
          <p className="mt-5 max-w-2xl text-base leading-7 text-ink-secondary">
            {profile.bio}
          </p>
          <div className="mt-6 inline-flex items-center gap-2 rounded-pill border border-hairline bg-surface px-3.5 py-1.5 font-mono text-[11px] text-ink-primary">
            <PixelLed tone="cobalt" />
            <span>OPEN · 2027 INTERNSHIPS &amp; R&amp;D COLLABS</span>
          </div>
        </div>

        <div className="md:col-span-5">
          <dl className="divide-y divide-hairline border-y border-hairline">
            {rows.map((item) => (
              <div key={item.label} className="py-4">
                <dt className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                  {item.label}
                </dt>
                <dd className="mt-1.5 font-mono text-sm tabular-nums text-ink-primary">
                  {item.value}
                  {"anchor" in item && item.anchor && (
                    <a
                      href={item.anchor.href}
                      className="mt-1.5 block text-xs text-cobalt underline underline-offset-4 hover:opacity-80"
                    >
                      {item.anchor.label}
                    </a>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
