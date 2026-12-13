// Fictional classroom datasets. The final column is the featured measure.
function example(name, type, hint, headers, records, formula, group) {
  const rows = records.map((row, i) => formula ? [...row, '=' + formula.replaceAll('#', i + 2)] : row);
  return { name, type, hint, rows: [headers, ...rows], xCol: 0, yCol: headers.length - 1, group };
}

const practice = [
  example('Ocean sensor network','bar','Open Edit chart and choose World map. Which sensors are south of the equator? These are simulated stations and readings.',
    ['Station','Longitude','Latitude','Temperature °C'],[['Atlantic A',-38,22,25],['Pacific B',-145,-22,24],['Indian C',78,-14,27],['Atlantic D',-22,-35,18],['Pacific E',166,38,16],['Arctic F',10,82,-1]]),
  example('Concert cash flow','waterfall','Which expense makes the biggest dent in ticket revenue?',
    ['Stage','Change USD'],[['Tickets',1350],['Rental',-420],['Lighting',-130],['Sound',-200],['Donations',175],['Printing',-65]]),
  example('Market simulation','candle','Compare the daily trading range with the change from open to close. These prices are fictional.',
    ['Day','Open','High','Low','Close'],[['Mon',40,46,38,45],['Tue',45,48,41,42],['Wed',42,49,42,48],['Thu',48,51,45,46],['Fri',46,54,43,52]]),
  example('Studio latency','box','Compare the median latency with the outlier. Turn on Group by X to compare interfaces.',
    ['Interface','Delay ms'],[['USB',8],['USB',9],['USB',8],['USB',10],['USB',24],['USB',7],['PCIe',3],['PCIe',4],['PCIe',5],['PCIe',3],['PCIe',4],['PCIe',3]]),
  {...example('Rendering tests','bubble','Compare resolution and render time. Bubble area represents the number of lights.',
    ['Megapixels','Lights','Seconds'],[[1,2,3],[2,3,5],[3,8,12],[4,4,10],[5,7,17],[6,12,26],[8,9,29]]),zCol:1},
  example('Theatre expenses','treemap','Which department takes the largest share of the budget?',
    ['Department','Cost USD'],[['Scenery',320],['Lighting',190],['Sound',165],['Costumes',265],['Scenery',80],['Props',95],['Makeup',45]]),
  example('Show budget', 'bar', 'Change ticket sales to see which nights break even.',
    ['Night','Tickets','Price','Costs','Profit'], [['Thu',42,8,380],['Fri',96,8,420],['Sat',118,8,460],['Sun',80,8,410]], 'B#*C#-D#'),
  example('Rover trials', 'scatter', 'Compare motor power with speed over a measured course.',
    ['Power %','Meters','Seconds','Speed m/s'], [10,20,30,40,50,60,70,80,90,100].map((p,i)=>[p,5,[22,13,10,8,6,5.5,5,4,4.3,3.9][i]]), 'B#/C#'),
  example('Garden growth', 'line', 'Edit a weekly measurement to track the mean height.',
    ['Week','Plant A','Plant B','Mean cm'], [[1,2,3],[2,4,5],[3,9,7],[4,14,12],[5,16,17],[6,21,18],[7,22,23]], 'AVERAGE(B#:C#)'),
  example('Print queue', 'bar', 'Group filament use by team to plan the next spool order.',
    ['Part','Team','Copies','Grams each','Total g'], [['Axle','Blue',6,8],['Wheel','Gold',8,16],['Gear','Blue',4,12],['Shell','Red',2,95],['Hub','Gold',6,7],['Clip','Red',12,3]], 'C#*D#', [1,'sum']),
  example('Reaction times', 'histogram', 'Find the unusual trials in a distribution of 24 taps.',
    ['Trial','Time ms'], [245,222,235,301,220,284,247,225,219,245,380,261,251,228,206,270,249,237,245,260,295,216,234,319].map((v,i)=>[i+1,v])),
  example('Practice log', 'line', 'Follow the running total as you add practice minutes.',
    ['Day','Minutes','Total min'], ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((d,i)=>[d,[15,25,10,30,20,45,15][i]]), 'SUM(B2:B#)'),
  example('Studio sessions', 'bar', 'Compare average recording time by instrument.',
    ['Track','Instrument','Takes','Min/take','Minutes'], [['Intro','Keys',3,2],['Verse','Bass',4,3],['Hook','Drums',5,2],['Solo','Keys',6,3],['Bridge','Drums',3,4],['Outro','Bass',2,3]], 'C#*D#',[1,'avg']),
  example('Solar output', 'scatter', 'Explore the relationship between light and electrical power.',
    ['Lux','Volts','Amps','Watts'], [[150,2,.1],[320,2.5,.2],[480,3,.3],[570,3,.38],[710,3.5,.4],[830,4,.43],[940,4,.5]], 'B#*C#'),
  example('Market day', 'bar', 'Adjust units sold and costs to compare product margins in dollars.',
    ['Product','Sold','Price','Unit cost','Profit'], [['Cards',32,3,1],['Prints',16,8,3],['Pins',41,2,1],['Totes',12,12,5],['Mugs',14,9,4]], 'B#*(C#-D#)')
];

// Fixed snapshots. Keep source metadata outside the grid so it never becomes a data row.
function study(source, url, ...args) {
  return { ...example(...args), source, url };
}

export const templates = [
  study('Florida EDR · Census table 1', 'https://www.edr.state.fl.us/Content/state-data-center/censusproducts/data/CensusSummary2020.pdf#page=18',
    'Orlando area growth', 'bar', 'Which city added the most people from 2010 to 2020? Switch Y to Added. Does the same city lead by percentage?',
    ['City','2010','2020','Added','Growth %'],
    [['Winter Garden',34568,46964],['Ocoee',35579,47295],['Orlando',238300,307573],['Windermere',2462,3030],
     ['Maitland',15751,19543],['Oakland',2538,3516],['Winter Park',27852,29795],['Kissimmee',59682,79226],['St. Cloud',35183,58964]]
      .map(([city,a,b],i)=>[city,a,b,`=C${i+2}-B${i+2}`]), 'ROUND(D#/B#*100,1)'),
  study('NOAA · National Hurricane Center', 'https://www.nhc.noaa.gov/data/tcr/2024_Atlantic_Hurricane_Season_Summary_Table.pdf',
    'Atlantic hurricanes 2024', 'scatter', 'Across the 11 hurricanes, how does minimum pressure relate to peak wind? Locate Milton and Helene in the table. These are storm extremes, not landfall readings.',
    ['Min mb','Storm','Peak kt'], [[932,'Beryl',145],[979,'Debby',70],[967,'Ernesto',85],[972,'Francine',90],
    [939,'Helene',120],[963,'Isaac',90],[928,'Kirk',130],[970,'Leslie',90],[895,'Milton',155],[984,'Oscar',75],[954,'Rafael',105]]),
  study('Luminate · US year-end report, p. 7', 'https://luminatedata.com/wp-content/uploads/2023/01/Luminate_US-YearEndReport_2022_FINAL.pdf#page=7',
    'US album sales 2022', 'bar', 'Which format gained the most sales? Compare that with percentage growth. Estimates use rounded album sales in thousands, excluding streams.',
    ['Format','2021 k','2022 k','Change %','Gain k'],
    [['Vinyl',41700,43500],['CD',40600,35900],['Digital',26200,20200],['Cassette',343,440]]
      .map((r,i)=>[...r,`=ROUND((C${i+2}/B${i+2}-1)*100,1)`]), 'C#-B#'),
  study('Olympedia · Paris medal table', 'https://www.olympedia.org/editions/63',
    'Paris Olympics 2024', 'bar', 'These ten teams are ordered by gold medals. Sort by total medals. Which teams move up?',
    ['Team','Gold','Silver','Bronze','Total'], [['USA',40,44,42],['China',40,27,24],['Japan',20,12,13],['Australia',18,19,16],
    ['France',16,26,22],['Netherlands',15,7,12],['Britain',14,22,29],['S. Korea',13,9,10],['Italy',12,13,15],['Germany',12,13,8]], 'SUM(B#:D#)'),
  study('NASA · Apollo sample collection', 'https://www.nasa.gov/wp-content/uploads/2023/10/20220613-nac-heo-sci-cmte-koerner-chavers-moon-to-mars-architecture-update.pdf#page=24',
    'Apollo Moon rocks', 'line', 'Did the mission with the most samples also bring back the heaviest average sample? Compare the six lunar landings.',
    ['Apollo','Samples','Mass kg','Mean g'], [[11,58,21.8],[12,69,34.3],[14,227,42.3],[15,370,77.3],[16,731,95.7],[17,741,110.5]], 'ROUND(C#*1000/B#,1)'),
  study('FIFA · Qatar knockout results', 'https://www.fifa.com/en/articles/knockout-phase-possible-opponents-road-to-the-final-fifa-world-cup-qatar-2022',
    'World Cup 2022', 'bar', 'Which round had the most goals? Change Sum to Average to account for different match counts. Shootouts are excluded.',
    ['Match','Round','Side A','Side B','Goals'], [['NED–USA','Last 16',3,1],['ARG–AUS','Last 16',2,1],['ENG–SEN','Last 16',3,0],['FRA–POL','Last 16',3,1],
    ['JPN–CRO','Last 16',1,1],['BRA–KOR','Last 16',4,1],['MAR–ESP','Last 16',0,0],['POR–SUI','Last 16',6,1],
    ['NED–ARG','Quarter',2,2],['CRO–BRA','Quarter',1,1],['ENG–FRA','Quarter',1,2],['MAR–POR','Quarter',1,0],
    ['ARG–CRO','Semi',3,0],['FRA–MAR','Semi',2,0],['CRO–MAR','Third place',2,1],['ARG–FRA','Final',3,3]], 'C#+D#',[1,'sum']),
  study('US Bureau of Labor Statistics · January 2021 release', 'https://www.bls.gov/news.release/archives/empsit_01082021.pdf#page=7',
    'US unemployment 2020', 'line', 'How many percentage points did unemployment rise from February to April? Compare original and revised seasonally adjusted rates for January–November.',
    ['Month','Original %','Revised %'], [['Jan',3.6,3.5],['Feb',3.5,3.5],['Mar',4.4,4.4],['Apr',14.7,14.8],['May',13.3,13.3],
    ['Jun',11.1,11.1],['Jul',10.2,10.2],['Aug',8.4,8.4],['Sep',7.9,7.8],['Oct',6.9,6.9],['Nov',6.7,6.7]]),
  study('USGS · June 2019 ranking', 'https://www.usgs.gov/programs/earthquake-hazards/science/20-largest-earthquakes-world-1900',
    'Great earthquakes', 'histogram', 'How many of the ten largest earthquakes in the 1900–2019 ranking reached magnitude 9? Why would a sample of all earthquakes look different?',
    ['Region','Year','Magnitude'], [['Chile',1960,9.5],['Alaska',1964,9.2],['Sumatra',2004,9.1],['Japan',2011,9.1],['Kamchatka',1952,9],
    ['Chile',2010,8.8],['Ecuador',1906,8.8],['Aleutians',1965,8.7],['Tibet–India',1950,8.6],['Sumatra',2012,8.6]]),
  study('NASA · Planetary fact sheet', 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/',
    'Planetary orbits', 'scatter', 'Does doubling the distance from the Sun double the length of a year? Distances are in millions of kilometers.',
    ['Million km','Planet','Orbit days'], [[57.9,'Mercury',88],[108.2,'Venus',224.7],[149.6,'Earth',365.2],[228,'Mars',687],
    [778.5,'Jupiter',4331],[1432,'Saturn',10747],[2867,'Uranus',30589],[4515,'Neptune',59800]]),
  ...practice
];
