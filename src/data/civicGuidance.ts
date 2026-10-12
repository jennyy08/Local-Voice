export type CivicLink = { label: string; href: string };
export type CivicGuide = {
  who: string;
  action: CivicLink;
  prepare: string[];
  lesson: string;
  extra?: CivicLink;
};

export const CIVIC_REVIEWED_DATE = 'October 12, 2026';
export const OTTAWA_REPORT_LINK: CivicLink = {
  label: 'Explore Ottawa’s reporting options',
  href: 'https://ottawa.ca/en/3-1-1/report-or-request',
};
const roads = 'https://ottawa.ca/en/3-1-1/report-or-request/road-ditch-and-sidewalk-maintenance';
// Curated guidance, checked against the linked City pages. These links open
// official guidance; they never submit or forward a resident's report.
export const CIVIC_GUIDES: Record<string, CivicGuide> = {
  Roads: {
    who: 'Start with Ottawa’s road and sidewalk maintenance services for a repair. Requests to change how a street works follow a different process.',
    action: { label: 'Find a road or sidewalk reporting option', href: roads },
    prepare: ['The street, nearest intersection, and which side is affected.', 'What needs attention, when you noticed it, and a photo if safe to take.', 'Explain any difficulty crossing or using the sidewalk.'],
    lesson: 'A repair and a redesign are different requests. Ottawa accepts traffic-calming study requests through 311, then screens and prioritizes them. For temporary traffic calming, contact your ward councillor. Community support on LocalVoice does not determine the City’s queue.',
    extra: { label: 'How Ottawa considers traffic-calming requests', href: 'https://ottawa.ca/en/parking-roads-and-travel/traffic-services/traffic-calming/frequently-asked-questions' },
  },
  Lighting: {
    who: 'Ottawa lists street-lighting problems under road maintenance. Use its reporting options to find the right route for the affected light.',
    action: { label: 'Find a lighting reporting option', href: `${roads}/broken-damaged-or-missing` },
    prepare: ['The nearest address or intersection and the affected side of the street.', 'Whether the light is out, flickering, or physically damaged.', 'A pole identifier if visible from a safe location; do not approach damaged equipment.'],
    lesson: 'Describe whether an existing light needs repair or whether you want lighting added. Explaining the specific problem helps distinguish maintenance from a request for a new service.',
  },
  Waste: {
    who: 'Start with Ottawa’s garbage and waste reporting options. For litter or a bin in a park, use park maintenance instead.',
    action: { label: 'Find a waste reporting option', href: 'https://ottawa.ca/en/3-1-1/report-or-request/garbage-recycling-and-organic-waste' },
    prepare: ['Say whether it is missed collection, dumped waste, litter, or a full public bin.', 'Give the address or nearest landmark and when you noticed it.', 'For a park bin, name the park and the nearest entrance or path.'],
    lesson: 'The location matters as much as the category. A missed household collection and litter in a park use different reporting options, even though both involve waste.',
    extra: { label: 'For litter or bins in a park', href: 'https://ottawa.ca/en/3-1-1/report-or-request/park-maintenance' },
  },
  Parks: {
    who: 'Ottawa’s park-maintenance reporting options cover litter and broken, damaged, or missing park items.',
    action: { label: 'Find a park-maintenance reporting option', href: 'https://ottawa.ca/en/3-1-1/report-or-request/park-maintenance' },
    prepare: ['The park name and the closest entrance or landmark.', 'Which item or area is affected and what is wrong.', 'Whether the problem makes a path or facility difficult to use.'],
    lesson: 'Be clear whether you are asking to repair something already in the park or proposing a new amenity. Those are different requests; the City’s maintenance page is a starting point for repairs.',
  },
  Graffiti: {
    who: 'Start with Ottawa’s property-damage reporting options to find the graffiti route appropriate to the location.',
    action: { label: 'Find a graffiti reporting option', href: 'https://ottawa.ca/en/3-1-1/report-or-request/property-damage-or-maintenance-issues' },
    prepare: ['The address or closest landmark.', 'What surface is affected, such as a wall, sign, or utility box.', 'Whether you know who owns the surface; say if you are unsure.'],
    lesson: 'Ownership is useful context. Describe the surface and location rather than assuming every marked object belongs to the City. Follow the official page’s instructions for that type of property.',
  },
  'Snow & Ice': {
    who: 'Ottawa has specific reporting options for snow and ice on roads and sidewalks.',
    action: { label: 'Find a snow or ice reporting option', href: `${roads}/report-issue-snow-or-ice` },
    prepare: ['The street or path and the affected section.', 'Whether the concern is ice, an uncleared route, or a high snowbank.', 'When you observed it and whether it prevents someone from using the route.'],
    lesson: 'Describe the condition and its impact, not just that it snowed. Check the City’s current reporting instructions before filing; LocalVoice cannot confirm a crew assignment or clearing time.',
  },
};
const fallback: CivicGuide = {
  who: 'Ottawa’s 311 reporting directory can help you identify the right service.',
  action: OTTAWA_REPORT_LINK,
  prepare: ['The exact location or a nearby landmark.', 'What happened and when you noticed it.', 'How it affects people using the area.'],
  lesson: 'A community post makes a problem visible. An official service request is a separate step. Keep any reference number the City gives you so you can follow up.',
};
export function getCivicGuide(category: string): CivicGuide {
  return Object.hasOwn(CIVIC_GUIDES, category) ? CIVIC_GUIDES[category] : fallback;
}
