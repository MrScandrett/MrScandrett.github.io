/* News on the trail: what was happening in the wider world, how word of it
   reached each journey, and how it might have felt to hear it for the first time.
   The events are real. The travelers, their lines and their choices are invented.
   "react" lists one [mood change, line] per traveler, in party order.
   "later" is news the travelers could not have known yet. */
const trailHistory = (() => {
  function news(at, channel, headline, happened, heard, body, fact, search, react, choices) {
    return { at, channel, headline, happened, heard, body, fact, search, react, choices };
  }
  // Two answers to news: spend some supplies to sit with it, or keep moving.
  function answer(sit, food, mood, go, after) {
    return [{ label: sit, food, mood }, { label: go, food: 0, mood: after || 0 }];
  }

  return {
    oregon: {
      look: 'oregon', era: 'Spring to autumn, 1848', mood: 65,
      crew: ['keeps the family accounts', 'home from the war with Mexico', 'seventeen and restless', 'midwife who reads aloud', 'ten years old'],
      news: [
        news(0, 'paper', 'PEACE WITH MEXICO: Senate Approves the Treaty', 'March 10, 1848', 'April 1848, about a month later',
          'A newsboy at Independence waves a paper already soft from handling. The war is over. Mexico gives up a vast stretch of land, California included.',
          'The Treaty of Guadalupe Hidalgo moved more than 500,000 square miles to the United States. Mexicans and Native nations living there had no seat at the table.',
          'Treaty of Guadalupe Hidalgo National Archives',
          [[3, 'So the country now runs to the other ocean.'], [-8, 'I was there. Some of us did not come home to read this.'], [5, 'California! Who lives out there, anyway?'], [-2, 'People already live on that land. Nobody asked them.'], [2, 'Does this mean Ben can stay with us now?']],
          answer('Stay an hour and read every column', 8, 6, 'Fold the paper and yoke the oxen')),
        news(102, 'rider', 'The King of France Has Fled!', 'February 24, 1848', 'April 1848, two months later',
          'A late party overtakes you at the river with a newspaper from St. Louis. There was fighting in the streets of Paris. France says it is a republic now, and other cities in Europe are rising.',
          '1848 is called the year of revolutions. The news crossed the Atlantic by ship, then moved west by steamboat and saddlebag.',
          'revolutions of 1848 Library of Congress',
          [[2, 'Kings falling. I wonder what bread costs in Paris.'], [-3, 'Street fighting. I have heard enough gunfire.'], [8, 'People threw out a king! Anything can change.'], [1, 'My mother remembers when France cut off a king’s head.'], [-2, 'Are they going to fight here too?']],
          answer('Argue it out over supper', 8, 5, 'Save the talk for the road')),
        news(302, 'talk', 'Killings at the Whitman Mission', 'November 29, 1847', 'May 1848, six months later',
          'Riders heading east stop at your fire and speak quietly. Marcus and Narcissa Whitman and others are dead at their mission near the end of your road. There is talk of war.',
          'Measles brought by newcomers had killed about half the Cayuse near the mission. Some Cayuse blamed Dr. Whitman and killed him, his wife and others. Settlers then made war on the Cayuse for years.',
          'Whitman mission National Park Service Cayuse',
          [[-10, 'We are walking toward that. Six months and we knew nothing.'], [-12, 'Talk of war. It never punishes only the guilty.'], [-6, 'Should we even go to Oregon?'], [-8, 'Measles. Their children first. I have seen what it does.'], [-10, 'I do not want to sleep tonight.']],
          answer('Sit together and let everyone speak', 12, 10, 'Set a night watch and say no more', -3)),
        news(1288, 'rider', 'GOLD in California!', 'January 24, 1848', 'August 1848, seven months later',
          'A man riding east from California pours yellow grains into his palm. A carpenter found gold at a sawmill, and now the towns are emptying. “Turn south,” he says, “and be rich by Christmas.”',
          'James Marshall found gold at Sutter’s Mill in January. Most people in the eastern states did not believe it until President Polk confirmed it in December.',
          'Sutter’s Mill 1848 gold discovery Library of Congress',
          [[-4, 'A handful of dust is not a harvest.'], [4, 'I have followed one great promise already.'], [14, 'Turn south! Please. This is our chance!'], [-2, 'I have met men who sell maps to treasure.'], [6, 'Is it really lying in the water?']],
          [{ label: 'Hold a family vote and stay the course', food: 12, mood: 6 }, { label: 'Refuse to discuss it and roll on', food: 0, mood: -5 }])
      ],
      later: [
        ['August 14, 1848', 'Congress made Oregon a U.S. territory. Word did not reach Oregon until the new governor arrived in March 1849.'],
        ['July 19–20, 1848', 'The Seneca Falls Convention in New York declared that women should have equal rights, including the vote.'],
        ['November 7, 1848', 'Zachary Taylor was elected President while your oxen were still resting.']
      ]
    },

    gold: {
      look: 'gold', era: 'April to September, 1849', mood: 70,
      crew: ['feeds everyone first', 'sold a farm to buy this wagon', 'certain of striking it rich'],
      news: [
        news(0, 'paper', 'THE PRESIDENT SAYS IT IS TRUE', 'December 5, 1848', 'all winter, and still shouted in April',
          'The paper reprints President Polk’s message to Congress: the reports of California gold are so remarkable that they would hardly be believed without official proof. Prices in Independence have doubled.',
          'Polk’s message turned rumor into a rush. Tens of thousands set out in 1849, giving the “forty-niners” their name.',
          'President Polk December 1848 message gold',
          [[3, 'Flour costs twice what it did yesterday.'], [6, 'If the President says so, I did right to sell the farm.'], [10, 'I told you! I told all of you!']],
          answer('Buy a round of coffee and celebrate', 4, 6, 'Roll out before the crowd does')),
        news(23, 'talk', 'Cholera on the Platte', 'spring 1849', 'within days, from fresh graves',
          'You pass new graves beside the road. A man from the next train says cholera: healthy at breakfast, buried by dark.',
          'Cholera spread along the trails through dirty water and killed thousands of travelers in 1849. Nobody yet knew for certain how it spread.',
          '1849 cholera overland trail',
          [[-10, 'From now on we boil every drop.'], [-8, 'My cousin died of it in St. Louis.'], [-6, 'We will be fine. We have to be.']],
          answer('Stop to scrub barrels and boil water', 6, 10, 'Hurry past the graves', -5)),
        news(60, 'rider', 'Blood Near Coloma', 'April 1849', 'July 1849, three months later',
          'A rider coming east says miners have attacked Native villages near Coloma and killed many people. Some around the campfire cheer. Others look away.',
          'In April 1849 miners, many from Oregon, killed Nisenan people near Coloma. It was the start of years of violence in which California’s Native population was devastated.',
          'Nisenan 1849 Coloma massacre',
          [[-12, 'Those were families. I will not cheer that.'], [-8, 'What kind of place are we hauling ourselves to?'], [-7, 'I thought the gold was just lying there, waiting.']],
          [{ label: 'Say out loud that it was wrong', food: 0, mood: 6 }, { label: 'Stay silent and keep walking', food: 0, mood: -5 }]),
        news(85, 'paper', 'DELEGATES MEET TO WRITE A CONSTITUTION', 'September 1, 1849', 'mid-September, two weeks later',
          'A handbill at a trading tent says delegates at Monterey are writing rules for a state of California. The talk is that slavery will be banned there.',
          'The Monterey convention wrote a constitution that banned slavery. It also gave the vote to white men only.',
          '1849 California constitutional convention Monterey',
          [[5, 'No one owns anyone. Good.'], [2, 'Laws might mean my claim is safe.'], [4, 'A state already! We are just in time.']],
          answer('Read it aloud to the whole camp', 4, 6, 'Head for the diggings'))
      ],
      later: [
        ['April 1850', 'California passed a law letting Native people, including children, be forced into labor.'],
        ['April 1850', 'A Foreign Miners’ Tax charged miners who were not U.S. citizens $20 a month, and drove many from their claims.'],
        ['September 9, 1850', 'California became the 31st state. News of it reached San Francisco by steamship in October.']
      ]
    },

    corps: {
      look: 'corps', era: 'May 1804 to late 1805', mood: 68,
      crew: ['paddler with family in St. Louis', 'speaks several languages', 'writes down every bend of the river'],
      news: [
        news(0, 'letter', 'The Territory Changes Flags', 'March 9, 1804', 'within a day, across the river',
          'A letter from St. Louis: the flag over the town is now American. France sold Louisiana, though most of the people living on it were never asked. The same mail says Haiti has declared itself free.',
          'The Louisiana Purchase was a claim bought from France over lands where many Native nations lived. Haiti declared independence on January 1, 1804, after enslaved people won their revolution.',
          'Louisiana Purchase transfer St. Louis 1804 Haiti independence',
          [[-3, 'My mother still thinks of herself as French.'], [-5, 'Whose land did they say they sold?'], [6, 'A whole country to draw. I need more paper.']],
          answer('Read the letter twice by the fire', 4, 7, 'Load the boats')),
        news(23, 'talk', 'The Winter the Sickness Came', 'about 1781', 'October 1804, told as memory',
          'A Mandan elder points to abandoned village rings along the river. Smallpox came more than twenty years ago and most of the people died. The survivors moved upriver.',
          'A smallpox epidemic around 1781 swept the Great Plains. The expedition’s journals record the ruined villages and what the Mandan told them.',
          'smallpox 1781 Mandan villages',
          [[-7, 'I will not look at those rings the same way.'], [-6, 'This is not old news to the person telling it.'], [-4, 'My map showed this country as empty. It was never empty.']],
          answer('Stay and listen to the whole account', 4, 9, 'Thank them and return to camp', -2)),
        news(36, 'talk', 'A Child Is Born at Fort Mandan', 'February 11, 1805', 'the same evening',
          'Word runs through camp on a bitter night: Sacagawea, the young Shoshone woman traveling with the interpreter Charbonneau, has had a son.',
          'Jean Baptiste Charbonneau traveled to the Pacific on his mother’s back. Sacagawea’s knowledge and presence helped the expedition along the way.',
          'Jean Baptiste Charbonneau born Fort Mandan',
          [[10, 'A baby! Someone put water on to boil.'], [8, 'Listen to that voice. Strong.'], [7, 'I am writing the date down.']],
          answer('Share extra supper to celebrate', 6, 8, 'Smile and go back to packing', 2)),
        news(80, 'talk', '“Do Them No Harm”', 'September 1805', 'many years later, as Nimiipuu tradition tells it',
          'Starving, you stumble out of the mountains to a Nimiipuu camp, and they feed you. Their descendants tell that an elder woman, Watkuweis, who had once been helped by white people, urged that the strangers be spared.',
          'This story comes from Nimiipuu (Nez Perce) oral tradition. The expedition’s journals do not mention it, which is a reason to ask what else they missed.',
          'Watkuweis Nez Perce Lewis and Clark',
          [[9, 'I thought we would die up there.'], [10, 'We owe them more than we can trade.'], [6, 'A kindness done long ago, and it reached us.']],
          answer('Stay, recover and learn their route', 4, 8, 'Trade quickly and move on'))
      ],
      later: [
        ['July 11, 1804', 'Vice President Aaron Burr shot Alexander Hamilton in a duel. The expedition did not hear for two years.'],
        ['December 2, 1804', 'Napoleon crowned himself Emperor of the French.'],
        ['March 4, 1805', 'Thomas Jefferson began a second term. His explorers were still iced in at Fort Mandan.']
      ]
    },

    zambezi: {
      look: 'zambezi', era: 'May to November, 1858', mood: 65,
      crew: ['knows the sandbars', 'keeps the boiler alive', 'fills the notebooks'],
      news: [
        news(0, 'letter', 'Mail from Home: War in India', '1857–58', 'the last mail before the delta',
          'A bundle of old newspapers: the great rising against British rule in India, towns besieged, cruel revenge on both sides.',
          'Indian soldiers and civilians rose against the East India Company in 1857. After it was crushed, the British Crown took direct rule in August 1858.',
          '1857 Indian Rebellion British Library',
          [[-2, 'So your country rules there too.'], [-6, 'My brother is a soldier. The paper is three months old.'], [-3, 'Each paper tells it from one side only.']],
          answer('Read the papers aloud on deck', 4, 6, 'Stow them and take soundings')),
        news(23, 'talk', 'War on the River', 'mid-1858', 'the same week, from canoes',
          'Canoes hurry downstream. The Portuguese are fighting Mariano, a powerful estate holder whose armed men have been raiding the villages. Smoke rises past the next bend.',
          'The expedition arrived in the middle of this war. Raiding for captives fed a slave trade that was emptying parts of the valley.',
          'Livingstone 1858 Mariano war Zambezi',
          [[-10, 'My aunt’s village is on that bank.'], [-6, 'Keep the steam up in case we must run.'], [-7, 'I came to map a river and found a war.']],
          answer('Wait and share food with families who fled', 8, 9, 'Steam past quickly', -6)),
        news(48, 'talk', 'Where the Children Went', '1850s', 'told carefully, at Sena',
          'At Sena a woman asks whether your boat carries people away. Her two children were taken by raiders. She wants to know where ships go.',
          'Slave trading continued in East Africa long after Britain banned its own trade in 1807. Its largest later market in the region, at Zanzibar, closed in 1873.',
          'East African slave trade Zanzibar 1873',
          [[-8, 'I have no answer to give her.'], [-6, 'Britain stopped its own trade, but this goes on.'], [-7, 'Write down the children’s names. Exactly.']],
          answer('Record her account with care', 4, 6, 'Offer a little cloth and leave', -3)),
        news(75, 'letter', 'The Ocean Has Been Wired!', 'August 16, 1858', 'late October, two months later',
          'A mail canoe brings the sensation: a telegraph cable now lies under the Atlantic, and the Queen has sent a message to the President in hours instead of weeks.',
          'The first transatlantic cable failed within a month. By the time you cheered, it was already silent.',
          '1858 transatlantic cable Queen Victoria message',
          [[2, 'Hours! And our mail took since August.'], [9, 'Now that is engineering.'], [6, 'One day a wire may reach even here.']],
          answer('Toast the engineers with strong tea', 4, 7, 'File the cutting and carry on', 2))
      ],
      later: [
        ['July 1, 1858', 'Papers by Charles Darwin and Alfred Russel Wallace on natural selection were read in London.'],
        ['September 1858', 'The Atlantic cable went dead. A lasting one did not work until 1866.'],
        ['November 24, 1859', 'Darwin published On the Origin of Species.']
      ]
    },

    earhart: {
      look: 'earhart', era: 'May to July, 1937', mood: 72,
      crew: ['flies the long legs', 'reads stars and radio'],
      news: [
        news(0, 'radio', 'HINDENBURG BURNS AT LAKEHURST', 'May 6, 1937', 'that same night, by radio',
          'The hangar radio crackles. The great German airship caught fire while coming in to land. It burned in about half a minute. Mechanics stop with tools in their hands.',
          '36 people died. Film, photographs and a reporter’s shaken voice reached millions almost at once, and passenger airships never recovered.',
          'Hindenburg disaster 1937 National Archives',
          [[-9, 'Half a minute. Check our fuel lines again.'], [-7, 'I watched that ship pass overhead once.']],
          answer('Walk round the plane together, bolt by bolt', 5, 10, 'Switch the radio off and load up', -2)),
        news(23, 'paper', 'GOLDEN GATE BRIDGE OPENS', 'May 27, 1937', 'next morning, in the Miami papers',
          'The front page shows thousands walking across the new bridge, just over the water from where this journey began in Oakland.',
          'Its 4,200-foot main span was then the longest in the world. Pedestrians had it for a day before the cars.',
          'Golden Gate Bridge opening day 1937',
          [[5, 'We will fly right past it on the way home.'], [6, 'Good. Another landmark I can steer by.']],
          answer('Cut out the picture for the logbook', 3, 6, 'Leave the paper for the next crew')),
        news(48, 'telegram', 'FORMER KING WEDS IN FRANCE STOP', 'June 3, 1937', 'a few days later, by cable',
          'A telegraph clerk in Natal hands over the latest: the man who gave up the British throne last December has married Wallis Simpson.',
          'Edward VIII abdicated in December 1936 so he could marry Simpson, who was divorced. Undersea cables carried the story round the world in minutes.',
          'Edward VIII abdication Wallis Simpson wedding 1937',
          [[3, 'People can walk away from a crown after all.'], [-1, 'I would rather have tomorrow’s wind report.']],
          answer('Sit down to coffee and gossip', 3, 6, 'Ask the clerk for weather instead')),
        news(75, 'radio', 'JOE LOUIS IS CHAMPION OF THE WORLD', 'June 22, 1937', 'days later in New Guinea',
          'A shortwave set on a verandah in Lae repeats it through the static: Joe Louis knocked out James Braddock in Chicago to take the heavyweight title.',
          'Louis was the first Black heavyweight champion since Jack Johnson. Across Black America, people poured into the streets to celebrate.',
          'Joe Louis Braddock 1937 Smithsonian',
          [[7, 'He did not let anyone tell him it could not be done.'], [5, 'For a minute it sounded like home.']],
          answer('Stay by the set until the signal fades', 4, 7, 'Go and test the direction finder', 1))
      ],
      later: [
        ['July 2, 1937', 'The disappearance of Earhart and Noonan became front-page news worldwide, and ships and planes searched for more than two weeks.'],
        ['July 7, 1937', 'Fighting at the Marco Polo Bridge began full-scale war between Japan and China.'],
        ['December 21, 1937', 'Snow White and the Seven Dwarfs premiered in Los Angeles.']
      ]
    },

    silk: {
      look: 'silk', era: 'Spring 801 to winter', mood: 65,
      crew: ['Sogdian trader who reads three scripts', 'from Baghdad, heading home', 'camel master', 'papermaker’s apprentice'],
      news: [
        news(0, 'talk', 'Japan Has Moved Its Capital', '794', 'spring 801, seven years later',
          'In a Chang’an tea house, a monk who sailed with Japanese travelers says their court now sits in a new city, Heian, laid out in squares much like this one.',
          'Heian-kyō, today’s Kyoto, was modeled partly on Chang’an. It remained the emperor’s home for over a thousand years.',
          'Heian-kyo modeled on Chang’an',
          [[3, 'New capital, new buyers for silk.'], [-2, 'A whole court can move home. I only want to reach mine.'], [1, 'Seven years and we are just hearing?'], [5, 'I wonder what paper they make there.']],
          answer('Buy the monk tea and ask more', 2, 6, 'Finish loading the camels')),
        news(600, 'talk', 'Dunhuang Has a New Master', 'about 786', 'at the gate, fifteen years on',
          'Soldiers at the gate answer to the Tibetan Empire. Townspeople whisper that the city held out for years before it gave up. You may pass, for a fee.',
          'The Tibetan Empire held Dunhuang from the 780s until 848. Its caves preserve thousands of manuscripts in Chinese, Tibetan, Sogdian and more.',
          'Dunhuang Tibetan period manuscripts British Library',
          [[-7, 'My grandfather traded here under another flag.'], [-3, 'Say little. Pay the fee.'], [-6, 'If they take the camels we are finished.'], [-2, 'The painters are still working in the caves.']],
          answer('Visit the painted caves to steady everyone', 2, 10, 'Pay and leave by morning', -3)),
        news(1500, 'talk', 'The Caliph Is Sending an Elephant', '801', 'within months, market to market',
          'A Kashgar merchant swears the Caliph Harun al-Rashid is sending a live elephant to a king at the far western edge of the world. Half the market refuses to believe it.',
          'The elephant, Abul-Abbas, was real. It reached Charlemagne’s court at Aachen in 802.',
          'Abul-Abbas elephant Charlemagne',
          [[4, 'What does an elephant cost to feed?'], [9, 'That is my Caliph. That is my city!'], [-1, 'Try getting an elephant across this desert.'], [6, 'I would give a week’s wages to see it.']],
          answer('Trade stories until the lamps go out', 2, 7, 'Strike a bargain and move on')),
        news(1900, 'letter', 'A New Emperor in the West', 'December 25, 800', 'autumn 801, about ten months later',
          'A letter passed through many hands says the king of the Franks was crowned Emperor in Rome by the Pope. The Romans of Constantinople, who already have a ruler, are said to be furious.',
          'Charlemagne was crowned on Christmas Day, 800. Constantinople was ruled then by the Empress Irene.',
          'Charlemagne coronation 800',
          [[1, 'Same king who is getting the elephant?'], [3, 'Envoys travel between his court and ours.'], [-1, 'Emperors do not water camels.'], [5, 'Someone had to write all this down, on something.']],
          answer('Copy the letter before passing it on', 2, 6, 'Hand it to the next caravan'))
      ],
      later: [
        ['804', 'The Japanese monk Kūkai arrived in Chang’an to study, and later carried what he learned home.'],
        ['820s', 'In Baghdad, scholars such as al-Khwarizmi wrote the works that gave us the word “algebra”.'],
        ['848', 'A local leader, Zhang Yichao, drove the Tibetan forces from Dunhuang.']
      ]
    },

    mars: {
      look: 'mars', era: 'An imagined mission, with real space history', mood: 70,
      crew: ['commander', 'ship’s doctor', 'systems engineer', 'pilot'],
      news: [
        news(0, 'transmission', 'FROM THE ARCHIVE: A BEEP FROM ORBIT', 'October 4, 1957', 'replayed as you leave Earth',
          'Mission Control sends the sound that startled the world: beep, beep, beep. People stood in their yards at dusk trying to see the first artificial satellite pass over.',
          'The Soviet Union launched Sputnik 1. It set off the Space Race and led the United States to create NASA in 1958.',
          'Sputnik 1 NASA history',
          [[4, 'One little ball, and here we are.'], [3, 'My grandmother said people were frightened of that sound.'], [6, 'No heat shield, no crew. Just a radio.'], [5, 'Turn it up.']],
          answer('Gather at the window and listen again', 10, 6, 'Return to checklists')),
        news(70, 'transmission', 'FROM THE ARCHIVE: NO CANALS', 'July 1965', 'first pictures took hours to arrive',
          'The first close pictures of Mars come through, one line at a time, as they once did. Craters. No canals, no cities. A whole planet of daydreams goes quiet.',
          'Mariner 4 sent back about 21 pictures. Many people had still hoped Mars might hold life that could be seen.',
          'Mariner 4 first images of Mars NASA',
          [[-2, 'We are going anyway.'], [-6, 'I grew up on those stories.'], [4, 'Two dozen pictures at that data rate. Remarkable.'], [-3, 'So it looks dead from up there.']],
          answer('Talk about why you each volunteered', 10, 11, 'Close the file and check the hull', -1)),
        news(110, 'transmission', 'FROM THE ARCHIVE: THE EAGLE HAS LANDED', 'July 20, 1969', 'live, about a second behind the Moon',
          'A grainy voice says the Eagle has landed. Hundreds of millions watched and listened together. Your own messages home now take many minutes each way.',
          'Apollo 11 put Neil Armstrong and Buzz Aldrin on the Moon while Michael Collins orbited. Radio from the Moon takes a little over a second.',
          'Apollo 11 broadcast NASA',
          [[9, 'They did not know it would work either.'], [8, 'I needed to hear a human voice.'], [5, 'Less computer than my wristwatch.'], [7, 'Collins was alone behind the Moon. We have each other.']],
          answer('Record a reply for your families', 10, 9, 'Listen while you work', 2)),
        news(150, 'transmission', 'FROM THE ARCHIVE: PERSEVERANCE IS DOWN', 'February 18, 2021', 'eleven minutes after it happened',
          'You hear a control room burst into cheering. A rover is safe in Jezero Crater, the very place you are heading.',
          'Because of the distance, Perseverance had already landed, or crashed, before anyone on Earth could know which.',
          'Perseverance landing Jezero NASA',
          [[10, 'There is something waiting for us.'], [9, 'I cried at that as a child.'], [7, 'Sky crane. Still the best idea anyone ever had.'], [8, 'Jezero, here we come.']],
          answer('Share the good rations tonight', 15, 8, 'Start the landing review', 2))
      ],
      later: [
        ['April 19, 2021', 'The helicopter Ingenuity made the first powered, controlled flight on another planet.'],
        ['Still ahead', 'Rock samples sealed by Perseverance are waiting for someone to bring them home.']
      ]
    },

    sub: {
      look: 'sub', era: 'An imagined dive, late summer 1977', mood: 66,
      crew: ['pilot', 'marine biologist', 'keeps the life support running'],
      news: [
        news(0, 'radio', 'LIFE FOUND AT DEEP HOT SPRINGS', 'February 1977', 'still the talk of the ship',
          'Over the ship’s radio a colleague reads it again: divers in the Galápagos Rift found giant clams and other animals crowding around warm water, with no sunlight at all.',
          'Scientists in the submersible Alvin found these vent communities. The animals depend on bacteria that draw energy from chemicals.',
          '1977 Galapagos hydrothermal vents discovery Woods Hole',
          [[4, 'What else is down there?'], [10, 'Every textbook I own is now wrong.'], [2, 'Warm water and seals. I have concerns.']],
          answer('Stop and read the whole report', 3, 7, 'Flood the tanks and dive')),
        news(600, 'radio', 'LINES AROUND THE BLOCK FOR A SPACE FILM', 'May 25, 1977', 'over the tether phone',
          'The surface crew cannot stop talking about Star Wars. People are queuing for hours to see it again and again.',
          'It became one of the most successful films ever made, and changed how films used special effects.',
          'Star Wars 1977 release',
          [[5, 'Save me a ticket.'], [1, 'Do they have any squid?'], [4, 'I saw it twice before we sailed.']],
          answer('Let the pilot act out the whole plot', 3, 8, 'Keep the channel clear')),
        news(1200, 'radio', 'ELVIS PRESLEY HAS DIED', 'August 16, 1977', 'within the hour',
          'The voice from the ship breaks off a depth report. Elvis Presley has died at home in Memphis. For a while nobody touches a switch.',
          'He was 42. Tens of thousands of people gathered outside Graceland, his house, in the days after.',
          'Elvis Presley death 1977 Memphis',
          [[-9, 'My father played those records every Sunday.'], [-3, 'Strange to hear it down here in the dark.'], [-6, 'I learned to dance to him.']],
          answer('Play a tape and remember', 3, 10, 'Return to the depth checks', -2)),
        news(1800, 'radio', 'VOYAGER CARRIES A RECORD TO THE STARS', 'September 5, 1977', 'the same day',
          'A rocket has sent Voyager 1 on its way, carrying a golden record of Earth’s sounds: greetings, music, surf, and the songs of whales.',
          'Two Voyagers launched in 1977. Both carry the Golden Record, and Voyager 1 is now the farthest human-made object.',
          'Voyager Golden Record NASA',
          [[6, 'Somebody out there will hear the sea.'], [9, 'Whales! They put whales on it.'], [5, 'I hope they built it to last.']],
          answer('Record the sounds of your own sub', 3, 7, 'Save the batteries', 1))
      ],
      later: [
        ['September 1, 1985', 'A French and American team found the wreck of the Titanic, about 3,800 meters down.'],
        ['2012', 'Voyager 1 passed into interstellar space, still sending faint signals home.']
      ]
    }
  };
})();
