import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/+esm";

const $ = id => document.getElementById(id);
const profiles = [
 {id:"rookie",name:"المبتدئ الهادئ",cat:"beginner",elo:350,icon:"♙",style:"يتعلم الأساسيات ويترك فرصاً تكتيكية",skill:0,depth:1,noise:1.8},
 {id:"newbie",name:"لاعب جديد",cat:"beginner",elo:500,icon:"🙂",style:"نقلات بسيطة وأخطاء بشرية متكررة",skill:2,depth:2,noise:1.4},
 {id:"casual",name:"لاعب النادي الصغير",cat:"beginner",elo:650,icon:"♟",style:"يعرف المبادئ الأساسية",skill:4,depth:3,noise:1.1},
 {id:"learner",name:"المتدرّب",cat:"intermediate",elo:800,icon:"📘",style:"تكتيكات مباشرة وتطوير القطع",skill:5,depth:4,noise:.9},
 {id:"club",name:"لاعب النادي",cat:"intermediate",elo:1000,icon:"♘",style:"متوازن مع هفوات أحياناً",skill:7,depth:5,noise:.65},
 {id:"tactician",name:"التكتيكي",cat:"intermediate",elo:1200,icon:"⚔️",style:"يفضل المبادرات والهجوم",skill:9,depth:7,noise:.4},
 {id:"strategist",name:"الاستراتيجي",cat:"advanced",elo:1500,icon:"♗",style:"يلعب بهدوء ويحسن القطع",skill:12,depth:10,noise:.2},
 {id:"expert",name:"الخبير",cat:"advanced",elo:1800,icon:"♜",style:"حسابات أعمق ونهايات أفضل",skill:16,depth:13,noise:.08},
 {id:"master",name:"Master",cat:"gm",elo:2200,icon:"♛",style:"خصم قوي بمحرك شطرنج",skill:20,depth:16,noise:0},
 {id:"grandmaster",name:"Grandmaster",cat:"gm",elo:2500,icon:"♚",style:"قوة محرك عالية",skill:20,depth:20,noise:0},
 {id:"fischer",name:"Bobby Fischer-inspired",cat:"legend",elo:2700,icon:"👑",style:"إعداد مستوحى من فيشر؛ ليس محاكاة فعلية لأسلوبه",skill:20,depth:18,noise:0},
 {id:"tal",name:"Mikhail Tal-inspired",cat:"legend",elo:2650,icon:"🔥",style:"إعداد مستوحى من تال؛ ليس محاكاة فعلية لأسلوبه",skill:20,depth:17,noise:0},
 {id:"capablanca",name:"Capablanca-inspired",cat:"legend",elo:2600,icon:"♔",style:"إعداد مستوحى من كابابلانكا؛ ليس محاكاة فعلية لأسلوبه",skill:20,depth:18,noise:0},
 {id:"mittens",name:"MITTENS",cat:"special",elo:1,icon:"🐱",style:"خصم خاص بإعداد محرك قوي نسبياً؛ ليس تصنيفاً رسمياً",skill:20,depth:22,noise:0}
];
let game = new Chess(), selected=null, legal=[], orientation="w", engine=null, engineReady=false, active=profiles[4], busy=false, history=[], lastMove=null, pendingPromotion=null, aiTimer=null, gameToken=0;
const pieceGlyph={wp:"♙",wn:"♘",wb:"♗",wr:"♖",wq:"♕",wk:"♔",bp:"♟",bn:"♞",bb:"♝",br:"♜",bq:"♛",bk:"♚"};
function initEngine(){
  const url="https://unpkg.com/stockfish@17.1.0/src/stockfish-17.1-lite-single-03e3232.js";
  try{
    engine=new Worker(url);
    engine.onmessage=e=>{const msg=String(e.data);if(msg==="uciok"){engine.postMessage("isready");return;}if(msg==="readyok"){engineReady=true;$("engineBadge").textContent="المحرك جاهز";$("engineState").textContent="Stockfish جاهز";return;}if(msg.startsWith("bestmove")){const uci=msg.split(/\s+/)[1];if(uci&&uci!=="(none)"&&busy){const from=uci.slice(0,2),to=uci.slice(2,4),promotion=uci[4];const move=game.move({from,to,promotion});if(move){lastMove={from,to};history.push(move.san);selected=null;render();}busy=false;$("engineState").textContent="Stockfish جاهز";updateStatus();}}};
    engine.onerror=()=>{$("engineBadge").textContent="تعذر تحميل المحرك";$("engineState").textContent="تحقق من الاتصال ثم أعد تحميل الصفحة";};
    engine.postMessage("uci");
  }catch(e){$("engineBadge").textContent="تعذر تشغيل المحرك";}
}
function renderBoard(){
 const board=$("board");board.innerHTML="";const files=orientation==="w"?"abcdefgh":"hgfedcba",ranks=orientation==="w"?"87654321":"12345678";
 for(const rank of ranks)for(const file of files){const sq=file+rank,p=game.get(sq),b=document.createElement("button");b.className="square "+(((files.indexOf(file)+ranks.indexOf(rank))%2)?"dark":"light");b.dataset.square=sq;
  if(selected===sq)b.classList.add("selected");if(lastMove&&(lastMove.from===sq||lastMove.to===sq))b.classList.add("last");
  if(legal.some(m=>m.to===sq)){b.classList.add(p?"capture":"legal");}
  b.innerHTML=p?`<img class="piece ${p.color==="w"?"white-piece":"black-piece"}" draggable="false" alt="${p.type}" src="https://lichess1.org/assets/piece/cburnett/${p.color}${p.type.toUpperCase()}.svg">`:"";b.setAttribute("aria-label",sq);b.onclick=()=>onSquare(sq);board.appendChild(b);
 }
}
function renderMoves(){const list=$("moves");if(!history.length){list.innerHTML='<p class="empty">لم تبدأ المباراة بعد.</p>';return;}list.innerHTML="";for(let i=0;i<history.length;i+=2){const row=document.createElement("div");row.className="move-row";row.innerHTML=`<span>${i/2+1}.</span><b>${history[i]}</b><b>${history[i+1]||""}</b>`;list.appendChild(row);}list.scrollTop=list.scrollHeight;}
function render(){renderBoard();renderMoves();$("turnLabel").textContent=game.turn()==="w"?"دور الأبيض":"دور الأسود";$("status").textContent=game.isCheckmate()?"كش مات":game.isDraw()?"تعادل":game.isCheck()?"كش!":"اللعب مستمر";$("evaluation").textContent=game.isCheckmate()?"#":game.isDraw()?"0.0":"—";}
function onSquare(sq){
 if(busy||game.isGameOver())return;
 const p=game.get(sq);
 if(selected){const matches=legal.filter(m=>m.to===sq);if(matches.length){if(matches.some(m=>m.promotion)){showPromotion(matches);return;}makeMove(sq);return;}}
 if(p&&p.color===game.turn()){selected=sq;legal=game.moves({square:sq,verbose:true});renderBoard();}else{selected=null;legal=[];renderBoard();}
}
function showPromotion(moves){pendingPromotion={moves};const wrap=$("promotionChoices");wrap.innerHTML="";for(const type of ["q","r","b","n"]){const btn=document.createElement("button");btn.innerHTML=`<img class="promotion-piece" alt="${type}" src="https://lichess1.org/assets/piece/cburnett/${game.turn()}${type.toUpperCase()}.svg">`;btn.onclick=()=>{const m=moves.find(x=>x.promotion===type);if(m)commitMove(m);$("promotion").classList.add("hidden");};wrap.appendChild(btn);} $("promotion").classList.remove("hidden");}
function makeMove(to){const move=game.move({from:selected,to});if(move)afterMove(move);}
function commitMove(m){const move=game.move({from:m.from,to:m.to,promotion:m.promotion});if(move)afterMove(move);}
function afterMove(move){lastMove={from:move.from,to:move.to};history.push(move.san);selected=null;legal=[];render();updateStatus();if(!game.isGameOver()&&game.turn()!=="w"){const token=gameToken;aiTimer=setTimeout(()=>{if(token===gameToken)aiMove();},180);}}
function updateStatus(){if(game.isGameOver()){let result=game.isCheckmate()?(game.turn()==="w"?"فاز الخصم بالكش مات":"فزت بالكش مات"):game.isDraw()?"تعادل":"انتهت المباراة";$("resultTitle").textContent=result;$("resultText").textContent=game.pgn()||"لا توجد نقلات";}else{$("resultTitle").textContent="المباراة جارية";$("resultText").textContent="كل نقلة تُحفظ ضمن سجل المباراة."}}
function chooseProfile(p){active=p;$("opName").textContent=p.name;$("opRating").textContent=`${p.elo} Elo • ${p.cat.toUpperCase()}`;$("opAvatar").textContent=p.icon;$("engineState").textContent=engineReady?"Stockfish جاهز":"بانتظار تحميل المحرك";startGame();}
function startGame(){gameToken++;if(aiTimer){clearTimeout(aiTimer);aiTimer=null;}game=new Chess();history=[];selected=null;legal=[];lastMove=null;busy=false;orientation="w";$("youColor").textContent="تلعب بالأبيض";render();$("resultTitle").textContent="مباراة جديدة";$("resultText").textContent=`خصمك: ${active.name}`;}
function aiMove(){
 if(!engineReady||busy||game.isGameOver()||game.turn()!=="b")return;
 busy=true;$("engineState").textContent=`يفكر ${active.name}…`;
 engine.postMessage("ucinewgame");engine.postMessage("position fen "+game.fen());
 engine.postMessage(`setoption name Skill Level value ${active.skill}`);
 engine.postMessage(`go depth ${active.depth}`);
}
function drawProfiles(filter="all"){const grid=$("opponentGrid");grid.innerHTML="";profiles.filter(p=>filter==="all"||p.cat===filter).forEach(p=>{const card=document.createElement("article");card.className="op-card";card.innerHTML=`<div class="op-icon">${p.icon}</div><div class="op-info"><h3>${p.name}</h3><p>${p.style}</p><div class="elo">${p.elo===1?"1 ELO • SECRET BOSS":p.elo+" ELO"}</div></div><button>العب</button>`;card.querySelector("button").onclick=()=>{chooseProfile(p);document.querySelector("#play").scrollIntoView({behavior:"smooth"});};grid.appendChild(card);});}
$("filters").onclick=e=>{const b=e.target.closest("[data-filter]");if(!b)return;document.querySelectorAll(".filter").forEach(x=>x.classList.remove("active"));b.classList.add("active");drawProfiles(b.dataset.filter);};
$("flipBtn").onclick=()=>{orientation=orientation==="w"?"b":"w";renderBoard();};
$("undoBtn").onclick=()=>{if(busy)return;if(aiTimer){clearTimeout(aiTimer);aiTimer=null;}gameToken++;if(!game.history().length)return;game.undo();if(game.turn()==="b"&&game.history().length)game.undo();history=game.history();selected=null;legal=[];lastMove=null;render();updateStatus();};
$("newBtn").onclick=startGame;
$("themeBtn").onclick=()=>document.body.classList.toggle("light-mode");
initEngine();drawProfiles();render();chooseProfile(profiles[4]);
