import type { Palette } from '@/three/helpers'
import type { SceneName } from '@/three/scenes'

export const CATEGORIES = [
  'Technology',
  'Education',
  'Science',
  'Gaming',
  'Documentaries',
  'Music',
  'Sports',
  'Entertainment',
] as const
export type Category = (typeof CATEGORIES)[number]
export type Level = 'Beginner' | 'Intermediate' | 'Advanced'

export interface MockVideo {
  id: string
  title: string
  creator: string
  category: Category
  level: Level
  tags: string[]
  /** Length in seconds. */
  duration: number
  views: number
  addedDaysAgo: number
  description: string
  /** Which 3D scene plays, with its colours and variation. */
  scene: SceneName
  palette: Palette
  seed: number
  /** Second of the scene used as the thumbnail. */
  still: number
}

const p = (bg: string, a: string, b: string, c: string): Palette => ({ bg, a, b, c })

export const VIDEOS: MockVideo[] = [
  {
    id: 'video_101', title: 'How attention works inside a transformer', creator: 'Layer by Layer', category: 'Technology', level: 'Intermediate',
    tags: ['machine-learning', 'transformers', 'neural-networks', 'ai'], duration: 1122, views: 842_000, addedDaysAgo: 6,
    description: 'Follow one sentence through a transformer and see how each word decides which other words matter. No maths beyond multiplication.',
    scene: 'neural', palette: p('#070a1c', '#6a4dff', '#2fd3f2', '#ffffff'), seed: 3, still: 6,
  },
  {
    id: 'video_102', title: 'Kafka in plain words: producers, topics, consumers', creator: 'Packet & Page', category: 'Technology', level: 'Beginner',
    tags: ['kafka', 'data-engineering', 'events', 'backend'], duration: 764, views: 318_000, addedDaysAgo: 12,
    description: 'What happens to an event after you press like. A slow walk through producers, topics, partitions and consumer groups.',
    scene: 'streams', palette: p('#040d18', '#1fd1c2', '#4d8dff', '#ffd166'), seed: 5, still: 9,
  },
  {
    id: 'video_103', title: 'What a CPU does in one nanosecond', creator: 'Bare Board', category: 'Technology', level: 'Intermediate',
    tags: ['hardware', 'cpu', 'computer-science'], duration: 905, views: 1_260_000, addedDaysAgo: 40,
    description: 'Fetch, decode, execute, slowed down until you can watch it. Includes caches, pipelines and why branch prediction exists.',
    scene: 'chip', palette: p('#0a0c18', '#ff7a3d', '#ffc14d', '#ff9e57'), seed: 2, still: 4,
  },
  {
    id: 'video_104', title: 'Vector search: finding things by meaning', creator: 'Layer by Layer', category: 'Technology', level: 'Intermediate',
    tags: ['machine-learning', 'embeddings', 'search', 'ai'], duration: 840, views: 205_000, addedDaysAgo: 3,
    description: 'Why "neural nets" and "deep learning" end up close together, and how a database can search by closeness instead of keywords.',
    scene: 'neural', palette: p('#0a0714', '#ff4f9a', '#ffb347', '#ffe9c9'), seed: 11, still: 15,
  },
  {
    id: 'video_105', title: 'Building a data pipeline you can replay', creator: 'Packet & Page', category: 'Technology', level: 'Advanced',
    tags: ['data-engineering', 'events', 'kafka', 'python'], duration: 1586, views: 96_000, addedDaysAgo: 19,
    description: 'Design a pipeline that survives a bad deploy: durable events, idempotent consumers and rebuilding features from history.',
    scene: 'streams', palette: p('#0c0718', '#a26bff', '#ff5f8f', '#7ce3ff'), seed: 9, still: 22,
  },
  {
    id: 'video_106', title: 'Merge sort in one minute', creator: 'Small Steps CS', category: 'Education', level: 'Beginner',
    tags: ['algorithms', 'computer-science', 'python'], duration: 60, views: 2_140_000, addedDaysAgo: 88,
    description: 'Forty-four bars, sorted by a real merge sort. Watch the small runs join into bigger ones.',
    scene: 'sorting', palette: p('#0b0f22', '#3d6bff', '#35e0d0', '#ff4d6d'), seed: 4, still: 11,
  },
  {
    id: 'video_107', title: 'Python basics: lists, loops and functions', creator: 'Small Steps CS', category: 'Education', level: 'Beginner',
    tags: ['python', 'programming', 'computer-science'], duration: 1330, views: 3_480_000, addedDaysAgo: 120,
    description: 'Start from an empty file and build a small program that sorts your playlist. Pause and type along.',
    scene: 'sorting', palette: p('#0c1711', '#14a35a', '#ffcf33', '#ffffff'), seed: 8, still: 16.5,
  },
  {
    id: 'video_108', title: 'Neural networks from scratch in Python', creator: 'Layer by Layer', category: 'Education', level: 'Intermediate',
    tags: ['machine-learning', 'python', 'neural-networks', 'programming'], duration: 2410, views: 1_050_000, addedDaysAgo: 33,
    description: 'Write a network that reads handwritten digits using nothing but NumPy, then see what each layer learned.',
    scene: 'neural', palette: p('#04120f', '#1fbf8f', '#c4ff6b', '#ffffff'), seed: 21, still: 27,
  },
  {
    id: 'video_109', title: 'How to read a circuit board', creator: 'Bare Board', category: 'Education', level: 'Beginner',
    tags: ['hardware', 'electronics'], duration: 688, views: 412_000, addedDaysAgo: 54,
    description: 'Find the power, follow the traces, name the parts. A beginner tour of the board inside an old router.',
    scene: 'chip', palette: p('#04120d', '#19c98a', '#6af5ff', '#d9c36a'), seed: 7, still: 19,
  },
  {
    id: 'video_110', title: "Why Saturn's rings won't last", creator: 'Low Orbit Notes', category: 'Science', level: 'Beginner',
    tags: ['space', 'planets', 'astronomy'], duration: 978, views: 1_890_000, addedDaysAgo: 9,
    description: 'The rings are raining onto the planet. What the Cassini mission measured, and how long they have left.',
    scene: 'planet', palette: p('#03040b', '#c98a4b', '#f2d6a2', '#8fb6ff'), seed: 2, still: 12,
  },
  {
    id: 'video_111', title: 'What falling into a black hole would look like', creator: 'Low Orbit Notes', category: 'Science', level: 'Intermediate',
    tags: ['space', 'physics', 'astronomy'], duration: 1264, views: 4_720_000, addedDaysAgo: 27,
    description: 'Light bends, clocks disagree and the sky folds into a ring. A step-by-step fall, using only what relativity allows.',
    scene: 'blackhole', palette: p('#020207', '#ff5a1f', '#ffb14a', '#fff1d6'), seed: 6, still: 10,
  },
  {
    id: 'video_112', title: 'How DNA copies itself', creator: 'Cell Division', category: 'Science', level: 'Beginner',
    tags: ['biology', 'genetics'], duration: 612, views: 733_000, addedDaysAgo: 61,
    description: 'Unzip, match, seal. The machines that copy three billion letters, and the proofreader that catches most mistakes.',
    scene: 'dna', palette: p('#080a22', '#4f7bff', '#ff5c8a', '#ffd166'), seed: 3, still: 5,
  },
  {
    id: 'video_113', title: 'Reading the light of far-off worlds', creator: 'Low Orbit Notes', category: 'Science', level: 'Advanced',
    tags: ['space', 'planets', 'physics', 'astronomy'], duration: 1490, views: 268_000, addedDaysAgo: 2,
    description: 'How astronomers tell what an exoplanet is made of from a dip in starlight smaller than one percent.',
    scene: 'planet', palette: p('#030712', '#1c6fd6', '#57e0d8', '#c7b3ff'), seed: 14, still: 40,
  },
  {
    id: 'video_114', title: 'The first picture of a black hole, explained', creator: 'Open Aperture', category: 'Science', level: 'Beginner',
    tags: ['space', 'astronomy', 'telescopes'], duration: 731, views: 1_120_000, addedDaysAgo: 140,
    description: 'Eight radio telescopes, one Earth-sized dish. What the orange ring shows and what it does not.',
    scene: 'blackhole', palette: p('#04020c', '#7b3bff', '#3fc6ff', '#ffffff'), seed: 17, still: 52,
  },
  {
    id: 'video_115', title: 'Gene editing in eleven minutes', creator: 'Cell Division', category: 'Science', level: 'Intermediate',
    tags: ['biology', 'genetics', 'medicine'], duration: 674, views: 389_000, addedDaysAgo: 16,
    description: 'What CRISPR cuts, how the cell repairs it, and which treatments are already approved.',
    scene: 'dna', palette: p('#04120f', '#2ee6a6', '#7a5cff', '#f5fffb'), seed: 12, still: 17,
  },
  {
    id: 'video_116', title: 'Generating a whole city from one number', creator: 'Seed Value', category: 'Gaming', level: 'Intermediate',
    tags: ['game-dev', 'procedural', 'graphics', 'programming'], duration: 1188, views: 956_000, addedDaysAgo: 8,
    description: 'One seed, thousands of buildings, the same city every time. Procedural generation with noise, rules and restraint.',
    scene: 'city', palette: p('#080617', '#ff3d8b', '#35d6ff', '#ffc46b'), seed: 4, still: 8,
  },
  {
    id: 'video_117', title: 'Small worlds: building islands from cubes', creator: 'Seed Value', category: 'Gaming', level: 'Beginner',
    tags: ['game-dev', 'voxels', 'procedural'], duration: 842, views: 1_530_000, addedDaysAgo: 22,
    description: 'A floating island, one cube at a time. Terrain height, trees that look planted, and clouds that cost nothing.',
    scene: 'voxel', palette: p('#2348b8', '#4f8fe8', '#ff8fb0', '#3f7fd8'), seed: 3, still: 6,
  },
  {
    id: 'video_118', title: 'Night drive: designing a level for speed', creator: 'Second Controller', category: 'Gaming', level: 'Intermediate',
    tags: ['game-dev', 'level-design', 'graphics'], duration: 1015, views: 247_000, addedDaysAgo: 5,
    description: 'Lights, sight lines and corner rhythm. How racing levels make 120 feel like 200.',
    scene: 'city', palette: p('#04101a', '#1fa7ff', '#ffb02e', '#e9f6ff'), seed: 19, still: 31,
  },
  {
    id: 'video_119', title: 'Game worlds that players remember', creator: 'Second Controller', category: 'Gaming', level: 'Beginner',
    tags: ['game-dev', 'level-design', 'storytelling'], duration: 1420, views: 611_000, addedDaysAgo: 73,
    description: 'Landmarks, shortcuts and quiet corners. Four rules for places people can still draw years later.',
    scene: 'voxel', palette: p('#3a1f7a', '#f0703f', '#ffd166', '#e05a3a'), seed: 9, still: 21,
  },
  {
    id: 'video_120', title: 'Winter crossing: ten days in the high passes', creator: 'Field Unit', category: 'Documentaries', level: 'Beginner',
    tags: ['mountains', 'travel', 'nature'], duration: 3140, views: 2_260_000, addedDaysAgo: 14,
    description: 'Three walkers, one route, no road. A quiet film about weather, patience and the people who keep the path open.',
    scene: 'mountains', palette: p('#1c3a80', '#3b4a78', '#ff9f73', '#ffcf8f'), seed: 5, still: 18,
  },
  {
    id: 'video_121', title: 'The night boat', creator: 'Field Unit', category: 'Documentaries', level: 'Beginner',
    tags: ['sea', 'travel', 'nature'], duration: 2675, views: 874_000, addedDaysAgo: 30,
    description: 'One crew, one small sailing boat and a crossing made entirely in the dark. Filmed over a single night.',
    scene: 'ocean', palette: p('#050b1e', '#243f7d', '#4f7bff', '#ffe6b8'), seed: 8, still: 14,
  },
  {
    id: 'video_122', title: 'Above the tree line', creator: 'Slow Atlas', category: 'Documentaries', level: 'Beginner',
    tags: ['mountains', 'nature', 'climate'], duration: 1980, views: 305_000, addedDaysAgo: 4,
    description: 'What lives where trees give up. A year with the botanists counting plants on one ridge.',
    scene: 'mountains', palette: p('#0d3a63', '#23504f', '#7fc4dc', '#ffffff'), seed: 22, still: 37,
  },
  {
    id: 'video_123', title: 'Reading the tide', creator: 'Slow Atlas', category: 'Documentaries', level: 'Beginner',
    tags: ['sea', 'nature', 'climate'], duration: 1744, views: 158_000, addedDaysAgo: 47,
    description: 'Harbour pilots, moon tables and a notebook kept for sixty years. How a town learned to trust the water.',
    scene: 'ocean', palette: p('#14081f', '#9a3d63', '#ff8a5c', '#ffcf9a'), seed: 13, still: 29,
  },
  {
    id: 'video_124', title: 'What the needle hears', creator: 'Groove Lab', category: 'Music', level: 'Beginner',
    tags: ['vinyl', 'audio', 'sound'], duration: 893, views: 1_340_000, addedDaysAgo: 11,
    description: 'Inside a record groove at 200 times magnification, and why worn vinyl loses its high notes first.',
    scene: 'vinyl', palette: p('#0d0716', '#ff3f6e', '#ff9d42', '#ffe2b8'), seed: 1, still: 7,
  },
  {
    id: 'video_125', title: 'Why some beats make you move', creator: 'Groove Lab', category: 'Music', level: 'Beginner',
    tags: ['rhythm', 'sound', 'neuroscience'], duration: 1042, views: 2_030_000, addedDaysAgo: 36,
    description: 'Syncopation, prediction and the part of the brain that taps your foot before you decide to.',
    scene: 'equalizer', palette: p('#070816', '#5b3dff', '#ff4fa3', '#ffffff'), seed: 6, still: 5.3,
  },
  {
    id: 'video_126', title: 'Mixing low end without mud', creator: 'Flat Response', category: 'Music', level: 'Advanced',
    tags: ['audio', 'mixing', 'production'], duration: 1377, views: 121_000, addedDaysAgo: 7,
    description: 'Kick and bass want the same space. Three ways to share it, shown on one unfinished track.',
    scene: 'equalizer', palette: p('#04100f', '#12c2a0', '#e6ff5c', '#ffffff'), seed: 15, still: 17.9,
  },
  {
    id: 'video_127', title: 'Pressing a record, start to finish', creator: 'Flat Response', category: 'Music', level: 'Beginner',
    tags: ['vinyl', 'audio', 'making'], duration: 1156, views: 498_000, addedDaysAgo: 95,
    description: 'From lacquer to sleeve in a working plant. Heat, steam and about thirty seconds per disc.',
    scene: 'vinyl', palette: p('#06101c', '#2f8dff', '#4ff0dc', '#ffffff'), seed: 2, still: 33,
  },
  {
    id: 'video_128', title: 'The physics of a free throw', creator: 'Full Court Physics', category: 'Sports', level: 'Beginner',
    tags: ['basketball', 'physics', 'training'], duration: 95, views: 1_710_000, addedDaysAgo: 18,
    description: 'Arc, backspin and entry angle in a minute and a half. Why a softer shot gets a bigger target.',
    scene: 'basket', palette: p('#080a18', '#6d7dff', '#a9b4ff', '#ffffff'), seed: 3, still: 1.05,
  },
  {
    id: 'video_129', title: 'How the jump shot changed the court', creator: 'Full Court Physics', category: 'Sports', level: 'Beginner',
    tags: ['basketball', 'history', 'training'], duration: 1265, views: 580_000, addedDaysAgo: 66,
    description: 'From two-handed set shots to shooting off the dribble, and how each change moved the defenders.',
    scene: 'basket', palette: p('#140609', '#ff4a4a', '#ffb199', '#ffffff'), seed: 10, still: 11.35,
  },
  {
    id: 'video_130', title: 'Climbing where the air runs out', creator: 'Slow Atlas', category: 'Sports', level: 'Intermediate',
    tags: ['mountains', 'climbing', 'training'], duration: 1533, views: 429_000, addedDaysAgo: 1,
    description: 'Acclimatising, pacing and turning back. What altitude does to a strong climber, day by day.',
    scene: 'mountains', palette: p('#1a1040', '#40306e', '#c86bb0', '#ffb0d0'), seed: 31, still: 55,
  },
  {
    id: 'video_131', title: 'Twenty-four pictures a second', creator: 'Reel Theory', category: 'Entertainment', level: 'Beginner',
    tags: ['film', 'cinema', 'history'], duration: 1108, views: 690_000, addedDaysAgo: 25,
    description: 'Why film settled on 24 frames, what your eye does between them, and how projectors hide the gap.',
    scene: 'film', palette: p('#0b0712', '#c2347a', '#ff9f45', '#ffe7b3'), seed: 4, still: 9,
  },
  {
    id: 'video_132', title: 'The cut you never notice', creator: 'Reel Theory', category: 'Entertainment', level: 'Intermediate',
    tags: ['film', 'editing', 'storytelling'], duration: 1296, views: 352_000, addedDaysAgo: 10,
    description: 'An editor rebuilds one short scene five ways and explains why only one of them disappears.',
    scene: 'film', palette: p('#050a16', '#2660c9', '#3fd0c9', '#dff6ff'), seed: 18, still: 26,
  },
]

const byId = new Map(VIDEOS.map((v) => [v.id, v]))
export const getVideo = (id: string) => byId.get(id)
export const thumb = (id: string) => `${import.meta.env.BASE_URL}thumbs/${id}.jpg`
