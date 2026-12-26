/**
 * ─────────────────────────────────────────────────────────────
 *  SINGLE SOURCE OF TRUTH FOR ALL PORTFOLIO CONTENT
 *  Edit this file to update text, links, projects, skills, etc.
 *  No component contains hard-coded resume content.
 * ─────────────────────────────────────────────────────────────
 */

/**
 * Files in /public must be referenced through `asset()` so they resolve under the
 * deploy base: '/' locally and on Vercel, '/Yash-Portfolio/' on GitHub Pages.
 * (Written defensively because the serverless chat function also imports this file.)
 */
const BASE = (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/'
export const asset = (path: string) => BASE + path.replace(/^\//, '')

export const profile = {
  name: 'Yash Sharma',
  firstName: 'Yash',
  initials: 'YS',
  title: 'Backend & AI Engineer',
  /** Shown under the name in the hero. */
  headline: 'AI Engineer | Software Developer',
  tagline: 'Powered by logic, haunted by bugs.',
  email: 'yashsharma959931@gmail.com',
  phone: '+91-8750818173',
  phoneHref: 'tel:+918750818173',
  location: 'Ghaziabad · Delhi-NCR, India',
  github: 'https://github.com/Yash-041',
  githubUser: 'Yash-041',
  linkedin: 'https://www.linkedin.com/in/sharmayash11',
  linkedinLabel: 'linkedin.com/in/sharmayash11',
  /** File lives in /public. `resumeDownloadName` is the filename the browser saves it as. */
  resume: asset('/Yash_resume.pdf'),
  /** Quiet background loop, off until a visitor turns it on. `null` for none. */
  music: asset('/audio/background.mp3') as string | null,
  /** Second at which the track is first heard: where its beat comes in. The six seconds before it are nearly silent. */
  musicStart: 6.15,
  /** Heard when a bug is missed (giggle) or caught (splat), with no mute. While one is `null`, a generated sound is used. */
  bugSounds: { giggle: null as string | null, splat: asset('/audio/kill.mp3') as string | null },
  resumeDownloadName: 'Yash_Sharma_Resume.pdf',
  /** Pencil portrait, background removed. Rebuild with scripts/portrait-assets.cjs. */
  photo: {
    large: asset('/images/yash-portrait-1160.webp'),
    small: asset('/images/yash-portrait-720.webp'),
    width: 1160,
    height: 1353,
    alt: 'Pencil portrait of Yash Sharma in sunglasses, a white shirt and a dark utility vest',
  },
  pitch:
    'I build software that stays up and AI that shows its sources. When something breaks, I stay until I know why.',
  /** Handwritten note beside the hero portrait. */
  currentlyBuilding: 'PrepMind AI · adaptive exam engine',
  /** Handwritten note on the other side: two lines. */
  lookingFor: ['Looking for new experiences', 'and problems worth years, not weeks'],
  languages: ['English', 'Hindi'],
  /** Large statement that opens the About section. */
  statement:
    'I care about the unglamorous engineering that makes AI useful: reliable async APIs, retrieval grounded in verifiable sources, and LLM outputs you can actually depend on.',
  /** About text, also used by the chat. **Double stars** make bold, *single stars* italic. */
  bio: [
    'I’m a Computer Science undergraduate at R.D. Engineering College, Ghaziabad, graduating in August 2027. From February to August 2026, I worked as an AI/ML Engineer Intern at Tridevum Technologies, building asynchronous FastAPI services and retrieval pipelines.',
    'My work revolves around building practical software with AI at its core. Two projects reflect this best:',
    '**PrepMind AI** is a JEE preparation platform that grounds its answers in textbook content, allowing students to trace explanations back to their sources.',
    '**CODEREVEAL** analyzes code repositories and maps how their components connect, helping developers understand unfamiliar codebases.',
    'Beyond engineering, I enjoy writing and sharing technical knowledge. I co-authored *Code in Python, Think in AI*, a book that takes readers from Python fundamentals to practical AI development. I’m currently working on Volume 2, focused on the end-to-end machine learning lifecycle.',
  ],
}

/** The bio without its bold and italic marks. */
export const plainBio = profile.bio.map((p) => p.replace(/\*+/g, ''))

export type NavItem = { id: string; label: string }
export const navItems: NavItem[] = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'skills', label: 'Skills' },
  { id: 'projects', label: 'Projects' },
  { id: 'books', label: 'Books' },
  { id: 'experience', label: 'Journey' },
  { id: 'contact', label: 'Contact' },
]

/** Fact column in the About section. */
export const facts: { label: string; value: string }[] = [
  { label: 'Based in', value: 'Ghaziabad, Delhi-NCR' },
  { label: 'CGPA', value: '8.5 / 10' },
  { label: 'Books', value: '1 published, 1 in progress' },
  { label: 'Speaks', value: 'English, Hindi' },
  { label: 'Open to', value: 'Internships, SDE / AI roles, freelance' },
]

export type Experience = {
  role: string
  company: string
  period: string
  location: string
  type: string
  bullets: { title: string; text: string }[]
  tags: string[]
}
export const experience: Experience[] = [
  {
    role: 'AI/ML Engineer Intern',
    company: 'Tridevum Technologies',
    period: '02/2026 – 08/2026',
    location: 'Delhi-NCR, India',
    type: 'Internship',
    bullets: [
      {
        title: 'Backend & API integration',
        text: 'Built async FastAPI microservices integrating OpenAI and Gemini APIs, with rate limiting and error logging.',
      },
      {
        title: 'RAG & vector search',
        text: 'Engineered RAG pipelines using ChromaDB and semantic chunking for context-aware retrieval over custom datasets.',
      },
      {
        title: 'Prompt engineering & prototyping',
        text: 'Optimized prompts with JSON Schema outputs to minimize hallucinations; built interactive demo dashboards in Streamlit.',
      },
    ],
    tags: ['FastAPI', 'AsyncIO', 'OpenAI', 'Gemini', 'ChromaDB', 'Streamlit'],
  },
]

export type Shot = { src: string; alt: string; caption: string; width: number; height: number }
export type Project = {
  /** Stable key. The chatbot looks projects up by id, so the order below can change freely. */
  id: string
  name: string
  tagline: string
  summary: string
  status?: string
  highlights: { title: string; text: string }[]
  stack: string[]
  /** Leave out when the repository should not be linked publicly. */
  repo?: string
  /** Set to a URL once a live deployment exists. Nothing is shown until then. */
  demo?: string
  /** Real screenshots; the first one is the card cover. Without them a drawn illustration is used. */
  shots?: Shot[]
}

export const projects: Project[] = [
  {
    id: 'prepmind',
    name: 'PrepMind AI',
    tagline: 'AI-Powered JEE Preparation Platform',
    summary:
      'A grounded JEE tutor that cites its sources, plans each student’s daily practice and simulates the real exam.',
    highlights: [
      {
        title: 'RAG tutor on LangGraph',
        text: 'Query rewriting, pgvector retrieval and a grounding check over 129 NCERT/JEE PDFs, with page-level citations and live answer streaming over Server-Sent Events.',
      },
      {
        title: 'Daily practice with streaks',
        text: 'A personalised set of 20 questions every day, 14 from weak topics and 6 for revision, driven by per-chapter weakness tracking and a streak system.',
      },
      {
        title: 'Adaptive exam simulator',
        text: 'Assembles a 75-question, 180-minute JEE Main mock paper, adjusts difficulty across 3 levels from past accuracy, and generates questions on demand when the bank runs short.',
      },
    ],
    stack: ['Python', 'FastAPI', 'LangGraph', 'PostgreSQL', 'pgvector', 'React', 'TypeScript'],
    repo: 'https://github.com/Yash-041/PrepMind',
    shots: [
      { src: asset('/images/prepmind/overview.webp'), alt: 'PrepMind AI application overview: the AI chatbot answering a physics question with three textbook sources, beside the menu of study tools', caption: 'Application overview', width: 1600, height: 1000 },
      { src: asset('/images/prepmind/answer.webp'), alt: 'PrepMind AI answering a chemistry question with numbered textbook citations', caption: 'Every answer lists the textbook pages behind it', width: 1043, height: 806 },
      { src: asset('/images/prepmind/exam.webp'), alt: 'PrepMind AI exam simulator showing a physics question, timer and question palette', caption: 'The 75-question JEE Main mock, timer running', width: 1550, height: 862 },
      { src: asset('/images/prepmind/daily.webp'), alt: 'PrepMind AI daily practice screen', caption: 'The daily set of 20 questions', width: 1600, height: 1000 },
      { src: asset('/images/prepmind/progress.webp'), alt: 'PrepMind AI progress dashboard with subject accuracy and weak topics', caption: 'Progress, with the weakest topics first', width: 1600, height: 1000 },
    ],
  },
  {
    id: 'codereveal',
    name: 'CODEREVEAL',
    tagline: 'AI Codebase Intelligence',
    status: 'In development',
    summary:
      'Point it at a GitHub repository and it maps the architecture, traces how a request flows and shows what a change could break.',
    highlights: [
      {
        title: 'Automated codebase intelligence',
        text: 'Developing a repository analysis engine that identifies languages, frameworks, modules, classes, functions and dependencies using AST-based static analysis and code parsing.',
      },
      {
        title: 'Architecture and execution flow',
        text: 'Building an interactive architecture explorer for frontend, backend, database, API and external service relationships, with source-grounded explanations and end-to-end flow tracing.',
      },
      {
        title: 'Code understanding and change impact',
        text: 'Implementing a hybrid retrieval engine that combines semantic search, lexical retrieval and dependency graph traversal to answer codebase questions and find components a change may affect.',
      },
    ],
    stack: ['Python', 'FastAPI', 'React', 'TypeScript', 'PostgreSQL', 'pgvector', 'Tree-sitter', 'LangGraph', 'OpenAI API', 'Docker'],
    repo: 'https://github.com/Yash-041/AI-CODEBASE-INTELLIGENCE-PROGRAM',
  },
  {
    id: 'portfolio',
    name: 'This Portfolio',
    tagline: 'Interactive personal website',
    summary: 'The site you are on. A pencil draws my portrait as it opens, and an assistant answers questions about my work.',
    highlights: [
      { title: 'A portrait drawn live', text: 'The pencil follows outlines traced from the original drawing, then shades it in on an HTML canvas. Every mark comes from the tip.' },
      { title: 'Ask about Yash', text: 'A chat assistant that answers from the same content file as the page. It can stream replies from a language model through a serverless function, and falls back to built-in answers when no server is available.' },
      { title: 'Built for everyone', text: 'Works by keyboard and on small screens, respects reduced motion, and has a light and a dark theme. GitHub Actions publishes it on every push.' },
    ],
    stack: ['React', 'TypeScript', 'Vite', 'Tailwind CSS', 'Framer Motion', 'HTML Canvas', 'GitHub Actions'],
    repo: 'https://github.com/Yash-041/Yash-Portfolio',
    shots: [
      { src: asset('/images/portfolio/home.webp'), alt: 'Home page of this portfolio with the pencil portrait between the words Yash and Sharma', caption: 'The home page', width: 1440, height: 900 },
      { src: asset('/images/portfolio/intro.webp'), alt: 'Opening animation with a black and red pencil shading in the portrait', caption: 'The pencil shading the portrait', width: 1440, height: 900 },
      { src: asset('/images/portfolio/journey.webp'), alt: 'Timeline of work and education with a small red bug walking down the line, beside a list of current focus areas', caption: 'The timeline fills in as you scroll', width: 1440, height: 900 },
      { src: asset('/images/portfolio/chat.webp'), alt: 'Chat assistant answering a question about PrepMind AI', caption: 'The assistant answering a question', width: 1440, height: 900 },
    ],
  },
  {
    id: 'face-recognition',
    name: 'Face Recognition',
    tagline: 'Computer vision in Python',
    summary: 'Captures a face from the webcam, scores how sharp the frame is and matches it against stored images.',
    highlights: [
      { title: 'Live capture', text: 'OpenCV finds faces in the webcam feed, draws a box around each one and scores sharpness, so the best frame is kept.' },
      { title: 'Matching', text: 'DeepFace with the ArcFace model turns faces into embeddings, which are compared using cosine similarity.' },
    ],
    stack: ['Python', 'OpenCV', 'DeepFace', 'scikit-learn', 'NumPy'],
    repo: 'https://github.com/Yash-041/Face_Recognition_Project',
  },
  {
    id: 'spam-detector',
    name: 'Spam Detector',
    tagline: 'Machine learning in Python',
    summary: 'A Naive Bayes classifier that learns from labelled emails and decides whether a new one is spam.',
    highlights: [
      { title: 'Text to numbers', text: 'Cleans the messages and turns them into features with TF-IDF before training.' },
      { title: 'Measured', text: 'Reports accuracy, precision and recall, and saves a confusion matrix chart.' },
      { title: 'Same repository', text: 'Also holds an expense tracker that reads a CSV and writes spending charts and a report with Pandas and Matplotlib.' },
    ],
    stack: ['Python', 'scikit-learn', 'Pandas', 'NumPy', 'Matplotlib'],
    repo: 'https://github.com/Yash-041/Project_OTT',
  },
  {
    id: 'otp-verification',
    name: 'OTP Verification',
    tagline: 'Java web application',
    summary: 'Emails a six-digit code to the visitor and checks it against their session before letting them through.',
    highlights: [
      { title: 'Send', text: 'A Java servlet generates the six-digit code and emails it over SMTP with Jakarta Mail.' },
      { title: 'Verify', text: 'The code is kept in the server session, compared on submit and removed once it has been used.' },
    ],
    stack: ['Java', 'Servlets', 'JSP', 'Jakarta Mail'],
    // Repository intentionally not linked for now.
  },
]

export type Skill = { name: string; /** Where it was used; shown on hover. */ usedIn?: string }
export type SkillGroup = { title: string; skills: Skill[] }

const INTERNSHIP = 'Tridevum Technologies'
export const skillGroups: SkillGroup[] = [
  {
    title: 'Languages',
    skills: [
      { name: 'Python', usedIn: `PrepMind AI, CODEREVEAL, ${INTERNSHIP}` },
      { name: 'Java', usedIn: 'OTP Verification' },
      { name: 'SQL', usedIn: 'PrepMind AI, CODEREVEAL' },
      { name: 'TypeScript', usedIn: 'PrepMind AI, CODEREVEAL, This Portfolio' },
    ],
  },
  {
    title: 'AI / ML',
    skills: [
      { name: 'RAG Pipelines', usedIn: `PrepMind AI, ${INTERNSHIP}` },
      { name: 'LangGraph', usedIn: 'PrepMind AI' },
      { name: 'LangChain' },
      { name: 'OpenAI API', usedIn: INTERNSHIP },
      { name: 'Gemini API', usedIn: INTERNSHIP },
      { name: 'ChromaDB', usedIn: INTERNSHIP },
      { name: 'FAISS' },
      { name: 'pgvector', usedIn: 'PrepMind AI, CODEREVEAL' },
      { name: 'scikit-learn', usedIn: 'Spam Detector, Face Recognition' },
    ],
  },
  {
    title: 'Backend & database',
    skills: [
      { name: 'FastAPI', usedIn: `PrepMind AI, CODEREVEAL, ${INTERNSHIP}` },
      { name: 'AsyncIO', usedIn: INTERNSHIP },
      { name: 'RESTful Microservices', usedIn: INTERNSHIP },
      { name: 'PostgreSQL', usedIn: 'PrepMind AI, CODEREVEAL' },
      { name: 'MySQL' },
      { name: 'React', usedIn: 'PrepMind AI, CODEREVEAL, This Portfolio' },
      { name: 'Streamlit', usedIn: INTERNSHIP },
    ],
  },
  {
    title: 'Tools & fundamentals',
    skills: [
      { name: 'DSA' },
      { name: 'OOP' },
      { name: 'Unit Testing' },
      { name: 'Docker', usedIn: 'CODEREVEAL' },
      { name: 'CI/CD Basics', usedIn: 'This Portfolio, which deploys itself on every push' },
      { name: 'Git/GitHub', usedIn: 'Every project here' },
      { name: 'Postman' },
      { name: 'Linux Administration' },
      { name: 'VS Code' },
      { name: 'Tree-sitter', usedIn: 'CODEREVEAL' },
    ],
  },
]

export type Book = {
  id: string
  title: string
  volume: string
  status: 'Published' | 'In progress'
  role: string
  description: string
  topics: string[]
  /** Cover image in /public. If absent, a generated CSS cover is rendered. */
  cover?: string
  /** Clicking the book opens this store page. */
  link?: string
  linkLabel?: string
}
export const books: Book[] = [
  {
    id: 'vol-1',
    title: 'Code in Python, Think in AI',
    volume: 'Volume 1',
    status: 'Published',
    role: 'Co-author with Kripa Shankar Sharma',
    description:
      'Bridges Python fundamentals (OOP, async design) with practical AI mental models and algorithm design. Hands-on code examples and structured problem sets take readers from basic scripting to production-grade practice.',
    topics: ['Python fundamentals', 'OOP & async design', 'AI mental models', 'Algorithm design', 'Problem sets'],
    cover: asset('/books/code-in-python-think-in-ai-vol-1.jpg'),
    link: 'https://amzn.in/d/07JYtqNm',
    linkLabel: 'Buy on Amazon',
  },
  {
    id: 'vol-2',
    title: 'Code in Python, Think in AI',
    volume: 'Volume 2',
    status: 'In progress',
    role: 'Author · upcoming',
    description:
      'An end-to-end guide to enterprise ML lifecycles (data quality, feature pipelines, experiment tracking, model monitoring) with capstones on FastAPI model serving, Docker, GenAI, RAG and agentic systems.',
    topics: ['ML lifecycles', 'Feature pipelines', 'FastAPI serving', 'Docker', 'RAG & agents'],
  },
]

export type Education = { degree: string; school: string; detail: string; period: string; place: string }
export const education: Education[] = [
  {
    degree: 'B.Tech, Computer Science & Engineering',
    school: 'R.D. Engineering College',
    detail: 'CGPA 8.5 / 10 · Expected Aug 2027',
    period: '2023 – 2027',
    place: 'Ghaziabad',
  },
  {
    degree: 'Senior Secondary (Class XII), Science',
    school: 'Paras Public School',
    detail: 'Aggregate 73.8%',
    period: '2022 – 2023',
    place: 'Noida',
  },
  {
    degree: 'Secondary (Class X)',
    school: 'C.C.S. Mem. Public School',
    detail: 'Aggregate 73.8%',
    period: '2020 – 2021',
    place: 'Ghaziabad',
  },
]
