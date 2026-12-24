import { PixelLed } from "@/components/pixel-micro-ui";
import { COMPETITION_RESULTS, siteConfig } from "@/lib/site";

export function AboutSection() {
  const { profile } = siteConfig;
  const credentials = COMPETITION_RESULTS
    ? [
        ...profile.credentials,
        ...COMPETITION_RESULTS.map((item) => ({
          label: item.event,
          value: item.rank,
        })),
      ]
    : profile.credentials;

  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="border-t border-hairline bg-canvas px-5 py-16 md:px-8 md:py-24"
    >
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-10 md:grid-cols-12 md:gap-12">
        <div className="md:col-span-7">
          <p className="font-mono text-[11px] tracking-wider text-ink-muted">
            ABOUT
          </p>
          <h2
            id="about-heading"
            className="mt-3 text-2xl font-medium tracking-tight text-ink-primary md:text-3xl"
          >
            {profile.institution}
          </h2>
          <p className="mt-5 max-w-2xl text-base leading-7 text-ink-secondary">
            {profile.bio}
          </p>
          <div className="mt-6 inline-flex items-center gap-2 rounded-pill border border-hairline bg-surface px-3 py-1.5 font-mono text-[11px] text-ink-secondary">
            <PixelLed tone="cobalt" />
            <span>{profile.status}</span>
          </div>
        </div>

        <div className="md:col-span-5">
          <dl className="divide-y divide-hairline border-y border-hairline">
            {credentials.map((item) => (
              <div key={item.label} className="py-4">
                <dt className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                  {item.label}
                </dt>
                <dd className="mt-1.5 font-mono text-sm tabular-nums text-ink-primary">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
