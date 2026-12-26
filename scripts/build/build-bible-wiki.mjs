import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const OUT_FILE = path.join(root, "assets/data/bible/book-wiki.json");

const wiki = {
  "1-corinthians": {
    author: "Paul the Apostle (with Sosthenes)",
    date: "c. 53–55 CE",
    place: "Ephesus (during 3rd missionary journey)",
    audience: "The Church in Corinth (capital of Roman Achaia)",
    summary: "Paul planted the church in Corinth during his second missionary journey around 50–52 CE, ministering alongside Priscilla and Aquila for 18 months (Acts 18). Corinth was a wealthy Greco-Roman maritime hub bridging the Aegean and Ionian seas, known for commerce and the Isthmian Games. Writing from Ephesus after receiving reports from Chloe's household and a letter from the church, Paul answers factional rivalries, lawsuits, sexual morality, marriage, food offered to idols, public worship, spiritual gifts, and doubts about bodily resurrection.",
    themes: [
      "Wisdom of the Cross vs. Worldly Status",
      "Purity & Christian Liberty",
      "One Body, Many Gifts",
      "Preeminence of Love (Ch. 13)",
      "Bodily Resurrection (Ch. 15)"
    ],
    images: [
      {
        src: "assets/images/bible/books/1-corinthians-apollo-temple.webp",
        full: "assets/images/bible/books/1-corinthians-apollo-temple.jpg",
        alt: "Ruins of the Temple of Apollo with the Acrocorinth citadel in ancient Corinth",
        title: "Ancient Corinth & Acrocorinth",
        caption: "Ruins of the archaic Temple of Apollo (c. 540 BCE) in ancient Corinth, with the Acrocorinth citadel behind. Paul lived and preached in this Greco-Roman port city for 18 months (Acts 18).",
        credit: "Wikimedia Commons (CC BY-SA 4.0)"
      },
      {
        src: "assets/images/bible/books/1-corinthians-paul-writing.webp",
        full: "assets/images/bible/books/1-corinthians-paul-writing.jpg",
        alt: "Saint Paul writing his epistles at a desk with quill and book",
        title: "Saint Paul Writing His Epistles",
        caption: "Valentin de Boulogne (c. 1618–1620), Saint Paul Writing His Epistles. Paul dispatched 1 Corinthians from Ephesus to reconcile factions and answer urgent questions on ethics, gifts, and worship.",
        credit: "Museum of Fine Arts, Houston / Google Art Project (Public domain)"
      }
    ]
  },
  "2-corinthians": {
    author: "Paul the Apostle (with Timothy)",
    date: "c. 55–56 CE",
    place: "Macedonia (Philippi or Thessalonica)",
    audience: "The Church in Corinth and throughout Achaia",
    summary: "Paul's most deeply personal and emotionally candid letter. Following a painful visit and a tearful letter, Paul writes after receiving encouraging news from Titus that the Corinthians had largely repented. He comforts them, defends the authenticity of his apostolic ministry against rival 'super-apostles', organizes relief collection for the poor in Jerusalem, and meditates on how God's strength is made perfect in human weakness and his 'thorn in the flesh.'",
    themes: [
      "Comfort in Affliction",
      "Ministers of the New Covenant",
      "Generosity & Cheerful Giving",
      "Power Perfected in Weakness (Ch. 12)",
      "Ministry of Reconciliation"
    ],
    images: [
      {
        src: "assets/images/bible/books/corinth-erastus-stone.webp",
        full: "assets/images/bible/books/corinth-erastus-stone.jpg",
        alt: "The Erastus Inscription in Corinth, Greece",
        title: "The Erastus Inscription in Corinth",
        caption: "The Erastus Inscription in Corinth, Greece: a 1st-century limestone pavement inscription naming Erastus, the city commissioner of public works (Romans 16:23 / 2 Timothy 4:20).",
        credit: "Wikimedia Commons (CC BY-SA 3.0)"
      },
      {
        src: "assets/images/bible/books/1-corinthians-paul-writing.webp",
        full: "assets/images/bible/books/1-corinthians-paul-writing.jpg",
        alt: "Saint Paul writing his epistles",
        title: "Paul Writing in Macedonia",
        caption: "Paul wrote 2 Corinthians from Macedonia, defending his apostolic integrity, sharing his 'thorn in the flesh', and celebrating God's comfort in hardship.",
        credit: "Museum of Fine Arts, Houston / Google Art Project (Public domain)"
      }
    ]
  },
  "romans": {
    author: "Paul the Apostle (scribed by Tertius)",
    date: "c. 57 CE",
    place: "Corinth (during winter stay)",
    audience: "Jewish and Gentile Christians in Rome",
    summary: "Written from Corinth as Paul prepared to deliver relief funds to Jerusalem before journeying west to Rome and Spain. Romans is Paul's theological masterpiece, setting forth a systematic exposition of the gospel: all humanity stands in need of redemption, justification is received by grace through faith in Jesus Christ, and God's covenant faithfulness unites Jews and Gentiles into one new people of God.",
    themes: [
      "Righteousness of God by Faith",
      "Justification by Grace",
      "Life in the Spirit (Ch. 8)",
      "God's Faithfulness to Israel (Ch. 9–11)",
      "Living Sacrifices & Transformed Minds"
    ],
    images: [
      {
        src: "assets/images/bible/books/1-corinthians-paul-writing.webp",
        full: "assets/images/bible/books/1-corinthians-paul-writing.jpg",
        alt: "Saint Paul writing his epistles",
        title: "Paul Composing Romans at Corinth",
        caption: "Paul composed his magnum opus to the church at Rome while wintering in Corinth (c. 57 CE), dictated to the scribe Tertius (Romans 16:22).",
        credit: "Museum of Fine Arts, Houston / Google Art Project (Public domain)"
      }
    ]
  },
  "genesis": {
    author: "Moses (Traditional Jewish and Christian attribution)",
    date: "c. 15th–13th century BCE (Exodus era)",
    place: "Wilderness of Sinai & Plains of Moab",
    audience: "The nation of Israel on the border of Canaan",
    summary: "The foundational book of beginnings: cosmic creation, humanity in God's image, the fall, the flood, the tower of Babel, and God's covenant with Abraham and his descendants through Isaac, Jacob, and Joseph. Genesis traces how God chose one family to bless all nations, preserving them through famine in Egypt.",
    themes: [
      "Creation & Stewardship",
      "Fall & Promised Redemption",
      "Abrahamic Covenant",
      "Providence through Joseph"
    ],
    images: [
      {
        src: "assets/images/lessons/genesis-10/bruegel-tower-of-babel-preview.webp",
        full: "assets/images/lessons/genesis-10/bruegel-tower-of-babel.jpg",
        alt: "Pieter Bruegel the Elder, The Tower of Babel",
        title: "The Tower of Babel (Genesis 11)",
        caption: "Pieter Bruegel the Elder (1563), The Tower of Babel. Depicting humanity's pride and dispersion across the ancient world.",
        credit: "Kunsthistorisches Museum, Vienna (Public domain)"
      },
      {
        src: "assets/images/bible-studies/sacred-measurements/641672.webp",
        alt: "Noah building the ark",
        title: "Noah Building the Ark",
        caption: "George Frederic Watts (1881), Noah Building the Ark. The narrative of preservation, covenant, and the renewal of creation.",
        credit: "Metropolitan Museum of Art (CC0 / Public domain)"
      }
    ]
  },
  "exodus": {
    author: "Moses",
    date: "c. 15th–13th century BCE",
    place: "Sinai Wilderness",
    audience: "Israel redeemed from bondage",
    summary: "Israel's liberation from 400 years of Egyptian slavery through the ten plagues, the Passover, the parting of the Red Sea, the giving of the Law at Mount Sinai, and the construction of the Tabernacle where God's glorious presence dwells among His redeemed people.",
    themes: [
      "Deliverance from Slavery",
      "Passover Lamb",
      "Sinai Covenant & Ten Commandments",
      "God's Dwelling in the Tabernacle"
    ]
  },
  "1-kings": {
    author: "Jeremiah or contemporary prophetic scribes (trad.)",
    date: "c. 6th century BCE",
    place: "Jerusalem & Babylon",
    audience: "People of Judah reflecting on royal history",
    summary: "The transition of the kingdom from David to Solomon, the building and dedication of the monumental Temple in Jerusalem, the kingdom's division into northern Israel and southern Judah under Rehoboam and Jeroboam, and the bold ministry of Elijah against Baal worship.",
    themes: [
      "Solomon's Wisdom & Temple Dedication",
      "The Divided Kingdom",
      "Elijah vs. Prophets of Baal",
      "Covenant Faithfulness of Kings"
    ],
    images: [
      {
        src: "assets/images/bible-studies/sacred-measurements/385595.webp",
        alt: "Maarten van Heemskerck, Solomon Building the Temple",
        title: "Solomon Building the Temple",
        caption: "Maarten van Heemskerck (1554), Solomon Building the Temple in Jerusalem (1 Kings 6).",
        credit: "Metropolitan Museum of Art (CC0 / Public domain)"
      },
      {
        src: "assets/images/bible-studies/sacred-measurements/334680.webp",
        alt: "Andrea Vicentino, Ark Brought into Temple",
        title: "Dedication of the Temple",
        caption: "Andrea Vicentino (1604), King Solomon brings the Ark of the Covenant into the newly consecrated Temple (1 Kings 8).",
        credit: "Metropolitan Museum of Art (CC0 / Public domain)"
      }
    ]
  },
  "psalms": {
    author: "David, Asaph, Sons of Korah, Moses, Solomon, and others",
    date: "c. 10th–5th century BCE (spanning centuries)",
    place: "Ancient Israel and Babylonian Exile",
    audience: "Israel at worship and in private devotion",
    summary: "The prayer book and hymnbook of ancient Israel, compiled into five distinct books echoing the Pentateuch. Psalms encompasses the full spectrum of human emotion before God: praise, thanksgiving, laments, penitence, royal messianic songs, and historical reflections.",
    themes: [
      "Praise & Adoration",
      "Lament & Crying Out to God",
      "The Messianic King",
      "The Beauty of God's Word (Ps 119)",
      "God as Refuge and Rock"
    ]
  },
  "proverbs": {
    author: "Solomon, Agur, Lemuel, and Israelite Sages",
    date: "c. 10th–7th century BCE",
    place: "Jerusalem",
    audience: "Young leaders, students, and all seeking wisdom",
    summary: "Practical wisdom for righteous, skillful living rooted in the fear of the Lord. Proverbs contrasts wisdom with folly, righteousness with wickedness, and diligent labor with sloth, offering memorable poetic couplets on speech, wealth, family, and humility.",
    themes: [
      "The Fear of the LORD as Beginning of Wisdom",
      "Wisdom vs. Folly",
      "Guarding Speech & the Heart",
      "Diligent Work & Integrity"
    ]
  },
  "isaiah": {
    author: "Isaiah son of Amoz",
    date: "c. 740–680 BCE",
    place: "Jerusalem (Southern Kingdom of Judah)",
    audience: "Kings and people of Judah during Assyrian expansion",
    summary: "Known as the 'Fifth Gospel', Isaiah presents magnificent visions of God's transcendent holiness, warnings of judgment for social injustice and idolatry, dramatic comfort for exiles, and unparalleled prophecies of the Suffering Servant and a new heaven and new earth.",
    themes: [
      "The Holy One of Israel",
      "Judgment & Promised Remnant",
      "The Suffering Servant (Ch. 53)",
      "New Heavens & New Earth (Ch. 65–66)"
    ],
    images: [
      {
        src: "assets/images/lessons/isaiah/great-isaiah-scroll-preview.webp",
        full: "assets/images/lessons/isaiah/great-isaiah-scroll.jpg",
        alt: "The Great Isaiah Scroll (1QIsa-a) from Qumran",
        title: "The Great Isaiah Scroll",
        caption: "The Great Isaiah Scroll (1QIsa-a, c. 125 BCE) from Qumran, one of the oldest and most complete biblical manuscripts ever discovered.",
        credit: "Israel Museum, Jerusalem (Public domain)"
      },
      {
        src: "assets/images/lessons/isaiah/sennacherib-prism-preview.webp",
        full: "assets/images/lessons/isaiah/sennacherib-prism.jpg",
        alt: "Sennacherib Annals Prism British Museum",
        title: "Sennacherib Annals Prism",
        caption: "The Sennacherib Annals Prism (c. 691 BCE, British Museum), detailing the Assyrian king's siege of Hezekiah in Jerusalem (Isaiah 36–37).",
        credit: "British Museum BM WA 103000 (Public domain)"
      }
    ]
  },
  "lamentations": {
    author: "Jeremiah (Traditional attribution)",
    date: "c. 586 BCE",
    place: "Jerusalem, amid the ruins",
    audience: "Surviving Judean exiles",
    summary: "Five poignant acrostic poems mourning the catastrophic siege and destruction of Jerusalem and Solomon's Temple by the Babylonians. Amid deep heartbreak and starvation, chapter 3 rises to one of the Bible's highest confessions of God's steadfast, unfailing compassion.",
    themes: [
      "Grief & Lament over Jerusalem",
      "Consequences of Covenant Rebellion",
      "Great is Thy Faithfulness (Ch. 3)",
      "Prayer for Restoration"
    ],
    images: [
      {
        src: "assets/images/lessons/lamentations/dore-jeremiah-ruins-preview.webp",
        full: "assets/images/lessons/lamentations/dore-jeremiah-ruins.jpg",
        alt: "Gustave Doré, Jeremiah mourning over Jerusalem ruins",
        title: "Jeremiah Mourning over Jerusalem",
        caption: "Gustave Doré (1866), The Prophet Jeremiah Mourning over the Ruins of Jerusalem after the Babylonian destruction of 586 BCE.",
        credit: "Public domain"
      },
      {
        src: "assets/images/lessons/lamentations/city-of-david-area-g-preview.webp",
        full: "assets/images/lessons/lamentations/city-of-david-area-g.jpg",
        alt: "City of David Area G excavation",
        title: "City of David Destruction Layer",
        caption: "Stepped stone structure and 586 BCE Babylonian burn layer excavated in Area G of the ancient City of David, Jerusalem.",
        credit: "City of David Excavations / Wikimedia Commons"
      }
    ]
  },
  "ezekiel": {
    author: "Ezekiel son of Buzi (priest and prophet)",
    date: "c. 593–571 BCE",
    place: "Babylon (Tel Abib by the Chebar canal)",
    audience: "Judean exiles in Babylon",
    summary: "Prophesying from Babylon before and after Jerusalem fell, Ezekiel uses vivid prophetic signs, apocalyptic chariot visions of God's mobile glory departing and returning to the Temple, the vision of the valley of dry bones brought to life, and a renewed sanctuary.",
    themes: [
      "Transcendence and Glory of God",
      "Individual Accountability",
      "Valley of Dry Bones (Ch. 37)",
      "The River from the New Temple"
    ],
    images: [
      {
        src: "assets/images/lessons/ezekiel/jehoiachin-ration-tablet-preview.webp",
        full: "assets/images/lessons/ezekiel/jehoiachin-ration-tablet.jpg",
        alt: "Jehoiachin Ration Tablet",
        title: "Jehoiachin Rations Tablet",
        caption: "Cuneiform tablet from Babylon listing royal oil rations for King Jehoiachin of Judah and his sons during the exile (Ezekiel 1:2).",
        credit: "Vorderasiatisches Museum, Berlin (Public domain)"
      },
      {
        src: "assets/images/lessons/ezekiel/ishtar-gate-dragon-preview.webp",
        full: "assets/images/lessons/ezekiel/ishtar-gate-dragon.jpg",
        alt: "Ishtar Gate Dragon glazed relief",
        title: "The World of Babylon",
        caption: "Glazed brick dragon (Mušḫuššu) from the Ishtar Gate of ancient Babylon, the imperial setting where Ezekiel prophesied to the exiles.",
        credit: "Pergamon Museum, Berlin (Public domain)"
      }
    ]
  },
  "daniel": {
    author: "Daniel (statesman and prophet)",
    date: "c. 6th century BCE",
    place: "Babylon and Susa (Persia)",
    audience: "Exiles under Babylonian and Medo-Persian empires",
    summary: "Court narratives of Daniel and his three friends maintaining covenant faithfulness under foreign emperors, followed by apocalyptic visions foretelling the rise and fall of world empires and the ultimate establishment of the everlasting kingdom of the Son of Man.",
    themes: [
      "Sovereignty of God over Earthly Empires",
      "Courage & Integrity in a Hostile Culture",
      "The Fiery Furnace & Lions' Den",
      "The Everlasting Kingdom of the Son of Man"
    ],
    images: [
      {
        src: "assets/images/lessons/daniel/cyrus-cylinder-preview.webp",
        full: "assets/images/lessons/daniel/cyrus-cylinder.jpg",
        alt: "The Cyrus Cylinder in the British Museum",
        title: "The Cyrus Cylinder",
        caption: "The Cyrus Cylinder (c. 539 BCE, British Museum), Persian decree authorizing captive peoples to return to their ancestral lands and rebuild shrines (Daniel 6 / Ezra 1).",
        credit: "British Museum BM 90920 (Public domain)"
      },
      {
        src: "assets/images/lessons/daniel/rembrandt-belshazzar-preview.webp",
        full: "assets/images/lessons/daniel/rembrandt-belshazzar.jpg",
        alt: "Rembrandt, Belshazzar's Feast",
        title: "Belshazzar's Feast (Daniel 5)",
        caption: "Rembrandt van Rijn (1635), Belshazzar's Feast. Illustrating the supernatural writing on the palace wall foretelling Babylon's downfall.",
        credit: "National Gallery, London (Public domain)"
      }
    ]
  },
  "matthew": {
    author: "Matthew (Levi the tax collector and apostle)",
    date: "c. 60–70 CE",
    place: "Antioch of Syria or Judea",
    audience: "Jewish Christians and the wider Mediterranean church",
    summary: "Written to demonstrate that Jesus of Nazareth is the promised Messiah, the Son of David, and the new Moses who fulfills Old Testament prophecy. Structured around five major discourses, including the Sermon on the Mount, and concluding with the Great Commission.",
    themes: [
      "Jesus as the Messiah of Prophetic Fulfillment",
      "The Kingdom of Heaven",
      "The Sermon on the Mount (Ch. 5–7)",
      "The Great Commission (Ch. 28)"
    ]
  },
  "mark": {
    author: "John Mark (recording Peter's apostolic testimony)",
    date: "c. 55–65 CE",
    place: "Rome",
    audience: "Gentile Roman Christians facing persecution",
    summary: "The shortest, most fast-paced Gospel, depicting Jesus as the energetic, miracle-working Servant of God who came not to be served, but to serve and give His life as a ransom for many. Emphasizes Jesus' authority over illness, demons, and nature, driving straight toward the Cross.",
    themes: [
      "The Suffering Servant",
      "Action & Authority ('Immediately')",
      "The Cost of True Discipleship",
      "The Ransom for Many"
    ]
  },
  "luke": {
    author: "Luke the beloved physician (companion of Paul)",
    date: "c. 60–62 CE",
    place: "Rome or Caesarea",
    audience: "Theophilus and Gentile Christians across the empire",
    summary: "A carefully investigated historical narrative emphasizing Jesus as the Savior for all humanity: outcasts, women, the poor, Samaritans, and Gentiles. Rich with memorable parables (the Good Samaritan, the Prodigal Son) and songs of praise.",
    themes: [
      "Historical Accuracy & Investigation",
      "Compassion for Outcasts, Poor & Women",
      "Prayer & the Holy Spirit",
      "Joy and Universal Salvation"
    ]
  },
  "john": {
    author: "John the Apostle (the disciple whom Jesus loved)",
    date: "c. 85–95 CE",
    place: "Ephesus",
    audience: "Jewish and Hellenistic believers, and seekers everywhere",
    summary: "A profound theological Gospel written 'so that you may believe that Jesus is the Christ, the Son of God, and that believing you may have life in his name.' Highlights seven miraculous signs, seven 'I AM' statements, and intimate discourses in the Upper Room.",
    themes: [
      "The Incarnate Word (Logos)",
      "Seven Miraculous 'Signs'",
      "The Seven 'I AM' Sayings",
      "Eternal Life through Belief"
    ]
  },
  "acts": {
    author: "Luke the physician",
    date: "c. 62–64 CE",
    place: "Rome",
    audience: "Theophilus and the growing international church",
    summary: "The epic chronicle of the Holy Spirit's arrival at Pentecost and the unstoppable spread of the gospel from Jerusalem, into Judea and Samaria, and to the ends of the earth through the ministries of Peter and Paul.",
    themes: [
      "Empowerment by the Holy Spirit",
      "Birth & Community of the Early Church",
      "Expansion from Jerusalem to Rome",
      "Courage under Persecution"
    ]
  },
  "galatians": {
    author: "Paul the Apostle",
    date: "c. 48–49 CE (or early 50s)",
    place: "Antioch of Syria",
    audience: "Churches of Galatia (southern Asia Minor)",
    summary: "Paul's fiery manifesto of Christian freedom. In response to false teachers insisting Gentile converts must be circumcised and observe the Mosaic law to be saved, Paul declares that justification is solely by faith in Christ, producing genuine fruit through the Spirit.",
    themes: [
      "Justification by Faith Alone",
      "Freedom from the Law",
      "The Fruit of the Spirit",
      "One in Christ (Neither Jew nor Greek)"
    ]
  },
  "ephesians": {
    author: "Paul the Apostle",
    date: "c. 60–62 CE",
    place: "Rome (house arrest prison)",
    audience: "The church in Ephesus and surrounding churches of Asia",
    summary: "A soaring prison epistle celebrating God's eternal plan to unite all things in Christ. The first half reveals the believer's heavenly wealth in Christ; the second half calls the church to walk worthy in unity, holiness, family relationships, and spiritual warfare.",
    themes: [
      "God's Eternal Purpose in Christ",
      "Saved by Grace through Faith (Ch. 2)",
      "Unity of the Body of Christ",
      "The Armor of God (Ch. 6)"
    ]
  },
  "philippians": {
    author: "Paul the Apostle (with Timothy)",
    date: "c. 60–62 CE",
    place: "Rome (prison)",
    audience: "The beloved church at Philippi in Macedonia",
    summary: "An epistle of gratitude, mutual affection, and contagious joy written from chains. Paul thanks the Philippians for their financial support, models rejoicing in all circumstances, and records the sublime hymn of Christ's self-emptying humility and exaltation.",
    themes: [
      "Joy & Contentment in All Circumstances",
      "Christ's Humility (The Kenosis Hymn, Ch. 2)",
      "Pressing toward the Goal",
      "Partnership in the Gospel"
    ]
  },
  "colossians": {
    author: "Paul the Apostle (with Timothy)",
    date: "c. 60–62 CE",
    place: "Rome (prison)",
    audience: "The church in Colossae (Lycus Valley)",
    summary: "Written to counter syncretistic heresy mixing pagan philosophy, angel worship, and Jewish ritualism. Paul exalts the absolute supremacy and preeminence of Christ over all creation and the church, in whom the fullness of the Deity lives in bodily form.",
    themes: [
      "The Cosmic Supremacy of Christ",
      "Completeness in Christ",
      "Putting On the New Self",
      "Setting Minds on Things Above"
    ]
  },
  "hebrews": {
    author: "Anonymous (attributed historically to Paul, Apollos, Barnabas, or Priscilla)",
    date: "c. 64–68 CE (before 70 CE Temple destruction)",
    place: "Italy or Eastern Mediterranean",
    audience: "Jewish Christians tempted to return to old covenant rituals",
    summary: "A magnificent rhetorical sermon demonstrating the surpassing superiority of Jesus Christ over angels, Moses, Joshua, Aaron, the Levitical priesthood, and animal sacrifices. The author urges weary believers to hold fast to their confession and run the race with perseverance.",
    themes: [
      "Christ's Superiority over All Prior Revelation",
      "Jesus as Eternal High Priest",
      "The New and Better Covenant",
      "The Hall of Faith (Ch. 11)"
    ]
  },
  "james": {
    author: "James (brother of Jesus, leader of the Jerusalem church)",
    date: "c. 45–49 CE (among the earliest NT writings)",
    place: "Jerusalem",
    audience: "The twelve tribes scattered abroad (Jewish Christians)",
    summary: "Practical, punchy New Testament wisdom literature recalling the Sermon on the Mount. James insists that genuine faith inevitably demonstrates itself in works: persevering in trials, taming the tongue, showing mercy to the poor, and avoiding worldly hypocrisy.",
    themes: [
      "Faith Demonstrated by Deeds",
      "Joy & Perseverance in Trials",
      "Taming the Tongue",
      "Humility & True Religion"
    ]
  },
  "revelation": {
    author: "John the Apostle",
    date: "c. 95 CE",
    place: "Isle of Patmos (in exile under Domitian)",
    audience: "Seven churches of Asia Minor and believers under empire",
    summary: "An apocalypse written to comfort and strengthen persecuted believers. Through vivid symbolic visions of the enthroned Lamb, seven seals, trumpets, and bowls, John reveals the cosmic struggle between God and demonic tyranny, climaxing in the final victory of Christ and the descent of the New Jerusalem.",
    themes: [
      "The Sovereignty of the Slain Lamb",
      "Faithfulness under Persecution",
      "The Overthrow of Babylon and Evil",
      "The New Jerusalem, New Heavens & New Earth"
    ]
  }
};

wiki.ruth = {
  summary: "Naomi leaves Bethlehem during a famine. Years later she sets out for home after losing her husband and both sons. On the road from Moab, she urges her daughters-in-law to turn back. Ruth has a choice to make.",
  themes: ["Loyalty", "Belonging", "Redemption"],
  images: [{
    src: "assets/images/lessons/bible-pathway/ruth-and-naomi-by-jan-victors-1653-2cad427.webp",
    title: "Ruth and Naomi",
    alt: "Ruth, Naomi and Orpah on the road from Moab",
    caption: "Look at the women’s hands. How does the painter show the difference between saying goodbye and holding on in Ruth 1:14?",
    credit: "Jan Victors, 1653 · Public domain"
  }]
};

const guides = {
  "genesis": ["12:2–3", "Who stands to benefit from the promise to Abram?"],
  "exodus": ["19:5–6", "What responsibilities come with freedom from Egypt?"],
  "leviticus": ["19:18", "How does holiness shape the way neighbors treat each other?"],
  "numbers": ["14:9", "Why do the same sights inspire courage in some scouts and fear in others?"],
  "deuteronomy": ["6:7", "How can a family keep a memory alive across generations?"],
  "joshua": ["24:15", "What choice does Joshua leave with the people?"],
  "judges": ["21:25", "What pattern keeps repeating after each rescue?"],
  "ruth": ["1:16", "What does Ruth risk by staying with Naomi? Watch for others who take a risk for her."],
  "1-samuel": ["16:7", "What does Samuel miss when he first looks at Jesse’s sons?"],
  "2-samuel": ["12:7", "How does Nathan’s story change the way David sees his own actions?"],
  "1-kings": ["8:27", "Why build a temple for a God whom heaven cannot contain?"],
  "2-kings": ["22:11", "Why does hearing a forgotten book move Josiah to tear his clothes?"],
  "1-chronicles": ["29:14", "Who gets credit for the gifts that will build the temple?"],
  "2-chronicles": ["20:12", "What does Jehoshaphat do when he has no plan?"],
  "ezra": ["3:12", "Why do some people weep while others celebrate the same foundation?"],
  "nehemiah": ["5:7", "What problems inside the city threaten the people rebuilding its walls?"],
  "esther": ["4:14", "What could Esther lose by speaking up or by staying silent?"],
  "job": ["2:13", "When do Job’s friends offer comfort, and when do they make his pain worse?"],
  "psalms": ["23:1", "How does the shepherd image change as the path grows dangerous?"],
  "proverbs": ["15:1", "How can the first words of a reply change an argument?"],
  "ecclesiastes": ["3:11", "What can people enjoy even when they cannot see the whole picture?"],
  "song-of-solomon": ["2:12", "How do sounds and scents mark the arrival of a new season?"],
  "isaiah": ["53:5", "Who speaks as “we” in the poem about the suffering servant?"],
  "jeremiah": ["31:33", "What changes when a law is written on a heart?"],
  "lamentations": ["3:22–23", "Where does hope appear in a poem about a ruined city?"],
  "ezekiel": ["36:26", "What can a heart of flesh do that a heart of stone cannot?"],
  "daniel": ["2:44", "What makes the final kingdom different from the kingdoms in the statue?"],
  "hosea": ["6:6", "How can worship and everyday loyalty come apart?"],
  "joel": ["2:13", "What is the difference between tearing clothes and tearing a heart?"],
  "amos": ["5:24", "Why does Amos interrupt a scene of worship with a demand for justice?"],
  "obadiah": ["1:12", "How does watching a neighbor suffer turn into taking part?"],
  "jonah": ["4:11", "Who receives mercy in this story, and who objects?"],
  "micah": ["6:8", "Which everyday actions answer the question about what to offer God?"],
  "nahum": ["1:7", "How might news of Nineveh’s fall sound to people it once oppressed?"],
  "habakkuk": ["3:18", "What changes between the prophet’s first complaint and his closing song?"],
  "zephaniah": ["3:17", "Who sings at the end of the book, and why is that surprising?"],
  "haggai": ["1:4", "What do the buildings people repair first reveal about their priorities?"],
  "zechariah": ["4:10", "Why might a small beginning discourage the builders?"],
  "malachi": ["3:16", "How do different speakers measure the value of serving God?"],
  "matthew": ["28:18–20", "What are the disciples now asked to teach others?"],
  "mark": ["10:45", "How does Jesus answer the disciples’ competition for status?"],
  "luke": ["19:10", "How does a visit from Jesus change what Zacchaeus does with his money?"],
  "john": ["20:31", "Which signs would you choose to explain why people trusted Jesus?"],
  "acts": ["1:8", "How does the order of places in this verse predict the journey ahead?"],
  "romans": ["1:16", "What divisions does Paul address by naming both Jews and Greeks?"],
  "1-corinthians": ["13:13", "Why does Paul put a poem about love between discussions of spiritual gifts?"],
  "2-corinthians": ["12:9", "Why would Paul choose to tell his readers about a weakness?"],
  "galatians": ["5:1", "How does Paul connect freedom with serving others?"],
  "ephesians": ["2:8–9", "Where do good works belong in Paul’s account of grace? Read the next verse too."],
  "philippians": ["4:4", "What makes Paul’s call to rejoice striking in light of his circumstances?"],
  "colossians": ["1:18", "What does the image of a head and body suggest about the church?"],
  "1-thessalonians": ["5:11", "What can a community do for people who are grieving?"],
  "2-thessalonians": ["2:2", "How does Paul respond to an alarming rumor?"],
  "1-timothy": ["4:12", "How can a young leader earn trust?"],
  "2-timothy": ["2:2", "How many generations of teachers can you count in one verse?"],
  "titus": ["3:2", "How should beliefs shape the way people speak about others?"],
  "philemon": ["1:16", "How does Paul ask Philemon to see Onesimus when he returns?"],
  "hebrews": ["12:1–2", "How do the stories in chapter 11 prepare readers for the image of a race?"],
  "james": ["2:26", "What would faith look like to a neighbor who needs food?"],
  "1-peter": ["3:15", "How does the way someone answers a question affect the message?"],
  "2-peter": ["1:5", "Which qualities does the writer ask readers to build on faith?"],
  "1-john": ["3:18", "What evidence of love could someone observe without hearing a word?"],
  "2-john": ["1:6", "How does the writer connect love with walking?"],
  "3-john": ["1:5", "What does welcoming a stranger make possible for the wider community?"],
  "jude": ["1:22", "How does Jude ask readers to treat someone who doubts?"],
  "revelation": ["21:4", "What disappears from the world in John’s final vision?"],
};

// Start chapters, or start verses for single-chapter books.
const outlines = {
  "genesis": [[1, "Creation and the flood"], [10, "Nations and Babel"], [12, "Abraham and Sarah"], [25, "Isaac, Jacob and Esau"], [37, "Joseph in Egypt"]],
  "exodus": [[1, "Slavery in Egypt"], [3, "Moses and the plagues"], [12, "Passover and escape"], [19, "Covenant at Sinai"], [25, "The tabernacle and the calf"], [35, "Building the sanctuary"]],
  "leviticus": [[1, "Offerings"], [8, "Priests at work"], [11, "Clean and unclean"], [16, "Day of Atonement"], [17, "Holiness in daily life"], [23, "Festivals and sacred years"]],
  "numbers": [[1, "A camp takes shape"], [10, "Leaving Sinai"], [13, "Scouts and rebellion"], [20, "Water, loss and conflict"], [22, "Balaam’s blessings"], [26, "A new generation"]],
  "deuteronomy": [[1, "Remembering the journey"], [5, "The commandments"], [12, "Life in the land"], [27, "Blessings and curses"], [31, "Moses says farewell"]],
  "joshua": [[1, "Crossing the Jordan"], [6, "Jericho and the campaigns"], [13, "Dividing the land"], [22, "An altar and a dispute"], [23, "Joshua’s farewell"]],
  "judges": [[1, "Unfinished conquest"], [3, "The first judges"], [4, "Deborah and Barak"], [6, "Gideon and his heirs"], [10, "Jephthah"], [13, "Samson"], [17, "Israel turns on itself"]],
  "ruth": [[1, "The road to Bethlehem"], [2, "In the fields of Boaz"], [3, "At the threshing floor"], [4, "A decision at the city gate"]],
  "1-samuel": [[1, "Hannah and Samuel"], [4, "The captured ark"], [8, "Israel asks for a king"], [16, "David is anointed"], [19, "David on the run"], [28, "Saul’s final days"]],
  "2-samuel": [[1, "David mourns Saul"], [5, "Jerusalem and the ark"], [7, "A promise to David"], [11, "Bathsheba and Uriah"], [13, "A divided family"], [21, "Songs and last words"]],
  "1-kings": [[1, "Solomon takes the throne"], [5, "Building the temple"], [11, "A divided kingdom"], [17, "Elijah confronts Ahab"], [21, "Naboth’s vineyard and war"]],
  "2-kings": [[1, "Elijah and Elisha"], [9, "Jehu’s revolt"], [17, "Samaria falls"], [18, "Hezekiah under siege"], [22, "Josiah’s reforms"], [24, "Jerusalem falls"]],
  "1-chronicles": [[1, "Family lines from Adam"], [10, "From Saul to David"], [13, "Bringing the ark home"], [17, "A royal promise"], [22, "Preparing for the temple"]],
  "2-chronicles": [[1, "Solomon and the temple"], [10, "The kingdom divides"], [17, "Jehoshaphat’s reign"], [29, "Hezekiah restores worship"], [34, "Josiah and the exile"]],
  "ezra": [[1, "The journey home"], [3, "Rebuilding the temple"], [7, "Ezra arrives"], [9, "A community in crisis"]],
  "nehemiah": [[1, "News from Jerusalem"], [3, "Rebuilding the wall"], [8, "Reading the law"], [11, "Repopulating the city"], [13, "Nehemiah returns"]],
  "esther": [[1, "A new queen"], [3, "Haman’s decree"], [5, "Esther’s banquets"], [8, "A second decree"], [9, "The festival of Purim"]],
  "job": [[1, "Job loses everything"], [3, "Friends debate suffering"], [29, "Job’s final defense"], [32, "Elihu speaks"], [38, "A voice in the storm"], [42, "Job answers"]],
  "psalms": [[1, "Book I · Two paths"], [42, "Book II · Longing for God"], [73, "Book III · A crisis of trust"], [90, "Book IV · A prayer of Moses"], [107, "Book V · Songs of thanks"]],
  "proverbs": [[1, "A parent’s counsel"], [10, "Proverbs of Solomon"], [22, "Sayings of the wise"], [25, "Hezekiah’s collection"], [30, "Agur’s questions"], [31, "Lemuel and a woman of valor"]],
  "ecclesiastes": [[1, "What lasts?"], [3, "A time for everything"], [5, "Wealth and contentment"], [7, "Wisdom and its limits"], [11, "Youth and old age"]],
  "song-of-solomon": [[1, "Fragrance and longing"], [2, "Spring arrives"], [3, "Searching the city"], [4, "A garden enclosed"], [5, "A knock at night"], [6, "The beloved returns"], [7, "A walk in the fields"], [8, "Love and a seal"]],
  "isaiah": [[1, "Judah on trial"], [6, "Isaiah’s call"], [13, "Oracles against nations"], [36, "Jerusalem under threat"], [40, "Comfort for exiles"], [56, "A renewed community"]],
  "jeremiah": [[1, "A young prophet called"], [7, "At the temple gate"], [21, "Kings and prophets"], [30, "Promises of restoration"], [37, "Jerusalem under siege"], [46, "Messages to nations"], [52, "The city falls"]],
  "lamentations": [[1, "A lonely city"], [2, "The walls fall"], [3, "Hope amid grief"], [4, "Gold loses its shine"], [5, "A prayer to return"]],
  "ezekiel": [[1, "A vision by the river"], [4, "Signs of siege"], [25, "Judgment on nations"], [33, "News of the fall"], [37, "The valley of dry bones"], [40, "A temple vision"]],
  "daniel": [[1, "Exiles at court"], [3, "The fiery furnace"], [5, "Writing on the wall"], [6, "The lions’ den"], [7, "Beasts and kingdoms"], [10, "The final vision"]],
  "hosea": [[1, "A family as a sign"], [4, "A case against Israel"], [11, "A parent’s love"], [14, "A call to return"]],
  "joel": [[1, "Locusts devour the land"], [2, "A call to return"], [3, "Nations in the valley"]],
  "amos": [[1, "Judging the neighbors"], [3, "Israel called to account"], [5, "A lament for Israel"], [7, "Five visions"]],
  "obadiah": [[1, "Edom’s pride"], [10, "Violence against a brother"], [15, "The day of the Lord"]],
  "jonah": [[1, "Running from the call"], [2, "A prayer from the depths"], [3, "Nineveh changes course"], [4, "The shade of a plant"]],
  "micah": [[1, "Cities in mourning"], [2, "Stolen fields"], [3, "Corrupt leaders"], [4, "Swords into plowshares"], [5, "A ruler from Bethlehem"], [6, "A courtroom challenge"], [7, "Waiting for mercy"]],
  "nahum": [[1, "A refuge in trouble"], [2, "Nineveh under siege"], [3, "A city held accountable"]],
  "habakkuk": [[1, "A prophet protests"], [2, "An answer on the watchtower"], [3, "A prayer in hard times"]],
  "zephaniah": [[1, "A day of reckoning"], [2, "A call to seek humility"], [3, "Jerusalem sings again"]],
  "haggai": [[1, "Unfinished work"], [2, "Courage for the builders"]],
  "zechariah": [[1, "Visions in the night"], [7, "Fasting and justice"], [9, "A king on a donkey"], [12, "Jerusalem and renewal"]],
  "malachi": [[1, "Offerings at the altar"], [2, "Broken promises"], [3, "A messenger and a refiner"], [4, "The coming day"]],
  "matthew": [[1, "Birth and childhood"], [5, "Sermon on the Mount"], [10, "Sending the Twelve"], [13, "Kingdom parables"], [21, "Entering Jerusalem"], [26, "The cross and resurrection"]],
  "mark": [[1, "A voice in the wilderness"], [4, "Parables and storms"], [8, "Who is Jesus?"], [11, "Entering Jerusalem"], [14, "Arrest and trial"], [16, "The empty tomb"]],
  "luke": [[1, "Two births announced"], [4, "Ministry in Galilee"], [9, "The road to Jerusalem"], [15, "Three stories of loss"], [19, "Arrival in Jerusalem"], [24, "The road to Emmaus"]],
  "john": [[1, "The Word and the witnesses"], [2, "Signs and encounters"], [11, "Lazarus"], [13, "A final supper"], [18, "Trial and crucifixion"], [20, "Resurrection appearances"]],
  "acts": [[1, "Witnesses in Jerusalem"], [8, "Beyond Jerusalem"], [10, "Peter meets Cornelius"], [13, "The first mission journey"], [15, "Council and new journeys"], [21, "From arrest to Rome"]],
  "romans": [[1, "The need for good news"], [4, "Abraham and faith"], [6, "A new life"], [9, "Israel and the promise"], [12, "Life together"], [16, "Personal greetings"]],
  "1-corinthians": [[1, "A divided church"], [5, "Disputes and conduct"], [8, "Food and conscience"], [11, "Gathering for worship"], [12, "Gifts and love"], [15, "Resurrection"], [16, "A collection and farewells"]],
  "2-corinthians": [[1, "Comfort in suffering"], [3, "A new covenant"], [5, "Reconciliation"], [8, "Generosity"], [10, "Authority and weakness"]],
  "galatians": [[1, "Paul tells his story"], [2, "A dispute in Antioch"], [3, "Abraham’s promise"], [4, "Children and heirs"], [5, "Freedom and the Spirit"], [6, "Carrying each other’s burdens"]],
  "ephesians": [[1, "Blessings in Christ"], [2, "A dividing wall falls"], [3, "A prayer for strength"], [4, "One body, many gifts"], [5, "Walking in love"], [6, "The armor of God"]],
  "philippians": [[1, "A letter from prison"], [2, "The humility of Christ"], [3, "Running toward the goal"], [4, "Peace and contentment"]],
  "colossians": [[1, "Christ and creation"], [2, "Roots and growth"], [3, "Putting on a new life"], [4, "Prayer and greetings"]],
  "1-thessalonians": [[1, "A community’s example"], [2, "Memories of the visit"], [3, "Timothy brings news"], [4, "Comfort in grief"], [5, "Staying awake"]],
  "2-thessalonians": [[1, "Endurance under pressure"], [2, "A troubling rumor"], [3, "Work and responsibility"]],
  "1-timothy": [[1, "A charge to Timothy"], [2, "Prayer for everyone"], [3, "Choosing leaders"], [4, "Leading by example"], [5, "Caring for widows"], [6, "Money and contentment"]],
  "2-timothy": [[1, "A gift rekindled"], [2, "Passing on the teaching"], [3, "Difficult times"], [4, "A final charge"]],
  "titus": [[1, "Leaders in Crete"], [2, "Teaching by example"], [3, "Living as neighbors"]],
  "philemon": [[1, "Gratitude for Philemon"], [8, "An appeal for Onesimus"], [17, "A welcome and a debt"], [22, "A room for Paul"]],
  "hebrews": [[1, "The Son and the angels"], [3, "Moses and the wilderness"], [5, "The high priest"], [8, "A better covenant"], [11, "Portraits of faith"], [12, "Running the race"]],
  "james": [[1, "Trials and listening"], [2, "Favoritism and faith"], [3, "The power of speech"], [4, "The roots of conflict"], [5, "Patience and prayer"]],
  "1-peter": [[1, "Living hope"], [2, "Living stones"], [3, "Answering with gentleness"], [4, "Sharing suffering"], [5, "Shepherding the community"]],
  "2-peter": [[1, "Growing in faith"], [2, "False teachers"], [3, "Waiting for the promise"]],
  "1-john": [[1, "Walking in the light"], [2, "An old and new command"], [3, "Love in action"], [4, "Testing the spirits"], [5, "Faith and assurance"]],
  "2-john": [[1, "Truth and love"], [4, "Walking in love"], [7, "Discerning teachers"], [12, "A hoped-for visit"]],
  "3-john": [[1, "A greeting to Gaius"], [5, "Welcoming travelers"], [9, "Diotrephes refuses guests"], [11, "The example of Demetrius"]],
  "jude": [[1, "A call to defend the faith"], [5, "Warnings from the past"], [17, "Remembering the apostles"], [24, "A final blessing"]],
  "revelation": [[1, "A vision on Patmos"], [2, "Letters to seven churches"], [4, "The throne and the Lamb"], [6, "Seals and trumpets"], [12, "The dragon and the beasts"], [17, "Babylon falls"], [21, "A new heaven and earth"]],
};

// Local images and attribution from the Bible Pathway lessons.
const illustrations = {
  "exodus": {"src": "assets/images/lessons/bible-pathway/jordaens-crossing-of-the-red-sea-6a388a2.webp", "title": "Crossing the sea", "alt": "Baroque painting of Israelites crossing between walls of water while Egyptian chariots approach", "caption": "Follow the movement of the crowd in Exodus 14. Where would you stand to see the scene this way?", "credit": "Attributed to Hans Jordaens III · Public domain"},
  "leviticus": {"src": "assets/images/lessons/bible-pathway/11qpaleolev-qumran-cave-11-1c0ef25.webp", "title": "A Leviticus manuscript", "alt": "Close-up of a fragment of a Leviticus scroll written in ancient Hebrew script", "caption": "A fragment from Qumran preserves the book in handwritten form. How would a copyist keep track of repeated phrases?", "credit": "Shai Halevi / Israel Antiquities Authority · CC BY-SA 4.0"},
  "numbers": {"src": "assets/images/lessons/bible-pathway/sinai-peninsula-map-4d8ccac.webp", "title": "Across the wilderness", "alt": "Shaded relief reference map of the Sinai Peninsula between Egypt and the southern Levant", "caption": "Find Sinai and the approaches to Moab. The precise route of the journey is debated.", "credit": "U.S. Central Intelligence Agency · Public domain"},
  "deuteronomy": {"src": "assets/images/lessons/bible-pathway/view-from-mount-nebo-2007-05-830-1330159327-a908ad0.webp", "title": "Looking west", "alt": "Hazy view from the ridge of Mount Nebo in Jordan across the Jordan Valley toward the land west of the river", "caption": "In chapter 34 Moses looks across the land. Compare the horizon today with the places named in the text.", "credit": "Vyacheslav Argenberg · CC BY 2.0"},
  "joshua": {"src": "assets/images/lessons/bible-pathway/excavated-walls-of-jericho-b05b121.webp", "title": "Ancient Jericho", "alt": "Excavated stone tower at ancient Jericho beneath a blue sky", "caption": "This tower predates the story by thousands of years. Why does dating a structure matter when reading Joshua 6?", "credit": "Daniel Case · CC BY-SA 3.0"},
  "judges": {"src": "assets/images/lessons/bible-pathway/rembrandt-samson-and-delilah-about-1628-29-gem-ldega-a5afac1.webp", "title": "Samson and Delilah", "alt": "Painting of Samson asleep in Delilah’s lap as a man cuts his hair", "caption": "In Judges 16 the audience knows what Samson cannot see. How does Rembrandt give us that advantage?", "credit": "Rembrandt · CC BY-SA 4.0"},
  "1-samuel": {"src": "assets/images/lessons/bible-pathway/felix-joseph-barrias-anointing-of-david-by-samuel-8ba6e6d.webp", "title": "Anointing David", "alt": "Nineteenth-century painting of the prophet Samuel anointing the young David with oil before his brothers", "caption": "Who catches your eye first? Compare the painter’s choice with Samuel’s first impression in chapter 16.", "credit": "Félix-Joseph Barrias · Public domain"},
  "2-samuel": {"src": "assets/images/lessons/bible-pathway/tel-dan-stele.webp", "title": "The Tel Dan inscription", "alt": "Fragments of a basalt stone inscribed with Aramaic letters", "caption": "Scholars commonly read a phrase on this stone as “House of David.” What can a dynasty’s name tell us about its founder?", "credit": "Liadmalone · CC BY-SA 4.0"},
  "2-kings": {"src": "assets/images/lessons/bible-pathway/judaean-people-are-being-deported-into-exile-after-t-3e8af7c.webp", "title": "Exile from Lachish", "alt": "Assyrian stone relief showing Judean captives deported after the capture of Lachish", "caption": "This Assyrian relief depicts captives from the campaign in 2 Kings 18. Whose point of view does it preserve?", "credit": "Osama Shukir Muhammed Amin FRCP(Glasg) · CC BY-SA 4.0"},
  "1-chronicles": {"src": "assets/images/lessons/bible-pathway/temple-of-solomon-model-33ad1d2.webp", "title": "Planning the temple", "alt": "Architectural model presenting one reconstruction of Solomon’s Temple", "caption": "David prepares materials for Solomon. Which parts of this modern reconstruction might require the crafts listed in chapter 22?", "credit": "SalemOptix · CC BY-SA 4.0"},
  "2-chronicles": {"src": "assets/images/lessons/bible-pathway/jerusalem-panorama-from-mount-of-olives-07112018-3e1d8a2.webp", "title": "Jerusalem today", "alt": "Panoramic view of Jerusalem from the Mount of Olives", "caption": "Read Solomon’s prayer in chapter 6. How does he imagine worshipers looking toward this city from far away?", "credit": "Beko · CC BY-SA 4.0"},
  "ezra": {"src": "assets/images/lessons/bible-pathway/map-of-the-ancient-near-east-cf8dbb2.webp", "title": "The road home", "alt": "Historical map of the ancient Near East from Egypt and the Mediterranean to Mesopotamia", "caption": "Find Mesopotamia and Judah. What would a returning family need to carry on a journey of this length?", "credit": "Dodd, Mead, and Company · Public domain"},
  "nehemiah": {"src": "assets/images/lessons/bible-pathway/map-of-the-old-city-and-surroundings-of-jerusalem-b57b9df.webp", "title": "Jerusalem’s gates", "alt": "Modern reference map of Jerusalem’s Old City and surrounding valleys and neighborhoods", "caption": "Compare this later city plan with the gates in chapter 3. The walls changed over time.", "credit": "Obendorf · CC BY-SA 3.0"},
  "esther": {"src": "assets/images/lessons/bible-pathway/a-general-map-of-bible-lands-5c99f1d.webp", "title": "A scattered people", "alt": "Historic illustrated map of the lands surrounding the eastern Mediterranean and the biblical world", "caption": "Look east toward Persia. Why does the distance between provinces matter for the messages in Esther 8?", "credit": "Edwin Gardner / Library of Congress · Public domain"},
  "job": {"src": "assets/images/lessons/bible-pathway/jobs-comforters.webp", "title": "Job’s visitors", "alt": "William Blake print of Job and the friends who come to comfort him", "caption": "Which gestures in Blake’s print suggest sympathy? Compare them with the silence in Job 2.", "credit": "William Blake · Public domain"},
  "psalms": {"src": "assets/images/lessons/bible-pathway/jerusalem-old-city-panorama-36a2cd8.webp", "title": "Songs of ascent", "alt": "Wide panorama of Jerusalem’s Old City and surrounding neighborhoods", "caption": "Imagine approaching Jerusalem while singing Psalm 122. What changes when a pilgrim reaches the gates?", "credit": "Nettadi · CC BY-SA 3.0"},
  "proverbs": {"src": "assets/images/lessons/bible-pathway/map-of-the-old-city-and-surroundings-of-jerusalem-b57b9df.webp", "title": "At the city gates", "alt": "Modern reference map of Jerusalem’s Old City and surrounding valleys and neighborhoods", "caption": "Wisdom speaks in public in Proverbs 1. On this later map, where might a speaker find the most listeners?", "credit": "Obendorf · CC BY-SA 3.0"},
  "ecclesiastes": {"src": "assets/images/lessons/bible-pathway/jerusalem-panorama-from-mount-of-olives-07112018-3e1d8a2.webp", "title": "A city of builders", "alt": "Panoramic view of Jerusalem from the Mount of Olives", "caption": "Read chapter 2 while looking across modern Jerusalem. What can a builder leave behind?", "credit": "Beko · CC BY-SA 4.0"},
  "song-of-solomon": {"src": "assets/images/lessons/bible-pathway/lupinus-pilosus-with-mustard-plant-sinapis-in-the-ba-a2786cd.webp", "title": "Spring in Galilee", "alt": "Wildflowers and mustard plants growing in the Lower Galilee", "caption": "Compare the flowers with the sounds and scents in chapter 2. Which senses does the poet add to the scene?", "credit": "Yuvalr · CC BY-SA 3.0"},
  "jeremiah": {"src": "assets/images/lessons/bible-pathway/map-of-the-ancient-near-east-cf8dbb2.webp", "title": "Judah between powers", "alt": "Historical map of the ancient Near East from Egypt and the Mediterranean to Mesopotamia", "caption": "Locate Egypt and Babylonia. Why do the people in Jeremiah 42 see Egypt as a refuge?", "credit": "Dodd, Mead, and Company · Public domain"},
  "hosea": {"src": "assets/images/lessons/bible-pathway/kingdoms-of-israel-and-judah-8th-century-bce-c6ccb44.webp", "title": "The northern kingdom", "alt": "Map of Israel, Judah, and neighboring states in the eighth century BCE", "caption": "Find Israel and Judah on this eighth-century BCE map. Which kingdom does Hosea address as Ephraim?", "credit": "Tobias Schäfer 87 · CC BY 4.0"},
  "joel": {"src": "assets/images/lessons/bible-pathway/shofar-in-rosh-hashanah-5dfb1c2.webp", "title": "A call to gather", "alt": "A man blowing a ram’s-horn shofar", "caption": "Compare the two calls to blow a trumpet in chapter 2. What does each ask the listeners to do?", "credit": "MinoZig · CC BY-SA 4.0"},
  "amos": {"src": "assets/images/lessons/bible-pathway/kingdoms-of-israel-and-judah-8th-century-bce-c6ccb44.webp", "title": "Across a border", "alt": "Map of Israel, Judah, and neighboring states in the eighth century BCE", "caption": "Amos comes from Judah and speaks at Bethel in Israel. Why does the priest tell him to go home in chapter 7?", "credit": "Tobias Schäfer 87 · CC BY 4.0"},
  "obadiah": {"src": "assets/images/lessons/bible-pathway/kingdoms-of-israel-and-judah-8th-century-bce-c6ccb44.webp", "title": "Edom and Judah", "alt": "Map of Israel, Judah, and neighboring states in the eighth century BCE", "caption": "Locate Edom southeast of Judah on this earlier map. How does proximity sharpen the accusation in verse 11?", "credit": "Tobias Schäfer 87 · CC BY 4.0"},
  "jonah": {"src": "assets/images/lessons/bible-pathway/map-of-the-ancient-near-east-cf8dbb2.webp", "title": "The wrong direction", "alt": "Historical map of the ancient Near East from Egypt and the Mediterranean to Mesopotamia", "caption": "Find Nineveh inland and the Mediterranean coast to the west. What does boarding a ship tell us about Jonah’s intentions?", "credit": "Dodd, Mead, and Company · Public domain"},
  "micah": {"src": "assets/images/lessons/bible-pathway/judaean-people-are-being-deported-into-exile-after-t-3e8af7c.webp", "title": "Lachish under siege", "alt": "Assyrian stone relief showing Judean captives deported after the capture of Lachish", "caption": "Micah names Lachish in chapter 1. Compare the prophet’s lament with the conqueror’s image of deportation.", "credit": "Osama Shukir Muhammed Amin FRCP(Glasg) · CC BY-SA 4.0"},
  "nahum": {"src": "assets/images/lessons/bible-pathway/map-of-the-ancient-near-east-cf8dbb2.webp", "title": "The Assyrian capital", "alt": "Historical map of the ancient Near East from Egypt and the Mediterranean to Mesopotamia", "caption": "Locate Nineveh by the Tigris. Watch how the poem uses the image of rushing water.", "credit": "Dodd, Mead, and Company · Public domain"},
  "habakkuk": {"src": "assets/images/lessons/bible-pathway/a-general-map-of-bible-lands-5c99f1d.webp", "title": "A power in the east", "alt": "Historic illustrated map of the lands surrounding the eastern Mediterranean and the biblical world", "caption": "Look toward Babylon. Why does the answer to the prophet’s first complaint provoke another question?", "credit": "Edwin Gardner / Library of Congress · Public domain"},
  "zephaniah": {"src": "assets/images/lessons/bible-pathway/jerusalem-old-city-panorama-36a2cd8.webp", "title": "A city of voices", "alt": "Wide panorama of Jerusalem’s Old City and surrounding neighborhoods", "caption": "Read the sounds of distress in chapter 1 beside the singing in chapter 3. Imagine both filling these streets.", "credit": "Nettadi · CC BY-SA 3.0"},
  "haggai": {"src": "assets/images/lessons/bible-pathway/temple-of-solomon-model-33ad1d2.webp", "title": "Remembering the first temple", "alt": "Architectural model presenting one reconstruction of Solomon’s Temple", "caption": "This model imagines Solomon’s temple. Why might memories of it discourage the builders in Haggai 2?", "credit": "SalemOptix · CC BY-SA 4.0"},
  "zechariah": {"src": "assets/images/lessons/bible-pathway/jerusalem-panorama-from-mount-of-olives-07112018-3e1d8a2.webp", "title": "A city without walls", "alt": "Panoramic view of Jerusalem from the Mount of Olives", "caption": "Compare the modern skyline with the surveyor’s task in Zechariah 2. What makes his measuring line inadequate?", "credit": "Beko · CC BY-SA 4.0"},
  "malachi": {"src": "assets/images/lessons/bible-pathway/bijbels-museum-detail-from-a-model-of-the-tabernacle-eeb4b13.webp", "title": "Offerings at the altar", "alt": "Museum model showing the courtyard and tent of the biblical Tabernacle", "caption": "This model shows the earlier tabernacle. What does Malachi 1 say the quality of an offering reveals about the giver?", "credit": "Yair Haklai · CC BY-SA 4.0"},
  "matthew": {"src": "assets/images/lessons/bible-pathway/bloch-sermononthemount-2f78065.webp", "title": "The Sermon on the Mount", "alt": "Carl Bloch painting of Jesus standing with arm raised on a sunlit hillside teaching diverse men, women, and children", "caption": "Compare the faces in the crowd with the people Jesus calls blessed in chapter 5.", "credit": "Carl Bloch, 1877, Frederiksborg Castle · Public domain"},
  "mark": {"src": "assets/images/lessons/bible-pathway/rembrandt-christ-in-the-storm-on-the-lake-of-galilee-fd68b92.webp", "title": "A storm on the lake", "alt": "Rembrandt painting of a small fishing boat tossed by large waves while frightened disciples struggle with the sails and Jesus is at the stern", "caption": "Find Jesus among the passengers. How does the contrast between sleep and panic shape Mark 4?", "credit": "Rembrandt van Rijn, 1633 · Public domain"},
  "luke": {"src": "assets/images/lessons/bible-pathway/giotto-scrovegni-26-entry-into-jerusalem-64ac983.webp", "title": "Entering Jerusalem", "alt": "Fresco of Jesus riding a donkey into Jerusalem while people lay cloaks before Him and others climb olive trees", "caption": "Compare the crowd’s welcome in Luke 19 with Jesus’ tears as he approaches the city.", "credit": "Giotto di Bondone, Scrovegni Chapel, Padua · Public domain"},
  "john": {"src": "assets/images/lessons/bible-pathway/leonardo-da-vinci-1452-1519-the-last-supper-1495-149-d4ffdec.webp", "title": "Around the table", "alt": "Wall painting of Jesus at the center of a long table with twelve disciples reacting in groups of three", "caption": "John 13 draws attention to a towel and a basin. What would change if the painter centered the scene on those objects?", "credit": "Leonardo da Vinci, Santa Maria delle Grazie, Milan · Public domain"},
  "acts": {"src": "assets/images/lessons/bible-pathway/20101024-acropolis-panoramic-view-from-areopagus-hil-6edf0b4.webp", "title": "Athens from the Areopagus", "alt": "View looking up from the rocky Areopagus hill toward the monumental Parthenon and temples of the Athenian Acropolis", "caption": "Read Acts 17 with the city in view. How does Paul begin with something his audience recognizes?", "credit": "Wikimedia Commons contributor · CC BY-SA 3.0"},
  "galatians": {"src": "assets/images/lessons/bible-pathway/paul-the-apostle-first-missionary-journey-fdc4756.webp", "title": "Through southern Galatia", "alt": "Map tracing Paul and Barnabas’s first missionary journey from Antioch through Cyprus and southern Galatia", "caption": "Trace the journey through the region. Scholars debate which communities received this letter.", "credit": "Roberto Reggi · Public domain"},
  "ephesians": {"src": "assets/images/lessons/bible-pathway/romanempire-117-4439819.webp", "title": "Ephesus and the sea", "alt": "Map showing the extent and provinces of the Roman Empire in 117 CE", "caption": "Find western Asia Minor on this map of 117 CE. What barriers might separate communities around the sea?", "credit": "ArdadN · Public domain"},
  "philippians": {"src": "assets/images/lessons/bible-pathway/roman-road-in-tarsus-mersin-province-545904e.webp", "title": "A road in Tarsus", "alt": "Excavated Roman road running through Tarsus in modern Turkey", "caption": "This road is in Paul’s hometown. Trace the journeys of messengers described in Philippians 2 and imagine the effort each trip took.", "credit": "Nedim Ardoğa · CC BY-SA 3.0"},
  "colossians": {"src": "assets/images/lessons/bible-pathway/romanempire-117-4439819.webp", "title": "Asia Minor", "alt": "Map showing the extent and provinces of the Roman Empire in 117 CE", "caption": "Locate the province of Asia on this later map of 117 CE. Why would neighbors exchange letters as chapter 4 asks?", "credit": "ArdadN · Public domain"},
  "1-thessalonians": {"src": "assets/images/lessons/bible-pathway/romanempire-117-4439819.webp", "title": "Macedonia and Achaia", "alt": "Map showing the extent and provinces of the Roman Empire in 117 CE", "caption": "Locate the two regions named in chapter 1 on this map of 117 CE. How might news have traveled between them?", "credit": "ArdadN · Public domain"},
  "2-thessalonians": {"src": "assets/images/lessons/bible-pathway/roman-road-in-tarsus-mersin-province-545904e.webp", "title": "Travel and rumors", "alt": "Excavated Roman road running through Tarsus in modern Turkey", "caption": "These paving stones survive in Tarsus. How could a distant community check the source of a letter like the one mentioned in chapter 2?", "credit": "Nedim Ardoğa · CC BY-SA 3.0"},
  "1-timothy": {"src": "assets/images/lessons/bible-pathway/romanempire-117-4439819.webp", "title": "A journey across the Aegean", "alt": "Map showing the extent and provinces of the Roman Empire in 117 CE", "caption": "Locate Macedonia and Asia on this map of 117 CE. The opening lines place Timothy and Paul on opposite sides of the sea.", "credit": "ArdadN · Public domain"},
  "2-timothy": {"src": "assets/images/lessons/bible-pathway/roman-road-in-tarsus-mersin-province-545904e.webp", "title": "A request before winter", "alt": "Excavated Roman road running through Tarsus in modern Turkey", "caption": "This Roman road in Tarsus illustrates the infrastructure travelers used. Why does the timing of the request in chapter 4 matter?", "credit": "Nedim Ardoğa · CC BY-SA 3.0"},
  "titus": {"src": "assets/images/lessons/bible-pathway/romanempire-117-4439819.webp", "title": "The island of Crete", "alt": "Map showing the extent and provinces of the Roman Empire in 117 CE", "caption": "Find Crete on this map of 117 CE. Imagine the trip between towns that the task in Titus 1 would require.", "credit": "ArdadN · Public domain"},
  "philemon": {"src": "assets/images/lessons/bible-pathway/roman-road-in-tarsus-mersin-province-545904e.webp", "title": "A journey back", "alt": "Excavated Roman road running through Tarsus in modern Turkey", "caption": "A surviving road in Tarsus evokes travel in the Roman world. Imagine the conversation Onesimus might anticipate at the door.", "credit": "Nedim Ardoğa · CC BY-SA 3.0"},
  "hebrews": {"src": "assets/images/lessons/bible-pathway/bijbels-museum-detail-from-a-model-of-the-tabernacle-eeb4b13.webp", "title": "Inside the courtyard", "alt": "Museum model showing the courtyard and tent of the biblical Tabernacle", "caption": "Use this model to follow the movement from the outer tent to the inner room in Hebrews 9.", "credit": "Yair Haklai · CC BY-SA 4.0"},
  "james": {"src": "assets/images/lessons/bible-pathway/lupinus-pilosus-with-mustard-plant-sinapis-in-the-ba-a2786cd.webp", "title": "Flowers in the field", "alt": "Wildflowers and mustard plants growing in the Lower Galilee", "caption": "James 1 compares wealth to a flower in the heat. What part of the comparison cannot be captured in a single photograph?", "credit": "Yuvalr · CC BY-SA 3.0"},
  "1-peter": {"src": "assets/images/lessons/bible-pathway/romanempire-117-4439819.webp", "title": "Communities across Asia Minor", "alt": "Map showing the extent and provinces of the Roman Empire in 117 CE", "caption": "Find the regions in the greeting on this later map of 117 CE. What binds readers separated by such distances?", "credit": "ArdadN · Public domain"},
  "2-peter": {"src": "assets/images/lessons/bible-pathway/transfiguration-by-feofan-grek-from-spaso-preobrazhe-5911d22.webp", "title": "On the mountain", "alt": "Fifteenth-century icon of the radiant Christ above the disciples at the Transfiguration", "caption": "Compare the painting with the eyewitness account in chapter 1. What does the writer remember hearing?", "credit": "Unknown 15th-century icon painter · Public domain"},
  "1-john": {"src": "assets/images/lessons/bible-pathway/001-the-creation-of-light-0d18b7a.webp", "title": "Light and darkness", "alt": "Engraving of a figure rising above darkness as rays of light break across the waters", "caption": "Compare the opening of Genesis with the image of walking in light in 1 John 1. What does light reveal here?", "credit": "Gustave Doré, 1866 · Public domain"},
  "2-john": {"src": "assets/images/lessons/bible-pathway/gutenberg-bible-library-of-congress-06615fa.webp", "title": "From letter to printed book", "alt": "Johannes Gutenberg’s 42-line Latin Bible on display with hand-illuminated capitals in a glass exhibition case", "caption": "This Bible came centuries later. Why might the writer prefer a visit to a message in ink?", "credit": "Library of Congress, Washington, D.C. · Public domain"},
  "3-john": {"src": "assets/images/lessons/bible-pathway/roman-road-in-tarsus-mersin-province-545904e.webp", "title": "Hospitality on the road", "alt": "Excavated Roman road running through Tarsus in modern Turkey", "caption": "Imagine arriving in an unfamiliar town after walking a road like this one in Tarsus. What might a host provide?", "credit": "Nedim Ardoğa · CC BY-SA 3.0"},
  "jude": {"src": "assets/images/lessons/bible-pathway/bourdon-s-bastien-burning-bush-254244e.webp", "title": "Remembering the Exodus", "alt": "Seventeenth-century painting of Moses removing his sandals before a bush aflame in a pastoral landscape", "caption": "Jude expects readers to know the story of the rescue from Egypt. What does verse 5 ask them to remember next?", "credit": "Sébastien Bourdon, 17th century · Public domain"},
  "revelation": {"src": "assets/images/lessons/bible-pathway/romanempire-117-4439819.webp", "title": "Seven churches in Asia", "alt": "Map showing the extent and provinces of the Roman Empire in 117 CE", "caption": "Find western Asia Minor on this map of 117 CE. Read the seven messages as a letter traveling between communities.", "credit": "ArdadN · Public domain"},
};

const booksMeta = JSON.parse(await fs.readFile(path.join(root, "assets/data/bible/books.json"), "utf8")).books;
for (const b of booksMeta) {
  const [passage, question] = guides[b.slug];
  const entry = wiki[b.slug] ??= { summary: b.about };
  entry.outline = outlines[b.slug];
  const limit = b.verses.length === 1 ? b.verses[0] : b.verses.length;
  if (entry.outline[0][0] !== 1 || entry.outline.some(([start], i, list) =>
    start > limit || (i && start <= list[i - 1][0]))) throw new Error("Invalid outline for " + b.slug);
  if (!entry.images) entry.images = [illustrations[b.slug]];
  for (const image of entry.images) {
    if (!image?.credit) throw new Error("Missing illustration credit for " + b.slug);
    await fs.access(path.join(root, image.src));
  }
  entry.question = question;
  entry.keyVerse = { ref: b.name + " " + passage };
}

await fs.writeFile(OUT_FILE, JSON.stringify(wiki, null, 2) + "\n");
console.log(`Successfully generated book-wiki.json with ${Object.keys(wiki).length} books at ${OUT_FILE}`);
