// Material-culture studies distinguish artifacts, photos of sites, replicas, and teaching models.
// Photo credits and licenses retain the attribution already used in the pathway.
const pd = 'Public domain';
const by = 'CC BY 4.0';
const sa = 'CC BY-SA 4.0';
const sa3 = 'CC BY-SA 3.0';
const image = (file, commons, credit, license, alt) => ({file, url:'https://commons.wikimedia.org/wiki/File:'+commons, credit, license, alt});

export const objects = {
  ur: {
    title:'Ziggurat of Ur', date:'Third millennium BCE · ancient monument, restored', kind:'Site photograph',
    photo:image('ziggarat-of-ur-001-84bc038.webp','Ziggarat_of_Ur_001.jpg','Tla2006',pd,'Restored stepped brick monument with broad staircase'),
    notice:'Look for the raised platforms, stairways and brick construction. The surviving monument has undergone restoration.',
    context:'Genesis 11:31 names Ur in Abram’s family journey. The monumental architecture illustrates urban Mesopotamia, not the identity of a biblical tower.',
    ref:'Genesis 11:31', question:'What can the photograph establish?',
    options:['The precise appearance of Babel','The type and scale of monumental building in ancient Ur','The exact route Abram took'], answer:1,
    limit:'The monument is evidence for Ur’s architecture. It does not identify Babel or establish that Abram visited the building.'
  },
  egypt: {
    title:'Abu Simbel', date:'13th century BCE · reign of Ramesses II', kind:'Site photograph',
    photo:image('templo-de-rams-s-ii-abu-simbel-egipto-2022-04-02-dd-de10b50.webp','Templo_de_Rams%C3%A9s_II,_Abu_Simbel,_Egipto,_2022-04-02,_DD_26-28_HDR.jpg','Diego Delso',sa,'Large seated figures carved into the facade of the Great Temple of Abu Simbel'),
    notice:'Compare the scale of the ruler’s statues with the doorway.',
    context:'Egyptian royal monuments communicate authority. Exodus describes an Egyptian ruler but does not name him.',
    ref:'Exodus 1:8–14', question:'Which inference is strongest?',
    options:['Ramesses II is certainly the pharaoh of Exodus','Egyptian rulers could express power through monumental architecture','This temple records the departure of Israel'], answer:1,
    limit:'The monument belongs to named Egyptian royal history. Connecting a particular pharaoh to Exodus requires additional evidence.'
  },
  dan: {
    title:'Tel Dan Stele', date:'9th century BCE · Aramaic basalt inscription', kind:'Ancient inscription',
    photo:image('tel-dan-stele.webp','%D7%9B%D7%AA%D7%95%D7%91%D7%AA_%D7%91%D7%99%D7%AA_%D7%93%D7%95%D7%93.jpg','Liadmalone',sa,'Fragmentary dark basalt stele incised with ancient letters'),
    notice:'Look for broken edges and surviving lines. Missing fragments matter when reconstructing inscriptions.',
    context:'The widely accepted reading of a phrase as “House of David” attests to a dynastic name outside the biblical text. Compare the promise to David’s house.',
    ref:'2 Samuel 7:12–16', source:['Jewish Museum object guide','https://thejewishmuseum.org/wp-content/uploads/2025/07/JM_Collection_Tel_Dan_Section_Text_FINAL-2.pdf'],
    question:'What does the dynastic name support?',
    options:['An external reference to David’s dynasty','An eyewitness account of David’s entire reign','The exact boundaries of David’s kingdom'], answer:0,
    limit:'The later inscription is important independent evidence for the dynasty, not a biography of David.'
  },
  qeiyafa: {
    title:'Khirbet Qeiyafa', date:'Early Iron Age · excavated fortified settlement', kind:'Site photograph',
    photo:image('khirbet-qeiyafa-15-dc042ea.webp','Khirbet_Qeiyafa_15.jpg','Hoshvilim',sa,'Excavated stone walls and gate at Khirbet Qeiyafa'),
    notice:'Identify the gate, wall alignment, and stone foundations. Upper walls and roofs do not survive intact.',
    context:'Excavated fortifications in the Elah Valley illustrate questions about settlement and political organization near the period traditionally associated with David.',
    ref:'1 Samuel 17:1–3', question:'Which conclusion needs more evidence?',
    options:['Stone structures survive','The settlement was fortified','David personally ordered this wall built'], answer:2,
    limit:'Dating, political affiliation, and the identity of builders remain matters of archaeological interpretation.'
  },
  lachish: {
    title:'Lachish relief', date:'701 BCE campaign · Assyrian palace relief', kind:'Ancient relief',
    photo:image('judaean-people-are-being-deported-into-exile-after-t-3e8af7c.webp','Judaean_people_are_being_deported_into_exile_after_the_capture_of_Lachish.jpg','Osama Shukir Muhammed Amin FRCP(Glasg)',sa,'Carved stone relief depicting Judean people leaving Lachish'),
    notice:'Look for people, their possessions and how the image organizes the scene. It was carved for an Assyrian royal palace.',
    context:'The relief depicts Assyria’s conquest of Lachish during Sennacherib’s campaign. The biblical account names the campaign in Judah.',
    ref:'2 Kings 18:13–17', source:['British Museum educator guide','https://www.britishmuseum.org/sites/default/files/2019-09/Arab_World_Resource_Web.pdf#page=27'],
    question:'Whose viewpoint shaped this visual source?',
    options:['A modern photographer alone','The Assyrian royal court','The author of Lamentations'], answer:1,
    limit:'The relief is material evidence of the campaign and imperial representation; it is not a neutral record of every person’s experience.'
  },
  temple: {
    title:'Model of Solomon’s Temple', date:'Modern interpretation of 1 Kings 6', kind:'Architectural model',
    photo:image('temple-of-solomon-model-33ad1d2.webp','Temple_of_Solomon_model.jpg','SalemOptix',sa,'Architectural model of Solomon’s Temple'),
    notice:'Compare the entrance, main building and surrounding features to the measured model in this lesson.',
    context:'1 Kings 6 gives dimensions and furnishings. A modern reconstruction fills in choices where the text and surviving evidence do not establish an exact appearance.',
    ref:'1 Kings 6:2–3', question:'Which is the best way to use the model?',
    options:['Treat every detail as an excavated original','Compare its design decisions to the biblical measurements','Assume it represents the temple in Jesus’ day'], answer:1,
    limit:'This depicts an interpretation of the First Temple. The Second Temple and Herod’s later complex belong to different historical periods.'
  },
  synagogue: {
    title:'Synagogue ruins at Capernaum', date:'Historic aerial photograph · 1937–38', kind:'Site photograph',
    photo:image('zoltan-kluger-ruins-of-the-synagogue-at-capernaum-43ac604.webp','Zoltan_Kluger._Ruins_of_the_Synagogue_at_Capernaum.jpg','Zoltan Kluger',pd,'Aerial photograph of excavated synagogue and adjacent ruins'),
    notice:'Observe the large public building in relation to the much smaller rooms around it.',
    context:'Mark places Jesus teaching in Capernaum’s synagogue. The prominent limestone synagogue remains shown here belong to a later building.',
    ref:'Mark 1:21–22', source:['Custody of the Holy Land · Capernaum','https://www.custodia.org/en/sanctuaries/capernaum/'],
    question:'Does this image show the exact synagogue Jesus entered?',
    options:['Yes, every standing wall is first-century','No; the photograph shows the site and later remains','It was a Roman theater'], answer:1,
    limit:'Local continuity helps orient the Gospel scene, but surviving structures and earlier phases must be distinguished.'
  },
  pilate: {
    title:'Pilate inscription', date:'Original: 26–36 CE · Caesarea', kind:'Photograph of a replica',
    photo:image('pilate-stone-copy-milano-9ca1b56.webp','Pilate_Stone_copy_Milano.JPG','Reinhard Dietrich',by,'Replica of the damaged limestone Latin inscription naming Pontius Pilate'),
    notice:'Look closely at the broken inscription. Its Latin letters survive incompletely; restorations are marked in scholarly transcriptions.',
    context:'The original, found at Caesarea, names Pontius Pilate in a dedication and identifies him as prefect of Judea.',
    ref:'Luke 3:1–2', source:['Israel Museum · original inscription','https://www.imj.org.il/en/node/6580989'],
    question:'What is this artifact evidence for?',
    options:['The precise dialogue during Jesus’ trial','The historical Roman official and his title','A complete list of Judean governors'], answer:1,
    limit:'The inscription independently attests Pilate’s office. It is not a transcript of the trial, and the photographed stone is a copy.'
  },
  ossuary: {
    title:'Ossuary associated with Caiaphas', date:'Roman-period Jerusalem · carved bone box', kind:'Ancient object',
    photo:image('ossuary-of-the-high-priest-caiaphas-p1180853-1c8b28a.webp','Ossuary_of_the_high_priest_Caiaphas_P1180853.jpg','Deror avi',sa3,'An ornamented limestone bone box with carved rosette designs'),
    notice:'Compare the carved patterns and rectangular container form. An ossuary held bones after an earlier burial stage.',
    context:'The inscription and find context have led many scholars to associate this box with the family of Caiaphas. Identification with the specific high priest is not certain.',
    ref:'Matthew 26:57', question:'Which statement is most cautious?',
    options:['The named person’s identity is beyond dispute','The object illustrates a burial practice and a possible association with Caiaphas','This box is Jesus’ tomb'], answer:1,
    limit:'A family name and archaeological context can make an identification plausible without proving every detail.'
  },
  road: {
    title:'Roman road in Tarsus', date:'Roman-era infrastructure · modern excavation', kind:'Site photograph',
    photo:image('roman-road-in-tarsus-mersin-province-545904e.webp','Roman_road_in_Tarsus,_Mersin_Province.jpg','Nedim Ardoğa',sa3,'Excavated paved street in Tarsus'),
    notice:'Observe the paving, width, and surviving sides of the street.',
    context:'Acts 22:3 identifies Paul with Tarsus. Roads and ports supported movement of people, commerce, letters and officials across the empire.',
    ref:'Acts 22:3', question:'What does the street help us understand?',
    options:['Infrastructure that made travel and communication possible','The exact street Paul followed on a given day','The contents of Paul’s letters'], answer:0,
    limit:'The excavated street illustrates Roman infrastructure; it is not evidence that Paul walked its precise surviving section.'
  },
  erastus: {
    title:'Erastus pavement inscription', date:'Roman Corinth · Latin inscription', kind:'Ancient inscription',
    photo:image('erastus-stone-at-theater-of-corinth-cropped-c281024.webp','Erastus_stone_at_Theater_of_Corinth_(cropped).jpg','Rduncan2',sa,'Latin lettering carved into pavement stones near the theater in Corinth'),
    notice:'Look for lettering cut directly into the paving. An inscription in public space can commemorate civic service.',
    context:'Romans 16:23 greets Erastus, a city official; the Corinthian inscription also names an Erastus. The identification of the two men is debated.',
    ref:'Romans 16:23', question:'What can a shared name establish by itself?',
    options:['The two men must be the same person','That further comparison of date, role, and place is needed','The entire Roman church met here'], answer:1,
    limit:'The inscription offers relevant civic context. A shared name is not enough to demonstrate that both texts concern the same individual.'
  },
  scroll: {
    title:'Great Isaiah Scroll', date:'Late Second Temple period · Qumran', kind:'Ancient manuscript',
    photo:image('great-isaiah-scroll-27774b6.webp','Great_Isaiah_Scroll.jpg','Ardon Bar Hama / Israel Museum',pd,'An opened scroll showing columns of handwritten Hebrew text'),
    notice:'Observe the columns and seams. The scroll is read in sequence, not turned like pages in a bound book.',
    context:'The scroll preserves the book of Isaiah and illustrates how biblical texts were copied on a material support before printed books.',
    ref:'Isaiah 40:8', question:'What can a surviving manuscript help scholars investigate?',
    options:['The copier’s every private thought','Textual readings, writing practices and transmission','The exact wording of every lost earlier manuscript'], answer:1,
    limit:'A manuscript is a surviving witness, not the original autograph or a guarantee that no earlier variant existed.'
  }
};

export const exhibits = {
  'world-of-the-bible': ['ur','egypt','lachish','pilate'],
  'exodus': ['egypt','ur'],
  'joshua-to-david': ['qeiyafa','dan'],
  'kingdoms-prophets-exile': ['lachish','dan'],
  'temple-and-gods-presence': ['temple','scroll'],
  'world-of-jesus': ['synagogue','pilate'],
  'holy-week': ['pilate','ossuary'],
  'acts-jerusalem-to-nations': ['road','erastus'],
  'pauls-missionary-journeys': ['road','erastus'],
  'epistles': ['erastus','road'],
  'how-the-bible-reached-us': ['scroll','dan']
};

export const scenes = {
  temple: {
    title:'Explore Solomon’s Temple', description:'Orbit a cubit-scaled architectural study of 1 Kings 6. Open the cutaway and inspect the porch, main hall and inner sanctuary.',
    note:'Reconstruction, not an excavation or a depiction of Herod’s Temple. The main building is 60 × 20 × 30 cubits; the inner room is 20 × 20 × 20. Wall thickness, roofs, supports, courtyard layout, decoration and materials are illustrative.',
    source:['Read the building description','1 Kings 6:2–3'], sceneId:'temple',
    stations:[
      {title:'Whole building',ref:'1 Kings 6:2–3',detail:'The main building is 60 cubits long, 20 wide and 30 high. The porch projects 10 cubits in front; it is additional to the main building.',target:[0,10,0],distance:119,cutaway:false},
      {title:'Porch & pillars',ref:'1 Kings 7:15–22',detail:'Two bronze pillars stand at the entrance. The height described in 1 Kings 7 is 18 cubits for each shaft. Their detailed ornament is simplified here.',target:[35,10,0],distance:47,cutaway:false},
      {title:'Main hall',ref:'1 Kings 6:15–22',detail:'The main hall extends 40 cubits before the inner room. Notice the gold-colored surfaces and the cedar paneling as interpretive material choices.',target:[10,8,0],distance:49,cutaway:true},
      {title:'Inner room',ref:'1 Kings 6:19–28',detail:'The inner room measures 20 cubits in length, width and height. Its cube is nested inside the taller overall building. The ark and cherubim are simplified teaching forms.',target:[-20,6,0],distance:36,cutaway:true},
      {title:'Compare the spaces',ref:'1 Kings 8:27–30',detail:'Why does Solomon say even the highest heaven cannot contain God? Use the spatial model to understand the building without reducing divine presence to a room.',target:[0,7,0],distance:84,cutaway:true}
    ]
  },
  courtyard: {
    title:'Step into a Galilean household', description:'Explore a first-century village-style dwelling. Inspect the roof, courtyard, household tools and a lamp; switch from daylight to evening.',
    note:'An illustrative composite inspired by excavated Capernaum houses; not an identification of the house in Mark 2. Dimensions, arrangement, furnishings and roof details are teaching choices.',
    source:['Archaeology of first-century Capernaum','https://rsc.byu.edu/ministry-peter-chief-apostle/simon-peter-capernaum-archaeological-survey-first-century-village'],sceneId:'courtyard',
    stations:[
      {title:'Village courtyard',ref:'Mark 1:29–33',detail:'Rooms opening onto shared courts supported work and family life. Think about how a gathering might occupy the doorway and courtyard.',target:[0,1,0],distance:23,cutaway:false},
      {title:'Flat roof',ref:'Mark 2:1–12',detail:'Wood beams, reeds and earthen covering are a plausible construction type. Use Open cutaway to see a room underneath and consider why Mark describes opening the roof.',target:[-4.4,2.5,-3],distance:11,cutaway:false},
      {title:'Food & grinding',ref:'Matthew 13:33',detail:'Storage jars, a hand mill and bowls represent household food preparation. Jesus’ image of leaven uses a familiar domestic process.',target:[3.3,.8,1.5],distance:7.8,cutaway:true},
      {title:'Lamp & room',ref:'Luke 15:8–10',detail:'A small oil lamp offers a limited pool of light. Try evening mode: sweeping a dark floor makes the parable’s search for the coin tangible.',target:[-4.9,.6,-3.2],distance:7.5,cutaway:true},
      {title:'Work & storage',ref:'Matthew 5:14–16',detail:'Jars and baskets occupy useful space rather than decorating the room. Notice why lifting a lamp onto a stand makes a difference.',target:[4.7,.7,-3.1],distance:9.4,cutaway:true}
    ]
  }
};
export const sceneLessons = {'temple-and-gods-presence':'temple','world-of-jesus':'courtyard','jesus-ministry':'courtyard','jesus-parables-lab':'courtyard'};
