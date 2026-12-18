/* =====================================================================
   UFC MANAGER — LÓGICA DO APP (vanilla JS, sem dependências)
   ---------------------------------------------------------------------
   Seções:
     1. Estado + persistência (localStorage) / export / import
     2. Helpers de data, descanso, ranking, P4P
     3. Ações: avançar tempo, cards, resultados, CRUD de lutadores
     4. Renderização das abas + modais
     5. Inicialização / eventos
   Todas as fórmulas estão comentadas e são editáveis em roster.js.
   ===================================================================== */
"use strict";

const CFG = window.UFC_CONFIG;
const DIVS = window.UFC_DIVISIONS;
const LS_KEY = "ufc-manager-state-v1";
const REST_DAYS = Math.round(CFG.restMonths * 30.44);

let S = null;          // estado global
let activeTab = "rankings";
let rankDivFilter = "ALL";
let fighterSearch = "";
let resultsFilterEvent = "ALL";
let resultsFilterFighter = "";
let newsFilter = "ALL";

/* ---------- 1. ESTADO + PERSISTÊNCIA ---------- */

function slug(div, name){
  return div + "_" + name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-");
}

function buildInitialState(){
  const fighters = {};
  for(const d of DIVS){
    const rows = window.UFC_ROSTER_RAW[d.key] || [];
    for(const r of rows){
      const [name, rating, pop, w, l, dr] = r;
      const id = slug(d.key, name);
      fighters[id] = {
        id, name, div:d.key, rating, pop,
        w, l, d:dr||0,
        streak:0, lastFightDate:null,
        // Pontos iniciais = proxy do "standing" pré-simulação (rating+pop).
        // Depois, só resultados de luta alteram os pontos.
        points: Math.round(rating*0.4 + pop*0.05),
        top5Wins:0, history:[], custom:false
      };
    }
  }
  // Tags: FL = Fora da Lista (adicionados do ranking atual); CAF = os 22 sugeridos.
  const FL=new Set(window.UFC_FL||[]), CAF=new Set(window.UFC_CAF||[]);
  Object.values(fighters).forEach(f=>{ f.tag = FL.has(f.name)?"FL" : CAF.has(f.name)?"CAF" : ""; });

  // Ranking inicial oficial (UFC_INITIAL_RANK): índice 0 = campeão.
  // Semeia pontos decrescentes para reproduzir a ordem; não listados ficam abaixo.
  const champions = {};
  const initRank = window.UFC_INITIAL_RANK || {};
  for(const d of DIVS){
    const list = initRank[d.key];
    if(list && list.length){
      const inList=new Set(list);
      list.forEach((name,i)=>{ const id=slug(d.key,name); if(fighters[id]) fighters[id].points = i===0?CFG.ranking.seedChamp : CFG.ranking.seedBase+(15-i)*CFG.ranking.seedStep; });
      Object.values(fighters).filter(f=>f.div===d.key && !inList.has(f.name))
        .forEach(f=>{ f.points = CFG.ranking.seedUnranked; });
      const cid=slug(d.key,list[0]);
      champions[d.key]=fighters[cid]?cid:null;
    }else{
      const cid=slug(d.key,window.UFC_CHAMPIONS[d.key]);
      champions[d.key]=fighters[cid]?cid:null;
    }
  }
  return {
    version:1,
    currentDate: CFG.startDate,
    fighters, champions,
    cards:[], results:[],
    rivalries:{}, interactions:[], news:[],
    counters:{ numbered:CFG.numberedStart, espn:CFG.espnStart, fightNight:CFG.fightNightStart },
    nextCardId:1, nextFightId:1, nextResultId:1, nextInteractionId:1, nextNewsId:1
  };
}

function save(){ try{ localStorage.setItem(LS_KEY, JSON.stringify(S)); }catch(e){ console.warn("save falhou", e); } }
function load(){
  try{
    const raw = localStorage.getItem(LS_KEY);
    if(!raw) return null;
    const obj = JSON.parse(raw);
    if(obj && obj.fighters && obj.version===1) return obj;
  }catch(e){ console.warn("load falhou", e); }
  return null;
}
function resetAll(){
  if(!confirm("Apagar TODO o progresso e recomeçar do roster inicial?")) return;
  S = buildInitialState(); save(); renderAll();
}
function exportJSON(){
  const blob = new Blob([JSON.stringify(S,null,2)], {type:"application/json"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = "ufc-manager-backup-"+S.currentDate+".json";
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(url), 1000);
}
function importJSON(file){
  const reader = new FileReader();
  reader.onload = e=>{
    try{
      const obj = JSON.parse(e.target.result);
      if(!obj || !obj.fighters) throw new Error("JSON inválido");
      S = obj; save(); renderAll(); closeModal();
      alert("Dados importados com sucesso.");
    }catch(err){ alert("Erro ao importar: "+err.message); }
  };
  reader.readAsText(file);
}

/* ---------- 2. HELPERS ---------- */

function parseD(s){ const [y,m,d]=s.split("-").map(Number); return new Date(y, m-1, d); }
function iso(dt){ return dt.getFullYear()+"-"+String(dt.getMonth()+1).padStart(2,"0")+"-"+String(dt.getDate()).padStart(2,"0"); }
function addDays(s,n){ const d=parseD(s); d.setDate(d.getDate()+n); return iso(d); }
function daysBetween(a,b){ return Math.round((parseD(b)-parseD(a))/86400000); }
function monthsBetween(a,b){ return daysBetween(a,b)/30.44; }
function fmtDate(s){ if(!s) return "—"; const d=parseD(s); return d.toLocaleDateString("pt-BR",{day:"2-digit",month:"short",year:"numeric"}); }
function divName(k){ const d=DIVS.find(x=>x.key===k); return d?d.name:k; }
function divShort(k){ const d=DIVS.find(x=>x.key===k); return d?d.short:k; }
function F(id){ return S.fighters[id]; }
function record(f){ return f.w+"-"+f.l+(f.d?("-"+f.d):""); }
function streakTxt(f){ return f.streak>0 ? (f.streak+"V") : (f.streak<0 ? (Math.abs(f.streak)+"D") : "—"); }

// Descanso: elegível se nunca lutou ou se passou o descanso mínimo na data de referência.
function restInfo(f, refDate){
  refDate = refDate || S.currentDate;
  const inj = f.injuredUntil ? Math.max(0, daysBetween(refDate, f.injuredUntil)) : 0;
  if(!f.lastFightDate) return { eligible:inj===0, daysSince:null, remainingDays:inj, monthsSince:0, injured:inj>0 };
  const daysSince = daysBetween(f.lastFightDate, refDate);
  const remaining = Math.max(0, REST_DAYS - daysSince);
  return { eligible: daysSince>=REST_DAYS && inj===0, daysSince, remainingDays:Math.max(remaining,inj), monthsSince:daysSince/30.44, injured:inj>0 };
}
function restLabel(f, refDate){
  const r = restInfo(f, refDate);
  if(r.injured) return "🏥 Lesionado — volta em ~"+Math.ceil(r.remainingDays/7)+" sem.";
  if(r.daysSince===null) return "Sem lutas — elegível";
  if(r.eligible) return "Elegível (lutou há "+Math.floor(r.monthsSince)+" meses)";
  const weeks = Math.ceil(r.remainingDays/7);
  return "Descanso: elegível em ~"+weeks+" sem.";
}

// Penalidade por inatividade (>6 meses sem lutar): -1 por mês adicional.
function inactivePenalty(f){
  if(!f.lastFightDate) return 0;
  const m = monthsBetween(f.lastFightDate, S.currentDate);
  return m>CFG.inactiveAfterMonths ? Math.floor(m-CFG.inactiveAfterMonths)*CFG.inactivePenaltyPerMonth : 0;
}
function effPoints(f){ return Math.max(0, f.points - inactivePenalty(f)); }

// Ranking da divisão: campeão=0, desafiantes 1..topN por pontos.
// Quem tem >=3 derrotas seguidas cai para "outros".
function getRanking(div){
  const champId = S.champions[div];
  const all = Object.values(S.fighters).filter(f=>f.div===div);
  const contenders = all.filter(f=>f.id!==champId && f.streak > -CFG.lossStreakToDrop);
  contenders.sort((a,b)=>{
    const dp = effPoints(b)-effPoints(a);
    if(dp!==0) return dp;
    if(b.streak!==a.streak) return b.streak-a.streak;
    return (b.lastFightDate||"").localeCompare(a.lastFightDate||"");
  });
  const ranked = contenders.slice(0, CFG.topN);
  const others = all.filter(f=>f.id!==champId && !ranked.includes(f));
  const rankMap = {};
  if(champId) rankMap[champId]=0;
  ranked.forEach((f,i)=>rankMap[f.id]=i+1);
  return { champ: champId?F(champId):null, ranked, others, rankMap };
}
function rankOf(id){
  const f=F(id); if(!f) return null;
  const {rankMap}=getRanking(f.div);
  return rankMap[id]!==undefined ? rankMap[id] : null;
}
function effRankForUpset(id){ const r=rankOf(id); return r===null?CFG.topN+1:r; }

// Variação de posição no ranking (marcador +/−). A base é o ranking pré-evento,
// capturada ao inserir o 1º resultado de um card; persiste até o próximo evento.
function snapshotRanks(){
  const m={};
  Object.values(S.fighters).forEach(f=>m[f.id]=null);
  for(const d of DIVS){ const {rankMap}=getRanking(d.key); for(const id in rankMap) m[id]=rankMap[id]; }
  return m;
}
function rankDeltaOf(id){
  if(!S.rankBase) return null;
  const base=S.rankBase[id]; const cur=rankOf(id);
  if(base==null && cur==null) return null;
  if(base==null && cur!=null) return {t:"NEW",cls:"new"};
  if(base!=null && cur==null) return {t:"OUT",cls:"out"};
  const d=base-cur;
  if(d===0) return null;
  return {t:(d>0?"+":"")+d, cls:d>0?"up":"down"};
}
// Rótulo de slot (estrutura real: prelims → main card → co-main → main event).
function fightSlotLabel(idx,total){
  if(idx===total-1) return "Main Event";
  if(idx===total-2) return "Co-Main";
  if(idx===total-3) return "Main Card";
  return "Prelims";
}

// P4P: fórmula editável em CFG.p4p. Top N de todas as divisões.
function p4pScore(f){
  const p=CFG.p4p;
  const isChamp = S.champions[f.div]===f.id;
  return effPoints(f)*p.divPointsMult + f.rating*p.ratingMult + f.pop*p.popMult
       + f.top5Wins*p.top5WinBonus + (isChamp?p.champBonus:0);
}
function getP4P(){
  const all=Object.values(S.fighters);
  all.sort((a,b)=>{
    const d=p4pScore(b)-p4pScore(a);
    if(d!==0) return d;
    return effPoints(b)-effPoints(a);
  });
  return all.slice(0, CFG.p4pSize);
}

/* ---------- 3. AÇÕES ---------- */

/* ---------- PERSONALIDADE / RIVALIDADE / INTERAÇÕES / POPULARIDADE ---------- */
function personalityOf(f){ return (window.UFC_PERSONALITY&&window.UFC_PERSONALITY[f.name])||"peace"; }
const PERSON_LABEL={trash:"Trash talk",peace:"Em paz",reactive:"Reativo"};
function rivalryKey(a,b){ return [a.id,b.id].sort().join("|"); }
function rivalryScore(a,b){ const r=S.rivalries&&S.rivalries[rivalryKey(a,b)]; return r?r.score:0; }
function addRivalry(a,b,amt){
  if(!S.rivalries) S.rivalries={};
  const k=rivalryKey(a,b);
  const r=S.rivalries[k]||(S.rivalries[k]={a:a.id,b:b.id,score:0,last:null});
  r.score=Math.max(0,Math.min(100,r.score+amt)); r.last=S.currentDate;
}
function adjustPop(f,amt){ f.pop=Math.max(0,Math.min(100,Math.round(f.pop+amt))); }
function lastMutualDate(a,b){
  let best=null;
  for(const h of a.history){ if(h.opponentId===b.id && (!best||h.date>best)) best=h.date; }
  return best;
}
function recentOpponentId(f){ return f.history.length?f.history[f.history.length-1].opponentId:null; }
// Rematch sem motivo é bloqueado (exceto cinturão): última luta ou encontro recente.
function isRepeat(a,b){
  if(recentOpponentId(a)===b.id||recentOpponentId(b)===a.id) return true;
  const d=lastMutualDate(a,b);
  return d!==null && daysBetween(d,S.currentDate)<200;
}
/* ---------- NOTÍCIAS / UNIVERSE ---------- */
const NEWS_META={
  result:{ico:"🥊",label:"Resultado"}, title:{ico:"🏆",label:"Cinturão"},
  ranking:{ico:"📈",label:"Ranking"}, rivalry:{ico:"🔥",label:"Rivalidade"},
  award:{ico:"⭐",label:"Prêmio"},
  injury:{ico:"🏥",label:"Lesão"}, streak:{ico:"📊",label:"Sequência"},
  interact:{ico:"💬",label:"Bastidor"}
};
function addNews(kind,title,body,ids){
  if(!S.news) S.news=[];
  S.news.unshift({id:"n"+(S.nextNewsId++),date:S.currentDate,kind,title,body,ids:ids||[]});
  if(S.news.length>300) S.news.length=300;
}
function methodLabel(m){ return {ko:"Nocaute",sub:"Finalização",ud:"Decisão unânime",sd:"Decisão dividida",dq:"Desqualificação",draw:"Empate"}[m]||m; }
function pick(arr){ return arr[Math.floor(Math.random()*arr.length)]; }

// Alvo plausível: campeão fala com top-3; top-3/sequência fala com campeão ou pares;
// ranqueado médio fala com vizinhos de ranking; não-ranqueado fala com pares. Nada de #15 x campeão.
function interactionTarget(from){
  const all=Object.values(S.fighters);
  const rf=rankOf(from.id);
  const isChamp=S.champions[from.div]===from.id;
  let pool=all.filter(t=>t.id!==from.id && t.div===from.div);
  if(!pool.length) pool=all.filter(t=>t.id!==from.id);
  const rivals=pool.filter(t=>rivalryScore(from,t)>=30);
  let cand;
  if(isChamp){
    cand=pool.filter(t=>{const rt=rankOf(t.id);return rt!==null&&rt>=1&&rt<=3;});
  }else if((rf!==null&&rf<=3)||from.streak>=3){
    cand=pool.filter(t=>{const rt=rankOf(t.id);return rt!==null&&Math.abs(rt-(rf===null?9:rf))<=4;});
    const champ=F(S.champions[from.div]);
    if(champ&&champ.id!==from.id) cand.push(champ);
  }else if(rf!==null){
    cand=pool.filter(t=>{const rt=rankOf(t.id);return rt!==null&&rt>=1&&Math.abs(rt-rf)<=4;});
  }else{
    cand=pool.filter(t=>{const rt=rankOf(t.id);return rt===null||rt>=8;});
  }
  cand=cand.concat(rivals);
  if(!cand.length) cand=pool;
  return pick(cand);
}
function calloutText(from,to){
  const toChamp=S.champions[to.div]===to.id;
  const rf=rankOf(from.id);
  const riv=rivalryScore(from,to);
  if(toChamp&&((rf!==null&&rf<=3)||from.streak>=3)){
    return pick([
      `desafia o campeão ${to.name}: "Me dá o cinturão. Você sabe que eu sou o próximo."`,
      `manda recado ao campeão ${to.name}: "Assina a luta pelo título ou continua fugindo."`,
      `cobra title shot de ${to.name}: "Venho de ${from.streak} vitórias. O cinturão é meu por direito."`
    ]);
  }
  if(riv>=60){
    return pick([
      `volta a provocar ${to.name}: "Isso não acabou. Nossa guerra continua."`,
      `escala contra ${to.name}: "Da próxima vez eu te apago na frente de todo mundo."`,
      `provoca ${to.name} de novo: "Você sabe que me deve uma revanche."`
    ]);
  }
  if(from.streak>=2){
    return pick([
      `provoca ${to.name}: "Venho de ${from.streak} vitórias seguidas. Você é o próximo da fila."`,
      `chama ${to.name}: "Enquanto você descansa, eu venço. Me enfrenta."`,
      `cutuca ${to.name}: "Meu momento é agora. Sai da frente ou entra na fila."`
    ]);
  }
  return pick([
    `provoca ${to.name}: "Seu cartel é uma piada. Me dá essa luta."`,
    `chama ${to.name} pra resolver no octógono: "Você não aguenta cinco rounds comigo."`,
    `cutuca ${to.name}: "Todo mundo sabe que você foge de mim."`,
    `manda recado a ${to.name}: "Assina o contrato ou continua sendo meu fã."`
  ]);
}
const RESP_TRASH=[
  "responde na mesma moeda: 'Você fala muito pra quem apanha calado.'",
  "escala: 'Eu te nocauteio e ainda faço você pedir desculpa.'",
  "devolve: 'Sua boca escreve cheque que seu queixo não paga.'"
];
const RESP_REACTIVE=[
  "responde com raiva: 'Fala isso na minha cara dentro do octógono.'",
  "reage: 'Você acabou de ganhar sua surra. Assina a luta.'",
  "não deixa barato: 'Guarda essas palavras. Vou te cobrar em round.'"
];
const RESP_PEACE=[
  "ignora: 'Prefiro responder no octógono. Sem circo.'",
  "responde frio: 'Respeito, mas não vou entrar nesse jogo.'",
  "nem liga: 'Minha resposta é a minha mão levantada.'"
];
function rivalryStage(score){ return score>=85?"guerra declarada":score>=60?"rivalidade quente":score>=30?"rivalidade":"farpa"; }
function generateInteractions(n){
  if(!S.interactions) S.interactions=[];
  const all=Object.values(S.fighters);
  for(let i=0;i<n;i++){
    const weighted=[];
    all.forEach(f=>{
      const p=personalityOf(f);
      let w=p==="trash"?4:p==="reactive"?1.5:0.3;
      if(f.streak>=2) w+=2;
      if(f.pop>=80) w+=1;
      if(S.champions[f.div]===f.id) w+=1;
      weighted.push({f,w});
    });
    const tot=weighted.reduce((s,x)=>s+x.w,0);
    let r=Math.random()*tot, from=null;
    for(const x of weighted){ r-=x.w; if(r<=0){ from=x.f; break; } }
    if(!from) continue;
    const to=interactionTarget(from); if(!to) continue;
    const tp=personalityOf(to);
    let resp,heat;
    if(tp==="trash"){ resp=pick(RESP_TRASH); heat=2; }
    else if(tp==="reactive"){ resp=pick(RESP_REACTIVE); heat=1; }
    else { resp=pick(RESP_PEACE); heat=0; }
    const before=rivalryScore(from,to);
    addRivalry(from,to, heat===2?16:heat===1?10:4);
    const after=rivalryScore(from,to);
    adjustPop(from, heat===2?3:heat===1?2:1);
    if(heat>0) adjustPop(to, heat===2?3:2);
    S.interactions.unshift({ id:"i"+(S.nextInteractionId++), date:S.currentDate,
      fromId:from.id, toId:to.id, callout:calloutText(from,to),
      response:resp, heat, rivalry:after });
    // marcos de rivalidade viram notícia (universe)
    if(before<60&&after>=60) addNews("rivalidade",`Rivalidade esquenta: ${from.name} × ${to.name}`,`Trocas de farpas elevaram a tensão a ${after}. Nos bastidores, a luta é dada como encaminhada.`,[from.id,to.id]);
    else if(before<85&&after>=85) addNews("rivalidade",`GUERRA: ${from.name} × ${to.name}`,`A rivalidade atingiu nível máximo (${after}). O público pede o confronto e a organização estuda marcar o duelo.`,[from.id,to.id]);
    else if(heat===2&&after>=40&&Math.random()<0.4) addNews("interact",`${from.name} escala contra ${to.name}`,`Mais um capítulo da troca de provocações. A resposta de ${to.name} esquentou os bastidores.`,[from.id,to.id]);
  }
  if(S.interactions.length>250) S.interactions.length=250;
}
// Prêmios semanais a partir dos resultados dos últimos 7 dias.
function weeklyAwards(){
  const recent=S.results.filter(r=>daysBetween(r.date,S.currentDate)<=7 && r.winnerId!=="draw");
  if(!recent.length) return;
  const fin=recent.filter(r=>r.method==="ko"||r.method==="sub").sort((x,y)=>(x.round||9)-(y.round||9))[0];
  if(fin){ const w=F(fin.winnerId); addNews("award",`${fin.method==="ko"?"Nocaute":"Finalização"} da semana: ${w.name}`,`${w.name} parou ${F(fin.aId===w.id?fin.bId:fin.aId).name} no ${fin.round}º round (${fin.time||"—"}) em ${fin.eventName}.`,[w.id]); }
  const upset=recent.filter(r=>{ const w=F(r.winnerId), l=F(r.aId===r.winnerId?r.bId:r.aId); return effRankForUpset(w.id)>effRankForUpset(l.id)+3; })[0];
  if(upset){ const w=F(upset.winnerId); addNews("award",`Zebra da semana: ${w.name}`,`${w.name} superou um adversário melhor ranqueado em ${upset.eventName} e sacudiu a divisão.`,[w.id]); }
}
// Panorama do cinturão: lembra title shots pendentes.
// Cena pós-luta: notícia do resultado, cinturão, sequência e lesão.
function postFightNews(c,ft,a,b,winner,loser,isDraw,method,wRankBefore,lRankBefore){
  if(isDraw){ addNews("result",`Empate: ${a.name} × ${b.name}`,`Duelo equilibrado em ${c.name} termina sem vencedor.`,[a.id,b.id]); return; }
  const rl=(method==="ko"||method==="sub")?`${methodLabel(method)} no ${ft.result.round}º round (${ft.result.time||"—"})`:methodLabel(method);
  const upset=wRankBefore>lRankBefore+3;
  addNews("result", upset?`ZEBRA em ${c.name}: ${winner.name} vence`:`${winner.name} vence ${loser.name}`,
    `${winner.name} superou ${loser.name} por ${rl} em ${c.name}.${upset?" Resultado inesperado sacode o ranking.":""}`,[winner.id,loser.id]);
  if(ft.isTitle && S.champions[winner.div]===winner.id && loser.id!==winner.id){
    addNews("title",`NOVO CAMPEÃO ${divShort(winner.div)}: ${winner.name}`,`${winner.name} destronou ${loser.name} e conquistou o cinturão em ${c.name}.`,[winner.id,loser.id]);
  }
  if([3,5,10].includes(winner.streak)) addNews("streak",`${winner.name}: ${winner.streak} vitórias seguidas`,`A sequência coloca ${winner.name} entre os nomes mais quentes da divisão.`,[winner.id]);
  // lesão em nocaute (chance pequena) -> estende descanso
  if(method==="ko" && Math.random()<0.10){
    loser.injuredUntil=addDays(c.date, 28+Math.floor(Math.random()*28));
    addNews("injury",`${loser.name} lesionado após nocaute`,`${loser.name} sofreu um corte/contusão e deve ficar fora por algumas semanas.`,[loser.id]);
  }
}
function renderNews(){
  const wrap=$("#newsBody"); if(!wrap) return; wrap.innerHTML="";
  const head=el(`<div class="panel-head"><h2>Notícias &amp; Bastidores</h2><span class="spacer"></span></div>`);
  const sel=el(`<select id="newsFilter" style="max-width:200px"><option value="ALL">Todas</option>${Object.entries(NEWS_META).map(([k,v])=>`<option value="${k}">${v.ico} ${v.label}</option>`).join("")}</select>`);
  sel.value=newsFilter; head.appendChild(sel); wrap.appendChild(head);
  sel.addEventListener("change",e=>{newsFilter=e.target.value; renderNews();});
  wrap.appendChild(el(`<p class="hint">O universe reage aos seus resultados: cinturões, zebras, sequências, lesões, rivalidades e prêmios semanais. Avance o tempo para gerar mais.</p>`));
  let list=(S.news||[]);
  if(newsFilter!=="ALL") list=list.filter(n=>n.kind===newsFilter);
  const feed=el(`<div class="news-feed"></div>`);
  if(!list.length) feed.appendChild(el(`<div class="empty">Sem notícias ainda. Insira/simule resultados ou avance o tempo.</div>`));
  list.slice(0,60).forEach(n=>{
    const meta=NEWS_META[n.kind]||NEWS_META.universe;
    feed.appendChild(el(`<div class="news-item k-${n.kind}">
      <div class="news-top"><span class="news-ico">${meta.ico}</span><span class="news-kind">${meta.label}</span><span class="sub">${fmtDate(n.date)}</span></div>
      <strong class="news-title">${esc(n.title)}</strong>
      <div class="news-body">${esc(n.body)}</div>
    </div>`));
  });
  wrap.appendChild(feed);
}
function renderInteractions(){
  const wrap=$("#interactionsBody"); if(!wrap) return; wrap.innerHTML="";
  const head=el(`<div class="panel-head"><h2>Interações &amp; Rivalidades</h2><span class="spacer"></span></div>`);
  head.appendChild(btn("🔥 Gerar provocações","primary",()=>{ generateInteractions(4); save(); renderAll(); }));
  wrap.appendChild(head);
  wrap.appendChild(el(`<p class="hint">Lutadores provocam para galgar lutas ou cinturão. A resposta depende da personalidade: trash escala, reativo devolve, em paz ignora. Quanto mais quente, mais atenção (popularidade) e rivalidade.</p>`));
  const riv=Object.values(S.rivalries||{}).filter(r=>r.score>0).sort((a,b)=>b.score-a.score).slice(0,6);
  if(riv.length){
    const rb=el(`<div class="div-block"><h3 class="div-title">Maiores rivalidades</h3><div class="riv-list"></div></div>`);
    const rl=rb.querySelector(".riv-list");
    riv.forEach(r=>{
      const a=F(r.a), b=F(r.b); if(!a||!b) return;
      rl.appendChild(el(`<div class="riv-row"><span>${esc(a.name)} × ${esc(b.name)}</span><span class="riv-score">${r.score}</span></div>`));
    });
    wrap.appendChild(rb);
  }
  const list=el(`<div class="inter-feed"></div>`);
  if(!(S.interactions||[]).length) list.appendChild(el(`<div class="empty">Nenhuma interação ainda. Avance o tempo ou gere provocações.</div>`));
  (S.interactions||[]).slice(0,40).forEach(it=>{
    const a=F(it.fromId), b=F(it.toId); if(!a||!b) return;
    const heatLabel=["ignorou","respondeu","escalou"][it.heat];
    list.appendChild(el(`<div class="inter heat${it.heat}">
      <div class="inter-top"><strong>${esc(a.name)}</strong> <span class="person p-${personalityOf(a)}">${PERSON_LABEL[personalityOf(a)]}</span> → <strong>${esc(b.name)}</strong> <span class="person p-${personalityOf(b)}">${PERSON_LABEL[personalityOf(b)]}</span><span class="sub">${fmtDate(it.date)}</span></div>
      <div class="inter-call">${esc(a.name)} ${esc(it.callout)}</div>
      <div class="inter-resp">${esc(b.name)} ${esc(it.response)} <span class="heat-tag">${heatLabel}</span></div>
      <div class="sub">Rivalidade: ${it.rivalry} · ${rivalryStage(it.rivalry)}</div>
    </div>`));
  });
  wrap.appendChild(list);
}

function advanceWeeks(n){
  S.currentDate = addDays(S.currentDate, n*7);
  generateInteractions(n*4);
  weeklyAwards();
  save(); renderAll();
}
function advanceToNextEvent(){
  const upcoming = S.cards
    .filter(c=>c.date>S.currentDate && !cardCompleted(c))
    .sort((a,b)=>a.date.localeCompare(b.date));
  if(!upcoming.length){ alert("Não há evento futuro agendado. Crie um card primeiro."); return; }
  S.currentDate = upcoming[0].date;
  generateInteractions(2);
  save(); renderAll();
}

function cardCompleted(c){ return c.fights.length>0 && c.fights.every(f=>f.result); }
function cardStatus(c){
  if(cardCompleted(c)) return "completed";
  if(S.currentDate>=c.date) return "awaiting";
  return "scheduled";
}
function cardAvgPop(c){
  const ids=[]; c.fights.forEach(f=>{ids.push(f.aId,f.bId);});
  const fs=ids.map(F).filter(Boolean);
  if(!fs.length) return 0;
  return fs.reduce((s,f)=>s+f.pop,0)/fs.length;
}
function cardHasTitle(c){ return c.fights.some(f=>f.isTitle); }

// Classificação automática do card (editável pelo usuário).
function suggestCard(c){
  const avg=cardAvgPop(c), title=cardHasTitle(c);
  let type;
  if(title || avg>=80) type="numbered";
  else if(avg>=65) type="espn";
  else type="fn";
  return { type, avg, title };
}
function lastName(f){ return f.name.replace(/\s+(Jr\.?|Sr\.?|III|II)$/i,"").split(" ").slice(-1)[0]; }
function normName(s){ return String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^a-z0-9 ]/g,"").replace(/\s+/g," ").trim().replace(/ (jr|sr|iii|ii)$/,""); }
function photoOf(f){ return (window.UFC_PHOTOS||{})[normName(f.name)]||null; }
function initials(f){ const p=f.name.replace(/\s+(Jr\.?|Sr\.?)$/i,"").split(" "); return ((p[0]||"?")[0]+(p[p.length-1]||"?")[0]).toUpperCase(); }
function fighterVisual(f){
  const u=photoOf(f), ini=initials(f);
  if(u) return `<img class="ev-photo" src="${u}" alt="${esc(f.name)}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';"><span class="ev-avatar" style="display:none">${ini}</span>`;
  return `<span class="ev-avatar" style="display:flex">${ini}</span>`;
}
function mainEventOf(c){ return c.fights.length?c.fights[c.fights.length-1]:null; }
function matchupLabel(c){ const ft=mainEventOf(c); if(!ft) return ""; const a=F(ft.aId),b=F(ft.bId); if(!a||!b) return ""; return (lastName(a)+" X "+lastName(b)).toUpperCase(); }
function fnHeadline(fights){ if(!fights.length) return ""; const ft=fights[fights.length-1]; const a=F(ft.aId),b=F(ft.bId); if(!a||!b) return ""; return (lastName(a)+" X "+lastName(b)).toUpperCase(); }
function eventBadge(c){ if(c.type==="numbered") return "UFC "+c.number; if(c.type==="espn") return "UFC on ESPN "+c.number; return "UFC FIGHT NIGHT"; }
function autoName(type, number, location, headline){
  if(type==="numbered") return "UFC "+number;
  if(type==="espn") return "UFC on ESPN "+number;
  if(headline) return "UFC Fight Night: "+headline;
  return location ? ("UFC Fight Night: "+location) : ("UFC Fight Night "+number);
}

function newCardDraft(date){
  return { id:null, date:date||addDays(S.currentDate,7), location:"", fights:[], name:"", type:null, number:null };
}

/* ---------- GERAÇÃO AUTOMÁTICA DE CARD ----------
   Critérios em ordem de peso:
   1) disponibilidade real (descanso + sem outro card próximo)
   2) ranking + performance recente (sequência, finalizações)
   3) apelo comercial (popularidade, ajustado ao tipo de card)
   4) matchup estilístico (striker x grappler, pressão x counter)
   5) saúde da divisão (ranqueadas, prospecto x veterano, construção, filler)
   6) estrutura (prelims abrem, main card sobe, main event fecha)
   Gera 5 lutas, cada uma dentro da mesma divisão, respeitando o tipo de card. */

function styleOf(f){ return (window.UFC_STYLES&&window.UFC_STYLES[f.name])||"balanced"; }

// 1) Disponibilidade: descanso completo na data e sem outro card não-concluído por perto.
function eligibleForDate(date){
  const busy=new Set();
  S.cards.forEach(c=>{
    if(cardCompleted(c)) return;
    if(Math.abs(daysBetween(c.date,date))<=REST_DAYS){
      c.fights.forEach(ft=>{busy.add(ft.aId);busy.add(ft.bId);});
    }
  });
  return Object.values(S.fighters).filter(f=>restInfo(f,date).eligible && !busy.has(f.id));
}
function finishesRecent(f){
  return f.history.slice(-3).filter(h=>h.result==="win"&&(h.method==="ko"||h.method==="sub")).length;
}
// 5) Papel da luta para equilibrar o card.
function pairRole(a,b,ra,rb){
  if(ra===0||rb===0) return "title";
  if(ra!==null&&rb!==null) return "ranked";
  const vetA=(a.w+a.l)>=20, vetB=(b.w+b.l)>=20;
  const prosA=a.rating>=82&&ra===null, prosB=b.rating>=82&&rb===null;
  if((prosA&&vetB)||(prosB&&vetA)) return "prospect";
  if(a.pop>=55&&b.pop>=55) return "build";
  return "filler";
}
function scorePair(a,b,targetType){
  const ra=rankOf(a.id), rb=rankOf(b.id);
  const ea=effRankForUpset(a.id), eb=effRankForUpset(b.id);
  const popAvg=(a.pop+b.pop)/2;
  let s=Math.max(0,12-Math.abs(ea-eb))*1.2;          // 2) proximidade no ranking
  if(ra!==null&&rb!==null) s+=8;                      // 2) luta ranqueada
  s+=(a.streak+b.streak)*1.5 + (finishesRecent(a)+finishesRecent(b))*2; // 2) performance
  const target=targetType==="numbered"?85:targetType==="espn"?72:targetType==="fn"?55:popAvg;
  s+=popAvg*0.35 - Math.abs(popAvg-target)*0.25;      // 3) apelo comercial p/ o tipo
  const sa=styleOf(a), sb=styleOf(b);                 // 4) contraste estilístico
  const contrast=(sa==="striker"&&(sb==="grappler"||sb==="wrestler"))||(sb==="striker"&&(sa==="grappler"||sa==="wrestler"))
    ||(sa==="pressure"&&sb==="counter")||(sb==="pressure"&&sa==="counter");
  if(contrast) s+=6;
  s+=Math.max(0,8-Math.abs(a.rating-b.rating))*0.5;   // competitividade
  s+=rivalryScore(a,b)*0.15;                          // rivalidade vende luta
  // progressão de carreira: quem vem vencendo sobe de nível; perdedor pouco popular rebuild
  if(a.streak>=2 && ra!==null && rb!==null && rb<ra) s+=4;
  if(b.streak>=2 && ra!==null && rb!==null && ra<rb) s+=4;
  if(a.streak<=-2 && a.pop<60 && b.pop<60) s+=3;
  if(b.streak<=-2 && b.pop<60 && a.pop<60) s+=3;
  const role=pairRole(a,b,ra,rb);
  if(role==="title") s+=20;
  const intensity=popAvg + (role==="title"?100:0) + (ra!==null&&rb!==null?15:0) + Math.max(0,12-Math.abs(ea-eb)) + rivalryScore(a,b)*0.1;
  return {a,b,score:s,role,popAvg,intensity,isTitle:role==="title"};
}
function generateCardDraft(date,targetType){
  const pool=eligibleForDate(date);
  if(pool.length<10) return null;
  const byDiv={};
  pool.forEach(f=>{(byDiv[f.div]=byDiv[f.div]||[]).push(f);});
  let pairs=[];
  for(const div in byDiv){
    const fs=byDiv[div];
    for(let i=0;i<fs.length;i++)for(let j=i+1;j<fs.length;j++) pairs.push(scorePair(fs[i],fs[j],targetType));
  }
  // cinturão por tipo: numerado até 2, ESPN até 1, Fight Night nenhum
  const titleCap = targetType==="numbered"?2 : targetType==="espn"?1 : 0;
  if(targetType==="fn") pairs=pairs.filter(p=>!p.isTitle);
  if(!pairs.length) return null;
  pairs.sort((x,y)=>y.score-x.score);
  // Estrelas (pop>=80) são espalhadas pelos eventos do ano, nunca empilhadas:
  // numerado até 3 (main+co-main), ESPN até 2, Fight Night até 1.
  const starCap = targetType==="numbered"?3 : targetType==="espn"?2 : 1;
  const isStar=f=>f.pop>=80;
  const used=new Set(), divCount={}, chosen=[]; let titles=0;
  const starIds=new Set(); let starCount=0;
  const divCap=2; // não empilhar o card numa única divisão
  const newStars=p=>[p.a,p.b].filter(f=>isStar(f)&&!starIds.has(f.id)).length;
  const canTake=p=>!used.has(p.a.id)&&!used.has(p.b.id)&&(divCount[p.a.div]||0)<divCap
    &&(!p.isTitle||titles<titleCap)&&(starCount+newStars(p)<=starCap)
    &&(p.isTitle||!isRepeat(p.a,p.b)); // não repetir a última luta (exceto cinturão)
  const take=p=>{chosen.push(p);used.add(p.a.id);used.add(p.b.id);divCount[p.a.div]=(divCount[p.a.div]||0)+1;
    if(p.isTitle)titles++;
    [p.a,p.b].forEach(f=>{if(isStar(f)&&!starIds.has(f.id)){starIds.add(f.id);starCount++;}});};
  // 6) main event: cinturão no numerado, senão o de maior apelo
  let main = targetType==="numbered" ? pairs.find(p=>p.isTitle&&canTake(p)) : null;
  if(!main) main=pairs.find(p=>canTake(p));
  if(main) take(main);
  // co-main: a segunda maior luta
  if(chosen.length<5){ const co=pairs.find(p=>canTake(p)); if(co) take(co); }
  // 5) undercard (prelims/main card): ranqueada, prospecto x veterano, construção —
  //    de preferência SEM estrelas, para não empilhar nomes grandes no mesmo evento.
  for(const role of ["ranked","prospect","build"]){
    if(chosen.length>=5) break;
    const p=pairs.find(x=>x.role===role&&canTake(x)&&newStars(x)===0)||pairs.find(x=>x.role===role&&canTake(x));
    if(p) take(p);
  }
  while(chosen.length<5){
    const p=pairs.find(x=>canTake(x)&&newStars(x)===0)||pairs.find(x=>canTake(x));
    if(!p) break; take(p);
  }
  if(chosen.length<5) return null;
  // 6) estrutura: intensidade crescente; a mais forte (cinturão no numerado) fecha como main event
  const ordered=chosen.slice().sort((x,y)=>x.intensity-y.intensity);
  const draft=newCardDraft(date);
  draft.type=targetType;
  draft.fights=ordered.map((p,i)=>({id:"gen"+Date.now()+"_"+i,aId:p.a.id,bId:p.b.id,isTitle:p.isTitle,result:null}));
  return draft;
}
function openAutoCard(){
  const body=el(`<div class="auto-card"></div>`);
  body.appendChild(el(`<p class="hint">Gera 5 lutas por disponibilidade, ranking/performance, apelo comercial, estilo e saúde da divisão, dentro do tipo de card escolhido. Você revisa/edita antes de salvar.</p>`));
  body.appendChild(el(`<div class="form-row"><label>Data do card</label><input type="date" id="acDate" value="${addDays(S.currentDate,7)}"></div>`));
  body.appendChild(el(`<div class="form-row"><label>Tipo de card</label><select id="acType"><option value="numbered">UFC numerado (PPV)</option><option value="espn">UFC on ESPN</option><option value="fn">UFC Fight Night</option></select></div>`));
  const gen=btn("Gerar 5 lutas","primary",()=>{
    const date=$("#acDate").value, type=$("#acType").value;
    const d=generateCardDraft(date,type);
    if(!d){ alert("Não há lutadores elegíveis suficientes para 5 lutas nesta data. Avance o tempo no calendário para liberar o descanso."); return; }
    draft=d; closeModal(); renderCardEditor();
  });
  openModal(modalShell("Gerar card automático", body, [btn("Cancelar","ghost",closeModal),gen]));
}

// Validação de um confronto: descanso na data do card + não repetir no card.
function validateFight(card, aId, bId, ignoreFightId){
  const errs=[];
  if(!aId||!bId) errs.push("Selecione os dois lutadores.");
  if(aId && aId===bId) errs.push("O lutador não pode lutar contra si mesmo.");
  for(const id of [aId,bId]){
    if(!id) continue;
    const f=F(id); if(!f) continue;
    const r=restInfo(f, card.date);
    if(!r.eligible) errs.push(f.name+" não completou o descanso para "+fmtDate(card.date)+".");
    const dup = card.fights.some(ft=>ft.id!==ignoreFightId && (ft.aId===id||ft.bId===id));
    if(dup) errs.push(f.name+" já está em outra luta deste card.");
  }
  if(aId&&bId){
    const fa=F(aId), fb=F(bId);
    if(fa.div!==fb.div) errs.push("Aviso: lutadores de divisões diferentes (peso combinado).");
  }
  return errs;
}

function saveCard(draft, overrideName, overrideType){
  if(draft.fights.length<CFG.minFights){ alert("O card precisa de pelo menos "+CFG.minFights+" lutas."); return false; }
  if(draft.fights.length>CFG.maxFights){ alert("Máximo de "+CFG.maxFights+" lutas."); return false; }
  for(const ft of draft.fights){
    const errs=validateFight(draft, ft.aId, ft.bId, ft.id).filter(e=>!e.startsWith("Aviso"));
    if(errs.length){ alert("Corrija: "+errs.join(" ")); return false; }
  }
  const sug=suggestCard(draft);
  const type=overrideType||sug.type;
  let number=draft.number, name=draft.name;
  const isNew = draft.id===null;
  if(isNew || number===null){
    number = type==="numbered"?S.counters.numbered : type==="espn"?S.counters.espn : S.counters.fightNight;
    if(isNew){
      if(type==="numbered") S.counters.numbered++;
      else if(type==="espn") S.counters.espn++;
      else S.counters.fightNight++;
    }
  }
  name = (overrideName && overrideName.trim()) ? overrideName.trim() : autoName(type, number, draft.location, fnHeadline(draft.fights));
  if(isNew){
    draft.id = "card"+(S.nextCardId++);
    draft.fights.forEach(ft=>{ if(!ft.id) ft.id="f"+(S.nextFightId++); });
    S.cards.push({ id:draft.id, date:draft.date, location:draft.location, name, type, number,
      fights:draft.fights.map(ft=>({id:ft.id,aId:ft.aId,bId:ft.bId,isTitle:!!ft.isTitle,result:null})) });
  }else{
    const c=S.cards.find(x=>x.id===draft.id);
    c.date=draft.date; c.location=draft.location; c.name=name; c.type=type; c.number=number;
    c.fights=draft.fights.map(ft=>({id:ft.id,aId:ft.aId,bId:ft.bId,isTitle:!!ft.isTitle,result:ft.result||null}));
  }
  save(); return true;
}

function deleteCard(id){
  const c=S.cards.find(x=>x.id===id);
  if(c && c.fights.some(f=>f.result)){ if(!confirm("Este card já tem resultados. Remover mesmo assim?")) return; }
  S.cards=S.cards.filter(x=>x.id!==id);
  S.results=S.results.filter(r=>r.eventId!==id);
  save(); renderAll();
}

// Inserir resultado de uma luta → atualiza cartel, pontos, ranking, P4P, descanso.
/* ---------- SIMULAÇÃO DE LUTAS ----------
   Probabilidade ponderada pelas qualidades (rating + momento + ranking +
   finalizações recentes), pendendo ao melhor, mas com upset possível. */
function fightRating(f){
  let r=f.rating;
  r+=Math.max(-3,Math.min(3,f.streak*0.7));        // momento (sequência)
  const rk=rankOf(f.id);
  if(rk===0) r+=2; else if(rk!==null&&rk<=5) r+=1; // topo do ranking
  r+=finishesRecent(f)*0.5;                         // finalizações recentes
  return r;
}
function winProb(a,b){
  const ra=fightRating(a), rb=fightRating(b);
  return 1/(1+Math.pow(10,(rb-ra)/12)); // Elo-like: +10 de rating ~ 85%
}
function simulateOutcome(a,b,isTitle){
  const winner = Math.random()<winProb(a,b) ? a : b;
  const gap=Math.abs(fightRating(a)-fightRating(b));
  const wStyle=styleOf(winner);
  let pFinish=0.38 + gap*0.012;
  if(wStyle==="striker"||wStyle==="grappler"||wStyle==="wrestler") pFinish+=0.10;
  pFinish=Math.max(0.15,Math.min(0.8,pFinish));
  const maxRounds=isTitle?5:3;
  let method,round,time;
  if(Math.random()<pFinish){
    const ko=(wStyle==="grappler"||wStyle==="wrestler") ? Math.random()<0.25 : Math.random()<0.75;
    method=ko?"ko":"sub";
    round=1+Math.floor(Math.random()*Math.random()*maxRounds); // rounds cedo mais prováveis
    const sec=Math.floor(Math.random()*300);
    time=Math.floor(sec/60)+":"+String(sec%60).padStart(2,"0");
  }else{
    method=Math.random()<0.72?"ud":"sd";
    round=maxRounds; time="5:00";
  }
  return {winnerId:winner.id, method, round, time};
}
function simulateFight(cardId,fightId){
  const c=S.cards.find(x=>x.id===cardId); if(!c) return;
  const ft=c.fights.find(x=>x.id===fightId); if(!ft||ft.result) return;
  if(S.currentDate<c.date){ alert("Avance o tempo até a data do card antes de simular."); return; }
  const o=simulateOutcome(F(ft.aId),F(ft.bId),ft.isTitle);
  enterResult(cardId,fightId,o.winnerId,o.method,o.round,o.time);
}
function simulateCard(cardId){
  const c=S.cards.find(x=>x.id===cardId); if(!c) return;
  if(S.currentDate<c.date){ alert("Avance o tempo até a data do card antes de simular."); return; }
  c.fights.forEach(ft=>{ if(!ft.result) simulateFight(cardId,ft.id); });
}

/* ---------- CRITÉRIOS DO RANKING (painel de mídia simulado) ----------
   O UFC real vota por painel de mídia; aqui traduzimos em critérios objetivos:
   vitória + qualidade do oponente + finalização + cinturão + sequência;
   derrota pesa conforme quem venceu; inatividade decai. Tudo em CFG.ranking. */
function oppQuality(lRank){
  const R=CFG.ranking;
  if(lRank===0) return R.oppChamp;
  if(lRank!==null) return Math.max(2,17-lRank);
  return R.oppUnranked;
}
function pushPointsLog(f,date,d,reason){
  if(!f.pointsLog) f.pointsLog=[];
  f.pointsLog.unshift({date,d,reason});
  if(f.pointsLog.length>20) f.pointsLog.length=20;
}
function scoreWin(w,method,isTitle,lRank,wasChamp){
  const R=CFG.ranking;
  let d=R.winBase; const rs=[`vitória +${R.winBase}`];
  const oq=oppQuality(lRank); d+=oq;
  rs.push(`vs ${lRank===0?"campeão":lRank!==null?"#"+lRank:"não-ranqueado"} +${oq}`);
  if(method==="ko"||method==="sub"){ d+=R.finish; rs.push(`finalização +${R.finish}`); }
  else if(method==="ud"){ d+=R.ud; rs.push(`decisão unânime +${R.ud}`); }
  if(isTitle){ const t=wasChamp?R.titleDef:R.titleWin; d+=t; rs.push(wasChamp?`defesa de cinturão +${t}`:`conquista de cinturão +${t}`); }
  const sb=Math.min(R.streakCap, w.streak*R.streakPer);
  if(sb>0){ d+=sb; rs.push(`sequência ${w.streak}V +${sb}`); }
  return {d, reason:rs.join(" · ")};
}
function scoreLoss(wRank,lRank){
  const R=CFG.ranking;
  let d=R.lossBase; const rs=[`derrota ${R.lossBase}`];
  if(wRank===null){ d+=R.lossToUnranked; rs.push(`p/ não-ranqueado ${R.lossToUnranked}`); }
  else if(lRank!==null && lRank>wRank){ d+=R.lossToLower; rs.push(`p/ pior ranqueado ${R.lossToLower}`); }
  else { d+=R.lossToAbove; rs.push(`p/ superior/campeão ${R.lossToAbove}`); }
  return {d, reason:rs.join(" · ")};
}

function enterResult(cardId, fightId, winnerId, method, round, time){
  const c=S.cards.find(x=>x.id===cardId); if(!c) return;
  const ft=c.fights.find(x=>x.id===fightId); if(!ft||ft.result) return;
  if(S.currentDate < c.date){ alert("Avance o tempo até a data do card ("+fmtDate(c.date)+") antes de inserir resultados."); return; }
  // 1º resultado deste card: congela o ranking pré-evento para os marcadores +/−
  if(!c.fights.some(f=>f.result)) S.rankBase=snapshotRanks();
  const a=F(ft.aId), b=F(ft.bId);
  const isDraw = winnerId==="draw";
  const winner = isDraw?null:F(winnerId);
  const loser = isDraw?null:(winner.id===a.id?b:a);
  // ranks ANTES da luta (para bônus de upset / top5)
  const wRankBefore = winner?effRankForUpset(winner.id):null;
  const lRankBefore = loser?effRankForUpset(loser.id):null;
  const wr = winner?rankOf(winner.id):null;
  const lr = loser?rankOf(loser.id):null;
  const wasChampW = winner? S.champions[winner.div]===winner.id : false;

  if(isDraw){
    a.d++; b.d++; a.streak=0; b.streak=0;
    a.points+=CFG.ranking.draw; b.points+=CFG.ranking.draw;
    pushPointsLog(a,c.date,CFG.ranking.draw,"empate +"+CFG.ranking.draw);
    pushPointsLog(b,c.date,CFG.ranking.draw,"empate +"+CFG.ranking.draw);
  }else{
    winner.w++; loser.l++;
    winner.streak = winner.streak>0 ? winner.streak+1 : 1;
    loser.streak  = loser.streak<0 ? loser.streak-1 : -1;
    const sw=scoreWin(winner,method,ft.isTitle,lr,wasChampW);
    winner.points+=sw.d; pushPointsLog(winner,c.date,sw.d,sw.reason);
    const sl=scoreLoss(wr,lr);
    loser.points+=sl.d; pushPointsLog(loser,c.date,sl.d,sl.reason);
    if(lr!==null&&lr<=5) winner.top5Wins++; // vitória sobre top 5
    // Cinturão: campeão só perde se perder a luta (mesma divisão).
    if(S.champions[loser.div]===loser.id && winner.div===loser.div){
      S.champions[loser.div]=winner.id;
    }
  }
  a.lastFightDate=c.date; b.lastFightDate=c.date;
  const hist={date:c.date, eventId:c.id, eventName:c.name, method, round:round||null, time:time||null};
  a.history.push(Object.assign({opponentId:b.id, result:isDraw?"draw":(winner.id===a.id?"win":"loss")}, hist));
  b.history.push(Object.assign({opponentId:a.id, result:isDraw?"draw":(winner.id===b.id?"win":"loss")}, hist));
  ft.result={ winnerId: isDraw?"draw":winner.id, method, round:round||null, time:time||null };
  S.results.push({ id:"r"+(S.nextResultId++), date:c.date, eventId:c.id, eventName:c.name,
    aId:a.id, bId:b.id, winnerId:ft.result.winnerId, method, round:round||null, time:time||null });
  // Popularidade dinâmica: vitória/finalização/cinturão sobe; derrota desce um pouco.
  if(!isDraw){
    adjustPop(winner, 2 + ((method==="ko"||method==="sub")?2:0) + (ft.isTitle?1:0));
    adjustPop(loser, -2);
    addRivalry(a,b, method==="sd"?12:8); // luta lutada constrói rivalidade
  }else{ adjustPop(a,1); adjustPop(b,1); addRivalry(a,b,6); }
  postFightNews(c,ft,a,b,winner,loser,isDraw,method,wRankBefore,lRankBefore);
  if(cardCompleted(c) && !c.completedDate) c.completedDate=S.currentDate;
  save();
}

/* ----- CRUD de lutadores (adicionar / editar / trocar divisão / remover) ----- */

function addFighter(data){
  const name=data.name.trim();
  if(!name){ alert("Informe o nome."); return false; }
  let id=slug(data.div,name), n=2;
  while(S.fighters[id]){ id=slug(data.div,name)+"-"+(n++); }
  S.fighters[id]={ id, name, div:data.div, rating:data.rating, pop:data.pop,
    w:data.w||0, l:data.l||0, d:data.d||0, streak:0, lastFightDate:null,
    points:Math.round(data.rating*0.4+data.pop*0.05), top5Wins:0, history:[], custom:true, tag:"CAF" };
  save(); return true;
}
function editFighter(id, data){
  const f=F(id); if(!f) return;
  f.name=data.name.trim()||f.name; f.rating=data.rating; f.pop=data.pop;
  f.w=data.w; f.l=data.l; f.d=data.d;
  save();
}
function changeDivision(id, newDiv){
  const f=F(id); if(!f||f.div===newDiv) return;
  const oldDiv=f.div;
  // remove o cinturão da divisão antiga se era campeão
  if(S.champions[oldDiv]===id) S.champions[oldDiv]=null;
  let newId=slug(newDiv,f.name), n=2;
  while(S.fighters[newId] && newId!==id){ newId=slug(newDiv,f.name)+"-"+(n++); }
  delete S.fighters[id];
  f.id=newId; f.div=newDiv;
  S.fighters[newId]=f;
  // atualiza referências em cards/results/histórico
  const remap=x=>x===id?newId:x;
  S.cards.forEach(c=>c.fights.forEach(ft=>{ft.aId=remap(ft.aId);ft.bId=remap(ft.bId); if(ft.result&&ft.result.winnerId!=="draw")ft.result.winnerId=remap(ft.result.winnerId);}));
  S.results.forEach(r=>{r.aId=remap(r.aId);r.bId=remap(r.bId); if(r.winnerId!=="draw")r.winnerId=remap(r.winnerId);});
  Object.values(S.fighters).forEach(o=>o.history.forEach(h=>{h.opponentId=remap(h.opponentId);}));
  save();
}
function removeFighter(id){
  const f=F(id); if(!f) return;
  if(!confirm("Remover "+f.name+" do roster?")) return;
  if(S.champions[f.div]===id) S.champions[f.div]=null;
  delete S.fighters[id];
  save();
}
function setChampion(div,id){ S.champions[div]=id; save(); }

/* ---------- 4. RENDERIZAÇÃO ---------- */

const $=sel=>document.querySelector(sel);
function el(html){ const t=document.createElement("template"); t.innerHTML=html.trim(); return t.content.firstChild; }
function esc(s){ return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }

function renderAll(){
  $("#simDate").textContent = fmtDate(S.currentDate);
  renderNav();
  renderRankings(); renderP4P(); renderCards(); renderCalendar(); renderFighters(); renderResults(); renderInteractions(); renderNews();
  document.querySelectorAll(".tab-panel").forEach(p=>p.classList.toggle("active", p.id==="tab-"+activeTab));
}
function renderNav(){
  document.querySelectorAll(".nav-btn").forEach(b=>b.classList.toggle("active", b.dataset.tab===activeTab));
}
function switchTab(t){ activeTab=t; renderAll(); window.scrollTo(0,0); }

function champBadge(f){ return S.champions[f.div]===f.id ? '<span class="belt" title="Campeão">🏆</span>' : ""; }

function renderRankings(){
  const wrap=$("#rankingsBody"); wrap.innerHTML="";
  const sel=$("#rankDivFilter");
  sel.innerHTML='<option value="ALL">Todas as divisões</option>'+DIVS.map(d=>`<option value="${d.key}">${d.name}</option>`).join("");
  sel.value=rankDivFilter;
  wrap.appendChild(el(`<details class="rank-explain"><summary>ℹ️ Como o ranking move</summary><div class="explain-body">
    <p><strong>Vitória soma</strong> — e soma mais contra oponente melhor ranqueado, por finalização ou valendo cinturão. <strong>Derrota tira</strong> — e tira mais se for para alguém abaixo de você. <strong>Quem não luta cai</strong> com o tempo. Sequência de vitórias dá bônus. O campeão só perde o posto se perder a luta.</p>
    <p class="sub">Abra a ficha de um lutador para ver o motivo de cada ponto.</p>
  </div></details>`));
  const divs = rankDivFilter==="ALL"?DIVS:DIVS.filter(d=>d.key===rankDivFilter);
  for(const d of divs){
    const {champ,ranked,others}=getRanking(d.key);
    const box=el(`<div class="div-block"><h3 class="div-title">${d.name}</h3><div class="rank-list"></div></div>`);
    const list=box.querySelector(".rank-list");
    if(champ){
      list.appendChild(rankRow(champ,0,true));
    }
    ranked.forEach((f,i)=>list.appendChild(rankRow(f,i+1,false)));
    if(!champ && !ranked.length) list.appendChild(el(`<div class="empty">Sem lutadores nesta divisão.</div>`));
    if(others.length){
      const det=el(`<details class="others"><summary>Outros (${others.length})</summary><div class="rank-list"></div></details>`);
      const ol=det.querySelector(".rank-list");
      others.sort((a,b)=>effPoints(b)-effPoints(a)).forEach(f=>ol.appendChild(rankRow(f,null,false)));
      box.appendChild(det);
    }
    wrap.appendChild(box);
  }
}
function rankRow(f,rank,isChamp){
  const r=rank===null?"—":rank;
  const mv=rankDeltaOf(f.id);
  const mvHtml=mv?`<span class="rank-move ${mv.cls}">${mv.t}</span>`:"";
  return el(`<div class="rank-row ${isChamp?"champ":""}" data-fid="${f.id}">
    <span class="rank-pos">${isChamp?"🏆":r}</span>
    <span class="rank-name">${esc(f.name)} ${champBadge(f)} ${f.streak>=3?'<span class="hot-tag">🔥</span>':""} ${mvHtml}</span>
    <span class="rank-pts">${effPoints(f).toFixed(1)} pts</span>
    <span class="rank-rec">${record(f)}</span>
    <span class="rank-streak">${streakTxt(f)}</span>
  </div>`);
}

function renderP4P(){
  const wrap=$("#p4pBody"); wrap.innerHTML="";
  const list=getP4P();
  const box=el(`<div class="div-block"><h3 class="div-title">Pound-for-Pound — Top ${CFG.p4pSize}</h3><div class="rank-list"></div></div>`);
  const rl=box.querySelector(".rank-list");
  list.forEach((f,i)=>{
    rl.appendChild(el(`<div class="rank-row p4p" data-fid="${f.id}">
      <span class="rank-pos">${i+1}</span>
      <span class="rank-name">${esc(f.name)} ${champBadge(f)}<small class="sub">${divShort(f.div)}</small></span>
      <span class="rank-pts">${p4pScore(f).toFixed(1)}</span>
      <span class="rank-rec">${record(f)}</span>
    </div>`));
  });
  wrap.appendChild(box);
  wrap.appendChild(el(`<p class="hint">P4P = (pontos×${CFG.p4p.divPointsMult}) + (rating×${CFG.p4p.ratingMult}) + (pop×${CFG.p4p.popMult}) + (vitórias s/ top5×${CFG.p4p.top5WinBonus}) + (campeão +${CFG.p4p.champBonus}).</p>`));
}

// Card concluído há pelo menos 1 semana sai da exibição (resultados permanecem).
function cardHidden(c){
  if(!cardCompleted(c)) return false;
  const done=c.completedDate||c.date;
  return daysBetween(done,S.currentDate)>=7;
}
function renderCards(){
  const wrap=$("#cardsBody"); wrap.innerHTML="";
  const all=[...S.cards].sort((a,b)=>a.date.localeCompare(b.date));
  const cards=all.filter(c=>!cardHidden(c));
  const hiddenN=all.length-cards.length;
  if(!cards.length) wrap.appendChild(el(`<div class="empty">Nenhum card ativo. Crie ou gere um card.${hiddenN?" ("+hiddenN+" concluídos ocultados)":""}</div>`));
  for(const c of cards){
    const st=cardStatus(c);
    const stLabel={scheduled:"Agendado",awaiting:"Aguardando resultados",completed:"Concluído"}[st];
    const me=mainEventOf(c); const a=me?F(me.aId):null, b=me?F(me.bId):null;
    const title=matchupLabel(c)||c.name;
    const card=el(`<div class="event-card ${st}">
      <div class="event-top">
        <div class="event-badge ${c.type}">${esc(eventBadge(c))}</div>
        <div class="event-fight">
          <div class="ev-fighter">${a?fighterVisual(a):""}<span class="ev-name">${a?esc(lastName(a).toUpperCase()):""}</span></div>
          <div class="ev-vs">VS</div>
          <div class="ev-fighter">${b?fighterVisual(b):""}<span class="ev-name">${b?esc(lastName(b).toUpperCase()):""}</span></div>
        </div>
        <div class="event-info">
          <strong class="event-title">${esc(title)}</strong>
          <div class="sub">${fmtDate(c.date)}${c.location?" · "+esc(c.location):""} · ${c.fights.length} lutas</div>
          <span class="status ${st}">${stLabel}</span>
          <div class="card-actions"></div>
        </div>
      </div>
      <div class="card-fights"></div>
    </div>`);
    const fl=card.querySelector(".card-fights");
    c.fights.forEach((ft,idx)=>{
      const fa=F(ft.aId), fb=F(ft.bId);
      const res=ft.result?resultShort(ft):"vs";
      const slot=fightSlotLabel(idx,c.fights.length);
      const dv=fa?divShort(fa.div):"";
      const riv=(fa&&fb)?rivalryScore(fa,fb):0;
      const rivTag=riv>=40?`<span class="riv-tag">🔥 ${riv}</span>`:"";
      fl.appendChild(el(`<div class="mini-fight ${ft.isTitle?"title":""}"><span class="slot">${slot}</span><span class="div-tag">${dv}</span>${rivTag}${ft.isTitle?"🏆 ":""}${esc(fa?fa.name:"?")} <span class="vs">${res}</span> ${esc(fb?fb.name:"?")}</div>`));
    });
    const act=card.querySelector(".card-actions");
    if(st==="scheduled") act.appendChild(btn("Editar","ghost",()=>openCardEditor(c.id)));
    if(st==="awaiting") act.appendChild(btn("🎲 Simular card","ghost",()=>{simulateCard(c.id); renderAll();}));
    if(st==="awaiting"||st==="completed") act.appendChild(btn("Inserir resultados","primary",()=>openResults(c.id)));
    act.appendChild(btn("Excluir","danger",()=>deleteCard(c.id)));
    wrap.appendChild(card);
  }
  if(hiddenN) wrap.appendChild(el(`<div class="hint">${hiddenN} card(s) concluído(s) há +1 semana ocultados — resultados mantidos na aba Resultados.</div>`));
}
function resultShort(ft){
  if(!ft.result) return "vs";
  if(ft.result.winnerId==="draw") return "empate";
  const w=F(ft.result.winnerId);
  const m={ko:"KO",sub:"FIN",ud:"DEC",sd:"DEC-S",dq:"DQ",draw:"EMP"}[ft.result.method]||"";
  return "→ "+(w?w.name.split(" ").slice(-1)[0]:"?")+" ("+m+")";
}
function btn(label,cls,onclick){
  const b=el(`<button class="btn ${cls||""}">${label}</button>`);
  if(typeof onclick==="function") b.addEventListener("click",onclick);
  return b;
}

function renderCalendar(){
  const wrap=$("#calendarBody"); wrap.innerHTML="";
  const cur=parseD(S.currentDate);
  const y=cur.getFullYear(), m=cur.getMonth();
  const first=new Date(y,m,1), startDow=(first.getDay()+6)%7; // segunda=0
  const daysIn=new Date(y,m+1,0).getDate();
  const monthName=cur.toLocaleDateString("pt-BR",{month:"long",year:"numeric"});
  const eventsByDate={};
  S.cards.forEach(c=>{ (eventsByDate[c.date]=eventsByDate[c.date]||[]).push(c); });
  let grid=`<div class="cal-head"><strong>${monthName}</strong></div><div class="cal-grid">`;
  ["S","T","Q","Q","S","S","D"].forEach(d=>grid+=`<div class="cal-dow">${d}</div>`);
  for(let i=0;i<startDow;i++) grid+=`<div class="cal-cell empty"></div>`;
  for(let d=1;d<=daysIn;d++){
    const ds=iso(new Date(y,m,d));
    const evs=eventsByDate[ds]||[];
    const isToday=ds===S.currentDate;
    grid+=`<div class="cal-cell ${isToday?"today":""} ${evs.length?"has-event":""}"><span class="cal-day">${d}</span>${evs.map(e=>`<span class="cal-ev" title="${esc(e.name)}">${esc(e.name.replace("UFC ",""))}</span>`).join("")}</div>`;
  }
  grid+=`</div>`;
  wrap.appendChild(el(grid));
  // próximos eventos
  const upcoming=S.cards.filter(c=>c.date>=S.currentDate).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,5);
  const up=el(`<div class="div-block"><h3 class="div-title">Próximos eventos</h3><div class="up-list"></div></div>`);
  const ul=up.querySelector(".up-list");
  if(!upcoming.length) ul.appendChild(el(`<div class="empty">Nenhum evento futuro.</div>`));
  upcoming.forEach(c=>ul.appendChild(el(`<div class="up-row"><strong>${esc(c.name)}</strong><span>${fmtDate(c.date)}</span></div>`)));
  wrap.appendChild(up);
  // descanso
  const resting=Object.values(S.fighters).filter(f=>f.lastFightDate && !restInfo(f).eligible)
    .sort((a,b)=>restInfo(a).remainingDays-restInfo(b).remainingDays).slice(0,12);
  const rb=el(`<div class="div-block"><h3 class="div-title">Em descanso</h3><div class="rest-list"></div></div>`);
  const rl=rb.querySelector(".rest-list");
  if(!resting.length) rl.appendChild(el(`<div class="empty">Todos elegíveis.</div>`));
  resting.forEach(f=>rl.appendChild(el(`<div class="rest-row" data-fid="${f.id}"><span>${esc(f.name)}</span><span class="sub">${restLabel(f)}</span></div>`)));
  wrap.appendChild(rb);
}

function renderFighters(){
  const wrap=$("#fightersBody"); wrap.innerHTML="";
  const q=fighterSearch.toLowerCase();
  let list=Object.values(S.fighters);
  if(q) list=list.filter(f=>f.name.toLowerCase().includes(q));
  list.sort((a,b)=>a.name.localeCompare(b.name));
  $("#fighterCount").textContent=list.length+" lutadores";
  const box=el(`<div class="fighter-list"></div>`);
  list.forEach(f=>{
    const rk=rankOf(f.id);
    box.appendChild(el(`<div class="fighter-row" data-fid="${f.id}">
      <span class="f-name">${esc(f.name)} ${champBadge(f)} ${f.tag?'<span class="tag '+f.tag+'">'+f.tag+'</span>':""}</span>
      <span class="f-div sub">${divShort(f.div)}</span>
      <span class="f-rank">${rk===null?"—":(rk===0?"🏆":"#"+rk)}</span>
      <span class="f-rec">${record(f)}</span>
    </div>`));
  });
  wrap.appendChild(box);
}

function renderResults(){
  const wrap=$("#resultsBody"); wrap.innerHTML="";
  const evSel=$("#resEventFilter");
  const events=[...new Set(S.results.map(r=>r.eventId))];
  evSel.innerHTML='<option value="ALL">Todos os eventos</option>'+events.map(id=>{
    const c=S.cards.find(x=>x.id===id); return `<option value="${id}">${esc(c?c.name:id)}</option>`;
  }).join("");
  evSel.value=resultsFilterEvent;
  let rs=[...S.results].sort((a,b)=>b.date.localeCompare(a.date));
  if(resultsFilterEvent!=="ALL") rs=rs.filter(r=>r.eventId===resultsFilterEvent);
  if(resultsFilterFighter) rs=rs.filter(r=>r.aId===resultsFilterFighter||r.bId===resultsFilterFighter);
  if(!rs.length) wrap.appendChild(el(`<div class="empty">Nenhum resultado inserido ainda.</div>`));
  rs.forEach(r=>{
    const a=F(r.aId), b=F(r.bId);
    const win=r.winnerId==="draw"?null:F(r.winnerId);
    const m={ko:"Nocaute",sub:"Finalização",ud:"Decisão unânime",sd:"Decisão dividida",dq:"Desqualificação",draw:"Empate"}[r.method]||r.method;
    const rt=(r.round?("R"+r.round):"")+(r.time?(" "+r.time):"");
    wrap.appendChild(el(`<div class="result-row">
      <div class="res-top"><strong>${esc(r.eventName)}</strong><span class="sub">${fmtDate(r.date)}</span></div>
      <div class="res-main">${esc(a?a.name:"?")} vs ${esc(b?b.name:"?")}</div>
      <div class="res-win">${r.winnerId==="draw"?"Empate":"Vencedor: "+esc(win?win.name:"?")} · ${m}${rt?" · "+rt:""}</div>
    </div>`));
  });
}

/* ----- MODAIS ----- */
function openModal(node){
  const root=$("#modalRoot"); root.innerHTML="";
  const back=el(`<div class="modal-backdrop"><div class="modal"></div></div>`);
  back.querySelector(".modal").appendChild(node);
  back.addEventListener("click",e=>{ if(e.target===back) closeModal(); });
  root.appendChild(back);
}
function closeModal(){ $("#modalRoot").innerHTML=""; }
function modalShell(title, bodyNode, footerNodes){
  const shell=el(`<div class="modal-shell"><div class="modal-head"><h3>${title}</h3><button class="modal-x">✕</button></div><div class="modal-body"></div><div class="modal-foot"></div></div>`);
  shell.querySelector(".modal-x").addEventListener("click",closeModal);
  shell.querySelector(".modal-body").appendChild(bodyNode);
  const foot=shell.querySelector(".modal-foot");
  (footerNodes||[]).forEach(n=>foot.appendChild(n));
  return shell;
}

/* ----- Editor de card ----- */
let draft=null;
function openCardEditor(cardId){
  if(cardId){
    const c=S.cards.find(x=>x.id===cardId);
    draft={ id:c.id, date:c.date, location:c.location||"", name:c.name, type:c.type, number:c.number,
      fights:c.fights.map(f=>({id:f.id,aId:f.aId,bId:f.bId,isTitle:f.isTitle,result:f.result})) };
  }else{
    draft=newCardDraft();
  }
  renderCardEditor();
}
function renderCardEditor(){
  const body=el(`<div class="editor"></div>`);
  const sug=suggestCard(draft);
  const typeLabel={numbered:"UFC (numerado)",espn:"UFC on ESPN",fn:"UFC Fight Night"};
  const previewNumber = draft.number!==null?draft.number : (sug.type==="numbered"?S.counters.numbered:sug.type==="espn"?S.counters.espn:S.counters.fightNight);
  body.appendChild(el(`<div class="form-row"><label>Data do card</label><input type="date" id="edDate" value="${draft.date}"></div>`));
  body.appendChild(el(`<div class="form-row"><label>Local (opcional, p/ Fight Night)</label><input type="text" id="edLoc" placeholder="Las Vegas" value="${esc(draft.location)}"></div>`));
  const sugBox=el(`<div class="suggest">Sugestão: <strong>${typeLabel[sug.type]}</strong> · popularidade média ${sug.avg.toFixed(0)}${sug.title?" · 🏆 luta de cinturão":""}<br>Nome: <strong>${esc(autoName(sug.type,previewNumber,draft.location,fnHeadline(draft.fights)))}</strong></div>`);
  body.appendChild(sugBox);
  body.appendChild(el(`<div class="form-row"><label>Nome do card (deixe vazio p/ automático)</label><input type="text" id="edName" value="${esc(draft.name||"")}" placeholder="${esc(autoName(sug.type,previewNumber,draft.location,fnHeadline(draft.fights)))}"></div>`));
  const typeSel=el(`<div class="form-row"><label>Tipo (override)</label><select id="edType"><option value="">Automático</option><option value="numbered">UFC numerado</option><option value="espn">UFC on ESPN</option><option value="fn">Fight Night</option></select></div>`);
  body.appendChild(typeSel);
  setTimeout(()=>{ const ts=$("#edType"); if(ts) ts.value=draft.type||""; },0);

  const fightsWrap=el(`<div class="ed-fights"></div>`);
  body.appendChild(fightsWrap);
  draft.fights.forEach((ft,idx)=>fightsWrap.appendChild(fightEditorRow(ft,idx)));
  const addBtn=btn("+ Adicionar luta","ghost",()=>{
    if(draft.fights.length>=CFG.maxFights){ alert("Máximo de "+CFG.maxFights+" lutas."); return; }
    draft.fights.push({id:"tmp"+Date.now()+Math.random(),aId:"",bId:"",isTitle:false,result:null});
    syncEditorInputs(); renderCardEditor();
  });
  body.appendChild(addBtn);
  const eligibleCount=Object.values(S.fighters).filter(f=>restInfo(f,draft.date).eligible).length;
  if(eligibleCount < CFG.minFights*2) body.appendChild(el(`<div class="warn">⚠️ Apenas ${eligibleCount} lutadores elegíveis para esta data. Avance o tempo para liberar mais.</div>`));

  const saveB=btn("Salvar card","primary",()=>{
    syncEditorInputs();
    const ok=saveCard(draft, $("#edName").value, $("#edType").value||null);
    if(ok){ closeModal(); renderAll(); }
  });
  const cancelB=btn("Cancelar","ghost",closeModal);
  openModal(modalShell(draft.id?"Editar card":"Criar novo card", body, [cancelB,saveB]));
  $("#edDate").addEventListener("change",e=>{draft.date=e.target.value; renderCardEditor();});
  $("#edLoc").addEventListener("input",e=>{draft.location=e.target.value;});
}
function syncEditorInputs(){
  const d=$("#edDate"); if(d) draft.date=d.value;
  const l=$("#edLoc"); if(l) draft.location=l.value;
  const n=$("#edName"); if(n) draft.name=n.value;
}
function fightEditorRow(ft,idx){
  const row=el(`<div class="ed-fight"></div>`);
  const opts=eligibleOptions(ft);
  const selA=el(`<select class="ed-sel" data-side="a">${opts(ft.aId)}</select>`);
  const selB=el(`<select class="ed-sel" data-side="b">${opts(ft.bId)}</select>`);
  selA.addEventListener("change",e=>{ft.aId=e.target.value; autoTitle(ft); refreshFightRow(row,ft);});
  selB.addEventListener("change",e=>{ft.bId=e.target.value; autoTitle(ft); refreshFightRow(row,ft);});
  const titleCb=el(`<label class="cb"><input type="checkbox" ${ft.isTitle?"checked":""}> Cinturão</label>`);
  titleCb.querySelector("input").addEventListener("change",e=>{ft.isTitle=e.target.checked;});
  const rm=btn("✕","danger small",()=>{draft.fights=draft.fights.filter(x=>x!==ft); syncEditorInputs(); renderCardEditor();});
  const head=el(`<div class="ed-fight-head"><span>Luta ${idx+1} · ${fightSlotLabel(idx,draft.fights.length)}</span></div>`);
  head.appendChild(rm);
  row.appendChild(head);
  row.appendChild(selA); row.appendChild(el(`<div class="vs-mid">vs</div>`)); row.appendChild(selB);
  row.appendChild(titleCb);
  const msg=el(`<div class="ed-msg"></div>`); row.appendChild(msg);
  refreshFightRow(row,ft);
  return row;
}
function autoTitle(ft){
  if(ft.aId&&ft.bId){
    const a=F(ft.aId),b=F(ft.bId);
    ft.isTitle = (S.champions[a.div]===a.id&&a.div===b.div)||(S.champions[b.div]===b.id&&a.div===b.div);
  }
}
function refreshFightRow(row,ft){
  const msg=row.querySelector(".ed-msg");
  const errs=validateFight(draft,ft.aId,ft.bId,ft.id);
  msg.innerHTML=errs.map(e=>`<div class="${e.startsWith("Aviso")?"warn":"err"}">${esc(e)}</div>`).join("");
  const cb=row.querySelector(".cb input"); if(cb) cb.checked=!!ft.isTitle;
  // aviso de ranking distante
  if(ft.aId&&ft.bId){
    const ra=effRankForUpset(ft.aId), rb=effRankForUpset(ft.bId);
    if(Math.abs(ra-rb)>=10) msg.appendChild(el(`<div class="warn">⚠️ Confronto distante no ranking (#${ra} vs #${rb}).</div>`));
  }
}
function eligibleOptions(selectedId){
  return (cur)=>{
    let html='<option value="">— selecionar —</option>';
    for(const d of DIVS){
      const fs=Object.values(S.fighters).filter(f=>f.div===d.key).sort((a,b)=>effPoints(b)-effPoints(a));
      if(!fs.length) continue;
      html+=`<optgroup label="${d.name}">`;
      fs.forEach(f=>{
        const ok=restInfo(f,draft.date).eligible;
        const rk=rankOf(f.id);
        const label=(rk===0?"🏆 ":rk!==null?("#"+rk+" "):"")+f.name+(ok?"":" (descanso)");
        html+=`<option value="${f.id}" ${f.id===cur?"selected":""} ${!ok&&f.id!==cur?"disabled":""}>${esc(label)}</option>`;
      });
      html+=`</optgroup>`;
    }
    return html;
  };
}

/* ----- Inserir resultados ----- */
function openResults(cardId){
  const c=S.cards.find(x=>x.id===cardId);
  const body=el(`<div class="results-editor"></div>`);
  body.appendChild(el(`<div class="sub" style="margin-bottom:8px">${esc(c.name)} · ${fmtDate(c.date)}</div>`));
  const pending=c.fights.some(ft=>!ft.result);
  if(pending && S.currentDate>=c.date){
    const all=btn("🎲 Simular todas as lutas","primary",()=>{ simulateCard(c.id); closeModal(); renderAll(); openResults(c.id); });
    all.style.marginBottom="12px"; body.appendChild(all);
  }
  c.fights.forEach(ft=>{
    const a=F(ft.aId), b=F(ft.bId);
    const row=el(`<div class="res-fight"></div>`);
    row.appendChild(el(`<div class="res-fight-title">${ft.isTitle?"🏆 ":""}<span class="div-tag">${divShort(a.div)}</span> ${esc(a.name)} vs ${esc(b.name)}</div>`));
    if(ft.result){
      const w=ft.result.winnerId==="draw"?null:F(ft.result.winnerId);
      row.appendChild(el(`<div class="done">✔ ${ft.result.winnerId==="draw"?"Empate":esc(w.name)} · ${ft.result.method}</div>`));
    }else{
      const pa=winProb(a,b);
      const last=n=>esc(n.split(" ").slice(-1)[0]);
      row.appendChild(el(`<div class="odds-row"><span class="odds">${last(a.name)} ${Math.round(pa*100)}% × ${Math.round((1-pa)*100)}% ${last(b.name)}</span></div>`));
      const winSel=el(`<select class="big"><option value="">Vencedor…</option><option value="${a.id}">${esc(a.name)}</option><option value="${b.id}">${esc(b.name)}</option><option value="draw">Empate</option></select>`);
      const methSel=el(`<select class="big"><option value="ko">Nocaute (KO/TKO)</option><option value="sub">Finalização</option><option value="ud">Decisão unânime</option><option value="sd">Decisão dividida</option><option value="dq">Desqualificação</option><option value="draw">Empate</option></select>`);
      const roundIn=el(`<input type="number" min="1" max="5" placeholder="Round" class="small-in">`);
      const timeIn=el(`<input type="text" placeholder="Tempo (ex 2:35)" class="small-in">`);
      const conf=btn("Confirmar","primary",()=>{
        const w=winSel.value; if(!w){ alert("Escolha o vencedor ou empate."); return; }
        let m=methSel.value; if(w==="draw") m="draw";
        enterResult(c.id, ft.id, w, m, roundIn.value, timeIn.value);
        closeModal(); renderAll(); openResults(c.id);
      });
      const sim=btn("🎲 Simular","ghost",()=>{ simulateFight(c.id,ft.id); closeModal(); renderAll(); openResults(c.id); });
      row.appendChild(winSel); row.appendChild(methSel);
      const rt=el(`<div class="rt-row"></div>`); rt.appendChild(roundIn); rt.appendChild(timeIn); row.appendChild(rt);
      const acts=el(`<div class="res-actions"></div>`); acts.appendChild(conf); acts.appendChild(sim); row.appendChild(acts);
    }
    body.appendChild(row);
  });
  openModal(modalShell("Inserir resultados", body, [btn("Fechar","ghost",closeModal)]));
}

/* ----- Ficha / editar / adicionar lutador ----- */
function openFighter(id){
  const f=F(id);
  const rk=rankOf(id);
  const p4pRank=getP4P().findIndex(x=>x.id===id)+1;
  const body=el(`<div class="fighter-detail"></div>`);
  body.appendChild(el(`<h2>${esc(f.name)} ${champBadge(f)} ${f.tag?'<span class="tag '+f.tag+'">'+f.tag+'</span>':""}</h2>`));
  body.appendChild(el(`<div class="fd-grid">
    <div><span class="sub">Divisão</span><strong>${divName(f.div)}</strong></div>
    <div><span class="sub">Ranking</span><strong>${rk===null?"fora do top":(rk===0?"Campeão":"#"+rk)}</strong></div>
    <div><span class="sub">P4P</span><strong>${p4pRank>0?"#"+p4pRank:"—"}</strong></div>
    <div><span class="sub">Cartel</span><strong>${record(f)}</strong></div>
    <div><span class="sub">Rating</span><strong>${f.rating}</strong></div>
    <div><span class="sub">Popularidade</span><strong>${f.pop}</strong></div>
    <div><span class="sub">Sequência</span><strong>${streakTxt(f)}</strong></div>
    <div><span class="sub">Pontos</span><strong>${effPoints(f).toFixed(1)}</strong><span class="sub">brutos ${f.points} · inatividade −${inactivePenalty(f)}</span></div>
    <div><span class="sub">Personalidade</span><strong>${PERSON_LABEL[personalityOf(f)]}</strong></div>
  </div>`));
  body.appendChild(el(`<div class="fd-rest">${restLabel(f)}</div>`));
  if((f.pointsLog||[]).length){
    const pl=el(`<div class="fd-hist"><h4>Movimentação de pontos</h4></div>`);
    f.pointsLog.slice(0,8).forEach(p=>pl.appendChild(el(`<div class="hist-row ${p.d>=0?"win":"loss"}"><span>${p.d>=0?"+":""}${p.d} · ${esc(p.reason)}</span><span class="sub">${fmtDate(p.date)}</span></div>`)));
    body.appendChild(pl);
  }
  // rivalidades + imprensa (universe tecido na ficha)
  const myRiv=Object.values(S.rivalries||{}).filter(r=>(r.a===f.id||r.b===f.id)&&r.score>0).sort((a,b)=>b.score-a.score).slice(0,4);
  if(myRiv.length){
    const rb=el(`<div class="fd-hist"><h4>Rivalidades</h4></div>`);
    myRiv.forEach(r=>{ const o=F(r.a===f.id?r.b:r.a); if(!o)return; rb.appendChild(el(`<div class="riv-row"><span>${esc(o.name)}</span><span class="riv-score">${r.score} · ${rivalryStage(r.score)}</span></div>`)); });
    body.appendChild(rb);
  }
  const myNews=(S.news||[]).filter(n=>(n.ids||[]).includes(f.id)).slice(0,4);
  if(myNews.length){
    const nb=el(`<div class="fd-hist"><h4>Na imprensa</h4></div>`);
    myNews.forEach(n=>nb.appendChild(el(`<div class="hist-row"><span>${esc(n.title)}</span><span class="sub">${fmtDate(n.date)}</span></div>`)));
    body.appendChild(nb);
  }
  // trocar divisão
  const divRow=el(`<div class="form-row"><label>Trocar de divisão</label><select id="fdDiv">${DIVS.map(d=>`<option value="${d.key}" ${d.key===f.div?"selected":""}>${d.name}</option>`).join("")}</select></div>`);
  body.appendChild(divRow);
  divRow.querySelector("select").addEventListener("change",e=>{ changeDivision(id,e.target.value); closeModal(); renderAll(); openFighter(F(id)?id:Object.keys(S.fighters).find(k=>S.fighters[k].name===f.name)); });
  // histórico
  const hist=el(`<div class="fd-hist"><h4>Histórico de lutas</h4></div>`);
  if(!f.history.length) hist.appendChild(el(`<div class="empty">Sem lutas na simulação.</div>`));
  [...f.history].reverse().forEach(h=>{
    const opp=F(h.opponentId);
    const rl={win:"Vitória",loss:"Derrota",draw:"Empate"}[h.result];
    hist.appendChild(el(`<div class="hist-row ${h.result}"><span>${rl} vs ${esc(opp?opp.name:"?")}</span><span class="sub">${fmtDate(h.date)} · ${h.method}</span></div>`));
  });
  body.appendChild(hist);
  const editB=btn("Editar dados","ghost",()=>{ closeModal(); openFighterForm(f); });
  const removeB=btn("Remover","danger",()=>{ removeFighter(id); closeModal(); renderAll(); });
  const champB=btn("Definir campeão","ghost",()=>{ setChampion(f.div,id); closeModal(); renderAll(); });
  openModal(modalShell("Ficha do lutador", body, [editB,champB,removeB]));
}
function openFighterForm(existing){
  const isEdit=!!existing;
  const body=el(`<div class="fighter-form"></div>`);
  body.appendChild(el(`<div class="form-row"><label>Nome</label><input type="text" id="ffName" value="${isEdit?esc(existing.name):""}"></div>`));
  const divSel=el(`<div class="form-row"><label>Divisão</label><select id="ffDiv">${DIVS.map(d=>`<option value="${d.key}" ${isEdit&&existing.div===d.key?"selected":""}>${d.name}</option>`).join("")}</select></div>`);
  body.appendChild(divSel);
  const num=(id,label,val,min,max)=>el(`<div class="form-row"><label>${label}</label><input type="number" id="${id}" min="${min}" max="${max}" value="${val}"></div>`);
  body.appendChild(num("ffRating","Rating (0–100)",isEdit?existing.rating:80,0,100));
  body.appendChild(num("ffPop","Popularidade (0–100)",isEdit?existing.pop:60,0,100));
  body.appendChild(num("ffW","Vitórias",isEdit?existing.w:0,0,200));
  body.appendChild(num("ffL","Derrotas",isEdit?existing.l:0,0,200));
  body.appendChild(num("ffD","Empates",isEdit?existing.d:0,0,200));
  if(!isEdit && divSel) divSel.querySelector("select").value="WW";
  const saveB=btn(isEdit?"Salvar":"Adicionar lutador","primary",()=>{
    const data={ name:$("#ffName").value, div:$("#ffDiv").value,
      rating:+$("#ffRating").value, pop:+$("#ffPop").value,
      w:+$("#ffW").value, l:+$("#ffL").value, d:+$("#ffD").value };
    if(isEdit){ editFighter(existing.id,data); if(data.div!==existing.div) changeDivision(existing.id,data.div); }
    else { if(!addFighter(data)) return; }
    closeModal(); renderAll();
  });
  openModal(modalShell(isEdit?"Editar lutador":"Adicionar lutador", body, [btn("Cancelar","ghost",closeModal),saveB]));
}

/* ---------- 5. INICIALIZAÇÃO / EVENTOS ---------- */

function wireEvents(){
  document.querySelectorAll(".nav-btn").forEach(b=>b.addEventListener("click",()=>switchTab(b.dataset.tab)));
  $("#rankDivFilter").addEventListener("change",e=>{rankDivFilter=e.target.value; renderRankings();});
  $("#fighterSearch").addEventListener("input",e=>{fighterSearch=e.target.value; renderFighters();});
  $("#resEventFilter").addEventListener("change",e=>{resultsFilterEvent=e.target.value; renderResults();});
  $("#resFighterFilter").addEventListener("input",e=>{resultsFilterFighter=e.target.value.trim(); renderResults();});
  $("#btnNewCard").addEventListener("click",()=>openCardEditor(null));
  $("#btnAutoCard").addEventListener("click",openAutoCard);
  $("#btnAddFighter").addEventListener("click",()=>openFighterForm(null));
  $("#btnWeek").addEventListener("click",()=>advanceWeeks(1));
  $("#btnNextEvent").addEventListener("click",advanceToNextEvent);
  $("#btnSettings").addEventListener("click",openSettings);
  // delegação: abrir ficha ao tocar em linhas
  document.addEventListener("click",e=>{
    const row=e.target.closest("[data-fid]");
    if(row && !e.target.closest("button")) openFighter(row.dataset.fid);
  });
}
function openSettings(){
  const body=el(`<div class="settings"></div>`);
  body.appendChild(el(`<p class="hint">Os dados são salvos automaticamente no navegador (localStorage). Use exportar/importar para backup.</p>`));
  const exp=btn("Exportar dados (JSON)","primary",exportJSON);
  const imp=btn("Importar dados (JSON)","ghost",()=>$("#importFile").click());
  const file=el(`<input type="file" id="importFile" accept="application/json" style="display:none">`);
  file.addEventListener("change",e=>{ if(e.target.files[0]) importJSON(e.target.files[0]); });
  const reset=btn("Resetar tudo","danger",resetAll);
  body.appendChild(exp); body.appendChild(imp); body.appendChild(file); body.appendChild(reset);
  openModal(modalShell("Configurações / Backup", body, [btn("Fechar","ghost",closeModal)]));
}

function init(){
  S = load() || buildInitialState();
  if(!S.rankBase) S.rankBase=snapshotRanks();
  save();
  wireEvents();
  renderAll();
}
document.addEventListener("DOMContentLoaded", init);
