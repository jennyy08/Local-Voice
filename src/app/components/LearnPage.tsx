import { useState } from "react";
import { ArrowLeft, ArrowUpRight, ArrowRight, BookOpen, Building2, MessageSquare, Phone, Wallet, ChevronDown, Lightbulb, CheckCircle2 } from "lucide-react";
import { LEARN_SECTIONS, LEARN_REVIEWED } from "../../data/learnSections";
import NavigationLink from "./NavigationLink";
import "../../styles/learn.css";

const icons = [Building2, Phone, MessageSquare, Wallet];
export default function LearnPage({ topicId, navigate }: { topicId: string | null; navigate: (href: string) => void }) {
  const topic = LEARN_SECTIONS.find(item => item.id === topicId) ?? LEARN_SECTIONS[0];
  const topicIndex = LEARN_SECTIONS.indexOf(topic);
  return <main id="learn" className="learn-page">
    <header className="learn-hero">
      <div className="learn-shell">
        <NavigationLink href="/" navigate={navigate} className="learn-back"><ArrowLeft size={16} /> Back to Local Voice</NavigationLink>
        <div className="learn-eyebrow"><BookOpen size={17} /> The Ottawa field guide</div>
        <h1 id="learn-heading" tabIndex={-1}>Your city.<br /><span>Your next move.</span></h1>
        <p>Understand your city and what you can do to change it. Start with one of these four practical guides.</p>
      </div>
    </header>
    <div className="learn-shell learn-layout">
      <nav aria-label="Learning topics" className="learn-navigation">
        <p className="learn-nav-label">Explore the guides</p>
        <div className="learn-topic-list">{LEARN_SECTIONS.map((item, index) => {
          const Icon = icons[index];
          return <NavigationLink key={item.id} href={`/learn?topic=${item.id}#guide`} navigate={navigate} aria-current={topic.id === item.id ? "page" : undefined} className="learn-topic">
            <span className="learn-topic-icon"><Icon size={20} /></span>
            <span><span className="learn-topic-number">Guide 0{index + 1}</span><strong>{item.label}</strong></span>
            <ArrowRight size={16} className="learn-topic-arrow" />
          </NavigationLink>;
        })}</div>
        <p className="learn-nav-note"><CheckCircle2 size={16} /> Based on official sources.<br />Made for everyday residents.</p>
      </nav>
      <div className="learn-reading">
        <article id="guide" aria-labelledby="guide-heading">
          <div className="learn-article-heading">
            <p className="learn-eyebrow">Guide 0{topicIndex + 1} <span>/</span> {topic.label}</p>
            <h2 id="guide-heading" tabIndex={-1}>{topic.question}</h2>
            <p className="learn-intro">{topic.intro}</p>
          </div>
          <div className="learn-takeaway"><Lightbulb size={22} /><div><strong>Remember this</strong><p>{topic.takeaway}</p></div></div>
          <div className="learn-concepts">{topic.concepts.map((concept, index) => <section key={concept.title} className="learn-concept">
            <span className="learn-step-number" aria-hidden="true">{index + 1}</span>
            <div><h3>{concept.title}</h3><p>{concept.text}</p></div>
          </section>)}</div>
          <Scenario key={topic.id} situation={topic.scenario.situation} answer={topic.scenario.answer} />
          <section className="learn-action">
            <div className="learn-section-heading"><ArrowUpRight size={22} /><h3>Ready to take the next step?</h3></div>
            <ol>{topic.steps.map((step, i) => <li key={step}><span>{i + 1}</span><p>{step}</p></li>)}</ol>
            <a href={topic.action.href} target="_blank" rel="noopener noreferrer" className="learn-action-link">{topic.action.label}<ArrowUpRight size={19} /><span className="sr-only"> (opens in a new tab)</span></a>
          </section>
        </article>
        <section className="learn-sources" aria-labelledby="sources-heading">
          <h2 id="sources-heading">Sources you can trust</h2><p className="learn-reviewed">Reviewed {LEARN_REVIEWED}</p>
          <ul>{topic.sources.map(source => <li key={source.href}><a href={source.href} target="_blank" rel="noopener noreferrer">{source.label}<ArrowUpRight size={16} /><span className="sr-only"> (opens in a new tab)</span></a></li>)}</ul>
          <p className="learn-disclaimer">An independent LocalVoice guide. Check the linked City pages for current deadlines and instructions. LocalVoice does not submit 311 requests or speak on behalf of the City of Ottawa.</p>
        </section>
      </div>
    </div>
  </main>;
}

function Scenario({ situation, answer }: { situation: string; answer: string }) {
  const [expanded, setExpanded] = useState(false);
  return <section className="learn-scenario">
    <p className="learn-eyebrow">Put it into practice</p>
    <h3>{situation}</h3>
    <button type="button" aria-expanded={expanded} aria-controls="scenario-answer" onClick={() => setExpanded(value => !value)}>{expanded ? "Hide the approach" : "What would you do?"}<ChevronDown size={18} className={expanded ? "rotate-180" : ""} /></button>
    <p id="scenario-answer" hidden={!expanded} className="learn-answer">{answer}</p>
  </section>;
}
