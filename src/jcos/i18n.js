// Cadenas de interfaz EN/ES. El contenido del CV vive en src/data/portfolio.js.

export const LANG_KEY = 'jcos_lang';
export const LANGS = ['en', 'es'];
export const LOCALES = { en: 'en-US', es: 'es-PA' };

export const UI = {
  en: {
    toggleAria: 'Switch to Spanish',
    boot: {
      core: 'ForkyCode CORE v1.0',
      status: 'Loading portfolio…',
      skip: 'Skip intro (Esc)',
      final: "All modules loaded. Launching Jeremi's portfolio"
    },
    popup: {
      title: "Entering Jeremi's portfolio",
      start: 'START',
      skip: 'Skip intro'
    },
    panel: {
      aria: 'System panel',
      place: 'Panama',
      soundOff: 'Sound off. Turn sound on',
      soundOn: 'Sound on. Turn sound off',
      replay: 'Replay intro'
    },
    player: {
      region: 'Music player',
      prev: 'Previous track',
      play: 'Play',
      pause: 'Pause',
      next: 'Next track',
      volDown: 'Volume down',
      volUp: 'Volume up',
      volume: (v) => `Volume ${v}%`,
      list: 'Track list',
      listOpen: 'Open track list',
      current: 'Now playing',
      progress: 'Track progress',
      expand: 'Open full player',
      collapse: 'Close full player',
      visualizer: 'Music visualization',
      mutedNote: 'Sound is off',
      idle: 'Press play to start',
      error: 'Track unavailable, skipping',
      window: 'Music player window',
      playlist: 'Playlist',
      blocked: 'Tap play on the SoundCloud player below',
      loading: 'Loading',
      scListen: 'Listen on SoundCloud',
      scListenTrack: (title) => `Listen to ${title} on SoundCloud`,
      scVia: 'via SoundCloud',
      scCredit: (artist) => `Artist: ${artist}`,
      noticeBtn: 'Streaming notice',
      noticeTitle: 'Streaming notice',
      noticeText:
        "Music is streamed from SoundCloud. All rights belong to their respective artists and labels. This site does not host, download or claim ownership of any track. Playback is subject to SoundCloud's Terms of Use.",
      noticeLink: 'SoundCloud Terms of Use'
    },
    desktop: {
      aria: 'Desktop',
      aria: 'Desktop',
      heading: (name, role) => `${name} — ${role} portfolio`
    },
    modules: {
      about: 'About',
      projects: 'Projects',
      experience: 'Experience',
      skills: 'Skills',
      education: 'Education & Awards',
      contact: 'Contact'
    },
    cvIconAria: 'Download CV (PDF, English)',
    closeWindow: 'Close window',
    win: {
      handle: (t) => `${t} window title bar. Drag, or use the arrow keys to move the window.`,
      moved: (t) => `${t} window moved`
    },
    about: {
      profile: 'Profile',
      portraitAlt: (name) => `Portrait of ${name}`,
      languages: 'Languages',
      location: 'Location'
    },
    projects: {
      project: 'Project',
      keyFeatures: 'Key features',
      viewSite: 'View live site',
      of: 'of',
      builtAt: 'Built at SimplyCodia',
      next: 'Next project'
    },
    experience: { current: 'Current role', previous: 'Previous role', remote: 'Remote', delivered: 'Projects delivered in this role' },
    skills: { specialization: 'Specialization', primary: 'Primary stack', soft: 'Soft skills', coreTitle: 'Core Competencies' },
    education: {
      education: 'Education',
      credentials: 'Credentials',
      certifications: 'Certifications',
      by: 'Issued by',
      achievements: 'Achievements & Competitions'
    },
    contact: {
      title: 'Let’s Work Together',
      email: 'Email',
      linkedin: 'LinkedIn',
      linkedinLink: 'LinkedIn profile',
      github: 'GitHub',
      location: 'Location'
    }
  },
  es: {
    toggleAria: 'Cambiar a inglés',
    boot: {
      core: 'ForkyCode NÚCLEO v1.0',
      status: 'Cargando portafolio…',
      skip: 'Saltar intro (Esc)',
      final: 'Todos los módulos cargados. Iniciando el portafolio de Jeremi'
    },
    popup: {
      title: 'Entrando al portafolio de Jeremi',
      start: 'INICIAR',
      skip: 'Saltar intro'
    },
    panel: {
      aria: 'Panel del sistema',
      place: 'Panamá',
      soundOff: 'Sonido apagado. Activar sonido',
      soundOn: 'Sonido activado. Apagar sonido',
      replay: 'Repetir intro'
    },
    player: {
      region: 'Reproductor de música',
      prev: 'Canción anterior',
      play: 'Reproducir',
      pause: 'Pausar',
      next: 'Siguiente canción',
      volDown: 'Bajar volumen',
      volUp: 'Subir volumen',
      volume: (v) => `Volumen ${v}%`,
      list: 'Lista de canciones',
      listOpen: 'Abrir lista de canciones',
      current: 'Reproduciendo',
      progress: 'Progreso de la canción',
      expand: 'Abrir reproductor completo',
      collapse: 'Cerrar reproductor completo',
      visualizer: 'Visualización de la música',
      mutedNote: 'El sonido está apagado',
      idle: 'Pulsa play para empezar',
      error: 'Pista no disponible, se omite',
      window: 'Ventana del reproductor',
      playlist: 'Lista de reproducción',
      blocked: 'Toca play en el reproductor de SoundCloud de abajo',
      loading: 'Cargando',
      scListen: 'Escuchar en SoundCloud',
      scListenTrack: (title) => `Escuchar ${title} en SoundCloud`,
      scVia: 'vía SoundCloud',
      scCredit: (artist) => `Artista: ${artist}`,
      noticeBtn: 'Aviso de transmisión',
      noticeTitle: 'Aviso de transmisión',
      noticeText:
        'La música se transmite desde SoundCloud. Todos los derechos pertenecen a sus respectivos artistas y sellos. Este sitio no aloja, descarga ni reclama la propiedad de ninguna pista. La reproducción está sujeta a las Condiciones de uso de SoundCloud.',
      noticeLink: 'Condiciones de uso de SoundCloud'
    },
    desktop: {
      aria: 'Escritorio',
      heading: (name, role) => `${name} — portafolio de ${role}`
    },
    modules: {
      about: 'Acerca de',
      projects: 'Proyectos',
      experience: 'Experiencia',
      skills: 'Habilidades',
      education: 'Educación y logros',
      contact: 'Contacto'
    },
    cvIconAria: 'Descargar CV (PDF, inglés)',
    closeWindow: 'Cerrar ventana',
    win: {
      handle: (t) => `Barra de título de la ventana ${t}. Arrastra, o usa las flechas para moverla.`,
      moved: (t) => `Ventana ${t} movida`
    },
    about: {
      profile: 'Perfil',
      portraitAlt: (name) => `Retrato de ${name}`,
      languages: 'Idiomas',
      location: 'Ubicación'
    },
    projects: {
      project: 'Proyecto',
      keyFeatures: 'Características clave',
      viewSite: 'Ver sitio en vivo',
      of: 'de',
      builtAt: 'Hecho en SimplyCodia',
      next: 'Próximo proyecto'
    },
    experience: { current: 'Puesto actual', previous: 'Puesto anterior', remote: 'Remoto', delivered: 'Proyectos realizados en esta experiencia' },
    skills: { specialization: 'Especialización', primary: 'Stack principal', soft: 'Habilidades blandas', coreTitle: 'Competencias clave' },
    education: {
      education: 'Educación',
      credentials: 'Credenciales',
      certifications: 'Certificaciones',
      by: 'Emitido por',
      achievements: 'Logros y competencias'
    },
    contact: {
      title: 'Trabajemos juntos',
      email: 'Correo',
      linkedin: 'LinkedIn',
      linkedinLink: 'Perfil de LinkedIn',
      github: 'GitHub',
      location: 'Ubicación'
    }
  }
};

// Elige el idioma de un valor { en, es }; cualquier otro valor pasa tal cual.
export function pick(value, lang) {
  if (value && typeof value === 'object' && !Array.isArray(value) && 'en' in value && 'es' in value) {
    return value[lang];
  }
  return value;
}
