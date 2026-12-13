/* =====================================================================
   UFC MANAGER — BASE DE DADOS (ROSTER)  ·  arquivo editável
   ---------------------------------------------------------------------
   Roster alinhado: lista final do EA Sports UFC 4 (todas as atualizações
   oficiais até o fim do suporte, ~jul/2023) + os 22 CAF (tag "CAF") + 7
   lutadores do ranking oficial atual (tag "FL" = Fora da Lista). Nenhum
   lutador foi removido. Lutadoras ignoradas nas adições.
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

// [ nome, rating, popularidade, v, d, e ]  — sem duplicatas entre divisões
window.UFC_ROSTER_RAW = {
  HW: [
    ["Ciryl Gane",95,92,13,1,0],["Tom Aspinall",94,88,15,3,0],
    ["Sergei Pavlovich",90,78,18,2,0],["Alexander Volkov",88,75,38,10,0],
    ["Curtis Blaydes",88,72,18,4,0],["Josh Hokit",84,60,8,1,0],["Stipe Miocic",88,85,20,4,0],
    ["Francis Ngannou",90,88,17,3,0],["Derrick Lewis",84,78,28,11,0],
    ["Junior dos Santos",84,75,21,10,0],["Alistair Overeem",84,76,47,19,0],
    ["Andrei Arlovski",80,68,34,21,0],["Fabricio Werdum",82,70,24,9,0],
    ["Ben Rothwell",78,55,39,13,0],["Aleksei Oleinik",78,52,60,16,1],
    ["Stefan Struve",76,50,29,12,0],["Tai Tuivasa",80,68,15,7,0],
    ["Jairzinho Rozenstruik",82,65,14,5,0],["Walt Harris",76,48,13,10,0],
    ["Todd Duffee",72,35,9,4,0],["Cain Velasquez",88,75,14,3,0],
    ["Antonio Rodrigo Nogueira",84,72,34,11,1],["Dan Severn",80,55,101,19,7],
    ["Kimbo Slice",74,60,5,2,0],["Mark Coleman",80,58,16,10,0],
    ["Brock Lesnar",85,85,5,3,0],["Anthony Joshua",75,82,0,0,0],
    ["Tyson Fury",75,82,0,0,0],["Dana White",60,70,0,0,0],
    ["Action Bronson",55,55,0,0,0],["Andre Bishop",78,45,0,0,0],
    ["Isaac Frost",80,48,0,0,0]
  ],
  LHW: [
    ["Carlos Ulberg",90,80,11,1,0],["Alex Pereira",96,95,12,3,0],
    ["Magomed Ankalaev",92,82,19,1,1],["Jiri Prochazka",90,84,30,5,1],
    ["Jan Blachowicz",88,78,29,10,1],["Aleksandar Rakic",87,72,14,4,0],
    ["Johnny Walker",84,70,21,8,0],["Dominick Reyes",85,74,12,4,0],
    ["Anthony Smith",84,70,37,19,0],["Jamahal Hill",86,72,12,2,0],
    ["Khalil Rountree Jr.",84,66,13,5,0],["Paul Craig",80,62,17,6,1],
    ["Glover Teixeira",84,72,33,9,0],["Volkan Oezdemir",82,64,19,7,0],
    ["Nikita Krylov",82,60,30,9,0],["Ovince Saint Preux",80,58,26,16,0],
    ["Misha Cirkunov",78,52,15,8,0],["Ilir Latifi",78,54,16,9,0],
    ["Corey Anderson",80,56,16,6,0],["Gokhan Saki",76,48,1,2,0],
    ["Jimi Manuwa",78,54,17,6,0],["Gian Villante",74,44,17,13,0],
    ["Antonio Rogerio Nogueira",80,62,23,10,0],["Jon Jones",97,97,27,1,0],
    ["Daniel Cormier",90,88,22,3,0],["Anthony Johnson",86,76,22,6,0],
    ["Alexander Gustafsson",86,78,18,8,0],["Shogun Rua",84,76,27,11,1],
    ["Lyoto Machida",84,74,26,11,0],["Vitor Belfort",84,78,26,14,0],
    ["Wanderlei Silva",82,74,35,13,1],["Rashad Evans",82,70,19,8,1],
    ["Forrest Griffin",80,68,19,7,0],["Quinton Jackson",82,72,38,13,0],
    ["Tito Ortiz",80,70,21,12,1],["Chuck Liddell",82,76,21,9,0],
    ["Dan Henderson",82,74,32,15,0]
  ],
  MW: [
    ["Sean Strickland",90,84,29,6,0],["Dricus du Plessis",92,84,22,2,0],
    ["Israel Adesanya",94,93,24,4,0],["Robert Whittaker",89,82,26,7,0],
    ["Jared Cannonier",86,72,17,7,0],["Marvin Vettori",86,72,19,7,1],
    ["Paulo Costa",86,76,14,3,0],["Yoel Romero",85,74,13,5,0],
    ["Luke Rockhold",84,72,16,5,0],["Chris Weidman",82,70,15,6,0],
    ["Darren Till",82,68,18,4,1],["Kelvin Gastelum",83,70,18,9,0],
    ["Kevin Holland",83,72,26,11,0],["Jack Hermansson",82,64,24,8,0],
    ["Edmen Shahbazyan",80,60,13,4,0],["Brad Tavares",80,58,20,9,0],
    ["Derek Brunson",80,60,24,9,0],["Uriah Hall",80,64,16,11,0],
    ["Krzysztof Jotko",78,52,24,6,0],["Omari Akhmedov",78,52,21,8,1],
    ["Tom Breese",76,48,12,4,0],["Sam Alvey",74,46,33,18,1],
    ["Thiago Santos",82,66,22,11,0],["Ronaldo Souza",82,66,26,9,0],
    ["Nick Diaz",80,74,26,10,0],["Anderson Silva",92,92,34,11,0],
    ["Michael Bisping",82,74,30,9,0],["Chael Sonnen",80,70,31,17,1],
    ["Georges St-Pierre",92,92,26,2,0],["Royce Gracie",80,68,15,2,3],
    ["Bo Nickal",84,70,7,0,0],["Bruce Buffer",60,66,0,0,0],
    ["Reinier de Ridder",88,72,18,2,0],["Caio Borralho",85,68,17,2,0],
    ["Nassourdine Imavov",86,68,16,4,0],["Brendan Allen",83,64,24,7,0],
    ["Shara Magomedov",84,74,15,1,0]
  ],
  WW: [
    ["Islam Makhachev",96,92,26,1,0],["Jack Della Maddalena",90,82,17,2,0],
    ["Belal Muhammad",88,76,24,3,0],["Shavkat Rakhmonov",90,80,18,0,0],
    ["Kamaru Usman",90,86,20,4,0],["Leon Edwards",89,82,22,4,0],
    ["Colby Covington",87,82,17,4,0],["Gilbert Burns",87,76,22,7,0],
    ["Khamzat Chimaev",93,88,14,0,0],["Jorge Masvidal",84,84,35,17,0],
    ["Stephen Thompson",85,76,17,7,1],["Vicente Luque",85,72,22,9,1],
    ["Sean Brady",86,68,17,1,0],["Michael Morales",86,68,17,0,0],
    ["Ian Machado Garry",87,74,15,1,0],["Carlos Prates",85,72,21,6,0],
    ["Geoff Neal",83,64,15,6,0],["Joaquin Buckley",84,72,21,7,0],["Neil Magny",82,64,29,12,0],
    ["Donald Cerrone",82,76,36,17,0],["Nate Diaz",82,84,21,13,0],
    ["Tony Ferguson",83,80,25,9,0],["Rafael dos Anjos",84,74,32,15,0],
    ["Kevin Lee",82,66,19,8,0],["Michael Chiesa",81,62,19,6,0],
    ["Anthony Pettis",82,72,22,10,0],["Paul Felder",80,62,17,6,0],
    ["Tim Means",78,54,32,15,1],["Matt Brown",78,60,26,19,0],
    ["Mike Perry",80,70,14,8,0],["Santiago Ponzinibbio",80,60,30,6,0],
    ["Ben Askren",80,64,19,2,0],["Carlos Condit",80,68,32,14,0],
    ["Tyron Woodley",82,72,19,7,1],["Robbie Lawler",82,74,30,15,0],
    ["Demian Maia",82,68,28,11,0],["Alan Jouban",76,48,16,7,0],
    ["Alex Oliveira",78,54,22,12,1],["Erick Silva",76,50,20,11,0],
    ["Gunnar Nelson",79,56,17,5,1],["Jake Matthews",78,52,19,6,0],
    ["James Vick",76,48,13,6,0],["Mickey Gall",74,46,7,5,0],
    ["Yancy Medeiros",75,48,15,8,0],["Diego Sanchez",76,62,30,13,0],
    ["Li Jingliang",82,64,19,8,0],["Matt Hughes",82,72,45,9,0],
    ["Johny Hendricks",82,68,18,8,0],["BJ Penn",82,78,16,14,2],
    ["Bruce Lee",90,90,0,0,0],["CM Punk",60,62,0,2,0]
  ],
  LW: [
    ["Justin Gaethje",92,88,25,5,0],["Ilia Topuria",94,92,16,0,0],
    ["Arman Tsarukyan",90,80,22,3,0],["Charles Oliveira",91,88,34,10,0],
    ["Max Holloway",91,90,26,7,0],["Dustin Poirier",90,88,30,9,0],
    ["Khabib Nurmagomedov",95,94,29,0,0],["Michael Chandler",86,78,23,9,0],
    ["Beneil Dariush",86,72,22,6,1],["Mateusz Gamrot",86,70,24,3,0],
    ["Rafael Fiziev",85,70,12,3,0],["Paddy Pimblett",84,82,22,3,0],
    ["Mauricio Ruffy",84,68,11,1,0],["Benoit Saint Denis",85,70,13,3,0],["Daniel Hooker",84,68,24,12,0],
    ["Edson Barboza",83,72,24,11,0],["Renato Moicano",83,66,19,6,1],
    ["Bobby Green",82,66,32,15,1],["Alexander Hernandez",81,60,14,6,0],
    ["Al Iaquinta",80,62,14,7,1],["Clay Guida",78,62,38,23,0],
    ["Jim Miller",78,62,36,18,0],["Joe Lauzon",77,60,28,16,0],
    ["Nik Lentz",76,50,30,13,2],["Evan Dunham",76,48,18,9,1],
    ["Marc Diakiese",76,50,16,7,0],["Joe Duffy",76,48,16,6,0],
    ["Rustam Khabilov",77,50,24,5,0],["Leonardo Santos",78,52,18,4,1],
    ["Michael Johnson",78,56,22,18,0],["Jeremy Stephens",78,60,28,21,0],
    ["Frankie Edgar",82,72,24,11,1],["Eddie Alvarez",82,70,30,7,0],
    ["Conor McGregor",88,97,22,6,0]
  ],
  FW: [
    ["Alexander Volkanovski",93,90,26,4,0],["Movsar Evloev",88,70,18,0,0],
    ["Diego Lopes",87,76,26,6,0],["Jean Silva",85,72,14,2,0],
    ["Lerone Murphy",85,66,15,0,1],["Kevin Vallejos",83,62,14,1,0],["Patricio Pitbull",85,76,36,7,0],
    ["Brian Ortega",85,76,16,4,0],["Yair Rodriguez",85,74,15,5,0],
    ["Calvin Kattar",84,68,23,8,0],["Chan Sung Jung",84,74,17,7,0],
    ["Josh Emmett",82,64,19,4,0],["Dan Ige",82,62,18,7,0],
    ["Sodiq Yusuff",82,62,13,4,0],["Arnold Allen",83,64,20,3,0],
    ["Giga Chikadze",82,62,14,3,0],["Cub Swanson",80,64,29,13,0],
    ["Darren Elkins",79,58,28,11,0],["Alex Caceres",79,58,21,13,0],
    ["Ricardo Lamas",79,58,21,10,0],["Mirsad Bektic",78,54,13,3,0],
    ["Makwan Amirkhani",77,52,16,7,0],["Charles Rosa",76,48,16,8,0],
    ["Dooho Choi",77,56,16,4,1],["Jose Aldo",86,82,31,8,0],
    ["Urijah Faber",82,72,35,11,0],["Raphael Assuncao",80,58,28,9,0]
  ],
  BW: [
    ["Petr Yan",91,82,18,5,0],["Merab Dvalishvili",91,82,18,4,0],
    ["Sean O'Malley",88,86,18,2,0],["Song Yadong",86,72,21,7,1],
    ["Cory Sandhagen",87,74,17,4,0],["Umar Nurmagomedov",87,72,18,1,0],
    ["Payton Talbott",82,62,9,1,0],["Marlon Vera",85,74,23,10,1],["Deiveson Figueiredo",86,76,22,4,1],
    ["Aljamain Sterling",86,74,24,4,0],["TJ Dillashaw",84,72,17,5,0],
    ["Dominick Cruz",83,72,22,4,0],["Marlon Moraes",82,66,23,8,1],
    ["Pedro Munhoz",81,62,20,8,0],["Rob Font",82,64,20,7,0],
    ["Henry Cejudo",84,72,16,3,0],["John Lineker",81,62,33,10,0],
    ["Jimmie Rivera",79,56,23,5,0],["Thomas Almeida",78,56,22,5,0],
    ["Iuri Alcantara",78,54,35,16,0],["Johnny Eduardo",76,48,28,13,0],
    ["Eddie Wineland",76,50,24,14,1],["Frankie Saenz",75,46,13,7,0],
    ["Raul Rosas Jr.",80,64,9,1,0],["Renan Barao",80,62,34,9,1]
  ],
  FLW: [
    ["Joshua Van",88,72,13,2,0],["Alexandre Pantoja",90,80,28,5,0],
    ["Manel Kape",86,68,20,6,0],["Brandon Royval",85,68,16,7,0],
    ["Brandon Moreno",87,78,21,8,2],["Tatsuro Taira",84,64,16,1,0],
    ["Steve Erceg",83,62,12,3,0],["Kyoji Horiguchi",86,74,32,5,0],["Askar Askarov",84,62,14,1,1],
    ["Alex Perez",82,60,25,8,0],["Joseph Benavidez",82,66,28,8,0],
    ["Jussier Formiga",79,56,23,8,0],["John Dodson",79,58,22,12,0],
    ["Tim Elliott",77,52,19,12,1],["Ray Borg",76,48,15,8,0],
    ["Louis Smolka",76,50,16,9,0],["Demetrious Johnson",92,86,30,4,1]
  ],
  WSW: [
    ["Mackenzie Dern",87,78,14,5,0],["Zhang Weili",92,88,24,3,0],
    ["Tatiana Suarez",87,72,11,0,0],["Rose Namajunas",86,78,13,6,0],
    ["Joanna Jedrzejczyk",85,78,16,5,0],["Jessica Andrade",85,76,25,12,0],
    ["Carla Esparza",82,66,20,7,0],["Claudia Gadelha",82,66,18,6,0],
    ["Michelle Waterson",80,66,18,9,0],["Tecia Torres",79,58,13,7,0],
    ["Angela Hill",79,60,26,13,0],["Karolina Kowalkiewicz",78,58,14,8,0],
    ["Felice Herrig",76,52,14,8,0],["Jessica Penne",75,50,12,8,0],
    ["Randa Markos",75,48,11,10,0],["Paige VanZant",76,72,8,5,0],
    ["Cynthia Calvillo",79,58,9,4,1],["Joanne Calderwood",78,56,15,7,0],
    ["Amanda Ribas",81,64,12,4,0],["Amanda Lemos",83,66,14,3,1],
    ["Molly McCann",78,66,13,6,0]
  ],
  WFW: [
    ["Valentina Shevchenko",92,88,23,4,0],["Alexa Grasso",84,74,16,4,1],
    ["Manon Fiorot",86,70,12,1,0],["Erin Blanchfield",84,66,12,2,0],
    ["Katlyn Chookagian",81,62,18,9,0],["Lauren Murphy",80,60,16,6,0],
    ["Jessica Eye",79,60,15,11,0],["Jennifer Maia",80,60,21,7,1],
    ["Viviane Araujo",80,60,12,5,0],["Taila Santos",81,60,19,3,0],
    ["Maryna Moroz",77,52,11,7,0]
  ],
  WBW: [
    ["Amanda Nunes",95,92,23,5,0],["Julianna Pena",85,76,12,5,0],
    ["Raquel Pennington",83,68,16,8,0],["Holly Holm",84,78,15,6,0],
    ["Irene Aldana",83,68,15,7,0],["Aspen Ladd",82,64,11,4,0],
    ["Ketlen Vieira",82,62,13,4,0],["Germaine de Randamie",81,62,10,4,0],
    ["Megan Anderson",80,62,11,5,0],["Sara McMann",79,58,12,6,0],
    ["Marion Reneau",77,54,9,8,1],["Bethe Correia",76,56,11,6,1],
    ["Alexis Davis",78,56,20,11,0],["Ashlee Evans-Smith",76,50,10,7,0],
    ["Cris Cyborg",86,80,26,2,0],["Miesha Tate",80,72,19,7,0],
    ["Ronda Rousey",84,86,12,2,0]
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

// Tag "FL" (Fora da Lista): adicionados do ranking oficial atual, não faziam
// parte da lista original do UFC 4. Nenhum lutador foi removido.
window.UFC_FL = ["Josh Hokit","Joaquin Buckley","Benoit Saint Denis","Patricio Pitbull","Marlon Vera","Kyoji Horiguchi","Shara Magomedov"];

// Tag "CAF": os 22 lutadores sugeridos para criar.
window.UFC_CAF = ["Carlos Ulberg","Reinier de Ridder","Caio Borralho","Nassourdine Imavov","Brendan Allen","Sean Brady","Michael Morales","Ian Machado Garry","Carlos Prates","Geoff Neal","Mauricio Ruffy","Movsar Evloev","Diego Lopes","Jean Silva","Lerone Murphy","Kevin Vallejos","Umar Nurmagomedov","Payton Talbott","Joshua Van","Manel Kape","Tatsuro Taira","Steve Erceg"];
