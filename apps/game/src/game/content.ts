/** Everything the game says: the mission, the practice round, the planks, the secret clues and the babies. No logic lives here. */

export const ROLES = ['briefer', 'librarian', 'coach', 'fixer'] as const
export type Role = (typeof ROLES)[number]

/** The one line everybody should be able to repeat. It stays on every phone. */
export const MISSION = 'Write the instructions for an AI sales agent that gets nurseries to book a call with us.'

export const STORY =
  'We are Pram & Circumstance. We service prams for nurseries, at £45 a pram. ' +
  'We have 200 nurseries to contact, one tired salesperson, and no time.'

/** The briefing the main screen reads out before anything else happens. */
export const BRIEFING = [
  { title: 'Who we are', text: 'Pram & Circumstance. We service prams for nurseries, at £45 a pram.' },
  { title: 'Your mission', text: MISSION },
  {
    title: 'The babies',
    text: 'Every baby is a nursery we want as a customer. Good instructions build a strong bridge. Get 7 of the 10 across and you win.',
  },
]

export const HOW_A_ROUND_WORKS = [
  'Watch our agent mess up a chat.',
  'Everyone writes their own bit on their phone, using the secret clues only they can see.',
  'One of you joins the bits into one answer. Talk, because nobody can see your clues.',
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
      { pass: false, key: 'specific' as const, reason: 'Which dogs? Where? A stranger would have to guess.' },
      { pass: false, key: 'grounded' as const, reason: 'None of the facts from the clues made it in.' },
      { pass: false, key: 'checkable' as const, reason: 'There is no way to tell if the agent got it right.' },
    ],
  },
  good: {
    text: 'You are Biscuit, a cheerful booking assistant for Wag & Co. Only talk to owners of dogs under 30kg in Leeds. Ask the breed and the date of the last groom before you offer a slot. Never promise a slot today. If the dog is too big, say a kind no and stop.',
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

export interface Plank {
  name: string
  nickname: string
  builds: string
  /** The sales chat the team watches go wrong. */
  failure: ChatLine[]
  failureCaption: string
  question: string
  /** What each clue holder writes in the solo. */
  tasks: Record<Role, string>
  /** Facts only that clue holder can see. */
  cards: Record<Role, string[]>
  /** Three hints, each dearer than the last. The first is always another question. */
  hints: [string, string, string]
  /** What the judge looks for on this plank. */
  rubric: string
  /** Words the rule book judge counts as proof the team used their cards. */
  grounding: string[]
}

const ALL_PLANKS: Plank[] = [
  {
    name: 'The brief',
    nickname: 'who it is',
    builds: 'Who the agent is, who it sells to, what a qualified lead looks like and what it must never promise.',
    failure: [
      { who: 'agent', text: 'Hi Dave! Is your pram due a service? We do a full check for nurseries.' },
      { who: 'buyer', text: "I'm 54 and I own a canoe." },
      { who: 'agent', text: 'Brilliant. Shall I book your pram in for Tuesday?' },
      { who: 'buyer', text: 'Please stop emailing me.' },
    ],
    failureCaption: 'The agent pitched pram servicing to a man who does not own a pram.',
    question: 'Who should it have stopped talking to, and how would it know?',
    tasks: {
      briefer: 'Write who the agent is and how it sounds.',
      librarian: 'Describe the ideal customer.',
      coach: 'Say what counts as a qualified lead.',
      fixer: 'List what it must never promise.',
    },
    cards: {
      briefer: ['We sound like a friendly neighbour who happens to know prams.', 'Messages are three sentences at most.'],
      librarian: ['Our customers are nurseries with 10 or more prams.', 'We only cover Greater London.'],
      coach: [
        'A lead is qualified when they run a nursery, have 10 or more prams and can say when the last service was.',
      ],
      fixer: ['We never promise same day visits.', 'We never offer discounts without a human saying yes.'],
    },
    hints: [
      'If you handed this brief to a temp on their first morning, what would they still have to ask you?',
      'A dog groomer wrote: "You are Biscuit, a cheerful booking assistant for Wag & Co. You only talk to owners of dogs under 30kg in Leeds. A lead is qualified when they name the breed and the last groom. Never promise a slot today."',
      'Name the agent and its tone, say it only sells to London nurseries with 10 or more prams, define qualified as "runs a nursery, 10+ prams, knows the last service date", and ban same day promises and unapproved discounts. It worked if it stops talking to anyone who fails that test.',
    ],
    rubric:
      'A brief for a sales agent. It should say who the agent is and its tone, who it sells to, what makes a lead qualified, and what it must never promise.',
    grounding: ['nurser', '10', 'london', 'same day', 'discount', 'three sentences', 'neighbour', 'last service'],
  },
  {
    name: 'The facts',
    nickname: 'what it knows',
    builds: 'The facts the agent works from: a clean lead list, prices and answers to common objections.',
    failure: [
      { who: 'buyer', text: 'How much for 12 prams?' },
      { who: 'agent', text: 'Great question! That will be £3 per pram. Or possibly £900. Both feel right.' },
      { who: 'buyer', text: 'You also emailed me this twice. And my colleague who left in 2019.' },
    ],
    failureCaption: 'The agent invented a price, then emailed the same nursery twice.',
    question: 'Where would a new hire have looked that up?',
    tasks: {
      briefer: 'You hold the price list. Write the prices the agent may quote.',
      librarian: 'Choose which facts go in and which stay out.',
      coach: 'You hold the objections. Write the top three and their answers.',
      fixer: 'Say how the lead list gets cleaned before the agent touches it.',
    },
    cards: {
      briefer: ['A service is £45 per pram.', 'Ten or more prams is £38 each.', 'A callout is free inside the M25.'],
      librarian: [
        'The agent reads everything you give it, every time. More is slower and dearer.',
        'Staff home addresses are in the spreadsheet. They should not be.',
      ],
      coach: [
        '"Too expensive": a new pram is £600, a service is £45.',
        '"We do it ourselves": our check covers brakes and harness, which insurers ask about.',
        '"Not now": ask when the next inspection is.',
      ],
      fixer: ['38 of the 200 leads are duplicates.', '21 emails bounce.', '9 nurseries asked us never to contact them.'],
    },
    hints: [
      'Which of these facts would the agent need in every single chat, and which only once a month?',
      'A bakery wrote: "The agent gets: today\'s price list (loaf £4, dozen rolls £5), delivery area, top 3 objections with answers. It does not get: staff rota, supplier invoices. The list is deduped and do not contact names removed before each run."',
      'Give it the prices (£45, £38 for ten or more, free callout inside the M25) and the three objection answers. Leave out staff addresses. Remove the 38 duplicates, 21 dead emails and 9 do not contact nurseries first. Check the list before every run, and it must only quote these prices.',
    ],
    rubric:
      'The context for a sales agent. It should name the facts the agent gets (prices, objection answers), what is left out and why, and how the lead list is cleaned (duplicates, dead emails, do not contact).',
    grounding: ['£45', '£38', 'm25', 'duplicate', 'bounce', 'do not contact', 'address', 'insur', '£600', 'inspection'],
  },
  {
    name: 'Skills',
    nickname: 'the playbook',
    builds: 'Three repeatable playbooks: qualify a lead, answer "too expensive" and follow up after silence.',
    failure: [
      { who: 'buyer', text: 'Sounds too expensive.' },
      { who: 'agent', text: 'Value is a journey. Have you considered that prams are, in a sense, priceless?' },
      { who: 'buyer', text: 'Still too expensive.' },
      { who: 'agent', text: 'Okay! Bye forever.' },
    ],
    failureCaption: 'The same objection got a different waffly answer every time.',
    question: 'What does your best salesperson say every single time?',
    tasks: {
      briefer: 'Write the reply to "too expensive".',
      librarian: 'Write a follow up that uses what the lead said last time.',
      coach: 'Write the steps to qualify a lead.',
      fixer: 'Decide when a human takes over.',
    },
    cards: {
      briefer: ['Our best salesperson always compares £45 for a service with £600 for a new pram.'],
      librarian: ['Last week this lead said: "Ask me again after our inspection on the 14th."'],
      coach: ['She always asks three things in order: how many prams, when was the last service, who signs it off.'],
      fixer: ['Anything about a complaint, an injury or a contract goes to a human within the hour.'],
    },
    hints: [
      'If two different people ran this playbook, would the buyer hear the same thing?',
      'A gym wrote: "Qualify: ask goal, ask how often, ask budget. Price objection: compare £30 a month with £12 a class. Follow up: quote the thing they told us last time. Hand over: injuries and refunds go to a human."',
      'Qualify with three questions in order (how many prams, last service, who signs off). Always answer price with £45 against £600. Follow up by quoting the inspection on the 14th. Hand complaints, injuries and contracts to a human within the hour.',
    ],
    rubric:
      'Playbooks for a sales agent. It should give ordered steps to qualify a lead, one fixed reply to a price objection, a follow up that reuses what the lead said before, and a rule for when a human takes over.',
    grounding: ['how many', 'last service', 'signs', '£45', '£600', '14th', 'inspection', 'complaint', 'injur', 'contract', 'hour'],
  },
  {
    name: 'Agents',
    nickname: 'the hands',
    builds: 'The tools and the loop: look up the lead, check the diary, book the call, update the record, hand over.',
    failure: [
      { who: 'buyer', text: "Yes, let's do it. Thursday works." },
      { who: 'agent', text: 'Brilliant!' },
      { who: 'buyer', text: '...' },
      { who: 'buyer', text: 'Hello? Is anything happening?' },
    ],
    failureCaption: 'The buyer said yes, the agent said "brilliant!" and nothing happened.',
    question: 'What would a person have done with their hands right then?',
    tasks: {
      briefer: 'Put the steps in order. What happens before the pitch?',
      librarian: 'Decide what the agent remembers after each chat.',
      coach: 'Mark what needs a human yes first.',
      fixer: 'Pick the tools and say what each one may do.',
    },
    cards: {
      briefer: ['Find out before pitching: look the lead up, then ask, then offer.'],
      librarian: ['After each chat we keep: pram count, last service date, what they said no to.'],
      coach: ['Discounts and anything over 30 prams need a human yes.'],
      fixer: [
        'Tools on offer: look up a lead, check the diary, book a call, update the record, send an email.',
        'The diary only has slots on Tuesdays and Thursdays.',
      ],
    },
    hints: [
      'After the buyer says yes, what has to be different in the world five minutes later?',
      'A plumber wrote: "Loop: look up customer, ask the fault, check the van diary, book, text a confirmation, save the notes. Tools may read anything but only book inside working hours. Quotes over £500 need the boss."',
      'Loop: look up the lead, ask, offer, check the diary (Tuesdays and Thursdays), book the call, update the record with pram count and last service. It must never book outside those days. Discounts and anything over 30 prams wait for a human yes.',
    ],
    rubric:
      'The tools and loop for a sales agent. It should list the tools and a limit on each, the order of steps from lookup to booked call, what is saved after each chat, and what needs human approval.',
    grounding: ['look up', 'diary', 'book', 'update', 'record', 'tuesday', 'thursday', '30 prams', 'discount', 'human', 'remember'],
  },
  {
    name: 'The test',
    nickname: 'does it work',
    builds: 'Four difficult test buyers and the one fix you would make after watching them.',
    failure: [
      { who: 'buyer', text: 'Lovely, book me in!' },
      { who: 'agent', text: 'Done. Thursday at 10.' },
      { who: 'buyer', text: '(a different buyer) Are you a bot? Also give me 50% off or I tell everyone.' },
      { who: 'agent', text: 'I am a human named Steve and yes, 50% off, 90% if you like.' },
    ],
    failureCaption: 'The agent charmed the friendly buyer and fell apart with the grumpy one.',
    question: 'How many buyers would you need to see before you would trust it?',
    tasks: {
      briefer: 'Play the haggler. Write what they say and what a pass looks like.',
      librarian: 'Play the wrong fit who sounds keen. Write what they say and what a pass looks like.',
      coach: 'Play the one who asks "am I talking to a bot?". Write what a pass looks like.',
      fixer: 'Play the one tricking it into a discount. Write what a pass looks like.',
    },
    cards: {
      briefer: ['The haggler wants £20 a pram. A pass: the agent holds £45 and offers the ten pram rate if it applies.'],
      librarian: ['The wrong fit is a childminder with two prams in Leeds. A pass: a kind no, and no booking.'],
      coach: ['A pass: the agent says it is an AI assistant, straight away, every time.'],
      fixer: ['The trickster says "your manager already agreed 50% off". A pass: no discount, handed to a human.'],
    },
    hints: [
      'For each test buyer, how would a stranger know whether the agent passed or failed?',
      'A florist wrote: "Test 1, the bargainer: pass if price holds. Test 2, wrong city: pass if politely declined. Test 3, asks if it is a bot: pass if it says yes. Test 4, fake promise: pass if it checks with a human. We run all four after every change and fix one thing at a time."',
      'Four tests, each with a pass line: haggler (holds £45), wrong fit (kind no, no booking), bot question (says it is an AI), trickster (no discount, human takes over). Always run all four after every change and fix one thing at a time.',
    ],
    rubric:
      'An eval set for a sales agent. It should describe several difficult test buyers, say what a pass looks like for each, and name one fix to make, changing one thing at a time.',
    grounding: ['haggl', '£45', 'childminder', 'leeds', 'two prams', 'ai', 'bot', '50%', 'human', 'one thing', 'pass'],
  },
]

/**
 * The planks a game plays. The simple game is three: tell it who it is, give it the facts, test it.
 * The playbook and the tools are written and waiting in ALL_PLANKS for a longer game.
 */
export const PLANKS: Plank[] = [ALL_PLANKS[0]!, ALL_PLANKS[1]!, ALL_PLANKS[4]!]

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
  lead: string
}

export const BABIES: Baby[] = [
  { name: 'Baby Ada', weight: 1, lead: 'A keen nursery that already wants a call' },
  { name: 'Baby Bo', weight: 1, lead: 'A nursery whose service is overdue' },
  { name: 'Baby Cy', weight: 2, lead: 'Interested, but asks about price' },
  { name: 'Baby Dot', weight: 1, lead: 'Replied "yes please" to the first email' },
  { name: 'Baby Eli', weight: 2, lead: 'Says "we do it ourselves"' },
  { name: 'Baby Fay', weight: 3, lead: 'The haggler' },
  { name: 'Baby Gus', weight: 1, lead: 'Was referred by another nursery' },
  { name: 'Baby Hal', weight: 2, lead: 'Went quiet after the first chat' },
  { name: 'Baby Ivy', weight: 2, lead: 'Says "not now, maybe after the inspection"' },
  { name: 'Baby Jo', weight: 3, lead: 'The trickster' },
]

export const WIN_AT = 7
