// ─────────────────────────────────────────────────────────────────────────────
// THE 3×3 GRID — all story content lives in this file.
//
// This module is plain data. It imports nothing, so the browser game and the
// Node server (server.js) both read the very same questions and scoring.
//
// HOW TO ADD OR CHANGE CONTENT
//   • A scene is one cell of the grid. `row` and `col` place it (1–3 each).
//   • A scene has 1+ `stations`. A station is one question with 2–4 answer
//     platforms (`choices`) and a few floating orbs (`bots`).
//       – Exactly one choice per station has `correct: true`.
//       – `weight` is how far the first answer moves the Trust meter.
//         All weights together should add up to 100.
//       – `requireBots: true` hides the platforms until every `whisper`
//         orb at that station has been shot.
//   • Every `verse` / `compare` is a plain reference such as "Genesis 2:16-17".
//     After editing references, run `npm run verses` to pull the exact text
//     into content/verses.js (see tools/build-verses.mjs).
//   • The look of each scene (sky, trees, animals) is in game/environments.js,
//     keyed by the same scene `id`.
// ─────────────────────────────────────────────────────────────────────────────

export const ROWS = [
  { row: 1, title: "Creation", ref: "Genesis 1" },
  { row: 2, title: "Garden of Eden", ref: "Genesis 2" },
  { row: 3, title: "The Fall", ref: "Genesis 3" },
];

export const LETTERS = ["A", "B", "C", "D"];

export const SCENES = [
  // ═══════════════════════════ ROW 1 · CREATION ═══════════════════════════
  {
    id: 1, row: 1, col: 1,
    title: "Light & Separation", sub: "Day 1–2", ref: "Genesis 1:1–8",
    intro: [{ text: "The earth is formless and empty. Darkness lies over the deep.", ref: "Genesis 1:2" }],
    outro: { text: "Evening and morning. The sky is in its place, and the first two days are done.", ref: "Genesis 1:8" },
    stations: [
      {
        id: "s1q1", weight: 8,
        arrive: { verse: "Genesis 1:3" },
        prompt: "God speaks, and light appears. What does that tell you about His word?",
        resolved: { text: "Day two. God divides the waters and calls the expanse sky.", ref: "Genesis 1:6–8" },
        choices: [
          { id: "a", short: "Only what I see", text: "Words are only words. I will trust what I can see.",
            verse: "Hebrews 11:3",
            feedback: "Everything you can see began with a word you could not see. Sight came second." },
          { id: "b", short: "His word holds", correct: true, text: "What God says, happens. His word can hold my weight.",
            verse: "Psalm 33:9",
            feedback: "Light did not argue. God spoke and it was done. The same voice speaks in every scene ahead." },
          { id: "c", short: "Darkness is equal", text: "Darkness is just as strong as the light.",
            verse: "John 1:5",
            feedback: "The dark had no answer when light came. This was never a contest between equals." },
        ],
        bots: [
          { id: "s1b1", label: "IN THE BEGINNING", kind: "word", verse: "Genesis 1:1",
            note: "Before anything else, there is God. Everything that follows starts with Him." },
          { id: "s1b2", label: "LET THERE BE LIGHT", kind: "word", verse: "Genesis 1:3",
            note: "No struggle and no delay. He speaks, and it is." },
          { id: "s1b3", label: "IT WAS GOOD", kind: "word", verse: "Genesis 1:4",
            note: "The first thing God says about His own work is that it is good." },
          { id: "s1b4", label: "WHO MADE THE SKY?", kind: "word", verse: "Psalm 33:6",
            note: "Sky, stars and seas came by the breath of His mouth." },
        ],
      },
    ],
  },
  {
    id: 2, row: 1, col: 2,
    title: "Land, Plants & Stars", sub: "Day 3–4", ref: "Genesis 1:9–19",
    intro: [{ text: "Water covers everything. God gathers the seas, and dry land rises.", ref: "Genesis 1:9–10" }],
    outro: { text: "The lights are set to mark seasons, days and years. God sees that it is good.", ref: "Genesis 1:18" },
    stations: [
      {
        id: "s2q1", weight: 8,
        arrive: { text: "The earth yields grass, herbs and fruit trees, each with its seed inside.", ref: "Genesis 1:11–12" },
        prompt: "Before any creature is hungry, God fills the land with seed and fruit and sets lights to mark the seasons. What does that say about Him?",
        resolved: { text: "Day four. God makes the sun, the moon and the stars to give light on the earth.", ref: "Genesis 1:14–16" },
        choices: [
          { id: "a", short: "He provides", correct: true, text: "He provides ahead of time. I can trust His care.",
            verse: "Genesis 1:29",
            feedback: "The table was set before the guests arrived. Food, seasons and light were all in place first." },
          { id: "b", short: "Grab what I can", text: "There may not be enough. I should grab what I can.",
            verse: "Matthew 6:26",
            feedback: "Fear of running short is where grabbing begins. The One who feeds the birds had already planned for you." },
          { id: "c", short: "On my own", text: "He set things going and stepped back. I am on my own.",
            verse: "Psalm 145:15-16",
            feedback: "The world was never left to run by itself. Every living thing still eats from an open hand." },
        ],
        bots: [
          { id: "s2b1", label: "DRY LAND", kind: "word", verse: "Genesis 1:9",
            note: "The sea keeps to its place because He said so." },
          { id: "s2b2", label: "SEED AFTER ITS KIND", kind: "word", verse: "Genesis 1:12",
            note: "Every plant carries next year inside it. Provision is built in." },
          { id: "s2b3", label: "WHO MADE THE STARS?", kind: "word", verse: "Genesis 1:16",
            note: "A whole universe of stars gets five words." },
          { id: "s2b4", label: "THE HEAVENS DECLARE", kind: "word", verse: "Psalm 19:1",
            note: "The night sky is saying something about its Maker." },
        ],
      },
    ],
  },
  {
    id: 3, row: 1, col: 3,
    title: "Creatures & Humanity", sub: "Day 5–6", ref: "Genesis 1:20–31",
    intro: [{ text: "Sea and sky are ready, and they are empty. God speaks again.", ref: "Genesis 1:20" }],
    outro: { verse: "Genesis 1:31" },
    stations: [
      {
        id: "s3q1", weight: 8,
        arrive: { text: "The waters swarm with living creatures. Birds fly across the open sky.", ref: "Genesis 1:20–21" },
        prompt: "God makes people in His own image and calls His work very good. Where does your worth come from?",
        resolved: { text: "Day six. God makes the animals of the earth, then man and woman in His own image.", ref: "Genesis 1:24–27" },
        choices: [
          { id: "a", short: "Being better", text: "From being better than someone else.",
            verse: "Psalm 100:3",
            feedback: "Worth that depends on ranking has to be defended every day. You belonged to God before you achieved anything." },
          { id: "b", short: "I decide", text: "From whatever I decide I am.",
            verse: "Isaiah 64:8",
            feedback: "A self-made identity rests on the self that made it. Genesis starts somewhere steadier." },
          { id: "c", short: "Made in His image", correct: true, text: "From the One who made me in His image.",
            verse: "Genesis 1:27",
            feedback: "Your worth was given before you did anything. It rests on who made you." },
        ],
        bots: [
          { id: "s3b1", label: "SEA AND SKY FILLED", kind: "word", verse: "Genesis 1:21",
            note: "Each kind is made on purpose, and each is called good." },
          { id: "s3b2", label: "IN OUR IMAGE", kind: "word", verse: "Genesis 1:26",
            note: "People are made to reflect God and to care for what He made." },
          { id: "s3b3", label: "BLESSED", kind: "word", verse: "Genesis 1:28",
            note: "The first words people ever hear from God are a blessing." },
          { id: "s3b4", label: "WONDERFULLY MADE", kind: "word", verse: "Psalm 139:14",
            note: "David looked at himself and saw God's careful work." },
        ],
      },
    ],
  },

  // ═══════════════════════ ROW 2 · GARDEN OF EDEN ════════════════════════
  {
    id: 4, row: 2, col: 1,
    title: "The Garden Is Planted", sub: "Eden", ref: "Genesis 2:1–15",
    intro: [{ text: "On the seventh day God rests and blesses the day. Then the story moves in close.", ref: "Genesis 2:1–3" }],
    outro: { text: "The LORD God puts the man in the garden to cultivate it and keep it.", ref: "Genesis 2:15" },
    stations: [
      {
        id: "s4q1", weight: 8,
        arrive: { verse: "Genesis 2:7" },
        prompt: "God plants a garden and puts the man in it. What is Eden?",
        resolved: { text: "A river goes out of Eden to water the garden, and parts into four.", ref: "Genesis 2:10" },
        choices: [
          { id: "a", short: "A gift", correct: true, text: "A gift. Home was ready before Adam did a thing to earn it.",
            verse: "Genesis 2:8",
            feedback: "The garden came first and the gardener second. Adam woke up to a finished home." },
          { id: "b", short: "A wage", text: "A wage. He has to work to deserve it.",
            verse: "James 1:17",
            feedback: "Adam was given work to do, yet the garden was never his pay. Good gifts come down before they are earned." },
          { id: "c", short: "A trap", text: "A trap. God is waiting for him to fail.",
            verse: "Psalm 145:9",
            feedback: "Look at what is actually there. Rivers, fruit, beauty and rest. This is what God does when no one is forcing His hand." },
        ],
        bots: [
          { id: "s4b1", label: "DUST AND BREATH", kind: "word", verse: "Genesis 2:7",
            note: "Humble material and God's own breath. Life is on loan from Him." },
          { id: "s4b2", label: "THE SEVENTH DAY", kind: "word", verse: "Genesis 2:3",
            note: "The first full day of human life was a day of rest with God." },
          { id: "s4b3", label: "FULL OF HIS RICHES", kind: "word", verse: "Psalm 104:24",
            note: "The garden says something about the Gardener." },
          { id: "s4b4", label: "A RIVER IN EDEN", kind: "word", verse: "Genesis 2:10",
            note: "Water enough for a garden and for the lands beyond it." },
        ],
      },
    ],
  },
  {
    id: 5, row: 2, col: 2,
    title: "The Animals & Eve", sub: "Eden", ref: "Genesis 2:18–25",
    intro: [{ text: "God brings every animal to the man to see what he will call it. Walk up and meet them.", ref: "Genesis 2:19" }],
    outro: { verse: "Genesis 2:25" },
    stations: [
      {
        id: "s5q1", weight: 8,
        arrive: { text: "The man names them all. For the man himself, no companion is found.", ref: "Genesis 2:20" },
        prompt: "Adam has asked for nothing. God says, “It is not good for the man to be alone.” What does that show?",
        resolved: { text: "The LORD God makes a woman and brings her to the man.", ref: "Genesis 2:21–22" },
        choices: [
          { id: "a", short: "Take it myself", text: "If I want something good, I have to take it myself.",
            verse: "Philippians 4:19",
            feedback: "Adam did not have to take anything. This way of thinking comes back later, at the tree." },
          { id: "b", short: "God sees my need", correct: true, text: "God sees what I need before I do, and He provides.",
            verse: "Genesis 2:18",
            feedback: "God named the need before Adam felt it. Then He met it." },
          { id: "c", short: "Need is weakness", text: "Needing someone else is weakness.",
            verse: "Ecclesiastes 4:9-10",
            feedback: "Adam was alone in a perfect world, and God called it not good. Needing others is how He made us." },
        ],
        bots: [
          { id: "s5b1", label: "WHAT WILL HE CALL THEM?", kind: "word", verse: "Genesis 2:19",
            note: "God lets the man choose the names and keeps them. He shares His work." },
          { id: "s5b2", label: "NO HELPER FOUND", kind: "word", verse: "Genesis 2:20",
            note: "Naming the animals showed Adam what he was missing." },
          { id: "s5b3", label: "BONE OF MY BONES", kind: "word", verse: "Genesis 2:23",
            note: "The first human words in the Bible are a poem of welcome." },
          { id: "s5b4", label: "NOT ASHAMED", kind: "word", verse: "Genesis 2:25",
            note: "Nothing to hide and no reason to. Remember this line." },
        ],
      },
    ],
  },
  {
    id: 6, row: 2, col: 3,
    title: "The Two Trees", sub: "Eden", ref: "Genesis 2:9, 16–17",
    intro: [{ text: "Two trees stand in the middle of the garden. One is the tree of life. The other is the tree of the knowledge of good and evil.", ref: "Genesis 2:9" }],
    outro: { text: "For now the garden is whole. The man and the woman trust the voice that made them." },
    stations: [
      {
        id: "s6q1", weight: 8,
        arrive: { text: "The LORD God commands the man. Every tree is his to eat from, except one.", ref: "Genesis 2:16–17" },
        prompt: "Every tree is given freely. One is forbidden. Is God’s restriction a sign of love or of control?",
        resolved: { text: "The two trees stand ahead. Walk between them." },
        choices: [
          { id: "a", short: "Control", text: "Control. He is keeping the best for Himself.",
            verse: "Psalm 84:11",
            feedback: "This is the exact charge the serpent will make. Count the trees God gave before you weigh the one He kept." },
          { id: "b", short: "Love", correct: true, text: "Love. He gave every tree freely, and one clear warning to protect life.",
            verse: "Genesis 2:16-17",
            feedback: "A thousand yeses and a single no. The no names the one thing that would destroy them." },
          { id: "c", short: "I will find out", text: "Neither. Rules do not matter. I will find out for myself.",
            verse: "Proverbs 14:12",
            feedback: "Some things can only be found out once. God told them where that road ends so they would never have to walk it." },
        ],
        bots: [
          { id: "s6b1", label: "TASTE AND SEE", kind: "word", verse: "Psalm 34:8",
            note: "God invites tasting. Almost everything in the garden was a yes." },
          { id: "s6b2", label: "HE IS HOLDING OUT ON YOU", kind: "whisper", verse: "1 John 5:3",
            note: "A whisper worth testing. His commands are no heavy load." },
          { id: "s6b3", label: "THE TREE OF LIFE", kind: "word", verse: "Genesis 2:9",
            note: "Life stood at the centre of the garden, open to them every day." },
        ],
      },
      {
        id: "s6q2", weight: 8,
        prompt: "God could have made a garden with no forbidden tree. Why leave the choice open?",
        resolved: { text: "The choice is real, and so is the love behind it." },
        choices: [
          { id: "a", short: "A setup", text: "To set them up to fail.",
            verse: "James 1:13",
            feedback: "God warned them plainly and gave them everything else. A trap is hidden. This tree was pointed out." },
          { id: "b", short: "A surprise", text: "He did not see what was coming.",
            verse: "1 Peter 1:19-20",
            feedback: "The rescue was planned before the world began. God gave freedom knowing what it would cost Him." },
          { id: "c", short: "Love must be free", correct: true, text: "Because love cannot be forced. Trust is real only when I could choose otherwise.",
            verse: "Deuteronomy 30:19",
            feedback: "A world with no way to say no has no way to say yes. God wanted children, and children can choose." },
        ],
        bots: [
          { id: "s6b4", label: "CHOOSE TODAY", kind: "word", verse: "Joshua 24:15",
            note: "The choice of Eden is put to every generation." },
          { id: "s6b5", label: "GOD IS LOVE", kind: "word", verse: "1 John 4:16",
            note: "Everything God does in this story comes out of who He is." },
          { id: "s6b6", label: "FREEDOM MEANS NO LIMITS", kind: "whisper", verse: "John 8:31-32",
            note: "In Scripture, freedom grows inside trust the way a tree grows in its soil." },
        ],
      },
    ],
  },

  // ════════════════════════════ ROW 3 · THE FALL ═══════════════════════════
  {
    id: 7, row: 3, col: 1,
    title: "The Serpent’s Question", sub: "The Fall", ref: "Genesis 3:1–5",
    intro: [{ text: "Another voice speaks in the garden. It comes from the tree, and it begins with a question.", ref: "Genesis 3:1" }],
    outro: { text: "The serpent has made his offer. God’s word and the serpent’s word cannot both be true." },
    stations: [
      {
        id: "s7q1", weight: 8, requireBots: true,
        arrive: { text: "Whispers circle the tree. Answer each one. Shoot it and see what is written." },
        prompt: "The serpent opens with a question: “Has God really said…?” What is that question doing?",
        resolved: { text: "The woman answers the serpent. She knows what God said.", ref: "Genesis 3:2–3" },
        choices: [
          { id: "a", short: "Only a question", text: "Nothing much. It is only a question.",
            verse: "John 8:44",
            feedback: "Honest questions are welcome with God. This one misquotes Him on purpose, and the speaker has a record." },
          { id: "b", short: "Bending God’s word", correct: true, text: "Bending God’s clear word so that He seems stingy and hard to trust.",
            verse: "2 Corinthians 11:3",
            feedback: "The attack falls on God’s character first. Once He looks unsafe, His word is easy to set aside." },
          { id: "c", short: "Setting her free", text: "Setting Eve free to think for herself.",
            verse: "Psalm 119:105",
            feedback: "Thinking is good. Eve is being handed a false quote to think with, and a lamp is being taken from her hand." },
        ],
        bots: [
          { id: "s7b1", label: "HAS GOD REALLY SAID?", kind: "whisper", verse: "Genesis 3:1",
            compare: "Genesis 2:16-17", compareLabel: "What God had said",
            note: "God gave every tree but one. The serpent turns a generous word into a harsh one." },
          { id: "s7b2", label: "YOU WON’T REALLY DIE", kind: "whisper", verse: "Genesis 3:4",
            compare: "Genesis 2:17", compareLabel: "What God had said",
            note: "The first lie in the Bible is a flat denial of what God said." },
          { id: "s7b3", label: "YOU WILL BE LIKE GOD", kind: "whisper", verse: "Genesis 3:5",
            compare: "Genesis 1:27", compareLabel: "What was already true",
            note: "They already bore God’s image as His children. The serpent offers the chance to be His rivals." },
          { id: "s7b4", label: "WHO IS SPEAKING?", kind: "word", verse: "Revelation 12:9",
            note: "Scripture names the voice behind the serpent. The quarrel is older than Eden, and it is about whether God can be trusted." },
        ],
      },
      {
        id: "s7q2", weight: 8,
        prompt: "A voice is questioning what God said. What is the safest answer?",
        resolved: { text: "The path leads on to the tree." },
        choices: [
          { id: "a", short: "It is written", correct: true, text: "Go back to what God actually said. “It is written.”",
            verse: "Matthew 4:4",
            feedback: "Long afterward Jesus met the same voice in a desert and answered it three times with Scripture." },
          { id: "b", short: "Debate it", text: "Stay and debate. I can out-think it.",
            verse: "1 Corinthians 10:12",
            feedback: "Eve stayed for the conversation and lost it. Confidence in my own cleverness is the opening the serpent wants." },
          { id: "c", short: "Keep listening", text: "Keep listening. Hearing it out cannot hurt.",
            verse: "James 1:14-15",
            feedback: "Temptation grows in the time we give it. The longer the look, the stronger the pull." },
        ],
        bots: [
          { id: "s7b5", label: "THE WOMAN ANSWERS", kind: "word", verse: "Genesis 3:2-3",
            note: "Eve remembers the command and the warning. She knows what God said." },
          { id: "s7b6", label: "HIS WORD STANDS", kind: "word", verse: "Isaiah 40:8",
            note: "Voices come and go. One word outlasts them all." },
          { id: "s7b7", label: "I WILL BE LIKE THE MOST HIGH", kind: "whisper", verse: "Isaiah 14:14",
            note: "Isaiah records the same ambition in a far older rebellion. The serpent is offering Eve his own wish." },
        ],
      },
    ],
  },
  {
    id: 8, row: 3, col: 2,
    title: "The Choice at the Tree", sub: "The Fall", ref: "Genesis 3:6–7",
    intro: [{ text: "The woman looks at the tree. It is good for food, a delight to the eyes, and desired to make one wise.", ref: "Genesis 3:6" }],
    outro: { text: "Their eyes are opened. They know that they are naked, and they sew fig leaves together to cover themselves.", ref: "Genesis 3:7" },
    stations: [
      {
        id: "s8q1", weight: 12,
        prompt: "God said the fruit would bring death. The serpent said it would make you wise. Who do you believe?",
        resolved: { text: "In Eden the woman took the fruit and ate. She gave some to her husband, and he ate too.", ref: "Genesis 3:6" },
        choices: [
          { id: "a", short: "The serpent", text: "The serpent. The fruit looks good, and I want to be wise.",
            verse: "James 1:5",
            feedback: "Wisdom was never out of reach. God gives it freely to anyone who asks. The serpent sells what God gives away." },
          { id: "b", short: "Myself", text: "Myself. I will decide what is good and what is evil.",
            verse: "Proverbs 28:26",
            feedback: "Here is the heart of the tree’s name. Deciding good and evil for myself means taking God’s seat." },
          { id: "c", short: "God", correct: true, text: "God. He made me, and His word has been good every time.",
            verse: "Proverbs 3:5-6",
            feedback: "Every scene so far gave you evidence. He spoke and it was so. He gave before anyone asked. Trust rests on that record." },
        ],
        bots: [
          { id: "s8b1", label: "GOOD FOR FOOD", kind: "whisper", verse: "1 John 2:16",
            note: "Appetite, eyes and pride. John lists the same three pulls that Eve felt at the tree." },
          { id: "s8b2", label: "IT WILL MAKE YOU WISE", kind: "whisper", verse: "Proverbs 9:10",
            note: "Wisdom begins with knowing who God is. It cannot be reached by going around Him." },
          { id: "s8b3", label: "HAS HE SAID IT?", kind: "word", verse: "Numbers 23:19",
            note: "Two voices disagree at the tree. Only one of them has never lied." },
          { id: "s8b4", label: "THE WAGES", kind: "word", verse: "Romans 6:23",
            note: "God warned of death because it was true. The second half of the verse is His answer to it." },
        ],
      },
    ],
  },
  {
    id: 9, row: 3, col: 3,
    title: "Consequences & Promise", sub: "The Fall", ref: "Genesis 3:8–24",
    intro: [{ text: "In the cool of the day they hear the LORD God walking in the garden. The man and his wife hide among the trees.", ref: "Genesis 3:8" }],
    outro: { text: "The LORD God sends them out of the garden. Cherubim and a flaming sword guard the way to the tree of life.", ref: "Genesis 3:23–24" },
    stations: [
      {
        id: "s9q1", weight: 8,
        arrive: { verse: "Genesis 3:9" },
        prompt: "God calls, “Where are you?” What is the best response?",
        resolved: { text: "The ground will bring thorns. Bread will come by sweat, and dust will return to dust.", ref: "Genesis 3:17–19" },
        choices: [
          { id: "a", short: "Hide", text: "Hide. He must be coming to punish.",
            verse: "Luke 19:10",
            feedback: "Fear expects punishment, yet God came looking. He still asks this question in order to find people." },
          { id: "b", short: "Come out", correct: true, text: "Come out and tell Him the truth. He is calling because He wants me back.",
            verse: "1 John 1:9",
            feedback: "God knew where Adam was. The question was an open door." },
          { id: "c", short: "Blame someone", text: "Blame someone else.",
            verse: "Genesis 3:12",
            feedback: "Adam blamed the woman and, in the same breath, the God who gave her. Blame is another way of hiding." },
        ],
        bots: [
          { id: "s9b1", label: "I WAS AFRAID", kind: "word", verse: "Genesis 3:10",
            note: "Compare this with “not ashamed.” Fear of God is the first new thing sin made." },
          { id: "s9b2", label: "WHAT HAVE YOU DONE?", kind: "word", verse: "Genesis 3:13",
            note: "The woman passes the blame along. She also names what happened. She was deceived." },
          { id: "s9b3", label: "GOD HAS TURNED AWAY", kind: "whisper", verse: "Isaiah 59:2",
            note: "Sin did the separating. God was the one who came walking into the garden." },
          { id: "s9b4", label: "DUST TO DUST", kind: "word", verse: "Genesis 3:19",
            note: "The serpent had said, “You won’t really die.” God’s word stood." },
        ],
      },
      {
        id: "s9q2", weight: 8,
        arrive: { text: "God speaks to the serpent, and the man and the woman overhear a promise.", ref: "Genesis 3:14–15" },
        prompt: "God makes them garments of skin and promises that the woman’s offspring will bruise the serpent’s head. What does that tell you?",
        resolved: { text: "A promise goes with them out of the garden.", ref: "Genesis 3:15" },
        choices: [
          { id: "a", short: "It is over", text: "It is over. God has given up on them.",
            verse: "Romans 5:8",
            feedback: "The promise came before the exile. God spoke hope before they had taken one step out of the garden." },
          { id: "b", short: "Fix it ourselves", text: "They will fix it themselves. Fig leaves will do.",
            verse: "Ephesians 2:8-9",
            feedback: "They tried fig leaves first. God replaced them with a covering He made Himself." },
          { id: "c", short: "God restores", correct: true, text: "God moves first to restore. The promise points to a Saviour.",
            verse: "Genesis 3:15",
            feedback: "This is the first gospel promise. One born of the woman would be wounded, and would defeat the deceiver." },
        ],
        bots: [
          { id: "s9b5", label: "GARMENTS OF SKIN", kind: "word", verse: "Genesis 3:21",
            note: "Their own covering was leaves. His covering cost a life." },
          { id: "s9b6", label: "EAST OF EDEN", kind: "word", verse: "Genesis 3:24",
            note: "The way to the tree of life is guarded. It has not been destroyed." },
          { id: "s9b7", label: "MADE ALIVE", kind: "word", verse: "1 Corinthians 15:22",
            note: "What was lost through one man is given back through another." },
          { id: "s9b8", label: "THE TREE OF LIFE AGAIN", kind: "word", verse: "Revelation 22:14",
            note: "The Bible ends where it began, with the tree of life and an open gate." },
        ],
      },
    ],
  },
];

// Verses used by the interface itself (title screen and end summary).
export const THEME_VERSE = "Proverbs 3:5-6";
export const CLOSING_VERSE = "Revelation 22:14";

// ─────────────────────────────── lookups ────────────────────────────────────
// Built once from SCENES so the rest of the code never has to search.

export const QUESTIONS = new Map(); // station id → station (+ sceneId, index)
export const BOTS = new Map();      // bot id → bot (+ sceneId, stationId)
export let TOTAL_WEIGHT = 0;

for (const scene of SCENES) {
  scene.stations.forEach((st, index) => {
    st.sceneId = scene.id;
    st.index = index;
    QUESTIONS.set(st.id, st);
    TOTAL_WEIGHT += st.weight;
    for (const b of st.bots) {
      b.sceneId = scene.id;
      b.stationId = st.id;
      BOTS.set(b.id, b);
    }
  });
}

export const sceneById = (id) => SCENES[id - 1] || null;
export const LAST_SCENE = SCENES.length;

/** Every Bible reference the content uses (for tools/build-verses.mjs). */
export function allVerseRefs() {
  const refs = new Set([THEME_VERSE, CLOSING_VERSE]);
  const cap = (c) => { if (c && c.verse) refs.add(c.verse); };
  for (const s of SCENES) {
    (s.intro || []).forEach(cap);
    cap(s.outro);
    for (const st of s.stations) {
      cap(st.arrive); cap(st.resolved);
      for (const c of st.choices) refs.add(c.verse);
      for (const b of st.bots) { refs.add(b.verse); if (b.compare) refs.add(b.compare); }
    }
  }
  return [...refs];
}
