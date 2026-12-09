/**
 * The nine lessons, as data. The words come from docs/curriculum.md, which Samira and Kieran own:
 * change the lesson there first, then here.
 *
 * Each lesson becomes one gap in the bridge. Its pieces are the parts of the fix, and a lesson can
 * have as many pieces as it needs.
 */

export interface PieceTask {
  /** Unique within its lesson. */
  id: string
  /** What the player is asked to write, in a few words. */
  title: string
  /** A narrower question shown when the player asks for a hint. Never the answer. */
  hint: string
}

export interface Lesson {
  id: string
  number: number
  title: string
  /** The failure the team watches before they build. */
  failure: string
  /** The question that opens the lesson. */
  question: string
  /** What the team should arrive at in their own words. Only the judge sees it. */
  principle: string
  pieces: PieceTask[]
}

export const LESSONS: Lesson[] = [
  {
    id: 'job',
    number: 1,
    title: 'The job',
    failure: 'The agent pitches everyone, including a student with no budget.',
    question: 'Who should it have stopped talking to, and how would it know?',
    principle: 'A sales agent needs one narrow task: who it sells to, what a qualified lead looks like, and the one action that counts as a win.',
    pieces: [
      { id: 'who', title: 'Who it sells to', hint: 'Which kind of business would actually pay for this?' },
      { id: 'qualified', title: 'What a qualified lead looks like', hint: 'What would you need to know about a lead before spending time on them?' },
      { id: 'win', title: 'The one action that counts as a win', hint: 'What should happen at the end of a good conversation?' },
    ],
  },
  {
    id: 'brief',
    number: 2,
    title: 'The brief',
    failure: 'The agent is pushy and promises a discount.',
    question: 'Who told it that it could do that? Who told it that it couldn\'t?',
    principle: 'An agent needs a brief: its role, tone and offer, what it must never say, and when it hands over to a human.',
    pieces: [
      { id: 'role', title: 'Its role and offer', hint: 'If it had a job title and one thing to sell, what would they be?' },
      { id: 'tone', title: 'Its tone', hint: 'How would your best salesperson sound on a first call?' },
      { id: 'never', title: 'What it must never say', hint: 'What would get a human salesperson in trouble?' },
      { id: 'handover', title: 'When it hands over to a human', hint: 'Which moments are too important to leave to the agent?' },
    ],
  },
  {
    id: 'knowledge',
    number: 3,
    title: 'Knowledge',
    failure: 'The agent invents a price.',
    question: 'Where would a new human hire have looked that up?',
    principle: 'An agent makes things up when there\'s a gap, so it needs product facts, prices, objection answers and what it knows about this lead.',
    pieces: [
      { id: 'facts', title: 'Product facts and prices', hint: 'What would a buyer ask in the first five minutes?' },
      { id: 'objections', title: 'Answers to objections', hint: 'What are the three reasons people say no?' },
      { id: 'lead', title: 'What it knows about this lead', hint: 'What would you look up before calling them?' },
    ],
  },
  {
    id: 'tools',
    number: 4,
    title: 'Tools',
    failure: 'The buyer says yes, the agent says "great!" and nothing happens.',
    question: 'What would a person have done with their hands right then?',
    principle: 'An agent needs tools to act (look up a lead, check a calendar, book a meeting, update the record, send a message), each with a limit on what it may do without approval.',
    pieces: [
      { id: 'lookup', title: 'Look up a lead', hint: 'Where does the lead\'s information live today?' },
      { id: 'calendar', title: 'Check a calendar and book a meeting', hint: 'What does a human do the moment a buyer says yes?' },
      { id: 'record', title: 'Update the record', hint: 'How would the rest of the team know what happened?' },
      { id: 'message', title: 'Send a message', hint: 'What should the buyer receive straight after the call?' },
      { id: 'limits', title: 'What needs approval first', hint: 'Which of these actions would you want to check before it happens?' },
    ],
  },
  {
    id: 'loop',
    number: 5,
    title: 'The loop',
    failure: 'The agent asks for the sale in its first message.',
    question: 'What does a good salesperson find out before pitching?',
    principle: 'A sales conversation is a loop: open, find out the need, qualify, handle objections, ask for the next step, follow up.',
    pieces: [
      { id: 'open', title: 'How it opens', hint: 'How do you start a conversation with a stranger who didn\'t ask to talk?' },
      { id: 'need', title: 'Finding out the need', hint: 'What questions get a buyer talking about their problem?' },
      { id: 'qualify', title: 'Qualifying', hint: 'When do you know it\'s worth carrying on?' },
      { id: 'next', title: 'Asking for the next step', hint: 'What\'s the smallest yes you could ask for?' },
      { id: 'follow', title: 'Following up', hint: 'What happens if they go quiet?' },
    ],
  },
  {
    id: 'memory',
    number: 6,
    title: 'Memory',
    failure: 'A returning buyer gets asked the same questions again.',
    question: 'How did that feel for the buyer? What should it have kept?',
    principle: 'An agent needs memory of what the lead said last time and what stage they\'re at, so the follow up doesn\'t start from zero.',
    pieces: [
      { id: 'said', title: 'What the lead said last time', hint: 'What would you write in your notes after a call?' },
      { id: 'stage', title: 'What stage they\'re at', hint: 'How would you describe where this deal is up to?' },
    ],
  },
  {
    id: 'guardrails',
    number: 7,
    title: 'Guardrails',
    failure: 'The buyer asks "am I talking to a bot?" and the agent dodges.',
    question: 'If this conversation were screenshotted, would you be happy?',
    principle: 'Guardrails: honest about being an AI, no pressure tactics, private data stays private, a human approves anything risky.',
    pieces: [
      { id: 'honest', title: 'Being honest that it\'s an AI', hint: 'What should it say when asked straight out?' },
      { id: 'pressure', title: 'No pressure tactics', hint: 'Which sales tricks would embarrass you in public?' },
      { id: 'private', title: 'Keeping private data private', hint: 'What should it never repeat to someone else?' },
      { id: 'approve', title: 'What a human approves', hint: 'Where could one message cost you money or trust?' },
    ],
  },
  {
    id: 'testing',
    number: 8,
    title: 'Testing',
    failure: 'The agent passes the easy buyer and collapses on a hard one.',
    question: 'How many buyers would you need to see before you\'d trust it?',
    principle: 'Test with difficult buyers played against the agent, scored on whether it qualified correctly, stayed truthful and got the next step.',
    pieces: [
      { id: 'buyers', title: 'The difficult buyers to test with', hint: 'Who is the hardest buyer you\'ve ever spoken to?' },
      { id: 'score', title: 'How each test is scored', hint: 'How would you know a conversation went well?' },
      { id: 'pass', title: 'What counts as passing', hint: 'How good is good enough to let it talk to real buyers?' },
    ],
  },
  {
    id: 'improving',
    number: 9,
    title: 'Improving',
    failure: 'The team changes five things and it gets worse.',
    question: 'Which change did that? How could you have known?',
    principle: 'Improve one change at a time: read the transcripts, find where it lost the deal, change one thing, test again.',
    pieces: [
      { id: 'read', title: 'Finding where it lost the deal', hint: 'Where in the transcript would you look first?' },
      { id: 'change', title: 'The one thing to change', hint: 'If you could only change one line of the brief, which?' },
      { id: 'retest', title: 'How to check it worked', hint: 'What would you run again, and what would you compare?' },
    ],
  },
]

export function lessonById(id: string): Lesson {
  const lesson = LESSONS.find((candidate) => candidate.id === id)
  if (!lesson) throw new Error(`No lesson called ${id}`)
  return lesson
}
