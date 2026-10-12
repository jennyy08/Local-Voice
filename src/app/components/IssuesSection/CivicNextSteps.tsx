import { useState } from "react";
import { ArrowUpRight, BookOpen, ChevronRight } from 'lucide-react';
import { CIVIC_REVIEWED_DATE, getCivicGuide } from '../../../data/civicGuidance';

type Props = { category: string; status: string; onLearn: () => void };
export default function CivicNextSteps({ category, status, onLearn }: Props) {
  const guide = getCivicGuide(category);
  const [expanded, setExpanded] = useState(false);
  return <section aria-labelledby="civic-next-steps" className="mt-6 rounded-sm border border-accent/25 bg-accent/5 p-4 sm:p-5">
    <p className="flex items-center gap-2 text-xs font-semibold text-accent mb-2"><BookOpen size={15} aria-hidden="true" />Your voice, in action</p>
    <h3 id="civic-next-steps" className="font-display text-2xl tracking-tight">What can I do next?</h3>
    {status === 'Resolved' && <p className="mt-2 text-sm text-muted-foreground">This report is marked resolved on LocalVoice. If the problem returns, these resources can help you decide your next step.</p>}
    <p className="mt-3 text-sm font-semibold">Who can help?</p>
    <p className="mt-1 text-sm text-muted-foreground leading-relaxed">{guide.who}</p>
    <a href={guide.action.href} target="_blank" rel="noopener noreferrer" className="mt-4 flex items-center justify-between gap-3 rounded-sm bg-accent px-4 py-3 text-sm font-semibold text-accent-foreground hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
      {guide.action.label}<ArrowUpRight size={17} className="shrink-0" aria-hidden="true" /><span className="sr-only"> (opens Ottawa.ca in a new tab)</span>
    </a>
    <p className="mt-2 text-xs text-muted-foreground leading-relaxed">Opens Ottawa.ca. Your LocalVoice post is not sent to the City.</p>
    {guide.extra && <a href={guide.extra.href} target="_blank" rel="noopener noreferrer" className="mt-3 flex items-start gap-2 text-sm text-accent underline underline-offset-4">{guide.extra.label}<ArrowUpRight size={15} className="shrink-0 mt-0.5" aria-hidden="true" /><span className="sr-only"> (opens Ottawa.ca in a new tab)</span></a>}
    <div className="mt-4 border-t border-accent/20 pt-3">
      <button type="button" aria-expanded={expanded} aria-controls="civic-guide-details" onClick={() => setExpanded(value => !value)} className="flex w-full items-center justify-between gap-2 py-1 text-left text-sm font-semibold">Prepare your request & learn how it works<ChevronRight size={16} aria-hidden="true" className={`shrink-0 transition-transform ${expanded ? 'rotate-90' : ''}`} /></button>
      <div id="civic-guide-details" hidden={!expanded} className="pt-4 space-y-4">
        <div><h4 className="text-sm font-semibold">Useful details to include</h4>
          <ul className="mt-2 list-disc pl-5 space-y-2 text-sm text-muted-foreground leading-relaxed">{guide.prepare.map(item => <li key={item}>{item}</li>)}</ul>
        </div>
        <div><h4 className="text-sm font-semibold">How participation works</h4><p className="mt-2 text-sm text-muted-foreground leading-relaxed">{guide.lesson}</p></div>
        <p className="text-xs text-muted-foreground">Official resources: City of Ottawa · Links checked {CIVIC_REVIEWED_DATE}. Preparation tips are LocalVoice guidance, not a list of City requirements.</p>
      </div>
    </div>
    <button type="button" onClick={onLearn} className="mt-4 text-sm text-accent font-semibold underline underline-offset-4">Learn what happens after you report →</button>
  </section>;
}
