// Every GAA club the game knows, by county. Made by tools/clubs from the sources in docs/CLUBS.md: change those, not this.
// name|kit|codes and ratings|known (1 codes, 2 colours, 4 pattern)|ground|Irish name|other name
// kit: main colour, second colour, pattern, shorts, socks, third colour (- for none), sleeves. Letters are in clubs.ts.
export const CLUB_ROWS: Record<string, string> = {
  antrim: `Aghagallon St Mary's|AWpWA|f44|0|St. Mary's Park
Ahoghill St Mary's|AWpWA|f44|0|Fr. McGuigan Park
Aldergrove St James|AWpWA|f44|0|Crumlin
All Saints|WKpKW|f44h43|7|Slemish Park|CLG Na Naoimh Uile
Andersontown St Agnes'|AWpWA|f44|0|Páirc Naomh Úna
Antrim St Comgall's|AWpWA|f44|0|Dunsilly
Ardoyne Kickham's|AWpWA|f44|0|Cliftonville Cricket Ground
Ballycastle McQuillan's|AWpWA|f44|0|Páirc Mhic Uilín
Cardinal O'Donnell's, Belfast|AWpWA|f44|0|MacRory Park
Carey Faughs|GWhWG|h56|7|St. Patrick's Park, Ballyvoy|CLG 'Fág an Bealach'
Clooney Gaels|RKhKK|h56|7|Fr. McGuigan Park|Ghaeil Chluanaidh
Cloughmills St Brigid's|AWpWA|f44|0|Fr. Leonard Park
Con Magee's, Glenravel|AWpWA|f44|0|Fr. Maginn Park
Creggan Kickham's|AWpWA|f44|0|Creggan GAA Grounds
Cushendun Robert Emmet's|AWpWA|f44|0|Lig An Airgid
Dunloy|GYpWG|f55h65|7|Pearse Park
Éire Óg Derriaghy|WRhKW|f42h44|7|Woodlands Park
Erin's Own, Cargin|GWpGG|f61h44|7|Cargin GAA Grounds|Clann na hÉireann CLG
Glen Rovers, Armoy|AWpWA|f44|0|Páirc an Cromach
Glenariffe Oisín's|AWpWA|f44|0|McAllister/McVeigh Memorial Park
Glenarm Shane O'Neill's|AWpWA|f44|0|Forsyth Park, Feystown
Glenavy St Joseph's|AWpWA|f44|0|St. Joseph's Park
Gort na Móna|MYhMY|f44h43|7|Páirc Mhic Ionnrachtaigh
John Mitchel's, Belfast|AWpWA|f44|0|Sally Gardens
Lámh Dhearg|WRpRR|f56h43|7|Páirc na Láimhe Deirge|Lámh Dhearg CLG
Laochra Loch Lao|AWpWA|f44|0|Spórtlann na hÉireann
Latharna Óg|YBhBB|h44|7|Latharna Óg GAA Grounds
Lisburn St Patrick's|AWpWA|f44|0|Kirkwoods Park
Loch Mór Dál gCais|AWpWA|f44|0|Crumlin
Loughgiel Shamrocks|RWpWR|h60|7|Fr. Healy Park|Seamróga Loch gCaol
Michael Davitt's, Belfast|AWpWA|f44|0|Poleglass
Moneyglass St Ergnat's|AWpWA|f44|0|St. Ergnat's Park
O'Donovan Rossa, Belfast|BYhWB|f42h57|7|Rossa Park|CLG Ó Donnabháin Rosa
Patrick Pearse's, Belfast|AWpWA|f44|0|Cliftonville Cricket Ground
Patrick Sarsfields, Belfast|GKhKK|f42h51|7|Páirc Phádraig Sáirséil|Pádraig Sáirséil CLG
Portglenone Roger Casement's|AWpWA|f44|0|Ó'Cahan Park
Rathlin Island|AWpWA|f44|0|Rathlin Island
Ruairí Óg, Cushendall|MWpWM|h68|7|Páirc Mhuire|Ruairí Óg CLG
St Brigid's, Belfast|WBlBB|f44h44|7|Musgrave Park|CLG Naomh Bríd Béal Feirste
St Enda's, Glengormley|YKhKK|f44h56|7|Gerry Devlin Park|Naomh Éanna
St Gall's, Belfast|BWpWB|f52h49|7|De La Salle Park|Naomh Gall
St John's, Belfast|BWhWB|f52h56|7|Corrigan Park|Naomh Eoin
St Malachy's, Belfast|AWpWA|f44|0|Cherryvale
St Mary's Rasharkin|YBHWBWB|f44h45|7|Páirc Naomh Muire, Dreen|Naomh Mhuire Ros Earcáin
St Paul's, Belfast|AWpWA|f44|0|St. Paul's Park, Shaws Road
St Teresa's, Belfast|AWpWA|f44|0|McDonnell/Doherty Park
Tír na nÓg, Randalstown|AWpWA|f44|0|Tr na nÓg GAA Grounds, Whitehill`,
  armagh: `An Port Mór O'Neill's|OWpWO|f46|0|O'Neill Park
Annaghmore Pearses|RWpWR|f42|7|Pearse Park|CPG Na Piarsaigh Eanach Mór
Armagh Harps|WBpBB|f57|7|Abbey Park|Cláirsigh Ard Mhacha
Ballyhegan Davitts|SNdBS-B|f42|7|Ballyhegan Park
Ballymacnab Round Towers|MWpWM|f59|7|Páirc na nGael
Belleek Laurence O'Toole's|OWpWO|f46|0|Gaelic Park
Clady Seán South's|OWpWO|f46|0|Seán South Park
Clan na Gael|BWpWB|f46|6|Davitt Park|CLG Clan na Gael
Clann Éireann|OWpWO|f46|7|Clann Eireann Park|CLG Clann Éireann
Clonmore Robert Emmet's|GYhWG|f42|7|Robert Emmet Park|Roibeard Eiméid CLG
Collegeland O'Rahilly's|BWpWB|f47|7||Uí Raithiligh CLG
Craobh Rua|RWpWR|h52|7|Craobh Rua Park|Craobh Rua Camlocha
Crossmaglen Rangers|AKsAA|f65|7|St. Oliver Plunket Park|Raonaithe na Croise
Cúchulainn's, Armagh|OWpWO|f46|0|Pearse Óg Park
Culloville Blues|BWpWW|f48|7|Top Pitch|CLG Na Gormacha
Darkley Phelim Brady's|OWpWO|f46|0|Darkley school field
Derrynoose St Mochua's|OWpWO|f46|0|St. Mochua's Park
Dorsey Emmet's|YGpWG|f46|7|Rory Mc Gee Park|CPG Eiméid na nDoirse
Dromintee St Patrick's|WBhWW|f55|7|Lochrie and Campbell Park|CLG Naomh Pádraig
Éire Óg Craigavon|OGlWG|f42|7|Pine Bank|Éire Óg
Forkhill Peadar Ó Doirnín|GRhWR|f45|7|Peader Ó Doirnín Park|CLG Peadar Ó Doirnín
Granemore|WGpWW|f59|7|St. Mary's Park|An Graínseach Mhór
Grange St Colmcille's|GWpWG|f48|7|Páirc na Gráinsí|Naomh Colmcille CLG
High Moss Sarsfields|WGHWW|f46|7|Father Dan Mc Geown Park|CLG Sáirséiligh na Móinte Arda
Keady Lámh Dhearg|BYpWB|h56|7|Gerard Mc Gleenan Park|CI Lámh Dhearg
Keady Michael Dwyer's|GWpWG|f45|7|Gerard Mc Gleenan Park
Killeavy St Moninna's|GKhGG|f48h53|7|Killeavy Memorial Park|CLG Naomh Moninne
Lissummon Éire Féin|OWpWO|f46|0|Lissummon Park
Madden Raparees|RKlKK|f53|7|Rapparee Park|Ropairí na Madán
Maghery Sean MacDermott's|BYhWB|f61|7|Felix Hamill Park|CLG Sheáin Mhic Diarmada|Maghery Sean McDermott's
Middletown|KWpWK|f42h58|3|P.J. O'Neill Park|Coillidh Chanannáin
Middletown Eoghan Rua|OWpWO|f46|0|P.J. O'Neill Park
Mullaghbawn Cúchullain's|GYhWG|f46|7|Cúchulainn Park|Cúchulainn CLG
Mullaghbrack O'Donovan Rossa's|OWpWO|f46|0
Pearse Óg|GYhWG|f55|7|Pearse Óg Park, Ballycrummy|CLG Na Piarsaigh Óga
Portadown St Malachy's|OWpWO|f46|0|St. Malachy's Park
Poyntzpass Redmond O'Hanlon's|OWpWO|f46|0|O'Hanlon Park
Seán Treacy's|MWpWW|h53|7|Tannaghmore Gardens|Seán Ó Treasaigh
Shane O'Neill's|GWpWG|f42|7|Shane O'Neill's Field|CLG Sheáin Uí Néill
Silverbridge Harps|YBhBB|f48|7|Keeley Park|Cláirsigh Bhéal Atha an Airgid
St Killian's|GWpWG|f48|7|St. Killian's Park|Naomh Cillian
St Michael's, Newtownhamilton|BWpWW|f48|7|St. Michael's Park|CPG Naomh Micheál
St Patrick's Carrickcruppen|WRhRR|f46h42|7|St. Patrick's Park|CLG Naomh Pádraig
St Patrick's, Cullyhanna|RKsRK-K|f56|7|Páirc Pádraig|Naomh Pádraig
St Paul's, Lurgan|GWhWG|f48|7|Taghnevan Playing Fields|Naomh Pól CLG
St Peter's, Lurgan|OWpWO|f46|0|St. Peter's Park
Thomas Davis, Corrinshego|MWpWM|f42|7|Thomas Davis|CPG Tomás Dáibhis
Tír na nÓg, Portadown|OWpWO|f46|0|Father Rafferty Park
Tullysaran O'Connell's|OWpWO|f46|0|O'Connell Park
Wolfe Tone, Derrymacash|GWpGG|f46|7|Rapparee Park|De Bhulbh Ton CLG`,
  carlow: `Asca|RYpWR|f44|0|Presentation College
Bagenalstown Gaels|GKHKG|f44h57|7|McGrath Memorial Park|CLG Muine Bheag
Ballinabranna|RYpWR|f44|0|Páirc Liam Dobbs
Ballinkillen|BYhBB|f44h56|7||Baile an Chillín
Ballon|RYpWR|f44|0
Burren Rangers|WGhWW|h55|7|Kilbride GAA Field|Raonaithe na Buirne
Carlow Town|WB/WW|h55|7|Oak Park Road|Cumann Iomána Baile Ceatharlach
Clonmore|RYpWR|f44|0
Éire Óg|RWpRR|f61|7|Páirc Uí Bhrian|CLG Éire Óg
Erin's Own|WKHKW|h52|7||Rogha Éireann
Fighting Cocks|RYpWR|f44|0
Grange|RYpWR|f44|0
Kilbride|RYpWR|f44|0
Kildavin/Clonegal|RKpKR|f44h55|7|Spellman Park|Cill Damháin
Leighlinbridge|RYpWR|f44|0
Michael Davitt|RYpWR|f44|0|Superbowl
Mount Leinster Rangers|KRhKR-R|f44h65|7|Kilcoltrim Grounds|Raonaithe Stua Laighean
Naomh Bríd|MWpWM|h55|7|Superbowl
Naomh Eoin|YKpWY|f42h57|7
O'Hanrahans|BWpWB|f51h44|7|Dublin Road|Uí hAnnracháin
Old Leighlin|RYpWR|f44|0|Molaise Park
Palatine|RG/WR|f58h43|7|Bennekerry|Cnoc Arda
Rathvilly|YGHWGWG|f59|7|Father Ryan Park|Rathbhile
Setanta|RYpWR|f44|0|Presentation College
St Andrew's|RYpWR|f44|0|McGrath Park
St Cailins, Fenagh|RYpWR|f44|0
St Mullin's|GWpWG|h61|7|Drummond|Naomh Moling
St Patrick's, Tullow|RYpWR|f44|0|Brother Leo Park
Tinryland|RYpWR|f44|0`,
  cavan: `Arva|BWpBB|f51|7|Michael Cully Memorial Park|Naomh Pádraig Ármhach
Bailieborough Shamrocks|RWpWR|f49|7|St. Ann's Park|Seamróga Choill an Chollaigh
Ballinagh|YWpYY|f56|7|Ballinagh GAA Grounds|Béal Átha na nEach
Ballyhaise|GWhGG|f56|7|Annalee Park|Béal Átha hÉis
Ballymachugh|BWpWB|f45|0|Páirc Shíleann
Belturbet Rory O'Moores|BWpWB|f45|0|Rory O'Moore Park
Butlersbridge|BWpWB|f45|0|Emmet Park
Castlerahan|MWpMM|f59|7|Fay Park|Caisleán an Rathain
Cavan Gaels|BWpBB|f58h40|7|Terry Coyle Park|Gaeil an Chabháin
Cootehill Celtic|GWHGG|f49h58|7|Hugh O'Reilly Park|Ceiltigh na Mhuinchille
Corlough|BWpWB|f45|0|Páirc Chorlaí
Cornafean|RWpRR|f49|7|Páirc Naomh Fionnán|Corr na Féinne Naomh Fionnan
Crosserlough|KYHKKA|f59|7|Dr. Plunkett Park|CLG Cros ar Loch
Cúchulainns|BWpBB|f56|7|Edwin Carolan Community Park|CLG Cúchulainn
Denn|MWpMM|f56|7|St. Matthew's Park|An Dinn
Drumalee|KWlWW|f49|7|St. Phelim's Park|Droim an Laoi
Drumgoon|BYhBB|f49|7|Páirc Uí Bhaoill|Droim Dhúin Éire Óg
Drumlane|GWdGG|f49|7|O'Connell Park|Droim Leathain
Drung Dalcassians|BWpWB|f45|0|Páirc Dhroing
East Cavan Gaels|BNpBB|f45h54|7|St Anne's Park|Gaeil Thoir an Chabháin
Gowna|GRhWR|f59|7|Páirc Loch Gamhna|Loch Gamhna
Kildallan|BWpWB|f45|0|Páirc na Chéad Ultach
Kill Shamrocks|BWpWB|f45|0|Rathluden Park
Killeshandra|YWpWY|f49|7|Packie Devlin Park|CLG Cill Na Sean Rátha
Killinkere|BWpWB|f45|0|Jim Smith Memorial Park
Killygarry|RKdKK|f57|7|Athletic Grounds, Crubany|Coill an Gharraí
Kingscourt Stars|BWpBB|f58|7|O'Reilly Park|CLG Réaltaí Dún na Rí
Knockbride|BWpWB|f45|0|Páirc Naomh Bríd
Lacken Celtic|SNdBB-B|f56|7|Joe Crowe Park|Leacáin Celtic CLG
Laragh United|OWpOO|f56|7|P.J. Duke Park|Leathrach Aontaithe
Lavey|WKHKK-K|f56|7|Páirc Leamhaí|Leamhaí
Maghera MacFinn's|BWpWB|f45|0|Páirc Mhic Fhinn
Mountnugent|BWpWB|f45|0|Mountnugent GAA Grounds
Mullahoran|BYpWB|f56h52|7|Our Lady of Lourdes Park|Mullach Odhrain
Munterconnacht|BWpWB|f45|0|St. Bartholomew's Park
Ramor United|AKpKK|f59|7|Ramor United Park|Ramhar Aontaithe
Redhills|YBpBB|f49|7|Max McGrath Park|Cnoc Rua
Shannon Gaels|BWpWB|f45|0|Shannon Gaels' Park
Shercock|BWpWB|f45|0|O'Hagan Park
St Joseph's|BWpWB|h42|1|Our Lady of Lourdes Park
Swanlinbar|BWpBB|f40|7|St. Mary's Park|An Muileann Íarainn
Templeport|GWhGG|f49|7|St. Aidan's Park|Teampall An Phoirt
Woodford Gaels|BWpWB|f45|0|Páirc na Chéad Ultach`,
  clare: `Ballyea|KYsWK|h70|7|Ballyea GAA Grounds|Baile Aodh
Ballyvaughan-Fanore|YBpWY|f44|1
Banner|YBdBB|f44h46|7|Shanaway Road|Club na mBratach
Bodyke|YKHKK-K|h52|7|Páirc na Dishealbhaithe|Lúbán Díge CLG
Broadford|GYhWG|h59|7|Broadford|Áth Leathan CLG
Clarecastle|KWHKK|f39h59|7|Clarecastle|Clár Átha an Dá Choradh
Clonboney|YBpWY|f44|0
Clondegad|RKlKK|f56|7|Páirc Mícheál Ó'hEithir
Clonlara|AKpKA|h62|7|Clonlara GAA Club|Cluain Lára
Clooney-Quin|GRpWG|f43h60|7|Ballyhickey|Cluain Aodha-Cuinche
Coolmeen|KYhKK|f39|7|Clondrina|Cúl Mín CLG
Cooraclare|SNpNN|f53|7|Cooraclare
Corofin|RWpWR|f48h59|7|Páirc Finne|Cora Finne CLG
Cratloe|BWpWB|f59h61|7||Creatlach
Crusheen|RWpWR|h60|7||Croisín
Doonbeg|KWhKK|f55|7|Páirc Uí Seancháin
Éire Óg, Ennis|RWpWR|f61h60|7|Clonroadmore
Ennistymon|WKpKW|f56h47|7|Ennistymon|Inis Diomáin CLG
Feakle|YGhWG|h62|7|Feakle Hurling Field|Fiachoill
Inagh-Kilnamona|YGlGG|h60|7|Inagh|Eidhneach-Cill na Móna
Kildysart|YBpWY|f44|1
Kilfenora|YBpWY|f44|1
Killanena|BYpBB|h52|7|Killanena|Cill An Aonaigh CLG
Killimer|YBpWY|f44|1
Kilmaley|BWpWB|h59|7|Kilmaley|Cill Mháille
Kilmihil|GYhWG|f55|7|Kilmihil|Cill Mhichíl
Kilmurry Ibrickane|GRhWR|f59|7|Pairc Naomh Mhuire|Cill Mhuire Uí Bhreacáin
Kilrush Shamrocks|GWpGG|f48|7|The Cricket Field|Cill Rois
Liscannor|YBpWY|f44|1
Lissycasey|YBpWY|f44|1
Meelick|YBpWY|f44|0
Michael Cusacks|YBpWY|f44|0
Moy|YBpWY|f44|1
Naomh Eoin|YBpWY|f44|0
Newmarket-on-Fergus|BYhBB|f44h59|7|Father Murphy memorial park|Cora Chaitlín
O'Callaghan's Mills|GY/GG|f39h60|7|Hamilton Park|Muillte Uí Cheallacháin
O'Currys|YBpWY|f44|0
Ogonnelloe|KYsWK|h52|7|Dr Stuart Park|Tuath O'gConaile
Parteen|YBpWY|f44|0
Ruan|YBHBB-B|h59|7|Ruan
Scariff|GWlWG|f43h59|7|Cravens|An Scairbh
Shannon Gaels|RWpWR|f43|7|Ballyguiry|Gaeil na Sionna
Sixmilebridge|YBhBB|f44h65|7|Second Pitch|Droichead Abhann Ó gCearnaigh
Smith O'Brien's|RYhWR|h52|7|Killaloe|Mac Gabhann Uí Bhriain
St Breckan's, Lisdoonvarna|MWpWM|f56|7|The Sports Complex|CLG Naomh Breacáin
St Joseph's Doora-Barefield|MWpWM|f55h60|7|Gurteen|Naomh Sheosamh
St Joseph's, Miltown Malbay|MYhWM|f59|7|Hennessy Memorial Park|Naomh Iosaf Sráid na Cathrach
St Senan's, Kilkee|BWpWB|f52h47|7|Kilkee|Naomh Seanáin
Tubber|AKHWK-K|f44h52|7|Tubber|An Tobar
Tulla|RYhWR|f44h59|7|Páirc an Dalaigh|An Tulach
Whitegate|RKHWR|h52|7||An Geata Bán
Wolfe Tones, Shannon|GWhGG|f55h59|7|Shannon|Wolfe Tones Na Sionna`,
  cork: `Adrigole|WRHRR-R|f49|7|Páirc Eadargóil|CPG Eadargóil
Aghabullogue|GWhWG|f58h60|7|Coachford|Achadh Bolg
Aghada|GWpWG|f53h55|7|Páirc Liam Ui Riain|Ath Fhada
Aghinagh|BWpWB|f45h46|7|Rusheen|Achadh Eichneach
Araglen|GWpWG|f45h47|7|Araglen Community Field|Airglinn
Argideen Rangers|MWpWM|f45h55|7|Timoleague|Raonaithe Airgidín
Ballinacurra|WGHWW|f47h42|7||Baile na Corra
Ballinascarthy|RWpRR|f45h47|7|Henry Ford Park
Ballincollig|GWpWG|f59h55|7|Páirc Uí Chonchúir|Baile an Chollaigh
Ballinhassig|BWpWB|f45h55|7|Ballinhassig GAA Grounds|Béal Átha an Chasaigh
Ballinora|GRhGG|f49h51|7|Ballinora|Baile Nóra
Ballinure|RWpWR|f46|0
Ballyclough|YGHWG|f55h47|7|Dr Croke Park|Baile na gCloch
Ballydesmond|YBdBB-B|f47|7|Páirc Nóra Ní Iarlaithe|Baile Deasmumhan
Ballygarvan|RWpWR|f47h55|7|Páirc Liam Mhic Cárthaigh|Baile Garbháin
Ballygiblin|WRHRR-R|h51|7|Gurteenaboul|Baile Ghiblín
Ballyhea|KYpWK-W|f46h57|3|Gaels Memorial Grounds|Baile Uí Aodha
Ballyhooly|AWpWA-B|f45h47|3||Baile Átha hÚlla
Ballymartle|GYHGG|f45h55|7|Ballymartle GAA Grounds|Baile an Mhairteálaigh
Ballyphephane|BWpWB|f43|3
Bandon|WYdWW|f58h56|7|Charlie Hurley Park|Droichead na Banndan
Banteer|RWhWR|f46h47|7|Banteer Community Sportsfield|Baintír
Bantry Blues|BWpWB|f53h42|7|Wolfe Tone Park|Gorma Beanntraí
Barryroe|SNpBS|f45h51|7|Páirc Uí Mhurchú|Barra Rua
Béal Átha'n Ghaorthaidh|RKlKK|f55|7|Páirc Traolach Mac Suibhne
Belgooly|WBhBB-B|f40h47|7||CLG Béal Guala
Bere Island|RWpRR|f46|7||CPG An tOileán Mór
Bishopstown|MWpWM|f55h60|7|Bishopstown GAA Ground|Cumann Iománaíochta agus Peile
Blackrock|YGHWY|h60|7|Church Road
Blarney|RWpWR|f58h57|7|Blarney GAA Grounds|An Bhlarna
Boherbue|YGlWG|f51|7|Patsy O'Sullivan Memorial Park|Bóthar Buí
Brian Dillons|RWpWR|f46|0|Tank Field
Bride Rovers|GWHWWY|f49h58|7|Rathcormac|Fánaithe na Bríde
Buttevant|KYHWK|f47h47|7|Fr. Con Buckley Park|Cill na Mullach
Canovee|KYHKKA|f53|7
Carbery Rangers|WGHWGY|f60|7|Rosscarbery Pitch|Raonaithe Cairbre
Carraig na bhFear|RWpWR|f46|0
Carrigaline|BYhBB|f58h57|7|Carrigaline|Carraig Uí Leighin
Carrigtwohill|BYhWB|f45h60|7|Páirc Shéamuis de Barra|Carraig Tuathaill
Castlehaven|WBHWW|f64|7|Black Field, Union Hall|Gleann Bhearracháin
Castlelyons|GYhWG|f47h57|7|Castlelyons GAA Grounds|Caisleán Uí Liatháin
Castlemagner|KYhKK|f47h47|7|Castlemagner GAA|Caisleán na Maignéir
Castlemartyr|RWpRR|f45h55|7||Baile na Martra
Castletownbere|KWHWK|f53|7||Cumann Peile Baile Chaisleáin Bhéarra
Castletownroche|YGHWG-G|f41h45|7||Baile Caisleán de Róistigh
Charleville|RWpWR|f45h60|7|Dr Mannix Sportsfield|Rathluirc
Churchtown|GYpGG|f40h46|7|Churchtown
Cill Na Martra|WBhBB-B|f55|7|Páirc Uí Chuana
Clann na nGael|GKpWG|f43h46|7|Páirc Tadhg na Samhna
Clonakilty|GRhWG|f59h47|7|Ahamilla GAA Complex|Cloch na gCoillte
Clondrohid|BWhBB|f55|7|Clondrohid|Cluain Droichead
Cloughduv|GYhGG|f58h55|7||Cloch Dhubh
Cloyne|KRHWR-R|f45h57|7|Christy Ring Memorial Park|Cluain
Clyda Rovers|YKhKY|f55h60|7|Mourne Abbey|Fánaithe na Claide
Cobh|GYpGG|f47h55|7|Cobh
Courcey Rovers|WRHWR-R|f45h57|7|Páirc Uí Riagáin|Fánaithe na Cuirseacha
Crosshaven|KRpRR|f43h45|7||CLG Bun an Tábhairne
Cullen|BYhWB|f47|7||Cuileann Uí Chaoimh
Deel Rovers|BWpWB|f45|3
Delaney Rovers|WGHWGYG|f45h55|7|||Delanys
Diarmuid Ó Mathúna's|BYhWB|f45h47|7|Coppeen|Diarmuid Ó Mathúna’s
Dohenys|GWpWG|f55h47|7|Dunmanway
Doneraile|RGhGG|f43h45|7|Páirc Uí Shíocháin|CLG Dún ar Aill
Donoughmore|KWpWK|f45h47|3|Lackabawn|Cumann Luth Chleas Gael Domhnach Mór
Douglas|GWHKGK|f58h60|7|Galways Lane|Dúglas
Dripsey|RBpWR|f45h51|7|O'Briens Field|Dripseach
Dromina|BYhWB|h47|7||Druimne
Dromtarriffe|RWpWR|f49h49|7|Dromtarriffe GAA Grounds|Dromtairbh
Dungourney|GY/GG|f45h55|7|Jamesy Kelleher Memorial Park|Dún Guairne
Éire Óg|RYhWR|f58h57|7|Knockanemore
Erin's Own|BRhWB|f47h61|7|Caherlag Grounds|Rogha Éireann
Fermoy|AKpKK|f55h60|7|Páirc Mhic Gearailt|Mainistir Fhearmuí
Fr O'Neill's|GRhGG|f45h60|7|Fr O'Neill's Sports Complex|An t-Athar Uí Néill
Freemount|MWpWM|f41h47|7|Freemount GAA Grounds|Cnoc an Teampaill
Gabriel Rangers|GWpWG|f49h45|7|Ballydehob|Raonaithe Gabriel
Garnish|GYlGG|f43|7||Gairnis
Glanmire|YGhWG|f53|7||Gleann Maghair
Glanworth|GWhGG|f49h47|7||CLG Gleannúir
Gleann na Laoi|BYpWB|h45|3|Ballycannon Park
Glen Rovers|KGHWKY|h67|7|Glen Field|Fánaithe an Ghleanna
Glenbower Rovers|GWpWG|f45|7|Killeagh|Fánaithe an Ghleanna Bhodhair
Glengarriff|GRpWG|f43|7|Páirc Garbh|CLG An Gleann Garbh
Glenlara|GKhKK|f46|7|Glenlara|Gleann Lára
Glenville|KYHKK|f58|7||Gleann an Phréacháin
Goleen|YKdYK|f45|7||CLG An Góilín
Grange|AWpAA|f45|7||An Grainseach
Grenagh|YBpBB|f58h55|7|Grenagh GAA Grounds|Greanach
Ilen Rovers|WGpWW|f56|7|Rath, Baltimore|Fanuithe Aidhleann
Inniscarra|WBHWW|f47h57|7|Páirc Dhónaill Uí Cheallacháin|Inis Cartha
Iveleary|RWpWR|f53h45|7||Uíbh Laoire
Kanturk|WGpWW|f55h60|7|Kanturk|Ceanntuirc
Kilbrin|BWdWB|f45h47|7|Fr.Kelleher Park|Cill Broin
Kilbrittain|AKsAA-K|f45h55|7||CLG Cill Briotáin
Kildorrery|WBdBB-B|f49h51|7||CLG Cill Dairbhre
Killavullen|BWhWW-W|f45h49|7
Killeagh|GWpWG|h57|7|Páirc Ui Chinneide|Cill Ia
Kilmacabea|GYpGG|f45h46|7||CLG Cill Macaibí
Kilmeen|BWpWB|f55|7|Rossmore|Cilmín
Kilmichael|YBlBB|f45h47|7||Cill Mhíchil
Kilmurry|GYhGG|f53|7|Crookstown|Cill Muire
Kilshannig|BYhWB|f55h47|7|Liam O'Connell Memorial Park|Cill Seannaigh
Kilworth|RWpWR|f45h55|7|Moore Park|Cill Úird
Kinsale|BWHBB|f47h47|7||CLG Chionn tSáile
Kiskeam|KWpWK|f56|7|O'Connor-McLoughlin Memorial Park|Coiscéim
Knocknagree|WBlBW|f55|7|Knocknagree GAA Grounds|Cnoc na Graí
Liscarroll|GYpGG|f46|7|Liscarroll|Lios Uí Chearbhaill
Liscarroll/Churchtown Gaels|WGHGGYG|f45h46|7|Churchtown GAA Grounds|Na Gaeil Lios Uí Chearbhaill
Lisgoold|BYhBB|f45h55|7|Páirc LiosgCúl|Liosgcúl
Lismire|AKdKK|f47h48|7|Lismire GAA stadium|Lios Maghair
Lough Rovers|RWpRR|f41h45|7||Fánaithe na Locha
Lyre|KWpWK|f45h46|7|Banteer Community Sportsfield|Ladhar C.L.G.
Macroom|GWhWG|f55h46|7|Bishop McEgan Park|Máigh Chromtha
Mallow|RYdWR|f58h60|7|Mallow GAA Sports Complex|Mala
Mayfield|RWlWR|f49h51|7|Lotabeg|Baile na mBocht
Meelin|GYhWG|f46h49|7|Clashroe|Maoilinn
Midleton|WKHKK|f45h64|7|Clonmult Memorial Park|Mainistir na Corann
Milford|BWpBB|f43h51|7|Páirc Mhic Ghiobúin|CLG Áth an Mhuillinn
Millstreet|GYpWG|f47h47|7|Duggan Park|Sráid A'Mhuillinn
Mitchelstown|RKhRK|f51|7|O'Connell Park|CLG Baile Mhistéala
MTU Cork|RWpBW|f58h60|7|Rossa Avenue|Ollscoil Teicneolaíochta na Mumhan|CIT
Muintir Bháire|MWpWM|f43|7
Na Piarsaigh|KYHWY-Y|f53h57|7|Páirc Uí Chonaire
Naomh Abán|BWpWW|f53|7|Páirc Abán agus Páirc an Choláiste
Nemo Rangers|KGhWG|f66h49|7|Trabeg|Raonaithe Nemo
Newcestown|YRHWR-R|f58h60|7|Páirc Naomh Eoin|Baile Nuis
Newmarket|RKHWK-K|f55h49|7|Priory Park|Áth Trasna
Newtownshandrum|GYhWG|h60|7|Newtownshandrum GAA Field|Baile Nua Sheandroma
O'Donovan Rossa|RWpWR|f55h45|7|Skibbereen|Ó Donnabháin Rossa
Oliver Plunketts|KWhWK|f45h47|7|Páirc Uinsinn|Naomh Oilibhéar Pluincéad
Passage West|WGpGG|f45h47|7||An Pasáiste
Randal Óg|GYhWG|f45h47|7|Bunanumera
Rathpeacon|BWpWB|h45|3
Redmonds|GWpGG|f46h48|7|Páirc Uí Laoire|Na Réamónaigh
Rochestown|AKsAA|f45h46|7|St Francis College|Baile an Róistigh
Rockchapel|MWpWM|f53|7|Stagmount|Séipéal na Carraige
Russell Rovers|AKsKA|f45h51|7|Shanagarry|Fánaithe an Ruiséalaigh
Sarsfields|BWhKB|h69|7|Páirc Tadgh Mac Cárthaigh|Na Sáirséalaigh
Shamrocks|GW/GG|f42h51|7|Ted Hanley Memorial Park|Na Seamróga
Shanballymore|RKlKK|f43h47|7||CLG An Seanbhaile Mór
St Catherine's|PYpWP-M|f43h57|3|Páirc Naomh Caitríonaigh|Naomh Caitrionaigh
St Colum's|OKpKO|f42h46|7|Kealkill
St Finbarr's|BYpWB|f65h60|7|Neenan Park|Cumann Náisiúnta Fionnbarra Naofa
St Ita's|WGlWG|f46h47|7|Gortroe
St James'|GYlGG|f47h47|7|St James' Park|CLG Naomh Séamus
St John's|YRlWR|f41h46|7|Station Road|Naomh Eoin
St Mary's|YKdYK|f58h47|7||CLG Naomh Muire
St Michael's|GYhWG|f58h46|7|Páirc Mhichíl Naofa|Micheál Naofa
St Nicholas'|WKHWW|f47|7|Glen Field|Cumann Peile San Nioclás
St Vincent's|GWpGG|f49h46|7||Naomh Uinseann
Tadhg McCarthaigh's|RYhRR-Y|f45h46|7||CLG Tadhg McCarthaigh
Tracton|RGHWR|f43h55|7|Tracton GAA Grounds|Trácht Fhionn
Tullylease|RWpWR|f46h48|7|Tullylease GAA Grounds|Tulach Leis
UCC|RKpRK|f59h61|7|Curraheen (The Old Farm)|C.L.G. Coláiste na hOllscoile
Urhan|RWpWR|f47|7|Páirc na hAoraí|Oircheann
Valley Rovers|WGHWG-G|f58h55|7|Innishannon "The Bleach|Fanaithe na Claise
Watergrasshill|RWdWR-W|h57|7|Felix Sarsfield Memorial Park|Cnocán na Biolraí
White's Cross|GWpGG|f45h47|7||Crosaire an Fhaoitigh
Whitechurch|YMhWM|f45h47|7|Whitechurch Complex|An Teampall Geal
Youghal|MYhWM|f45h55|7|Magners Hill|Eochaill`,
  derry: `Ardmore St Mary's|WRpWW|f45|0|McCourt's Pitch
Ballerin|WRHWR|f46h43|7|Shamrock Park|Baile Iarainn Na Sairsealaigh CLG
Ballinascreen|MWhMW|f55h53|7|Dean McGlinchey Park|CLG Naomh Colm Baile na Scrine
Ballinderry Shamrocks|WBdBB|f46|7|Shamrock Park|Baile an Doire na Seamróga CLG
Ballymaguigan|YGHGGWG|f51|7|Ballymaguigan GAA Grounds|Naomh Trea Baile Mhic Uiginn CLG
Banagher|MWhWM|f51h57|7|Fr. McNally Park|CLG Naomh Mhuire Beannchar
Bellaghy Wolfe Tones|WRpWW|f45|0|Seán Brown Park
Castledawson|WKpWW|f48h43|7|St. Malachy's Park (The Broagh)|An Seanmhullagh
Craigbane|WGpWW|f48|7|Gerard Crossan Park|CLG Naomh Seosamh An Charraigbhan
Culmore Cú Chulainns|WRpWW|f45|0|Thornhill School Pitches
Desertmartin|YGlGW|f46|7|Longfield|CLG Naomh Mhartain Diseart Mhartain
Doire Colmcille|AKpKA|f46|7|Páirc Cholm Cille|Doire Colm Cille
Doire Trasna|GRdWG|f45|7|Na Pairsaigh Doire Trasna|CLG Na Piarsaigh Doire Trasna|Waterside Pearse's
Drumsurn|RWhRR|f53|7|Drumsurn GAA Grounds|CLG Naomh Maitiú Droim Soirn
Dungiven|KWpKK|f55h41|7|O'Cahan Park|Cumann Chainnigh Naofa Dún Geimhin
Eoghan Rua|MGhWG-G|f59h53|7|Páirc Eoghain Rua
Faughanvale|WGHGG|f48|7|John McLaughlin Park|CLG Naomh Muire Nuachongbháil
Foreglen William O'Brien's|WRpWW|f45|0|O'Brien Park
Glack|MShNN|f46|7|Brolly Park|CLG Ó Conchobhair
Glenullin John Mitchel's|WRpWW|f45|0|Páirc Sheáin Uí Mhaoláin
Greenlough|RWdKR|f51|7|Oliver Plunket Park|CLG Naomh Oilibheir Pluinceid Grian Locha
John Mitchel's Claudy|BWhBB|f45|7|O'Neill Park|CLG Seán Uí Mhisteil Clóidigh
Kevin Lynch's|WK/KK|f45h59|7|Kevin Lynch Park|Cumann lomanaíochta Chaoímhín Uí Loínsigh
Kilrea|RWhRR|f55|7|Pearse Park|CLG Pádraig Mhic Piarais Cill Ria
Lavey|OKcKO|f58h53|7|Lavey GAA Grounds|Leamhaigh oCLG
Limavady|YBhBB|f46h43|7|Wolfhounds Park|CLG Na Cúnna
Lissan|RKdKK|f45|7|Tullynure|CLG Naomh Mhichil Lios Áine
Magherafelt|RWdWR|f60|7|Rossa Park|CLG Ó Donnabháin Rosa Machaire Fíolta
Magilligan|RWpWR-W|f46|3|St. Aidan's Park|CLG Naomh Aodhán Ard Mhic Giollagain
Moneymore|AKpWA|f46|7|McCracken Park|Muine Mór
Na Magha|GWHKGK|h53|7|Páirc na Magha|Na Magha CLG
Newbridge|GWpWG|f59|7|Seán O'Leary Park|CLG Seán Ó Laoghaire Droichead Nua
Ógra Colmcille|YGpWG|f45|7|Ógra Park|Ógra Colm Cille CLG|Drummullan Ógra Cholmcille
Seán Dolans|RWpWR|f46|7|Piggery Ridge|CLG Seán Ó Dubhláin
Slaughtmanus|RGpWR|f48|3|Fr. Gallagher Park|CLG Naomh Mhuire Leacht Mhanuis
Slaughtneil|MWpWM|f66h61|7|Emmet Park|CLG Roibeard Éiméid Sleacht Néill
Steelstown|BYpBB|f51|7|Páirc Bhríd|CLG Bhriain Óig Baile Stíl|Brian Óg's
Swatragh|WGHWG|f48h53|7|Davitt Park|CLG Mhíceál Mhic Dhaíbheid
The Loup|GWhWG|f45h41|7|Páirc Naomh Pádraig|Naomh Pádraig An Lúb CLG
Watty Graham's, Glen|GYpGG|f69|7|Watty Graham Park|CLG Watty Graham`,
  donegal: `Aodh Ruadh|GWpWG|f59h52|3|Father Tierney Park|Aodh Ruadh CLG
Ardara|GYhGG|f59|7|Pearse Park|Ardara GAA
Arranmore|YGpWY|f46|0|Gairmscoil McDiarmada
Buncrana|GWpWGY|f46h52|3|The Scarvey|Bun Cranncha
Burt|YBlBB|f49h58|7|Hibernian Park|An Beart
Carndonagh|GRcGG|f48h52|7|O'Doherty Park|Carndomhnaigh
Cloughaneely|BWpWB|f59|7|Páirc Naomh Fionnán|CLG Chloich Cheann Fhaola
Convoy St Mary's|YGpWY|f46|0|Páirc Naomh Muire
Downings|YGpWY|f46|0|Páirc na nDúnaibh
Dungloe|RWpWR|f59h52|7|Rosses Park
Fanad Gaels|YGpWY|f46|0|Páirc Uí Shiadhail
Four Masters|BWpWB|f59h52|7|Páirc Thír Chonaill|Na Ceithre Máistir
Gaoth Dobhair|GWpGG|f65|7|Magheragallon
Glenfin|WRhRR|f59|7|Páirc Thaobhóige|CLG Ghleann Fhinne
Glenswilly|WGHGGYG|f61|7|Páirc Naomh Columba|CLG Gleann tSúilí
Kilcar|BYhWB|f62|7|Towney Park|CLG Chill Chartha
Killybegs|RWdRR|f59h40|7|Éamonn Byrne Memorial Park|Na Cealla Beaga
Letterkenny Gaels|YGpWY|f46|0|Páirc na nGael
Lifford Naomh Pádraig|YGpWY|f46|0|Bernard McDermott Memorial Park
Malin|KYhKK|f54|7|Connolly Park|CLG Malainn
Milford|YGpWY|f46|0|Moyle View Park
Moville|YGpWY|f46|0|Carrick Field
Muff Naomh Pádraig|YGpWY|f46|0|Muff GAA Grounds, Ture
Na Rossa|WKpKK|f48|7|Dooey Park
Naomh Bríd|YGpWY|f46|0|Páirc Naomh Bríd||Ballintra/Laghey Naomh Brd
Naomh Columba|GYdGG-Y|f52|7|Páirc na nGael|CLG Naomh Columba
Naomh Conaill|BWpBB|f66|7|Davy Brennan Memorial Park|Naomh Conaill CLCG|Glenties Naomh Conall
Naomh Muire|GWpWG|f49|7|The Banks
Naomh Ultan|YKhKY|f43|7|Páirc Naomh Ultan
Newtowncunningham Naomh Colmcille|YGpWY|f46|0|Páirc Cholm Cille
Pettigo|YGpWY|f46|0|Páirc na Scoile
Réalt na Mara|AKlKK|f59|7|Gaelic Park|CLG Réalt na Mara
Red Hugh's|YGpWY|f46|0|Páirc Aodha Ruadh
Robert Emmet's|YGpWY|f46|0|Páirc Eiméid
Seán Mac Cumhaills|YGpWY|f46|0|Mac Cumhaill Park
Setanta|KGpKK|h58|7|Crossroads|Setanta Iomána
St Eunan's|AKcKK|f66h58|7|O'Donnell Park|CLG Naomh Adhamhnáin
St Michael's|RKpRR|f59|7|Páirc Naomh Micheál|CLG Naomh Mícheál
St Naul's|GWhWG|f59|7|Gerald Gallagher Memorial Park|Naomh Naille
Termon|MWlWM|f54|7|Termon GAA Grounds|An Tearmainn
Urris|YGpWY|f46|0|Páirc Uí Chnáimhsí`,
  down: `Aghaderg-Ballyvarley|RKpWR|f45|0|Pearse Park
An Ríocht|GWpWG-W|f49|3|Páirc na Rochta, Dunavil
Annaclone|RKpWR|f45|0|Gaelic Park
Ardglass|RKpWR|f45|0|Ardtole Park
Atticall|RKpWR|f45|0|Holy Cross Park
Aughlisnafin|RKpWR|f45|0|Annsborough
Ballela|GYhWG|f45h47|7|Hillen's Meadow|Baile Aileach
Ballycran St Joseph's|RKpWR|f45|0|McKenna Park
Ballygalget|GWpWG|h57|7|Mitchel Park|Baile Mhic Uileagóid CLG
Ballyholland Harps|RKpWR|f45|0|Fr. Lynch Park
Ballykinlar|RKpWR|f45|0|Tadhg Barry Memorial Park
Ballymartin|RKpWR|f45|0|St. Joseph's Park
Bredagh|MWpWM|f56h54|7|Cherryvale|CLG Bréadach
Bright|GYhWG|f45h43|7|Bright GAA Ground|Breachtain
Bryansford|GYhKG|f56|7|St. Patrick's Park|Áth Bhriain
Burren|GWpWG|f62|7|St. Mary's Park|CLG Naomh Mhuire
Carryduff|PYpKP|f57h54|7|Páirc Aodha Dhuibh|CLG Cheathrú Aodha Dhuibh
Castlewellan|GKpKG|f57h43|7|St. Malachy's Park|CLG Naomh Maolmhaodhóg
Clann na Banna|RKpWR|f45|0|Cottage Park
Clonduff|YWlWY|f57h47|7|Clonduff Park|Chluain Daimh
Darragh Cross St Mochhai's|RKpWR|f45|0|St. Mochai's Park
Downpatrick RGU|WGHWG|f56h43|7|Thomas Russell Park||Russell Gaelic Union, Downpatrick
Dromara|RKpWR|f45|0|Drinn Park
Drumaness St Colman's|RKpWR|f45|0|St. Colman's Park
Drumgath|MWhWW|f51h43|7|Drumgath GAA Grounds|Cumann Naomh Pádraig Droim Ga An Dún
Drumnaquoile St John's|RKpWR|f45|0|St. John's Park
Dundrum|RKpWR|f45|0|John Kielty Memorial Park
East Belfast|KYsKK|f45|6|Henry Jones Playing Fields|Oirthear Bhéal Feirste
Glasdrumman St Mary's|RKpWR|f45|0|Páirc Naomh Muire
Glenn John Martin's|RKpWR|f45|0|John Martin Park
Holywood St Paul's|RKpWR|f45|0|Pádraig McNamee Park
Kilclief Ben Dearg|GRhWG|f43h42|7|St. Malachy's Park|Cill Cleithe Ben Dearg
Kilcoo|KWpKK|f68|7|Páirc Eoghain Rua|Eoghan Rúa Cill Chua
Killyleagh Wolfe Tone|RKpWR|f45|0|Wolfe Tone Park
Liatroim Fontenoys|GYpWW|f56h54|7|Fontenoy Park|Fontanoigheannaí Liatroma CLG
Longstone|RWpKK|f56|7|Longstone Park|Cloch Fhada
Loughinisland|BWpBB|f56|7|McCartan's Park|Loch an Oileáin CLG
Magheralin St Michael's|RKpWR|f45|0|St. Michael's GAA Ground
Mayobridge|BSpNN|f56|7|St. Patrick's Park|Cumann Naomh Phádraig
Newry Bosco|YBlBB|f49|7|Jennings Park|Cumann Naomh Eoin Bosco
Newry Mitchels|RWpWR|f44|7|Gerry Brown Park|Mistéiligh an Iúir
Newry Shamrocks|RKpWR|f45|0|Páirc Esler
Portaferry|BYhWB|h62|7|St. Patrick's Park|Port An Pheire
Rostrevor St Bronagh's|RKdKR|f44|7|Canon Pettit Park|Cumann Naomh Brónach
Saul St Patrick's|RKpWR|f45|0|St. Patrick's Park
Saval|RKpWR|f45|0|Nan Sands Park
Teconnaught|RKpWR|f45|0|Aoibh na Ceanna, Rosconnor
Tullylish|RKpWR|f45|0|Páirc na nÓg
Warrenpoint|BWlWB|f59h47|7|Liam O'Hare Park, Moygannon|Naomh Pheadair`,
  dublin: `Ballinteer St John's|OKpKK|f46h58|7|Broadford Pitches|Cumann Naomh Eoin Baile an tSaoir
Ballyboden St Enda's|WBsWB-B|f66h61|7|Páirc Uí Mhurchú|Baile Buadáin Naomh Éanna
Ballyboden Wanderers|KRpKK|f45|7|Frank Kelly Park|Na Fánaithe
Ballyboughal|GWpGG|f51|7|Ballyboughal
Ballyfermot Gaels|YGHGY|f43h45|7|Drumfin|Baile Formáid Gaels
Ballymun Kickhams|RGhGG|f60|7|Pairc Ciceam|Ciceam Bhaile Munna
Beann Eadair|WBHBW|f45h47|7|Pairc O'Ruairc|Beann Eadair CLG
Cabinteely|BWdWB|f46|6|Kilbogget Park|CLG Chábán tSíle
Castleknock|BYhWB|f46h58|7|Somerton Park|Cumann Báire agus
Civil Service|SNpWS|f46|0|Memorial Park
Clann Mhuire|GYhWG|f45|7|Naul
Clanna Gael Fontenoy|GBpBB|h45|7|Sean Moore Park
Clontarf|RWdWR|f60h58|7|Seafield Road Clubhouse|CLG Cluain Tarbh
Commercials|RG/WR|h58|7|Dawson Park|Na Tráchtálaí
Craobh Chiaráin|YRdMM|f47h58|7|Clonslaugh Pitch
Croí Ró Naofa|WRlRR|f42|7|Killinarden Park Clubhouse|CLG Croí Ró-Naofa
Crumlin|BWpWB|f42h51|7|Pearse Park|Croimghlinn
Cuala|RWlWR|f47h58|7|Thomastown Park (Shared)
Erin go Bragh|GWpWG|f42h45|7|Hazelbury Park
Erin's Isle|GKhGG|f46h45|7|Farnham Drive|CLG Oileán na hÉireann
Faughs|YG/WY|f46h58|7|Tymon Main Pitch|Fág an bealach
Fingal Ravens|KWHWK|f47h45|7|Rolestown|Raibíní Fhine Gall
Fingallians|RWdWR|f59h58|7|Lawless Memorial Park|Fine Ghallainn
Foxrock–Cabinteely|NGpNN|f46|7|Kilbogget Park|Carraig an tSionnaigh Cábán tSíle
Garda|BWpWB|f46h46|7|Westmanstown
Garristown|SNpBS|f45|7|Chapel Lane|CLG Baile Gháire
Geraldine Moran's|KYhWK|f45h45|7|Cornelscourt
Good Counsel|WKpKK|f46h51|7|Drimnagh|Muire na Dea-Chomhairle
Innisfails|GKsKK-K|f46|7|Carrs Lane
Kevin's|BWlWB|f46h45|7|Dolphin Park|Cumman Báire Caoimhín
Kilmacud Crokes|PYpPP|f67h66|7|Silverpark|Cill Mochuda Na Crócaigh
Liffey Gaels|MSdMM|f42h45|7|Sarsfield Road|Gaeil na Life
Lucan Sarsfields|GWvKG|f45h58|7|Adamstown|Na Sáirséalaigh Léamhcáin
Man-O-War|YBpBB|f47|7|Man-O-War|An Long Cogaidh
Na Dubh Ghall|SNpWS|f46|0
Na Fianna|YBpBB|f46h65|7|Mobhi Road|CLG Na Fianna
Na Gaeil Óga|NWpWN|f46h45|7|St. Catherine's Park
Naomh Barróg|GRhRG|f51h58|7|Páirc Barróg
Naomh Fionnbarra|BWpBB|f51h58|7|Pope John Paul Park
Naomh Maur|RY/RR|f42h51|7|Park Road
Naomh Mearnóg|AKsWK|f46h58|7|Páirc Mhearnóg
Naomh Ólaf|SMlMS|f48h58|7|Páirc Uí Bhriain
O'Dwyers|GWlWG|f45h45|7|Bremore Park|Cumann Uí Dhuibhir
O'Tooles|GWdWG|f46h51|7|An Pairc Ui Thuthail|Cumann Uí Thuathail
Parnells|KG/WW|f45h47|7|Coolock|An Cumann Parnell C.L.G.
Pavee|SNpWS|f46|0|St. Vincent's School
Portobello|KWhKK|f46h45|7|Phoenix Park (Camogie)|CLG Portobello
Raheny|MWpMM|f48h58|7|St. Anne's Park Pitch 12a|CLG Ráth Éanna
Ranelagh Gaels|SNlNS|f45h45|7|Bushy Park|CLG Gaeil Raghnallach
Réalt Dearg|KR/KK|f46h45|7|Drimnagh Castle
Robert Emmets|GYhWG|f43h45|7|Greentrees Park Pitch|CLG Roibéard Eiméad
Round Towers, Clondalkin|GWHWG|f42h45|7|Bushelloaf Park|Cumann an Chloigthí
Round Towers, Lusk|BW/WB|f59h51|7|Thomas Ashe Park|Na Cloigthithe
Samildánach|SNpWS|f46|0
Scoil Uí Chonaill|BMpWB-R|f53h51|3|95 Clontarf Road
Setanta|SNpWS|f46|0
Shankill|WGpBB|f43h45|7|Shanganagh Cliffs|Seanchill CLG
Skerries Harps|BWpBB|f45h45|7|Harps Main Pitch|Cláirseacha na Sceirí
St Anne's|WB/BB-B|f47h45|7|Bohernabreena|Cumann Naomh Áine
St Brendan's|YKpKK|f45h47|7|Longmeadows|CLG Naomh Breandáin
St Brigid's|RWpWR|f60h59|7|Russell Park|Cumann Naomh Bríd
St Colmcille's|BYsBB-Y|f46|7|Balheary
St Finian's|GRhGG|f46|7|Ridgewood|Naomh Finnéin CLG
St James Gaels|BYhBB|f42h47|7|Iveagh Grounds|Gael Naomh Sheamais CLG
St Joseph's/OCB|MPpKM|f46h45|7|Fairview Park||St Joseph's/O'Connell Boys
St Jude's|BShBB|f48h59|7|Tymon Park|CLG Naomh Jude
St Kevin's Killians|GBpGG|f45h45|7|Ballymount Park
St Margaret's|GYhGG|f48|7|Kilreesk|Cumann Naomh Mairead
St Mark's|YKpKK|f45h45|7|McGee Park|Naomh Marcais
St Mary's|BGdWB|f46|7|Páirc Mhuire|Naomh Mhuire CLG
St Monica's|BWcBB|f45h45|7|Millwood Park
St Oliver Plunketts/Eoghan Ruadh|MApWM|f47h58|7|Phoenix Park Pitch
St Patrick's, ?|GKcGK|f47h45|7|Robbie Farrell Park|Naomh Pádraig Domhnach Beathach
St Patrick's, Donabate|RWpWR|f48h45|7|Glenaulin Park|Cumann Naomh Pádraig
St Peregrine's|WKpWK|f46h51|7|Blakestown Road|Cumann Naomh Peregrine
St Sylvester's|BG/WB|f46h58|7|Broomfield Pitch|Naomh Sailbheastar CLG
St Vincents|WBhBB|f65h58|7|Páirc Naomh Uinsionn|Naomh Uinsionn
Starlights|WKpWK|f42|7|Santry|CLG Réaltsoilse
Stars of Erin|RGpGG|f45h47|7|Ballybrack Road|Réaltaí na hÉireann CLG
Templeogue Synge Street|BYHWBW|f60|7|Dolphin Park|Teach Mealóg Sráid Singe
Thomas Davis|GY/KG|f42h58|7|Kiltipper Road|Tomás Dáibhís
Trinity Gaels|RKhKR|f51h48|7|Drumnigh Road|Gael na Tríonóide
Tyrrelstown|WNpBB|f42h45|7|Bellgree
UCD|SNpNS|f55h55|7|Belfield|CLG An Coláiste Ollscoile
Whitehall Colmcille|WRhRR|f60h58|7|Collins Avenue Pitches|Fionnbhrú Colmcille
Wild Geese|KYpKK|f42h47|7|Second Pitch`,
  fermanagh: `Aghadrumsee St Macartan's|KWdKK-W|f43|7|St. Macartan's Park|Atha Droim Sí Naomh Mac Cartain
Belcoo O'Rahilly's|GWpWG|f44|0|MacNean Park
Belnaleck Art McMurroughs|RWhRR|f55|7|Belnaleck GAA Grounds|Art Mac Murchadha
Brookeborough Heber McMahon's|GWpWG|f44|0|Brookeborough GAA Grounds
Coa O'Dwyer's|GWpWG|f44|0|Coa GAA Grounds
Derrygonnelly Harps|PYdPP-Y|f62|7|Canon Tom Maguire Park|Doire Ó gConaile na Cláirsigh
Derrylin O'Connell's|GWpWG|f44|0|O'Connell Park
Derrylin St Aidan's|GWpWG|f44|0
Devenish St Mary's|BWdBB|f55|7|St. Mary's Park|Club Mhuire Daimhinis
Ederney St Joseph's|WGpGG|f56|7|Páirc Naomh Iósaf|Eadarnaigh Naomh Seosamh
Enniskillen Gaels|YBlBB|f58|7|Brewster Park|Gaeil Inis Ceithleann
Erne Gaels|KYdKK|f55h53|7|Páirc na hEirne|Gaeil Éirne Béal-Leice
Irvinestown St Molaise|GWhGG|f43|7|St. Molaise's Park|Naomh Molaise
Kinawley Brian Boru|GWpWG|f44|0|Patrick McManus Park
Lisbellaw St Patrick's|GWdGG|h56|7|St. Patrick's Park|Naomh Pádraig Lios Béal Átha
Lisnaskea Emmetts|GRHWG|f55h49|7|Emmet Park|CLG Eiméid
Maguiresbridge St Mary's|GWpWG|f44|0|Páirc na hÓige
Newtownbutler First Fermanaghs|RWpRR|f52h40|7|Newtownbutler GAA Grounds|An Baile Nua
Roslea Shamrocks|GWdGG|f56|7|Shamrock Park|Seamróga Ros Liath
St Patrick's, Donagh|GRHWG|f52|7|Louis Leonard Memorial Park|Naomh Pádraig
Teemore Shamrocks|GWHGG-W|f58|7|St. Mary's Park|Seamróga an Tí Mhóir
Tempo Maguires|MWsMM|f55|7|St. Patrick's Park|An t-Iompú Mag Uidhir`,
  galway: `Abbeyknockmoy|BRhWB|h53|7|Abbeyknockmoy|Mainistir Cnoc Maigh
Ahascragh–Fohenagh|BRhWB|f46h60|7|Ahascragh
An Cheathrú Rua|MWpWM|f46|1|Páirc an Chathánaigh
An Spidéal|MWpWM|f46h46|1|Pháirc an Athar Mhic Suibhne
Ardrahan|BWpWB|h60|7|Ardrahan|Ard Rathain
Athenry|MWpWM|f46h60|7|Raheen Pitch|Ath an Ri
Ballinasloe|AKpKK|f46h47|7|Dunlo GAA Grounds|CLG Bhéal Átha na Sluaighe
Ballinderreen|GWpWG|f46h60|7|St. Sourney's GAA Grounds|Baile an Doirín
Ballygar|MWpWM|h46|1
Beagh|KYhWK|h60|7|Cregmahon|CLG Beithe
Bearna (football)|OWpKO|f46|7|Barna Pitch (New)|CLG Bhearna
Bearna/Na Forbacha (hurling)|YBhBB|h47|7|Furbo
Caherlistrane|WBpBB|f46|7|Caherlistrane GAA Grounds|Cathair Lios Greáin
Caltra|GWcGG|f56|7|Caltra GAA Grounds|Cealltrach na Pailíse
Cappataggle|RKHKR|h61|7|Cappataggle Community Sportsfield|Ceapach an tSeagail
Cárna-Caiseal|MWpWM|f46|1
Carnmore|RWpWR|h53|7|Carnmore GAA Pitch
Castlegar|GWhWG|h60|7|Castlegar|An Caisleán Gearr
Cinn Mhara|MWpWM|f46|0|Faiche Padraic
Claregalway|GYhWG|f46|7|Claregalway GAA Grounds|Baile Chláir
Clarinbridge|MWpWM|f46h61|7|Clarinbridge Park|Droichead an Chláirín
Corofin|AGpGG|f72|7|Corofin GAA Grounds|Corafinne
Cortoon Shamrocks|SWpWS|f56|7|Brownsgrove GAA Pitch|Seamroige Cortúin
Craughwell|GYlWG|f46h60|7|Craughwell|Creachmhaoil
Cumann Peile na bPiarsaigh|MWpWM|f46|0
Dunmore MacHales|GWpWG|f47|7|Dunmore|Dún Mhór Mhic Eil
Father Griffins|WMlKM|f47|7|South Park, The Claddagh|An t-Athair Ó Gríofa
Gaeil na Gaillimhe|MWpWM|f46|1|South Park, The Claddagh
Glenamaddy|BYlWB|f46|7|Creggs Road|Gleann na Madadh
Glinsk|MWpWM|f46|1|Newtown Glinsk
Gort|GYhWG|h62|7|Laghtyshaughnessy|Gort Inse Guaire
Headford|MWpWM|f46|1
Inis Bofin|MWpWM|f46|0|Fawnmore
Inismaan|MWpWM|f46|0
Kilconieron|GY/WG|h60|7|Pairc Cill Chon Iarainn|Cill Chon Iarainn
Kilconly|GRhWR|f46|7|Kilconly GAA pitch|Cill Chonla
Kilkerrin–Clonberne|RWpWR|f46h46|7|Fr. Stephen's Park|Cill Choirín–Cluain Briorain
Killannin|BWhWB|f47|7|Malonely Park|Cill Ainín
Killererin|WRpRR|f56|7|Killererin GAA Grounds|Cill Fhir Iarainn
Killimor|MWpWM|h46|1
Killimordaly|WGHWW|f46h60|7||Cill Íomair Dálaigh
Kilnadeema–Leitrim|WMlWM|h60|7|Páirc Cillina Díma
Kiltormer|BWpBB|f46h53|7|Clontuskert Community Pitch|Cill Tormóir
Kinvara|PYpWP-Y|h53|3|Kinvara GAA Ground
Leenaun|MWpWM|f46|0|Leenaun Pitch (Defunct)
Liam Mellows|GWpWG|h63|7|Ballyloughane|Cumann Iománaíochta Liam Uí Mhaoilíosa
Loughrea|BY/BB|h62|7|St. Brendan's Park|Baile Locha Riach
Meelick–Eyrecourt|BW/WB|f46h46|7|The sportsfield|Milic–Dun an Uchta
Menlo Emmetts|GKhKG|h46|7|Crestwood GAA Pitch|Emitigh Mhionlaigh
Menlough|GYhWG-Y|f46|7|Menlough GAC Grounds|Mionlach
Mícheál Breathnach|WBpBW|f46h47|7|Mícheál Breathnach GAA Grounds
Milltown|BWpWB|f56|7|Fr. Conroy Park|Baile an Mhuilinn
Monivea Abbey|SWdSR-R|f47|7|Monivea Abbey GAA Grounds|Mhuine an Mheá - Mainistir
Mountbellew–Moylough|AKsKK|f46h53|7|Páirc an Chreagáin|An Creagan–Maugh Locha
Moycullen|GW/WG|f67h60|7|Páirc Mhaigh Cuilinn|Maigh Cuilinn|Mhaigh Cuilinn
Mullagh|WGHWG-G|h60|7||Mullach
Naomh Anna, Leitir Móir|KOhKK-A|f46|7|Cumann Peile Naomh Anna
Naomh Feichin, Clifden|MWpWM|f46|0
Naomh Pádraig, Clonbur|MWpWM|f46|0
Oileáin Árann|GWpGG|f46|7|Páirc Peil Inis Oírr|Cumann Lúthchleas Gael Oileáin Árann
Oranmore–Maree|SWpBS|f46h60|7|Kings Tully fields|Uarán Mór–Mearaí
Oughterard|GWHWG|f47h46|7|Corribdale|Cumann Peile Seamus O'Maille Uachtar Árd
Pádraig Pearse's|KWhKK|f46h60|7|Ballymacward|Pádraig Mac Piarais
Portumna|YBlBB|h61|7|Marian Park|Port Omna
Rahoon–Newcastle|MWHKM|h46|7|Tonabrucky|Rahún–an Chaisleán Nua
Renvyle|MWpWM|f46|1|Letterfrack
Salthill–Knocknacarra|SYdBS|f46h46|7|The Prairie|Bóthar na Trá–Cnoc na Cathrach
Sarsfields|GWdWG|f46h61|7|Bullaun|Na Sairséalaigh
Skehana|MWpWM|h46|1
St Brendan's|MWpWM|f46|1|Deerpark Ballygar
St Brendan's, Annaghdown|MWpWM|f46|0|Cregg
St James'|MGhWM|f46|7|Mervue|Naomh Séamus
St Michael's|BWpWB|f46|7|Westside Playing Fields|Naomh Micheál
St Thomas'|RBcRR|h70|7|Páirc Thomáis Naofa, Castleboy|CLG Naomh Thomais
Sylane|KApKK|f46h53|7|Sylaun|Saighleán
Tommy Larkin's|RKpKR|f46h60|7||Tomás Ó Lorcáin
Tuam Stars|RWpWR|f60|7|Tuam Stadium|Réalta Thuama
Turloughmore|WKHWK-K|h60|7|Lackagh|Turlach Mór
Tynagh-Abbey/Duniry|BGdWB|h60|7|Duniry Pitch|Tíne-Mainistir`,
  kerry: `Abbeydorney|YKlKY|f60h56|7|Tom Healy Park|C.L.G. Mhainistir Ó dTorna
An Ghaeltacht|WR/RR|f53|7|Gallarus|CLG na Gaeltachta
Annascaul|BWpWB|f49h43|7|Paddy Kennedy Memorial Park|Cumann Lúthchleas Gael Abhainn an Scáil
Ardfert|KWpKK|f51h43|7|Ardfert|Cumann Lúthchleas Gael Ard Fhearta
Asdee|GYpWG|f47|0
Austin Stacks|KYhKK|f63|7|Connolly Park|Aibhistín de Staic
Ballydonoghue|GYpWG|f47|0
Ballyduff|GWpWG|f49h59|7|Ballyduff|C.L.G. An Bhaile Dhuibh
Ballyheigue|OKpWO|f47h53|7|John Joe O'Sullivan Park|C.L.G. Bhaile Uí Thaidhg
Ballylongford|BWhWW|f48|7|O'Rahilly Park|Béal Átha Longfoirt
Ballymacelligott|GYpWG|f47|0
Beale|GRhKR|f47|7|Stack Park|Beal CLG
Beaufort|YBpBB|f53|7|Páirc Uí Chocláin|Lios an Phúca
Brosna|GYpWG|f47|0
Castlegregory|GYhWG|f49h43|7|Pairc an Caislean|Cumann Lúthchleas Gael Caisléan Ghriaire
Castleisland Desmonds|WBhBB|f53|7|Moanmore|Oilean Chiarraí Deasúnaigh
Causeway|MWpWM|h57|7|Causeway|An Tóchar
Churchill|KGhKK|f49|7|Churchill|Cnoc na hEaglaise
Clounmacon|KYhKK|f60|7|Pairc na nGael coordinates =|Cluain Meacan
Cordal|GYpWG|f47|0
Cromane|MWpWM|f47|7|Cromane GAA grounds|Cumann Lúchtchleas Gael Réalt na Mara
Crotta O'Neill's|GRpWG|h55|7|Dromakee|Crotta Uí Néill
Currow|GYpWG|f47|0
Derrynane|KApWK|f47|3|Derrynane
Dingle|RWhWR|f64h41|7|Páirc an Ághsaigh|Daingean Uí Chúis
Dr Crokes|KYhKK|f72h53|7|Dr Crokes GAA Grounds|Dr Chrócaigh
Dromid Pearses|MWpWM|f49|7|Pairc an Phiarsaigh|Piarsaigh na Dromoda
Duagh|GYpWG|f47h43|1
Finuge|GYpWG|f47h43|7|O'Sullivan Park Finuge|Cumann Lúchtchleas Gael Fionnúig
Firies|SBlBB|f53|7|Farranfore|Fiodh Ros
Fossa|RKlKK|f55|7|Fossa|Fosadh
Glenbeigh-Glencar|RKpKK|f60|7|Paírc na nGael|Cumann Lúchtchleas Gael
Glenflesk|GYpWG|f47|0
Gneeveguilla|YGdGG-G|f53|7|Paddy O'Leary Memorial Park|Gníomh go Leith
John Mitchels|GYhWG|f53h41|7|Ballyseedy|Na Mistéalaigh
Keel|GYpWG|f47|0
Kenmare Shamrocks|RKdKK|f60h48|7|Fr Breen Park|Na Seamróige An Neidín
Kerins O'Rahilly's|BWhBB|f62|7|Strand Road|Céirín Uí Rathaile
Kilcummin|GRhWR|f53|7|Kilcummin|CLG Cill Cuimin
Kilgarvan|RWHWR|f47h48|7|Clontoo|Cill Gharbháin
Killarney Legion|GWhWG-W|f54|7|Dereen|An Léigúin
Kilmoyley|GY/WG|h59|7|Lerrig|Cill Mhaoile
Knocknagoshel|GYpWG|f47|0
Laune Rangers|BWpBB|f60h43|7|J. P. O'Sullivan Park|Fánaithe na Leamhna
Lispole|GYpWG|f47|0|Páirc Seán Ui Baróid
Listowel Emmets|AKpKK|f53|7|Frank Sheehy Park|Craobh Cumann Emmet Lios Tuathail
Listry|GYpWG|f47|0
Lixnaw|YGHWY-G|f47h58|7|Hermitage Park|Cumann Iomána Leac Snámha
Milltown/Castlemaine|GWhWG-W|f60|7|Páirc de Búrca|Baile an Mhuillinn
Moyvane|GYhWG|f47|7|Moyvane|Maigh Mheáin
Na Gaeil|WGpWW|f60|3|Killeen
Rathmore|RWdWR|f60h41|7|Rathbeg|Cumann Lúthchleas Gael An Ráth Mhór
Renard|BWdWW|f49|7|Pairc Ui Dhonnchu|Na Rinn Airde
Scartaglin|MWlWM|f53|7
Skellig Rangers|GYhWG|f47|7|Páirc Chill Imeallach
Sneem|AGpAA|f47|7|Sneem
Spa|BApBB|f60h43|7|Tullig|Spá CLG
St Mary's, Cahersiveen|WB/BB|f53|7|Con Keating Park
St Michael's/Foilmore|GRhWR|f47|7|Páirc Naomh Mhíchíl - Ballinskelligs
St Pat's, Blennerville|GYpWG|f47|0
St Patrick's|KWpKK|h41|7
St Senan's|BYhBB|f60|7|Jackie Finnerty Park|Naomh Seanáin
Tarbert|RKpKK|f49|7|Shannon Park|Tairbeart
Templenoe|BWhWB|f60h43|7|Dromore|CLG Teampall Nua
Tralee Parnells|WBlWB|f47h53|7|Caherslee
Tuosist|GRpWG|f47|3|Phil O'Sullivan Park|C.L.G. Tuath O'Siosta
Valentia Young Islanders|RYhWR|f47|7|O'Connor Park|Oilean Dairbhre Óige
Waterville|RWdWR|f49|7|Waterville Gaa|CLG Phrionsias Uí Chathasaigh`,
  kildare: `Allenwood|SBlBB|f44|7|Sean Tierney Park|Fiodh Almhaine
Ardclough|WKpKK|f44h59|7|Dan Graham Memorial Park|Ard Cloch
Athgarvan|SWpNN|f44h44|7|Athgarvan GAA Grounds|Ath Garbhán
Athy|RWpWR|f58h44|7|Geraldine Park|Ath Í
Ballykelly|MWpWM|f44|7|Highbridge|Baile Uí Cheallaigh
Ballymore Eustace|GYhGG|f49|7|Bishopslane|An Baile Mór
Ballyteague|GYhWG|f51|7|Ballyteague GAA grounds|Baile Thaigh
Broadford|MWpWM|f45h56|7|Balrinnet|Gearr Eiscir
Cappagh|RWHWW|f40h56|7|Tadhg Downey Park|Ceapach
Caragh|MWpWM|f51h45|7|St. Farnan's Park|Cearach
Carbury|YBpBB|f53|7|Parsonstown|Cairbre
Castledermot|BWpWB|f51h44|7|Abbeylands|Díseart Diarmada
Castlemitchell|GWhWG|f40|7|Castlemitchell GAA Field|Caisleán an Mhistéalaigh
Celbridge|BWpWB|f57h60|7|Hazelhatch Road|Cill Droichid
Clane|WKpWW|f57h56|7|Conneff Park|Claonadh
Clogherinkoe|YKpKK|f49|7|Balrinnet|Cloch an Rince
Coill Dubh|RWpWR|f45h56|7|Prendergast Park
Confey|WGlWG|f46h57|7|Creighton Park|Confaí
Eadestown|SNpBB|f46|7|Eadestown|Baile Éide
Éire Óg-Corrachoill|MYhWM|h56|7|Donore||Éire Óg Corra Choill
Ellistown|YBpBB|f44|7|Ellistown|Baile Eilís
Grangenolvin|BYhWB|f40|7|Murphy Memorial Park|An Gráinseach
Johnstownbridge|BWhWB-G|f46h44|7|Gurteen|Droichead Baile Sheáin
Kilcock|GYhWG|f49h56|7|Branganstown|Cill Chóca
Kilcullen|KWHKK|f43|7|Kilcullen GAA Club|Cill Chuillinn
Kildangan|GYhWG|f44|7|More O'Ferrall Park|Cill Daingin
Kill|GY/WG|f44h49|7|Greenhills|An Chill
Leixlip|MWpWM|f49h56|7|Croí Laighean - Glen Easton Pitches|Léim an Bhradáin
Maynooth|KWpWK|f46h59|7|Páirc Mhuire|Máigh Núad
Milltown|GR/WG|f45|7|Christy Dowling Park|Baile an Mhuilinn
Monasterevin|BWpWB|f44h45|7|Fr. Prendergast Park|Mainistir Eimhin
Moorefield|GWpWG|f63h56|7|Pollardstown|Achadh Mhórdha
Naas|WBHWB-B|f64h62|7|Sallins Road|Nás na Ríogh
Nurney|WGpWW-G|f40|3|Blackditch|An Urnaí
Raheens|YBhWB|f46h45|7|Tom Lawler Park|Na Raithíní
Rathangan|GWhWG|f44|7|Newtown|Rath Iomgháin
Rathcoffey|BWhBB-W|f43h44|7|Mooretown Drive|Ráth Cobhthaigh
Rheban|BWhWB|f43|7|Tom Moore Memorial Park|Riobáin
Robertstown|BWhBB|f43|7|Brockagh Park|Baile Riobaird
Rosglas|WWpWW|f45|0
Round Towers|AKsKK|f46h56|7|St Brigid's Park|Na Cloigtithe
Sallins|WGhGG|f44h45|7|Sallins GAA Field|Na Solláin
Sarsfields|GW/GG|f40h46|7|Sarsfields GAA Grounds|Na Sairséalaigh
St Kevin's|RKpKR|f46|7|Staplestown|Naomh Caoimhín
St Laurence's|YRpRY|f53h56|7|Old Grange|Naomh Lorcán
Straffan|WB/BB|f45|7|Straffan GAA Grounds|Teach Srafáin
Suncroft|GRpWG|f46h44|7|Suncroft Community Field|Crochta na Gréine
Two Mile House|YG/WY|f49|7|Harristown Common|Teach Dhá Míle|Twomilehouse`,
  kilkenny: `Ballyhale Shamrocks|WGpWG|h72|7|Páirc na Seamróg|Seamróga Baile hÉil
Barrow Rangers|BNhWB|f41h48|7|Páirc an Phobail|Raonaithe Bhearbhaithe
Bennettsbridge|GYHWG|f39h60|7|Páirc Dhroichead Binéid|Droichead Binéid
Blacks and Whites|WKHWK-K|f40h52|7|Tom Walsh Park|Cumann Dubh agus Bána
Carrickshock|GY/WG|f39h52|7|Hugginstown|Carraig Seac
Carrigeen|KAsKK|h46|6|Asper Park
Clara|MWpWM|f52h61|7|Clara|CLG Chláraigh
Cloneen|KApWK|h46|0
Conahy Shamrocks|OGlWO|f42h52|7|Polo Grounds|Conacaidh Na Seamróga
Danesfort|AKsWA|f52h52|7||Dún Fearta
Dicksboro|MWpWM|f54h61|7|Dicksboro|Dicsboro
Dunnamaggin|GYpWG|h52|7|Hayden Park|Dún Iomagáin
Emeralds|GWpWG|h48|7|Urlingford|Na Smaragaidí
Erins Own|BWpWB|f52h59|3|Prince Grounds
Fenians Johnstown|WBdWB|h52|7|Jim Maher Memorial Park|Na Fíníní
Ferrybank|GWpWG|f40h59|7||Pórt Mór CLG
Galmoy|BWhWB|h48|7|Galmoy|Gabhalmhaigh
Glenmore|GYhWG|f49h59|7|Glenmore|Gleann Mór
Graignamanagh|GWHWG|f41h48|7|Dr. Tierney Park|Gráig na Manach
Graigue–Ballycallan|SWpWW|f43h59|7|Tom Ryall Park|Gráig–Baile Uí Challáin
James Stephens|RGdWR-G|f52h63|7|Páirc Sheamuis Stiophan|Séamus Stiopháin
John Locke's|YBHWB-B|h59|7|John Locke Park|Cumann Seán Locha
Kilmacow|KApWK|h46|1|Sports Complex
Kilmoganny|WBpBB|f53|7|Kilmoganny|Cill Mogheanna
Lisdowney|WBHWB-B|f53h59|7|Lisdowney GAA Grounds|Lios Dúin Fhiach
Mooncoin|GW/WG|f53h52|7|Mooncoin GAA Complex|Móin Choinn
Muckalee|GYlGG|f54|7|Muckalee|Maigh Coillí
Mullinavat|WKpWW|f59h59|7|Mullinavat|Muilleann an Bhata
O'Loughlin Gaels|GWpWG|f52h67|7|St John's Park|Gaeil Uí Lochlainn
Piltown|YKpKY|f43h48|7|Piltown Gaa Hurling & Football Pitch|Baile an Phoill
Railyard|WRhRR|f55|7|Chapel Lane|Cumann Peile Railyard
Rower–Inistioge|GRhWR|f42h52|7|Inistioge|Robhar–Inistíog
Slieverue|KY/WK-A|f40h48|7|Páirc CLG Sliabh Rua|Sliabh Rua
St Lachtain's|AKsKK-K|h50|7|Páirc Lachtáin|Naomh Lachtáin
St Martin's|RG/WR|h52|7|Páirc Uí Chomartúin|Cumann Naomh Mairtin
St Patrick's|MWpWM|f41h52|7|Ballyragget|Cumann Naomh Pádraig
Thomastown|BWpWB|f54h61|7|Grennan|Baile Mhic Andáin
Threecastles|GY/GG|h47|7|Threecastles GAA Pitch|Ban na nDuach
Tullaroan|WG/WG|h59|7|Tullaroan|Tulach Ruáin
Tullogher–Rosbercon|AKsWA|f52h52|7|Rosbercon|Tulach Thóir–Ros Uí Beirchain
Windgap|RWpWR|f39h48|7|Windgap|Bearna na Gaoithe
Young Irelands|RWsWR-W|f39h52|7|Castle Ellis|Éire Óg`,
  laois: `Abbeyleix|YBdWB-B|f43h56|7|Fr. Breen Park|Mainistir Laoise
Annanough|BYpBB|f45|7|Páirc Ánach na nEach|Áth na nEach
Arles–Kilcruise|MWpWM|f48|7||Ard Lios
Arles–Killeen|WKdKK|f53h44|7|Rossena|Ard Lios–Cillín
Ballinakill|MWpWM|f44h56|7||Baile na Coille
Ballyfin|GWpWG|f45h52|7|Cappinrush
Ballylinan|GYhWG|f51h40|7|Aughanure|Baile Uí Laighneáin
Ballypickas|GYHGG|h49|7|Cobbler's Hill|Baile Piocas
Ballyroan Abbey|SNpBB|f45|7|Glenbrooke|Beal Atha an Roine - Mainistir
Barrowhouse|KWhWK|f43|7||Teach na Beartha
Borris-in-Ossory–Kilcotton|GW/RR|f44h58|7|O'Keefe Park|Buiríos Mór Osraí–Cill Choitín
Camross|AKsWA|f44h60|7|Derrynaseera|Camros
Castletown|BWhWB|h56|7|Daingenroe|Baile an Chaisleáin
Clonad|GY/WG|f43h49|7|Ballycarnan|Cluain Fhada
Clonaslee–St Manman's|GWpWG|f48h51|7|Father Kehoe Park
Clough–Ballacolla|BYhWB|f44h63|7|The Hawthorn|Cloch–Baile na Coille
Colt–Shanahoe|RBHBB-B|h51|7|Páirc Shéain Uí hUidhrín|Coillte–Seanchua
Courtwood|WKsWK|f48|7|Kilbracken|Coill na Cúirte
Crettyard|WGHWGYG|f50|7||Crochta Ard
Emo|WRhWR|f53|7|Emo Gaa|Ioma
Graiguecullen|GRhWG|f56|7|Fr. Maher Park|Graig Chuillin
Kilcavan|MWhWM|f43|7||Cill Chabháin
Kilcotton|GW/WG-Y|f44h40|7|Knockaroo
Killeshin|GW/WG|f56|7|Páirc Uisean|Gleann Uisean
Kyle|BWhWB|h43|7||An Choill
Mountmellick|BWhWB|f48h51|7|Páirc Acragar|Móinteach Milic
O'Dempsey's|BYhWB|f56|7|Old Pound|Na Díomasaigh
Park–Ratheniska|GYhGG|f48h49|7|Ratheniska|Páirc
Portarlington|MG/WM|f61h44|7|McCann Park|Cúil an tSúdaire
Portlaoise|WGhWG|f61h57|7|Páirc Uí Fhaoláin|CLG Portlaoise
Rathdowney|GWpWG|f43h44|7|Kelly Daly Park|Ráth Domhnaigh
Rathdowney–Errill|WGlWR|f44h58|7|Páirc Eireil|Rath Domhnaigh–Eireil
Rosenallis|GWhWG|f48h57|7||Ros Fionnghlaise
Shanahoe|RKdKR|f44h40|7||Sean Chua
Slieve Bloom|OWpWO|h49|7|Deerpark|Sliabh Bladhma
Spink|GRhWG|f43|7||Spinc
St Fintan's, Mountrath|RWpWR|f44h49|7|St. Fintan's GAA Grounds|Naomh Fiontan
St Joseph's|YBdBB|f57|7|Tony Byrne Park|Naomh Seosamh
Stradbally|GWpWG|f53|7|Bill Delaney Park|Sráid Bhaile
The Harps|RYhWR|f43h56|7|Durrow|Na Cláirsigh
The Heath|KYHKKA|f50|7|The Heath GAA Grounds|An Fraoch
The Rock|RKpKR|f43|7||An Charraig
Timahoe|RWpWR|f52h40|7|Páirc Mochua|Tigh Mochua
Trumera|WRhWR|f44h49|7|Trumera Gaa|Tromaire`,
  leitrim: `Allen Gaels|SNpBS|f38h40|7|Shane McGettigan Park|Gaeil na hAilne
Annaduff|GYpWG|f43|0|Stanley Cox Park
Aughavas|GYpWG|f43|0|Páirc Achadh an Mheasa
Aughawillan|BYpWB|f56|7|Páirc Achadh Mhaoileann
Aughnasheelin|GYpWG|f43|0
Ballinaglera|GYpWG|f43|0
Ballinamore Seán O'Heslin's|YGpGY|f57h50|7|Seán O'Heslin Memorial Park|Cumann Sheáin Uí Eslin
Bornacoola|GYpWG|f43|0|Páirc Barr na Cuille
Carrigallen|GYpWG|f43|0
Cloone|BYpBB|f41|7||Cluain
Drumkeerin|MWpWM|f43|7|Páirc Naomh Bríd|CLG Droim Caorthainn
Drumreilly|GYpWG|f43|0
Eslin|GYpWG|f43|0
Fenagh St Caillins|GYpWG|f43|0
Glencar–Manorhamilton|YBpBB|f56h58|7|Bee Park|Gleann an Chairthe–Cluainín
Glenfarne Kiltyclogher|GYpWG|f43|0
Gortletteragh|GYdWG|f54h50|7|Pairc Gortleitreach|CLG Gort Leiterach
Kiltubrid|GRhGG|f51|7||Cill Tiobraid CLG
Leitrim Gaels|GYpWG|f43|0|Leitrim Gaels Community Field
Melvin Gaels|BWpWB|f49|7|Melvin Park|Gaeil na Meilge
Mohill|GWcGG|f60|7|Philly McGuinness Memorial Park|Maothail CLG
St Mary's|WBlBB|f57h58|7|Pairc Naoimh Mhuire|Naomh Muire
St Osnat's, Glencar|GYpWG|f43|0
St Patrick's, Dromahaire|GYpWG|f43|0|Dromahair Park`,
  limerick: `Abbey Sarsfields|GWpWG|f44|0|Bishop's Fields
Adare|RKhKK|f61h60|7|Brother Rice Field|Áth Dara
Ahane|GY/WG|f43h60|7|Mackey Park|Áthán
Askeaton|GYpWG|f48h60|7|Askeaton Gaelic Grounds|Eas Geitine
Athea|GWpWG|f44|0|Páirc na nGael
Ballinacurra Gaels|GWpWG|f44|0
Ballybricken/Bohermore|GWpWG|f44|0
Ballybrown|WGpWW|f44h61|7|Ballybrown|Baile Brún
Ballylanders|YGhWG|f58|7|Kilfinane Road|CLG Baile an Londraigh
Ballysteen|GYpWG|f45|7|Ballinacourty|Baile Stiabhna
Banogue|GWpWG|f44|0
Blackrock|GWhWG|f44h56|7|Michael Fox Park|An Charraig Dhubh
Bruff|RWpRR|f44h60|7|Bruff|Brú na Déise
Bruree|WB/WB|f43h54|7|Bruree|Brú Rí
Caherline|BWhWB|h60|7|Fr. Hayes Memorial Park|Cathair Laighin
Camogue Rovers|GWpWG|f44|0
Cappagh|GWpWG|f44|0
Cappamore|GYhWG|f44h60|7|Portnard|An Cheapach Mhór CLG
Castletown/Ballyagran|GWpWG|f44|0
Claughaun|WGHWW|f48h60|7|Childers Road|CLG Clochán
Crecora/Manister|GYhWG|f44h47|7|Skehanagh|CLG Craobh Chumhra
Croagh-Kilfinny|BWpWB|h56|7|Páirc an Chrocaigh|CLG Cróch-Cill Fiodhnaí
Croom|BWpWB|f43h54|7|Páirc Na nGael Cromadh|CLG Cromadh
Doon|RWpRR|h64|7|Doon GAA field|Dún Bleisce
Dromcollogher/Broadford|YKsOY|f49h50|7||Drom Collachair–Béal an Átha
Dromin/Athlacca|BWpWB|f44h60|7|Athlacca|Dromann
Effin|GWhWG-W|f44h56|7|Effin GAA Grounds|Eimhín
Fedamore|GW/WG|f44h60|7|Boolavoord|CLG Feadamair
Feenagh–Kilmeedy|BWpWB|f44h52|7|Páirc Caoimhín Ó Luing|Fíodhnach–Cill Míde
Feohanagh-Castlemahon|WBpWW|f44h50|7|Quaid Park|An Fheothanach – Caisleán Uí Mhathúna
Fr Casey's|BWhWB|f44|7||CLG An tAthair Ó Cathasaigh
Galbally|GWpWG|f44|0
Galtee Gaels|GWpWG|f44|0
Garryspillane|AKsWA|h60|7|Dooley Park|Garrdha Uí Spiolláin
Gerald Griffins|GWpWG|f44|0
Glenroe|GKhKK|f44h56|7||CLG Gleann Rua
Glin|KWHWK-W|f43h47|7|Páirc Uí Chathaláin|An Gleann
Granagh-Ballingarry|GKhKK|h56|7|Clontemple|Greanach-Baile an Gharraí
Hospital-Herbertstown|MWhKM|f43h56|7|St. John's Park|An tOspidéal
Kildimo-Pallaskenry|BWpWW|f48h60|7||CLG Pailís Chaonraí
Killeedy|BWhWB|h48|7|Páirc Íde Naofa|Cill Íde
Kilmallock|GWpWG|f43h68|7|FitzGerald Park|Cill Mocheallóg
Kilteely/Dromkeen|GWpWG|f44|0
Knockaderry|GW/WG|f44h50|7|Knockaderry|Cnoc an Doire
Knockainey|KWpWK|f44h56|7|Ballynalahagh|Cnoc Áine
Knockane|GWpWG|f44|0
Monagea|GYhWG|f44h44|7|Páirc na nGael|Móin na nGé
Monaleen|RWpWR|f53h60|7||Móinalín
Mountcollins|GWpWG|f44|0
Mungret/St Paul's|RWpWR|f50h60|7|Moneteen|Mungairit
Murroe/Boher|BGhWB|h52|7|Harty Park|Maigh Rua
Na Piarsaigh|BNpWB|f50h72|7|Páirc na Piarsaigh
Newcastle West|KWhKK|f62h60|7|Newcastle West|An Caisleán Nua Thiar
Old Christians|KRhKK|f43h50|7||Seán Chríostaithe
Oola|RWpWR|f56|7|Kylenagoneeny|Úbhla
Pallasgreen|BYhWB|f45h50|7|Garranebeg|CLG - Pailís Ghréine
Patrickswell|BYhWB|f44h66|7|Páirc Antóin Ó Briain|Tobar Phádraig
Rathkeale|BWpWB|f50h48|7|Seán Finn Park|Ráth Caola
South Liberties|GYHWG|f44h60|7|Dooley Park|Saor Theas
St Kieran's|GYhWG|f44h50|7|St Kieran's Park|Naomh Ciaráin
St Patrick's|GWpWG|f52h50|7|Rhebogue|CLG Naomh Pádraig
St Senan's|YBpBB|f45h47|7|Páirc Naomh Seanáin|CLG Naomh Seanáin
Staker Wallace|GWpWG|f44|0
Templeglantine|GWpWG|f44|0
Tournafulla|GWpWG|h48|7|Páirc Mhic Chárthaigh|Tuar na Fola`,
  longford: `Abbeylara|WRhRR|f57|7|Oliver Lynch Park|Mainistir Leathrátha
Ardagh Moydow|BYpWB|f44|1|Keenan Park
Ballymahon|BYpWB|f44|1|Leo Casey Park
Ballymore|BYpWB|f44|1|Ballybrien
Carrickedmond|BYpWB|f44|1|Michael Moran Park
Cashel|BYpWB|f44|1|Páirc Chiarán
Clonguish|GWpWG|f55h58|7|Allen Park|Cluain Geis
Colmcille|GRhWG|f56|7|Fr. McGee Park|CLG Colmcille
Dromard|BYpWB|f44|1|Páirc na nGael
Fr. Manning Gaels|BYpWB|f44|1|Monaduff
Grattan Óg|BYpWB|f44|1|Dunbeggan
Kenagh|BYpWB|f44|1|McGann Park
Killoe Young Emmets|WGpGG|f59h49|7|Emmet Park|Emmet Óg
Legan Sarsfields|BYpWB|f44|1|Flood Park
Longford Slashers|SNlNS|f55h58|7|Michael Fay Park|Flipeadóirí Longfoirt
Mostrim|BYpWB|f44h42|1|Devine Park
Mullinalaghta St Columba's|MWhWM|f60|7|The Laurels|Naomh Columba
Rathcline|BYpWB|f44|1|Clonbonny
Sean Connolly's|BYpWB|f44|1|Maguire Park
Shroid Slashers|BYpWB|f44|1|Shroid
St Brigid's, Killashee|BYpWB|f44|1|Killashee
St Mary's, Granard|BYpWB|f44|1|Higginstown
St Munis, Forgney|BYpWB|f44|1|Peter Egan Park
Wolfe Tones|RGHWG|h58|7|Hugh Divine Park|Bhulf Tón`,
  louth: `Annaghminnon Rovers|RWpWR|f45|0|Páirc Annaghminnon
Clan Na Gael|GYsWG|f58|7|Clan na Gael Park
Cooley Kickhams|GYhWG|f58|7|Fr. Mc Evoy Park|Ciceim Cúailgne
Cúchulainn Gaels|YKlKA|f45|7|Páirc Naomh Lorcan|CLG Ghaeil Chúchulainn
Dowdallshill|RGhWG|f59|7|Páirc Naomh Bríd|Mullach an Dúdálaigh
Dreadnots|KRhKK|f58|7|Páirc Dreadnots
Dundalk Gaels|BWhBW|f58|7|Páirc Na nGael|Na Gaeil
Dundalk Young Irelands|GKhKG|f51|7|Páirc Eire Óg|Éire Óg
Geraldines|GWpGG|f58|7|McGeough Park|Na Gearaltaigh
Glen Emmets|GRhWR|f51|7|Páirc Cusack|Emmití an Ghleanna
Glyde Rangers|BSpNN|f51|7|Páirc Ui Taibh|Raonairi Gluide
Hunterstown Rovers|RWpWR|f51|7|Páirc Baile Fiach|Ragaire Baile Fiach
John Mitchels|WRpWW|f45|3|Páirc Seán Mistéal|Seán Mistéal CLG
Kilkerley Emmets|YBpBB|f51|7|Páirc Chill Choirle|Emmití Chill Choirle
Knockbridge|RWpRR|h56|7|Páirc an Chuinnigh|Droichead an Chnoic
Lann Léire|BWpBB|f58|7|Páirc Uí Mhuirí
Mattock Rangers|RKpKR|f51h49|7|Páirc Maiteoige|Raonaithe Máiteoige
Na Piarsaigh|AKsKK|f48h42|7|Páirc An tAthair Uí Dhubhthaigh|Na Piarsaigh na gCreagacha Dubha|Na Piaraigh, Dundalk
Naomh Fionnbarra|GYpRG|f45|7|John Markey Park
Naomh Máirtín|BWpWB|f64|7|Pairc Naomh Máirtín
Naomh Malachi|RWhWR-W|f48|7|Páirc Naomh Malachi
Naomh Moninne|AKsKK|h56|7|St Brigid's Park
Newtown Blues|SWpWS|f62|7|Newfoundwell Road|Gormaithe Bhaile Nua
O'Connells|MWpMM|f58|7|The Grove Field|Uí Chonaill CLG
O'Raghallaighs|WGpWW|f51|7|Gaelic Grounds
Oliver Plunketts|MWpWM|f42|7|Páirc Oilibhéar Pluincéad|Oilibhéar Pluincéad CLG
Roche Emmets|BWpWB|f58|7|Páirc De Róiste|Emmití De Róiste
Seán McDermott's|GRpRR|f42|7|Páirc Sean Mac Diarmada|Seán Mac Diarmada CLG
Seán O'Mahony's|GYhWG|f52|7|Point Road|CLG Seán Ó Mathúna
St Bride's|RWpRR|f58|7|Páirc an Chuinnigh|Naomh Bríd CPG
St Fechin's|GWHWG|f58h60|7|Páirc Naomh Feichín|Naomh Feichín CLG
St Joseph's|WGHGGY|f58|7|Cluskey Park|Naomh Seosamh CLG
St Kevin's|RKpKR|f51|7|Páirc Chaoimhín Naofa|Naomh Caoimhín CLG
St Mary's|BWpBB|f58|7|DEFY Páirc Mhuire|Naomh Muire
St Mochta's|YBpBB|f58|7|Páirc Mochta|Naomh Mochta CPG
St Nicholas|RWlWR|f42|7|Jimmy Pentony Park|Cumann Peil San Nioclás
St Patrick's|GWhGG|f59|7|Páirc Éamon|Naomh Pádraig CLG
Stabannon Parnells|YGlGG|f58|7|Páirc Parnel Tigh Beannáin|Parnell Tigh Beannáin
Westerns|GYhWG|f42|7|Páirc Na hIartharaigh|Na hIartharaigh CLG
Wolfe Tones Drogheda|BYhBB|f51|7|Páirc Bhoilfe Tóin|Bhulf Tón GFC`,
  mayo: `Achill|GWlWG|f47|7|Davitt Park|CLG Acla
Aghamore|WRhRW|f50h42|7|Aghamore Pitch|CLG Achadh Mór
Ardagh|GYpGG|f47|7|Ardagh|CLG Ard Achadh
Ardnaree Sarsfields|GYhWG|f44|7|Sean Duffy Park|CLG Ard na Riagh
Balla|MWpWM|f53|7|P W Nally Park|Balla Álainn
Ballaghaderreen|WGlWW|f61|7|Ballaghaderreen GAA Park
Ballina James Stephens|GRhWR|h49|7|James Stephens Park|Séamus Stíofán
Ballina Stephenites|DRcWD|f64|7|James Stephens Park|Stiofánaigh Béil an Atha
Ballinrobe|MYlWM|f53h40|7|Flanagan Park|CLG Baile an Roba
Ballintubber|RWpWR|f64|7|Ray Prendergast Memorial Park|CLG Báile an Tobair
Ballycastle|KRpWK|f47|2|Tom Langan Park
Ballycroy|GWpWG|f47|7|Ballycroy|CLG Baile Cruaich
Ballyhaunis|RKpKK|f55h58|7|Ballyhaunis GAA Park|CLG Beal atha hAmhnais
Ballyvary|GRpWG|h42|1|Ballyvary
Belmullet|RWlWR|f61h40|7|Belmullet GAA Pitch, Tallagh|Belmullet GAA
Bonniconlon|SNpBB|f48|7|Bonniconlon|CLG Muine Chonnalláin
Breaffy|WBHWB|f62|7|Breaffy|CLG Bréachmhaigh
Burrishoole|WGpWG|f50|7|McGovern Park, Newport
Caiseal Gaels|GRpWG|f47|0
Castlebar Mitchels|RYlWR|f53h53|7|Páirc Josie Munnelly|Na Mistéalaigh
Charlestown Sarsfields|GWpWG|f50|7|Fr. O'Hara Park|CLG Na Sairséalaigh
Cill Chomáin|WKpKK|f47|7|Páirc an Phobail, Cill Chomain|CLG Cill Chomáin
Clare Island|GRpWG|f47|0|Fawnglass, Clare Island
Claremorris|BWpWB|f48h40|7|Claremorris|Clár Chlainne Mhuiris
Crossmolina Deel Rovers|MWpWM|f57|7|St. Tiernan's Park|Crois Uí Mhaoilíona—Fánaithe na Daoile
Davitts|KRpKR|f50|7|Ballindine|CLG Na Daibheidí
Eastern Gaels|YWpWY-B|f47|3|Brickens GAA Pitch|Gael an Oirthir
Garrymore|RWHWR|f48|7|Garrymore GAA Pitch|An Garraí Mór
Hollymount-Carramore|WBpBB|f50|7|Hollymount|CLG Maolla
Inishturk|GRpWG|f47|0|Páirc Na hOileán
Islandeady|GWhKG|f49|7|Islandeady|Oileán Éadaigh
Kilfian|GRlWR|f47|7|Kilfian|CLG Cill Aodháin
Killala|BWpWB|f47|2|Gerry Maheady Memorial Park
Kilmaine|GRpWG|f47|3|Kilmaine
Kilmeena|KWlWK|f55|7|St. Brendan's Sports Park|CLG Cill Mhíodhna
Kilmovee Shamrocks|GYhWG|f47|7|Canon Henry Park|Seamrog Cill Mobhi
Kiltane|BYhWB-Y|f50|7|Bangor Erris|CLG Cill tSéadhna
Kiltimagh|BWpWB|f53|7|Gilmartin Park|CLG Coillte Mach
Knockmore|YBpBB|f64|7|Knockmore|Cnoc Mór
Lacken Sarsfields|GRpWG|f47|0|Lacken
Lahardane McHales|KYlKK|f49|7|Padraig Garrett Memorial Park, Bofeenaun|CLG Lath Ardan Mhic Eíl
Louisburgh|KYlKK|f44h42|7|Louisburgh|CLG Cluain Cearbán
Mayo Gaels|BYpBB|f53|7|Abbey Park|CLG Gael Maigh Eo
Moy Davitts|RWHWR|f50|7|Srath Garbh|Both Chomla Daibheidigh na Muaidhe
Moygownagh|MGpWM|f47|7|Fr Gilroy Memorial Park|CLG Maith Gamhnach
Parke-Keelogues-Crimlin|YKsKK|f50|7|Parke|CLG Pairc
Rossport|GRpWG|f47|0|Rossport Pitch (Defunct)
Shrule-Glencorrib|MGlWM|f47|7|Shrule|Sruthair-Gleann Coirib
Swinford|KRhKK|f48h40|7|Robert McCallion Memorial Park|C.L.G. Beal Atha Na Muice
The Neale|WGpWW|f47|3|Páirc Naomh Feichin, Cunga
Tooreen|BWpWB|h58|7|Adrian Freeman Memorial Park|Club Iománaíochta Tuarín
Tourmakeady|KWlKK|f50|7|Páirc Naomh Muire|CLG Thuar Mhic Éadaigh
Westport|SNpBB|f62h49|7|Naomh Padraig Cathair Na Mairt, Westport|CLG Cathair na Mart`,
  meath: `Ballinabrackey|GYpWG|f58|3
Ballinlough|RWpWR|f51|3
Ballivor|MWpWM|f51|3|Ballivor New Pitch
Bective|WGpWW|f51|3
Blackhall Gaels|BYlKB|f51h52|7|Batterstown|Gaeil Bhláth Gall
Boardsmill|BWpWB|f46|2
Carnaross|MYpWM|f46|2
Castletown|GYpWG|f46|2
Clann na nGael|GYpWG|f51h52|7|Kells Road, Athboy
Clonard|BYpWB|f46|2|St. Finian's Park
Cortown|GYpWG|f46|2
Curraha|GYpWG|f58|3
Donaghmore Ashbourne|GWdWG|f59h45|7|Killegland West|Domhnach Mór—Cill Dhéagláin
Drumbaragh Emmett's|GRpWG|f51|3
Drumconrath|RWpWR|f46|2
Drumree|GYpWG|f46|0
Duleek/Bellewstown|GYhWG|f51|7|Duleek|Damhliag
Dunderry|KWpWK|f51|3
Dunsany|RWpWR|f46|2
Dunshaughlin|KYpKK|f60h42|7|Drumree Road|Domhnach Seachnaill agus Gaeil Ríoga
Eastern Gaels|GYpWG|f46|0|Páirc Réalt Na Mara
Gaeil Colmcille|WRhRG|f58h45|7|Páirc Colmcille
Kilbride|GRpWG|f46|2
Kildalkey|BWpWB|f46h56|7|Fr. Plunket Park|Cill Dealga
Killyon|RGpGR|h52|7||Cill Liadháin
Kilmainham|RKpWR|f51|3
Kilmainhamwood|WBpWW|f46|2
Kilmessan|BW/BB|f46h55|7
Kilskyre|GYpWG|f46|0
Kiltale|MGlWM|h57|7|Páirc na nGael
Longwood|WKdKK|f51h52|7|Longwood|Maigh Dearmhaí
Meath Hill|BWpWB|f51|7||CLG Naomh Bríd
Moylagh|GWpWG|f51|3
Moynalty|RWpWR|f46|2
Moynalvey|MWpWM|f58|7|Dunshaughlin Auto Parts Arena|Magh nAilbhe
Na Fianna|YKpKK|f58h52|7|Baconstown|CLG Na Fianna
Navan O'Mahonys|BWHBB-W|f54h47|7|Paddy O'Brien Park|CLCG Ó Mathúna An Uaimh
Nobber|AKHKK-K|f51|7||CLG An Obair
Oldcastle|BWpWB|f51|7|Millbrook|Sean Chaisleán
Rathkenny|RKpKK|f53|7|Dr. Townsend Park|Ráth Cheannaigh
Rathmoylon|GYpWG|f46|0
Ratoath|BYHBB|f62h55|7|Sean Eiffe Park|C.L.G. Rath Tó
Seneschalstown|BWlWB|f58|7|Fr. Tully Park|Baile Sencaill
Simonstown Gaels|BWpBB|f60|7|Simonstown Batterstown|Gaeil Baile Shíomóin
Skryne|BWpBB|f58|7|Skryne|Scrín
Slane|BWpWB|f46|2
St Brigid's, Ballinacree|GYpWG|f46|0
St Colmcille's|BNpNN-N|f58|7|Páirc Ui Rí|Naomh Colmcille CLG
St Mary's, Donore|GYpWG|f46|0
St Michael's|KRpWK|f51|3
St Patrick's|WGpGG|f51h45|7|Cockhill Road|Naomh Phádraig
St Paul's|RWpWR|f46|2
St Peters Dunboyne|YKhYY|f59h52|7|Rooske Road|Toghroinn Pheadair
St Ultan's|GKpWG|f46|2
St Vincent's, Ardcath|GYpWG|f46|0
Summerhill|BYhBB|f61|7|Square Park|Druim Samhraidh
Syddan|GYpWG|f51|3
Trim|RWpWR|f58h56|7|St. Loman's Park|Ath Troim
Walterstown|KWpKK|f51|7|Oldtown|Baile an Bhailtearaigh
Wolfe Tones|PYpPP|f60h45|7|Kilberry`,
  monaghan: `Aghabog Emmets|WBpWW|f45|0|Páirc Emmet
Aughnamullen Sarsfields|WBpWW|f45|0|Páirc Sháirséil
Ballybay Pearse Brothers|MWpMM|f61|7|Pearse Park|Na Bráithre Piarsaigh
Blackhill Emeralds|WBpWW|f45|0|Páirc na Smaragaidí
Carrickmacross Emmets|YGpGY|f55h55|7|Emmet Park|Carraig Mhachaire Rois
Castleblayney (hurling)|GYhGG|f45h58|7|Concra|Cumann Iomána Baile na Lorgan
Castleblayney Faughs|GYhGG|f55h40|7|St Mary's Park|CLG Fág an Bealach
Clones|WBpWW|f45|0|St Tiernach's Park
Clontibret O'Neills|YWpWY|f62h52|7|Páirc Uí Néill|Uí Néill Chluain Tiobraid
Corduff Gaels|WBpWW|f45|0|Páirc Eoghain Uí Mhearáin
Cremartin Shamrocks|WBpWW|f45|0|Páirc Na Seamróige
Currin Sons of St Patrick|WBpWW|f45|0|Páirc Churraichín
Donaghmoyne Fontenoys|WBpWW|f45|0|Páirc Fontenoy
Doohamlet O'Neills|WBpWW|f45|0|Páirc Uí Néill
Drumhowan|ABhBB|f45|7|Páirc Mhic Eoin|Druim Shamhain
Éire Óg na Mullaí|WBpWW|f45|0|Railway Park
Emyvale|WBpWW|f45|0|Páirc Naomh Oilibhéar Pluincéid
Inniskeen Grattans|GRhWR|f59h58|7|Páirc Mhig Reachtain|CLG Mhig Reachtain
Kileevan Sarsfields|WBpWW|f45|0|Sarsfields Park
Killanny Geraldines|RKpKR|f46|7|Páirc Eanna|Cill Eanna
Latton O'Rahillys|WBpWW|f45|0|Páirc O'Raithile
Magheracloone Mitchells|KWhWK|f51|7|Kevin O'Reilly Park (Old)|Machaire Cluaine
Monaghan Harps|WBpWW|f45|0|Gavan Duffy Park
Oram Sarsfields|WBpWW|f45|0|Páirc Pádraig
Rockcorry|WBpWW|f45|0|Páirc Muire
Scotstown|BWpWB|f65|7|Páirc Muire|An Bhoth
Sean Mac Diarmada|WBpWW|f45|0|Sean Mac Diarmada Park
Toome St Victors|WBpWW|f45|0|St. Victors Park
Truagh Gaels|RKcRK|f59h54|7|St Mellans Park|Gaeil Triúcha CLG
Tyholland St Patricks|WBpWW|f45|0|Páirc Naomh Pádraig`,
  offaly: `Ballinagar|SBdWB|f45|7|Ballinagar GAA grounds|Béal Átha na gCarr CLG
Ballinamere|YGHWG|h61|7|Ballykilmurry|Baile na Maor
Ballycommon|GWpWG|f45|0
Ballycumber|GWpWG|f45|0
Ballyfore|GWpWG|f45|0
Ballyskenagh|RKpKR|f45h45|7||Baile Sceannach
Belmont|GWpWG|h58|3
Birr|GRhWG|f44h61|7|St. Brendan's Park|Biorra
Bracknagh|GWpWG|f45|0
Brosna Gaels|WYhKY-B|h45|7||Gaeil na Brosnaí
Cappincur|GWpWG|f45|0
Carrig & Riverstown|BWpWB|h53|7|Páirc na Carraige|An Charraig & Baile Uí Lachnáin
Clara|WKpKK|f54h53|7||An Clárach
Clodiagh Gaels|WSdKK-S|f45h55|7|Clodiagh Gaels GAA Grounds|Gaeil na Clóidí
Clonbullogue|GWpWG|f45|0
Clonmore Harps|GWpWG|f45|0
Coolderry|GWpWG|h63|7|Coolderry|Cúl Doire
Crinkle|GWpWG|f45|0
Daingean|MWpWM|f44|7|Fortyacres
Doon|GWpWG|f45|0
Drumcullen|BR/WB|h58|7|Drumcullen GAA Club|Druim-cuilean
Durrow|GWpWG|f45|0
Edenderry|RWpWR|f54h51|7|Weavers Fields|Éadan Doire
Erin Rovers|GWpWG|f45|0
Ferbane|GWpWG|f59h58|7|Ferbane GAA Grounds|Féar Bán
Gracefield|GWpWG|f45|0
Kilclonfert|GWpWG|f45|0
Kilcormac–Killoughey|GYdWG|f45h64|7|Kilcormac GAA Grounds|Cill Chormaic–Cill Achaidh
Killavilla|GWHWGYW|h45|7|Killavilla|Cill an Bhile
Killeigh|GWpWG|f45|0
Killurin|GWpWG|f45|0
Kinnitty|GWhWG|h58|7|St. Finian's Park|Cionn Eitigh
Lusmagh|RWpRR|h58|7||Lusmhaigh
Raheen|RKhKK|f45|7|Pairc Naomh Mhuire|Ráithín CLG
Rhode|GYhGG|f63|7|Fr. Dowling Park|Ród
Seir Kieran|AKsWA|f45h59|7|Clareen|Ciarán Saighir
Shamrocks|RGdBR|f53h53|7|The Mill Field|Na Seamróga
Shannonbridge|BYhWB|f44|7|Shannonbridge GAA Grounds|Rachra
Shinrone|RWpWR|h60|7|St Mary’s Field|Suí an Róin
St Brigids|GWpWG|f45|0|Croghans
St Rynagh's|BYhWB|h64|7|Cloghan|Naomh Raghnach
Tubber|GWpWG|f45|0
Tullamore|BWpWB|f61h58|7|O'Brien Park|An Tulach Mhór
Walsh Island|GWHGG|f44|7|O'Connor Park|Inis na mBreatnach`,
  roscommon: `Athleague|BWhBB|h58|7|Athleague GAA Pitch|Áth Liag
Ballinameen|YBpWY|f46|0
Boyle|MWpWM|f60h40|7|Abbey Park|CLG Mainistir na Búille
Castlerea St Kevin's|MGhWM-G|f54|7|O'Rourke Park|CLG Naomh Caoimhín Chaisleán Riabhach
Clann na nGael|BYdBB|f50|7|Johnstown
Creggs|YBpWY|f46|0|Creggs GAA Pitch
Éire Óg, Loughglinn|YBpWY|f46|0|James Timothy Park
Elphin|OKlKK|f54h40|7|Orchard Park|Ail Finn
Four Roads|AKhKK|h58|7|Tisrara Community Sports Park|Ceithre Bhóthar
Fuerty|YBpWY|f46|0|Mulhern Park
Kilbride|YBpWY|f46|0
Kilglass Gaels|YBpWY|f46|0
Kilmore|YBpWY|f46|0
Michael Glaveys, Ballinlough|YBpWY|f46|0|Peadar Earley Memorial Park
Oran|GYhWG|h53|7|Rockfield|Uarain
Pádraig Pearses|RWpWR|f65h56|7|Páirc an Phiarsaigh|CLG Padraig Mac Phiarsaigh
Roscommon Gaels|PYhWP|f60h52|7|Dr. Hyde Park|Gaeil Roscomáin
Shannon Gaels|YBpWY|f46|0|Croghan GAA Pitch
St Aidan's, Ballyforan|YBpWY|f46|0|Páirc Naomh Aodain
St Barry's|YBpWY|f46|0|Páirc Naomh Bearraí
St Brigid's|GRlGG|f67|7|Kiltoom|CLG Naomh Bríd
St Croans|YBpWY|f46|0
St Dominic's|WBsWB|f54h53|7|Galey|Naomh Dominic
St Faithleach's|WRhRR|f47|7|Ballyleague|CLG Naomh Faíthleach
St Joseph's, Kilteevan|YBpWY|f46|0
St Michael's|YBpWY|f46|0|Ardcarne Park
St Ronan's|YBpWY|f46|0|Kilronan Park
Strokestown|AKsAA|f60|7|Strokestown GAA Grounds|Béal Átha na mBuillí
Tremane|YBpBB|h53|7|Tremane GAA Grounds|Tromaún
Tulsk Lord Edwards|YBpWY|f46|0
Western Gaels|YBpWY|f46|0|Nash Park, Frenchpark`,
  sligo: `Ballisodare|RWpRR|f39|7|Ballisodare|Baile Easa Dara
Ballymote|WRhRR|f44|7|Brother Walfrid/Corran Park|Baile an Mhóta
Bunninadden|GWpWG|f48|7|Bunninadden Community Park|Bún an Fheadáin
Calry–St Joseph's|BYdBB|f55h42|7|Hazelwood|Calraigh Naomh Iosef
Castleconnor|RWpWR|f48|7|St. Brendan's Park|Caislean Uí Conchubhair
Cloonacool|YBpBB|f42|7|Cloonacool GAA Community Field|Cluain na Cúile
Coolaney/Mullinabreena|WBpBB|f50|7|Nace O'Dowd Park|Cúil Áine
Coolera–Strandhill|RWpWR|f55h42|7|Ransboro Park|Cuil Iorra–Leathrós
Curry|GWpWG|f56|7|Curry|Curraigh
Drumcliffe–Rosses Point|KRhKK|f56|7|Oxfield|Droim Cliabh
Easkey|BYpBB|f50h58|7|Castletown|Iascaigh
Eastern Harps|WGpGG|f51|7|Fr. Kevin Brehony Park|Cláirsigh an Oirthear
Enniscrone/Kilglass|YKdKK|f48|7|Quigabar|Inis Crabhann
Geevagh|BWhBB|f48|7|Geevagh|Ghaobhach
Naomh Eoin|KRhKK|h58|7|Dick Kent Park
Owenmore Gaels|YBhWY|f48|7|Connolly Park|Gaeil na hAbhainn Móire
Shamrock Gaels|MWpWM|f55|7|Shamrock Gaels Park|Gaeil na Seamróige
St Farnan's|WBhWB|f55|7|St. Farnan's Park, Templeboy|Naomh Fearnain
St John's|SNdBS-B|f48|7|Stenson Park|Naomh Eoin
St Mary's|RKdKK|f59h40|7|Dick Kent Park|Naomh Mhuire
St Michael's|GWpWG|f42|7|Ballintogher|Naomh Michéal
St Molaise Gaels|GWpWG|f58h55|7|Monsignor Hynes Park|Gaeil Naomh Molaise
St Patrick's|GRhWG|f48|7|Seamie Donegan Memorial Park|Naomh Padraig
Tourlestrane|GYhWG|f61h55|7|Tourlestrane|Tuair Liostreain
Tubbercurry|KWpKK|f57h49|7|Kilcoyne Park|Tobar an Choire`,
  tipperary: `Aherlow|GYpWG|f55h50|7|Lisvernane|Eatharlach
Ardfinnan|MWpWM|f55h46|7|Ardfinnan GAA ground|Árdfhionáin
Arravale Rovers|AKHKK|f56h50|7|Sean Treacy Park|Fánaithe Gleann Árann
Ballina|BWpWB|f54h55|7|Ballina|Béal an Átha
Ballinahinch|BYpWB|f44|0
Ballingarry|MWpWM|f42h53|7|O'Sullivan Park|Baile an Gharraí
Ballybacon–Grange|GYhGG|f44h46|7|Goatenbridge|Baile Bhéacáin–An Ghráinseach
Ballylooby–Castlegrace|BYpWB|f44h47|7|Kilroe|Béal Átha Lúbaigh–Caisleán an Ghrásaigh
Boherlahan–Dualla|BY/WB|f54h55|7|Boherlahan|An Bóthar Leathan–Dumha Aille
Borrisokane|GWpWG|f42h50|7|Páirc Gairnéir
Borris–Ileigh|MWpWM|f42h60|7|Bishop Quinlan Park|CLG Buíreas Uí Luíoch
Burgess|GYHWG|f44h55|7|Kilcolman|Buirghéas
Cahir|WGpWG|f55h47|7|Cahir GAA Pitch|CLG na Cathrach
Cappawhite|WBpBB|f42h48|7|Cappawhite GAA Grounds|Cheapach Na Baoiteach
Carrick Davins|RWpWR|f44h46|7|Páirc Daibhín
Carrick Swans|KWlWK|f51h60|7|Davin Memorial Pk|Ealaí na Carraige
Cashel King Cormacs|RGlWR|f54h60|7|Leahy Park|Caiseal Rí Cormaic
Clerihan|GK/GG|f44h46|7|Clerihan Community Field|Baile Uí Chléireacháin
Clonakenny|KYhWK|f44h55|7||CLG Chluain Uí Chionaoith
Clonmel Commercials|GYhWG|f64|7|Clonmel GAA Grounds|Na Tráchtalaí Cluain Meala
Clonmel Óg|YBdWY|f44h47|7|Ned Hall Park
Clonoulty–Rossmore|GYhWG|h60|7|Clonoulty|Cluain Ultaigh–Ros Mór
Drom-Inch|GWpWG|f54h60|7|The Ragg|An Drom agus An Inse
Durlas Óg|RWpWR|h46|7|Páirc na nÓg
Éire Óg Annacarty|BWpBB|f55h55|7|Eire Og GAA Grounds|Éire Óg Áth na Cairte
Emly|KYhKK|f42h46|7|St. Ailbe's Park|Imleach
Fethard|BWpWB|f54|7|Barracks Field|Fiodh-Ard
Fr. Sheehys|YBhWY-B|f42h48|7|Fr Sheehy Park, Clogheen
Galtee Rovers|RWpWR|f56h47|7|Canon Hayes Park|Fánaithe na nGailte
Golden–Kilfeacle|GWpWG|f54h46|7|Golden|An Gabhailín–Cill Fiachaill
Gortnahoe–Glengoole|RWpRR|f42h55|7|Gortnahoe|CLG Gort na hUamha–Gleann an Ghuail
Grangemockler|GWpWG|f54h47|7|Michael Hogan community sportsfield|Gráinseach Mhóicléir
Holycross–Ballycahill|GWpWG|f42h60|7|St. Michael's GAA Park|Mainistir na Croise Naofa–Bealach Achaille
Inane Rovers|GYhGG|f42h46|7||CPG Fániathe Eidhneáin
JK Brackens|KWdKK-W|f57h60|7|Páirc Shíleáin|SC Breacháin
Kiladangan|BYhWB|h62|7|Puckane|Cill An Daingin
Killea|RWpWR|h46|3|Tommy Treacy Park
Killenaule|RYpWR|f55h60|7|James Simpson Memorial Stadium|Cill Náile
Kilruane MacDonagh's|WK/KK|f42h61|7|MacDonagh Park|Cill Ruain Mhic Dhonnchadhaí
Kilsheelan–Kilcash|BYhWB|f54h46|7|Kilsheelan-Kilcash|Cill Síoláin–Cill Cais
Knock|BYpWB|f44|0
Knockavilla–Donaskeigh Kickhams|YKhWK-K|f54h55|7|Páirc Ciocaim, Dundrum|Cnoc an Bhile–Ciceamaigh Dhún na Sciach
Knockshegowna|BYpWB|f44|0|Ballingarry GAA Field
Lattin-Cullen|BYpWB|f44|0|Hannon GAA Park
Lorrha–Dorrha|BWpWB|f44h60|7|St Ruadhan's Park|Lothra agus Doire
Loughmore–Castleiney|GRhWR|f59h60|7|Páirc O Riain|Luchma–Caisleán Laighnigh
Marlfield|GRhWR|h46|7|Marlfield GAA Ground
Moneygall|KRpWK|f42h55|7|St. Flannan's Park|Muine Gall
Moycarkey–Borris|RYhWR-Y|f54h60|7|Littleton|Magh Coirce–Buirgheas
Moyle Rovers|SBpBB|f57h47|7|Monroe|Fanaithe na Maoilig
Moyne–Templetuohy|GYhWG|f54h60|7|Templetuohy GAA Pitch
Mullinahone|GRhWR|f44h60|7|Mullinahone|Muileann na hUamhan
Nenagh Éire Óg|SNpBB|f42h61|7|MacDonagh Park|Éire Óg An tAonach
Newcastle|KYhKK|f44h46|7|Páirc O hAilleanain
Newport|PYpWP-M|f42h55|3|Lacken Park|An Port Nua
Portroe|GYhWG|f44h48|7|Portroe|An Port Rua
Rockwell Rovers|BWpWB|f54h47|7|Páirc na nGael|Fánaithe Charn Tobair
Roscrea|RWpWR|h60|7|St. Cronan's Park|Ros Cré
Rosegreen|BYpWB|f44|0
Seán Treacy's|BYhWB|f44h55|7|Kilcommon|Cumann Sheáin Uí Threasaigh
Shannon Rovers|WRhKR|f44h48|7|Ballinderry Sports Field|Fánaithe na Sionainne
Silvermines|BWhWB|f42h60|7|Dolla|CLG Béal Átha Gabhann
Skeheenarinky|ABpBA|f44h44|7
Solohead|GRhWR|f42h48|7|Solohead|Sulchóid
St Martin's|BYpWB|f44|0
St Mary's|BWhWB|h60|7|Clonmel Sportsfield|Naomh Mhuire Cluain Meala
St Patrick's|KYhKK|f44h47|7|Anner Park|Naomh Pádraig
Templederry Kenyons|GWpWG|f44h60|7|Fr. Kenyon Park|Teampeall Doire
Thurles Gaels|GYpWG|f44h46|7|Kickham Park|Gaeil Durlas Éile
Thurles Sarsfields|BWpBB|f42h65|7|Semple Stadium Pitch|Na Sáirséalaigh Dhurlais Éile
Toomevara|GYpWG|h61|7|St. Michael's Park|Tuaim Uí Mheára
Upperchurch–Drombane|AKsWA|f54h60|7|Drombane|Teampall Uachtarach–An Drom Bán`,
  tyrone: `Aghaloo O'Neills|RKlWK|f45|7|Aghaloo GAA Grounds|Achadh Lú Uí Néill
Aghyaran St Davog's|GYhWG|f46|6|Michael Dolan Park|Achadh Uí Aráin Naoimh Dabhóige
Ardboe O'Donovan Rossa|OBdBB-B|f55|7|Michael Coney Park|Ard Bó Uí Dhonnabhain Rosa
Augher St Macartan's|YKdKK|f51|7|Fr. Patrick Hackett Park|An Eochair Naomh Mhic Artáin
Beragh Red Knights|RWpRR|f45|7|St. Mary's Park|Bearach an Chraobh Rua
Brackaville Owen Roes|RWpWR|f42|7|Patrick O'Brien Park|Breac an Bhile Eoghain Rua
Brockagh Robert Emmet's|WRpWW|f46|0|Fr. McGeough Park
Cappagh Gaels|WRpWW|f46|0|Ballinamullan
Carrickmore St Colmcille's|WGHGGYG|f59|7|Páirc Naomh Colm Cille|An Charraig Mhór Naomh Colmcille
Castlederg St Eugene's|RKpKK|f46|7|Marius McHugh Park|Caisleán na Deirge Naoimh Eoghain CLG
Clann na nGael|YGpGG|f46|7|O'Connell Park
Clogher Éire Óg|MWpWM|f42|7|St. Patrick's Park|An Clochar Éire Óg
Clonoe O'Rahilly's|WKpKK|f55|7|O'Rahilly Park|Cluain Eo Uí Raithile
Coalisland Na Fianna|BWpWB|f60|7|Fr. Peter Campbell Park|Na Fianna
Coalisland/Clonoe Naomh Colmcille|WRpWW|f46|0|Páirc Chlochóg
Cookstown Fr. Rock's|NWpWN|f45|3|Paddy Cullen Park
Derrylaughan Kevin Barrys|GWpGG|f48|7|Páirc Dhoire Locháin|Doire Locháin Chaoimhín de Barra
Derrytresk Fir An Chnoic|BWhWB|f42|7|Derrytresk GAA Grounds|Doire Treasc Fir an Chnoic
Donaghmore St Patrick's|BYpWB|f46h42|3|Fr. Éamonn Devlin Park|Domhnach Mór Naomh Pádraig CLG
Dregish Pearse Óg|MGdWM|f46|7|Dregish GAA grounds|Deargais Phiarais Óig
Dromore St Dympna's|BWpWB|f59|7|Gardrum Park|An Droim Mhór Naoimh Damhnata
Drumquin Wolfe Tones|WRpRR|f46|7|McGirr Park|Droim Caoin Uilf Tón
Drumragh Sarsfields|WGpGG|f45|7|Clanabogan|Droim Ratha Na Sarseíl
Dungannon Thomas Clarkes|GAlGG|f59|7|O'Neill Park|Dún Geanainn Thomáis Uí Cleirigh
Edendork St Malachy's|GYHWG|f51h42|7|Edendork GAA Grounds|Éadán na dTorc Naomh Maoileachlainn
Eglish St Patrick's|KWlKK|f46|7|Fr. Connolly Park|An Eaglais Naomh Pádraig
Éire Óg Carrickmore|AKsKK|h58|7|Páirc Éire Óg|Éire Óg An Charraig Mhór
Eoghan Ruadh, Dungannon|WRpRR|h58|7|The Playing Fields|Eoghan Ruadh
Errigal Ciarán|WBhBY-B|f70|7|Cardinal MacRory Park|Aireagal Chiaráin
Eskra Emmetts|WKdKK|f45|7|Emmet Park|An Eascair Cumann Eiméid
Fintona Pearses|GWdWG-W|f47h42|7|St. Laurence's Park|Fionntamhnach Na Piarsaigh CLG
Galbally Pearses|BWpWB|f53|7|Pearse Park|Piarsaigh An Ghallbhaile
Glenelly St Joseph's|SNpWS-Q|f46|3|Glenelly GAA Grounds, Plumbridge|Gleann Eallaigh Naoimh Seosaimh
Gortin St Patrick's|BYhBB|f51|7|Gortin GAA Grounds|Naomh Pádraig
Kildress Wolfe Tones|WGHGGYG|f45|7|Peter Tierney Park|CLG Uilf Tóin Chill Dreasa
Killeeshil St Mary's|GWHWG|f47|7|St. Mary's Park|Cill Íseal Naoimh Mhuire
Killyclogher St Mary's|NShNN|f60h50|7|Ballinamullan|Coill an Chlochair Naoimh Muire
Killyman St Mary's|YBlBB|f48|7|St. Mary's Park|Cill na mBán Naoimh Muire C.L.G
Leckpatrick Owen Roe's|WRpWW|f46|0|Páirc an Ghleanna
Loughmacrory St Teresa's|YKdYY|f46|7|Páirc an Locha|Naomh Treasa Loch Mhic Ruairí
Moortown St Malachy's|RWHRR|f51h42|7|P.T. Tobin Memorial Park|Baile na Móna Naomh Maoileachlainn
Moy Tír Na nÓg|BSpNB|f53|7|Páirc Thír na nÓg|An Mhaigh Tír na nÓg
Newtownstewart St Eugene's|GYdWG|f45|7|Páirc Naomh Eoghan|An Baile Nua Naoimh Eoghain
Omagh St Enda's|WKpWW|f47h58|7|Healy Park|Naoimh Éanna An Ómaigh
Pomeroy Plunketts|KYsKK|f53|7|Plunkett Park|Na Pluinceidí
Rock St Patrick's|GKlKK|f45|7|Páirc Naomh Pádraig|An Charraig Naomh Pádraig
St Patrick's, Greencastle|GWhGG|f42|7|Greencastle GAA Grounds|Naomh Pádraig
Stewartstown Harps|WRhRW|f47|7|Mullaghmoyle|An Chraobh na Cláirseacha
Strabane Shamrocks|WRpWW|f46|0|Sigerson Park
Strabane Sigersons|SNpWS-N|f48h42|3|Sigerson Park|An Srath Bán Mhic Sioghair
Tattyreagh St Patrick's|RKpKK|f51|7|Darcy Park|Naomh Pádraig
Trillick St Macartan's|RWpRR|f62h42|7|Donnelly Park|CLG Naomh Mhic Artain
Urney St Columba's|GWhYY|f48|7|Cutt Park|Naomh Columba`,
  waterford: `Abbeyside–Ballinacourty|ABHWBO|f43h46|7|Clash|Dún na Mainistreach–Baile na Cúirte CLCG
Affane Cappoquin|RKpKK|f41h55|7|Cappoquin Sportsfield|Áth Meadhon Ceapach Choinn CLG
Ardmore|BWpWB|f41h51|7|Ardmore|Ard Mór
Ballinameela|BWcWB|f48h51|7|Cappagh|Baile na Miolach
Ballyduff Lower|RWhWR|f43h53|7|Tom Cheasty Park|Baile Uí Dhuibh
Ballyduff Upper|RWpWR|f43h51|7|Ballyduff Community Field|Baile Ui Dhuibh CLCG
Ballygunner|KRHKK|h71|7|James McGinn Park|Baile Mhic Gonair
Ballysaggart|SNHNNB|f43h53|7|The Scrloim|Baile na Saggart
Brickey Rangers|AKsAA|f43h58|7|Bushy Park|Rodaithe na Brice
Bunmahon|WBpWW|f43|0
Butlerstown|WBpWW|f43|0
Clashmore–Kinsalebeg|RGhWR|f43h55|7|Ballyheeney|CLG An Chlais Mhór–Cionn tSáile Beag
Clonea|GRhWR|f48h58|7|John Curry Park|Rath Ó gCormac CLG
Colligan–Emmets|KYHKKA|f43h51|7|Pairc Chuileagáin|An Coilligeán
De La Salle|WRhWR|f48h60|7|Cleaboy Road|De La Salle CLCG
Dungarvan|SBpWS|f46h58|7|Páirc Dungarbhain|Dún Garbháin CLCG
Dunhill|RYhKK|f41h58|7|Páirc Ui Bhriain|Dún Aill CLG
Erin's Own|YBsWB|f41h51|7|Poleberry Park|Rogha Éireann
Fenor|WGpWW|f43h42|7|William Flynn Park|Fionnúir CLG
Ferrybank|GWpWG|f41h58|7||Pórt Mór CLG
Gaultier|GYhWG|f46|7|Dunmore East to Waterford Road|Gaíll Tír CLG
Geraldines|WBpWW|f43|0
John Mitchels|RGlWG|f43|7|Kilnagrange|Seán Mistéil CLG
Kilgobnet|WBpWW|f43|0|Kilgobinet GAA Pitch
Kill|WBpWW|f43|0
Kilmacthomas|WBpWW|f43|0
Kilrossanty|GYhWG|f48h53|7|Pairc Naomh Bríd|Cill Rosanta
Lismore|KYHWY-Y|f41h58|7|Castle Grounds|Lios Mór
Melleray/Glen Rovers|WBpWW|f43|0
Modeligo|GWpGG|f48h51|7
Mount Sion|BWhWB|f43h59|7|Marian Park|Cnoc Sion
Naomh Pól|WBpWW|f43|0|Páirc Reinhardt
Newtown/Ballydurn|BWhWB|f41h45|7|Ballydurn|Baill Nua
Old Parish|WBpWW|f43|0
Passage|RWpWR|h59|7||An Pasáiste
Portlaw|BYhWB|f48h53|7|Pairc de Hindenburg|Port Lách CLG
Rathgormack|WBpWW|f43|0|Curry Park
Rinn Ó gCuanach|BYhWB|f43h51|7|Páirc Uí Shíocháin
Roanmore|SWpWS|f50h59|7|Páirc Ui Mhurchu|Ruánmhór CLCG
Shamrocks|GWpWG|f43h53|7|JFK Park|Na Seamróga
Sliabh gCua–St Mary's|YMpWM|f43h51|7||Sliabh gCua–Naomh Mhuire C.L.G.
St Molleran's|MWdWM|f48h58|7||Naomh Maoilearáin
St Saviour's|WKhKK|f48h46|7||Naomh Slánaitheoir CLG
Stradbally|RWpWR|f50h46|7||Sráid Bhaile CLG
Tallow|BYhBB|f41h59|7|Páirc Eamonn De Paor|CLG Tulach an Iarainn
The Nire–Fourmilewater|YBpBB|f43h58|7|Millfield|An Uidhir—Caisleán Cuanach
Tourin–Ballinwillin|RWsWR|f43h46|7|Former Community Field (Historical)|Tourín
Tramore|WBpWB|f48h53|7|Michael Mac Craith|Sráid Bhaile CLG`,
  westmeath: `Athlone|SWHBSB|f47h44|7|Páirc Chiarán|Cumann Lúthchleas Gael Baile Atha Luain
Ballinagore|MWpWM|f47|7|Páirc an Bhodhráin|Cumann lúthchleas Gael Beal Atha na nGabhar
Ballycomoyle|MWpWM|f45|0
Ballymore|GYhGG|f45|7|Ballymore|Baile Mór
Ballynacargy|MWpWM|f45|0|Moynihan Park
Brownstown|BWpWB|h44|7|Fr Reilly Memorial Park|Baile an Bhrúnaigh
Bunbrosna|MWpWM|f45|0
Castledaly|MWpWM|f45|0
Castlepollard|BYhWB|h56|7|Castlepollard|Baile na gCros
Castletown Finea Coole Whitehall|MWpWM|f45|0|Castletown
Castletown Geoghegan|AKsKA|h61|7|Páirc Mhic Eochagain|Baile Chaisleáin Mhic Eochagáin
Caulry|MWpWM|f45|0
Clonkill|GYpWG|h60|7||Cluainn Cille
Coralstown/Kinnegad|MWpWM|f45|0
Crookedwood|MWpWM|f45|0
Cullion|MWpWM|h53|7||An Chuilin
Delvin|MWpWM|f45|0
Fr. Dalton's|GYdGG|f45h56|7|Fr Dalton Park|An tAthair Daltúin
Garrycastle|GRcWG|f59|7|Garrycastle|Caisleán an Gharraí
Kilbeggan Shamrocks|MWpWM|f45|0
Killucan|MWpWM|f45|0
Lough Lene Gaels|YPlWP|h56|7||Gaeil Loch Léinn
Loughnavalley|MWpWM|f45|0
Maryland|BWpWB|f47|7|Fr. Brady Memorial Park|Cluain Mhuire CLG
Milltown|MWpWM|f45|0
Milltownpass|KWhKK|f45|6|Milltownpass|Bealach Bhaile an Mhuileann
Moate All Whites|MWpWM|f45|0
Mullingar Shamrocks|GWhKG|f58|7|Mullingar|An Muileann gCearr
Multyfarnham|MWpWM|f45|7|Gaine Park|Muilte Fearranáin
Raharney|BWhWB|h61|7|Joristown|Rath Áirne
Ringtown|GAsWG|h53|7|Milltown|Baile na Rinne
Rosemount|MWpWM|f45|0
Shandonagh|MWpWM|f45|0
Southern Gaels|MWpWM|f45|0|Páirc Chiarán
St Brigid's|YWdWY|h49|7|Dalystown|Naomh Bríd
St Joseph's|MWpWM|f45|0
St Loman's|BWpBB|f64h44|7|Dovida Lakepoint Park|Naomh Lomáin
St Mary's Rochfortbridge|GWpWG|f52|7|Fr. Eamon O'Brien Park|Naomh Mhuire
St Oliver Plunkett's|WGhWW|h56|7|Mullingar|Oilibhéar Pluincéad Naofa
St Paul's|MWpWM|f45|0
Tang|MWpWM|f45|0|Joe Fox Park
The Downs|KAsKK|f59|7|Greatdown|CLG Na Dúnta
Tubberclair|MWpWM|f45|0
Turin|MWpWM|h44|1|McCabe Park
Tyrrellspass|SBpBS|f58|7|Tyrrellspass|Bealach an Tirialaigh`,
  wexford: `Askamore-Kilrush|PYpWP|f44|0
Ballygarrett-Réalt na Mara|KYpKK|f44h49|7|Ballygarrett|Baile Ghearóid-Réalt na Mara
Ballyhogue|PYpWP|f44|0
Bannow Ballymitty|PYpWP|f44|0
Buffers Alley|GYpWG|f44h58|7|Buffers Alley GAA Grounds|Scabhat na mBodach
Castletown Liam Mellows|MWpWM|f60h49|7|Coolgreany Community Field|Baile an Chaisleáin Liam Ó Maoilíosa
Clonard|PYpWP|f44|0
Clonee|PYpWP|f44|0
Clongeen|GYhGG|f44h49|7|Fr Wheeler Memorial Park|Cluain Chaoin
Cloughbawn|GWpWG|f44h59|7||Cloch Bán
Craanford Fr O'Regan's|BWpBB|h51|7|Craanford Community Field|Áth an Chorráin an tAthair Ó Riagáin
Crossabeg–Ballymurn|WGpGG|f44h58|7
Davidstown-Courtnacuddy|PYpWP|f44|0
Duffry Rovers|GWpWGY|f44h49|3||Fannaire na Dubh Tíre
Faythe Harriers|PYpWP-M|f44h58|3|Páirc Charman|Madraí Giorria Fhaiche
Ferns St Aidan's|RWHWR-W|f44h60|7|Ferns|Naomh Aodán Fearna
Fethard St Mogues|RWpWR|f53h51|3|Ramstown|Naomh Mhaodhóig Fiodh Árd
Geraldine O'Hanrahans|BYpBB|f44h49|7|O'Kennedy Park|Gearaltaigh Uí Annracháin
Glynn–Barntown|BGhBG|f53h58|7||An Gleann–Baile Bearna
Gusserane O'Rahilly's|BYhBB|f58h51|7|Tom Somers Park
Halfway House Bunclody|GYpWG|f44h48|7|Church Road|Tigh Leath Slí
Horeswood|RYpWR|f53h51|7|Ballyfarnogue|Coill de hÓra
Kilanerin–Ballyfad|WRhRR|f56h46|7|Borleagh|Coill an Iarainn–Baile Fada
Kilmore|PYpWP|f44|0
Marshalstown Castledockrell|PYpWP|f44|0
Monageer-Boolavogue|PYpWP|f44|0
Naomh Éanna|GWpWY|f44h61|7|Páirc Uí Shíocháin
Oulart–The Ballagh|RKpKK|h61|7|Oulart|Abhallort–An Bealach
Our Lady's Island|PYpWP|f44|0
Oylegate–Glenbrien|BWpBB|f44h59|7|Oylegate Glenbrien GAA Grounds|Bearna na hAille-Gleann Bhriain
Rapparees Starlights|RYpWR|f58h60|7|Bellefield|Ropairí na Réaltsoilse
Rathgarogue-Cushinstown|PYpWP|f44|0
Rathnure|KYHWKA|h58|7|Nicky Rackard Park|Ráth an Iúir
Sarsfields|PYpWP|f44|0|Garman Park
Shamrocks, Enniscorthy|PYpWP|f44|0
Shelmaliers|AKsWA|f60h60|7|Hollymount|Síol Maoluír
St Abban's, Adamstown|PYpWP|f44|0
St Anne's|SNdBB|f53h60|7|Y35 AD70|Cumann Naomh Áine
St Brigid's, Blackwater|PYpWP|f44|0
St Fintans|PYpWP|f44|0
St James', Ramsgrange|PYpWP|f44|0
St John's Volunteers|PYpWP|f44|0
St Joseph's|PYpWP|f44|0
St Martin's|MWpWM|f54h63|7|Piercestown|Naomh Máirtín
St Mary's Rosslare|BYhWY|f44h58|7|Paddy Roche Centre, Tagoat|Naomh Mhuire Rosláir
St Mary's, Maudlintown|PYpWP|f44|0
St Patrick's, Camolin|PYpWP|f44|0
Taghmon/Camross|PYpWP|f44|0
Tara Rocks|BYpBB|h51|7|Ballytegan|Carraig Teabhra`,
  wicklow: `An Tóchar|BShBB|f42|7|Togher More
Annacurra|BYpWB|f44|0
Arklow Geraldines Ballymoney|BYpWB|f44|0|Ballymoney Pitch
Arklow Rock Parnells|WG/WG|h52|7|Parnell Park|Carraig Pharnell Inbhear Mór
Ashford|BYpWB|f44|0
Aughrim|BYpWB|f44|0
Avoca|BYpWB|f44|0
Avondale|GWhWG|f42h52|7|Avondale GAA Field|Abhainn Dála
Ballinacor|BYpWB|f44|0
Ballymanus|BYpWB|f44|0
Baltinglass|WGpGG|f58h40|7|Newtownsaunders|Bealach Chonglais
Barndarrig|BWhWB|f44h52|7|Barndarrig|Bearna Dearg
Blessington|WBHWB-B|f58h42|7|Blessington GAA Ground|Cros Baile Coimín
Bray Emmets|NGhWG|f42h58|7|Old Connaught Avenue|Emmet Bhré
Carnew Emmets|BYhBB|f42h58|7||Emmets Carn an Bhua
Coolboy|BYpWB|f44|0|Coolboy Community Field
Coolkenno|BYpWB|f44|0
Donard Glen|BYpWB|f44|0
Dunlavin|BYpWB|f44|0
Éire Óg Greystones|BWdWB|f44h52|7
Enniskerry|BYpWB|f44|0
Fergal Og|BYpWB|f44|0
Glenealy|RWpWR|f44h52|7|The Park|Gleann Fhaídhle
Hollywood|GYdKG|f42|7||Seamróga Cillín Caoimhín
Kilbride|BYpWB|f44|0
Kilcoole|GYhWG|f42h52|7|Kilcoole|Cill Cúil
Kilmacanogue|BYpWB|f44|0
Kiltegan|WRpWR|f51h52|7||Naomh Teagáin
Knockananna|BYpWB|f44|0
Lacken|BYpWB|f44|0
Laragh|BYpWB|f44|0
Newcastle|BYpWB|f44|0
Newtown|KWpWK|f42|7|Ballinahinch|Baile úi gCearnaigh
Rathnew|RGhWR|f57|7||Rathnew GAA
Shillelagh|BYpWB|f44|0
St Patrick's|BWdWB|f59h52|7|Dunbur Road|Naomh Pádraig CLG
Stratford Grangecon|BYpWB|f44|0
Tinahely|RWpWR|f56|7|Páirc Naomh Caoimhín|Tigh na hÉille
Valleymount|BYpWB|f44|0`,
};
