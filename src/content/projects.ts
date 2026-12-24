/**
 * Project registry. Add an entry here and it appears on the index and gets its
 * own page at /work/<slug> via the shared template — no new components needed.
 */

export type Accent = 'sodium' | 'flare' | 'aqua';

export interface ProjectBlock {
  /** Section label, e.g. "The problem". Reads as prose, not a numbered step. */
  heading: string;
  body: string[];
}

export interface Project {
  slug: string;
  /** Placeholder copy from the original scaffold. Kept in the data, never rendered. */
  draft?: boolean;
  title: string;
  /** One line, lowercase, no period — sits under the title on the card. */
  tagline: string;
  year: string;
  role: string;
  status: 'Shipped' | 'In progress' | 'Archived' | 'Experiment';
  stack: string[];
  /** Its picture in the gallery. Without one it gets a painted scene. */
  thumb?: string;
  accent: Accent;
  /** Two or three sentences for the project page's opening. */
  summary: string;
  /** Optional hard numbers. Omit rather than inventing. */
  metrics?: { value: string; label: string }[];
  blocks: ProjectBlock[];
  links?: { label: string; href: string }[];
  /** Pulls the card to double width in the grid. Use for one or two, not all. */
  featured?: boolean;
  /** Optional real-output gallery, rendered below the blocks. */
  screenshots?: { src: string; alt: string }[];
}

const all: Project[] = [
  {
    slug: 'trend-pulse',
    title: 'Trend Pulse',
    tagline: 'a standing pipeline that finds what a market is about to buy',
    year: '2026',
    role: 'Design and build',
    status: 'In progress',
    stack: ['TypeScript', 'Claude Agent SDK', 'Next.js', 'Postgres'],
    thumb: '/projects/trend-pulse.png',
    accent: 'sodium',
    featured: true,
    summary:
      'A weekly pipeline that pulls live trending-product signals across six data providers for a given category and market, clusters them into named trends, and publishes a branded report — then folds the result into a cross-linked knowledge base that answers questions across every report ever run.',
    metrics: [
      { value: '6', label: 'signal providers per run' },
      { value: '98', label: 'trends tracked across 3 reports' },
      { value: '2', label: 'markets and categories launched with' },
    ],
    blocks: [
      {
        heading: 'The problem',
        body: [
          'Knowing what is about to trend in, say, water bottles in the Philippines means reading through search data, marketplace bestseller lists, and social signals by hand, every week, per market. Nobody was doing this consistently because it does not scale as a manual habit.',
          'A one-off report is also throwaway — the moment the next one runs, the last one is forgotten, so "have we seen this trend before, under a different name" has no answer.',
        ],
      },
      {
        heading: 'Approach',
        body: [
          'The pipeline runs as a set of cooperating agents: one collector per provider (Ensemble Data, SerpAPI, Oxylabs, Jungle Scout, SellerApp, TMAPI) fetches raw signals in parallel, a synthesizer dedupes and clusters them into scored, ranked trend categories with evidence products, and a report builder writes the copy and publishes it.',
          'Every finished report is then ingested into a markdown knowledge base — one file per trend, category, market, and brand, cross-linked wiki-style — so a recurring trend under a new name gets a new sighting appended to its existing file rather than a duplicate. A chat layer sits on top so teammates can ask "what\'s trending in Mexico" without reading raw JSON.',
        ],
      },
      {
        heading: 'Status',
        body: [
          'Running for beauty, water bottles, supplements, and men\'s hair loss across a handful of markets. The open question is provider coverage — some categories have thin signal from two or three of the six sources, and the synthesizer needs to say so explicitly rather than ranking on whatever data happened to show up.',
        ],
      },
    ],
    screenshots: [
      { src: '/projects/trend-pulse-mexico-supplements.jpg', alt: 'Mexico supplements trend report, week of June 25, 2026' },
      { src: '/projects/trend-pulse-thailand-hair-loss.jpg', alt: "Thailand men's hair loss trend report, week of June 29, 2026" },
      { src: '/projects/trend-pulse-philippines-tumblers.jpg', alt: 'Philippines water bottles & tumblers trend report, week of July 16, 2026' },
    ],
  },
  // Personal projects, newest first: this is their order in the gallery.
  {
    slug: "fta-dekho",
    title: "FTA Dekho",
    tagline: "will the trade deal make it cheaper?",
    year: '2026',
    role: 'Design and build',
    status: 'Shipped',
    stack: ["Next.js", "TypeScript", "MiniSearch", "Python"],
    thumb: '/projects/fta-dekho-tile.jpg',
    accent: 'aqua',
    summary:
      "A tracker for India’s trade deals. Search a car, a drink, any product or an HS code to see the import duty today and how the India-EU deal cuts it year by year, with every tariff figure linked to its official source.",
    metrics: [
      { value: "1,385", label: "sourced pages" },
      { value: "3", label: "deals tracked: EU, Canada, US" },
    ],
    blocks: [
      {
        heading: "The problem",
        body: [
          "Whether a trade deal makes a BMW or a bottle of wine cheaper is a simple question with its answer buried in hundreds of pages of tariff schedules, written for customs officers and sorted by HS code.",
        ],
      },
      {
        heading: "How it works",
        body: [
          "Python parsers read the official schedule PDFs into structured data, and a static site is built from that: one page per tariff heading, plus pages for cars and for each deal. There is no database, no login and no chatbot.",
          "A figure that can’t be verified is labelled as unverified rather than estimated.",
        ],
      },
      {
        heading: "Status",
        body: [
          "Search covers India-EU duties only, because the US and Canada have not published their tariff schedules yet. The India-EU deal is signed but not in force, so the cuts shown are what has been agreed, not what applies today.",
        ],
      },
    ],
    links: [{ label: 'Live', href: 'https://fta-dekho.vercel.app/' }],
    screenshots: [
      { src: '/projects/fta-dekho-search.jpg', alt: "Searching for BMW: the duty today and after the deal, model by model" },
    ],
  },
  {
    slug: "ezfilter",
    title: "ezfilter",
    tagline: "copy the look of any photo onto your own",
    year: '2026',
    role: 'Design and build',
    status: 'Shipped',
    stack: ["React", "TypeScript", "WebGL2", "FastAPI", "PyTorch"],
    thumb: '/projects/ezfilter-tile.jpg',
    accent: 'flare',
    summary:
      "Add a photo whose colors you love, then one of your own. ezfilter fits the look of the first and applies it to the second, offering a set of versions to pick from. Most run in your browser, so your photos stay on your device.",
    blocks: [
      {
        heading: "How it works",
        body: [
          "The browser engine fits tone curves and a 3D palette from color statistics, bakes them into a lookup table, and applies it live in WebGL. You can save the photo at full resolution or export the look as a LUT.",
          "A smarter mode pairs like with like: sky with sky, foliage with foliage, ground with ground, buildings with buildings. That one and a neural option run on a server, so those two do upload your photos.",
        ],
      },
    ],
    links: [{ label: 'Live', href: 'https://ezfilter-fawn.vercel.app/' }],
    screenshots: [
      { src: '/projects/ezfilter-home.jpg', alt: "Two photos in: the look you love, and the one to restyle" },
    ],
  },
  {
    slug: "accord",
    title: "Accord",
    tagline: "contract review against the deal you actually agreed",
    year: '2026',
    role: 'Design and build',
    status: 'Experiment',
    stack: ["React", "TypeScript", "Vite", "Gemini"],
    thumb: '/projects/accord-tile.jpg',
    accent: 'sodium',
    summary:
      "An AI contract review workspace for sourcing teams. It checks a supplier’s contract against the purchase order, the emails and the spec, shows the evidence for every mismatch, and holds signature until the blockers are fixed.",
    blocks: [
      {
        heading: "The problem",
        body: [
          "A contract can bill the 5,000-unit price on a 10,000-unit order, and nobody notices because the right price is in an email. The contract reads fine on its own; it is only wrong next to everything else that was agreed.",
        ],
      },
      {
        heading: "How it works",
        body: [
          "Each finding points to the exact line in each document that disagrees. You can read any document in place with the findings highlighted, turn a suggestion into a tracked change, or route a blocker to Legal.",
        ],
      },
      {
        heading: "Status",
        body: [
          "A clickable prototype. All the companies, people and contracts in it are fictional sample data.",
        ],
      },
    ],
    links: [{ label: 'Live', href: 'https://accord-delta-dusky.vercel.app/' }],
    screenshots: [
      { src: '/projects/accord-home.jpg', alt: "The contract queue, with blockers counted per contract (sample data)" },
    ],
  },
  {
    slug: "eyd",
    title: "Explore Your Data",
    tagline: "research answers that show you who disagreed",
    year: '2026',
    role: 'Design and build',
    status: 'Experiment',
    stack: ["React", "TypeScript", "Gemini", "TypeSafe Jev"],
    thumb: '/projects/eyd-tile.jpg',
    accent: 'aqua',
    summary:
      "A chat over a library of user studies. It answers with exact participant quotes, asks a clarifying question when yours is vague, and shows the strongest evidence against a claim as well as for it.",
    metrics: [
      { value: "40", label: "studies in the sample library" },
      { value: "178", label: "participants" },
    ],
    blocks: [
      {
        heading: "The idea",
        body: [
          "Most AI research tools summarize, and a summary hides disagreement. Here you can put a claim to the library and see which participants support it, which contradict it, and which never mentioned it.",
        ],
      },
      {
        heading: "How it works",
        body: [
          "The work is split three ways. One model writes the answers. A second makes the judgment calls, such as how each participant’s words bear on the claim. Plain code does the counting, so a model never produces a number.",
        ],
      },
      {
        heading: "Status",
        body: [
          "A working prototype. The studies and participants are fictional.",
        ],
      },
    ],
    links: [{ label: 'Live', href: 'https://eyd-prototype.vercel.app/' }],
    screenshots: [
      { src: '/projects/eyd-home.jpg', alt: "One question box over the whole library" },
    ],
  },
  {
    slug: "research-copilot",
    title: "Research Copilot",
    tagline: "every claim linked to the person who said it",
    year: '2026',
    role: 'Design and build',
    status: 'Experiment',
    stack: ["Python", "FastAPI", "Gemini", "TypeSafe Jev"],
    thumb: '/projects/research-copilot-tile.jpg',
    accent: 'flare',
    summary:
      "A question-and-answer tool for user research, and the forerunner of Explore Your Data. It answers only from the studies it holds, links each claim to its source quote, and tells you when a question is out of scope.",
    metrics: [
      { value: "40", label: "studies in the library" },
      { value: "182", label: "participants" },
    ],
    blocks: [
      {
        heading: "How it works",
        body: [
          "Every question is routed first: some need the catalogue, some need a count, some need quotes. Excerpts are then checked for whether they are relevant and actually contain evidence.",
          "If nothing passes, it says there isn’t enough evidence instead of writing an answer. Each source opens at its place in the transcript.",
        ],
      },
    ],
    links: [{ label: 'Live', href: 'https://research-copilot-nine.vercel.app/' }],
    screenshots: [
      { src: '/projects/research-copilot-home.jpg', alt: "Starting points, including one that is deliberately out of scope" },
    ],
  },
  {
    slug: 'sprite-mart',
    title: 'Sprite Mart',
    tagline: 'a character stays the character across every pose',
    year: '2026',
    role: 'Design and build',
    status: 'In progress',
    stack: ['TypeScript', 'Next.js', 'Gemini', 'ONNX'],
    thumb: '/projects/sprite-mart.png',
    accent: 'flare',
    summary:
      'A pixel-art sprite generator: describe a character once, then generate Idle, Run, Jump, and Attack poses that are recognizably the same character with a real transparent background, not a flat color a game engine has to key out by hand.',
    blocks: [
      {
        heading: 'The problem',
        body: [
          'Image models are good at a single sprite and bad at a set. Ask for "the same knight, now jumping" and you get a different knight — different palette, different proportions, different armor — which is useless for a sprite sheet where every pose has to read as one character.',
          'The models also can\'t emit a real alpha channel. They paint a background color instead, and naive keying leaves feathered, speckled edges that look wrong at pixel-art scale.',
        ],
      },
      {
        heading: 'Approach',
        body: [
          'The first generated sprite is locked as a character reference; every later pose is sent back to the image model with that reference image and an instruction to keep the character and change only the pose, so identity holds across the set.',
          'Backgrounds are stripped server-side with ML background removal, then the alpha channel is binarized to a hard 0/255 cutoff so edges stay crisp instead of feathered, and a connected-component despeckle pass drops the halo of stray pixels segmentation leaves behind.',
        ],
      },
      {
        heading: 'Status',
        body: [
          'Character consistency and real transparency both work end to end. Open problems: the background-removal model is AGPL-licensed, fine for a prototype but blocking for any commercial release; output is 1024×1024 and CSS-pixelated rather than true NxN pixel art; and the character reference lives in memory only, so it\'s gone on refresh — no accounts or storage yet.',
        ],
      },
    ],
    links: [{ label: 'Live', href: 'https://sprite-mart.vercel.app/' }],
  },
  {
    slug: "diff-viz",
    title: "diff-viz",
    tagline: "merges to main, turned into launch posts",
    year: '2026',
    role: 'Design and build',
    status: 'Shipped',
    stack: ["Next.js", "Claude", "Playwright", "Postgres", "Inngest"],
    thumb: '/projects/diff-viz-tile.jpg',
    accent: 'sodium',
    summary:
      "diff-viz watches merges to main, keeps only the changes a user would notice, screenshots the live product, and drafts a changelog entry plus X and LinkedIn posts. Nothing goes out until you approve it.",
    blocks: [
      {
        heading: "The problem",
        body: [
          "Shipping is the easy part. Telling anyone about it is a separate job that comes after the interesting work is done, so it rarely happens.",
        ],
      },
      {
        heading: "How it works",
        body: [
          "Connect one repository and point it at your live product. Merges are filtered for user-visible changes, batched into a daily or weekly update, and paired with fresh screenshots.",
          "Every draft lands in an approval inbox first. It never posts by itself.",
        ],
      },
    ],
    links: [{ label: 'Live', href: 'https://diff-viz.vercel.app/' }],
    screenshots: [
      { src: '/projects/diff-viz-home.jpg', alt: "The diff-viz landing page" },
    ],
  },
  {
    slug: 'flores',
    title: 'Flores',
    tagline: 'a tiny quiz for two people, ending in one bouquet',
    year: '2026',
    role: 'Design and build',
    status: 'Shipped',
    stack: ['Next.js', 'React', 'Vercel'],
    thumb: '/projects/flores-tile.jpg',
    accent: 'flare',
    summary:
      'Eleven either-or questions decide which flower you are — botanical name, four trait tags and a line of handwriting on a pressed-specimen card. Then you send the card to one person, they answer the same eleven, and the two flowers are tied into a single bouquet addressed to both of you.',
    metrics: [
      { value: '11', label: 'either-or questions' },
      { value: '2', label: 'people to a vase' },
      { value: '0', label: 'accounts or sign-ups' },
    ],
    blocks: [
      {
        heading: 'The idea',
        body: [
          'Personality quizzes end where they are least interesting: at your own result. Flores treats the result as half of something — a flower is a nice thing to be told you are, but it only becomes a gift once it is beside someone else’s.',
          'So the quiz is built to be handed on. The result card has one button on it, and that button is addressed to a specific person by name.',
        ],
      },
      {
        heading: 'How it works',
        body: [
          'Eleven forced-choice questions, two options each, no scoring shown while you answer — "there are no wrong answers, only slightly suspiciously specific ones". The result is a pressed-flower card: the common name, the Latin binomial, four trait chips, and a handwritten line that reads like a field note rather than a horoscope.',
          'Every screen is a URL, so the whole thing runs without accounts or a database. Your flower lives at /f/<flower>, the invitation you send at /with/<flower>, and the finished pair at /b/<flower>-<flower>, with both first names carried in the query string. Names are optional — there is a skip on every step that asks for one.',
          'When the second person finishes, the two illustrations are composed into one vase, tied with a ribbon, and captioned with a line that reads both flowers against each other. The image can be downloaded or passed on.',
        ],
      },
      {
        heading: 'What it gets right',
        body: [
          'The restraint. It is warm without being cute: a single muted palette, one display serif, a mono voice for the labels, and paper textures that stay in the background. Nothing on screen asks for an email address.',
          'The copy carries the whole product. Every question is a small scene rather than a trait ("the room is filling up. you…"), and the pairing text is written to flatter both people at once instead of scoring their compatibility.',
        ],
      },
    ],
    links: [{ label: 'Live', href: 'https://duo-bouquet.vercel.app/' }],
    screenshots: [
      { src: '/projects/flores-landing.jpg', alt: 'Flores landing page — "Which flower are you?"' },
      { src: '/projects/flores-quiz.jpg', alt: 'One of the eleven either-or questions' },
      { src: '/projects/flores-flower.jpg', alt: 'A result card: Red Rose, Rosa gallica, with trait chips' },
      { src: '/projects/flores-bouquet.jpg', alt: 'Two flowers tied into one bouquet for both people' },
    ],
  },
  {
    slug: "macro-max",
    title: "MacroMax",
    tagline: "type what you ate, get your macros",
    year: '2026',
    role: 'Design and build',
    status: 'Shipped',
    stack: ["Next.js", "TypeScript", "Firebase", "OpenAI"],
    thumb: '/projects/macro-max-tile.jpg',
    accent: 'aqua',
    summary:
      "A macro tracker you talk to normally. Type what you ate in plain language and AI works out the foods and estimates the macros, then your day fills in as activity rings and charts.",
    blocks: [
      {
        heading: "The problem",
        body: [
          "Tracking macros dies the moment logging a meal takes longer than eating it. Searching a food database and weighing portions is exactly that kind of work.",
        ],
      },
      {
        heading: "How it works",
        body: [
          "One text box replaces the food search. There is no account to create: it signs you in anonymously and keeps your profile and daily logs private to you.",
        ],
      },
    ],
    links: [{ label: 'Live', href: 'https://macro-max.vercel.app/' }],
  },
  {
    slug: "cloth-board",
    title: "Cloth Board",
    tagline: "a moodboard for clothes you might actually buy",
    year: '2026',
    role: 'Design and build',
    status: 'Shipped',
    stack: ["React", "TypeScript", "Vite", "Zustand"],
    accent: 'flare',
    summary:
      "A canvas for planning outfits. Paste a product URL and it pulls in the item and its price, then arrange everything into sections.",
    blocks: [
      {
        heading: "The problem",
        body: [
          "Moodboards for clothes usually mean screenshots scattered across a camera roll, with no price and no way back to the shop.",
        ],
      },
      {
        heading: "How it works",
        body: [
          "Paste a link to add an item, drag it where you want it, and draw sections to group outfits. The board starts empty, so have a product link ready.",
        ],
      },
    ],
    links: [{ label: 'Live', href: 'https://cloth-board.vercel.app/' }],
  },
  {
    slug: 'ledger',
    draft: true,
    title: 'Ledger',
    tagline: 'quote reconciliation for buyers who live in spreadsheets',
    year: '2025',
    role: 'Design and build',
    status: 'Shipped',
    stack: ['TypeScript', 'Next.js', 'Postgres', 'DuckDB'],
    thumb: '/projects/ledger.png',
    accent: 'sodium',
    featured: true,
    summary:
      'Buyers were comparing supplier quotes by hand in Excel, one tab per supplier. Ledger ingests the quotes however they arrive and lines them up against the original request so the differences are the only thing on screen.',
    metrics: [
      { value: '400+', label: 'line items per sheet' },
      { value: '9 min', label: 'median review, from 2 hrs' },
      { value: '6', label: 'input formats accepted' },
    ],
    blocks: [
      {
        heading: 'The problem',
        body: [
          'A sourcing request goes out as a structured sheet and comes back as whatever the supplier felt like sending: a rewritten spreadsheet, a PDF, sometimes a photo of a printout. Buyers were rebuilding a comparison table by hand for every deal.',
          'The naive fix is a strict upload template. Suppliers ignore templates, so that just moves the manual work onto the person chasing them.',
        ],
      },
      {
        heading: 'Approach',
        body: [
          'Accept anything, then make correction cheap. Every ingested cell keeps a pointer back to where it came from, so when the parser guesses wrong the buyer sees the original next to the guess and fixes it in one keystroke.',
          'Comparison runs in DuckDB in the browser. Once the quotes are aligned, re-pivoting 400 rows across eight suppliers is instant, which is what makes the tool feel like a spreadsheet rather than a form.',
        ],
      },
      {
        heading: 'What I would change',
        body: [
          'Confidence scores were surfaced too early. Buyers either trusted them completely or ignored them entirely, and neither is useful. Showing the source excerpt instead moved the needle far more than showing a number.',
        ],
      },
    ],
  },
  {
    slug: 'growth-secretary',
    title: 'Growth Secretary',
    tagline: 'an ops assistant that reads an order update and tells you the next move',
    year: '2026',
    role: 'Design and build',
    status: 'Shipped',
    stack: ['Gemini', 'Vercel Edge Functions', 'HTML/JS'],
    thumb: '/projects/growth-secretary.png',
    accent: 'aqua',
    summary:
      'A B2B sourcing team runs each order through a 20-step operating model spanning a CRM, a sourcing platform, spreadsheets, and Slack. Growth Secretary takes a plain-text update from a growth lead, resolves it against the model, and returns one decision card: what step this is, what happens next, and what to prep — never a blocker.',
    blocks: [
      {
        heading: 'The problem',
        body: [
          'The operating model was correct but lived only in people\'s heads: which of four order lanes an update belonged to, which of eight recurring jobs it triggered, and which system of record needed updating. Growth leads either knew this cold or asked around, and every order touched five different systems that did not talk to each other.',
        ],
      },
      {
        heading: 'Approach',
        body: [
          'Modeled the operating model explicitly first — as an interactive HTML deck mapping every party, system, and pain point across current and future state — before writing any assistant logic, so the assistant\'s reasoning had a spec to be checked against rather than being reverse-engineered from chat transcripts.',
          'The assistant itself is a single long system prompt encoding the four order lanes, the twenty-step sequence, and the eight jobs, plus worked examples per job. It grounds each message to an order ID, infers the lane and step, and drafts the artifacts (Slack posts, payment-doc checklists) for the lead to send — flagging missing inputs rather than stopping.',
        ],
      },
      {
        heading: 'Status',
        body: [
          'Shipped as a chat tool the team uses directly. The open piece is the cost/ROI model quantifying time freed per lead — the assistant work came first because it was the part that could be validated by using it.',
        ],
      },
    ],
    links: [{ label: 'Live demo', href: 'https://sourcy-growth-secretary.vercel.app' }],
  },
  {
    slug: 'spec-diff',
    draft: true,
    title: 'Spec Diff',
    tagline: 'catches the revision nobody mentioned',
    year: '2025',
    role: 'Build',
    status: 'Shipped',
    stack: ['Python', 'pdfplumber', 'Postgres'],
    thumb: '/projects/spec-diff.png',
    accent: 'flare',
    summary:
      'Product specs get revised in place and re-sent without a changelog. Spec Diff compares any two revisions of a spec document and reports what actually moved — dimensions, tolerances, materials — ignoring reflowed layout.',
    metrics: [
      { value: '12k', label: 'documents indexed' },
      { value: '31', label: 'silent revisions caught in month one' },
    ],
    blocks: [
      {
        heading: 'The problem',
        body: [
          'A supplier sends revision C. Nothing in the filename or the email says which of the 40 fields changed from revision B. Someone finds out at the sampling stage, which is the expensive place to find out.',
        ],
      },
      {
        heading: 'Approach',
        body: [
          'Text diffing was useless — regenerated PDFs reflow constantly, so every line looks changed. Instead the extractor pulls specs into a normalised field map with units resolved, then diffs the maps. A tolerance written as "±0.5mm" and "+/- 0.5 mm" has to compare equal or the output is noise.',
          'The report leads with the fields that carry cost or tooling implications, because that is the question the reader actually has.',
        ],
      },
    ],
  },
  {
    slug: 'freight',
    draft: true,
    title: 'Freight Napkin',
    tagline: 'landed cost while the buyer is still on the call',
    year: '2024',
    role: 'Design and build',
    status: 'Shipped',
    stack: ['TypeScript', 'Remix', 'Redis'],
    thumb: '/projects/freight.png',
    accent: 'sodium',
    summary:
      'A landed-cost estimator built for speed of answer over precision. Unit price is the easy part; duty, freight mode and carton maths are where the margin actually goes, and buyers needed a number in seconds, not a quote request.',
    blocks: [
      {
        heading: 'The problem',
        body: [
          'Getting a real freight quote takes a day. Buyers were making go/no-go calls on unit price alone and getting surprised by landed cost later.',
        ],
      },
      {
        heading: 'Approach',
        body: [
          'Deliberately an estimate, and it says so. The interface shows the assumption stack — carton fill, mode, duty rate — with every input editable inline, so a buyer can see which guess is carrying the answer and tighten just that one.',
          'Being visibly approximate turned out to be the feature. A tool that admits a ±15% band gets used for screening; one that presents a false exact number gets distrusted after the first miss.',
        ],
      },
    ],
  },
  {
    slug: 'atlas',
    draft: true,
    title: 'Supplier Atlas',
    tagline: 'one supplier record instead of nine',
    year: '2024',
    role: 'Build',
    status: 'In progress',
    stack: ['Python', 'Postgres', 'pgvector'],
    thumb: '/projects/atlas.png',
    accent: 'aqua',
    summary:
      'The same factory existed nine times across our systems under nine spellings. Atlas resolves supplier identity across sources and keeps a single record with its history intact, so "have we worked with them before" has an answer.',
    metrics: [
      { value: '9→1', label: 'records per real supplier' },
      { value: '2.3k', label: 'entities resolved' },
    ],
    blocks: [
      {
        heading: 'The problem',
        body: [
          'Supplier names are entered by humans in a hurry, transliterated inconsistently, and change when a company restructures. Exact matching finds nothing; fuzzy matching alone merges two genuinely different factories in the same industrial park, which is worse than doing nothing.',
        ],
      },
      {
        heading: 'Approach',
        body: [
          'Blocking on strong signals first — registration numbers, addresses, contact domains — then embeddings for the remainder, then a human queue for anything under the threshold. Merges are reversible and audited, because an unreviewable merge in a system of record is a liability.',
        ],
      },
      {
        heading: 'Status',
        body: [
          'Running against production data with the review queue staffed. The open question is decay: records go stale and I do not yet have a good signal for when a resolved identity should be re-examined.',
        ],
      },
    ],
  },
  {
    slug: 'quota',
    draft: true,
    title: 'Quota',
    tagline: 'a scheduler that explains its own decisions',
    year: '2023',
    role: 'Build',
    status: 'Archived',
    stack: ['Go', 'Postgres'],
    thumb: '/projects/quota.png',
    accent: 'aqua',
    summary:
      'An allocation service that split incoming orders across factories under capacity and lead-time constraints, and — the part that mattered — wrote down why each order landed where it did.',
    blocks: [
      {
        heading: 'The problem',
        body: [
          'The original allocator was correct and completely opaque. When an order went to a slower factory, nobody could reconstruct the reason, so operators stopped trusting it and started overriding by hand.',
        ],
      },
      {
        heading: 'Approach',
        body: [
          'Every allocation emits the binding constraint alongside the decision: which capacity ceiling or lead-time floor forced it. Override rates dropped once operators could see that the scheduler already knew what they were about to tell it.',
        ],
      },
      {
        heading: 'Why archived',
        body: [
          'Superseded when order volume outgrew the assumption that allocation could run synchronously. The explanation format survived into its replacement, which I think was the actual contribution.',
        ],
      },
    ],
  },
  {
    slug: 'moodboard',
    draft: true,
    title: 'Swatch',
    tagline: 'colour matching that accounts for the screen',
    year: '2023',
    role: 'Side project',
    status: 'Experiment',
    stack: ['TypeScript', 'WebGL', 'colour science'],
    thumb: '/projects/moodboard.png',
    accent: 'flare',
    summary:
      'A weekend experiment in matching physical fabric swatches to on-screen colour, and a lesson in how much of perceived colour is the viewing environment rather than the pigment.',
    blocks: [
      {
        heading: 'The idea',
        body: [
          'Buyers approve colour on uncalibrated laptops in mixed lighting, then get samples that look wrong. I wanted to know how far software could close that gap.',
        ],
      },
      {
        heading: 'What I learned',
        body: [
          'Not very far, without a reference. Matching in a perceptually uniform space (Oklab) beat sRGB comfortably, but the dominant error term is ambient light and display profile, not the maths. Shipping a paper reference card with the sample would outperform anything I could do in the browser.',
          'Kept as an experiment because the honest conclusion was that this is not a software problem.',
        ],
      },
    ],
  },
];

export const projects: Project[] = all.filter((p) => !p.draft);

export function getProject(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug);
}
