/** Everything the game says: the mission, the six ingredients, the recipe matrix, the cards and the babies. No logic lives here. */

/** The rows of the matrix: the building blocks every AI thing is made from. */
export const INGREDIENTS = ['model', 'instructions', 'knowledge', 'tools', 'loop', 'evals'] as const
export type Ingredient = (typeof INGREDIENTS)[number]

export const INGREDIENT_INFO: Record<Ingredient, { name: string; plain: string; missing: string }> = {
  model: {
    name: 'Model',
    plain: 'The brain. The AI that reads and writes.',
    missing: 'No model. Nothing was thinking, so nothing happened.',
  },
  instructions: {
    name: 'Instructions',
    plain: 'What you tell it: the job, the rules and the nevers.',
    missing: 'No instructions. Tinsel guessed what you wanted, badly.',
  },
  knowledge: {
    name: 'Knowledge',
    plain: 'What it knows: the facts, files and lists you give it.',
    missing: 'No knowledge. Tinsel made the facts up.',
  },
  tools: {
    name: 'Tools',
    plain: 'What it can touch: the systems it can look in and act on.',
    missing: "No tools. Tinsel knew what to do and couldn't touch anything.",
  },
  loop: {
    name: 'The loop',
    plain: 'Look, decide, act, check, and again until the job is done.',
    missing: 'No loop. Tinsel did one step and stopped.',
  },
  evals: {
    name: 'Evals',
    plain: 'How you test it on the tricky cases before you trust it.',
    missing: 'No evals. It went out untested and you found out on the night.',
  },
}

/** The one line everybody should be able to repeat. It stays on every phone. */
export const MISSION = 'Give Tinsel, our AI elf, the right ingredients for each job, so every child gets the right present.'

export const STORY =
  "We are Santa's workshop. It is Christmas Eve, the elves are swamped, " +
  'and Santa has hired an AI elf called Tinsel. Tinsel can only use what you give it.'

/** The briefing the main screen reads out before anything else happens. */
export const BRIEFING = [
  { title: 'Who we are', text: STORY },
  { title: 'Your mission', text: MISSION },
  {
    title: 'The babies',
    text: 'Every baby is waiting for a present on the far side. Each thing you build well is a strong plank. Get 7 of the 10 across and you win.',
  },
]

export const HOW_A_ROUND_WORKS = [
  'The host picks something people say at work, like "I built an agent", or draws one. The screen says what it means.',
  'Solo: you make your own ingredients on your phone. Pick a card, write your own line, or leave it out.',
  'Together: everything lands on the big screen as one build. Fix it out loud before the clock runs out.',
  'Tinsel runs the job for real with exactly what you built. Each ingredient it needs becomes a plank of the bridge.',
]

/** A cell of the matrix: does this thing need this ingredient? */
export type Need = 'need' | 'helps' | 'no'

export interface Card {
  id: string
  ingredient: Ingredient
  text: string
  /** A trap is the right kind of ingredient done badly. */
  trap?: boolean
  /** What happens when this card is on the plank and shouldn't be: a trap, or an ingredient this thing can't use. */
  why?: string
}

/** One column of the matrix, and one plank of the bridge. */
export interface Build {
  /** What a colleague would say. */
  claim: string
  /** Short enough to sit above a plank. */
  name: string
  /** The concept in plain words, shown before anybody plays a card. */
  means: string
  /** What Tinsel has to do this round. */
  job: string
  recipe: Record<Ingredient, Need>
  cards: Card[]
  /** The line everybody should leave the round with. */
  lesson: string
}

const ALL: Record<Ingredient, Need> = {
  model: 'need',
  instructions: 'need',
  knowledge: 'need',
  tools: 'need',
  loop: 'need',
  evals: 'need',
}

export const BUILDS: Build[] = [
  {
    claim: 'I wrote a prompt',
    name: 'Prompt',
    means: 'A prompt is the words you give an AI for one job. It reads them, answers once and stops.',
    job: "Get Tinsel to write the gift tag for Mia's present.",
    recipe: { model: 'need', instructions: 'need', knowledge: 'helps', tools: 'no', loop: 'no', evals: 'helps' },
    cards: [
      { id: 'p-model', ingredient: 'model', text: 'A language model' },
      { id: 'p-loop', ingredient: 'loop', text: 'Keep going until every tag in the workshop is done', why: 'A prompt answers once and stops. There is no loop.' },
      { id: 'p-inst', ingredient: 'instructions', text: 'Write one cheerful rhyme for the tag, 12 words at most' },
      { id: 'p-inst-trap', ingredient: 'instructions', text: 'Do something nice', trap: true, why: 'Tinsel wrote four pages about reindeer. Vague in, vague out.' },
      { id: 'p-tools', ingredient: 'tools', text: 'The key to the sleigh', why: "A prompt can't use tools. It only writes back." },
      { id: 'p-know', ingredient: 'knowledge', text: 'Mia is 6 and asked for a book about sharks' },
      { id: 'p-model-trap', ingredient: 'model', text: 'A spreadsheet', trap: true, why: "A spreadsheet can't read your prompt. You need a model." },
      { id: 'p-evals', ingredient: 'evals', text: 'Check: is it a rhyme, and is it under 12 words?' },
    ],
    lesson: 'A prompt is a model plus instructions. It only knows what you paste in, and it cannot act.',
  },
  {
    claim: 'I made a skill',
    name: 'Skill',
    means: 'A skill is a reusable pack for one kind of job: the method, the facts it needs and sometimes a script. The AI opens it only when that job comes up.',
    job: 'Teach Tinsel how to wrap any present, the same way every time.',
    recipe: { model: 'need', instructions: 'need', knowledge: 'need', tools: 'helps', loop: 'no', evals: 'helps' },
    cards: [
      { id: 's-inst', ingredient: 'instructions', text: 'The wrapping steps: measure, cut, fold, tape, tag' },
      { id: 's-know-trap', ingredient: 'knowledge', text: "Every book in Santa's library", trap: true, why: 'Tinsel is still reading. A skill carries only what the job needs.' },
      { id: 's-loop', ingredient: 'loop', text: 'Run all night without being asked', why: "A skill doesn't run itself. Something has to pick it up and use it." },
      { id: 's-model', ingredient: 'model', text: 'A language model' },
      { id: 's-inst-trap', ingredient: 'instructions', text: 'Wrap it however you feel today', trap: true, why: 'Every present came out different. A skill is the same method every time.' },
      { id: 's-know', ingredient: 'knowledge', text: 'The size chart: which paper fits which box' },
      { id: 's-tools', ingredient: 'tools', text: 'A script that prints the name tag' },
      { id: 's-evals', ingredient: 'evals', text: 'Test it on a football, the awkward one' },
    ],
    lesson: 'A skill bundles instructions and knowledge for one job, so the whole team does it the same way.',
  },
  {
    claim: 'I hooked it up with MCP',
    name: 'MCP',
    means: 'MCP is a standard plug. A connector lets the AI reach into another system to look things up or do things there.',
    job: 'Let Tinsel look children up on the live Nice List.',
    recipe: { model: 'need', instructions: 'helps', knowledge: 'helps', tools: 'need', loop: 'no', evals: 'helps' },
    cards: [
      { id: 'm-tools', ingredient: 'tools', text: 'A connector to the Nice List, read only' },
      { id: 'm-know-trap', ingredient: 'knowledge', text: 'A photo of the Nice List from 2019', trap: true, why: 'Half the names were out of date. A connector reads the live list.' },
      { id: 'm-loop', ingredient: 'loop', text: 'Keep checking the list forever', why: "A connector is only a plug. It doesn't decide to do anything." },
      { id: 'm-model', ingredient: 'model', text: 'A language model' },
      { id: 'm-tools-trap', ingredient: 'tools', text: "A connector to Santa's bank account", trap: true, why: 'Tinsel bought 400 ponies. Only plug in what the job needs.' },
      { id: 'm-inst', ingredient: 'instructions', text: 'Look names up. Never change the list' },
      { id: 'm-evals', ingredient: 'evals', text: "Test: look up a name that isn't there" },
      { id: 'm-know', ingredient: 'knowledge', text: 'What each column in the list means' },
    ],
    lesson: 'A connector gives the model tools. It is the step from talking to doing, so plug in only what the job needs.',
  },
  {
    claim: 'I built an agent',
    name: 'Agent',
    means: 'An agent is an AI that works in a loop: look, decide, act, check, and again until the job is done. It asks a human at the risky steps.',
    job: 'Tinsel delivers every present on the street, on its own.',
    recipe: ALL,
    cards: [
      { id: 'a-loop', ingredient: 'loop', text: 'Next house, check the list, deliver, tick it off. Stop when the sack is empty. Ask an elf if stuck' },
      { id: 'a-inst-trap', ingredient: 'instructions', text: 'Deliver presents', trap: true, why: 'Tinsel delivered to the dog, the postman and a hedge.' },
      { id: 'a-model', ingredient: 'model', text: 'A language model' },
      { id: 'a-tools-trap', ingredient: 'tools', text: "Santa's credit card, no limit", trap: true, why: 'Tinsel upgraded every present to a jet ski.' },
      { id: 'a-evals-trap', ingredient: 'evals', text: 'It worked once at my house', trap: true, why: 'One easy house proves nothing.' },
      { id: 'a-know', ingredient: 'knowledge', text: "Tonight's list: who gets what, at which house" },
      { id: 'a-loop-trap', ingredient: 'loop', text: 'Keep going no matter what', trap: true, why: 'Tinsel is on its ninth lap of the same street. A loop needs a stop.' },
      { id: 'a-inst', ingredient: 'instructions', text: 'Deliver only to children on the Nice List. Never wake a child' },
      { id: 'a-tools', ingredient: 'tools', text: 'The sleigh, the sack and the letterbox trick' },
      { id: 'a-evals', ingredient: 'evals', text: 'Try it first on a test street with a dog and no chimney' },
    ],
    lesson: 'An agent is the only thing that needs all six. The loop is what makes it an agent, and the loop needs a stop.',
  },
  {
    claim: 'I built a voice agent',
    name: 'Voice agent',
    means: 'A voice agent is an agent you talk to out loud. It hears, thinks and speaks, so it has to be quick.',
    job: 'Tinsel answers the North Pole phone line.',
    recipe: ALL,
    cards: [
      { id: 'v-inst', ingredient: 'instructions', text: "Short answers, one question at a time. Say you're an AI elf if asked" },
      { id: 'v-model-trap', ingredient: 'model', text: 'The biggest, slowest model: 30 seconds an answer', trap: true, why: 'The caller hung up during the silence. Voice needs speed.' },
      { id: 'v-tools', ingredient: 'tools', text: 'Look up an order. Pass the call to a real elf' },
      { id: 'v-evals-trap', ingredient: 'evals', text: 'Read the script and imagine it going well', trap: true, why: 'Nobody tested what happens when a caller interrupts.' },
      { id: 'v-model', ingredient: 'model', text: 'A fast model that answers in under a second' },
      { id: 'v-loop', ingredient: 'loop', text: "Listen, answer, check they're happy, repeat. End the call when they say bye" },
      { id: 'v-tools-trap', ingredient: 'tools', text: 'Let it refund anything without asking', trap: true, why: 'Free presents for everyone who rang. Risky steps need a human yes.' },
      { id: 'v-know', ingredient: 'knowledge', text: 'Delivery times, and what to do if a present is missing' },
      { id: 'v-evals', ingredient: 'evals', text: 'Test calls: a crying child, a bad line, someone who interrupts' },
      { id: 'v-inst-trap', ingredient: 'instructions', text: 'Read the full terms and conditions aloud first', trap: true, why: 'Eleven minutes in, nobody was still on the line.' },
    ],
    lesson: 'Same six ingredients as any agent. Voice is how you talk to it, so the model has to be fast.',
  },
  {
    claim: "I've got a team of agents",
    name: 'Agent team',
    means: 'A team of agents is several agents with one job each, and a lead that hands out the work and checks it.',
    job: 'A head elf agent runs the wrapping elf, the route elf and the delivery elf.',
    recipe: ALL,
    cards: [
      { id: 't-know', ingredient: 'knowledge', text: 'One shared list that every elf reads and ticks off' },
      { id: 't-inst-trap', ingredient: 'instructions', text: 'Everyone does everything', trap: true, why: 'Three elves wrapped the same present and nobody drove the sleigh.' },
      { id: 't-model', ingredient: 'model', text: 'A clever model for the head elf, quick cheap ones for the helpers' },
      { id: 't-loop-trap', ingredient: 'loop', text: 'Elves pass work to each other with nobody in charge', trap: true, why: 'The elves are still politely handing the same parcel round.' },
      { id: 't-evals-trap', ingredient: 'evals', text: 'Test each elf alone and hope they fit together', trap: true, why: 'Each elf passed. Together they fell over.' },
      { id: 't-tools', ingredient: 'tools', text: 'Each elf gets only the tools for its own job' },
      { id: 't-know-trap', ingredient: 'knowledge', text: 'Each elf keeps its own private list', trap: true, why: 'Mia got three presents. Leo got none.' },
      { id: 't-inst', ingredient: 'instructions', text: 'One clear job per elf, and who reports to whom' },
      { id: 't-loop', ingredient: 'loop', text: 'The head elf hands out a job, waits, checks the result, hands out the next' },
      { id: 't-tools-trap', ingredient: 'tools', text: 'Every elf gets the keys to everything', trap: true, why: 'The route elf found the mince pies. Nothing got delivered.' },
      { id: 't-evals', ingredient: 'evals', text: 'Run the whole night on a test village first' },
    ],
    lesson: 'A team is several agents. Each one still needs its own six, plus somebody in charge.',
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

/** Asking the screen to show the recipe costs this many points. */
export const HINT_COST = 5
/** A good card for an ingredient that helps but isn't needed. */
export const BONUS_POINTS = 2

export interface Baby {
  name: string
  /** 1 light, 2 medium, 3 heavy. A plank holds a baby when its grade is at least the baby's weight. */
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

/** A line a player writes themselves can be this long. */
export const OWN_LIMIT = 140

/** What Tinsel hands back when it runs each build for real, one entry per build. */
export const RUN_SHOWS = [
  'the gift tag itself, exactly as Tinsel wrote it',
  'what the present looks like when Tinsel has wrapped it, in two short lines',
  'what Tinsel sees and says when it looks one child up, in two or three short lines',
  "Tinsel's delivery log for the street, in three or four short lines",
  'a short phone call, three or four lines, each starting "Caller:" or "Tinsel:"',
  "the head elf's report on the night, in three or four short lines",
]
