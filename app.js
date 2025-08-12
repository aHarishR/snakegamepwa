
/* Friends-themed Snake — simple but featureful */
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const TILE=20;
const COLS = Math.floor(canvas.width / TILE);
const ROWS = Math.floor(canvas.height / TILE);

let snake = [{x:Math.floor(COLS/2), y:Math.floor(ROWS/2)}];
let dir = {x:1,y:0};
let pendingDir = null;
let food = null;
let obstacles = [];
let powerUps = []; // stars: extra points/grow
let boosts = []; // speed boosts: temporary speed up
let speed = 8; // ticks per second
let baseSpeed = 8;
let tickAcc = 0;
let lastTime = performance.now();
let score = 0;
let paused = false;
let boostTimer = 0;
let invulnerableTimer = 0;

// helper
function randPos(){
  return {x: Math.floor(Math.random()*COLS), y: Math.floor(Math.random()*ROWS)};
}

function placeFood(){
  let p;
  do { p = randPos(); } while (occupied(p));
  food = p;
}

function occupied(p){
  // snake body
  for(let s of snake) if (s.x===p.x && s.y===p.y) return true;
  // obstacles
  for(let o of obstacles) if (o.x===p.x && o.y===p.y) return true;
  // food/power/boost
  if (food && food.x===p.x && food.y===p.y) return true;
  for(let pu of powerUps) if (pu.x===p.x && pu.y===p.y) return true;
  for(let b of boosts) if (b.x===p.x && b.y===p.y) return true;
  return false;
}

function addObstacles(n){
  for(let i=0;i<n;i++){
    let p; do { p=randPos(); } while(occupied(p));
    obstacles.push(p);
  }
}

function spawnPowerUp(){
  let p; do { p=randPos(); } while(occupied(p));
  powerUps.push({x:p.x,y:p.y,ttl:15000,created:Date.now()});
}

function spawnBoost(){
  let p; do { p=randPos(); } while(occupied(p));
  boosts.push({x:p.x,y:p.y,ttl:15000,created:Date.now()});
}

function reset(){
  snake = [{x:Math.floor(COLS/2), y:Math.floor(ROWS/2)}];
  dir={x:1,y:0};
  pendingDir=null;
  obstacles = [];
  powerUps = [];
  boosts=[];
  speed = baseSpeed;
  score=0;
  boostTimer=0;
  invulnerableTimer=0;
  addObstacles(12);
  placeFood();
  spawnPowerUp();
  spawnBoost();
}

function drawCell(x,y,fill,stroke){
  ctx.fillStyle=fill; ctx.fillRect(x*TILE+1,y*TILE+1,TILE-2,TILE-2);
  if(stroke){ ctx.strokeStyle=stroke; ctx.strokeRect(x*TILE+1,y*TILE+1,TILE-2,TILE-2); }
}

function draw(){
  // background
  ctx.fillStyle="#091017"; ctx.fillRect(0,0,canvas.width,canvas.height);
  // grid faint
  ctx.globalAlpha=0.06;
  for(let x=0;x<COLS;x++) ctx.fillRect(x*TILE,0,1,canvas.height);
  for(let y=0;y<ROWS;y++) ctx.fillRect(0,y*TILE,canvas.width,1);
  ctx.globalAlpha=1.0;
  // obstacles
  for(let o of obstacles) drawCell(o.x,o.y,"#8b5e3c","#422a18");
  // power ups (star)
  for(let p of powerUps) drawCell(p.x,p.y,"#ffd166","#8f5a00");
  // boosts (lightning)
  for(let b of boosts) drawCell(b.x,b.y,"#a6ffcb","#2a7a4a");
  // food (bagel)
  if(food) drawCell(food.x,food.y,"#ffe4b5","#b07b2c");
  // snake
  for(let i=0;i<snake.length;i++){
    let s=snake[i];
    let c = i===0 ? "#58a6ff" : "#2b8bd6";
    drawCell(s.x,s.y,c, i===0 ? "#ffffff33" : null);
  }
  // UI overlays
  // speed indicator
  ctx.fillStyle="rgba(255,255,255,0.06)";
  ctx.fillRect(6,canvas.height-36,120,28);
  ctx.fillStyle="#fff"; ctx.font="12px sans-serif";
  ctx.fillText("Speed: "+speed.toFixed(0),12,canvas.height-16);
  if(boostTimer>0){
    ctx.fillStyle="#ffd166"; ctx.fillText("Boost: "+Math.ceil(boostTimer/1000)+"s",120,canvas.height-16);
  }
  if(invulnerableTimer>0){
    ctx.fillStyle="#a6ffcb"; ctx.fillText("Invulnerable: "+Math.ceil(invulnerableTimer/1000)+"s",220,canvas.height-16);
  }
}

function step(){
  // apply pending dir if not opposite
  if(pendingDir){
    if(!(pendingDir.x===-dir.x && pendingDir.y===-dir.y)){
      dir = pendingDir;
    }
    pendingDir = null;
  }
  const head = {x: snake[0].x + dir.x, y: snake[0].y + dir.y};
  // wrap around
  if(head.x<0) head.x = COLS-1;
  if(head.x>=COLS) head.x = 0;
  if(head.y<0) head.y = ROWS-1;
  if(head.y>=ROWS) head.y = 0;
  // collisions
  // with obstacles
  for(let o of obstacles){
    if(o.x===head.x && o.y===head.y){
      if(invulnerableTimer>0){
        // push obstacle aside
        o.x = Math.floor(Math.random()*COLS);
        o.y = Math.floor(Math.random()*ROWS);
      } else {
        // die -> reset
        reset();
        return;
      }
    }
  }
  // with self
  for(let i=0;i<snake.length;i++){
    if(snake[i].x===head.x && snake[i].y===head.y){
      if(invulnerableTimer>0) { /* pass through */ }
      else { reset(); return; }
    }
  }
  snake.unshift(head);
  // eat food
  if(food && head.x===food.x && head.y===food.y){
    score += 10;
    placeFood();
    // spawn new obstacle occasionally
    if(Math.random()<0.25) addObstacles(1);
    // small speed increase
    baseSpeed = Math.min(20, baseSpeed + 0.3);
  } else {
    snake.pop();
  }
  // power-ups
  for(let i=powerUps.length-1;i>=0;i--){
    let p=powerUps[i];
    if(Date.now()-p.created>p.ttl){ powerUps.splice(i,1); continue; }
    if(head.x===p.x && head.y===p.y){
      // star: big score + grow + temporary invuln
      score += 50;
      // grow by 3
      for(let k=0;k<3;k++) snake.push({...snake[snake.length-1]});
      invulnerableTimer = 4000;
      powerUps.splice(i,1);
      // respawn later
      setTimeout(spawnPowerUp, 5000 + Math.random()*5000);
    }
  }
  // boosts
  for(let i=boosts.length-1;i>=0;i--){
    let b=boosts[i];
    if(Date.now()-b.created>b.ttl){ boosts.splice(i,1); continue; }
    if(head.x===b.x && head.y===b.y){
      score += 20;
      boostTimer = 5000;
      speed = baseSpeed * 2.2;
      boosts.splice(i,1);
      setTimeout(spawnBoost, 7000 + Math.random()*5000);
    }
  }
  // timers
  if(boostTimer>0){ boostTimer -= 1000/speed*16; if(boostTimer<=0){ boostTimer=0; speed = baseSpeed; } }
  if(invulnerableTimer>0){ invulnerableTimer -= 1000/speed*16; if(invulnerableTimer<=0) invulnerableTimer=0; }
  // update score display
  scoreEl.textContent = "Score: "+score;
}

function loop(now){
  const dt = now - lastTime;
  lastTime = now;
  if(paused){ draw(); requestAnimationFrame(loop); return; }
  tickAcc += dt;
  const msPerTick = 1000 / Math.max(1, speed);
  while(tickAcc >= msPerTick){
    step();
    tickAcc -= msPerTick;
  }
  draw();
  requestAnimationFrame(loop);
}

// inputs
window.addEventListener('keydown', e => {
  if(e.key==='ArrowUp' || e.key==='w') pendingDir={x:0,y:-1};
  if(e.key==='ArrowDown' || e.key==='s') pendingDir={x:0,y:1};
  if(e.key==='ArrowLeft' || e.key==='a') pendingDir={x:-1,y:0};
  if(e.key==='ArrowRight' || e.key==='d') pendingDir={x:1,y:0};
  if(e.key==='p' || e.key==='P'){ paused=!paused; }
});

// simple touch: swipe detection
let touchStart = null;
window.addEventListener('pointerdown', e=> { touchStart = {x:e.clientX,y:e.clientY}; });
window.addEventListener('pointerup', e=>{
  if(!touchStart) return;
  const dx = e.clientX - touchStart.x, dy = e.clientY - touchStart.y;
  if(Math.abs(dx)>Math.abs(dy)){
    if(dx>30) pendingDir={x:1,y:0}; else if(dx<-30) pendingDir={x:-1,y:0};
  } else {
    if(dy>30) pendingDir={x:0,y:1}; else if(dy<-30) pendingDir={x:0,y:-1};
  }
  touchStart=null;
});

// initial setup
reset();
requestAnimationFrame(loop);
