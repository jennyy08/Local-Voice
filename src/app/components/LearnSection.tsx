import { ArrowUpRight } from "lucide-react";
import { LEARN_SECTIONS } from "../../data/learnSections";
import NavigationLink from "./NavigationLink";

export default function LearnSection({ navigate }: { navigate: (href: string) => void }) {
  return <section id="learn" className="bg-secondary py-20 px-4 sm:px-6 border-y border-border">
    <div className="max-w-6xl mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-6 mb-9">
        <div><p className="font-mono text-xs text-accent tracking-widest uppercase">Civic literacy · Ottawa</p>
          <h2 className="font-display text-4xl sm:text-5xl mt-3">Know your city. Find your voice.</h2>
          <p className="text-muted-foreground mt-4 max-w-xl">Short, practical guides to the decisions and services that shape your neighbourhood.</p>
        </div>
        <NavigationLink href="/learn" navigate={navigate} className="inline-flex items-center gap-2 border-b border-accent py-3 text-sm font-semibold">Explore Learn <ArrowUpRight size={17} /></NavigationLink>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">{LEARN_SECTIONS.map((topic, i) =>
        <NavigationLink key={topic.id} href={`/learn?topic=${topic.id}`} navigate={navigate} className="group p-5 border border-border bg-card hover:border-accent transition-colors">
          <span className="font-mono text-xs text-accent">0{i + 1} / {topic.label}</span>
          <h3 className="font-display text-xl mt-4 mb-5">{topic.question}</h3>
          <ArrowUpRight size={18} className="text-muted-foreground group-hover:text-accent" />
        </NavigationLink>
      )}</div>
    </div>
  </section>;
}
