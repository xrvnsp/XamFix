export interface Grant {
  id: string;
  agency: string;
  name: string;
  amount: string;
  lakhs?: [number, number];
  usd?: number;
  profile: string[];
  eligibility: string;
  topics: string[];
  ideas: string[];
  opens?: string;
  due?: string;
  cutoff?: string;
  zone?: 'EST';
  links: Record<string, string>;
}
const icmr = 'https://www.icmr.gov.in/icmrobject/uploads/Call/';
const window2027 = {
  agency: 'ICMR',
  opens: '2026-11-20',
  due: '2027-01-20',
  cutoff: '17:00',
};
const portal = { 'ICMR ePMS': 'https://epms.icmr.org.in' };
export const grants: Grant[] = [
  {
    ...window2027,
    id: 'icmr-anveshan-small',
    name: 'ANVESHAN Small Extramural Grant',
    amount: 'Up to ₹2 crore*',
    lakhs: [0, 200],
    profile: ['Biomedical faculty'],
    eligibility:
      'Biomedical faculty pursuing clinical, preventive or translational research.',
    topics: [
      'Oral oncology',
      'Public health',
      'AI',
      'Dental materials',
      'Medical devices',
      'Clinical research',
    ],
    ideas: [
      'Oral cancer screening and early diagnosis',
      'Oral health and systemic diseases',
      'Antimicrobial resistance',
      'Preventive dentistry and community oral health',
      'AI-based diagnostic tools',
      'Dental materials and biomedical devices',
      'Clinical trials and translational research',
    ],
    links: {
      'Official call': icmr + '1793963029_1_smallanveshangrants2027.pdf',
      ...portal,
    },
  },
  {
    ...window2027,
    id: 'icmr-follow-on',
    name: 'Follow-on ANVESHAN',
    amount: '₹10 lakh–2 crore*',
    lakhs: [10, 200],
    profile: ['Previous investigators'],
    eligibility:
      'Investigators extending previous research. Check prior-project conditions in the call.',
    topics: ['Biomedical research'],
    ideas: [],
    links: {
      'Official call':
        icmr + '1793962863_2_smallanveshanfollowongrants2027.pdf',
      ...portal,
    },
  },
  {
    ...window2027,
    id: 'icmr-nischayak',
    name: 'NISCHAYAK ANVESHAN Intermediate / Follow-on',
    amount: '₹2–8 crore*',
    lakhs: [200, 800],
    profile: ['Research teams', 'Previous investigators'],
    eligibility:
      'Teams with substantial biomedical proposals. The follow-on track requires relevant previous work.',
    topics: ['Biomedical research'],
    ideas: [],
    links: {
      'Intermediate call':
        icmr + '1793962811_3_intermediatenischayakanveshangrants2027.pdf',
      'Follow-on call':
        icmr +
        '1793962653_4_intermediatenischayakanveshanfollowongrants2027.pdf',
      ...portal,
    },
  },
  {
    id: 'iadr-education',
    agency: 'IADR',
    name: 'Education Research Group Grant',
    amount: 'US$2,500',
    usd: 2500,
    profile: ['Association members'],
    eligibility:
      'Eligible IADR Education Research Group members conducting dental education research.',
    topics: ['Dental education'],
    ideas: [],
    opens: '2026-08-31',
    due: '2026-12-31',
    cutoff: '23:59',
    zone: 'EST',
    links: {
      'Call and application':
        'https://www.iadr.org/membership/awards/sgnawards/iadr-education-research-group-grant',
    },
  },
  {
    id: 'catch-2',
    agency: 'IndiaAI–NCG',
    name: 'Cancer AI & Technology Challenge (CATCH 2.0)',
    amount: 'Up to ₹50 lakh',
    lakhs: [0, 50],
    profile: ['Organisations'],
    eligibility:
      'Eligible Indian-registered organisations developing AI solutions for cancer care at TRL 5 or higher, including head and neck/oral cancer (Track B1). Individuals and unregistered teams are ineligible. IndiaAI extended the deadline to 15 January 2027; check AIKosh for the current call and full requirements.',
    topics: ['AI', 'Oncology'],
    ideas: [],
    opens: '2026-12-01',
    due: '2027-01-15',
    cutoff: '23:59',
    links: {
      'AIKosh — current call and application':
        'https://aikosh.indiaai.gov.in/home/competitions/details/d4e8d5dc-e19a-4ebc-a3d7-23082e5ca532',
      'PIB announcement (original call)':
        'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2344747&lang=1&reg=48',
    },
  },
  {
    id: 'anrf-ai',
    agency: 'ANRF',
    name: 'AI for Science and Engineering',
    amount: 'Call-specific',
    profile: ['Research teams'],
    eligibility:
      'Multidisciplinary teams conducting AI-driven research aligned with the call. Consider collaboration across dental, medical and engineering institutions.',
    topics: ['AI', 'Dental materials', 'Digital dentistry'],
    ideas: [
      'Automated cephalometric analysis',
      'AI-assisted histopathology',
      'Machine learning for oral disease prediction',
      'AI-assisted biomaterial development',
    ],
    due: '2026-12-21',
    links: { 'Programme details': 'https://anrfonline.in/ANRF/aise_anrf' },
  },
  {
    id: 'anrf-pm-early-career',
    agency: 'ANRF',
    name: 'PM Early Career Research Grant',
    amount: '₹60 lakh + overheads',
    lakhs: [60, 60],
    profile: ['Early-career faculty'],
    eligibility:
      'Regular MDS, MD, MS, PhD or other eligible faculty, generally within two years of joining. Age ≤42 subject to relaxation. Check prior grant restrictions.',
    topics: [
      'Dental materials',
      'Orthodontics',
      'AI',
      'Regenerative dentistry',
      'Digital dentistry',
      'Medical devices',
    ],
    ideas: [
      'Dental biomaterials',
      'Orthodontic biomechanics',
      'AI-based dental diagnostics',
      'Tissue engineering and regenerative dentistry',
      'Digital dentistry',
      'Innovative dental appliances',
    ],
    due: '2026-12-02',
    links: { 'Programme details': 'https://www.anrfonline.in/ANRF/ecrg_anrf' },
  },
  {
    id: 'icmr-first-in-world',
    agency: 'ICMR',
    name: 'First in World Challenge',
    amount: 'Up to ₹1 / 4 / 8 crore by stage',
    lakhs: [0, 800],
    profile: ['Researchers', 'Institutions'],
    eligibility:
      'Eligible researchers and institutions proposing breakthrough biomedical innovations.',
    topics: ['Dental materials', 'Medical devices', 'Biomedical research'],
    ideas: [
      'Globally novel dental materials',
      'Diagnostic technologies',
      'Therapeutic devices',
      'Breakthrough treatment approaches',
    ],
    opens: '2026-10-07',
    due: '2026-11-30',
    cutoff: '17:30',
    links: { 'Official call': icmr + '1790846907_call_fiw_2026.pdf' },
  },
];
