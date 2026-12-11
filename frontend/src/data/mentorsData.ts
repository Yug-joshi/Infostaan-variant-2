export interface Mentor {
  id: string;
  name: string;
  role: string;
  area: string;
  company: string;
  experience: string;
  price30: number;
  price60: number;
  avatar: string;
  desc: string;
  about: string;
  highlights: string[];
  availableSlots: string[];
  online: boolean;
}

export const MENTORS_DATA: Mentor[] = [
  {
    id: 'm1',
    name: 'Adv. Devang Manjrekar',
    role: 'Practising Advocate',
    area: 'Law & Litigation',
    company: 'Mumbai High Court & Courts',
    experience: 'Practising Advocate',
    price30: 499,
    price60: 699,
    avatar: '/Adv.png',
    desc: 'Mumbai-based advocate offering guidance on law, litigation, arbitration, and legal careers.',
    about: 'Adv. Devang Manjrekar is a Mumbai-based practising advocate. His practice encompasses Civil and Criminal Litigation, Corporate and Commercial Laws, Arbitration, Banking and Financial Disputes, and Real Estate Laws. He regularly represents clients before the Bombay High Court, various Tribunals, and subordinate courts.',
    highlights: [
      'Law Career and Litigation Pathways',
      'Civil and Criminal Litigation Guidance',
      'Corporate, Commercial and Arbitration Matters',
      'Internships and Court Practice Preparation',
    ],
    availableSlots: [
      'Weekdays 08:00 PM - 30 min',
      'Weekdays 08:00 PM - 60 min',
      'Weekends 02:00 PM - 30 min',
      'Weekends 02:00 PM - 60 min',
    ],
    online: true,
  },
 
  {
  id: 'm7',
  name: 'Riddhi Mistry',
  role: 'Study Abroad Mentor',
  area: 'Study Abroad Guidance',
  company: 'Study Abroad Industry',
  experience: '8+ Years',
  price30: 499,
  price60: 699,
  avatar: '/image.png',

  desc: 'With 8+ years of experience in the study abroad industry, Riddhi Mistry helps students choose the right courses and universities and make informed decisions.',

  about: 'With 8+ years of experience in the study abroad industry, Riddhi Mistry helps students choose the right courses and universities, understand admission processes, and make informed decisions based on their academic goals, career aspirations, and budget.',
  highlights: [
    'Study Abroad Course Selection',
    'University Selection Guidance',
    'Admission Process Guidance',
    'Academic and Career Planning',
    'Budget-Based Study Abroad Decisions',
  ],
  availableSlots: [
    'Monday - Saturday 08:00 PM - 30 min',
    'Monday - Saturday 08:00 PM - 60 min',
    'Sunday 05:00 PM - 30 min',
    'Sunday 05:00 PM - 60 min',
  ],
  online: true,
},
];
