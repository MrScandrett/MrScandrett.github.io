// Distances are game stages. Each turn compresses travel into one supply cycle.
const expeditionTemplates = (() => {
  function fork(at, name, text, slow, fast, cost) {
    return { at, name, text, type: 'decision', options: [
      { label: slow, days: 2, food: 0 },
      { label: fast, days: 0, food: cost }
    ] };
  }
  function route(landscape, title, visual, start, goalName, party, landmarks, hazards, question) {
    const air = visual === 'flight';
    return { label: title, config: {
      landscape, title, visual, start, goalName, party, landmarks, question, hunt: false,
      goalMiles: 100, unit: 'stages', deadline: 15, strictDeadline: true, eventChance: 0.32,
      resources: { food: { label: air ? 'Fuel units' : 'Provisions', icon: air ? '⛽' : '🥖', start: 80 } },
      paces: [{label:'Steady',miles:10,cost:0},{label:'Push ahead',miles:14,cost:7}],
      rations: [{label:air?'Cruise':'Full',per:2,health:2},{label:air?'Economy':'Stretch',per:1,health:-3}],
      events: [
        { text: hazards[0], weight: 2, effects: { food: -8 } },
        { text: hazards[1], weight: 1, effects: { days: 1 } },
        { text: '{who} needs a break after a long watch.', weight: 2, effects: { health: -15 } }
      ]
    } };
  }
  const expeditions = {
    rome: route(null, 'Roads to Rome · 200 CE', 'prairie', 'Brundisium', 'Rome', ['Driver','Merchant','Mule tender'], [
      fork(22,'Tarentum','You are hauling olive oil along the Via Appia. A cracked jar is leaking into the straw.', 'Repack the oil at a pottery workshop','Trade bread for a sealed jar',10),
      fork(47,'Beneventum','Rain has softened the approach to a bridge. Your team struggles on the slope.', 'Carry the jars across in small loads','Offer provisions for a second team',14),
      fork(76,'Forum Appii','A canal runs beside the road through the marshes. Your animals are tired.', 'Rest the team and continue by road','Pay a boatman in provisions',12)
    ], ['A loose lid spoils a sack of grain.','A broken axle costs a day at the workshop.'],
    'Would you send a single urgent letter and a hundred jars of oil by the same route? Explain using time and cost.'),
    magellan: route(null, 'Magellan & Elcano · 1519–22', 'river', 'Sanlúcar', 'Sanlúcar via the Pacific', ['Pilot','Sailmaker','Cook'], [
      fork(23,'Patagonia','Winter storms pin the fleet against the coast.', 'Wait in shelter','Issue extra supplies to repair rigging',12),
      fork(48,'Strait of Magellan','Two channels turn west. Which leads to open water?', 'Survey one channel at a time','Provision two scouting crews',14),
      fork(75,'Tidore','Magellan died at Mactan. Elcano must bring Victoria west across the Indian Ocean.', 'Collect water before sailing','Trade stores for filled casks',10)
    ], ['Water seeps into the biscuit barrels.','A calm leaves the sails hanging slack.'],
    'Why does telling the story only through Magellan leave out the people who finished the voyage?'),
    earhart: route('earhart', 'Amelia Earhart · 1937', 'flight', 'Oakland', 'Howland Island', ['Pilot','Navigator'], [
      fork(23,'Miami','Clouds obscure the coastline. How will you keep a reliable fix?', 'Wait for clear skies','Fly around the storm',14),
      fork(48,'Natal','The Atlantic crossing lies ahead. The wind forecast is uncertain.', 'Wait for a fresh report','Budget extra fuel for drift',18),
      fork(75,'Lae','Howland is a speck in the Pacific. Radio checks are inconsistent.', 'Delay for radio tests','Plan a wider search',18)
    ], ['A headwind increases fuel burn.','Fog delays departure.'],
    'Earhart and Noonan disappeared before a confirmed landing. Which uncertainty does the flight simulator capture better?'),
    gold: route('gold', 'California Gold Rush · 1849','prairie','Independence','Coloma',['Cook','Driver','Prospector'],[
      fork(23,'Platte River','The wagon axle is splitting. Another party has spare timber.', 'Repair it in camp','Trade bread for a spare',10),
      fork(48,'Humboldt River','Grass is scarce along the crowded trail. Livestock need forage.', 'Search upstream','Trade supplies for hay',12),
      fork(75,'Sierra Nevada','Snow is gathering above the pass. The wagon is heavy.', 'Relay loads on foot','Leave a supply cache',14)
    ], ['Flour gets wet in the wagon.','A loose wheel stops the train.'],
    'Reaching Coloma guarantees no gold. How did mining change rivers and the lives of Native Californians?'),
    corps: route('corps', 'Lewis & Clark · Westward, 1804–05','river','Camp Dubois','Pacific coast',['Boat crew','Interpreter','Mapmaker'],[
      fork(23,'Mandan and Hidatsa villages','At winter camp, traders describe the upper Missouri. How will you prepare for spring?', 'Copy route accounts','Trade provisions for gear',10),
      fork(48,'Great Falls','The falls block the boats. The crew must carry cargo overland.', 'Make extra trips','Cache heavy stores',14),
      fork(75,'Bitterroot Mountains','Following a Nimiipuu trail with a Shoshone guide, the party faces early snow.', 'Build snow shelters','Use emergency rations',12)
    ], ['Water leaks into a sack of meal.','A snag damages a canoe.'],
    'Whose geographic knowledge made this crossing possible? What would a map drawn only from the journals miss?'),
    zambezi: route('zambezi', 'Livingstone · Lower Zambezi, 1858','river','Zambezi delta','Kebrabasa rapids',['River pilot','Engineer','Recorder'],[
      fork(23,'Delta channels','A local pilot points out a shifting sandbar. The steamer sits low.', 'Sound the channel','Unload provisions',12),
      fork(48,'Sena','The paddle wheel needs a new fitting before the next reach.', 'Shape a replacement','Barter for a fitting',10),
      fork(75,'Tete','Reports upstream describe narrow passages. A smaller scouting party can go ahead.', 'Survey from shore','Send a provisioned canoe',14)
    ], ['Spray spoils part of the meal supply.','A sandbank delays the survey.'],
    'The rapids blocked continuous steamer travel. How would local pilots’ observations change your route proposal?')
  };
  Object.assign(expeditions.rome.config, { look:'rome', era:'Summer, 200 CE', vehicle:'🏺' });
  Object.assign(expeditions.magellan.config, { look:'magellan', era:'1519–1522', vehicle:'⛵' });
  const pictures = {
    rome:['cargo','wheel','camp'], magellan:['cargo','sail','sail'],
    earhart:['signal','fog','signal'], gold:['rain','wheel','camp'],
    corps:['cargo','pole','camp'], zambezi:['cargo','pole','sail']
  };
  Object.entries(expeditions).forEach(([key,trip]) => {
    trip.config.events.forEach((event,i) => { event.art=pictures[key][i]; });
  });
  expeditions.earhart.config.events[1].weather='Fog';
  expeditions.gold.config.events[0].weather='Rain';
  if (typeof trailHistory !== 'undefined') {
    Object.entries(expeditions).forEach(([key, trip]) => Object.assign(trip.config, trailHistory[key]));
  }
  return expeditions;
})();

(() => {
  const host = document.querySelector('[data-expedition]');
  if (host) TrailEngine(host, expeditionTemplates[host.dataset.expedition].config);
})();
