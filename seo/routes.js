// Search-engine details for every address on the site: the title and description shown in
// search results, and the structured business / property data search engines read.
// Used by vite.config.js at build time. Edit the wording here, not in the built files.

export const SITE = 'https://www.cecilim.com';

const AGENT_ID = `${SITE}/#agent`;
const WEBSITE_ID = `${SITE}/#website`;

// Must stay identical to _slug() in index.html.
export function slugify(name) {
  return String(name)
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z]+;/g, ' ')
    .toLowerCase()
    .replace(/^\s*the\s+/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const ENTITIES = { '&rsquo;': '’', '&lsquo;': '‘', '&amp;': '&', '&middot;': '·', '&ndash;': '–', '&mdash;': '—', '&nbsp;': ' ' };
export function plain(html) {
  return String(html ?? '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z]+;/g, (m) => ENTITIES[m] ?? ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function clip(text, max) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:–—-]+$/, '') + '…';
}

// The fixed pages. `page` is the id the site's own navigation uses.
const PAGES = [
  {
    page: 'home',
    path: '/',
    crumb: 'Home',
    title: 'Ceci Lim | KLCC Luxury Property Agent, Kuala Lumpur',
    description:
      'Ceci Lim, Group Leader at PropNex Realty KLCC. 13 years advising buyers, sellers and investors on luxury condos and branded residences in KLCC, Kuala Lumpur.',
  },
  {
    page: 'properties',
    path: '/properties',
    crumb: 'Properties',
    title: 'KLCC Luxury Condos & Branded Residences | Ceci Lim',
    description:
      'Signature projects in KLCC, Bukit Bintang, TRX, Bukit Tunku and Damansara Heights: Four Seasons, Ritz-Carlton and Pavilion residences in Kuala Lumpur.',
  },
  {
    page: 'partners',
    path: '/partners',
    crumb: 'Partners',
    title: 'Partner with Ceci Lim | KL Property Investors & Developers',
    description:
      'Work with Ceci Lim on Kuala Lumpur luxury property: investor advisory and developer project marketing, trusted by clients in Malaysia, Singapore and China.',
  },
  {
    page: 'join',
    path: '/join-us',
    crumb: 'Join Us',
    title: 'Join Ceci Lim’s Team | Real Estate Careers, PropNex KLCC',
    description:
      'Build a career in Kuala Lumpur luxury real estate with Ceci Lim’s team at PropNex Realty KLCC. Meet the team, hear Ceci’s story and get in touch.',
  },
  {
    page: 'enquire',
    path: '/contact',
    crumb: 'Contact',
    title: 'Contact Ceci Lim | KLCC Property Agent, Kuala Lumpur',
    description:
      'Speak to Ceci Lim about buying, selling, renting or investing in KLCC luxury property. WhatsApp or call +6012-302 3448, or send an enquiry online.',
  },
];

function breadcrumb(items) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, path], i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name,
      item: SITE + (path === '/' ? '/' : path),
    })),
  };
}

function agentNode(listings) {
  const areas = ['Kuala Lumpur', 'KLCC', ...new Set(listings.map((l) => l.neighborhood))];
  return {
    '@type': 'RealEstateAgent',
    '@id': AGENT_ID,
    name: 'Ceci Lim',
    alternateName: ['Ceci Lim Chin Chyee', 'Ceci Lim PropNex', 'Ceci Lim Realty'],
    description:
      'Group Leader at PropNex Realty KLCC with 13 years advising buyers, sellers, investors and developers on luxury property in KLCC and Kuala Lumpur.',
    url: SITE + '/',
    image: `${SITE}/ceci_opt.jpg`,
    logo: `${SITE}/icon-192.png`,
    telephone: '+60123023448',
    email: 'cecilim@homeklcc.com',
    address: { '@type': 'PostalAddress', addressLocality: 'Kuala Lumpur', addressRegion: 'Wilayah Persekutuan Kuala Lumpur', addressCountry: 'MY' },
    areaServed: [...new Set(areas)].map((name) => ({ '@type': 'Place', name: name === 'Kuala Lumpur' ? name : `${name}, Kuala Lumpur` })),
    knowsAbout: [
      'KLCC luxury property',
      'Branded residences in Kuala Lumpur',
      'Luxury condominiums for sale in KLCC',
      'Property investment in Malaysia',
      'Sub-sale, rental and leasing',
      'New launch project marketing',
    ],
    award: [
      'State REN of the Year, Kuala Lumpur — National Real Estate Awards 2026',
      'Million Dollar Achiever — Malaysian Institute of Estate Agents',
    ],
    parentOrganization: { '@type': 'Organization', name: 'PropNex Realty Sdn. Bhd.' },
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'sales',
      telephone: '+60123023448',
      areaServed: 'MY',
    },
    sameAs: ['https://www.facebook.com/ceci.lim.3', 'https://www.instagram.com/ceci_ccl'],
  };
}

function websiteNode() {
  return {
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    url: SITE + '/',
    name: 'Ceci Lim',
    alternateName: 'Ceci Lim — KLCC Luxury Property',
    inLanguage: 'en-MY',
    publisher: { '@id': AGENT_ID },
  };
}

// "<Project> | <Area>, Kuala Lumpur | Ceci Lim", dropping parts that do not fit in a search result.
function listingTitle(name, area) {
  const place = /kuala lumpur/i.test(name) ? area : `${area}, Kuala Lumpur`;
  const full = `${name} | ${place} | Ceci Lim`;
  if (full.length <= 62) return full;
  const short = `${name} | ${place}`;
  return short.length <= 62 ? short : clip(short, 62);
}

function listingRoute(l, listings) {
  const name = plain(l.name);
  const path = `/properties/${slugify(l.name)}`;
  const description = plain((l.description || []).join(' '));
  const images = [l.heroImg, l.thumb2, l.thumb3, ...(l.gallery || [])].filter(Boolean).map((p) => SITE + p);
  const facts = [
    ['Tenure', l.tenure],
    ['Developer', l.developer],
    ['Completion', l.completion],
    ['Total units', l.totalUnits],
    ['Built-up (sq ft)', l.sqftRange],
    ['Bedrooms', l.bedroomsRange],
    ['Bathrooms', l.bathroomsRange],
  ].filter(([, v]) => v);
  const kind = /villa/i.test(l.badge + ' ' + l.name) ? 'villas' : 'residences';
  return {
    page: 'listing',
    id: l.id,
    path,
    crumb: name,
    title: listingTitle(name, l.neighborhood),
    description: clip(
      `${name}, ${l.neighborhood}${/kuala lumpur/i.test(name) ? '' : ', Kuala Lumpur'}: ${plain(l.tenure).split(' ')[0].toLowerCase()} ${kind} by ${plain(l.developer).replace(/\s*\(.*\)$/, '')}, ${plain(l.sqftRange)} sq ft. Pricing and viewings with Ceci Lim.`,
      170,
    ),
    image: SITE + l.heroImg,
    imageAlt: name,
    listing: l,
    graph: [
      websiteNode(),
      agentNode(listings),
      {
        '@type': ['RealEstateListing', 'WebPage'],
        '@id': `${SITE}${path}#page`,
        url: SITE + path,
        name: `${name}, ${l.neighborhood}, Kuala Lumpur`,
        description,
        inLanguage: 'en-MY',
        isPartOf: { '@id': WEBSITE_ID },
        primaryImageOfPage: SITE + l.heroImg,
        image: images,
        provider: { '@id': AGENT_ID },
        mainEntity: {
          '@type': 'Residence',
          name,
          description,
          image: images,
          address: { '@type': 'PostalAddress', streetAddress: plain(l.address), addressLocality: 'Kuala Lumpur', addressCountry: 'MY' },
          amenityFeature: (l.features || []).map((f) => ({ '@type': 'LocationFeatureSpecification', name: plain(f), value: true })),
          additionalProperty: facts.map(([n, v]) => ({ '@type': 'PropertyValue', name: n, value: plain(v) })),
        },
      },
      breadcrumb([['Home', '/'], ['Properties', '/properties'], [name, path]]),
    ],
  };
}

export function buildRoutes(listings) {
  const listingRoutes = listings.map((l) => listingRoute(l, listings));
  const pages = PAGES.map((p) => {
    const graph = [websiteNode(), agentNode(listings)];
    graph.push({
      '@type': p.page === 'enquire' ? 'ContactPage' : p.page === 'properties' ? 'CollectionPage' : 'WebPage',
      '@id': `${SITE}${p.path === '/' ? '/' : p.path}#page`,
      url: SITE + (p.path === '/' ? '/' : p.path),
      name: p.title,
      description: p.description,
      inLanguage: 'en-MY',
      isPartOf: { '@id': WEBSITE_ID },
      about: { '@id': AGENT_ID },
    });
    if (p.page === 'home' || p.page === 'properties') {
      graph.push({
        '@type': 'ItemList',
        name: 'Signature projects in Kuala Lumpur',
        itemListElement: listingRoutes.map((r, i) => ({ '@type': 'ListItem', position: i + 1, name: r.crumb, url: SITE + r.path })),
      });
    }
    if (p.page !== 'home') graph.push(breadcrumb([['Home', '/'], [p.crumb, p.path]]));
    return { ...p, image: `${SITE}/ceci_opt.jpg`, imageAlt: 'Ceci Lim, Group Leader at PropNex Realty KLCC', graph };
  });
  return [...pages, ...listingRoutes];
}
