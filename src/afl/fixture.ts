// The AFL's real fixture for 2027: 24 rounds and 207 matches, with one bye for each club. Every line is a round, and every match is home side, visitors and ground.
// Match-ups and grounds as announced in October 2026 (SEN), checked match by match against a second published grid. See docs/AFL.md for the three grounds that are stood in for.
export const FIXTURE_2027 = [
  'sydney geelong scg; fremantle bulldogs perth; hawthorn brisbane mcg; richmond carlton mcg; adelaide gws adelaideoval; stkilda collingwood mcg; north port docklands; melbourne essendon mcg; westcoast goldcoast perth',
  'brisbane collingwood gabba; north carlton docklands; fremantle adelaide perth; gws westcoast manuka; goldcoast richmond carrara; port melbourne adelaideoval; essendon sydney mcg; bulldogs stkilda docklands; geelong hawthorn mcg',
  'collingwood fremantle mcg; sydney gws scg; carlton brisbane docklands; stkilda melbourne docklands; adelaide bulldogs adelaideoval; hawthorn essendon mcg; geelong richmond kardinia; goldcoast north carrara; westcoast port perth',
  'adelaide brisbane adelaideoval; collingwood sydney adelaideoval; goldcoast gws adelaideoval; carlton melbourne adelaideoval; richmond westcoast adelaideoval; fremantle hawthorn adelaideoval; essendon north adelaideoval; stkilda geelong adelaideoval; port bulldogs adelaideoval',
  'carlton collingwood mcg; melbourne sydney mcg; fremantle westcoast perth; adelaide goldcoast adelaideoval; richmond north mcg; bulldogs hawthorn docklands; essendon geelong mcg; stkilda port docklands; brisbane gws gabba',
  'goldcoast hawthorn carrara; sydney adelaide scg; brisbane westcoast gabba; geelong north kardinia; melbourne richmond mcg; port carlton adelaideoval; gws bulldogs manuka; collingwood essendon mcg; fremantle stkilda perth',
  'brisbane sydney gabba; hawthorn carlton mcg; melbourne adelaide traeger; essendon fremantle docklands; gws geelong showground; westcoast collingwood perth; bulldogs goldcoast eureka; richmond port bellerive; north stkilda docklands',
  'carlton geelong mcg; collingwood bulldogs docklands; port adelaide adelaideoval; goldcoast essendon carrara; stkilda richmond docklands; sydney north scg; hawthorn gws york; melbourne westcoast mcg; fremantle brisbane perth',
  'adelaide geelong adelaideoval; richmond essendon mcg; gws fremantle showground; melbourne goldcoast mcg; westcoast sydney perth; hawthorn port docklands; brisbane stkilda gabba; carlton bulldogs mcg; north collingwood docklands',
  'fremantle melbourne perth; sydney hawthorn scg; port brisbane adelaideoval; geelong westcoast kardinia; bulldogs north docklands; collingwood richmond mcg; stkilda gws docklands; essendon adelaide mcg; goldcoast carlton marrara',
  'bulldogs sydney docklands; geelong melbourne kardinia; hawthorn stkilda york; gws essendon showground; port collingwood adelaideoval; north westcoast perth; carlton fremantle docklands',
  'bulldogs melbourne docklands; collingwood hawthorn mcg; richmond adelaide mcg; brisbane goldcoast gabba; north fremantle perth; essendon stkilda docklands; westcoast carlton perth',
  'adelaide hawthorn adelaideoval; geelong brisbane kardinia; goldcoast port carrara; richmond gws docklands; westcoast bulldogs perth; sydney stkilda scg; carlton essendon mcg; melbourne collingwood mcg',
  'hawthorn fremantle mcg; bulldogs geelong docklands; port sydney adelaideoval; brisbane richmond gabba; essendon north docklands; adelaide melbourne adelaideoval; gws goldcoast showground',
  'fremantle geelong perth; sydney brisbane scg; richmond westcoast mcg; adelaide north adelaideoval; goldcoast collingwood carrara; stkilda carlton docklands; gws port manuka',
  'brisbane fremantle gabba; sydney melbourne scg; westcoast adelaide perth; port hawthorn adelaideoval; geelong goldcoast kardinia; collingwood gws mcg; carlton north docklands; essendon richmond perth; stkilda bulldogs docklands',
  'adelaide stkilda adelaideoval; collingwood brisbane mcg; fremantle richmond perth; goldcoast bulldogs carrara; gws carlton showground; hawthorn geelong mcg; melbourne port docklands; north sydney docklands; westcoast essendon perth',
  'brisbane north gabba; carlton melbourne mcg; collingwood geelong mcg; essendon gws docklands; hawthorn goldcoast york; port fremantle adelaideoval; richmond stkilda mcg; sydney westcoast scg; bulldogs adelaide docklands',
  'adelaide port adelaideoval; essendon collingwood mcg; geelong carlton kardinia; goldcoast stkilda carrara; gws melbourne showground; north hawthorn docklands; richmond sydney mcg; westcoast fremantle perth; bulldogs brisbane docklands',
  'brisbane essendon gabba; carlton adelaide docklands; fremantle collingwood perth; melbourne hawthorn mcg; north richmond docklands; port westcoast adelaideoval; stkilda geelong docklands; sydney goldcoast scg; bulldogs gws eureka',
  'adelaide richmond adelaideoval; collingwood carlton mcg; essendon bulldogs docklands; geelong port kardinia; goldcoast fremantle carrara; gws north showground; hawthorn sydney york; stkilda brisbane docklands; westcoast melbourne perth',
  'brisbane geelong gabba; collingwood adelaide mcg; fremantle gws perth; melbourne bulldogs mcg; north goldcoast docklands; port essendon adelaideoval; richmond hawthorn mcg; stkilda westcoast docklands; sydney carlton scg',
  'adelaide fremantle adelaideoval; carlton port mcg; collingwood stkilda docklands; geelong essendon kardinia; goldcoast brisbane carrara; gws sydney showground; north melbourne docklands; westcoast hawthorn perth; bulldogs richmond docklands',
  'carlton gws docklands; essendon westcoast docklands; fremantle sydney perth; geelong adelaide kardinia; hawthorn bulldogs mcg; melbourne brisbane mcg; port goldcoast adelaideoval; richmond collingwood mcg; stkilda north docklands',
];
/** Every club plays in Adelaide this weekend. */
export const GATHER = 3;
/** The weekends when some clubs rest. */
export const BYES = [10, 11, 12, 13, 14];
