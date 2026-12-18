/* =====================================================================
   UFC MANAGER — BASE DE DADOS (ROSTER)  ·  arquivo editável
   ---------------------------------------------------------------------
   Roster realista: apenas lutadores ATIVOS. Removidos os aposentados
   (lendas e veteranos retirados) e os personagens convidados/fantasia
   (boxers, celebridades, personagens de Fight Night, Bruce Lee, etc.).
   Base: UFC 4 final + 22 CAF (tag "CAF") + 7 do ranking atual (tag "FL").
   Cada lutador aparece UMA vez, na sua divisão principal. Use a aba
   "Lutadores" para adicionar / editar / trocar de divisão / remover.
   O ranking inicial segue UFC_INITIAL_RANK (oficial, 08/dez/2026).

   Formato de cada linha em RAW[divisao]:
     [ nome, rating, popularidade, vitorias, derrotas, empates ]

   rating (0–100): estimado do overall do UFC 4.
       5★ 95–100 | 4.5★ 90–94 | 4★ 85–89 | 3.5★ 80–84 | 3★ 75–79 | <3★ 70–74
   popularidade (0–100): define o tipo de card.
       90–100 superstar | 70–89 estrela | 50–69 sólido | <50 preliminar
   Cartel (v–d–e): APROXIMADO; edite à vontade.
   ===================================================================== */

window.UFC_CONFIG = {
  startDate: "2026-01-01",
  restMonths: 3,
  inactiveAfterMonths: 6,
  inactivePenaltyPerMonth: 1,
  topN: 15,
  p4pSize: 15,
  lossStreakToDrop: 3,
  numberedStart: 300,
  espnStart: 1,
  fightNightStart: 1,
  minFights: 5,
  maxFights: 6,
  p4p: { divPointsMult: 2, ratingMult: 0.5, popMult: 0.3, top5WinBonus: 5, champBonus: 10 },
  // Critérios do ranking (simula o painel de mídia do UFC). Editável.
  ranking: {
    seedChamp:70, seedBase:20, seedStep:3, seedUnranked:15,
    winBase:6, oppChamp:18, oppUnranked:1,
    finish:3, ud:1,
    titleWin:8, titleDef:6,
    streakPer:0.5, streakCap:3,
    lossBase:-5, lossToLower:-4, lossToUnranked:-6, lossToAbove:-2,
    draw:1
  }
};

window.UFC_CHAMPIONS = {
  HW:"Ciryl Gane", LHW:"Carlos Ulberg", MW:"Sean Strickland", WW:"Islam Makhachev",
  LW:"Justin Gaethje", FW:"Alexander Volkanovski", BW:"Petr Yan", FLW:"Joshua Van",
  WSW:"Mackenzie Dern", WFW:"Valentina Shevchenko", WBW:"Amanda Nunes"
};

window.UFC_DIVISIONS = [
  { key:"HW",  name:"Pesos Pesados",  short:"Pesado",      gender:"M" },
  { key:"LHW", name:"Meio-Pesados",   short:"Meio-Pesado", gender:"M" },
  { key:"MW",  name:"Médios",         short:"Médio",       gender:"M" },
  { key:"WW",  name:"Meio-Médios",    short:"Meio-Médio",  gender:"M" },
  { key:"LW",  name:"Leves",          short:"Leve",        gender:"M" },
  { key:"FW",  name:"Penas",          short:"Pena",        gender:"M" },
  { key:"BW",  name:"Galos",          short:"Galo",        gender:"M" },
  { key:"FLW", name:"Moscas",         short:"Mosca",       gender:"M" },
  { key:"WSW", name:"Palha Feminino", short:"Palha F",     gender:"F" },
  { key:"WFW", name:"Mosca Feminino", short:"Mosca F",     gender:"F" },
  { key:"WBW", name:"Galo Feminino",  short:"Galo F",      gender:"F" }
];

// [ nome, rating, popularidade, v, d, e ]  — apenas ativos, sem duplicatas
window.UFC_ROSTER_RAW = {
  HW: [
    ["Ciryl Gane",95,92,13,1,0],["Tom Aspinall",94,88,15,3,0],
    ["Sergei Pavlovich",90,78,18,2,0],["Alexander Volkov",88,75,38,10,0],
    ["Curtis Blaydes",88,72,18,4,0],["Josh Hokit",84,60,8,1,0],
    ["Francis Ngannou",90,88,17,3,0],["Derrick Lewis",84,78,28,11,0],
    ["Andrei Arlovski",80,68,34,21,0],["Tai Tuivasa",80,68,15,7,0],
    ["Jairzinho Rozenstruik",82,65,14,5,0]
  ],
  LHW: [
    ["Carlos Ulberg",90,80,11,1,0],["Alex Pereira",96,95,12,3,0],
    ["Magomed Ankalaev",92,82,19,1,1],["Jiri Prochazka",90,84,30,5,1],
    ["Jan Blachowicz",88,78,29,10,1],["Aleksandar Rakic",87,72,14,4,0],
    ["Johnny Walker",84,70,21,8,0],["Dominick Reyes",85,74,12,4,0],
    ["Anthony Smith",84,70,37,19,0],["Jamahal Hill",86,72,12,2,0],
    ["Khalil Rountree Jr.",84,66,13,5,0],["Paul Craig",80,62,17,6,1],
    ["Volkan Oezdemir",82,64,19,7,0],["Nikita Krylov",82,60,30,9,0],
    ["Ovince Saint Preux",80,58,26,16,0],["Misha Cirkunov",78,52,15,8,0],
    ["Corey Anderson",80,56,16,6,0]
  ],
  MW: [
    ["Sean Strickland",90,84,29,6,0],["Dricus du Plessis",92,84,22,2,0],
    ["Israel Adesanya",94,93,24,4,0],["Robert Whittaker",89,82,26,7,0],
    ["Jared Cannonier",86,72,17,7,0],["Marvin Vettori",86,72,19,7,1],
    ["Paulo Costa",86,76,14,3,0],["Darren Till",82,68,18,4,1],
    ["Kelvin Gastelum",83,70,18,9,0],["Kevin Holland",83,72,26,11,0],
    ["Jack Hermansson",82,64,24,8,0],["Edmen Shahbazyan",80,60,13,4,0],
    ["Brad Tavares",80,58,20,9,0],["Krzysztof Jotko",78,52,24,6,0],
    ["Omari Akhmedov",78,52,21,8,1],["Thiago Santos",82,66,22,11,0],
    ["Bo Nickal",84,70,7,0,0],["Reinier de Ridder",88,72,18,2,0],
    ["Caio Borralho",85,68,17,2,0],["Nassourdine Imavov",86,68,16,4,0],
    ["Brendan Allen",83,64,24,7,0],["Shara Magomedov",84,74,15,1,0]
  ],
  WW: [
    ["Islam Makhachev",96,92,26,1,0],["Jack Della Maddalena",90,82,17,2,0],
    ["Belal Muhammad",88,76,24,3,0],["Shavkat Rakhmonov",90,80,18,0,0],
    ["Kamaru Usman",90,86,20,4,0],["Leon Edwards",89,82,22,4,0],
    ["Colby Covington",87,82,17,4,0],["Gilbert Burns",87,76,22,7,0],
    ["Khamzat Chimaev",93,88,14,0,0],["Stephen Thompson",85,76,17,7,1],
    ["Vicente Luque",85,72,22,9,1],["Sean Brady",86,68,17,1,0],
    ["Michael Morales",86,68,17,0,0],["Ian Machado Garry",87,74,15,1,0],
    ["Carlos Prates",85,72,21,6,0],["Geoff Neal",83,64,15,6,0],
    ["Joaquin Buckley",84,72,21,7,0],["Neil Magny",82,64,29,12,0],
    ["Rafael dos Anjos",84,74,32,15,0],["Kevin Lee",82,66,19,8,0],
    ["Michael Chiesa",81,62,19,6,0],["Tim Means",78,54,32,15,1],
    ["Santiago Ponzinibbio",80,60,30,6,0],["Gunnar Nelson",79,56,17,5,1],
    ["Jake Matthews",78,52,19,6,0],["Li Jingliang",82,64,19,8,0]
  ],
  LW: [
    ["Justin Gaethje",92,88,25,5,0],["Ilia Topuria",94,92,16,0,0],
    ["Arman Tsarukyan",90,80,22,3,0],["Charles Oliveira",91,88,34,10,0],
    ["Max Holloway",91,90,26,7,0],["Dustin Poirier",90,88,30,9,0],
    ["Michael Chandler",86,78,23,9,0],["Beneil Dariush",86,72,22,6,1],
    ["Mateusz Gamrot",86,70,24,3,0],["Rafael Fiziev",85,70,12,3,0],
    ["Paddy Pimblett",84,82,22,3,0],["Mauricio Ruffy",84,68,11,1,0],
    ["Benoit Saint Denis",85,70,13,3,0],["Daniel Hooker",84,68,24,12,0],
    ["Edson Barboza",83,72,24,11,0],["Renato Moicano",83,66,19,6,1],
    ["Bobby Green",82,66,32,15,1],["Alexander Hernandez",81,60,14,6,0],
    ["Clay Guida",78,62,38,23,0],["Jim Miller",78,62,36,18,0],
    ["Marc Diakiese",76,50,16,7,0],["Michael Johnson",78,56,22,18,0],
    ["Conor McGregor",88,97,22,6,0]
  ],
  FW: [
    ["Alexander Volkanovski",93,90,26,4,0],["Movsar Evloev",88,70,18,0,0],
    ["Diego Lopes",87,76,26,6,0],["Jean Silva",85,72,14,2,0],
    ["Lerone Murphy",85,66,15,0,1],["Kevin Vallejos",83,62,14,1,0],
    ["Patricio Pitbull",85,76,36,7,0],["Brian Ortega",85,76,16,4,0],
    ["Yair Rodriguez",85,74,15,5,0],["Calvin Kattar",84,68,23,8,0],
    ["Josh Emmett",82,64,19,4,0],["Dan Ige",82,62,18,7,0],
    ["Sodiq Yusuff",82,62,13,4,0],["Arnold Allen",83,64,20,3,0],
    ["Giga Chikadze",82,62,14,3,0],["Alex Caceres",79,58,21,13,0]
  ],
  BW: [
    ["Petr Yan",91,82,18,5,0],["Merab Dvalishvili",91,82,18,4,0],
    ["Sean O'Malley",88,86,18,2,0],["Song Yadong",86,72,21,7,1],
    ["Cory Sandhagen",87,74,17,4,0],["Umar Nurmagomedov",87,72,18,1,0],
    ["Payton Talbott",82,62,9,1,0],["Marlon Vera",85,74,23,10,1],
    ["Deiveson Figueiredo",86,76,22,4,1],["Aljamain Sterling",86,74,24,4,0],
    ["Pedro Munhoz",81,62,20,8,0],["Rob Font",82,64,20,7,0],
    ["Raul Rosas Jr.",80,64,9,1,0]
  ],
  FLW: [
    ["Joshua Van",88,72,13,2,0],["Alexandre Pantoja",90,80,28,5,0],
    ["Manel Kape",86,68,20,6,0],["Brandon Royval",85,68,16,7,0],
    ["Brandon Moreno",87,78,21,8,2],["Tatsuro Taira",84,64,16,1,0],
    ["Steve Erceg",83,62,12,3,0],["Kyoji Horiguchi",86,74,32,5,0],
    ["Askar Askarov",84,62,14,1,1],["Alex Perez",82,60,25,8,0],
    ["Tim Elliott",77,52,19,12,1]
  ],
  WSW: [
    ["Mackenzie Dern",87,78,14,5,0],["Zhang Weili",92,88,24,3,0],
    ["Tatiana Suarez",87,72,11,0,0],["Rose Namajunas",86,78,13,6,0],
    ["Jessica Andrade",85,76,25,12,0],["Tecia Torres",79,58,13,7,0],
    ["Angela Hill",79,60,26,13,0],["Karolina Kowalkiewicz",78,58,14,8,0],
    ["Cynthia Calvillo",79,58,9,4,1],["Amanda Ribas",81,64,12,4,0],
    ["Amanda Lemos",83,66,14,3,1],["Molly McCann",78,66,13,6,0]
  ],
  WFW: [
    ["Valentina Shevchenko",92,88,23,4,0],["Alexa Grasso",84,74,16,4,1],
    ["Manon Fiorot",86,70,12,1,0],["Erin Blanchfield",84,66,12,2,0],
    ["Lauren Murphy",80,60,16,6,0],["Jennifer Maia",80,60,21,7,1],
    ["Viviane Araujo",80,60,12,5,0],["Taila Santos",81,60,19,3,0],
    ["Maryna Moroz",77,52,11,7,0]
  ],
  WBW: [
    ["Amanda Nunes",95,92,23,5,0],["Julianna Pena",85,76,12,5,0],
    ["Raquel Pennington",83,68,16,8,0],["Holly Holm",84,78,15,6,0],
    ["Irene Aldana",83,68,15,7,0],["Aspen Ladd",82,64,11,4,0],
    ["Ketlen Vieira",82,62,13,4,0],["Cris Cyborg",86,80,26,2,0]
  ]
};

/* =====================================================================
   RANKING INICIAL OFICIAL (UFC, atualizado 08/dez/2026)
   Ordem: índice 0 = CAMPEÃO, depois #1, #2... Only fighters present in
   the roster are listed (current top-15 names absent from the roster are
   skipped). buildInitialState() seeds points so this order is reproduced.
   ===================================================================== */
window.UFC_INITIAL_RANK = {
  HW:  ["Ciryl Gane","Tom Aspinall","Alexander Volkov","Sergei Pavlovich","Josh Hokit","Curtis Blaydes","Derrick Lewis"],
  LHW: ["Carlos Ulberg","Magomed Ankalaev","Jiri Prochazka","Alex Pereira","Khalil Rountree Jr.","Dominick Reyes","Jan Blachowicz","Nikita Krylov"],
  MW:  ["Sean Strickland","Dricus du Plessis","Nassourdine Imavov","Brendan Allen","Caio Borralho","Israel Adesanya","Bo Nickal","Shara Magomedov"],
  WW:  ["Islam Makhachev","Ian Machado Garry","Carlos Prates","Michael Morales","Jack Della Maddalena","Sean Brady","Belal Muhammad","Leon Edwards","Kamaru Usman","Joaquin Buckley"],
  LW:  ["Justin Gaethje","Ilia Topuria","Arman Tsarukyan","Charles Oliveira","Max Holloway","Paddy Pimblett","Benoit Saint Denis","Mauricio Ruffy","Mateusz Gamrot","Rafael Fiziev","Renato Moicano","Daniel Hooker"],
  FW:  ["Alexander Volkanovski","Movsar Evloev","Diego Lopes","Lerone Murphy","Jean Silva","Kevin Vallejos","Arnold Allen","Yair Rodriguez","Patricio Pitbull","Josh Emmett"],
  BW:  ["Petr Yan","Merab Dvalishvili","Sean O'Malley","Song Yadong","Umar Nurmagomedov","Cory Sandhagen","Payton Talbott","Raul Rosas Jr.","Marlon Vera","Deiveson Figueiredo"],
  FLW: ["Joshua Van","Alexandre Pantoja","Manel Kape","Brandon Royval","Tatsuro Taira","Kyoji Horiguchi","Brandon Moreno","Tim Elliott","Steve Erceg"],
  WSW: ["Mackenzie Dern","Zhang Weili","Tatiana Suarez","Amanda Lemos","Jessica Andrade","Amanda Ribas","Angela Hill"],
  WFW: ["Valentina Shevchenko","Alexa Grasso","Manon Fiorot","Erin Blanchfield"],
  WBW: ["Amanda Nunes","Julianna Pena","Raquel Pennington"]
};

// Tag "FL" (Fora da Lista): adicionados do ranking oficial atual.
window.UFC_FL = ["Josh Hokit","Joaquin Buckley","Benoit Saint Denis","Patricio Pitbull","Marlon Vera","Kyoji Horiguchi","Shara Magomedov"];

// Tag "CAF": os 22 lutadores sugeridos para criar.
window.UFC_CAF = ["Carlos Ulberg","Reinier de Ridder","Caio Borralho","Nassourdine Imavov","Brendan Allen","Sean Brady","Michael Morales","Ian Machado Garry","Carlos Prates","Geoff Neal","Mauricio Ruffy","Movsar Evloev","Diego Lopes","Jean Silva","Lerone Murphy","Kevin Vallejos","Umar Nurmagomedov","Payton Talbott","Joshua Van","Manel Kape","Tatsuro Taira","Steve Erceg"];

// Arquétipos de estilo (p/ matchup estilístico no gerador de card).
// striker | grappler | wrestler | pressure | counter. Demais = "balanced".
window.UFC_STYLES = {
  "Islam Makhachev":"grappler","Khamzat Chimaev":"wrestler","Merab Dvalishvili":"wrestler",
  "Umar Nurmagomedov":"grappler","Arman Tsarukyan":"wrestler","Beneil Dariush":"grappler",
  "Mateusz Gamrot":"wrestler","Charles Oliveira":"grappler","Movsar Evloev":"wrestler",
  "Reinier de Ridder":"grappler","Caio Borralho":"grappler","Nassourdine Imavov":"striker",
  "Brendan Allen":"grappler","Bo Nickal":"wrestler","Shara Magomedov":"striker",
  "Sean Strickland":"counter","Dricus du Plessis":"pressure","Israel Adesanya":"counter",
  "Robert Whittaker":"counter","Jared Cannonier":"striker","Marvin Vettori":"pressure",
  "Paulo Costa":"pressure","Kevin Holland":"striker","Alex Pereira":"striker",
  "Magomed Ankalaev":"counter","Jiri Prochazka":"pressure","Jan Blachowicz":"counter",
  "Aleksandar Rakic":"striker","Johnny Walker":"striker","Khalil Rountree Jr.":"striker",
  "Carlos Ulberg":"striker","Tom Aspinall":"striker","Sergei Pavlovich":"striker",
  "Ciryl Gane":"striker","Curtis Blaydes":"wrestler","Alexander Volkov":"striker",
  "Derrick Lewis":"striker","Francis Ngannou":"striker","Josh Hokit":"wrestler",
  "Justin Gaethje":"pressure","Ilia Topuria":"pressure","Max Holloway":"pressure",
  "Dustin Poirier":"pressure","Paddy Pimblett":"grappler","Benoit Saint Denis":"pressure",
  "Mauricio Ruffy":"striker","Rafael Fiziev":"striker","Daniel Hooker":"striker",
  "Conor McGregor":"counter","Diego Lopes":"pressure","Jean Silva":"pressure",
  "Lerone Murphy":"counter","Kevin Vallejos":"pressure","Patricio Pitbull":"pressure",
  "Brian Ortega":"grappler","Yair Rodriguez":"striker","Calvin Kattar":"striker",
  "Josh Emmett":"pressure","Arnold Allen":"counter","Alexander Volkanovski":"pressure",
  "Petr Yan":"counter","Sean O'Malley":"counter","Song Yadong":"striker",
  "Cory Sandhagen":"striker","Payton Talbott":"striker","Marlon Vera":"counter",
  "Deiveson Figueiredo":"pressure","Aljamain Sterling":"wrestler","Raul Rosas Jr.":"grappler",
  "Joshua Van":"pressure","Alexandre Pantoja":"grappler","Manel Kape":"striker",
  "Brandon Royval":"pressure","Brandon Moreno":"pressure","Tatsuro Taira":"grappler",
  "Kyoji Horiguchi":"striker","Steve Erceg":"grappler","Ian Machado Garry":"striker",
  "Carlos Prates":"striker","Michael Morales":"striker","Jack Della Maddalena":"pressure",
  "Sean Brady":"grappler","Belal Muhammad":"wrestler","Leon Edwards":"counter",
  "Kamaru Usman":"wrestler","Colby Covington":"wrestler","Gilbert Burns":"grappler",
  "Joaquin Buckley":"striker","Geoff Neal":"striker","Shavkat Rakhmonov":"pressure",
  "Vicente Luque":"pressure","Stephen Thompson":"counter","Rafael dos Anjos":"pressure",
  "Zhang Weili":"pressure","Mackenzie Dern":"grappler","Tatiana Suarez":"wrestler",
  "Rose Namajunas":"counter","Valentina Shevchenko":"counter","Alexa Grasso":"counter",
  "Manon Fiorot":"striker","Erin Blanchfield":"grappler","Amanda Nunes":"pressure",
  "Julianna Pena":"pressure","Raquel Pennington":"pressure","Holly Holm":"counter",
  "Cris Cyborg":"pressure","Jessica Andrade":"pressure","Amanda Lemos":"striker",
  "Amanda Ribas":"grappler","Molly McCann":"pressure"
};

// Personalidade (p/ interações e provocações). trash | peace | reactive.
// trash = provoca sempre; peace = evita confusão, responde no octógono;
// reactive = responde na mesma medida quando provocado. Demais = "peace".
window.UFC_PERSONALITY = {
  "Conor McGregor":"trash","Sean Strickland":"trash","Colby Covington":"trash",
  "Sean O'Malley":"trash","Israel Adesanya":"trash","Dricus du Plessis":"trash",
  "Ilia Topuria":"trash","Paddy Pimblett":"trash","Joaquin Buckley":"trash",
  "Derrick Lewis":"trash","Tai Tuivasa":"trash","Merab Dvalishvili":"trash",
  "Jamahal Hill":"trash","Anthony Smith":"trash","Kevin Holland":"trash",
  "Shara Magomedov":"trash","Jean Silva":"trash","Manel Kape":"trash",
  "Aljamain Sterling":"trash","Payton Talbott":"trash","Johnny Walker":"trash",
  "Josh Hokit":"trash","Kevin Vallejos":"trash",
  "Justin Gaethje":"reactive","Dustin Poirier":"reactive","Michael Chandler":"reactive",
  "Arman Tsarukyan":"reactive","Khamzat Chimaev":"reactive","Kamaru Usman":"reactive",
  "Leon Edwards":"reactive","Belal Muhammad":"reactive","Rafael dos Anjos":"reactive",
  "Kevin Lee":"reactive","Michael Chiesa":"reactive","Renato Moicano":"reactive",
  "Bobby Green":"reactive","Benoit Saint Denis":"reactive","Daniel Hooker":"reactive",
  "Jiri Prochazka":"reactive","Marvin Vettori":"reactive","Paulo Costa":"reactive",
  "Kelvin Gastelum":"reactive","Bo Nickal":"reactive","Brendan Allen":"reactive",
  "Brian Ortega":"reactive","Yair Rodriguez":"reactive","Alexander Volkanovski":"reactive",
  "Marlon Vera":"reactive","Deiveson Figueiredo":"reactive","Raul Rosas Jr.":"reactive",
  "Brandon Royval":"reactive","Jessica Andrade":"reactive","Molly McCann":"reactive",
  "Julianna Pena":"reactive","Aspen Ladd":"reactive","Cris Cyborg":"reactive"
};

// Fotos oficiais (ufc.com.br). chave = nome normalizado (sem acento/apóstrofo/Jr.).
window.UFC_PHOTOS = {
  "islam makhachev":"https://ufc.com/images/styles/athlete_profile_listing_medium_1x/s3/2025-01/7/MAKHACHEV_ISLAM_BELT_01-18.png?itok=KMGlSaHY",
  "joshua van":"https://ufc.com/images/styles/athlete_profile_listing_medium_1x/s3/2026-09/VAN_JOSHUA_09-19.png?itok=Zhbgup7G",
  "petr yan":"https://ufc.com/images/styles/athlete_profile_listing_medium_1x/s3/2026-10/YAN_PETR_BELT_10-24.png?itok=VXX_SY8V",
  "alexander volkanovski":"https://ufc.com/images/styles/athlete_profile_listing_medium_1x/s3/2026-10/VOLKANOVSKI_ALEXANDER_BELT_10-24.png?itok=xqXnL1IC",
  "justin gaethje":"https://ufc.com/images/styles/athlete_profile_listing_medium_1x/s3/2026-06/GAETHJE_JUSTIN_BELT_06-14.png?itok=r5l8fHhx",
  "sean strickland":"https://ufc.com/images/styles/athlete_profile_listing_medium_1x/s3/2024-01/STRICKLAND_SEAN_BELT_01-20.png?itok=PjOtBXPc",
  "carlos ulberg":"https://ufc.com/images/styles/athlete_profile_listing_medium_1x/s3/2026-04/ULBERG_CARLOS_BELTMOCK.png?itok=xSKIusH5",
  "ciryl gane":"https://ufc.com/images/styles/athlete_profile_listing_medium_1x/s3/2026-11/GANE_CIRYL_BELT_11-14.png?itok=iomPoBqS",
  "kayla harrison":"https://ufc.com/images/styles/athlete_profile_listing_medium_1x/s3/2025-06/HARRISON_KAYLA_BELTMOCK.png?itok=RxWeeczC",
  "mackenzie dern":"https://ufc.com/images/styles/athlete_profile_listing_medium_1x/s3/2026-08/DERN_MACKENZIE_BELT_08-15.png?itok=epfCIvse",
  "natalia silva":"https://ufc.com/images/styles/athlete_profile_listing_medium_1x/s3/2026-10/SILVA_NATALIA_BELT.png?itok=jbLQY7_n",
  "sergei pavlovich":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-05/PAVLOVICH_SERGEI_L_05-30.png?itok=4VRfER2s",
  "alexander volkov":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-10/VOLKOV_ALEXANDER_L_10-24.png?itok=MmnUuVTF",
  "josh hokit":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-06/HOKIT_JOSH_L_06-14.png?itok=Es1_9BbW",
  "tom aspinall":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2023-07/ASPINALL_TOM_L_07-22.png?itok=XWQCc5cc",
  "curtis blaydes":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-04/BLAYDES_CURTIS_L_04-11.png?itok=Qv7hfvDn",
  "johnny walker":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-10/WALKER_JOHNNY_L_10-03.png?itok=h_k0j7f0",
  "jiri prochazka":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-11/PROCHAZKA_JIRI_L_11-21.png?itok=rmp5cFgg",
  "magomed ankalaev":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-07/ANKALAEV_MAGOMED_L_07-25.png?itok=LWk-G7kA",
  "alex pereira":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2025-03/PEREIRA_ALEX_L.png?itok=AMZ6OfEA",
  "jan blachowicz":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-07/BLACHOWICZ_JAN_L_08-01.png?itok=ESS7apdi",
  "dominick reyes":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-04/REYES_DOMINICK_L_04-11.png?itok=7HSVtv1p",
  "dricus du plessis":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-07/DU_PLESSIS_DRICUS_L_07-18.png?itok=ms17eNrc",
  "nikita krylov":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-10/KRYLOV_NIKITA_L_10-24.png?itok=4UWabxWu",
  "khalil rountree":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2025-01/5/ROUNTREE_KHALIL_L_12-09.png?itok=jdBjK2dO",
  "derrick lewis":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-06/LEWIS_DERRICK_R_06-14.png?itok=MYYFS9tO",
  "israel adesanya":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-12/ADESANYA_ISRAEL_L_12-05.png?itok=8dUT83Mz",
  "robert whittaker":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2025-07/WHITTAKER_ROBERT_L_07-26.png?itok=9PCu_K6-",
  "paulo costa":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2025-07/COSTA_PAULO_L_07-19.png?itok=Z_3tTUCi",
  "caio borralho":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-11/BORRALHO_CAIO_L_11-14.png?itok=o0dz1XnL",
  "reinier de ridder":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-08/DE-RIDDER_REINIER_L_08-22.png?itok=w6zf-4Ka",
  "bo nickal":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-06/NICKAL_BO_L_06-14.png?itok=h1bBmnmS",
  "kevin holland":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-04/HOLLAND_KEVIN_L_04-11.png?itok=mOqmHvqp",
  "nassourdine imavov":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2025-09/IMAVOV_NASSOURDINE_L_09-06.png?itok=gNf34xg2",
  "belal muhammad":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-06/MUHAMMAD_BELAL_L_06-06.png?itok=sZ00w5IQ",
  "shara magomedov":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-06/MAGOMEDOV_SHARA_L_06-27.png?itok=_iIAbX5t",
  "brendan allen":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-10/ALLEN_BRENDAN_L_10-10.png?itok=NcJZsiBb",
  "jack della maddalena":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-04/DELLA_MADDALENA_JACK_L_05-02.png?itok=csEbKpt6",
  "kamaru usman":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2025-06/USMAN_KAMARU_L_06-14.png?itok=_E2PDHo4",
  "sean brady":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-05/BRADY_SEAN_L_05-09.png?itok=lfpHN5PX",
  "leon edwards":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2025-11/EDWARDS_LEON_L_11-15.png?itok=sqp_GH1G",
  "ian machado garry":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-12/MACHADO_GARRY_IAN_L_12-05.png?itok=PGi4bMiY",
  "khamzat chimaev":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2025-05/CHIMAEV_KHAMZAT_L_10-26.png?itok=j3RFR7hz",
  "carlos prates":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2025-01/5/PRATES_CARLOS_L_08-17.png?itok=_Hqd6Xfd",
  "michael morales":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2025-01/5/MORALES_MICHAEL_L_08-24.png?itok=CCXil9g6",
  "ilia topuria":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2025-06/TOPURIA_ILIA_L_06-28.png?itok=DRPWPNCZ",
  "charles oliveira":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2025-10/OLIVEIRA_CHARLES_L_10-11.png?itok=JgZbJ0fz",
  "max holloway":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2024-04/HOLLOWAY_MAX_L_04-13.png?itok=mcRfmIq0",
  "joaquin buckley":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-10/BUCKLEY_JOAQUIN_L_10-17.png?itok=KSnbB441",
  "arman tsarukyan":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-09/TSARUKYAN_ARMAN_L_09-19.png?itok=JpsTu1xz",
  "mateusz gamrot":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-08/GAMROT_MATEUSZ_L_08-08.png?itok=7jQV7xpa",
  "paddy pimblett":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2025-01/5/PIMBLETT_PADDY_L_07-27.png?itok=SOnIEjUC",
  "mauricio ruffy":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-06/RUFFY_MAURICIO_L_06-14.png?itok=CtSQD7Ui",
  "renato moicano":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-10/MOICANO_RENATO_L_10-31.png?itok=aKIByopu",
  "benoit saint denis":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-07/SAINT_DENIS_BENOIT_L_07-11.png?itok=vdOsXo4G",
  "movsar evloev":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-03/EVLOEV_MOVSAR_L_03-21.png?itok=X2qAuG7T",
  "diego lopes":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-06/LOPES_DIEGO_L_06-14.png?itok=UQIuHbZC",
  "jean silva":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-09/SILVA_JEAN_L_09-12.png?itok=Mwc0Nn9B",
  "kevin vallejos":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2025-12/VALLEJOS_KEVIN_R_12-13.png?itok=-h2gdx6Y",
  "lerone murphy":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2025-08/MURPHY_LERONE_L_08-16.png?itok=gmWbl1-Y",
  "josh emmett":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-03/EMMETT_JOSH_L_03-14.png?itok=CmMjCtXR",
  "yair rodriguez":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2025-04/RODRIGUEZ_YAIR_L_04-12.png?itok=MbCovx1T",
  "arnold allen":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-05/ALLEN_ARNOLD_L_05-16.png?itok=d2l8gVp-",
  "rafael fiziev":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-06/FIZIEV_RAFAEL_L_06-27.png?itok=9yGMUIvE",
  "merab dvalishvili":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2022-08/DVALISHVILI_MERAB_L_08-20.png?itok=UNfxCucB",
  "cory sandhagen":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-07/SANDHAGEN_CORY_L_07-11.png?itok=js9SxyWU",
  "umar nurmagomedov":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-08/NURMAGOMEDOV_UMAR_L_08-29.png?itok=JyBT4AfR",
  "payton talbott":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2025-06/TALBOTT_PAYTON_L_06-28.png?itok=SCY_KVRR",
  "marlon vera":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-09/VERA_MARLON_L_09-19.png?itok=Rvs2dM33",
  "song yadong":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-05/YADONG_SONG_L_05-30.png?itok=yMtLdKZS",
  "deiveson figueiredo":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-10/FIGUEIREDO_DEIVESON_L_10-03.png?itok=EGUr0olh",
  "aljamain sterling":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-11/STERLING_ALJAMAIN_L_11-21.png?itok=6rVTAB8X",
  "raul rosas":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-09/ROSAS_JR_RAUL_L_09-26.png?itok=S-uXrCrJ",
  "manel kape":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-06/KAPE_MANEL_L_06-20.png?itok=hx-69Gee",
  "alexandre pantoja":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-09/PANTOJA_ALEXANDRE_L_09-19.png?itok=-DU8CxfT",
  "brandon moreno":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-12/MORENO_BRANDON_L_12-12.png?itok=8adA0MOI",
  "brandon royval":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-07/ROYVAL_BRANDON_L_07-11.png?itok=3E0xqRoW",
  "kyoji horiguchi":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-11/HORIGUCHI_KYOJI_L_11-21.png?itok=At0qN9Un",
  "steve erceg":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-07/ERCEG_STEVE_L_07-25.png?itok=L0455cpA",
  "tatsuro taira":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2025-07/TAIRA_TATSURO_L_08-02.png?itok=pMtfQ6S3",
  "patricio pitbull":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-09/PITBULL_PATRICIO_L_09-19.png?itok=TXOsI6Fi",
  "tim elliott":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-09/ELLIOTT_TIM_L_09-12.png?itok=ig5zg9at",
  "alex perez":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-08/PEREZ_ALEX_L_08-29.png?itok=hDi458D_",
  "zhang weili":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2022-06/d6bd47bc-d423-4ae8-9073-f0abd7777751%252FWEILI_ZHANG_L_06-11.png?itok=QDyjRoZ7",
  "rose namajunas":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2025-06/NAMAJUNAS_ROSE_L_06-14.png?itok=SA42vJhp",
  "tatiana suarez":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-11/SUAREZ_TATIANA_L_11-07.png?itok=I97dtVma",
  "jessica andrade":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2025-08/ANDRADE_JESSICA_L_08-16.png?itok=EG1JyXfD",
  "angela hill":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-12/HILL_ANGELA_L_12-12.png?itok=ZVyDXyqj",
  "amanda ribas":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2025-07/RIBAS_AMANDA_L_07-26.png?itok=3dIeCYcl",
  "amanda lemos":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-08/LEMOS_AMANDA_L_08-08.png?itok=tJiVRMjJ",
  "valentina shevchenko":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2025-11/SHEVCHENKO_VALENTINA_L_BELT_11-15.png?itok=4KuKr99O",
  "alexa grasso":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-03/GRASSO_ALEXA_L_03-28.png?itok=O9csNdaV",
  "manon fiorot":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-09/FIOROT_MANON_L_09-12.png?itok=lxR1mJIt",
  "erin blanchfield":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2026-10/BLANCHFIELD_ERIN_L_10-17.png?itok=XCgqiWw9",
  "amanda nunes":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2025-12/NUNES_AMANDA_R.png?itok=IWn0DcbC",
  "julianna pena":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2022-08/PENA_JULIANNA_L_12-11.png?itok=sk8A1suM",
  "raquel pennington":"https://ufc.com/images/styles/athlete_bio_full_body/s3/2025-01/5/PENNINGTON_RAQUEL_L_01-20.png?itok=QF26tOJG"
};
