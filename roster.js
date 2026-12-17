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
  p4p: { divPointsMult: 2, ratingMult: 0.5, popMult: 0.3, top5WinBonus: 5, champBonus: 10 }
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
