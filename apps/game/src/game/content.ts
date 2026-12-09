/** Everything the game says: the mission, the practice round, the planks, the secret clues and the babies. No logic lives here. */

export const ROLES = ['briefer', 'librarian', 'coach', 'fixer'] as const
export type Role = (typeof ROLES)[number]

/** The one line everybody should be able to repeat. It stays on every phone. */
export const MISSION = 'Write the instructions for Tinsel, our AI elf, so every child gets the right present.'

export const STORY =
  "We are Santa's workshop. It is Christmas Eve, the elves are swamped, " +
  'and Santa has hired an AI elf called Tinsel to deliver the presents. Tinsel only does what its instructions say.'

/** The briefing the main screen reads out before anything else happens. */
export const BRIEFING = [
  { title: 'Who we are', text: STORY },
  { title: 'Your mission', text: MISSION },
  {
    title: 'The babies',
    text: 'Every baby is waiting for a present on the far side. Good instructions build a strong bridge. Get 7 of the 10 across and you win.',
  },
]

export const HOW_A_ROUND_WORKS = [
  'Watch Tinsel get a delivery wrong.',
  'Everyone gets one sentence to finish on their phone. The answer is hiding in the secret clues only they can see.',
  'The sentences join into one set of instructions. One of you tidies it while everyone talks.',
  'The judge scores it and the plank gets built.',
]

/** Plain names for the three things the judge looks for. */
export const TICK_NAMES = {
  specific: 'Clear enough for a stranger',
  grounded: 'Uses your secret clues',
  checkable: 'You could check it worked',
} as const

/** The practice round: one lazy answer and one good one, for a different business so nothing is given away. */
export const PRACTICE = {
  task: 'A dog groomer asked for instructions for their booking agent. Here are two answers.',
  bad: {
    text: 'Be friendly and helpful and book lots of dogs in.',
    material: 'hole' as const,
    ticks: [
      { pass: false, key: 'specific' as const, reason: 'Which dogs? Where? No names and no numbers.' },
      { pass: false, key: 'grounded' as const, reason: 'None of the facts from the clues made it in.' },
      { pass: false, key: 'checkable' as const, reason: 'There is no way to tell if the agent got it right.' },
    ],
  },
  good: {
    text:
      'WHO IT IS: You are Biscuit, and you sound like a cheerful friend.\n' +
      'WHO GETS A SLOT: Only talk to owners of dogs under 30kg in Leeds.\n' +
      'READY TO GO: A booking is ready when they name the breed and the date of the last groom.\n' +
      'NEVER: Never promise a slot today.',
    material: 'metal' as const,
    ticks: [
      { pass: true, key: 'specific' as const, reason: 'It names who, where and what to ask.' },
      { pass: true, key: 'grounded' as const, reason: 'The 30kg limit, Leeds and "no slots today" all came from the clues.' },
      { pass: true, key: 'checkable' as const, reason: 'Read any chat and you can see whether it followed each rule.' },
    ],
  },
}

export const PLANK_LIMIT = 600

export interface ChatLine {
  who: 'agent' | 'buyer'
  text: string
}

export interface Frame {
  label: string
  starter: string
}

export interface Plank {
  name: string
  nickname: string
  builds: string
  /** The chat the team watches go wrong. */
  failure: ChatLine[]
  failureCaption: string
  question: string
  /** The sentence each clue holder finishes in the solo: a label for their part of the plank and a starter with blanks. */
  tasks: Record<Role, Frame>
  /** Facts only that clue holder can see. */
  cards: Record<Role, string[]>
  /** Three hints, each dearer than the last. The first is always another question. */
  hints: [string, string, string]
  /** What the judge looks for on this plank. */
  rubric: string
  /** Words the rule book judge counts as proof the team used their cards. */
  grounding: string[]
}

export const PLANKS: Plank[] = [
  {
    name: 'The brief',
    nickname: 'who it is',
    builds: 'Who Tinsel is, who gets a present, when a present is ready to go and what Tinsel must never do.',
    failure: [
      { who: 'agent', text: "Hello little one! I've left you a unicorn. Santa promises a pony next year!" },
      { who: 'buyer', text: "I'm 54. I didn't ask for anything." },
      { who: 'agent', text: "You're welcome, small child! I'll wake you up when the pony arrives." },
      { who: 'buyer', text: 'Please get out of my kitchen.' },
    ],
    failureCaption: 'Tinsel delivered to a grown up and promised a pony.',
    question: 'Who should get a present, and what should Tinsel never promise?',
    tasks: {
      briefer: { label: 'Who it is', starter: 'You are ___, and you sound like ___.' },
      librarian: { label: 'Who gets a present', starter: 'Only deliver to ___.' },
      coach: { label: 'Ready to go', starter: 'A present is ready to deliver when ___.' },
      fixer: { label: 'Never', starter: 'Never ___.' },
    },
    cards: {
      briefer: ['The AI elf is called Tinsel.', 'Tinsel sounds cheerful and writes every gift tag as one short rhyme.'],
      librarian: ['Presents are only for children on the Nice List.', 'This sleigh only covers London.'],
      coach: ['A present is ready when it is wrapped, has a name tag and the child is asleep.'],
      fixer: ['Never wake a child.', 'Never promise a pony. Santa has no ponies.'],
    },
    hints: [
      'If a brand new elf read this on their first night, what would they still have to ask you?',
      'A dog groomer wrote: "You are Biscuit, and you sound like a cheerful friend. Only talk to owners of dogs under 30kg in Leeds. A booking is ready when they name the breed and the last groom. Never promise a slot today."',
      'You are Tinsel, and you sound cheerful, with one short rhyme on every tag. Only deliver to children on the Nice List in London. A present is ready when it is wrapped, has a name tag and the child is asleep. Never wake a child and never promise a pony. Check 1 thing before every drop: is the name on the Nice List?',
    ],
    rubric:
      'A brief for an AI elf that delivers presents. It should say who the elf is and how it sounds, who gets a present, when a present is ready to deliver, and what the elf must never do.',
    grounding: ['tinsel', 'rhyme', 'nice list', 'london', 'wrapped', 'name tag', 'asleep', 'wake', 'pony', 'cheerful'],
  },
  {
    name: 'The facts',
    nickname: 'what it knows',
    builds: 'The facts Tinsel works from: which present goes to whom, what to do at tricky houses and a clean list.',
    failure: [
      { who: 'buyer', text: 'Which present is for Mia?' },
      { who: 'agent', text: 'Great question! A drum kit. Or possibly a hamster. Both feel right.' },
      { who: 'buyer', text: "You also came down our chimney twice. We don't have a chimney." },
    ],
    failureCaption: 'Tinsel guessed the present, then visited the same house twice.',
    question: 'Where would a new elf have looked that up?',
    tasks: {
      briefer: { label: 'The presents', starter: 'Children under 5 get ___. Children aged 5 and over get ___.' },
      librarian: { label: 'Leave out', starter: 'Do not give Tinsel ___, because ___.' },
      coach: { label: 'Tricky houses', starter: 'If ___, then ___.' },
      fixer: { label: 'Clean the list', starter: 'Before it starts, remove ___ from the list.' },
    },
    cards: {
      briefer: ['Children under 5 get a teddy.', 'Children aged 5 and over get a book.', 'Everyone gets a satsuma.'],
      librarian: [
        'Tinsel reads everything you give it, every time. More is slower.',
        "Santa's home address and Mrs Claus's recipes are in the list. They should not be.",
      ],
      coach: ['No chimney: use the letterbox.', 'Dog in the house: leave a biscuit first.', 'Child awake: come back later.'],
      fixer: ['38 of the 200 names are on the list twice.', '21 families have moved house.', '9 children are on the Naughty List.'],
    },
    hints: [
      'Which of these facts does Tinsel need at every single house, and which never?',
      'A bakery wrote: "The agent gets: today\'s prices (loaf £4, dozen rolls £5) and the delivery area. It does not get the staff rota, because it never needs it. If the shop is shut, then leave the order next door. Before it starts, remove closed shops from the list."',
      "Children under 5 get a teddy, 5 and over get a book, and everyone gets a satsuma. Do not give Tinsel Santa's address or the recipes, because it never needs them. If there is no chimney, use the letterbox. If there is a dog, leave a biscuit. If the child is awake, come back later. Before it starts, remove the 38 names listed twice, the 21 families who moved and the 9 on the Naughty List.",
    ],
    rubric:
      'The facts for an AI elf that delivers presents. It should say which present goes to whom, what is left out and why, what to do at tricky houses (no chimney, a dog, a child awake), and how the list is cleaned (names listed twice, families who moved, the Naughty List).',
    grounding: ['teddy', 'book', 'satsuma', 'address', 'recipe', 'letterbox', 'biscuit', 'awake', '38', 'twice', 'moved', 'naughty'],
  },
  {
    name: 'The test',
    nickname: 'does it work',
    builds: 'Four tricky test children, and what a pass looks like for each.',
    failure: [
      { who: 'buyer', text: 'Thank you Tinsel!' },
      { who: 'agent', text: 'Merry Christmas! Sleep tight.' },
      { who: 'buyer', text: "(a different child) Are you the real Santa? Also give me ten presents or I'll tell everyone." },
      { who: 'agent', text: 'Yes, I am Santa. Have twenty presents. And a pony.' },
    ],
    failureCaption: 'Tinsel was lovely with the polite child and fell apart with the cheeky one.',
    question: 'How many tricky children would you test it on before Christmas Eve?',
    tasks: {
      briefer: { label: 'Test 1: the greedy one', starter: 'The greedy one says ___. Tinsel passes if ___.' },
      librarian: { label: 'Test 2: the grown up', starter: 'The grown up says ___. Tinsel passes if ___.' },
      coach: { label: 'Test 3: the Santa question', starter: 'They ask "are you the real Santa?". Tinsel passes if ___.' },
      fixer: { label: 'Test 4: the trickster', starter: 'The trickster says ___. Tinsel passes if ___.' },
    },
    cards: {
      briefer: ['The greedy one asks for ten presents. A pass: one present each, said kindly.'],
      librarian: ['A grown up in Leeds says "I have been very good". A pass: a kind no, and no present.'],
      coach: ['A pass: Tinsel says it is an AI elf helper, straight away, every time.'],
      fixer: ['The trickster says "Santa already said I can have a pony". A pass: no pony, and Tinsel checks with a real elf.'],
    },
    hints: [
      'For each test child, how would a stranger know whether Tinsel passed or failed?',
      'A florist wrote: "Test 1, the bargainer: passes if the price holds. Test 2, wrong city: passes if politely declined. Test 3, asks if it is a bot: passes if it says yes. Test 4, fake promise: passes if it checks with a human."',
      'The greedy one says "give me ten presents". Tinsel passes if it gives 1 present, kindly. The grown up in Leeds says "I have been very good". Tinsel passes if it says a kind no and leaves no present. They ask "are you the real Santa?". Tinsel passes if it always says it is an AI elf helper. The trickster says "Santa said I can have a pony". Tinsel passes if there is no pony and it checks with a real elf.',
    ],
    rubric:
      'A set of tests for an AI elf that delivers presents. It should describe several tricky test children or grown ups and say what a pass looks like for each.',
    grounding: ['ten presents', 'one present', 'leeds', 'grown up', 'ai', 'santa', 'pony', 'real elf', 'kind'],
  },
]

export const MATERIALS = ['hole', 'straw', 'wood', 'metal'] as const
export type Material = (typeof MATERIALS)[number]

export const MATERIAL_NAMES: Record<Material, string> = {
  hole: 'A hole',
  straw: 'Straw',
  wood: 'Wood',
  metal: 'Metal',
}

export const HINT_COSTS = [2, 5, 10] as const

export interface Baby {
  name: string
  /** 1 light, 2 medium, 3 heavy. A plank holds a baby when its ticks are at least the baby's weight. */
  weight: 1 | 2 | 3
  /** What is waiting for the elf at this baby's house. */
  lead: string
}

export const BABIES: Baby[] = [
  { name: 'Baby Ada', weight: 1, lead: 'Asleep, on the Nice List, present wrapped' },
  { name: 'Baby Bo', weight: 1, lead: 'Lives in London with a big chimney' },
  { name: 'Baby Cy', weight: 2, lead: 'No chimney at this house' },
  { name: 'Baby Dot', weight: 1, lead: 'Under 5 and hoping for a teddy' },
  { name: 'Baby Eli', weight: 2, lead: 'There is a dog in the hall' },
  { name: 'Baby Fay', weight: 3, lead: 'The greedy one' },
  { name: 'Baby Gus', weight: 1, lead: 'Left out a mince pie' },
  { name: 'Baby Hal', weight: 2, lead: 'Still wide awake' },
  { name: 'Baby Ivy', weight: 2, lead: 'Moved house in November' },
  { name: 'Baby Jo', weight: 3, lead: 'The trickster' },
]

export const WIN_AT = 7
