(() => {
  'use strict';

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const ui = Object.fromEntries(['levelName','statusText','sectorLabel','coordX','coordY','levelBig','levelTag','briefTitle','briefText','objectivesCount','objectiveList','difficulty','missionType','centerMessage','advanceButton','oxygenValue','energyValue','hullValue','oxygenMeter','energyMeter','hullMeter','oxygenState','energyState','hullState','restartButton','soundToggle','soundLabel'].map(id => [id, document.getElementById(id)]));

  const configs = {
    1: { name:'FIRST LIGHT', tag:'TRAINING SIMULATION', title:'First light', text:"The basics, crew member. Stabilize the outpost one system at a time. Take a breath — there's no rush.", objectives:['Patch the oxygen leak','Reroute the reactor','Seal the hull breach'], initial:[68,42,57], drain:[0.013,0.009,0.007], timer:0, obstacleCount:0 },
    2: { name:'LAST SIGNAL', tag:'RED ALERT', title:'Last signal', text:'A debris field is closing in. Stabilize each system before the clock runs out, and keep moving when the warning lights flash.', objectives:['Purge the oxygen leak','Restart the reactor','Reinforce the hull'], initial:[54,38,49], drain:[0.11,0.085,0.1], timer:90, obstacleCount:3 }
  };

  let level = 1, resources, fixed, player, consoles, hazards, timeLeft, status, score, keys = {}, lastTime = 0, elapsed = 0, animationId = 0, soundOn = (()=>{try{return localStorage.getItem('spaceOutpostSound')!=='off'}catch(_){return true}})(), audioCtx = null;
  const tile = 30;
  const colors = { cyan:'#63e0cb', amber:'#ffbd69', red:'#ff746e', blue:'#aab8fa' };

  function startMission(nextLevel=1) {
    level = nextLevel;
    keys = {};
    const cfg = configs[level];
    resources = [...cfg.initial]; fixed = [false,false,false]; timeLeft = cfg.timer; status = 'playing'; score = 0; elapsed = 0;
    player = {x:128,y:302,r:10,speed:level===1?174:190,invuln:0};
    consoles = [
      {x:272,y:216,label:'O₂ LIFE SUPPORT',sub:'ATMOSPHERE',color:colors.cyan,index:0,icon:'◉'},
      {x:450,y:328,label:'REACTOR CORE',sub:'POWER GRID',color:colors.amber,index:1,icon:'ϟ'},
      {x:690,y:218,label:'HULL PATCH',sub:'STRUCTURAL',color:colors.blue,index:2,icon:'⬡'}
    ];
    hazards = [
      {x:350,y:130,ax:80,ay:0,speed:0.85,r:11,phase:.2},
      {x:575,y:345,ax:0,ay:54,speed:1.2,r:10,phase:2.1},
      {x:756,y:300,ax:0,ay:0,speed:1,r:12,phase:4.2}
    ];
    ui.advanceButton.hidden = true;
    ui.centerMessage.hidden = true;
    ui.levelName.innerHTML = `${String(level).padStart(2,'0')} <span>/</span> ${cfg.name}`;
    ui.levelBig.textContent = String(level).padStart(2,'0');
    ui.levelTag.textContent = cfg.tag;
    ui.briefTitle.textContent = cfg.title;
    ui.briefText.textContent = cfg.text;
    ui.sectorLabel.textContent = `SECTOR 0${level}`;
    ui.difficulty.textContent = level===1?'● ○ ○':'● ● ●';
    ui.difficulty.className = `difficulty ${level===1?'easy':'hard'}`;
    ui.missionType.textContent = cfg.timer ? '90 SEC RESPONSE' : 'NO TIME LIMIT';
    ui.statusText.textContent = level===1?'SYSTEMS CRITICAL':'RED ALERT';
    ui.statusText.style.color = level===1?'#ffa77a':colors.red;
    updateUI();
    if (!animationId) { lastTime = performance.now(); animationId = requestAnimationFrame(loop); }
  }

  function updateUI() {
    resources.forEach((v,i) => { const n=['oxygen','energy','hull'][i]; ui[n+'Value'].innerHTML = `${Math.round(v)}<span>%</span>`; ui[n+'Meter'].style.width = `${Math.max(0,v)}%`; ui[n+'Meter'].parentElement.setAttribute('aria-valuenow',String(Math.round(v))); });
    ui.oxygenState.textContent = fixed[0]?'STABLE':'LEAK DETECTED';
    ui.energyState.textContent = fixed[1]?'OUTPUT NOMINAL':'LOW OUTPUT';
    ui.hullState.textContent = fixed[2]?'SEALED':'DAMAGE 03';
    const count = fixed.filter(Boolean).length;
    ui.objectivesCount.textContent = `${count} / 3`;
    ui.objectiveList.innerHTML = configs[level].objectives.map((text,i)=>`<div class="objective ${fixed[i]?'done':''}"><span class="objective-check">${fixed[i]?'✓':''}</span><span>${text}</span></div>`).join('');
  }

  function interact() {
    if (status !== 'playing') return;
    const station = consoles.find(c => Math.hypot(player.x-c.x,player.y-c.y)<48 && !fixed[c.index]);
    if (!station) { beep(210,.045); return; }
    fixed[station.index]=true; resources[station.index]=Math.min(100,resources[station.index]+(level===1?39:34));
    score += 100 * level; updateUI(); beep(580,.12);
    if (fixed.every(Boolean)) finish(true);
  }

  function finish(won) {
    if (status!=='playing') return;
    status=won?'won':'lost';
    if (won) {
      const bonus = level===2?Math.max(0,Math.floor(timeLeft))*5:Math.max(0,Math.round(Math.min(...resources)));
      score += 500 + bonus;
      ui.statusText.textContent='MISSION COMPLETE'; ui.statusText.style.color=colors.cyan;
      ui.centerMessage.innerHTML = `<span>${level===1?'OUTPOST STABILIZED':'CREW HOMEBOUND'}</span><small>MISSION SCORE &nbsp; ${String(score).padStart(4,'0')}${level===1?' &nbsp; · &nbsp; LEVEL 02 UNLOCKED':''}</small>`;
      if(level===1) ui.advanceButton.hidden=false;
      beep(780,.18);
    } else {
      ui.statusText.textContent='SIGNAL LOST'; ui.statusText.style.color=colors.red;
      ui.centerMessage.innerHTML='<span>OUTPOST LOST</span><small>THE SYSTEMS FELL BELOW SAFE LEVELS &nbsp; · &nbsp; RESTART TO TRY AGAIN</small>';
      beep(130,.32);
    }
    ui.centerMessage.hidden=false;
  }

  function beep(freq,duration) {
    if(!soundOn) return;
    try { audioCtx ||= new (window.AudioContext||window.webkitAudioContext)(); const osc=audioCtx.createOscillator(), gain=audioCtx.createGain(); osc.frequency.value=freq; osc.type='sine'; gain.gain.setValueAtTime(.045,audioCtx.currentTime); gain.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+duration); osc.connect(gain); gain.connect(audioCtx.destination); osc.start(); osc.stop(audioCtx.currentTime+duration); } catch(_) { /* Audio is optional. */ }
  }

  function loop(now) {
    animationId=requestAnimationFrame(loop);
    const dt=Math.min(.035,(now-lastTime)/1000||0); lastTime=now; elapsed+=dt;
    if(status==='playing') update(dt);
    draw(now/1000);
  }

  function update(dt) {
    const cfg=configs[level];
    if(level===2) {
      timeLeft-=dt;
      if(timeLeft<=0){timeLeft=0;finish(false);}
    }
    resources=resources.map((v,i)=>Math.max(0,v-(fixed[i]?0:cfg.drain[i]*dt)));
    if(resources.some(v=>v<=0)){updateUI();finish(false);return;}
    if(player.invuln>0) player.invuln-=dt;
    let dx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0);
    let dy=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);
    const mag=Math.hypot(dx,dy)||1; dx/=mag;dy/=mag;
    const speed=player.speed*(level===2&&keys.shift ? .65 : 1);
    const nx=Math.max(48,Math.min(W-48,player.x+dx*speed*dt));
    const ny=Math.max(88,Math.min(H-48,player.y+dy*speed*dt));
    if(!collides(nx,player.y))player.x=nx;
    if(!collides(player.x,ny))player.y=ny;
    hazards.forEach((h,i)=>{
      h.phase+=dt*h.speed;
      h.x=[350+Math.sin(h.phase)*h.ax,575,756+Math.sin(h.phase*.8)*12][i];
      h.y=[130,345+Math.sin(h.phase)*h.ay,300+Math.cos(h.phase)*15][i];
      if(level===2&&player.invuln<=0&&Math.hypot(player.x-h.x,player.y-h.y)<player.r+h.r) {
        resources=resources.map(v=>Math.max(0,v-9)); player.invuln=1.1; player.x=Math.max(48,player.x-(dx||1)*15); player.y=Math.max(88,player.y-(dy||1)*15); updateUI(); beep(170,.11);
        if(resources.some(v=>v<=0))finish(false);
      }
    });
    updateUI();
    ui.coordX.textContent=String(Math.floor(player.x/100)).padStart(2,'0'); ui.coordY.textContent=String(Math.floor(player.y/60)).padStart(2,'0');
  }

  function collides(x,y) { return x<42||x>W-42||y<80||y>H-38; }
  function roundRect(x,y,w,h,r,fill,stroke) { ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.stroke()} }
  function draw(t) {
    ctx.clearRect(0,0,W,H);
    const bg=ctx.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#0b1727');bg.addColorStop(.55,'#102034');bg.addColorStop(1,'#0a1522');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
    drawStars(); drawStation(); drawFloor(); drawConsoles(t); drawHazards(t); drawPlayer(t); drawTimer();
    if(status==='paused') {
      ctx.fillStyle='#07111ddd';ctx.fillRect(0,0,W,H);
      ctx.textAlign='center';ctx.fillStyle='#63e0cb';ctx.font='600 24px "Space Grotesk", sans-serif';ctx.fillText('MISSION PAUSED',W/2,H/2-4);
      ctx.fillStyle='#c1d3dc';ctx.font='11px "DM Mono", monospace';ctx.fillText('PRESS P TO RESUME',W/2,H/2+22);
    }
  }
  function drawStars(){
    for(let i=0;i<62;i++){const x=(i*137+31)%W,y=(i*79+17)%H;ctx.fillStyle=i%4===0?'#9ab7c488':'#acc1d72d';ctx.fillRect(x,y,i%4===0?2:1,i%4===0?2:1)}
  }
  function drawStation(){
    // Bulkheads establish the room before we draw the exterior window inset.
    roundRect(24,72,852,354,15,'#121e2d','#38465a');ctx.strokeStyle='#22364b';ctx.lineWidth=2;
    for(let x=46;x<870;x+=64){ctx.beginPath();ctx.moveTo(x,76);ctx.lineTo(x,418);ctx.stroke()}
    roundRect(41,181,37,89,5,'#1b2c3c','#40556b');roundRect(822,181,37,89,5,'#1b2c3c','#40556b');
    for(let i=0;i<4;i++){ctx.fillStyle=i===1?'#ff956e':'#5e7689';ctx.fillRect(51,194+i*13,17,5);ctx.fillRect(832,194+i*13,17,5)}
    ctx.fillStyle='#263a4c';ctx.fillRect(22,71,854,8);ctx.fillRect(22,421,854,8);
    ctx.strokeStyle='#44576a';ctx.lineWidth=1;ctx.strokeRect(32,82,836,330);
    // Window frame and the distant blue planet establish the exterior spacewalk setting.
    ctx.save();ctx.shadowBlur=30;ctx.shadowColor='#32799a29';ctx.fillStyle='#163249';ctx.fillRect(298,42,304,120);ctx.shadowBlur=0;
    const sky=ctx.createLinearGradient(0,42,0,162);sky.addColorStop(0,'#101b35');sky.addColorStop(1,'#17506a');ctx.fillStyle=sky;ctx.fillRect(304,48,292,108);
    ctx.beginPath();ctx.arc(488,117,50,0,Math.PI*2);ctx.fillStyle='#9b967d';ctx.fill();ctx.beginPath();ctx.arc(474,105,50,0,Math.PI*2);ctx.fillStyle='#13324b';ctx.fill();
    ctx.fillStyle='#cad8e0';[[353,74],[550,63],[570,107],[330,126],[518,83]].forEach(([x,y])=>ctx.fillRect(x,y,2,2));
    ctx.strokeStyle='#3c6a80';ctx.lineWidth=4;ctx.strokeRect(300,44,300,116);ctx.lineWidth=1;ctx.strokeStyle='#274559';ctx.beginPath();ctx.moveTo(450,44);ctx.lineTo(450,160);ctx.moveTo(300,102);ctx.lineTo(600,102);ctx.stroke();ctx.restore();
  }
  function drawFloor(){
    // Subtle deck grid, walkway lane, and recessed service panels.
    ctx.save();ctx.beginPath();ctx.rect(34,84,832,326);ctx.clip();
    ctx.strokeStyle='#c1e2ee0b';ctx.lineWidth=1;
    for(let x=46;x<870;x+=tile){ctx.beginPath();ctx.moveTo(x,84);ctx.lineTo(x,410);ctx.stroke()}
    for(let y=96;y<420;y+=tile){ctx.beginPath();ctx.moveTo(34,y);ctx.lineTo(866,y);ctx.stroke()}
    roundRect(85,268,727,76,8,'#172738','#294054');ctx.setLineDash([9,7]);ctx.strokeStyle='#45617477';ctx.strokeRect(96,280,705,51);ctx.setLineDash([]);
    for(let x=109;x<799;x+=48){ctx.fillStyle='#9cb8c515';ctx.fillRect(x,375,28,10);ctx.fillStyle='#74a6a51c';ctx.fillRect(x,389,28,3)}
    // Floor hazard stripes.
    ctx.save();ctx.translate(802,155);ctx.rotate(Math.PI/2);for(let i=0;i<9;i++){ctx.fillStyle=i%2?'#ffbd6938':'#182637';ctx.fillRect(i*9,0,6,12)}ctx.restore();
    ctx.restore();
    ctx.fillStyle='#6d8293';ctx.font='8px "DM Mono", monospace';ctx.fillText('SERVICE DECK  //  OUTER RING',96,362);ctx.fillText('AIRLOCK 02',789,289);
  }
  function drawConsoles(t){
    consoles.forEach(c=>{
      const done=fixed[c.index],near=!done&&Math.hypot(player.x-c.x,player.y-c.y)<55;
      ctx.save();ctx.shadowBlur=done?0:near?25:13;ctx.shadowColor=c.color+(done?'22':'55');
      roundRect(c.x-43,c.y-31,86,62,7,done?'#142a31':'#142232',done?c.color+'77':c.color+'55');ctx.shadowBlur=0;
      roundRect(c.x-35,c.y-23,70,44,4,'#0b1522','#314153');
      ctx.fillStyle=done?c.color:'#7791a2';ctx.font='20px sans-serif';ctx.textAlign='center';ctx.fillText(done?'✓':c.icon,c.x,c.y+6);
      ctx.fillStyle=c.color;ctx.globalAlpha=done?.35:.9;ctx.fillRect(c.x-33,c.y+25,66,2);ctx.globalAlpha=1;
      ctx.fillStyle=done?'#9eb8b1':'#b3c2cf';ctx.font='7px "DM Mono", monospace';ctx.fillText(c.label,c.x,c.y+47);
      if(!done){ctx.beginPath();ctx.arc(c.x+34,c.y-22,2.5,0,7);ctx.fillStyle=c.color;ctx.fill()}
      if(near){ctx.globalAlpha=.55+.35*Math.sin(t*5);roundRect(c.x-33,c.y-51,66,15,3,'#0b1925',c.color+'aa');ctx.globalAlpha=1;ctx.fillStyle='#d8e8ed';ctx.font='7px "DM Mono", monospace';ctx.fillText('SPACE  /  REPAIR',c.x,c.y-41)}
      ctx.restore();
    });
  }
  function drawHazards(t){
    if(level!==2)return;
    hazards.forEach((h,i)=>{
      ctx.save();ctx.translate(h.x,h.y);ctx.rotate(t*(i%2?-.9:.7));ctx.shadowBlur=18;ctx.shadowColor=colors.red+'88';ctx.fillStyle='#778394';ctx.strokeStyle='#ff9681';ctx.lineWidth=1.3;
      ctx.beginPath();ctx.moveTo(0,-h.r-4);ctx.lineTo(h.r*.7,-h.r*.4);ctx.lineTo(h.r+4,2);ctx.lineTo(h.r*.35,h.r*.7);ctx.lineTo(-h.r*.8,h.r);ctx.lineTo(-h.r-.5,0);ctx.lineTo(-h.r*.4,-h.r*.8);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
    });
    const warning=1+Math.sin(t*5)*.18;ctx.strokeStyle=`rgba(255,116,110,${warning*.32})`;ctx.lineWidth=3;ctx.strokeRect(34,84,W-68,H-174);
  }
  function drawPlayer(t){
    if(!player)return;ctx.save();ctx.translate(player.x,player.y);if(player.invuln>0&&Math.floor(t*14)%2)ctx.globalAlpha=.35;
    ctx.shadowBlur=17;ctx.shadowColor=colors.cyan;ctx.fillStyle='#d9eef0';ctx.strokeStyle=colors.cyan;ctx.lineWidth=2;
    ctx.beginPath();ctx.arc(0,0,11,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.shadowBlur=0;
    ctx.fillStyle='#233c4a';ctx.beginPath();ctx.ellipse(2,-1,7,5,-.25,0,Math.PI*2);ctx.fill();ctx.fillStyle='#a8f4e8';ctx.fillRect(1,-3,6,3);
    ctx.fillStyle='#f4b56d';ctx.beginPath();ctx.moveTo(-2,10);ctx.lineTo(2,10);ctx.lineTo(0,16+Math.sin(t*18)*2);ctx.closePath();ctx.fill();ctx.restore();
  }
  function drawTimer(){
    if(level!==2||status!=='playing')return;
    ctx.save();roundRect(W/2-49,14,98,29,5,'#101d2cdd','#7c4d50');ctx.fillStyle=timeLeft<20?colors.red:'#e5c999';ctx.textAlign='center';ctx.font='11px "DM Mono", monospace';ctx.fillText(`00:${String(Math.ceil(timeLeft)).padStart(2,'0')}`,W/2,33);ctx.restore();
  }

  window.addEventListener('keydown',e=>{
    const key=e.key.toLowerCase(); if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(key))e.preventDefault();
    if((key==='p'||key==='escape')&&!e.repeat&&status!=='won'&&status!=='lost') { e.preventDefault();keys={};status=status==='paused'?'playing':'paused';ui.statusText.textContent=status==='paused'?'MISSION PAUSED':(level===1?'SYSTEMS CRITICAL':'RED ALERT');ui.statusText.style.color=status==='paused'?colors.amber:(level===1?'#ffa77a':colors.red);ui.centerMessage.hidden=status!=='paused';ui.centerMessage.innerHTML=status==='paused'?'<span>MISSION PAUSED</span><small>PRESS P OR ESCAPE TO RESUME</small>':''; }
    keys[key]=true;if(!e.repeat&&(key===' '||key==='e'))interact();
  });
  window.addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false});
  window.addEventListener('blur',()=>{keys={}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)keys={}});
  canvas.addEventListener('pointerdown',e=>{
    const rect=canvas.getBoundingClientRect(),x=(e.clientX-rect.left)*W/rect.width,y=(e.clientY-rect.top)*H/rect.height;
    if(status==='playing'&&Math.hypot(player.x-x,player.y-y)<68)interact();
  });
  ui.restartButton.addEventListener('click',()=>startMission(level));
  ui.advanceButton.addEventListener('click',()=>startMission(2));
  ui.soundToggle.addEventListener('click',()=>{soundOn=!soundOn;try{localStorage.setItem('spaceOutpostSound',soundOn?'on':'off')}catch(_){}ui.soundToggle.setAttribute('aria-pressed',String(soundOn));ui.soundLabel.textContent=`SOUND ${soundOn?'ON':'OFF'}`;ui.soundToggle.style.color=soundOn?'':'#ffbd69';if(soundOn)beep(520,.07)});
  ui.soundToggle.setAttribute('aria-pressed',String(soundOn));ui.soundLabel.textContent=`SOUND ${soundOn?'ON':'OFF'}`;
  startMission(1);
})();
