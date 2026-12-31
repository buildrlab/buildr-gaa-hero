// Where substitutes play, by the jersey they wear when they start. Without this a man on the bench would get whatever position his place in the list happens to give.
// SHEETS: the number he started in, on the GAA's match-day panels of 24 May 2026, or 9 May if he did not start on the 24th.
// KNOWN: well-known county men who started on neither day, in the position they are known for.
type Places = Record<string, string>;
const SHEETS: Record<'football' | 'hurling', Places> = {
  football: {
    antrim: '9 Eunan Walsh, 11 Adam Loughran',
    carlow: '8 Adam Burgess, 9 Kyle Nolan, 14 Christopher Blake, 15 Liam Gavin, 2 Colin Byrne',
    clare: '12 Gavin Murray',
    cork: '12 Ruairí Deane',
    donegal: '2 Caolan McColgan, 10 Sean Martin, 11 Shane O\'Donnell, 15 Shea Malone',
    down: '4 Finn McElroy',
    galway: '2 Johnny McGrath, 15 Liam Ó Conghaile',
    kerry: '2 Evan Looney, 11 Keith Evans, 14 Paul Geaney, 7 Armin Heinrich, 10 Micheál Burns, 13 Tony Brosnan, 12 Cillian Trant',
    kildare: '12 Tommy Gill, 10 Brian McLoughlin, 11 Darragh Swords, 15 Eoin Cully',
    laois: '5 Patrick O\'Sullivan, 2 Alex Mohan, 3 Trevor Collins, 9 Robert Tyrrell, 6 Simon Fingleton, 10 Mikie Dempsey, 11 Ronan Coffey, 15 Evan O\'Carroll',
    leitrim: '9 Barry McNulty',
    limerick: '5 Mark McCarthy, 8 Colm McSweeney, 15 Peter Nash',
    london: '9 Tighe Barry, 10 Josh Obahor, 2 Nathan McElwaine',
    longford: '8 Matthew Carey, 7 James Moran',
    meath: '4 Brian O\'Halloran, 12 Cathal Hickey, 10 Jack O\'Connor, 15 Aaron Lynch',
    newyork: '8 James Walsh, 10 Shane Brosnan, 5 David Naughten, 9 Michael Argue',
    offaly: '7 Aidan Bracken',
    roscommon: '2 Patrick Gavin',
    sligo: '3 Eddie McGuinness, 5 Daire O\'Boyle, 7 James Donlon',
    tipperary: '10 Killian Butler',
    tyrone: '13 Darren McCurry',
    waterford: '9 Conor Murray, 11 James Walsh',
    wexford: '2 Sean Barden, 6 Shane Doyle, 11 Cathal Kehoe, 11 Tom Byrne, 15 Sean Ryan',
    wicklow: '9 Jack Hardy, 3 Conall Ó Gallchobhair, 5 Jacques McCall',
  },
  hurling: {
    antrim: '14 Ruairí Donaghy, 2 Ruairí McCormick, 15 Joseph McLaughlin, 2 Ryan McNulty, 13 Jack McCloskey',
    carlow: '5 Fiach O\'Toole, 14 John Michael Nolan, 13 Paddy Boland, 10 Jake Nolan, 4 Conaill Fitzpatrick, 2 Lorcan Doyle, 11 Ted Joyce, 7 Paidi O\'Shea, 6 Richard Coady, 8 Eric English',
    clare: '13 Ian Galvin, 11 Diarmuid Stritch, 12 David Fitzgerald',
    cork: '10 Barry Walsh, 15 William Buckley',
    derry: '11 Fintan Bradley',
    down: '9 Marc Fisher, 15 Cahal Coleman',
    dublin: '12 Darragh Power, 9 Conor Groarke, 14 Cian O\'Sullivan, 2 Andrew Dunphy',
    galway: '10 Conor Cooney, 8 Cian Daniels, 12 John Fleming, 15 Colm Molloy, 13 Rory Burke',
    kerry: '2 Eric Leen, 7 Michael Leane',
    kildare: '11 Cathal Dowling',
    laois: '8 Gearóid Lynch, 13 Mark Dowling, 15 James Keyes, 2 Diarmaid Conway, 5 Ciaran McEvoy',
    limerick: '3 Dan Morrissey, 9 Darragh O\'Donovan',
    offaly: '8 Colin Spain, 9 Luke Watkins',
    tipperary: '8 Conor Stakelum, 15 Stefan Tobin, 4 Keith Ryan',
    westmeath: '5 Cian McCarthy, 2 Shane Williams, 6 Johnny Bermingham, 3 Conor Shaw, 15 Killian Doyle',
    wexford: '4 Niall Murphy, 7 Simon Donohoe, 15 Cillian Byrne',
  },
};
const KNOWN: Record<'football' | 'hurling', Places> = {
  football: {
    fermanagh: '5 Fionán O\'Brien',
    clare: '9 Darragh Bohannon',
    louth: '3 Dermot Campbell',
    donegal: '8 Ciarán Thompson',
    armagh: '14 Rian O\'Neill, 12 Fergal O\'Brien, 2 Paddy Burns, 3 Barry McCambridge, 7 Ross McQuillan',
    cork: '13 Brian Hurley',
    derry: '13 Niall Loughlin',
    down: '7 Caolan Mooney',
    galway: '14 Damien Comer, 3 Seán Mulkerrin, 6 Kieran Molloy',
    kerry: '4 Tom O\'Sullivan, 7 Brian Ó Beaglaoich, 15 Killian Spillane',
    mayo: '5 Paddy Durcan, 3 Rory Brickenden, 8 Matthew Ruane, 9 Diarmuid O\'Connor',
    tyrone: '6 Frank Burns',
  },
  hurling: {
    dublin: '10 Dara Purcell',
    tipperary: '12 Gearóid O\'Connor, 14 Seán Kenneally',
    clare: '13 Patrick Crotty, 3 Conor Cleary, 15 David Reidy',
    cork: '10 Robbie O\'Flynn, 13 Shane Kingston',
    galway: '13 Brian Concannon, 5 Fintan Burke',
    kilkenny: '6 Richie Reid',
    limerick: '12 Tom Morrissey, 10 David Reidy, 5 Colin Coughlan',
    waterford: '3 Conor Prunty, 2 Máirtín Power, 8 Brian Lynch, 15 Charlie Treen, 14 Shane Bennett',
  },
};
const MAP = new Map<string, number>();
for (const src of [KNOWN, SHEETS]) for (const code of ['football', 'hurling'] as const) for (const id in src[code]) for (const x of src[code][id].split(', ')) { const [, n, name] = /^(\d+) (.+)$/.exec(x)!; MAP.set(`${id} ${code} ${name}`, +n - 1); }
/** The jersey place, from 0, where this man is known to start, if there is a record of it. */
export const startsAt = (id: string, code: string, name: string): number | undefined => MAP.get(`${id} ${code} ${name}`);
/** Every man named here, for checking against the panels. */
export const placed = (): string[] => [...MAP.keys()];
