/* Aether Shift — premium arcade with silky feel, mobile + desktop */
(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d', { alpha: false });
  const DPR = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
  let W = 360, H = 640;

  function resize() {
    const targetW = 360, targetH = 640;
    W = targetW; H = targetH;
    canvas.width = W * DPR;
    canvas.height = H * DPR;
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  resize(); window.addEventListener('resize', resize);

  // UI refs
  const ui = {
    score: document.getElementById('score'),
    combo: document.getElementById('combo'),
    time: document.getElementById('time'),
    best: document.getElementById('best'),
    play: document.getElementById('btn-play'),
    pause: document.getElementById('btn-pause'),
    slowmo: document.getElementById('btn-slowmo'),
    help: document.getElementById('btn-help'),
    settings: document.getElementById('btn-settings'),
    install: document.getElementById('btn-install'),
    dlgHelp: document.getElementById('dlg-help'),
    dlgSettings: document.getElementById('dlg-settings'),
    difficulty: document.getElementById('difficulty'),
    sfx: document.getElementById('sfx'),
    shadows: document.getElementById('shadows'),
    reset: document.getElementById('btn-reset'),
    closeHelp: document.getElementById('btn-close-help'),
    closeSettings: document.getElementById('btn-close-settings'),
  };

  // Simple store
  const store = {
    best: parseInt(localStorage.getItem('aether.best')||'0',10),
    sfx: localStorage.getItem('aether.sfx') !== '0',
    shadows: localStorage.getItem('aether.shadows') !== '0',
    difficulty: localStorage.getItem('aether.diff') || 'normal',
    save() {
      localStorage.setItem('aether.best', String(this.best));
      localStorage.setItem('aether.sfx', this.sfx ? '1' : '0');
      localStorage.setItem('aether.shadows', this.shadows ? '1' : '0');
      localStorage.setItem('aether.diff', this.difficulty);
    }
  };
  ui.best.textContent = store.best;
  ui.sfx.checked = store.sfx;
  ui.shadows.checked = store.shadows;
  ui.difficulty.value = store.difficulty;

  // Audio (pure WebAudio, no files)
  const Audio = (() => {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const master = ctx.createGain(); master.gain.value = 0.2; master.connect(ctx.destination);
    function beep(freq=440, dur=0.1, type='sine', vol=0.8) {
      if (!store.sfx) return;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.value = vol; o.connect(g); g.connect(master);
      const now = ctx.currentTime;
      o.start(now); o.stop(now + dur);
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    }
    return { beep, context: ctx };
  })();

  // Input
  const keys = {}; window.addEventListener('keydown', e => keys[e.key] = true);
  window.addEventListener('keyup', e => keys[e.key] = false);

  // Touch joystick
  const joystick = { active:false, id:null, cx:0, cy:0, dx:0, dy:0 };
  canvas.addEventListener('pointerdown', e => {
    joystick.active = true; joystick.id = e.pointerId;
    joystick.cx = e.offsetX; joystick.cy = e.offsetY; joystick.dx = 0; joystick.dy = 0;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (!joystick.active || e.pointerId !== joystick.id) return;
    joystick.dx = e.offsetX - joystick.cx;
    joystick.dy = e.offsetY - joystick.cy;
  });
  function endPointer(e){ if(e.pointerId===joystick.id){ joystick.active=false; joystick.dx=joystick.dy=0; } }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);

  // Game objects
  const rnd = (a,b)=>a+Math.random()*(b-a);
  const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));
  const dist2 = (a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;

  const game = {
    running:false, paused:false, slowmo:false, slowLeft:0, slowCD:0,
    t:0, dt:0, last:0,
    score:0, combo:1, time:60,
    player:{x:W/2,y:H*0.7,vx:0,vy:0,r:10},
    shards:[], enemies:[], particles:[]
  };

  function reset() {
    game.running = true; game.paused=false;
    game.slowmo=false; game.slowLeft=0; game.slowCD=0;
    game.t = 0; game.last = performance.now();
    game.score = 0; game.combo = 1; game.time = 60;
    game.player = {x:W/2,y:H*0.7,vx:0,vy:0,r:10};
    game.shards = []; game.enemies = []; game.particles = [];
    spawnBurst();
    Audio.beep(880,0.08,'square',0.6);
  }

  function spawnBurst(){
    for(let i=0;i<6;i++){
      game.shards.push({x:rnd(40,W-40), y:rnd(60,H-140), r:6, life:10});
    }
  }

  function spawnEnemy(){
    const speed = { easy: 35, normal: 50, hard: 65 }[store.difficulty];
    const s = speed * (1 + game.t/60 * 0.05);
    const side = Math.floor(Math.random()*4);
    let x,y,vx,vy;
    if(side===0){ x=rnd(0,W); y=-20; vx=rnd(-1,1); vy=rnd(0.8,1); }
    if(side===1){ x=W+20; y=rnd(0,H); vx=rnd(-1,-0.8); vy=rnd(-0.5,0.5); }
    if(side===2){ x=rnd(0,W); y=H+20; vx=rnd(-0.5,0.5); vy=rnd(-1,-0.8); }
    if(side===3){ x=-20; y=rnd(0,H); vx=rnd(0.8,1); vy=rnd(-0.5,0.5); }
    const mag = Math.hypot(vx,vy)||1; vx*=s/mag; vy*=s/mag;
    game.enemies.push({x,y,vx,vy,r:10, wob:rnd(0,Math.PI*2)});
  }

  function emit(x,y,c,count=8){
    for(let i=0;i<count;i++){
      game.particles.push({x,y, vx:rnd(-40,40), vy:rnd(-40,40), life:rnd(0.3,0.7), c});
    }
  }

  function update(dt){
    game.t += dt;
    if(game.slowmo){ game.slowLeft -= dt; if(game.slowLeft<=0){ game.slowmo=false; game.slowCD=10; } }
    else if(game.slowCD>0){ game.slowCD -= dt; }

    // Time
    game.time -= dt;
    if(game.time<=0){ game.running=false; if(game.score>store.best){ store.best=game.score; store.save(); } }

    // Input -> velocity
    let ax=0, ay=0;
    if(keys['ArrowLeft']||keys['a']) ax -= 1;
    if(keys['ArrowRight']||keys['d']) ax += 1;
    if(keys['ArrowUp']||keys['w']) ay -= 1;
    if(keys['ArrowDown']||keys['s']) ay += 1;
    if(joystick.active){
      ax += clamp(joystick.dx/60,-1,1);
      ay += clamp(joystick.dy/60,-1,1);
    }
    const accel = 220;
    game.player.vx = clamp(game.player.vx + ax*accel*dt, -180, 180);
    game.player.vy = clamp(game.player.vy + ay*accel*dt, -180, 180);
    game.player.x = clamp(game.player.x + game.player.vx*dt, 16, W-16);
    game.player.y = clamp(game.player.y + game.player.vy*dt, 16, H-16);

    // Spawn logic
    if(Math.random() < (0.8 + game.t*0.005)*dt) spawnEnemy();
    if(game.shards.length < 5 && Math.random()<0.5*dt) spawnBurst();

    // Enemies
    for(const e of game.enemies){
      // wobble toward the player
      const dx = game.player.x - e.x;
      const dy = game.player.y - e.y;
      const d = Math.hypot(dx,dy)||1;
      const steer = 20;
      e.vx += (dx/d)*steer*dt;
      e.vy += (dy/d)*steer*dt;
      const spd = Math.hypot(e.vx,e.vy)||1;
      const max = { easy: 70, normal: 90, hard: 110 }[store.difficulty];
      e.vx = e.vx/spd*max; e.vy = e.vy/spd*max;
      e.wob += dt*6;
      e.x += e.vx*dt + Math.sin(e.wob)*10*dt;
      e.y += e.vy*dt + Math.cos(e.wob)*10*dt;
    }
    // Cull off-screen enemies
    game.enemies = game.enemies.filter(e => e.x>-60 && e.x<W+60 && e.y>-60 && e.y<H+60);

    // Shards pulse
    for(const s of game.shards){ s.life -= dt*0.12; if(s.life<0) s.life=10; }

    // Collisions
    // Player with shards
    for(let i=game.shards.length-1;i>=0;i--){
      const s = game.shards[i];
      if(dist2(game.player, s) < (game.player.r+s.r)**2){
        game.shards.splice(i,1);
        game.score += Math.floor(10*game.combo);
        game.combo = Math.min(10, game.combo + 0.1);
        game.time = Math.min(120, game.time + 1.5);
        emit(s.x,s.y,'#6dfcb4',10);
        Audio.beep(880,0.06,'triangle',0.9);
      }
    }
    // Player with enemies
    for(const e of game.enemies){
      if(dist2(game.player,e) < (game.player.r+e.r)**2){
        game.combo = Math.max(1, game.combo*0.5);
        game.time = Math.max(0, game.time - 3);
        emit(game.player.x,game.player.y,'#ff6b6b',18);
        Audio.beep(180,0.1,'sawtooth',0.9);
        // Knockback
        const dx = game.player.x - e.x;
        const dy = game.player.y - e.y;
        const d = Math.hypot(dx,dy)||1;
        game.player.vx += (dx/d)*160;
        game.player.vy += (dy/d)*160;
      }
    }

    // Particles
    for(const p of game.particles){ p.life -= dt; p.x += p.vx*dt; p.y += p.vy*dt; }
    game.particles = game.particles.filter(p => p.life>0);

    // UI update
    ui.score.textContent = game.score;
    ui.combo.textContent = 'x' + game.combo.toFixed(1);
    ui.time.textContent = game.time.toFixed(1);
    ui.best.textContent = store.best;
  }

  function draw(){
    // Background grid + vignette
    ctx.fillStyle = '#0f0f1a';
    ctx.fillRect(0,0,W,H);
    ctx.save();
    // subtle grid
    ctx.globalAlpha = 0.08;
    ctx.strokeStyle = '#6dfcb4';
    ctx.lineWidth = 1;
    for(let x=0; x<W; x+=20){ ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,H); ctx.stroke(); }
    for(let y=0; y<H; y+=20){ ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(W,y); ctx.stroke(); }
    ctx.restore();

    // Slowmo tint
    if(game.slowmo){
      ctx.fillStyle = 'rgba(117,227,255,0.08)';
      ctx.fillRect(0,0,W,H);
    }

    // Shards
    for(const s of game.shards){
      const pulse = (Math.sin((10-s.life)*3)+1)*0.5;
      const r = s.r + pulse*2;
      if(store.shadows){ ctx.fillStyle = 'rgba(109,252,180,0.25)'; ctx.beginPath(); ctx.arc(s.x+2,s.y+2,r+4,0,Math.PI*2); ctx.fill(); }
      const grad = ctx.createRadialGradient(s.x,s.y,0,s.x,s.y,r);
      grad.addColorStop(0,'#b6ffe2'); grad.addColorStop(1,'#6dfcb4');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(s.x,s.y,r,0,Math.PI*2); ctx.fill();
    }

    // Enemies
    for(const e of game.enemies){
      if(store.shadows){ ctx.fillStyle='rgba(255,107,107,0.2)'; ctx.beginPath(); ctx.arc(e.x+3,e.y+3,14,0,Math.PI*2); ctx.fill(); }
      ctx.fillStyle = '#ff6b6b';
      ctx.beginPath(); ctx.arc(e.x,e.y,10,0,Math.PI*2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(e.x-6,e.y-6); ctx.lineTo(e.x+6,e.y+6); ctx.moveTo(e.x-6,e.y+6); ctx.lineTo(e.x+6,e.y-6); ctx.stroke();
    }

    // Player + trail
    if(store.shadows){
      ctx.fillStyle = 'rgba(117,227,255,0.25)';
      ctx.beginPath(); ctx.arc(game.player.x+2,game.player.y+2,14,0,Math.PI*2); ctx.fill();
    }
    const pg = ctx.createRadialGradient(game.player.x,game.player.y,0,game.player.x,game.player.y,12);
    pg.addColorStop(0,'#e7faff'); pg.addColorStop(1,'#75e3ff');
    ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(game.player.x,game.player.y,12,0,Math.PI*2); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle='rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.arc(game.player.x,game.player.y,16,0,Math.PI*2); ctx.stroke();

    // Particles
    for(const p of game.particles){
      ctx.globalAlpha = Math.max(0, p.life*1.5);
      ctx.fillStyle = p.c;
      ctx.fillRect(p.x, p.y, 2, 2);
      ctx.globalAlpha = 1;
    }

    // UI overlays for cooldowns
    if(game.slowCD>0 && !game.slowmo){
      const w = (game.slowCD/10)*W;
      ctx.fillStyle = 'rgba(37,184,218,0.08)';
      ctx.fillRect(0,H-6,w,6);
    }
  }

  function loop(now){
    const realDt = Math.min(0.05, (now - game.last)/1000);
    game.last = now;
    const dt = game.slowmo ? realDt*0.35 : realDt;
    if(game.running && !game.paused) update(dt);
    draw();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  // Controls
  ui.play.addEventListener('click', reset);
  ui.pause.addEventListener('click', ()=> game.paused = !game.paused);
  ui.slowmo.addEventListener('click', ()=> {
    if(game.slowCD<=0 && !game.slowmo){ game.slowmo=true; game.slowLeft=3; Audio.beep(640,0.2,'sine',0.7); }
  });

  ui.help.addEventListener('click', ()=> ui.dlgHelp.showModal());
  ui.settings.addEventListener('click', ()=> ui.dlgSettings.showModal());
  ui.closeHelp.addEventListener('click', ()=> ui.dlgHelp.close());
  ui.closeSettings.addEventListener('click', ()=> ui.dlgSettings.close());
  ui.sfx.addEventListener('change', ()=> { store.sfx = ui.sfx.checked; store.save(); });
  ui.shadows.addEventListener('change', ()=> { store.shadows = ui.shadows.checked; store.save(); });
  ui.difficulty.addEventListener('change', ()=> { store.difficulty = ui.difficulty.value; store.save(); reset(); });
  ui.reset.addEventListener('click', ()=> { store.best = 0; store.save(); ui.best.textContent=0; });

  // Install prompt (PWA)
  let deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', (e)=>{ e.preventDefault(); deferredPrompt = e; ui.install.style.display='inline-flex'; });
  ui.install.addEventListener('click', async ()=>{
    if(!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    ui.install.style.display='none';
  });

  // SW
  if('serviceWorker' in navigator){
    window.addEventListener('load', ()=> navigator.serviceWorker.register('./sw.js'));
  }
})();
