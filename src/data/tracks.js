// Pistas del reproductor: se transmiten desde SoundCloud (Widget API); el sitio no aloja audio.
// Campos: id, title, artist, url (permalink de SoundCloud), durationMs (se corrige con getDuration),
// bpm (aproximado; solo para el pulso sintético si falta el mapa), viz (mapa de energía en /public/viz)
// y vizOffsetMs (desfase entre el audio analizado y la subida de SoundCloud; 0 = misma versión).
// Las pistas con `url: ''` se omiten en el reproductor.
const allTracks = [
  { id: 'scary-monsters', title: 'Scary Monsters and Nice Sprites', artist: 'Skrillex', url: 'https://soundcloud.com/skrillex/scary-monsters-and-nice', durationMs: 243552, bpm: 140, viz: '/viz/scary-monsters.json', vizOffsetMs: 0 },
  { id: 'summit', title: 'Summit (feat. Ellie Goulding)', artist: 'Skrillex', url: 'https://soundcloud.com/skrillex/skrillex-skrillex-summit-feat', durationMs: 374081, bpm: 140, viz: '/viz/summit.json', vizOffsetMs: 0 },
  { id: 'runaway-u-and-i', title: 'Runaway (U & I)', artist: 'Galantis', url: 'https://soundcloud.com/wearegalantis/galantis-runaway-u-i-1', durationMs: 227181, bpm: 126, viz: '/viz/runaway.json', vizOffsetMs: 0 },
  { id: 'forbidden-voices', title: 'Forbidden Voices', artist: 'Martin Garrix', url: 'https://soundcloud.com/martingarrix/martin-garrix-forbidden-voices', durationMs: 230760, bpm: 128, viz: '/viz/forbidden-voices.json', vizOffsetMs: 0 },
  { id: 'cant-feel-my-face', title: "Can't Feel My Face (Martin Garrix Remix)", artist: 'The Weeknd', url: 'https://soundcloud.com/martingarrix/the-weeknd-i-cant-feel-my-face-martin-garrix-remix', durationMs: 253228, bpm: 128, viz: '/viz/cant-feel-my-face.json', vizOffsetMs: 0 },
  { id: 'fade', title: 'Fade', artist: 'Alan Walker', url: 'https://soundcloud.com/alanwalker/alan-walker-fade', durationMs: 264096, bpm: 90, viz: '/viz/fade.json', vizOffsetMs: 0 },
  { id: 'crave-you-adventure-club', title: 'Crave You (Adventure Club Remix)', artist: 'Flight Facilities', url: 'https://soundcloud.com/adventureclub/flight-facilities-crave-you', durationMs: 237125, bpm: 140, viz: '/viz/crave-you.json', vizOffsetMs: 0 },
  { id: 'on-and-on', title: 'On & On (feat. Daniel Levi)', artist: 'Cartoon, Jéja', url: 'https://soundcloud.com/nocopyrightsounds/cartoon-on-on-ft-daniel-levi-ncs-release', durationMs: 207143, bpm: 87, viz: '/viz/on-and-on.json', vizOffsetMs: 0 }
];

/** Solo las pistas reproducibles (con permalink). */
export const tracks = allTracks.filter((t) => t.url);
