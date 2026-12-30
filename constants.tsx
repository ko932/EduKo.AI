import React from 'react';
import { 
  Home, Brain, Wrench, Compass, 
  Shield, FileText, MessageCircle, Headphones, HelpCircle,
  BookOpen, Calculator, Beaker, Zap, Users, Code, Activity,
  Trophy, GraduationCap, Layers, Monitor, Clock, Calendar, Video, Archive, ArrowUpCircle, Languages, History as HistoryIcon
} from 'lucide-react';
import { AppView, ToolItem, TutorConfig, ExamFormInfo, ExamDetail, SampleVideo } from './types';

export const NAV_ITEMS = [
  { id: AppView.HOME, label: 'Home', icon: <Home size={20} /> },
  { id: AppView.KO_AI, label: 'Ko AI', icon: <Brain size={20} /> },
  { id: AppView.PYQ_ARCHIVE, label: 'Past Papers', icon: <Archive size={20} /> },
  { id: AppView.VIDEO_LECTURE, label: 'AI Video Studio', icon: <Video size={20} /> },
  { id: AppView.FLASHCARDS, label: 'Flashcards', icon: <Layers size={20} /> },
  { id: AppView.STUDY_BATTLE, label: 'Study Room', icon: <Users size={20} /> },
  { id: AppView.MOCK_EXAMS, label: 'Practice Exams', icon: <GraduationCap size={20} /> },
  { id: AppView.LEADERBOARD, label: 'Leaderboard', icon: <Trophy size={20} /> },
  { id: AppView.TOOLS, label: 'Tools', icon: <Wrench size={20} /> },
  { id: AppView.PRICING, label: 'Plans', icon: <Zap size={20} /> },
];

export const SECONDARY_NAV = [
  { id: AppView.FAQ, label: 'FAQ', icon: <HelpCircle size={18} /> },
  { id: AppView.FEEDBACK, label: 'Feedback', icon: <MessageCircle size={18} /> },
  { id: AppView.COUNSELLING, label: 'Counselling', icon: <Headphones size={18} /> },
];

export const INDIAN_EXAMS = [
  "AFCAT", "AIIMS (NEET)", "BITSAT", "BPSC", "CAT", "CDS", "CLAT", "CUET",
  "GATE", "IBPS Clerk", "IBPS PO", "IES", "IIT JAM", "JEE Advanced", "JEE Main",
  "KVPY", "MPSC", "NDA", "NEET PG", "NEET UG", "NIFT", "RBI Grade B", "RRB Group D",
  "RRB NTPC", "SBI Clerk", "SBI PO", "SSC CGL", "SSC CHSL", "SSC GD", "SSC MTS",
  "UGC NET", "UPPSC", "UPSC CSE (IAS/IPS)"
].sort();

export const EXAM_PAPERS: Record<string, string[]> = {
  "NDA": ["Paper 1: Mathematics", "Paper 2: General Ability Test (GAT)"],
  "CDS": ["Paper 1: English", "Paper 2: General Knowledge", "Paper 3: Elementary Mathematics"],
  "AFCAT": ["AFCAT General Test", "EKT (Engineering Knowledge Test)"],
  "UPSC CSE (IAS/IPS)": ["GS Paper 1 (Prelims)", "GS Paper 2 (CSAT)", "GS Mains 1: Culture & History", "GS Mains 2: Polity & Governance"],
  "JEE Main": ["Paper 1 (B.E./B.Tech) - Shift 1", "Paper 1 (B.E./B.Tech) - Shift 2", "Paper 2A (B.Arch)"],
  "JEE Advanced": ["Paper 1", "Paper 2"],
  "GATE": ["Core Engineering / CS", "General Aptitude"],
  "NEET UG": ["Full PCB Syllabus", "Physics Section", "Chemistry Section", "Biology Section"],
  "CAT": ["Full Mock (VARC + DILR + QA)", "VARC Section", "DILR Section", "Quantitative Aptitude"],
  "CLAT": ["Full UG Paper", "Legal Reasoning & GK", "English & Logical Reasoning"],
  "CUET": ["General Test", "Domain Subject Paper", "English Language"],
  "SSC CGL": ["Tier 1 Combined Paper", "Tier 2 Quantitative & Reasoning", "Tier 2 English & GA"],
  "SSC CHSL": ["Tier 1 Combined Paper", "Tier 2 Objective Paper"],
  "BITSAT": ["Full Test (PCM + English & LR)"],
  "IBPS PO": ["Prelims Paper", "Mains Paper"],
  "SBI PO": ["Prelims Paper", "Mains Paper"],
  "RBI Grade B": ["Phase 1 General Awareness & Quant", "Phase 2 ESI & Finance"],
  "RRB NTPC": ["CBT 1 Stage", "CBT 2 Stage"],
  "UGC NET": ["Paper 1: Teaching & Research Aptitude", "Paper 2: Subject Specific"],
};

export const EXAM_FORMS: ExamFormInfo[] = [
  {
    id: 'jee_main_2027',
    name: 'JEE Main 2027 (Session 1)',
    officialLink: 'https://jeemain.nta.nic.in/',
    status: 'Open',
    deadline: 'Jan 20, 2027',
    category: 'Engineering',
    description: 'National entrance exam for NITs, IIITs, GFTIs, and JEE Advanced qualification.',
    keyDocuments: ['Class 10 Marksheet', 'Class 12 Admit Card / Marksheet', 'Aadhaar / Valid Photo ID', 'Passport Size Photo (JPG)', 'Scanned Signature', 'Category / PwD Certificate (if applicable)'],
  },
  {
    id: 'gate_2027',
    name: 'GATE 2027',
    officialLink: 'https://gate2027.iitr.ac.in/',
    status: 'Upcoming',
    deadline: 'Feb 06, 2027 (Exam Date)',
    category: 'Engineering',
    description: 'National postgraduate engineering, science, and PSU recruitment exam.',
    keyDocuments: ['Degree / Provisional Certificate', 'College ID (Final Year)', 'Government Photo ID', 'Passport Photo & Signature', 'Category Certificate (PDF)'],
  },
  {
    id: 'nda_1_2027',
    name: 'NDA & NA (I) 2027',
    officialLink: 'https://upsc.gov.in/',
    status: 'Open',
    deadline: 'Jan 05, 2027',
    category: 'Defence',
    description: 'UPSC entrance for Army, Navy, and Air Force wings of the National Defence Academy.',
    keyDocuments: ['Class 10 Certificate (DOB Proof)', 'Class 12 Appearing / Pass Certificate', 'Photo ID (Aadhaar / Passport)', 'Scanned Photograph & Signature'],
  },
  {
    id: 'upsc_2027',
    name: 'UPSC Civil Services 2027',
    officialLink: 'https://upsc.gov.in/',
    status: 'Upcoming',
    deadline: 'Feb 18, 2027',
    category: 'Civil Services',
    description: 'Union Public Service Commission examination for IAS, IPS, IFS, and Group A services.',
    keyDocuments: ['Graduation Degree Certificate', 'Government Photo ID (Aadhaar / Voter ID)', 'Caste / EWS Certificate (if applicable)', 'Passport Photograph & Signature'],
  },
  {
    id: 'neet_2027',
    name: 'NEET UG 2027',
    officialLink: 'https://neet.nta.nic.in/',
    status: 'Upcoming',
    deadline: 'Mar 12, 2027',
    category: 'Medical',
    description: 'Single national entrance exam for MBBS, BDS, and AYUSH admissions across India.',
    keyDocuments: ['Class 10 & 12 Marksheet', 'Postcard & Passport Size Photos', 'Left & Right Hand Finger Impressions', 'Aadhaar / Citizenship Proof'],
  },
  {
    id: 'cuet_2027',
    name: 'CUET UG 2027',
    officialLink: 'https://cuet.nta.nic.in/',
    status: 'Upcoming',
    deadline: 'Mar 28, 2027',
    category: 'Undergraduate',
    description: 'Common University Entrance Test for central and participating universities.',
    keyDocuments: ['Class 10 Marksheet', 'Class 12 Admit Card / Marksheet', 'Scanned Photo & Signature', 'Category Certificate (if applicable)'],
  },
  {
    id: 'ssc_cgl_2027',
    name: 'SSC CGL 2027',
    officialLink: 'https://ssc.gov.in/',
    status: 'Upcoming',
    deadline: 'May 15, 2027',
    category: 'Government',
    description: 'Combined Graduate Level recruitment for central government ministries and departments.',
    keyDocuments: ['Graduation Certificate', 'Aadhaar / PAN / Voter ID', 'Live Photo Capture & Signature', 'Reservation Certificate (if applicable)'],
  },
  {
    id: 'cat_2026',
    name: 'CAT 2026 Cycle',
    officialLink: 'https://iimcat.ac.in/',
    status: 'Closed',
    deadline: 'Nov 29, 2026 (Completed)',
    category: 'Management',
    description: 'IIM entrance exam for MBA/PGDM admissions. Next cycle opens August 2027.',
    keyDocuments: ['Graduation Marksheets', 'Work Experience Letters (if any)', 'NC-OBC / SC / ST / EWS Certificate', 'Passport Photo & Signature'],
  },
];

export const TOOLS_LIST: ToolItem[] = [
  { id: 'exams_hub', title: 'Exams Hub', description: 'Comprehensive guide for Indian & Global academic pathways.', icon: 'Shield', category: 'core' },
  { id: 'form_central', title: 'Form Central', description: 'Track active, upcoming, and closed application forms and documents.', icon: 'FileText', category: 'core' },
  { id: 'pyq_archive', title: 'Past Year Papers', description: 'Analytics engine for competitive examination papers.', icon: 'Archive', category: 'core' },
  { id: 'video_lecture', title: 'AI Video Studio', description: 'Transform notes into storyboarded & animated lessons.', icon: 'Video', category: 'core' },
  { id: 'video_analysis', title: 'Video Analyzer', description: 'Extract exam notes, concepts, and timestamps from video lectures.', icon: 'Youtube', category: 'core' },
  { id: 'image_studio', title: 'Diagram & Image Studio', description: 'Generate academic concept art and scientific diagrams with AI.', icon: 'Image', category: 'core' },
  { id: 'ai_project_builder', title: 'Project Builder', description: 'Build industrial-grade projects and earn certifications.', icon: 'Hammer', category: 'core' },
  { id: 'program_evaluator', title: 'Program Elevator', description: 'Elevate your academic roadmap based on current goals.', icon: 'ArrowUpCircle', category: 'core' },
  { id: 'mock_exams', title: 'Mock Exam Simulator', description: 'AI-curated practice tests designed for elite competitive standards.', icon: 'GraduationCap', category: 'core' },
  { id: 'smart_notes', title: 'Smart Notes', description: 'Generate professional AI notes for any topic, from school to masters.', icon: 'BookOpen', category: 'core' },
  { id: 'career_compass', title: 'Career Compass', description: 'Explore 50+ career paths across Science, Commerce, and Arts.', icon: 'Compass', category: 'core' },
  { id: 'flashcards', title: 'Flashcards', description: 'Create and study with digital active recall cards.', icon: 'Zap', category: 'core' },
  { id: 'exam_countdown', title: 'Exam Countdown', description: 'Track your targets with high-precision clocks.', icon: 'Clock', category: 'core' },
  { id: 'timetable_gen', title: 'AI Timetable Generator', description: 'Science-backed scheduling for academic excellence.', icon: 'Calendar', category: 'core' },
];

export const TUTOR_CONFIGS: Record<string, TutorConfig> = {
  vasu: { id: 'vasu', name: 'Mr. Vasu', subject: 'Mathematics', personality: 'Rigorous and encouraging male logic specialist.', color: 'cyan', icon: 'Calculator', specialty: ['JEE Main', 'JEE Advanced', 'NDA', 'CAT'], gender: 'male' },
  bondz: { id: 'bondz', name: 'Mr. Bondz', subject: 'Chemistry', personality: 'Energetic and detailed conceptual guide.', color: 'emerald', icon: 'Beaker', specialty: ['JEE Main', 'NEET UG', 'BITSAT'], gender: 'male' },
  ohm: { id: 'ohm', name: 'Mr. Ohm', subject: 'Physics', personality: 'Intuitive philosopher of physical principles.', color: 'orange', icon: 'Zap', specialty: ['JEE Main', 'JEE Advanced', 'NEET UG', 'NDA'], gender: 'male' },
  aryan: { id: 'aryan', name: 'Mr. Aryan', subject: 'Coding & CS', personality: 'Supportive code architect and mentor.', color: 'indigo', icon: 'Code', specialty: ['Coding Interviews', 'JEE Advanced', 'Computer Science'], gender: 'male' },
  sanjivani: { id: 'sanjivani', name: 'Miss Sanjivani', subject: 'Medical & Bio', personality: 'Empathetic, caring, and structured female medical & biology mentor (She/Her).', color: 'rose', icon: 'Activity', specialty: ['NEET UG', 'NEET PG'], gender: 'female', avatarUrl: 'https://images.unsplash.com/photo-1594824813566-78a05349271e?auto=format&fit=crop&q=80&w=400' },
  kiki: { id: 'kiki', name: 'Miss Kiki', subject: 'English & VR', personality: 'Sophisticated female linguistics & verbal logic mentor (She/Her).', color: 'purple', icon: 'Languages', specialty: ['CLAT', 'CAT', 'SAT', 'Board Exams'], gender: 'female', avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=400' },
  beth: { id: 'beth', name: 'Miss Beth', subject: 'History', personality: 'Insightful, narrative-driven female historian & world studies guide (She/Her).', color: 'amber', icon: 'History', specialty: ['UPSC CSE', 'NDA', 'Board Exams', 'CUET'], gender: 'female', avatarUrl: 'https://images.unsplash.com/photo-1580894732468-058f747280f1?auto=format&fit=crop&q=80&w=400' }
};

export const EXAMS_DATA: ExamDetail[] = [
  { id: 'jee_main', name: 'JEE Main', category: 'Engineering', type: 'Entrance', subCategory: 'Engineering', region: 'India', difficulty: 'High', description: 'The gateway to NITs, IIITs and qualifier for JEE Advanced.', pattern: 'CBT (MCQ + Numerical). 3 Hours.', subjects: ['Physics', 'Chemistry', 'Mathematics'], officialLink: 'https://jeemain.nta.nic.in/', formId: 'jee_main_2027', salaryScope: 'Avg Placement 8-20 LPA post graduation.', eligibility: '12th PCM.' },
  { id: 'neet_ug', name: 'NEET UG', category: 'Medical', type: 'Entrance', subCategory: 'Medical', region: 'India', difficulty: 'High', description: 'Single entrance for all medical colleges in India.', pattern: 'Pen & Paper. 200 Questions.', subjects: ['Biology', 'Physics', 'Chemistry'], officialLink: 'https://neet.nta.nic.in/', salaryScope: 'Critical for MBBS/BDS/AYUSH entry.', eligibility: '12th PCB.' },
  { id: 'upsc_cse', name: 'UPSC CSE (IAS/IPS)', category: 'Civil Services', type: 'Government', subCategory: 'Civil Services', region: 'India', difficulty: 'Elite', description: 'Premier recruitment for Indias administrative services.', pattern: 'Prelims, Mains, Interview.', subjects: ['History', 'Geography', 'Polity', 'Ethics'], officialLink: 'https://upsc.gov.in/', salaryScope: 'Group A Gazetted Officer status.', eligibility: 'Graduate in any stream.' },
  { id: 'sat', name: 'SAT', category: 'Undergrad', type: 'Entrance', subCategory: 'Global', region: 'World', difficulty: 'Moderate', description: 'Standardized test for undergraduate admission in the USA and globally.', pattern: 'Digital. Reading, Writing, Math.', subjects: ['Evidence-Based Reading', 'Math'], officialLink: 'https://satsuite.collegeboard.org/', roiScope: 'Key for Global University Admissions.', eligibility: 'High School students.' },
  { id: 'gre', name: 'GRE General', category: 'Postgrad', type: 'Entrance', subCategory: 'Global', region: 'World', difficulty: 'High', description: 'Graduate Record Examination for MS and PhD admissions globally.', pattern: 'Analytical Writing, Quantitative, Verbal.', subjects: ['Verbal Reasoning', 'Quant', 'AWA'], officialLink: 'https://www.ets.org/gre.html', roiScope: 'Prerequisite for top-tier MS programs.', eligibility: 'College Graduates.' },
  { id: 'ielts', name: 'IELTS', category: 'Language', type: 'Entrance', subCategory: 'Global', region: 'World', difficulty: 'Moderate', description: 'International English Language Testing System.', pattern: 'Listening, Reading, Writing, Speaking.', subjects: ['English Proficiency'], officialLink: 'https://www.ielts.org/', roiScope: 'Mandatory for immigration & study in UK, CA, AU.', eligibility: 'Open to all.' },
  { id: 'ntse', name: 'NTSE', category: 'Scholarship', type: 'Entrance', subCategory: 'Scholarship', region: 'India', difficulty: 'High', description: 'National Talent Search Examination for secondary school students.', pattern: 'MAT & SAT (Mental Ability & Scholastic).', subjects: ['Mental Ability', 'Social Science', 'Science', 'Math'], officialLink: 'https://ncert.nic.in/', salaryScope: 'Monthly stipend until PhD level.', eligibility: 'Class 10 students.' },
  { id: 'kvpy', name: 'KVPY / Inspire', category: 'Scholarship', type: 'Entrance', subCategory: 'Scholarship', region: 'India', difficulty: 'Elite', description: 'Fellowship to encourage students to take up research careers in Basic Sciences.', pattern: 'Aptitude Test + Interview (Inspire is marks-based).', subjects: ['Physics', 'Chemistry', 'Math', 'Bio'], officialLink: 'https://kvpy.iisc.ac.in/', salaryScope: 'Contingency grant + Fellowship.', eligibility: 'Class 11, 12, UG 1st Year.' },
  { id: 'rhodes', name: 'Rhodes Scholarship', category: 'Postgrad', type: 'Scholarship', subCategory: 'Global', region: 'World', difficulty: 'Elite', description: 'The oldest and perhaps most prestigious international scholarship program.', pattern: 'Application + Multi-round Interview.', subjects: ['All Disciplines'], officialLink: 'https://www.rhodeshouse.ox.ac.uk/', roiScope: 'Full funding for Oxford University.', eligibility: 'Postgrad aspirants.' }
];

export const DEMO_LECTURES: SampleVideo[] = [
  { id: 'demo_1', title: 'Quantum Mechanics: Wave-Particle Duality', subject: 'Physics', description: 'A cinematic breakdown of the double-slit experiment and the collapse of the wavefunction in a visual laboratory.', duration: '12:45', quality: '1080p', complexity: 85, videoUrl: 'https://storage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4' },
  { id: 'demo_2', title: 'Organic Chemistry: Mechanism of SN2 Reactions', subject: 'Chemistry', description: 'Visualizing nucleophilic attack and transition states using high-speed dynamic simulations and clear explanations.', duration: '08:30', quality: '1080p', complexity: 70, videoUrl: 'https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4' },
  { id: 'demo_3', title: 'The Constitution of India: Preamble Analysis', subject: 'Polity', description: 'An immersive walkthrough of the philosophical foundations of the Indian Constitution, suitable for UPSC aspirants.', duration: '15:20', quality: '1080p', complexity: 90, videoUrl: 'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4' },
  { id: 'demo_4', title: 'Advanced Calculus: The Fundamental Theorem', subject: 'Mathematics', description: 'Bridging the gap between differentiation and integration with intuitive geometric visualizations and rigorous logic.', duration: '10:15', quality: '1080p', complexity: 95, videoUrl: 'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4' }
];