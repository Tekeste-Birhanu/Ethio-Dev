/**
 * Seed script — EthioDev discovery data
 * Run:  npx prisma db seed   (from the server/ directory)
 *
 * Idempotent: uses upsert for users and skills; skips opportunity creation
 * if the owner already has opportunities, so re-running won't duplicate posts.
 */

import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../src/generated/prisma/client.ts'
import { hashPassword } from '../src/lib/password.js'

const connectionString = process.env.DATABASE_URL
if (!connectionString) {
  throw new Error('DATABASE_URL must be set. Add a .env file or set the env variable before seeding.')
}

const adapter = new PrismaPg({ connectionString })
const prisma = new PrismaClient({ adapter })

// ---------------------------------------------------------------------------
// Developer profiles
// ---------------------------------------------------------------------------

const developers = [
  {
    email: 'abel.tesfaye@ethiodev.test',
    username: 'abel_tesfaye',
    name: 'Abel Tesfaye',
    primaryRole: 'FULL_STACK_DEVELOPER',
    city: 'Addis Ababa',
    experience: 'SENIOR',
    description:
      'Full-stack engineer with 8 years of experience building SaaS products and fintech applications for Ethiopian and East African markets. Passionate about developer tooling, clean architecture, and mentoring junior engineers.',
    skills: ['Node.js', 'React', 'PostgreSQL', 'TypeScript', 'Docker'],
  },
  {
    email: 'meron.alemu@ethiodev.test',
    username: 'meron_alemu',
    name: 'Meron Alemu',
    primaryRole: 'MOBILE_DEVELOPER',
    city: 'Addis Ababa',
    experience: 'INTERMEDIATE',
    description:
      'Mobile developer focused on cross-platform apps with React Native and Flutter. I have shipped apps for agriculture, logistics, and e-commerce startups. Looking to collaborate on impactful mobile-first products.',
    skills: ['React Native', 'Flutter', 'Firebase', 'Dart', 'TypeScript'],
  },
  {
    email: 'dawit.bekele@ethiodev.test',
    username: 'dawit_bekele',
    name: 'Dawit Bekele',
    primaryRole: 'FRONTEND_DEVELOPER',
    city: 'Bahir Dar',
    experience: 'JUNIOR',
    description:
      'Frontend developer who loves turning Figma designs into pixel-perfect, accessible interfaces. Currently deepening my React and animation skills. Eager to work on products with a real local user base.',
    skills: ['React', 'CSS', 'JavaScript', 'Figma', 'Tailwind CSS'],
  },
  {
    email: 'hana.girma@ethiodev.test',
    username: 'hana_girma',
    name: 'Hana Girma',
    primaryRole: 'DATA_AI',
    city: 'Hawassa',
    experience: 'INTERMEDIATE',
    description:
      'Data engineer and ML practitioner working on agricultural yield prediction and climate data pipelines. I enjoy building end-to-end ML systems from data collection through model serving.',
    skills: ['Python', 'TensorFlow', 'Apache Spark', 'SQL', 'FastAPI'],
  },
  {
    email: 'yonas.haile@ethiodev.test',
    username: 'yonas_haile',
    name: 'Yonas Haile',
    primaryRole: 'BACKEND_DEVELOPER',
    city: 'Addis Ababa',
    experience: 'SENIOR',
    description:
      'Backend engineer and open-source contributor. I have led platform teams at two Ethiopian startups, designed multi-tenant APIs, and contributed to several OSS projects. Strong opinions on reliability and observability.',
    skills: ['Go', 'gRPC', 'Kubernetes', 'PostgreSQL', 'Redis'],
  },
  {
    email: 'selam.tadesse@ethiodev.test',
    username: 'selam_tadesse',
    name: 'Selam Tadesse',
    city: 'Mekelle',
    experience: 'BEGINNER',
    description:
      'Computer science student in my final year. I have been building side projects in Python and JavaScript since high school and recently started exploring web scraping and automation. Looking for my first real collaboration.',
    skills: ['Python', 'JavaScript', 'HTML', 'CSS', 'Git'],
  },
  {
    email: 'biruk.mekonnen@ethiodev.test',
    username: 'biruk_mekonnen',
    name: 'Biruk Mekonnen',
    primaryRole: 'MOBILE_DEVELOPER',
    city: 'Addis Ababa',
    experience: 'INTERMEDIATE',
    description:
      'Android developer with a focus on offline-first apps for low-connectivity environments. I care deeply about performance, battery life, and making technology accessible in areas with limited infrastructure.',
    skills: ['Kotlin', 'Android', 'Room', 'Retrofit', 'Firebase'],
  },
  {
    email: 'tigist.worku@ethiodev.test',
    username: 'tigist_worku',
    name: 'Tigist Worku',
    primaryRole: 'UI_UX_DESIGNER',
    city: 'Dire Dawa',
    experience: 'JUNIOR',
    description:
      'UI/UX designer who codes. I bridge the gap between design and engineering — comfortable in Figma, React, and everything in between. I want to collaborate on products that serve Ethiopian communities.',
    skills: ['Figma', 'React', 'CSS', 'User Research', 'Tailwind CSS'],
  },
  {
    email: 'samuel.kebede@ethiodev.test',
    username: 'samuel_kebede',
    name: 'Samuel Kebede',
    primaryRole: 'OTHER',
    customRole: 'DevOps engineer',
    city: 'Addis Ababa',
    experience: 'SENIOR',
    description:
      'DevOps and cloud infrastructure engineer. I help startups move fast without breaking things — CI/CD pipelines, infrastructure as code, cost optimization on AWS and GCP. Have supported teams from 5 to 150 engineers.',
    skills: ['AWS', 'Terraform', 'Docker', 'GitHub Actions', 'Linux'],
  },
  {
    email: 'feven.negash@ethiodev.test',
    username: 'feven_negash',
    name: 'Feven Negash',
    primaryRole: 'OTHER',
    customRole: 'Game developer',
    city: 'Addis Ababa',
    experience: 'INTERMEDIATE',
    description:
      'Game developer with a passion for local storytelling. I am building a 2D puzzle-adventure game set in ancient Ethiopian history using Unity. Looking for artists, writers, and other developers who share the vision.',
    skills: ['Unity', 'C#', 'Game Design', '2D Art', 'Blender'],
  },
  {
    email: 'robel.asfaw@ethiodev.test',
    username: 'robel_asfaw',
    name: 'Robel Asfaw',
    primaryRole: 'BACKEND_DEVELOPER',
    city: 'Gondar',
    experience: 'JUNIOR',
    description:
      'Backend developer learning the ropes of building APIs and working with databases. Have contributed to two open-source libraries and am comfortable in Python and Node.js. Looking for a team where I can grow.',
    skills: ['Python', 'Node.js', 'REST APIs', 'MySQL', 'Git'],
  },
  {
    email: 'liya.solomon@ethiodev.test',
    username: 'liya_solomon',
    name: 'Liya Solomon',
    primaryRole: 'OTHER',
    customRole: 'Cybersecurity engineer',
    city: 'Addis Ababa',
    experience: 'INTERMEDIATE',
    description:
      'Security-focused engineer with experience in web application penetration testing and secure software development. I consult for Ethiopian fintech companies and run workshops on secure coding practices.',
    skills: ['Security', 'Python', 'Node.js', 'OWASP', 'Linux'],
  },
]

// ---------------------------------------------------------------------------
// Opportunities (posts)
// ---------------------------------------------------------------------------

const opportunities = [
  {
    ownerUsername: 'abel_tesfaye',
    description:
      'I am building an open-source developer portfolio platform tailored for Ethiopian engineers — think LinkedIn meets GitHub, but focused on the local market. Looking for a frontend developer (React / TypeScript) and a UI designer to join as co-founders. The backend is mostly done. Equity split is on the table for the right collaborators.',
    city: 'Addis Ababa',
    experienceSought: 'INTERMEDIATE',
    categories: ['WEB', 'DEVELOPER_TOOLS_OPEN_SOURCE'],
    skillsSought: ['React', 'TypeScript', 'Figma'],
  },
  {
    ownerUsername: 'abel_tesfaye',
    description:
      'Short-term paid contract (3 months) to build a REST API layer for a local microfinance institution. The API will serve their mobile app and an internal dashboard. Stack is Node.js + PostgreSQL. Must be comfortable working with financial data and strict deadlines.',
    city: 'Addis Ababa',
    experienceSought: 'SENIOR',
    categories: ['WEB'],
    skillsSought: ['Node.js', 'PostgreSQL', 'REST APIs'],
  },
  {
    ownerUsername: 'meron_alemu',
    description:
      'Looking for a backend developer to partner with on a React Native app for local tour operators in Ethiopia. The app lets tourists book guides, vehicles, and accommodations without a middleman. I have the mobile side covered — I need someone to build the booking and payment API, ideally with experience in Chapa or Telebirr integrations.',
    city: 'Addis Ababa',
    experienceSought: 'INTERMEDIATE',
    categories: ['MOBILE', 'WEB'],
    skillsSought: ['Node.js', 'PostgreSQL', 'REST APIs', 'TypeScript'],
  },
  {
    ownerUsername: 'meron_alemu',
    description:
      'Side project: a Flutter app to help small retailers in Merkato track their daily sales and inventory. Very simple scope — CRUD with offline support and sync. Looking for another Flutter dev to co-build it over 4–6 weeks. Free to open-source afterwards.',
    city: 'Addis Ababa',
    experienceSought: 'JUNIOR',
    categories: ['MOBILE'],
    skillsSought: ['Flutter', 'Dart', 'Firebase'],
  },
  {
    ownerUsername: 'hana_girma',
    description:
      'Recruiting a data engineer and an ML engineer for a 6-month research project on crop disease detection using satellite imagery and farmer-reported ground truth data. Working with a university team and an NGO partner. Python-heavy stack with TensorFlow and Google Earth Engine.',
    city: 'Hawassa',
    experienceSought: 'INTERMEDIATE',
    categories: ['DATA_AI'],
    skillsSought: ['Python', 'TensorFlow', 'SQL', 'Apache Spark'],
  },
  {
    ownerUsername: 'hana_girma',
    description:
      'Need a frontend developer (React or Vue) to build a data visualization dashboard for agricultural research outputs. The dashboard will display time-series crop health data, regional maps, and model accuracy metrics. Designs are ready. Part-time collaboration, remote-friendly.',
    city: 'Hawassa',
    experienceSought: 'JUNIOR',
    categories: ['WEB', 'DATA_AI'],
    skillsSought: ['React', 'JavaScript', 'CSS'],
  },
  {
    ownerUsername: 'yonas_haile',
    description:
      'Building a developer-first deployment platform for Ethiopian startups — think Render or Railway but with Birr billing, local support, and servers in the region. I need a frontend engineer (React), a DevOps engineer, and optionally a technical writer. This is a startup; looking for people excited about the infrastructure gap in Africa.',
    city: 'Addis Ababa',
    experienceSought: 'SENIOR',
    categories: ['DEVELOPER_TOOLS_OPEN_SOURCE', 'WEB'],
    skillsSought: ['React', 'TypeScript', 'Go', 'Kubernetes', 'Docker'],
  },
  {
    ownerUsername: 'yonas_haile',
    description:
      'Open-source contribution opportunity: I maintain a Go library for Ethiopian payment gateway integrations (Chapa, Telebirr, Amole). Looking for contributors to add SDK support for more gateways, improve test coverage, and write better documentation.',
    city: null,
    experienceSought: null,
    categories: ['DEVELOPER_TOOLS_OPEN_SOURCE'],
    skillsSought: ['Go', 'REST APIs', 'Git'],
  },
  {
    ownerUsername: 'biruk_mekonnen',
    description:
      'Looking for a UI designer and a backend developer to build an Android app for school administrators in rural Ethiopia to manage student attendance and grades offline. The app needs to sync when connectivity is available. Android + Kotlin on the client, open to backend suggestions.',
    city: 'Addis Ababa',
    experienceSought: 'JUNIOR',
    categories: ['MOBILE'],
    skillsSought: ['Kotlin', 'Android', 'Firebase', 'Figma'],
  },
  {
    ownerUsername: 'tigist_worku',
    description:
      'I am redesigning and rebuilding the website for a women-led artisan cooperative in Dire Dawa. The site needs an e-commerce section, a story of each artisan, and a multilingual toggle (English/Amharic). Looking for a developer comfortable with React or Next.js and ideally some prior e-commerce experience.',
    city: 'Dire Dawa',
    experienceSought: 'INTERMEDIATE',
    categories: ['WEB'],
    skillsSought: ['React', 'JavaScript', 'CSS', 'TypeScript'],
  },
  {
    ownerUsername: 'samuel_kebede',
    description:
      'Consulting engagement: a mid-size Ethiopian logistics company wants to modernize their on-premise infrastructure with a hybrid cloud setup on AWS. Need a backend engineer and a security engineer to assist with architecture review, migration planning, and execution over roughly 8 weeks.',
    city: 'Addis Ababa',
    experienceSought: 'SENIOR',
    categories: ['WEB', 'DEVELOPER_TOOLS_OPEN_SOURCE'],
    skillsSought: ['AWS', 'Linux', 'Docker', 'Security'],
  },
  {
    ownerUsername: 'samuel_kebede',
    description:
      'Want to run a free 2-day CI/CD workshop for early-career Ethiopian developers. Need 2–3 facilitators who know GitHub Actions, Docker, and cloud deployments. I will provide curriculum and logistics. Remote-first, participants from across Ethiopia welcome.',
    city: 'Addis Ababa',
    experienceSought: 'INTERMEDIATE',
    categories: ['DEVELOPER_TOOLS_OPEN_SOURCE'],
    skillsSought: ['GitHub Actions', 'Docker', 'Linux'],
  },
  {
    ownerUsername: 'feven_negash',
    description:
      'Co-developer wanted for a 2D puzzle-adventure game set in the Kingdom of Aksum. I am handling Unity development and narrative design. Looking for a 2D artist (character and environment), and a composer interested in Ethio-jazz inspired game music. Can be fully remote.',
    city: 'Addis Ababa',
    experienceSought: 'JUNIOR',
    categories: ['GAMES'],
    skillsSought: ['2D Art', 'Blender', 'Game Design'],
  },
  {
    ownerUsername: 'feven_negash',
    description:
      "Prototyping a mobile endless-runner game for children that teaches basic Amharic alphabet and vocabulary through gameplay. Need a React Native / Expo developer and a children's UX designer. This is a passion project — no money right now, but planning to submit to education grant programs.",
    city: 'Addis Ababa',
    experienceSought: 'JUNIOR',
    categories: ['GAMES', 'MOBILE'],
    skillsSought: ['React Native', 'JavaScript', 'Figma'],
  },
  {
    ownerUsername: 'robel_asfaw',
    description:
      'Looking to co-build a small open-source CLI tool in Python that scaffolds backend projects with common Ethiopian payment integrations pre-wired (Chapa, Telebirr). Great learning project. I will lead, looking for 1–2 other junior/intermediate developers who want real OSS experience.',
    city: null,
    experienceSought: 'JUNIOR',
    categories: ['DEVELOPER_TOOLS_OPEN_SOURCE'],
    skillsSought: ['Python', 'Git', 'REST APIs'],
  },
  {
    ownerUsername: 'liya_solomon',
    description:
      'Building a free, open-source security audit checklist tool for Ethiopian fintech startups — web app with a guided checklist, evidence upload, and PDF report export. Need a React frontend developer and optionally a backend developer for the report generation service.',
    city: 'Addis Ababa',
    experienceSought: 'INTERMEDIATE',
    categories: ['WEB', 'DEVELOPER_TOOLS_OPEN_SOURCE'],
    skillsSought: ['React', 'TypeScript', 'Node.js', 'Security'],
  },
  {
    ownerUsername: 'liya_solomon',
    description:
      'Organizing a Capture The Flag (CTF) competition for Ethiopian university students to practise web security skills. Looking for challenge authors (web, crypto, forensics) and a developer to build or adapt a CTF platform. Can be remote; event is in 10 weeks.',
    city: 'Addis Ababa',
    experienceSought: null,
    categories: ['DEVELOPER_TOOLS_OPEN_SOURCE', 'WEB'],
    skillsSought: ['Security', 'Python', 'Linux'],
  },
  {
    ownerUsername: 'selam_tadesse',
    description:
      'Side project for learning: building a web scraper + dashboard that tracks job postings from Ethiopian job boards (Ethiojobs, HelloJobs) and surfaces trends — most in-demand skills, salary ranges, top employers. Looking for a co-learner comfortable with Python and basic React.',
    city: 'Mekelle',
    experienceSought: 'BEGINNER',
    categories: ['DATA_AI', 'WEB'],
    skillsSought: ['Python', 'JavaScript', 'React'],
  },
  {
    ownerUsername: 'dawit_bekele',
    description:
      'Building a Figma plugin that auto-generates accessible color palettes inspired by traditional Ethiopian textile patterns. Looking for a TypeScript developer familiar with the Figma plugin API to partner with. I have all the design research and color logic ready.',
    city: 'Bahir Dar',
    experienceSought: 'INTERMEDIATE',
    categories: ['DEVELOPER_TOOLS_OPEN_SOURCE'],
    skillsSought: ['TypeScript', 'JavaScript', 'Figma'],
  },
  {
    ownerUsername: 'dawit_bekele',
    description:
      'Want to build a simple but polished web app to help Ethiopian developers practise coding interview questions in Amharic — explanations, hints, and solutions all in Amharic. Need a backend developer (Node.js or Python) to build the question API and a content writer who is both technical and fluent in Amharic.',
    city: 'Bahir Dar',
    experienceSought: 'JUNIOR',
    categories: ['WEB', 'DEVELOPER_TOOLS_OPEN_SOURCE'],
    skillsSought: ['Node.js', 'React', 'PostgreSQL'],
  },
]

// ---------------------------------------------------------------------------
// Seed
// ---------------------------------------------------------------------------

async function main() {
  // Hash the shared seed password once — reused for all seed users so the
  // expensive scrypt derivation only runs one time.
  const SEED_PASSWORD = 'EthioDev2026!'
  console.log('Hashing seed password (this takes a moment)...')
  const seedPasswordHash = await hashPassword(SEED_PASSWORD)
  console.log(`Seed password: ${SEED_PASSWORD}\n`)

  console.log('Seeding developers...')

  const userMap = {}

  for (const dev of developers) {
    const { skills, ...profile } = dev

    const user = await prisma.user.upsert({
      where: { email: profile.email },
      update: {
        name: profile.name,
        username: profile.username,
        primaryRole: profile.primaryRole ?? null,
        customRole: profile.customRole ?? null,
        city: profile.city,
        experience: profile.experience,
        description: profile.description,
        passwordHash: seedPasswordHash,
        emailVerifiedAt: new Date(),
      },
      create: {
        email: profile.email,
        name: profile.name,
        username: profile.username,
        primaryRole: profile.primaryRole ?? null,
        customRole: profile.customRole ?? null,
        city: profile.city,
        experience: profile.experience,
        description: profile.description,
        passwordHash: seedPasswordHash,
        emailVerifiedAt: new Date(),
      },
      select: { id: true, username: true },
    })

    userMap[user.username] = user.id

    // Sync skills: upsert each skill, then connect to user
    for (const skillName of skills) {
      const skill = await prisma.skill.upsert({
        where: { name: skillName },
        update: {},
        create: { name: skillName },
        select: { id: true },
      })

      await prisma.userSkill.upsert({
        where: { userId_skillId: { userId: user.id, skillId: skill.id } },
        update: {},
        create: { userId: user.id, skillId: skill.id },
      })
    }

    console.log(`  ✓ ${profile.name} (${profile.username})`)
  }

  console.log('\nSeeding opportunities...')

  for (const opp of opportunities) {
    const ownerId = userMap[opp.ownerUsername]
    if (!ownerId) {
      console.warn(`  ! Skipping opportunity — owner not found: ${opp.ownerUsername}`)
      continue
    }

    // Check if this owner already has opportunities with this exact description to stay idempotent
    const existing = await prisma.opportunity.findFirst({
      where: { ownerId, description: opp.description, deletedAt: null },
      select: { id: true },
    })
    if (existing) {
      console.log(`  ~ Already exists (${opp.ownerUsername}): "${opp.description.slice(0, 60)}..."`)
      continue
    }

    const created = await prisma.opportunity.create({
      data: {
        ownerId,
        description: opp.description,
        city: opp.city ?? null,
        experienceSought: opp.experienceSought ?? null,
        status: 'OPEN',
        commentsEnabled: true,
        categories: {
          create: opp.categories.map((category) => ({ category })),
        },
      },
      select: { id: true },
    })

    // Upsert skills and link to opportunity
    for (const skillName of opp.skillsSought) {
      const skill = await prisma.skill.upsert({
        where: { name: skillName },
        update: {},
        create: { name: skillName },
        select: { id: true },
      })

      await prisma.opportunitySkill.upsert({
        where: { opportunityId_skillId: { opportunityId: created.id, skillId: skill.id } },
        update: {},
        create: { opportunityId: created.id, skillId: skill.id },
      })
    }

    console.log(`  ✓ ${opp.ownerUsername}: "${opp.description.slice(0, 60)}..."`)
  }

  console.log('\nDone — discovery data seeded.')

  // ---------------------------------------------------------------------------
  // Private conversations
  // ---------------------------------------------------------------------------

  console.log('\nSeeding private conversations...')

  /**
   * Each entry is { userA, userB, messages[] }
   * messages are ordered oldest-first; timestamps are spread over recent days.
   * We use the same upsert-by-participants pattern as findOrCreatePrivateConversation.
   */
  const privateChats = [
    {
      userA: 'abel_tesfaye',
      userB: 'meron_alemu',
      messages: [
        { sender: 'meron_alemu', text: 'Hey Abel! Saw your portfolio platform post — that sounds awesome. I would love to work on the frontend with you.', daysAgo: 6 },
        { sender: 'abel_tesfaye', text: 'Meron! Great timing. I have been looking for someone who knows React and TypeScript well. Have you done any design systems work before?', daysAgo: 6 },
        { sender: 'meron_alemu', text: 'Yes, I built the component library for a fintech app last year. I can share it with you if you want to see the approach.', daysAgo: 5 },
        { sender: 'abel_tesfaye', text: 'That would be perfect. Can we hop on a call this week? I want to walk you through the architecture.', daysAgo: 5 },
        { sender: 'meron_alemu', text: 'Thursday afternoon works for me. I will send a Google Meet link.', daysAgo: 4 },
        { sender: 'abel_tesfaye', text: 'Perfect. Looking forward to it!', daysAgo: 4 },
      ],
    },
    {
      userA: 'yonas_haile',
      userB: 'samuel_kebede',
      messages: [
        { sender: 'yonas_haile', text: 'Samuel, I need a solid DevOps person for the deployment platform startup. Your background is exactly what we need.', daysAgo: 10 },
        { sender: 'samuel_kebede', text: 'Tell me more about the infrastructure plan. Are you thinking managed Kubernetes or self-hosted?', daysAgo: 10 },
        { sender: 'yonas_haile', text: 'Self-hosted initially on bare metal in Addis, then we scale to hybrid cloud. The goal is to keep costs low for local startups paying in Birr.', daysAgo: 9 },
        { sender: 'samuel_kebede', text: 'That is a great idea. The latency alone will be a huge selling point. I am in — what equity split are you thinking?', daysAgo: 9 },
        { sender: 'yonas_haile', text: 'I was thinking 60/40 since I have been working on this for six months. But I am flexible on vesting terms.', daysAgo: 8 },
        { sender: 'samuel_kebede', text: 'Fair. Let me review the architecture doc you shared and I will come back with questions.', daysAgo: 7 },
        { sender: 'yonas_haile', text: 'Shared it in the Collabspace. Take your time, there is a lot there.', daysAgo: 7 },
        { sender: 'samuel_kebede', text: 'Just finished reading. One question: how are you handling multi-tenancy at the network level?', daysAgo: 2 },
        { sender: 'yonas_haile', text: 'Each tenant gets their own namespace in the cluster with network policies. I will add a diagram to the doc.', daysAgo: 2 },
        { sender: 'samuel_kebede', text: 'That makes sense. Let us sync on Friday.', daysAgo: 1 },
      ],
    },
    {
      userA: 'hana_girma',
      userB: 'robel_asfaw',
      messages: [
        { sender: 'robel_asfaw', text: 'Hi Hana! I saw your data visualization dashboard opportunity. I am a backend developer but I do have some React experience from side projects.', daysAgo: 3 },
        { sender: 'hana_girma', text: 'Hi Robel! What kind of charts have you built before? The dashboard has some complex time-series views.', daysAgo: 3 },
        { sender: 'robel_asfaw', text: 'I used Recharts for a sales dashboard at my last job. Nothing too complex but I am comfortable picking up new charting libraries.', daysAgo: 3 },
        { sender: 'hana_girma', text: 'That is a good start. I am using Vega-Lite for some of the statistical plots. Are you open to learning it?', daysAgo: 2 },
        { sender: 'robel_asfaw', text: 'Absolutely. I learn fast. Can I do a small test task to show you?', daysAgo: 2 },
        { sender: 'hana_girma', text: 'Yes! I will prepare a small data file and a mockup. Give me a day or two.', daysAgo: 1 },
        { sender: 'robel_asfaw', text: 'No rush. Thank you for considering me!', daysAgo: 1 },
      ],
    },
    {
      userA: 'feven_negash',
      userB: 'dawit_bekele',
      messages: [
        { sender: 'feven_negash', text: 'Dawit, I saw your Figma plugin idea! That is so cool. Ethiopian textile patterns as color palettes is such a unique concept.', daysAgo: 5 },
        { sender: 'dawit_bekele', text: 'Thanks Feven! I have been researching Tilet and Shemane patterns. The color relationships are fascinating. How is your game going?', daysAgo: 5 },
        { sender: 'feven_negash', text: 'Slowly but steadily. I just finished the first playable level set in Lalibela. The puzzle mechanics are working well now.', daysAgo: 4 },
        { sender: 'dawit_bekele', text: 'That sounds incredible. I would love to beta test it when it is ready. Also — are you using any specific fonts for the Amharic text in the game?', daysAgo: 4 },
        { sender: 'feven_negash', text: 'I am using Noto Serif Ethiopic. It has great coverage and looks beautiful at game resolution.', daysAgo: 3 },
        { sender: 'dawit_bekele', text: 'Good choice. I might use that for my Amharic interview prep app too. Thanks for the tip!', daysAgo: 3 },
      ],
    },
    {
      userA: 'liya_solomon',
      userB: 'biruk_mekonnen',
      messages: [
        { sender: 'biruk_mekonnen', text: 'Hey Liya, I am building an offline Android app for schools. Would you be willing to do a quick security review of the data sync design? I want to make sure I am not creating vulnerabilities when devices sync.', daysAgo: 7 },
        { sender: 'liya_solomon', text: 'Happy to help! The main risks in offline sync are replay attacks and unencrypted data at rest. Can you share the sync architecture?', daysAgo: 7 },
        { sender: 'biruk_mekonnen', text: 'I am using Firebase Realtime Database with offline persistence. Each school device has a unique UID tied to a teacher account.', daysAgo: 6 },
        { sender: 'liya_solomon', text: 'Firebase handles most of the heavy lifting, but make sure you have strict security rules on the database. I can review your rules file if you share it.', daysAgo: 6 },
        { sender: 'biruk_mekonnen', text: 'Here is what I have so far: rules are set so only authenticated users with a matching school ID can read/write their data.', daysAgo: 5 },
        { sender: 'liya_solomon', text: 'That looks good as a baseline. One thing to add: validate data shape in the rules so a compromised client cannot write arbitrary fields. I will write a sample for you.', daysAgo: 5 },
        { sender: 'biruk_mekonnen', text: 'That would be really helpful. Thank you!', daysAgo: 4 },
        { sender: 'liya_solomon', text: 'Sent it in the thread. Also — consider encrypting student names and IDs on the device using Android Keystore. That way even if the device is lost, PII is safe.', daysAgo: 4 },
        { sender: 'biruk_mekonnen', text: 'Great advice. I had not thought about the lost device scenario. Implementing this now.', daysAgo: 1 },
      ],
    },
    {
      userA: 'selam_tadesse',
      userB: 'tigist_worku',
      messages: [
        { sender: 'selam_tadesse', text: 'Hi Tigist! I am a student developer working on a job board scraper project. I saw you do UI/UX — would you have time to give feedback on my dashboard mockup?', daysAgo: 2 },
        { sender: 'tigist_worku', text: 'Hi Selam! Of course. Building in public and getting feedback early is the right approach. Share the mockup whenever you are ready.', daysAgo: 2 },
        { sender: 'selam_tadesse', text: 'Here is the Figma link: [shared link]. The main view is a skills heatmap and a bar chart for top employers.', daysAgo: 1 },
        { sender: 'tigist_worku', text: 'Looking at it now... The layout is clean but the heatmap colors are too similar at low contrast. I would suggest using a diverging palette. Also the empty state needs some thought — what does the user see before data loads?', daysAgo: 1 },
        { sender: 'selam_tadesse', text: 'I had not designed the empty state at all! Great catch. I will iterate and come back.', daysAgo: 1 },
        { sender: 'tigist_worku', text: 'No worries — empty states are always an afterthought. Good luck with it!', daysAgo: 0 },
      ],
    },
  ]

  for (const chat of privateChats) {
    const userAId = userMap[chat.userA]
    const userBId = userMap[chat.userB]
    if (!userAId || !userBId) {
      console.warn(`  ! Skipping private chat — user not found: ${chat.userA} / ${chat.userB}`)
      continue
    }

    // Idempotent: find or create the conversation
    let conversation = await prisma.conversation.findFirst({
      where: {
        type: 'PRIVATE',
        endedAt: null,
        participants: { some: { userId: userAId } },
        AND: [
          { participants: { some: { userId: userBId } } },
          { participants: { every: { userId: { in: [userAId, userBId] } } } },
        ],
      },
      select: { id: true },
    })

    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: {
          type: 'PRIVATE',
          participants: {
            create: [{ userId: userAId }, { userId: userBId }],
          },
        },
        select: { id: true },
      })
    }

    // Seed messages — skip if this conversation already has messages
    const existingCount = await prisma.message.count({ where: { conversationId: conversation.id } })
    if (existingCount > 0) {
      console.log(`  ~ Already has messages (${chat.userA} ↔ ${chat.userB})`)
      continue
    }

    const now = new Date()
    for (let i = 0; i < chat.messages.length; i++) {
      const msg = chat.messages[i]
      const senderId = userMap[msg.sender]
      // Spread messages through the day for the given daysAgo, offset by message index (minutes)
      const createdAt = new Date(now)
      createdAt.setDate(createdAt.getDate() - msg.daysAgo)
      createdAt.setHours(9 + Math.floor(i / 4), (i * 13) % 60, 0, 0)

      await prisma.message.create({
        data: {
          conversationId: conversation.id,
          senderId,
          content: msg.text,
          createdAt,
        },
      })
    }

    console.log(`  ✓ ${chat.userA} ↔ ${chat.userB} (${chat.messages.length} messages)`)
  }

  // ---------------------------------------------------------------------------
  // Collabspaces
  // ---------------------------------------------------------------------------

  console.log('\nSeeding collabspaces...')

  /**
   * Each entry defines a workspace with:
   *   name       — space name
   *   owner      — username (OWNER role)
   *   members    — [{ username, role }]
   *   milestones — [{ name, tasks: [{ title, description?, status, assignee? }] }]
   *   messages   — [{ sender, text, daysAgo }]
   */
  const collabspaces = [
    {
      name: 'EthioPortfolio Platform',
      owner: 'abel_tesfaye',
      members: [
        { username: 'meron_alemu', role: 'MEMBER' },
        { username: 'dawit_bekele', role: 'ADMIN' },
      ],
      milestones: [
        {
          name: 'Foundation',
          position: 0,
          tasks: [
            { title: 'Set up monorepo and CI/CD pipeline', status: 'DONE', assignee: 'abel_tesfaye' },
            { title: 'Design system — tokens, typography, color palette', status: 'DONE', assignee: 'dawit_bekele' },
            { title: 'Auth: sign up / sign in with email and Google', status: 'DONE', assignee: 'abel_tesfaye' },
            { title: 'User profile page — view and edit', status: 'DONE', assignee: 'dawit_bekele' },
          ],
        },
        {
          name: 'Discovery Feed',
          position: 1,
          tasks: [
            { title: 'Developer search and filter API', status: 'DONE', assignee: 'abel_tesfaye' },
            { title: 'Developer card component', status: 'DONE', assignee: 'dawit_bekele' },
            { title: 'Opportunity composer and feed', status: 'IN_PROGRESS', assignee: 'abel_tesfaye' },
            { title: 'Infinite scroll pagination', status: 'IN_PROGRESS', assignee: 'dawit_bekele' },
            { title: 'Skill autocomplete in filter panel', status: 'TODO', assignee: null },
          ],
        },
        {
          name: 'Messaging & Collabs',
          position: 2,
          tasks: [
            { title: 'WebSocket chat infrastructure', status: 'TODO', assignee: 'abel_tesfaye' },
            { title: 'Collaboration request flow', status: 'TODO', assignee: null },
            { title: 'Collabspace taskboard', status: 'TODO', assignee: null },
            { title: 'Notifications system', status: 'TODO', assignee: null },
          ],
        },
      ],
      messages: [
        { sender: 'abel_tesfaye', text: 'Welcome to the EthioPortfolio workspace everyone! Let us use this space to coordinate and track progress.', daysAgo: 10 },
        { sender: 'dawit_bekele', text: 'Excited to be here. I have started on the design tokens — will push to the repo today.', daysAgo: 10 },
        { sender: 'meron_alemu', text: 'Assigned myself to the developer card component. I should have a first draft ready by end of week.', daysAgo: 9 },
        { sender: 'abel_tesfaye', text: 'Great. Auth is done and merged. Moving on to the opportunity composer now.', daysAgo: 8 },
        { sender: 'dawit_bekele', text: 'Design system PR is up for review. Left comments on the spacing scale — wanted to flag a couple of edge cases.', daysAgo: 7 },
        { sender: 'abel_tesfaye', text: 'Reviewed and merged. The spacing looks clean. Let us schedule a sync to align on the feed layout.', daysAgo: 6 },
        { sender: 'meron_alemu', text: 'Developer card component is done. Moved the task to Done. The card handles loading, error, and empty skill list states.', daysAgo: 5 },
        { sender: 'dawit_bekele', text: 'Picking up the infinite scroll task. Any specific library preference or should I implement it with IntersectionObserver?', daysAgo: 4 },
        { sender: 'abel_tesfaye', text: 'Go with IntersectionObserver — no extra dependency and we have full control over the behavior.', daysAgo: 4 },
        { sender: 'dawit_bekele', text: 'Makes sense. Will do.', daysAgo: 3 },
        { sender: 'meron_alemu', text: 'Quick question: should the opportunity card show the owner profile photo or just initials?', daysAgo: 2 },
        { sender: 'abel_tesfaye', text: 'Initials for now — we are not storing avatars yet. We can iterate on that in a later milestone.', daysAgo: 2 },
        { sender: 'dawit_bekele', text: 'Infinite scroll is working. PR up. Handles race conditions and re-fetches correctly on filter change.', daysAgo: 1 },
      ],
    },
    {
      name: 'EthioDeploy — Infrastructure MVP',
      owner: 'yonas_haile',
      members: [
        { username: 'samuel_kebede', role: 'ADMIN' },
        { username: 'liya_solomon', role: 'MEMBER' },
      ],
      milestones: [
        {
          name: 'Architecture & Foundations',
          position: 0,
          tasks: [
            { title: 'Architecture decision record — cluster topology', status: 'DONE', assignee: 'yonas_haile' },
            { title: 'Provision bare-metal nodes in Addis Ababa DC', status: 'DONE', assignee: 'samuel_kebede' },
            { title: 'Install and configure K3s cluster', status: 'DONE', assignee: 'samuel_kebede' },
            { title: 'CI/CD pipeline with GitHub Actions + Argo CD', status: 'DONE', assignee: 'yonas_haile' },
            { title: 'Internal PKI and TLS certificate management', status: 'IN_PROGRESS', assignee: 'liya_solomon' },
          ],
        },
        {
          name: 'Control Plane API',
          position: 1,
          tasks: [
            { title: 'Deployment API: create, update, delete app', status: 'IN_PROGRESS', assignee: 'yonas_haile' },
            { title: 'Billing integration — Chapa Birr payments', status: 'TODO', assignee: null },
            { title: 'User auth and multi-tenancy (namespace per tenant)', status: 'TODO', assignee: 'yonas_haile' },
            { title: 'CLI tool: ethiodeploy init / push / status', status: 'TODO', assignee: null },
          ],
        },
        {
          name: 'Dashboard & Docs',
          position: 2,
          tasks: [
            { title: 'Web dashboard — deployments list and logs viewer', status: 'TODO', assignee: null },
            { title: 'Public documentation site', status: 'TODO', assignee: null },
            { title: 'Security audit before beta launch', status: 'TODO', assignee: 'liya_solomon' },
          ],
        },
      ],
      messages: [
        { sender: 'yonas_haile', text: 'Space is live! Architecture doc is pinned — please read before the Friday sync.', daysAgo: 14 },
        { sender: 'samuel_kebede', text: 'Bare-metal nodes are provisioned. 3x servers, 32 cores each, 128GB RAM. We have room to grow.', daysAgo: 12 },
        { sender: 'liya_solomon', text: 'Starting the PKI setup. I will use step-ca as the internal CA. It is lightweight and integrates well with K3s.', daysAgo: 11 },
        { sender: 'yonas_haile', text: 'K3s cluster is up and healthy. Argo CD is deployed and syncing from the infra repo.', daysAgo: 10 },
        { sender: 'samuel_kebede', text: 'Ran the first deploy test — a simple Node.js app — it works end to end. Response time from Addis is about 12ms. That is 10x better than any cloud region.', daysAgo: 9 },
        { sender: 'yonas_haile', text: 'That latency number is going to be our headline. Great work Samuel.', daysAgo: 9 },
        { sender: 'liya_solomon', text: 'PKI is in progress but I found a complication with certificate rotation on K3s ingress. Working through the docs now.', daysAgo: 7 },
        { sender: 'samuel_kebede', text: 'I had the same issue on a previous project. Cert-manager handles rotation automatically — might be worth switching to that.', daysAgo: 7 },
        { sender: 'liya_solomon', text: 'Good call. Switching to cert-manager now. That should unblock me.', daysAgo: 6 },
        { sender: 'yonas_haile', text: 'Starting on the Deployment API today. Targeting POST /v1/apps and GET /v1/apps/:id first.', daysAgo: 5 },
        { sender: 'samuel_kebede', text: 'One thing to decide: do we isolate tenant workloads with namespaces only, or also with separate node pools for premium tier?', daysAgo: 3 },
        { sender: 'yonas_haile', text: 'Namespace isolation for MVP, node pools for the premium tier when we have paying customers. Let us not over-engineer it now.', daysAgo: 3 },
        { sender: 'liya_solomon', text: 'cert-manager is working. PKI task is nearly done — just need to validate cert rotation on a 24h test cycle.', daysAgo: 2 },
        { sender: 'yonas_haile', text: 'Deployment API create and read endpoints are done. Working on the update and delete flows now.', daysAgo: 1 },
      ],
    },
    {
      name: 'Aksumite Chronicles — Game Dev',
      owner: 'feven_negash',
      members: [
        { username: 'selam_tadesse', role: 'MEMBER' },
        { username: 'tigist_worku', role: 'MEMBER' },
      ],
      milestones: [
        {
          name: 'Prototype',
          position: 0,
          tasks: [
            { title: 'Core puzzle mechanic — stone block physics', status: 'DONE', assignee: 'feven_negash' },
            { title: 'Player controller — walk, jump, interact', status: 'DONE', assignee: 'feven_negash' },
            { title: 'Level 1 layout — Lalibela rock church', status: 'DONE', assignee: 'feven_negash' },
            { title: 'Concept art — main character design', status: 'DONE', assignee: 'tigist_worku' },
            { title: 'Background music theme — Ethio-jazz sketch', status: 'IN_PROGRESS', assignee: null },
          ],
        },
        {
          name: 'Level 1 — Full Build',
          position: 1,
          tasks: [
            { title: 'Environment art — Lalibela exterior tiles', status: 'IN_PROGRESS', assignee: 'tigist_worku' },
            { title: 'Dialogue system — NPC conversations', status: 'TODO', assignee: 'feven_negash' },
            { title: 'Collectibles — ancient artifacts with descriptions', status: 'TODO', assignee: null },
            { title: 'Amharic text rendering and font integration', status: 'TODO', assignee: 'feven_negash' },
            { title: 'Sound effects — footsteps, ambient, puzzle solved', status: 'TODO', assignee: null },
          ],
        },
        {
          name: 'Web Presence',
          position: 2,
          tasks: [
            { title: 'Landing page design and copy', status: 'TODO', assignee: 'tigist_worku' },
            { title: 'Gameplay trailer — first cut', status: 'TODO', assignee: null },
            { title: 'Steam / itch.io page content', status: 'TODO', assignee: 'selam_tadesse' },
          ],
        },
      ],
      messages: [
        { sender: 'feven_negash', text: 'Hey team! So excited to have you both here. The prototype is playable — I will share a build link this week.', daysAgo: 8 },
        { sender: 'tigist_worku', text: 'I have been sketching the main character already. She is a young Ethiopian archaeologist. I am going for a mix of traditional clothing and explorer aesthetic.', daysAgo: 8 },
        { sender: 'selam_tadesse', text: 'That sounds amazing. What can I help with on the web side? I can start researching what makes a good itch.io page.', daysAgo: 7 },
        { sender: 'feven_negash', text: 'That would be great Selam! Research what successful indie games do for their pages — storytelling, screenshots, trailer placement.', daysAgo: 7 },
        { sender: 'tigist_worku', text: 'Character concept art is done! Shared it in the Files section. Would love feedback before I move to the environment tiles.', daysAgo: 5 },
        { sender: 'feven_negash', text: 'Tigist this is PERFECT. The layered clothing detail is beautiful. The color palette feels authentic without being a museum exhibit. Green light to proceed!', daysAgo: 5 },
        { sender: 'selam_tadesse', text: 'Just played through the prototype build. The stone puzzle mechanic is really satisfying. The only thing I noticed is the camera feels a bit jumpy when jumping near walls.', daysAgo: 4 },
        { sender: 'feven_negash', text: 'Yes I know about that one — it is a camera smoothing bug. On my list for this sprint.', daysAgo: 4 },
        { sender: 'tigist_worku', text: 'Starting the Lalibela environment tiles today. I am using reference photos from the UNESCO archive. The texture work is going to take a few days.', daysAgo: 3 },
        { sender: 'selam_tadesse', text: 'I researched itch.io best practices. Key findings: short GIF previews, a punchy one-line description, and a clear download button above the fold. Wrote it up in a doc.', daysAgo: 2 },
        { sender: 'feven_negash', text: 'Great research Selam. I will read through it tonight. The landing page milestone is really taking shape.', daysAgo: 1 },
        { sender: 'tigist_worku', text: 'First batch of Lalibela tiles is done — 12 unique tiles including walls, floor, and decorative columns. The stone texture came out really well.', daysAgo: 0 },
      ],
    },
    {
      name: 'Crop Health ML Pipeline',
      owner: 'hana_girma',
      members: [
        { username: 'robel_asfaw', role: 'MEMBER' },
        { username: 'selam_tadesse', role: 'MEMBER' },
      ],
      milestones: [
        {
          name: 'Data Collection & Labelling',
          position: 0,
          tasks: [
            { title: 'Define labelling schema for crop disease categories', status: 'DONE', assignee: 'hana_girma' },
            { title: 'Collect farmer ground-truth reports — Hawassa region', status: 'DONE', assignee: 'hana_girma' },
            { title: 'Download and preprocess Sentinel-2 imagery', status: 'DONE', assignee: 'selam_tadesse' },
            { title: 'Build annotation pipeline with Label Studio', status: 'IN_PROGRESS', assignee: 'hana_girma' },
          ],
        },
        {
          name: 'Model Development',
          position: 1,
          tasks: [
            { title: 'Baseline CNN on labelled tile crops', status: 'TODO', assignee: 'hana_girma' },
            { title: 'Feature engineering — NDVI, EVI band ratios', status: 'TODO', assignee: 'selam_tadesse' },
            { title: 'Data pipeline with Apache Spark on GCP Dataproc', status: 'TODO', assignee: 'robel_asfaw' },
            { title: 'Hyperparameter tuning with Optuna', status: 'TODO', assignee: null },
          ],
        },
        {
          name: 'Serving & Reporting',
          position: 2,
          tasks: [
            { title: 'FastAPI model serving endpoint', status: 'TODO', assignee: 'robel_asfaw' },
            { title: 'Dashboard visualizations for NGO partner', status: 'TODO', assignee: 'selam_tadesse' },
            { title: 'Final research report and presentation', status: 'TODO', assignee: 'hana_girma' },
          ],
        },
      ],
      messages: [
        { sender: 'hana_girma', text: 'Welcome Robel and Selam! This is a 6-month research project with real impact. Excited to have you both on board.', daysAgo: 20 },
        { sender: 'selam_tadesse', text: 'Thank you for the opportunity! I have never worked with satellite imagery before — looking forward to learning.', daysAgo: 20 },
        { sender: 'robel_asfaw', text: 'Same here. I have some Python experience but Spark is new for me. Happy to learn on the job.', daysAgo: 19 },
        { sender: 'hana_girma', text: 'Great attitude from both of you. Selam — I will pair you with the Sentinel-2 download scripts to start. Robel — read the Spark quickstart and we will tackle the pipeline together.', daysAgo: 19 },
        { sender: 'selam_tadesse', text: 'Got the Sentinel-2 imagery downloaded for 3 regions. The GeoTiff files are uploaded to the shared GCS bucket.', daysAgo: 15 },
        { sender: 'hana_girma', text: 'Excellent work! I checked the imagery — it looks clean. The cloud cover for the Hawassa tiles is under 10% which is great.', daysAgo: 15 },
        { sender: 'robel_asfaw', text: 'Finished the Spark quickstart. The local cluster setup is working. Ready to look at the pipeline design.', daysAgo: 13 },
        { sender: 'hana_girma', text: 'Let us pair on the pipeline design tomorrow. I will prepare a diagram of the data flow.', daysAgo: 13 },
        { sender: 'selam_tadesse', text: 'Quick question: for the preprocessing should I normalize the band values to [0,1] or keep them as raw DN?', daysAgo: 10 },
        { sender: 'hana_girma', text: 'Normalize to TOA reflectance first using the metadata coefficients, then we will scale further in the model pipeline. I will add a preprocessing notebook to the repo.', daysAgo: 10 },
        { sender: 'hana_girma', text: 'Labelling schema is finalized and in the repo docs. Using 8 disease categories plus a healthy class. Label Studio is configured and ready.', daysAgo: 5 },
        { sender: 'robel_asfaw', text: 'Started the annotation pipeline. First batch of 500 tiles is labelled. It is tedious but the tool makes it manageable.', daysAgo: 3 },
        { sender: 'hana_girma', text: 'Great progress everyone. We are on track for the Q1 milestone. Keep it up!', daysAgo: 1 },
      ],
    },
  ]

  for (const space of collabspaces) {
    const ownerId = userMap[space.owner]
    if (!ownerId) {
      console.warn(`  ! Skipping collabspace — owner not found: ${space.owner}`)
      continue
    }

    // Idempotent: find or create workspace by name + owner membership
    let workspace = await prisma.workspace.findFirst({
      where: {
        name: space.name,
        memberships: { some: { userId: ownerId, role: 'OWNER', status: 'ACTIVE' } },
      },
      select: { id: true },
    })

    if (!workspace) {
      workspace = await prisma.workspace.create({
        data: { name: space.name },
        select: { id: true },
      })

      await prisma.membership.create({
        data: { workspaceId: workspace.id, userId: ownerId, role: 'OWNER', status: 'ACTIVE' },
      })
    }

    // Members
    for (const memberDef of space.members) {
      const memberId = userMap[memberDef.username]
      if (!memberId) continue
      const existing = await prisma.membership.findUnique({
        where: { workspaceId_userId: { workspaceId: workspace.id, userId: memberId } },
        select: { id: true },
      })
      if (!existing) {
        await prisma.membership.create({
          data: {
            workspaceId: workspace.id,
            userId: memberId,
            role: memberDef.role,
            status: 'ACTIVE',
          },
        })
      }
    }

    // Group conversation — one per workspace
    let conversation = await prisma.conversation.findUnique({
      where: { workspaceId: workspace.id },
      select: { id: true },
    })
    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: { type: 'COLLABSPACE', workspaceId: workspace.id },
        select: { id: true },
      })
    }

    // Group messages — skip if already seeded
    const existingMsgCount = await prisma.message.count({ where: { conversationId: conversation.id } })
    if (existingMsgCount === 0) {
      const now = new Date()
      for (let i = 0; i < space.messages.length; i++) {
        const msg = space.messages[i]
        const senderId = userMap[msg.sender]
        if (!senderId) continue
        const createdAt = new Date(now)
        createdAt.setDate(createdAt.getDate() - msg.daysAgo)
        createdAt.setHours(9 + Math.floor(i / 5), (i * 11) % 60, 0, 0)
        await prisma.message.create({
          data: { conversationId: conversation.id, senderId, content: msg.text, createdAt },
        })
      }
    }

    // Milestones and tasks — skip if workspace already has milestones
    const existingMilestones = await prisma.milestone.count({ where: { workspaceId: workspace.id } })
    if (existingMilestones === 0) {
      for (const milestoneDef of space.milestones) {
        const milestone = await prisma.milestone.create({
          data: {
            workspaceId: workspace.id,
            name: milestoneDef.name,
            position: milestoneDef.position,
          },
          select: { id: true },
        })

        for (let i = 0; i < milestoneDef.tasks.length; i++) {
          const taskDef = milestoneDef.tasks[i]
          const assigneeId = taskDef.assignee ? (userMap[taskDef.assignee] ?? null) : null
          await prisma.task.create({
            data: {
              milestoneId: milestone.id,
              title: taskDef.title,
              description: taskDef.description ?? null,
              status: taskDef.status,
              assigneeId,
              position: i,
            },
          })
        }
      }
    }

    console.log(`  ✓ ${space.name} (${1 + space.members.length} members, ${space.milestones.length} milestones)`)
  }

  console.log('\nAll seed data complete.')
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
