/**
 * MVP demo catalog: instrumental streams + pseudo–Music Genome traits.
 * Streams are SoundHelix examples (royalty-free algorithmic music).
 */

/** Genome axes approximate Pandora-style facets for personalization. */
export const RADIO_GENOME_KEYS = ['tempo', 'moodBright', 'energy', 'vocalPresence', 'acousticness'];

const STREAM_BASE = 'https://www.soundhelix.com/examples/mp3';

const GENRE_ROTATION = [
  ['ambient', 'electronic'],
  ['downtempo', 'chill'],
  ['edm', 'house'],
  ['synth', 'cinematic'],
  ['groove', 'funk'],
  ['rock', 'alternative'],
  ['jazz', 'fusion'],
  ['pop', 'radio'],
];

function genomeForIndex(i) {
  return {
    tempo: 0.35 + ((i * 13) % 55) / 100,
    moodBright: 0.3 + ((i * 7) % 60) / 100,
    energy: 0.25 + ((i * 19) % 65) / 100,
    vocalPresence: Math.min(0.92, 0.06 + ((i * 3) % 14) / 100),
    acousticness: 0.14 + ((i * 11) % 52) / 100,
  };
}

function buildStaticCatalog() {
  const n = 16;
  const tracks = [];
  for (let i = 1; i <= n; i += 1) {
    const genres = GENRE_ROTATION[(i - 1) % GENRE_ROTATION.length];
    tracks.push({
      id: `kliq-radio-${i}`,
      title: `Generated Session ${i}`,
      artist: 'SoundHelix',
      genres,
      genome: genomeForIndex(i),
      audioUrl: `${STREAM_BASE}/SoundHelix-Song-${i}.mp3`,
    });
  }
  return tracks;
}

export const STATIC_RADIO_CATALOG = buildStaticCatalog();
