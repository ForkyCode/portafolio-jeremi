// Contenido del portafolio (fuente: src/pages/Portfolio.jsx + CV actualizado).
// Todo texto traducible tiene la forma { en, es }. Los nombres propios, tecnologías
// y nombres oficiales de certificaciones son cadenas simples.

const b = (en, es) => ({ en, es });

export const CV_URL = '/CV-Jeremi-Chacon-EN.pdf';

export const profile = {
  name: 'Jeremi Chacón',
  role: b('Full-Stack Software Engineer', 'Ingeniero de Software Full-Stack'),
  roleShort: b('Full-Stack Developer', 'Developer Full-Stack'),
  city: b('Panama City, Panama', 'Ciudad de Panamá, Panamá'),
  cityShort: b('Panama City', 'Ciudad de Panamá'),
  cityContact: b('Panama City, Panama', 'Ciudad de Panamá, Panamá'),
  tagline: b('Building Scalable Solutions', 'Construyendo soluciones escalables'),
  photo: '/Imagenes/Fotocomponentehero.webp',
  summary: b(
    'Full-Stack Software Engineer with 4 years of experience designing and delivering scalable backend services, REST APIs, and enterprise applications with Java/Spring Boot, Python, Node.js, PostgreSQL, MySQL and Supabase. On the frontend, I build responsive, component-based applications with React, Next.js, Vue.js, Angular, and TypeScript (Material UI, Quasar). Experienced in software architecture, cloud infrastructure, CI/CD, system integrations, and LLM powered solutions on the Microsoft ecosystem.',
    'Ingeniero de Software Full-Stack con 4 años de experiencia diseñando y entregando servicios backend escalables, APIs REST y aplicaciones empresariales con Java/Spring Boot, Python, Node.js, PostgreSQL, MySQL y Supabase. En el frontend, construyo aplicaciones responsivas basadas en componentes con React, Next.js, Vue.js, Angular y TypeScript (Material UI, Quasar). Con experiencia en arquitectura de software, infraestructura en la nube, CI/CD, integraciones de sistemas y soluciones impulsadas por LLM en el ecosistema de Microsoft.'
  ),
  availability: b(
    'I’m currently available for new projects and full-time roles. Specialized in backend architectures, API design and scalable integrations.',
    'Actualmente estoy disponible para nuevos proyectos y puestos de tiempo completo. Especializado en arquitecturas backend, diseño de APIs e integraciones escalables.'
  ),
  availableShort: b('Available for new projects and full-time roles', 'Disponible para nuevos proyectos y puestos de tiempo completo'),
  cv: CV_URL,
  email: 'jeremichacon2000@gmail.com',
  github: 'https://github.com/ForkyCode',
  githubHandle: '/ForkyCode',
  linkedin: 'https://www.linkedin.com/in/jeremi-chacon-4737a3312/?locale=en_US'
};

export const skills = [
  {
    id: 'ai',
    title: b('AI & Agents', 'IA y agentes'),
    items: [
      'LLMs',
      'Agentic AI',
      'RAG',
      'MCP (Model Context Protocol)',
      'Claude',
      'Claude Code',
      'Codex',
      'Antigravity',
      'Microsoft Copilot Studio',
      b('LLM response validation', 'Validación de respuestas de LLM')
    ]
  },
  {
    id: 'programming',
    title: b('Programming & Frameworks', 'Programación y frameworks'),
    items: ['JavaScript', 'TypeScript', 'Tailwind CSS & SASS', 'Vue.js', 'React.js', 'Next.js', 'Nest.js', 'Angular', '.NET', 'Quasar', 'Material UI', 'Node.js', 'Express', 'Spring Boot', 'Python', 'Java & Android Studio']
  },
  { id: 'database', title: b('Databases', 'Bases de datos'), items: ['MySQL', 'PostgreSQL', 'Supabase', 'MariaDB'] },
  { id: 'tools', title: b('Tools', 'Herramientas'), items: ['Strapi', 'Figma', 'Git', 'Excel'] },
  { id: 'cloud', title: b('Cloud & DevOps', 'Nube y DevOps'), items: ['AWS Cloud', 'Microsoft Azure', 'DigitalOcean', 'Docker', 'Coolify', 'GitHub Actions', 'CI/CD Pipelines', 'DevOps'] },
  { id: 'api', title: b('API', 'API'), items: ['REST', 'GraphQL', 'Apigee', 'Kafka', 'Integration Hub'] },
  { id: 'languages', title: b('Languages', 'Idiomas'), items: [b('Spanish (Native)', 'Español (nativo)'), b('English (B2)', 'Inglés (B2)')] }
];

export const softSkills = [
  b('Conflict Resolution', 'Resolución de conflictos'),
  b('Organization & Planning', 'Organización y planificación'),
  b('Adaptability & Continuous Learning', 'Adaptabilidad y aprendizaje continuo'),
  b('Team Collaboration', 'Colaboración en equipo'),
  b('Public Speaking', 'Hablar en público')
];

export const projects = [
  {
    id: 'simplycodia',
    title: 'SimplyCodia',
    description: b(
      'A corporate landing page and digital transformation service platform. Focused on clean UI/UX and performance to convert visitors into clients.',
      'Una landing page corporativa y plataforma de servicios de transformación digital. Enfocada en una UI/UX limpia y en el rendimiento para convertir visitantes en clientes.'
    ),
    stack: ['Express & Node.js', 'React.js', 'MySQL / MariaDB'],
    features: [
      b('High-performance Landing Page', 'Landing page de alto rendimiento'),
      b('Fully Responsive Design', 'Diseño totalmente responsivo'),
      b('Optimized for SEO and Conversion', 'Optimizada para SEO y conversión')
    ],
    url: 'https://simplycodia.com/',
    desktop: '/Imagenes/proyectos/simplycodia-desktop.webp',
    desktopAlt: b('SimplyCodia website, desktop view', 'Sitio de SimplyCodia, vista de escritorio'),
    mobile: '/Imagenes/proyectos/simplycodia-mobile.webp',
    mobileAlt: b('SimplyCodia website, mobile view', 'Sitio de SimplyCodia, vista móvil')
  },
  {
    id: 'birding',
    title: 'Birding In Panama',
    description: b(
      'A comprehensive tourism platform for birdwatching enthusiasts. Includes complex booking logic and tour package management.',
      'Plataforma de turismo de avistamiento de aves con sistema de reservas, galería de especies y guías especializadas.'
    ),
    stack: ['Vue.js', 'Node.js / Express', 'PostgreSQL'],
    features: [
      b('Dynamic Tour Package Creator', 'Creador dinámico de paquetes de tours'),
      b('Advanced Booking System', 'Sistema de reservas avanzado'),
      b('Real-time Availability Checks', 'Verificación de disponibilidad en tiempo real')
    ],
    url: 'https://birdinginpanama.com/',
    desktop: '/Imagenes/proyectos/birding-desktop.webp',
    desktopAlt: b('Birding In Panama website, desktop view', 'Sitio de Birding In Panama, vista de escritorio'),
    mobile: '/Imagenes/proyectos/birding-mobile.webp',
    mobileAlt: b('Birding In Panama website, mobile view', 'Sitio de Birding In Panama, vista móvil')
  },
  {
    id: 'capital-safe',
    title: 'Capital Safe Asesores',
    description: b(
      'Complete digital platform for a financial advisory firm.',
      'Plataforma digital completa para empresa de asesoría financiera.'
    ),
    url: 'https://mycapitalsafe.com/',
    desktop: '/Imagenes/proyectos/capitalsafe-desktop.webp',
    desktopAlt: b('Capital Safe Asesores website, desktop view', 'Sitio de Capital Safe Asesores, vista de escritorio'),
    mobile: '/Imagenes/proyectos/capitalsafe-mobile.webp',
    mobileAlt: b('Capital Safe Asesores website, mobile view', 'Sitio de Capital Safe Asesores, vista móvil')
  },
  {
    id: 'quintana-reyes',
    title: 'Quintana Reyes & Asociados',
    description: b(
      'Full development of the corporate website, including an appointment system, legal blog and admin panel.',
      'Desarrollo completo del sitio web corporativo. Incluye sistema de citas, blog legal y panel administrativo.'
    ),
    url: 'https://quintanareyesabogados.com/es/',
    desktop: '/Imagenes/proyectos/quintanareyes-desktop.webp',
    desktopAlt: b('Quintana Reyes & Asociados website, desktop view', 'Sitio de Quintana Reyes & Asociados, vista de escritorio'),
    mobile: '/Imagenes/proyectos/quintanareyes-mobile.webp',
    mobileAlt: b('Quintana Reyes & Asociados website, mobile view', 'Sitio de Quintana Reyes & Asociados, vista móvil')
  }
];

// Todos los proyectos de `projects` se hicieron durante la experiencia en SimplyCodia.
// Capturas en public/Imagenes/proyectos/. `stack` y `features` son opcionales.

export const upcoming = {
  title: 'Pipcat',
  icon: '/icons/pipcat.webp',
  iconAlt: b('Pipcat logo', 'Logotipo de Pipcat'),
  tag: b('In development', 'En desarrollo'),
  description: b(
    'AI agent for market analysis and trade entries on stock indices. It reads price action, proposes entries with defined risk, and explains its reasoning.',
    'Agente de IA para análisis y entradas de mercado en índices bursátiles. Lee la acción del precio, propone entradas con riesgo definido y explica su razonamiento.'
  )
};

export const experience = [
  {
    id: 'binaria',
    company: 'Binaria Analytics',
    location: b('Panama City, Panama', 'Ciudad de Panamá, Panamá'),
    role: b('Full-Stack Software Engineer', 'Ingeniero de Software Full-Stack'),
    dates: b('Sep 2026 – Present', 'Sep 2026 – Actualidad'),
    remote: true,
    points: [
      b(
        'Design and develop a Python document-processing platform built as an ETL pipeline that reads Excel and Word files from SharePoint through Microsoft Graph.',
        'Diseño y desarrollo una plataforma de procesamiento documental en Python, construida como un pipeline ETL que lee archivos de Excel y Word desde SharePoint a través de Microsoft Graph.'
      ),
      b(
        'Built validation engines and REST APIs with modular architecture, strict typing, declarative configuration, and versioned JSON Schema contracts.',
        'Construí motores de validación y APIs REST con arquitectura modular, tipado estricto, configuración declarativa y contratos versionados con JSON Schema.'
      ),
      b(
        'Built and deployed Microsoft Copilot Studio agents on Power Platform, integrated through APIs with automated LLM response validation.',
        'Construí y desplegué agentes de Microsoft Copilot Studio sobre Power Platform, integrados mediante APIs con validación automatizada de las respuestas del LLM.'
      ),
      b(
        'Implemented OIDC authentication and role-based access control, and configured app registrations and Microsoft Graph permissions in Entra ID.',
        'Implementé autenticación OIDC y control de acceso basado en roles, y configuré registros de aplicaciones y permisos de Microsoft Graph en Entra ID.'
      ),
      b(
        'Developed the web app frontend with React, TypeScript, Vite, Material UI, and Storybook.',
        'Desarrollé el frontend de la aplicación web con React, TypeScript, Vite, Material UI y Storybook.'
      ),
      b(
        'Managed DigitalOcean Linux servers and CI/CD with GitHub Actions and Docker, and maintained production data pipelines with PostgreSQL, MySQL, and SQLAlchemy.',
        'Administré servidores Linux en DigitalOcean y CI/CD con GitHub Actions y Docker, y mantuve pipelines de datos en producción con PostgreSQL, MySQL y SQLAlchemy.'
      ),
      b(
        'Enforced CI quality gates with pytest, ruff, and mypy, and documented architecture decisions through ADRs.',
        'Apliqué controles de calidad en CI con pytest, ruff y mypy, y documenté decisiones de arquitectura mediante ADR.'
      )
    ]
  },
  {
    id: 'rootstack',
    company: 'Rootstack',
    location: b('Panama City, Panama', 'Ciudad de Panamá, Panamá'),
    role: b('Full-Stack Engineer', 'Ingeniero Full-Stack'),
    dates: b('Nov 2025 – May 2026', 'Nov 2025 – May 2026'),
    points: [
      b(
        'Developed Java/Spring Boot backend services for a national-scale platform, including Dashboard modules with KPI calculations, scoring logic, advanced filtering, and operational tracking.',
        'Desarrollé servicios backend con Java/Spring Boot para una plataforma de escala nacional, incluidos módulos de Dashboard con cálculo de KPIs, lógica de puntuación, filtrado avanzado y seguimiento operativo.'
      ),
      b(
        'Built and enhanced high-impact backend modules such as KPI dashboards and a Dynamic Forms engine with rule-driven workflows.',
        'Construí y mejoré módulos backend de alto impacto, como dashboards de KPIs y un motor de Formularios Dinámicos con flujos de trabajo basados en reglas.'
      ),
      b(
        'Implemented repositories, entities, services, and REST controllers following clean architecture principles and role-based security.',
        'Implementé repositorios, entidades, servicios y controladores REST siguiendo principios de arquitectura limpia y seguridad basada en roles.'
      ),
      b(
        'Contributed to a secure institution-based multi-tenant model using JPA/Hibernate, JWT claims, Flyway migrations, and PostgreSQL.',
        'Contribuí a un modelo multi-tenant seguro por institución usando JPA/Hibernate, claims JWT, migraciones Flyway y PostgreSQL.'
      ),
      b(
        'Integrated backend features with a React/Vite frontend, supporting session context, institution selection, and navigation guards.',
        'Integré funcionalidades del backend con un frontend React/Vite, con soporte para contexto de sesión, selección de institución y guards de navegación.'
      ),
      b(
        'Prepared technical documentation, merge requests, QA support, and debugging in restricted GitLab-based environments.',
        'Preparé documentación técnica, merge requests, apoyo a QA y depuración en entornos restringidos basados en GitLab.'
      )
    ]
  },
  {
    id: 'simplycodia',
    company: 'SimplyCodia',
    location: b('Panama City, Panama', 'Ciudad de Panamá, Panamá'),
    role: b('FullStack Developer', 'Desarrollador FullStack'),
    dates: b('Nov 2022 – Aug 2025', 'Nov 2022 – Ago 2025'),
    points: [
      b(
        'Developed and maintained RESTful APIs using Node.js, Express, and Spring Boot to support web platforms, business workflows, and third-party service integrations.',
        'Desarrollé y mantuve APIs RESTful con Node.js, Express y Spring Boot para dar soporte a plataformas web, flujos de negocio e integraciones con servicios de terceros.'
      ),
      b(
        'Designed, documented, and optimized API endpoints for consumption by client applications and frontend teams, improving integration clarity and development efficiency.',
        'Diseñé, documenté y optimicé endpoints de API para su consumo por aplicaciones cliente y equipos de frontend, mejorando la claridad de integración y la eficiencia del desarrollo.'
      ),
      b(
        'Contributed to backend architecture, data flow design, and service communication for scalable and maintainable solutions.',
        'Contribuí a la arquitectura backend, al diseño del flujo de datos y a la comunicación entre servicios para lograr soluciones escalables y mantenibles.'
      ),
      b(
        'Supported API management and transaction processing through Apigee and Kafka, helping improve reliability and integration performance.',
        'Apoyé la gestión de APIs y el procesamiento de transacciones con Apigee y Kafka, ayudando a mejorar la confiabilidad y el rendimiento de las integraciones.'
      ),
      b(
        'Collaborated in agile environments across development, testing, and delivery cycles, ensuring functional quality and continuous improvement.',
        'Colaboré en entornos ágiles a lo largo de los ciclos de desarrollo, pruebas y entrega, asegurando calidad funcional y mejora continua.'
      ),
      b(
        'Participated in technical troubleshooting, integration validation, and documentation to support stable deployments and cross-team collaboration.',
        'Participé en la resolución de problemas técnicos, validación de integraciones y documentación para respaldar despliegues estables y la colaboración entre equipos.'
      )
    ]
  }
];

export const education = [
  {
    title: b('Bachelor’s Degree in Software Development', 'Licenciatura en Desarrollo de Software'),
    school: 'Universidad Tecnológica de Panamá',
    years: b(
      'March 2019 – Present (Expected graduation: December 2026)',
      'Marzo 2019 – Actualidad (Graduación prevista: diciembre 2026)'
    )
  },
  {
    title: b('College Degree in Technology and Computing', 'Título universitario en Tecnología y Computación'),
    school: 'Instituto Comercial Panamá',
    years: b('March 2017 – December 2018', 'Marzo 2017 – Diciembre 2018')
  }
];

export const certifications = [
  { name: b('English Proficiency Certificate (B2)', 'Certificado de Dominio del Inglés (B2)'), issuer: 'Washington English College' },
  { name: 'AWS Cloud Practitioner Essentials', issuer: 'Amazon Web Services' },
  { name: 'AWS Technical Essentials', issuer: 'AWS' },
  { name: 'AWS Cloud Essentials for Business Leaders', issuer: 'AWS' },
  { name: 'Java Masterclass', issuer: 'Udemy' },
  { name: 'Claude Code in Action', issuer: 'Anthropic' }
];

export const achievements = [
  {
    title: 'World Robot Olympiad (WRO Panamá 2024)',
    tag: b('Robotics Instructor', 'Instructor de Robótica'),
    description: b(
      'Coached and mentored students in robotics competitions at an international level.',
      'Entrené y mentoré a estudiantes en competencias de robótica a nivel internacional.'
    ),
    result: b(
      'Achieved 4th, 5th, and 9th place rankings with student teams at WRO Panama.',
      'Obtuve los puestos 4.º, 5.º y 9.º con equipos de estudiantes en WRO Panamá.'
    )
  },
  {
    title: 'Copa Airlines Hackathon',
    tag: b('Participant', 'Participante'),
    subtitle: b('Data Analytics & Artificial Intelligence (2025)', 'Analítica de Datos e Inteligencia Artificial (2025)'),
    description: b(
      'Competed in a hackathon focused on data analytics and artificial intelligence.',
      'Competí en un hackatón enfocado en analítica de datos e inteligencia artificial.'
    ),
    result: b(
      'Achieved 6th place out of 250 teams, reaching the podium among participating teams.',
      'Obtuve el 6.º lugar entre 250 equipos, alcanzando el podio entre los equipos participantes.'
    )
  }
];

// Líneas del boot: sin nombres de producto de terceros de la interfaz.
export const bootLines = [
  { text: b('ForkyCode boot sequence v1.0', 'Secuencia de arranque ForkyCode v1.0'), status: 'OK' },
  { text: b('Mounting memory', 'Montando memoria'), status: 'OK' },
  { text: b('Loaded module: backend (Java/Spring Boot, Python, Node.js)', 'Módulo cargado: backend (Java/Spring Boot, Python, Node.js)'), pct: 12 },
  { text: b('Loaded module: frontend (React, Next.js, Vue, TypeScript)', 'Módulo cargado: frontend (React, Next.js, Vue, TypeScript)'), pct: 24 },
  { text: b('Loaded module: apis (REST, GraphQL, Apigee, Kafka)', 'Módulo cargado: apis (REST, GraphQL, Apigee, Kafka)'), pct: 36 },
  { text: b('Loaded module: databases (PostgreSQL, MySQL, Supabase)', 'Módulo cargado: bases de datos (PostgreSQL, MySQL, Supabase)'), pct: 47 },
  { text: b('Loaded module: cloud (AWS, DigitalOcean, Docker, CI/CD)', 'Módulo cargado: nube (AWS, DigitalOcean, Docker, CI/CD)'), pct: 58 },
  { text: b('Loaded experience: Binaria Analytics, Rootstack, SimplyCodia', 'Experiencia cargada: Binaria Analytics, Rootstack, SimplyCodia'), pct: 70 },
  { text: b('Loaded projects: SimplyCodia, Birding In Panama, Capital Safe, Quintana Reyes', 'Proyectos cargados: SimplyCodia, Birding In Panama, Capital Safe, Quintana Reyes'), pct: 82 },
  { text: b('Loaded record: WRO Panama 2024, Copa Airlines Hackathon 2025', 'Registro cargado: WRO Panamá 2024, Copa Airlines Hackathon 2025'), pct: 93 },
  { text: b('Loaded contact: Panama City, Panama', 'Contacto cargado: Ciudad de Panamá, Panamá'), pct: 100 }
];
