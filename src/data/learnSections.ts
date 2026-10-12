export const CIVIC_SOURCES = {
  government: { label: "Government of Canada · Who does what", href: "https://www.canada.ca/en/immigration-refugees-citizenship/services/settle-canada/government.html" },
  ward: { label: "Ottawa · Find your ward and councillor", href: "https://ottawa.ca/en/city-hall/council-committees-and-boards/how-city-government-works/find-your-ward-and-councillor" },
  report: { label: "Ottawa · Report or request a service", href: "https://ottawa.ca/en/3-1-1/report-or-request" },
  track: { label: "Ottawa · Track your service request", href: "https://ottawa.ca/en/3-1-1/track-your-service-request" },
  participate: { label: "Ottawa · Participate in Council and committee proceedings", href: "https://ottawa.ca/en/city-hall/council-committees-and-boards/get-involved-local-government/how-participate-council-and-committee-proceedings" },
  engage: { label: "Engage Ottawa · Explore consultations", href: "https://engage.ottawa.ca/" },
  budget: { label: "Ottawa · Budget basics", href: "https://ottawa.ca/en/city-hall/budget-finance-and-corporate-planning/understanding-your-city-budget/budget-basics" },
  budgetGuide: { label: "Ottawa · 2026 draft budget guide (PDF, pp. 16–17)", href: "https://documents.ottawa.ca/sites/default/files/FINAL%202026%20Budget%20Magazine%20English.pdf" },
  currentBudget: { label: "Ottawa · Budget documents and consultations", href: "https://ottawa.ca/en/city-hall/budget-finance-and-corporate-planning" },
};

type Source = { label: string; href: string };
export type LearnTopic = {
  id: string; label: string; question: string; intro: string;
  takeaway: string; concepts: { title: string; text: string }[];
  scenario: { situation: string; answer: string };
  steps: string[]; action: Source; sources: Source[];
};

// Editorial review date, not the date the source pages were published.
export const LEARN_REVIEWED = "October 12, 2026";
export const LEARN_SECTIONS: LearnTopic[] = [
  {
    id: "levels", label: "Who does what", question: "Who can actually help?",
    intro: "Start with the right level of government. Being in Ottawa doesn’t make every local problem a federal one.",
    takeaway: "Match your issue to the service before choosing whom to contact.",
    concepts: [
      { title: "City of Ottawa", text: "Municipal services include local roads, parks, public transit, libraries and water systems. Start with the City for everyday neighbourhood services." },
      { title: "Province of Ontario", text: "Education, health care and road regulations are provincial responsibilities. Your provincial representative is an MPP." },
      { title: "Government of Canada", text: "National matters include employment insurance, banking and national defence. Your federal representative is an MP." },
    ],
    scenario: { situation: "There’s a pothole on a City street near your home. Should you write to your MP?", answer: "Start with Ottawa’s service request directory. For an ongoing neighbourhood concern, use the ward finder to contact your councillor. Check ownership when a road or property belongs to another authority." },
    steps: ["Name the service or place involved.", "Check the responsible government’s official service directory.", "For a local concern, find your ward and councillor using Ottawa’s address lookup."],
    action: CIVIC_SOURCES.ward,
    sources: [CIVIC_SOURCES.government, CIVIC_SOURCES.ward, CIVIC_SOURCES.report],
  },
  {
    id: "report", label: "Using 311", question: "Something needs fixing. Now what?",
    intro: "Turn a neighbourhood observation into an official service request—and keep the community in the loop.",
    takeaway: "A LocalVoice post and a City service request are two separate things.",
    concepts: [
      { title: "Tell the City", text: "Ottawa’s report directory covers issues such as potholes, waste collection and park maintenance. Choose the matching service, or call 3-1-1 for help finding it." },
      { title: "Keep the reference", text: "Ottawa’s tracking page uses your service request number and email address. Save the confirmation from your submission." },
      { title: "Keep neighbours informed", text: "LocalVoice helps residents share and follow community reports. Posting here does not send a request to 311, and our timelines are not official City responses." },
    ],
    scenario: { situation: "You’ve posted a broken park bench on LocalVoice. Has the City received a repair request?", answer: "Not yet. Open Ottawa’s report directory and use the appropriate park maintenance service. You can then follow your LocalVoice report for community updates." },
    steps: ["Note the precise location, what is damaged and when you noticed it. Add a photo if the official form allows one.", "Open the City’s directory and follow the instructions for that issue type.", "Save your request number and use the City’s tracking page for official follow-up. Keep private contact details out of public posts."],
    action: CIVIC_SOURCES.report,
    sources: [CIVIC_SOURCES.report, CIVIC_SOURCES.track],
  },
  {
    id: "participate", label: "Have your say", question: "How do I influence a decision?",
    intro: "You can contribute before a decision is made. Find the project or agenda item, then choose a way to participate.",
    takeaway: "Residents can speak at committee meetings; public delegations are not permitted at full City Council meetings.",
    concepts: [
      { title: "Join a consultation", text: "Explore Engage Ottawa for projects such as parks, mobility and zoning. Check the project’s participation options and closing dates." },
      { title: "Write a comment", text: "Send comments on an agenda item to its meeting coordinator. The usual deadline is 4 pm on the previous business day; check the agenda for exceptions." },
      { title: "Speak to a committee", text: "Register with the coordinator listed on the agenda. Delegations have up to five minutes, in person or remotely. Email registration normally closes one hour before the meeting; phone registration closes at 4 pm the previous business day." },
    ],
    scenario: { situation: "A proposed park redesign affects how you get around. What could you contribute?", answer: "Describe the route you use, the barrier you expect and one specific change you want considered. Check Engage Ottawa for the project and its current feedback opportunities." },
    steps: ["Find the relevant project or meeting agenda.", "Explain your experience and the specific change you want.", "Check the coordinator’s instructions and deadline. Written submissions, including your name but not personal contact details, become part of the public record."],
    action: CIVIC_SOURCES.engage,
    sources: [CIVIC_SOURCES.participate, CIVIC_SOURCES.engage],
  },
  {
    id: "budget", label: "Follow the budget", question: "How does an idea get funded?",
    intro: "A City budget connects priorities to money. Understanding two types of spending helps you ask better questions.",
    takeaway: "Building a facility and running it are different costs. A good proposal considers both.",
    concepts: [
      { title: "Operating: keep things running", text: "Day-to-day costs include staff, utilities, supplies and maintenance. Think of the people and equipment needed to deliver a service throughout the year." },
      { title: "Capital: build and renew", text: "Capital spending invests in assets such as roads, buildings, vehicles and equipment. A new facility or major upgrade belongs in this conversation." },
      { title: "From draft to decision", text: "Standing committees review the draft budgets for services in their areas and recommend changes. Council considers the recommendations before adopting the final budget." },
    ],
    scenario: { situation: "Your neighbourhood wants a new recreation facility. Is the construction price the whole cost?", answer: "No. Construction is a capital investment; staffing, utilities and ongoing upkeep require operating funding. Ask how both would be paid for." },
    steps: ["Find the relevant service or project in the City’s budget documents.", "Check whether the document is a draft or an adopted budget.", "Follow the current budget page for participation opportunities and deadlines; make your request specific about the service and community benefit."],
    action: CIVIC_SOURCES.currentBudget,
    sources: [CIVIC_SOURCES.budget, CIVIC_SOURCES.budgetGuide, CIVIC_SOURCES.currentBudget],
  },
];
