// Personal Information - CUSTOMIZE THIS!
export const personalInfo = {
  // Basic Info
  username: "ajith", // Used in terminal display (username@computer)
  computerName: "portfolio", // Used in terminal display (username@computer)

  // Social Links
  socialLinks: {
    github: "https://github.com/Ajith-Bondili",
    linkedin: "https://www.linkedin.com/in/ajith-bondili/",
    x: "https://x.com/AjithBondili",
  },

  // Usernames for API integrations
  githubUsername: "Ajith-Bondili", // Used in /api/github-activity
  leetcodeUsername: "Ajxpert", // Used in /api/leetcode to fetch your stats

  // School identity block for "me" section
  school: {
    name: "University of Waterloo",
    program: "B.S. Computer Science",
    logoDitherPath: "/waterloo_logo_transparent_crest.png",
  },

  // About Me - Each string is a paragraph
  aboutMe: [
    "hi, i'm ajith bondili. obsessed with ai, agents, and whatever's shipping next. i think we're in one of those rare moments where everything is changing at once and i want to be building in the middle of it.",
    "outside of that: home lab nerd, openclaw dabbler, project tinkerer, gym-rat, podcast enjoyer, UFC fan :)",
  ],
};

export const experiencesData = [
  {
    title: "Software Engineer @ Abundant",
    window: "Abundant",
    date: "Sept 2026 - Present",
    description:
      "Building RL environments for frontier labs. Doing research on multi-turn and multi-agent behaviours, working on SWE Marathon, and building out simulation infra and evals.",
    image: "/efecto-abundant.png",
    links: [{ name: "Abundant", url: "https://abundant.ai" }],
  },
  {
    title: "Machine Learning Engineering @ Shopify",
    window: "Shopify",
    date: "Jan 2026 - Apr 2026",
    description:
      "Part of the Dev AI team at Shopify, worked on an AI-powered PR reviewer and Code Scans to upkeep the monorepo's health. Built and optimized the batching algorithm at the core of the system, and touched upon context engineering, model work, and applied ML work.",
    image: "/efecto-shopify logo.png",
    links: [{ name: "Shopify", url: "https://www.shopify.com" }],
  },
  {
    title: "Research Assistant @ University of Waterloo",
    window: "UWaterloo",
    date: "Sept 2025 - Dec 2025",
    description:
      "Researched LLM safety, co-authoring SafeGuard, a modular multi-agent framework for evaluating harmful content in language models. Fine-tuned LoRA critic models and built the aggregation layer behind release/refusal decisions.",
    image: "/efecto-waterloo.png",
    links: [
      { name: "Implementation", url: "https://github.com/SohamNagi/ArmyOfSafeguards" },
    ],
  },
  {
    title: "AI Software Engineer @ FriedmannAI",
    window: "FriedmannAI",
    date: "May 2025 - Sept 2025",
    image: "/efecto-friedmannai.png",
    description:
      "Built a portfolio management dashboard from the ground up and developed multi-step agentic pipelines alongside IBM engineers. Mostly full stack and applied AI work.",
    links: [{ name: "FriedmannAI", url: "https://www.friedmann.ai/" }],
  },
  {
    title: "Machine Learning Engineer @ WAT.ai",
    window: "WAT.ai",
    date: "Mar 2025 - Sept 2025",
    image: "/efecto-watai.png",
    description:
      "Built emotion classification models for a journaling app and an end-to-end data pipeline to generate synthetic training samples.",
    links: [{ name: "WAT.ai", url: "https://watai.ca/" }],
  },
  {
    title: "Software Engineer @ Cita Marketplace",
    window: "Cita Marketplace",
    date: "May 2024 - Aug 2024",
    image: "/efecto-cita.png",
    description:
      "Built out backend features, wrote unit tests, and helped streamline the deployment pipeline.",
    links: [{ name: "Cita Marketplace", url: "https://www.citamarketplace.com/" }],
  },
];

export const projectsData = [
  {
    title: "arXivisual",
    demo: "descent" as const,
    hackathon: "TartanHacks",
    hackathonWon: true,
    window: "arXivisual",
    date: "2026",
    stats: "20k+ users  ·  140+ stars ·  1M+ views",
    video: "/projects-media/ArXivisual.mp4",
    description:
      "Converts complex arXiv research papers into simple animated visual explanations.",
    links: [
      {
        name: "Live",
        url: "https://www.arxivisual.org/",
      },
      {
        name: "GitHub",
        url: "https://github.com/rajshah6/arXivisual",
      },
    ],
  },
  {
    title: "Assembl3D",
    demo: "chair" as const,
    hackathon: "CalHacks",
    window: "Assembl3D",
    date: "2025",
    image: "/projects-media/Assembl3d.gif",
    description:
      "Transforms IKEA PDF manuals into interactive 3D assembly guides with step-by-step scene rendering. Extracts parts, tools, and instructions, then maps them into scenes.",
    links: [
      {
        name: "GitHub",
        url: "https://github.com/rajshah6/assembl3D",
      },
    ],
  },
  {
    title: "PrepPal",
    demo: "interview" as const,
    hackathon: "UofTHacks",
    window: "PrepPal",
    date: "2025",
    image: "/projects-media/Prepal.png",
    description:
      "Interview prep bot to help with behavioral Q&A, giving you feedback to improve on.",
    links: [
      {
        name: "GitHub",
        url: "https://github.com/Ajith-Bondili/PrePal",
      },
    ],
  },
  {
    title: "CodeMentor",
    demo: "binarySearch" as const,
    window: "CodeMentor",
    date: "2025",
    image: "/projects-media/codementors.png",
    description:
      "A personalized coding tutor to make my exam prep more enjoyable :)",
    links: [
      { name: "Live", url: "https://cf-ai-codementor.pages.dev" },
      { name: "GitHub", url: "https://github.com/Ajith-Bondili/cf_ai_project" },
    ],
  },
  {
    title: "Website Cloner",
    demo: "clone" as const,
    window: "Website Cloner",
    date: "2025",
    description:
      "Clone any website you love—instantly! Dives deep into obfuscated DOMs, scrapes layers, and reconstructs landing pages as editable building blocks so you can prototype fast (and shamelessly borrow your favorite sites ;).",
    links: [{ name: "GitHub", url: "https://github.com/Ajith-Bondili/Website-Cloner" }],
  },
  {
    title: "Spell-check",
    demo: "spelling" as const,
    window: "Spell-check",
    date: "2025",
    description:
      "A privacy-first autocorrect system that runs fully on localhost. No cloud calls. No remote model dependency. Fast typo correction + rule-based context disambiguation.",
    links: [{ name: "GitHub", url: "https://github.com/Ajith-Bondili/Spell-check" }],
  },
  {
    title: "Stroop Effect Game",
    demo: "stroop" as const,
    window: "Stroop Effect Game",
    date: "2024",
    image: "/projects-media/stroop-effect-game.png.png",
    description:
      "A psychological test where players must process conflicting information between text and color. It offers different levels of difficulty for solo or for local two-player versus type games. The layout of the game was inspired by the minigame design in Outlast Trials.",
    links: [
      { name: "Live", url: "https://stroop-effect-game.vercel.app/" },
      { name: "GitHub", url: "https://github.com/Ajith-Bondili/Stroop-Effect-Game" },
    ],
  },
];

// Songs in the music widget. Hand-picked rather than live: Last.fm's API now needs a
// paid Pro key and Spotify's image links expire, so the covers are kept in public/music/.
export const staticRecentTracks = {
  tracks: [
    {
      id: "2A5cwtDZpk7RvsPolrF4UL",
      name: "Excavator",
      artists: ["Don Toliver"],
      album: "OCTANE",
      album_image: "/music/excavator.jpg",
      spotify_url: "https://open.spotify.com/track/2A5cwtDZpk7RvsPolrF4UL",
      preview_url: null,
      played_at: null,
    },
    {
      id: "7JXZq0JgG2zTrSOAgY8VMC",
      name: "Jungle",
      artists: ["Drake"],
      album: "If You're Reading This It's Too Late",
      album_image: "/music/jungle.jpg",
      spotify_url: "https://open.spotify.com/track/7JXZq0JgG2zTrSOAgY8VMC",
      preview_url: null,
      played_at: null,
    },
    {
      id: "1gihuPhrLraKYrJMAEONyc",
      name: "Feel So Close",
      artists: ["Calvin Harris"],
      album: "18 Months",
      album_image: "/music/feel-so-close.jpg",
      spotify_url: "https://open.spotify.com/track/1gihuPhrLraKYrJMAEONyc",
      preview_url: null,
      played_at: null,
    },
  ],
  favorite_artist: {
    name: "Drake",
    image: "/music/drake.jpg",
    url: "https://open.spotify.com/artist/3TVXtAsR1Inumwj472S9r4",
  },
};
