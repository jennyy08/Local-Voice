import { MapPin, ArrowRight } from "lucide-react";

type HeroProps = {
  scrollTo: (id: string) => void;
  issuesFiledCount: number;
  resolvedCount: number;
  communitySupportsCount: number;
};

export default function Hero({
  scrollTo,
  issuesFiledCount,
  resolvedCount,
  communitySupportsCount,
}: HeroProps) {
  return (
    <section id="home" className="pt-14 bg-primary text-primary-foreground">
      <div className="grid md:grid-cols-2 max-w-[1600px] mx-auto">
        <div className="flex flex-col justify-center px-6 sm:px-10 lg:px-16 py-12 lg:py-16">
          <div className="max-w-lg">
            <p className="font-mono text-xs text-[#F4C477] tracking-[0.2em] uppercase mb-5">
              Ottawa · Community reports
            </p>
            <h1 className="font-display text-5xl sm:text-6xl lg:text-[4.3rem] leading-[1.06] tracking-tight">
              Your city.<br/><em className="text-[#F4C477]">Your voice.</em>
            </h1>
            <p className="mt-6 max-w-md text-white/85 text-base sm:text-lg leading-relaxed">
              Mark a problem on the map, see what neighbours have reported and find the right City service in Ottawa.
            </p>
            <div className="mt-7 flex flex-col sm:flex-row sm:flex-wrap gap-3 text-sm font-semibold">
              <button type="button" onClick={() => scrollTo("map")}
                className="bg-[#F4C477] text-[#11263C] px-5 py-3.5 rounded-lg inline-flex items-center justify-center gap-2 hover:bg-[#FFDA9D]">
                <MapPin size={17}/> Report an issue
              </button>
              <button type="button" onClick={() => scrollTo("issues")}
                className="border border-white/35 text-white px-5 py-3.5 rounded-lg inline-flex items-center justify-center gap-2 hover:bg-white/10">
                Browse reports <ArrowRight size={16}/>
              </button>
            </div>
            <dl className="mt-9 flex justify-between gap-3 border-t border-white/20 pt-5">
              {[
                { count: issuesFiledCount, label: "Reports" },
                { count: resolvedCount, label: "Resolved" },
                { count: communitySupportsCount, label: "Upvotes" },
              ].map(({ count, label }) => (
                <div key={label} className="flex flex-col-reverse">
                  <dt className="text-sm text-white/80">{label}</dt>
                  <dd className="font-display text-3xl text-white tabular-nums">{count}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <figure className="relative h-52 md:h-auto overflow-hidden">
          <img src="/images/rideau-at-sunset.webp" alt="Sunset reflected in Ottawa’s Rideau Canal between the trees"
            fetchPriority="high" className="absolute inset-0 w-full h-full object-cover object-center"/>
          <figcaption className="absolute bottom-0 inset-x-0 flex items-end justify-between gap-4 bg-gradient-to-t from-black/90 to-transparent px-5 pt-14 pb-4 text-xs text-white sm:px-7">
            <a href="https://commons.wikimedia.org/wiki/File:Rideau_Canal_at_sunset_in_Ottawa.jpg" target="_blank"
              rel="noopener noreferrer" className="underline underline-offset-4">Rideau Canal · Hayden Soloviev</a>
            <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer" className="shrink-0 underline underline-offset-4">CC BY 4.0</a>
          </figcaption>
          <a href="https://glocalfoundation.ca" target="_blank" rel="noopener noreferrer"
            className="absolute top-4 right-4 bg-primary/90 rounded-lg px-3 py-2 text-xs text-white">
            CANConnect · GLOCAL Foundation
          </a>
        </figure>
      </div>
    </section>
  );
}
