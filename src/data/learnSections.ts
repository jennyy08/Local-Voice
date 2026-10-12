import { OTTAWA_REPORT_LINK, type CivicLink } from './civicGuidance';

type LearnSection = {
  id: string; label: string; heading: string; body: string[];
  stat: string; statLabel: string; sources?: CivicLink[];
};
export const LEARN_SECTIONS: LearnSection[] = [
  {
    id: "levels",
    label: "Levels of Gov",
    heading: "Three Levels, One Country",
    body: [
      "Canada has three levels of government, and each handles different parts of your daily life. The federal government (in Ottawa) manages national matters like defence, immigration, citizenship, currency, criminal law, and postal service. It's led by the Prime Minister — currently Mark Carney — and your local Member of Parliament (MP) represents your riding in the House of Commons.",
      "The provincial government of Ontario, based at Queen's Park in Toronto, runs health care, education, highways, and — importantly — creates the rules that municipalities operate under. It's led by the Premier (currently Doug Ford), and your Member of Provincial Parliament (MPP) represents your riding in the Legislative Assembly.",
      "The municipal government — the City of Ottawa — delivers the services closest to home: roads, water, garbage and recycling, transit, parks, snow clearing, and bylaws. Cities in Ontario get their powers from the province through the Municipal Act, 2001. When something's wrong on your street, this is almost always the level to contact.",
    ],
    stat: "3",
    statLabel: "levels of government — federal, provincial, and municipal",
  },
  {
    id: "council",
    label: "City Council",
    heading: "Who Makes Decisions at City Hall?",
    body: [
      "Ottawa City Council is made up of the Mayor and 24 City Councillors — one elected per ward. The Mayor (currently Mark Sutcliffe) is elected city-wide, while each Councillor represents a single ward. Council debates and votes on city policy, budgets, bylaws, and development applications.",
      "Your Councillor is your most direct line to city government. They sit on committees, raise ward-specific issues, and can escalate urgent concerns on your behalf. Unlike federal or provincial politics, your city councillor lives and works in your neighbourhood.",
      "Councillors and the Mayor serve four-year terms. The current term of Council runs from November 2022 to November 2026, with elections held using a first-past-the-post system.",
    ],
    stat: "24",
    statLabel: "wards in Ottawa, each with one elected City Councillor",
  },
  {
    id: "report",
    label: "After You Report",
    heading: "What Happens to Your Report?",
    body: [
      "Posting on LocalVoice shares an issue with neighbours. It does not create a City of Ottawa service request, notify a city department, or assign a crew. Follow your report to see updates published by LocalVoice admins; those updates are community information, not official city responses.",
      "To request a City service, choose the relevant option in Ottawa’s official reporting directory. Read that page’s instructions and submit through the City’s channel. Keep any confirmation or reference number the City gives you for follow-up. You do not need to post that number publicly on LocalVoice.",
      "Be clear about what you are asking for. Repairing an existing item and requesting a change to a street are different tasks. For example, Ottawa screens and prioritizes neighbourhood traffic-calming study requests made through 311; requests for temporary traffic calming can go to your ward councillor. A popular LocalVoice post does not guarantee approval or determine the City’s work schedule.",
    ],
    sources: [OTTAWA_REPORT_LINK, {
      label: "Ottawa’s traffic-calming process",
      href: "https://ottawa.ca/en/parking-roads-and-travel/traffic-services/traffic-calming/frequently-asked-questions",
    }],
    stat: "311",
    statLabel: "the number to call for all non-emergency city services",
  },
  {
    id: "budget",
    label: "City Budget",
    heading: "Where Does Your Tax Dollar Go?",
    body: [
      "Ottawa's budget funds the services residents rely on every day. Large shares go to the Ottawa Police Service, OC Transpo public transit, affordable housing, and the ongoing maintenance of roads, water systems, and city facilities. For 2025, the Ottawa Police Service alone had a net operating budget of roughly $389 million.",
      "The budget is funded largely through property taxes. In the 2025 budget, the city-wide and police tax levies rose 2.9%, while the transit levy increased 8% to support OC Transpo. Council debates and approves the budget each year, usually in the late fall.",
      "Residents can participate in ward-level budget consultations, which are typically held in October and November before Council votes. It's a direct way to influence how your tax dollars are spent.",
    ],
    stat: "2.9%",
    statLabel: "city-wide property tax levy increase in the 2025 Ottawa budget",
  },
  {
    id: "participate",
    label: "Get Involved",
    heading: "Beyond Reporting — Real Participation",
    body: [
      "Residents can engage in Ottawa's civic life in many ways: attending public consultations on official plans and bylaws, delegating at a committee meeting, joining a community association, signing a petition, or even running for Council.",
      "Public delegations take as little as ten minutes. You register online, appear at City Hall or join virtually, and speak directly to Councillors before they vote. It's one of the most powerful — and most underused — forms of civic participation available to any Ottawa resident.",
      "Voting is the foundation. Municipal elections happen every four years (the next is in 2026), and turnout is often far lower than for federal or provincial elections — which means your vote carries real weight locally.",
    ],
    stat: "10 min",
    statLabel: "a typical public delegation at an Ottawa committee meeting",
  },
];
