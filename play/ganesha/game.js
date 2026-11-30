/* ===================================================================
   GANESHA: THE DIVINE QUEST
   Single-file game engine. No build step, no external assets/APIs.
   Organized as loosely-coupled systems on one Game object.
=================================================================== */
(function(){
"use strict";

/* =========================== UTILITIES =========================== */
function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
function lerp(a,b,t){ return a+(b-a)*t; }
function easeOutCubic(t){ return 1-Math.pow(1-t,3); }
function easeInOutSine(t){ return -(Math.cos(Math.PI*t)-1)/2; }
function rand(a,b){ return a+Math.random()*(b-a); }
function choice(arr){ return arr[(Math.random()*arr.length)|0]; }

// Deterministic PRNG (mulberry32) for Daily Run seeding
function mulberry32(seed){
  let a = seed >>> 0;
  return function(){
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashStr(s){
  let h = 0;
  for(let i=0;i<s.length;i++){ h = (Math.imul(31,h) + s.charCodeAt(i))|0; }
  return h>>>0;
}
function todayKey(){
  const d = new Date();
  return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
}

/* =========================== SAVE SYSTEM =========================== */
const SaveManager = (function(){
  const KEY = 'ganesha_divine_quest_save_v1';
  let ok = true;
  function defaults(){
    return {
      settings:{ music:true, sfx:true, reducedMotion:false, highContrast:false, difficulty:'normal' },
      bestByWorld:{}, // worldId -> {score,distance,combo}
      lightsLit:{},   // worldId -> true
      divineBest:{ score:0, distance:0, combo:0 },
      masterUnlocked:false,
      dailyRun:{ date:'', bestScore:0, bestDistance:0, bestCombo:0, playedToday:false },
      achievements:{},
      journeyCompleteShown:false
    };
  }
  let data = defaults();
  function load(){
    try{
      const raw = localStorage.getItem(KEY);
      if(raw){
        const parsed = JSON.parse(raw);
        data = Object.assign(defaults(), parsed);
        // deep-merge nested objects so new fields survive old saves
        data.settings = Object.assign(defaults().settings, parsed.settings||{});
        data.divineBest = Object.assign(defaults().divineBest, parsed.divineBest||{});
        data.dailyRun = Object.assign(defaults().dailyRun, parsed.dailyRun||{});
        data.bestByWorld = parsed.bestByWorld || {};
        data.lightsLit = parsed.lightsLit || {};
        data.achievements = parsed.achievements || {};
      }
    }catch(e){ ok=false; data = defaults(); }
    // daily reset
    if(data.dailyRun.date !== todayKey()){
      data.dailyRun = { date: todayKey(), bestScore:0, bestDistance:0, bestCombo:0, playedToday:false };
    }
    return data;
  }
  function save(){
    try{ localStorage.setItem(KEY, JSON.stringify(data)); ok = true; }
    catch(e){ ok = false; }
  }
  function reset(){ data = defaults(); save(); }
  return {
    load, save, reset,
    get: ()=>data,
    isAvailable: ()=>ok
  };
})();

/* =========================== AUDIO (procedural) =========================== */
const AudioManager = (function(){
  let ctx = null, musicGain=null, sfxGain=null, ambientNodes=[], musicOn=true, sfxOn=true;
  let ambientStarted = false;
  function ensureCtx(){
    if(ctx) return;
    try{
      ctx = new (window.AudioContext||window.webkitAudioContext)();
      musicGain = ctx.createGain(); musicGain.gain.value = musicOn?0.22:0; musicGain.connect(ctx.destination);
      sfxGain = ctx.createGain(); sfxGain.gain.value = sfxOn?0.5:0; sfxGain.connect(ctx.destination);
    }catch(e){ ctx=null; }
  }
  function resume(){ ensureCtx(); if(ctx && ctx.state==='suspended') ctx.resume().catch(()=>{}); }
  function tone(freq,dur,type,gainVal,when,slideTo){
    if(!ctx || !sfxOn) return;
    const t0 = ctx.currentTime + (when||0);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type||'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if(slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20,slideTo), t0+dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0005,gainVal||0.3), t0+0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0+dur);
    osc.connect(g); g.connect(sfxGain);
    osc.start(t0); osc.stop(t0+dur+0.05);
  }
  function noiseBurst(dur,gainVal,when){
    if(!ctx || !sfxOn) return;
    const t0 = ctx.currentTime + (when||0);
    const bufSize = Math.floor(ctx.sampleRate*dur);
    const buf = ctx.createBuffer(1,bufSize,ctx.sampleRate);
    const d = buf.getChannelData(0);
    for(let i=0;i<bufSize;i++){ d[i] = (Math.random()*2-1) * (1-i/bufSize); }
    const src = ctx.createBufferSource(); src.buffer = buf;
    const filt = ctx.createBiquadFilter(); filt.type='lowpass'; filt.frequency.value=1400;
    const g = ctx.createGain(); g.gain.setValueAtTime(gainVal||0.3, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0+dur);
    src.connect(filt); filt.connect(g); g.connect(sfxGain);
    src.start(t0);
  }
  function startAmbient(){
    if(!ctx || ambientStarted) return;
    ambientStarted = true;
    const drone = ctx.createOscillator(); drone.type='sine'; drone.frequency.value=72;
    const droneGain = ctx.createGain(); droneGain.gain.value = 0.05;
    drone.connect(droneGain); droneGain.connect(musicGain); drone.start();
    const shimmer = ctx.createOscillator(); shimmer.type='triangle'; shimmer.frequency.value=220;
    const shimmerGain = ctx.createGain(); shimmerGain.gain.value=0.015;
    const lfo = ctx.createOscillator(); lfo.frequency.value=0.08;
    const lfoGain = ctx.createGain(); lfoGain.gain.value=40;
    lfo.connect(lfoGain); lfoGain.connect(shimmer.frequency);
    shimmer.connect(shimmerGain); shimmerGain.connect(musicGain);
    shimmer.start(); lfo.start();
    ambientNodes = [drone, shimmer, lfo];
  }
  function setIntensity(t){ // 0..1 -> subtle music energy via gain wobble
    if(!musicGain) return;
    musicGain.gain.setTargetAtTime((musicOn?1:0)*(0.16+0.14*t), ctx?ctx.currentTime:0, 0.6);
  }
  return {
    resume,
    setMusicOn(v){ musicOn=v; if(musicGain) musicGain.gain.value = v?0.22:0; },
    setSfxOn(v){ sfxOn=v; if(sfxGain) sfxGain.gain.value = v?0.5:0; },
    startAmbient, setIntensity,
    jump(){ resume(); tone(420,0.16,'sine',0.35,0,620); },
    slide(){ resume(); tone(180,0.18,'sawtooth',0.25,0,90); },
    laneSwitch(){ resume(); tone(500,0.06,'sine',0.12); },
    collect(v){ resume(); const f = v>=100?880:v>=50?740:v>=25?660:520; tone(f,0.14,'triangle',0.3,0,f*1.4); },
    perfect(){ resume(); tone(660,0.12,'square',0.25); tone(990,0.16,'sine',0.3,0.06,1320); },
    nearMiss(){ resume(); tone(300,0.1,'sine',0.2,0,500); },
    collision(){ resume(); noiseBurst(0.35,0.4); tone(90,0.3,'sawtooth',0.3,0,40); },
    combo(){ resume(); tone(540,0.08,'sine',0.18); },
    turn(){ resume(); tone(700,0.2,'sine',0.2,0,880); },
    bell(){ resume(); tone(880,1.4,'sine',0.28,0,860); tone(1320,1.4,'sine',0.12,0.02,1300); },
    ui(){ resume(); tone(400,0.05,'sine',0.15); }
  };
})();

/* =========================== WORLD THEMES =========================== */
const WORLDS = [
  { id:'forest',   name:'Forest of Confusion', endless:'Forest Run',   sky:['#1c2b1e','#0d1710'], road:'#3a4a34', edge:'#6f8f5c', fog:'#8fb08a', accent:'#9ad18a', milestone:600, lesson:'Clarity' },
  { id:'valley',   name:'Valley of Anger',     endless:'Anger Sprint', sky:['#3a1410','#180705'], road:'#5a2a1c', edge:'#c9622f', fog:'#e08a4a', accent:'#e2703a', milestone:700, lesson:'Calm' },
  { id:'cave',     name:'Cave of Greed',       endless:'Treasure Run', sky:['#14101f','#07050c'], road:'#2c2338', edge:'#caa53a', fog:'#3a2f52', accent:'#f0c94a', milestone:800, lesson:'Contentment' },
  { id:'mountain', name:'Mountain of Fear',    endless:'Mountain Run', sky:['#1a2436','#0a0e16'], road:'#414d5c', edge:'#bcd3e6', fog:'#dbe9f5', accent:'#9fc4e8', milestone:900, lesson:'Courage' },
  { id:'temple',   name:'Temple of Wisdom',    endless:'Divine Ascent',road:'#4a1620', edge:'#e8c468', fog:'#c9a876', sky:['#241236','#0d0b1f'], accent:'#ffdd8a', milestone:1000, lesson:'Wisdom' }
];
const DIVINE_THEME = { id:'divine', name:'Divine Run', endless:'Divine Run', sky:['#171335','#0d0b1f'], road:'#3a2f52', edge:'#e8c468', fog:'#8b7bc9', accent:'#ffdd8a', milestone:99999, lesson:null };

function worldById(id){ return WORLDS.find(w=>w.id===id) || DIVINE_THEME; }

/* =========================== INNER OBSTACLE SYSTEM =========================== */
function makeInnerSystem(){
  return {
    fear:0, anger:0, greed:0, confusion:0, doubt:0,
    laneSwitchTimes:[], lastLaneSwitchAt:0,
    lastActionAt:0, cooldowns:{fear:0,anger:0,greed:0,confusion:0,doubt:0},
    toastShown:{fear:false,anger:false,greed:false,confusion:false,doubt:false},
    recentCollisions:[],
    add(stat, amt, now){
      this[stat] = clamp(this[stat] + amt, 0, 100);
      if(this[stat] >= 60 && !this.toastShown[stat]){
        this.toastShown[stat] = true;
        Game.showInnerToast(stat.toUpperCase()+' RISING');
      }
      if(this[stat] < 35) this.toastShown[stat] = false;
    },
    decay(dt){
      ['fear','anger','greed','confusion','doubt'].forEach(k=>{
        this[k] = clamp(this[k] - dt*2.2, 0, 100);
        if(this[k] < 35) this.toastShown[k] = false;
      });
    },
    onLaneSwitch(now){
      this.laneSwitchTimes.push(now);
      this.laneSwitchTimes = this.laneSwitchTimes.filter(t=>now-t<2000);
      if(this.laneSwitchTimes.length>=4 && now-this.cooldowns.anger>2200){
        this.add('anger',9,now); this.cooldowns.anger = now;
      }
      this.lastActionAt = now;
    },
    onAction(now){ this.lastActionAt = now; },
    onCollision(now, wasMismatch){
      this.add('fear',14,now);
      this.recentCollisions.push(now);
      this.recentCollisions = this.recentCollisions.filter(t=>now-t<4500);
      if(this.recentCollisions.length>=2) this.add('confusion',10,now);
      else if(wasMismatch) this.add('confusion',5,now);
    },
    onRiskyChoice(now){
      if(now-this.cooldowns.greed>1800){ this.add('greed',7,now); this.cooldowns.greed = now; }
    },
    tickHesitation(now, running){
      if(!running) return;
      if(now-this.lastActionAt>3000 && now-this.cooldowns.doubt>1000){
        this.add('doubt',4,now); this.cooldowns.doubt = now;
      }
    }
  };
}

/* =========================== MAIN GAME OBJECT =========================== */
const Game = {
  canvas:null, ctx:null, dpr:1,
  W:0, H:0,
  state:'title', // title|howto|settings|credits|hub|entry|running|paused|revival|results
  mode:'divine', // 'divine' | 'world' | 'daily'
  worldId:null,
  theme:DIVINE_THEME,
  seedRng:Math.random,
  lastTime:0,
  reducedMotion:false, highContrast:false,
  inner:null,

  // constants
  SPAWN_DISTANCE:64, // meters "ahead" where a row spawns
  LANE_COUNT:3,
  BASE_SPEED:9,
  MAX_SPEED:24,

  run:null, // per-run mutable state

  init(){
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');
    window.addEventListener('resize', ()=>this.resize());
    this.resize();

    const save = SaveManager.load();
    this.applySettingsFromSave(save);
    UI.init(save);
    Input.init();
    this.lastTime = performance.now();
    requestAnimationFrame(this.loop.bind(this));
  },

  applySettingsFromSave(save){
    this.reducedMotion = !!save.settings.reducedMotion;
    this.highContrast = !!save.settings.highContrast;
    document.body.classList.toggle('reduced-motion', this.reducedMotion);
    document.body.classList.toggle('high-contrast', this.highContrast);
    AudioManager.setMusicOn(save.settings.music);
    AudioManager.setSfxOn(save.settings.sfx);
  },

  resize(){
    this.dpr = Math.min(window.devicePixelRatio||1, 2);
    this.W = window.innerWidth; this.H = window.innerHeight;
    this.canvas.width = this.W*this.dpr; this.canvas.height = this.H*this.dpr;
    this.canvas.style.width = this.W+'px'; this.canvas.style.height = this.H+'px';
    this.ctx.setTransform(this.dpr,0,0,this.dpr,0,0);
  },

  /* ---------------- run lifecycle ---------------- */
  startRun(mode, worldId){
    this.mode = mode;
    this.worldId = worldId || null;
    if(mode==='world') this.theme = worldById(worldId);
    else if(mode==='daily'){
      this.theme = WORLDS[hashStr(todayKey())%WORLDS.length];
      this.seedRng = mulberry32(hashStr(todayKey()));
    } else { this.theme = DIVINE_THEME; }
    if(mode!=='daily') this.seedRng = Math.random;

    this.inner = makeInnerSystem();
    const now = performance.now();
    this.run = {
      startedAt: now,
      distance:0, score:0, sparks:0, combo:0, bestComboRun:0,
      perfectDodges:0, nearMisses:0,
      speed:this.BASE_SPEED, speedJitter:0,
      difficulty: SaveManager.get().settings.difficulty,
      tier:0,
      nextSpawnAhead: 20,
      entities:[], // obstacles + collectibles
      particles:[],
      player:{
        lane:1, targetLane:1, laneFrom:1, laneT:1,
        jumping:false, jumpT:0, jumpStartedAt:0,
        sliding:false, slideT:0, slideStartedAt:0,
        lastLaneSwitchAt:0,
      },
      revivalCharges:0,
      lotusSinceCharge:0,
      collided:false, ended:false,
      lightAwardedThisRun:false,
      milestoneFlashes:{1000:false},
      shakeT:0, shakeMag:0,
      camZ:0
    };
    UI.updateEntryFilled = false;
    UI.setHudWorldLabel(this.theme.id==='divine' ? 'Divine Run' : this.theme.endless);
    UI.showScreen('hud');
    this.state='running';
    AudioManager.resume(); AudioManager.startAmbient();
    UI.updateHUD(this.run);
  },

  pauseRun(){
    if(this.state!=='running') return;
    this.state='paused'; UI.showScreen('pause');
  },
  resumeRun(){
    if(this.state!=='paused') return;
    this.state='running'; UI.showScreen('hud'); this.lastTime = performance.now();
  },
  restartRun(){
    UI.hideAllOverlaysExceptCanvas();
    this.startRun(this.mode, this.worldId);
  },
  quitToHub(){
    this.state='hub'; UI.renderHub(); UI.showScreen('hub');
  },

  endRun(collided){
    if(this.run.ended) return;
    this.run.ended = true;
    if(collided){
      AudioManager.collision();
      this.triggerShake(10);
    }
    // offer revival if charges available and this was a collision
    if(collided && this.run.revivalCharges>0){
      this.state='revival';
      UI.showScreen('revival');
      return;
    }
    this.finishRun();
  },

  finishRun(){
    this.state='results';
    const r = this.run;
    // persist bests
    const save = SaveManager.get();
    const distM = Math.floor(r.distance);
    if(this.mode==='world'){
      const prev = save.bestByWorld[this.worldId] || {score:0,distance:0,combo:0};
      save.bestByWorld[this.worldId] = {
        score: Math.max(prev.score, r.score),
        distance: Math.max(prev.distance, distM),
        combo: Math.max(prev.combo, r.bestComboRun)
      };
      if(distM >= this.theme.milestone && !save.lightsLit[this.worldId]){
        save.lightsLit[this.worldId] = true;
        this.run.lightAwardedThisRun = true;
        const allLit = WORLDS.every(w=>save.lightsLit[w.id]);
        if(allLit && !save.masterUnlocked){
          save.masterUnlocked = true;
        }
      }
    } else if(this.mode==='daily'){
      save.dailyRun.bestScore = Math.max(save.dailyRun.bestScore, r.score);
      save.dailyRun.bestDistance = Math.max(save.dailyRun.bestDistance, distM);
      save.dailyRun.bestCombo = Math.max(save.dailyRun.bestCombo, r.bestComboRun);
      save.dailyRun.playedToday = true;
    } else {
      save.divineBest.score = Math.max(save.divineBest.score, r.score);
      save.divineBest.distance = Math.max(save.divineBest.distance, distM);
      save.divineBest.combo = Math.max(save.divineBest.combo, r.bestComboRun);
    }
    save.achievements.FIRST_RUN = true;
    if(r.perfectDodges>0) save.achievements.FIRST_PERFECT = true;
    if(r.bestComboRun>=10) save.achievements.COMBO_10 = true;
    if(distM>=1000) save.achievements.DISTANCE_1000 = true;
    if(save.masterUnlocked) save.achievements.ALL_LIGHTS = true;
    SaveManager.save();
    UI.renderResults(r, this.theme, this.run.lightAwardedThisRun, save.masterUnlocked && !save.journeyCompleteShown);
    if(save.masterUnlocked && !save.journeyCompleteShown){
      save.journeyCompleteShown = true; SaveManager.save();
    }
    UI.showScreen('results');
  },

  reviveYes(){
    const r = this.run;
    r.revivalCharges--; r.ended=false; r.collided=false;
    // clear nearby danger (remove anything close; keep far-off rows so play continues smoothly)
    r.entities = r.entities.filter(e=> e.ahead > this.SPAWN_DISTANCE*0.4);
    r.player.jumping=false; r.player.sliding=false;
    this.state='running'; UI.showScreen('hud');
    Game.spawnParticlesBurst(this.W/2, this.H*0.7, this.theme.accent, 24);
  },
  reviveNo(){ this.finishRun(); },

  /* ---------------- input actions (called by Input) ---------------- */
  moveLane(dir){
    if(this.state!=='running') return;
    const p = this.run.player;
    const target = clamp(p.targetLane+dir, 0, this.LANE_COUNT-1);
    if(target===p.targetLane) return;
    p.laneFrom = this.currentLaneX(p);
    p.targetLane = target;
    p.laneT = 0;
    p.lastLaneSwitchAt = performance.now();
    AudioManager.laneSwitch();
    this.inner.onLaneSwitch(performance.now());
  },
  currentLaneX(p){ return lerp(p.laneFrom!==undefined?p.laneFrom:p.lane, p.targetLane, easeOutCubic(p.laneT||1)); },
  doJump(){
    if(this.state!=='running') return;
    const p = this.run.player;
    if(p.jumping || p.sliding) return;
    p.jumping = true; p.jumpT = 0; p.jumpStartedAt = performance.now();
    AudioManager.jump();
    this.inner.onAction(performance.now());
  },
  doSlide(){
    if(this.state!=='running') return;
    const p = this.run.player;
    if(p.sliding || p.jumping) return;
    p.sliding = true; p.slideT = 0; p.slideStartedAt = performance.now();
    AudioManager.slide();
    this.inner.onAction(performance.now());
  },

  triggerShake(mag){ if(this.reducedMotion) return; this.run.shakeMag = Math.max(this.run.shakeMag, mag); this.run.shakeT = 0.3; },

  showInnerToast(text){ UI.showInnerToast(text); },

  /* ---------------- spawn / patterns ---------------- */
  spawnRow(){
    const r = this.run;
    const tier = r.tier;
    const greedFactor = this.inner.greed/100;
    const confusionFactor = this.inner.confusion/100;
    const lanes = [null,null,null]; // per lane: {ent}
    const rng = this.seedRng;

    // decide number of blocking-ish elements
    let obstacleCount = 1 + Math.floor(rng()*Math.min(2+tier, 3));
    if(rng() < 0.12 + greedFactor*0.15) obstacleCount = Math.min(3, obstacleCount+1);
    let laneBlockedCount = 0;
    const usedLanes = [];
    const obstacleTypes = ['lane','jump','slide'];
    if(tier>=1) obstacleTypes.push('moving');

    for(let i=0;i<obstacleCount;i++){
      let lane = Math.floor(rng()*3);
      let tries=0;
      while(lanes[lane] && tries<6){ lane=Math.floor(rng()*3); tries++; }
      if(lanes[lane]) continue;
      let type = choice(obstacleTypes);
      if(type==='lane'){
        if(laneBlockedCount >= this.LANE_COUNT-1) type = rng()<0.5?'jump':'slide';
        else laneBlockedCount++;
      }
      lanes[lane] = { ent:'obstacle', type, phase: rng()*Math.PI*2 };
      usedLanes.push(lane);
    }
    // guarantee at least one traversable lane (not lane-blocked)
    if(lanes.every(l=>l && l.type==='lane')){
      const idx = Math.floor(rng()*3);
      lanes[idx] = null;
    }

    // choice row: occasionally sculpt a risk/reward configuration
    let isChoiceRow=false;
    if(tier>=1 && rng()<0.22){
      isChoiceRow = true;
      const emptyLanes = [0,1,2].filter(i=>!lanes[i]);
      if(emptyLanes.length>=2){
        const safe = emptyLanes[0], risky = emptyLanes[1];
        lanes[safe] = null;
        lanes[risky] = { ent:'obstacle', type: rng()<0.5?'jump':'slide', phase:0, risky:true };
        // rich reward cluster in risky lane handled below via collectible on same lane
      }
    }

    // collectibles: fill some empty lanes
    for(let lane=0;lane<3;lane++){
      if(lanes[lane] && lanes[lane].ent==='obstacle' && !lanes[lane].risky) continue;
      const p = lanes[lane] && lanes[lane].risky ? 0.85 : (0.35+greedFactor*0.25);
      if(rng() < p){
        let ctype='spark';
        const roll = rng();
        if(lanes[lane] && lanes[lane].risky) ctype = roll<0.5?'symbol':'lotus';
        else if(roll<0.08) ctype='symbol';
        else if(roll<0.28) ctype='lotus';
        else if(roll<0.55) ctype='wisdom';
        if(lanes[lane] && lanes[lane].risky){
          // keep obstacle, stack collectible as separate visual offset (rendered near same lane)
          lanes[lane].reward = ctype;
        } else {
          lanes[lane] = { ent:'collectible', ctype };
        }
      }
    }

    // decoys from confusion (purely visual, non-colliding)
    const addDecoy = rng() < confusionFactor*0.4;

    const id0 = Math.random();
    for(let lane=0;lane<3;lane++){
      const cell = lanes[lane];
      if(!cell) continue;
      if(cell.ent==='obstacle'){
        r.entities.push({
          id:id0+lane*0.001, kind:'obstacle', type:cell.type, lane, ahead:this.SPAWN_DISTANCE,
          resolved:false, phase:cell.phase||0, risky:!!cell.risky, reward:cell.reward||null, rewardTaken:false, choiceRow:isChoiceRow
        });
      } else {
        r.entities.push({
          id:id0+lane*0.001+0.5, kind:'collectible', ctype:cell.ctype, lane, ahead:this.SPAWN_DISTANCE, taken:false
        });
      }
    }
    if(addDecoy){
      const lane = Math.floor(rng()*3);
      r.entities.push({ id:id0+9, kind:'decoy', lane, ahead:this.SPAWN_DISTANCE, type: rng()<0.5?'jump':'lane' });
    }
  },

  /* ---------------- particles ---------------- */
  spawnParticlesBurst(x,y,color,count){
    if(this.reducedMotion) count = Math.min(count,6);
    const r = this.run; if(!r) return;
    for(let i=0;i<count;i++){
      const ang = rand(0,Math.PI*2), spd = rand(40,180);
      r.particles.push({ x,y, vx:Math.cos(ang)*spd, vy:Math.sin(ang)*spd - 60, life:rand(0.4,0.9), t:0, color, size:rand(2,4.5) });
    }
  },

  /* ---------------- update ---------------- */
  loop(ts){
    let dt = (ts - this.lastTime)/1000;
    this.lastTime = ts;
    dt = Math.min(dt, 0.05);

    if(this.state==='running') this.update(dt);
    this.render(dt);
    requestAnimationFrame(this.loop.bind(this));
  },

  update(dt){
    const r = this.run, p = r.player;
    const now = performance.now();

    // difficulty progression
    r.tier = Math.min(6, Math.floor(r.distance/150));
    const diffMul = r.difficulty==='master' ? 1.28 : (r.difficulty==='focus'?1.0:1.0);
    const targetSpeed = clamp(this.BASE_SPEED + r.tier*1.9, this.BASE_SPEED, this.MAX_SPEED) * diffMul;
    r.speed = lerp(r.speed, targetSpeed, dt*0.6);

    // anger -> speed instability
    const angerT = this.inner.anger/100;
    r.speedJitter = lerp(r.speedJitter, Math.sin(now/220)*angerT*2.2, dt*3);
    const effSpeed = Math.max(3, r.speed + r.speedJitter);

    r.distance += effSpeed*dt;
    r.score += effSpeed*dt*0.4;

    // inner system decay + hesitation
    this.inner.decay(dt);
    this.inner.tickHesitation(now, true);
    AudioManager.setIntensity(clamp(r.tier/6 + angerT*0.3,0,1));

    // player lane interpolation
    p.laneT = clamp((p.laneT||0) + dt/0.16, 0, 1);

    // jump physics
    if(p.jumping){
      p.jumpT += dt/0.52;
      if(p.jumpT>=1){ p.jumping=false; p.jumpT=0; }
    }
    if(p.sliding){
      p.slideT += dt/0.6;
      if(p.slideT>=1){ p.sliding=false; p.slideT=0; }
    }

    // spawn rows
    r.nextSpawnAhead -= effSpeed*dt;
    if(r.nextSpawnAhead<=0){
      this.spawnRow();
      const base = clamp(30 - r.tier*2.6, 14, 30);
      const greedJit = this.inner.greed/100*3;
      r.nextSpawnAhead = base + rand(-3,3) + greedJit;
    }

    // milestone cinematic
    if(!r.milestoneFlashes[1000] && r.distance>=1000){
      r.milestoneFlashes[1000]=true;
      UI.showCinematicSequence([
        'YOU ARE NOT RUNNING FROM THE OBSTACLE.',
        'YOU ARE LEARNING TO PASS THROUGH IT.'
      ]);
    }

    // move entities & resolve
    const COLLIDE_AT = 2.0;
    for(let i=r.entities.length-1;i>=0;i--){
      const e = r.entities[i];
      e.ahead -= effSpeed*dt;
      if(e.kind==='obstacle' && e.type==='moving'){
        e.lane = clamp(1 + Math.round(Math.sin(now/500 + e.phase)), 0, 2);
      }
      const playerLane = p.targetLane;

      if(e.kind==='collectible' && !e.taken && e.ahead<=COLLIDE_AT && e.lane===playerLane){
        e.taken = true;
        this.collectItem(e);
      }
      if(e.kind==='obstacle' && !e.resolved && e.ahead<=COLLIDE_AT){
        e.resolved = true;
        this.resolveObstacle(e, p, now);
      }
      if(e.kind==='obstacle' && e.reward && !e.rewardTaken && e.ahead<=COLLIDE_AT && e.lane===playerLane){
        e.rewardTaken = true;
        this.collectItem({ ctype:e.reward, lane:e.lane });
        this.inner.onRiskyChoice(now);
      }
      if(e.ahead < -6) r.entities.splice(i,1);
    }

    // particles
    for(let i=r.particles.length-1;i>=0;i--){
      const pt = r.particles[i];
      pt.t += dt;
      pt.x += pt.vx*dt; pt.y += pt.vy*dt; pt.vy += 220*dt;
      if(pt.t>=pt.life) r.particles.splice(i,1);
    }
    if(r.shakeT>0){ r.shakeT -= dt; r.shakeMag *= 0.9; if(r.shakeT<=0) r.shakeMag=0; }

    UI.updateHUD(r);

    if(r.collided) this.endRun(true);
  },

  collectItem(e){
    const r = this.run;
    const values = { spark:10, wisdom:25, lotus:50, symbol:100 };
    const val = values[e.ctype]||10;
    const mult = 1 + Math.min(r.combo,20)*0.05;
    r.score += Math.round(val*mult);
    r.sparks += (e.ctype==='spark'?1:0) + (e.ctype!=='spark'?Math.round(val/10):0);
    r.combo++;
    r.bestComboRun = Math.max(r.bestComboRun, r.combo);
    if(e.ctype==='lotus'){
      r.lotusSinceCharge++;
      if(r.lotusSinceCharge>=3){ r.lotusSinceCharge=0; r.revivalCharges = Math.min(2,r.revivalCharges+1); }
    }
    AudioManager.collect(val);
    if(r.combo>0 && r.combo%5===0) AudioManager.combo();
    const lx = this.laneScreenX(e.lane, 0.86), ly = this.H*0.78;
    this.spawnParticlesBurst(lx, ly, this.theme.accent, 10);
    UI.flashScore();
  },

  resolveObstacle(e, p, now){
    const r = this.run;
    const sameLane = e.lane===p.targetLane;
    if(!sameLane){
      // avoided by lane position — check near miss (switched recently)
      if(now - p.lastLaneSwitchAt < 450){
        r.nearMisses++; r.combo++; r.bestComboRun=Math.max(r.bestComboRun,r.combo);
        r.score += 25;
        AudioManager.nearMiss();
        UI.flashScore();
        this.spawnParticlesBurst(this.laneScreenX(p.targetLane,0.86), this.H*0.78, '#ffffff', 8);
      }
      if(e.choiceRow || e.risky) this.inner.onRiskyChoice(now);
      return;
    }
    // same lane: need correct action
    let ok=false, usedAction=false;
    if(e.type==='jump'){ ok = p.jumping; usedAction = p.jumping; }
    else if(e.type==='slide'){ ok = p.sliding; usedAction = p.sliding; }
    else { ok = false; } // 'lane'/'moving' blocking obstacle in same lane = always a hit

    if(ok){
      let perfect=false;
      const startedAt = e.type==='jump'?p.jumpStartedAt:p.slideStartedAt;
      if(now-startedAt < 240){ perfect=true; }
      if(perfect){
        r.perfectDodges++; r.combo++; r.bestComboRun=Math.max(r.bestComboRun,r.combo);
        r.score += 100;
        AudioManager.perfect();
        if(!this.reducedMotion) this.timeDilate(0.35,0.1);
        UI.showFloatText('PERFECT +100', this.laneScreenX(e.lane,0.8), this.H*0.62, '#ffdd8a');
        this.spawnParticlesBurst(this.laneScreenX(e.lane,0.8), this.H*0.7, '#ffdd8a', 16);
      } else {
        r.combo++; r.bestComboRun=Math.max(r.bestComboRun,r.combo);
        r.score += 15;
      }
      if(e.choiceRow || e.risky) this.inner.onRiskyChoice(now);
    } else {
      // collision
      r.combo = 0;
      r.collided = true;
      const mismatch = e.type!=='lane';
      this.inner.onCollision(now, mismatch);
      UI.showFloatText('CRASH', this.laneScreenX(e.lane,0.86), this.H*0.72, '#ff8080');
      this.spawnParticlesBurst(this.laneScreenX(e.lane,0.86), this.H*0.76, '#ff8080', 20);
    }
  },

  timeDilate(strength, dur){
    // purely visual: briefly slow entity motion sensation by nudging speed down
    if(this.reducedMotion) return;
    const r = this.run;
    const orig = r.speed;
    r.speed = orig*(1-strength);
    setTimeout(()=>{ if(this.run===r) r.speed = orig; }, dur*1000);
  },

  /* ---------------- rendering ---------------- */
  laneScreenX(lane, z){
    // lane may be an integer (obstacles) or a fractional in-transition
    // value (player mid-switch), so interpolate between offset anchors.
    const cx = this.W/2;
    const halfW = lerp(this.W*0.02, this.W*0.46, Math.pow(z,1.4));
    const offsets = [-0.62,0,0.62];
    const lo = clamp(Math.floor(lane),0,2);
    const hi = clamp(Math.ceil(lane),0,2);
    const t = lane - lo;
    const off = lerp(offsets[lo], offsets[hi], t);
    return cx + off*halfW;
  },
  laneScreenY(z){
    const horizon = this.H*0.34;
    const bottom = this.H*0.97;
    return lerp(horizon, bottom, z);
  },
  scaleAtZ(z){ return lerp(0.12,1,Math.pow(z,1.25)); },

  render(dt){
    const ctx = this.ctx, W=this.W, H=this.H, theme=this.theme;
    ctx.clearRect(0,0,W,H);

    // sky
    const skyGrad = ctx.createLinearGradient(0,0,0,H*0.4);
    skyGrad.addColorStop(0, theme.sky[0]);
    skyGrad.addColorStop(1, theme.sky[1]);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0,0,W,H*0.4);

    // ambient stars/fireflies on title/hub too
    this.drawAmbientSparkles(ctx, W, H);

    if(this.state==='running' || this.state==='paused' || this.state==='revival'){
      this.renderRun(ctx,dt);
    } else {
      // idle road behind menus for atmosphere
      this.renderIdleRoad(ctx);
    }
  },

  drawAmbientSparkles(ctx,W,H){
    const t = performance.now()/1000;
    ctx.save();
    for(let i=0;i<14;i++){
      const x = (Math.sin(i*12.9+t*0.15)*0.5+0.5)*W;
      const y = (Math.sin(i*7.3+t*0.1)*0.5+0.5)*H*0.35;
      const a = (Math.sin(t*1.3+i)*0.5+0.5)*0.5+0.15;
      ctx.globalAlpha = a;
      ctx.fillStyle = this.theme.accent||'#ffdd8a';
      ctx.beginPath(); ctx.arc(x,y,1.6,0,Math.PI*2); ctx.fill();
    }
    ctx.restore();
  },

  renderIdleRoad(ctx){
    const W=this.W,H=this.H;
    ctx.save();
    ctx.translate(0, Math.sin(performance.now()/2600)*4);
    this.drawRoad(ctx, 1);
    ctx.restore();
    ctx.fillStyle='rgba(13,11,31,0.35)';
    ctx.fillRect(0,0,W,H);
  },

  drawRoad(ctx, alpha){
    const W=this.W,H=this.H, theme=this.theme;
    ctx.globalAlpha = alpha;
    const horizonY = this.laneScreenY(0), bottomY=this.laneScreenY(1);
    // ground
    const groundGrad = ctx.createLinearGradient(0,horizonY,0,bottomY);
    groundGrad.addColorStop(0, theme.road); groundGrad.addColorStop(1, this.shade(theme.road,-14));
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0,horizonY-4,W,bottomY-horizonY+30);

    // road trapezoid
    const topHalf = lerp(W*0.02,W*0.46,Math.pow(0.02,1.4));
    const cx = W/2;
    ctx.beginPath();
    ctx.moveTo(cx-topHalf*0.75, horizonY);
    ctx.lineTo(cx+topHalf*0.75, horizonY);
    ctx.lineTo(cx+W*0.5, bottomY);
    ctx.lineTo(cx-W*0.5, bottomY);
    ctx.closePath();
    ctx.fillStyle = this.shade(theme.road, 10);
    ctx.fill();

    // lane divider lines
    ctx.strokeStyle = theme.edge; ctx.globalAlpha = alpha*0.55;
    [-0.31,0.31].forEach(off=>{
      ctx.beginPath();
      for(let z=0;z<=1;z+=0.05){
        const x = cx + off*lerp(W*0.02,W*0.46,Math.pow(z,1.4))*2;
        const y = this.laneScreenY(z);
        z===0?ctx.moveTo(x,y):ctx.lineTo(x,y);
      }
      ctx.stroke();
    });
    ctx.globalAlpha = alpha;

    // edges
    ctx.strokeStyle = theme.edge; ctx.lineWidth=3;
    ctx.beginPath();
    ctx.moveTo(cx-topHalf*0.75, horizonY); ctx.lineTo(cx-W*0.5,bottomY); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx+topHalf*0.75, horizonY); ctx.lineTo(cx+W*0.5,bottomY); ctx.stroke();
    ctx.globalAlpha = 1;
  },

  shade(hex, amt){
    const c = hex.replace('#','');
    const num = parseInt(c.length===3? c.split('').map(x=>x+x).join(''):c,16);
    let r=(num>>16)+amt, g=((num>>8)&0xff)+amt, b=(num&0xff)+amt;
    r=clamp(r,0,255);g=clamp(g,0,255);b=clamp(b,0,255);
    return '#'+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1);
  },

  renderRun(ctx,dt){
    const r = this.run, p = r.player, W=this.W,H=this.H;
    let shakeX=0, shakeY=0;
    if(r.shakeMag>0.1){ shakeX = rand(-1,1)*r.shakeMag; shakeY = rand(-1,1)*r.shakeMag*0.5; }
    ctx.save();
    ctx.translate(shakeX,shakeY);

    this.drawRoad(ctx,1);

    // sort entities far->near for correct overlap
    const sorted = r.entities.slice().sort((a,b)=> b.ahead - a.ahead);
    sorted.forEach(e=>{
      const z = clamp(1-e.ahead/this.SPAWN_DISTANCE,0,1);
      if(z<0||z>1.02) return;
      const x = this.laneScreenX(e.lane,z);
      const y = this.laneScreenY(z);
      const s = this.scaleAtZ(z);
      if(e.kind==='obstacle') this.drawObstacle(ctx,e,x,y,s,z);
      else if(e.kind==='collectible' && !e.taken) this.drawCollectible(ctx,e,x,y,s);
      else if(e.kind==='decoy') this.drawDecoy(ctx,e,x,y,s);
      if(e.reward && !e.rewardTaken){
        this.drawCollectible(ctx,{ctype:e.reward}, x, y-18*s, s*0.8);
      }
    });

    // player
    this.drawPlayer(ctx,p);

    // particles
    r.particles.forEach(pt=>{
      ctx.globalAlpha = clamp(1-pt.t/pt.life,0,1);
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x,pt.y,pt.size,0,Math.PI*2); ctx.fill();
    });
    ctx.globalAlpha=1;

    ctx.restore();

    // fear fog overlay
    const fearT = this.inner.fear/100;
    if(fearT>0.02){
      ctx.fillStyle = this.theme.fog;
      ctx.globalAlpha = fearT*0.42;
      ctx.fillRect(0,0,W,H);
      ctx.globalAlpha=1;
      // darken further
      ctx.fillStyle='#000';
      ctx.globalAlpha = fearT*0.18;
      ctx.fillRect(0,0,W,H);
      ctx.globalAlpha=1;
    }
  },

  drawObstacle(ctx,e,x,y,s,z){
    ctx.save();
    ctx.translate(x,y);
    const w = 46*s, h = 46*s;
    let color = this.theme.edge;
    ctx.globalAlpha = 0.98;
    if(e.type==='jump'){ // low obstacle -> squat block
      ctx.fillStyle = this.shade(color,-30);
      ctx.fillRect(-w/2,-h*0.32,w,h*0.32);
      ctx.strokeStyle = color; ctx.lineWidth = 2*s; ctx.strokeRect(-w/2,-h*0.32,w,h*0.32);
    } else if(e.type==='slide'){ // overhead beam
      ctx.fillStyle = this.shade(color,-20);
      ctx.fillRect(-w/2,-h*1.15,w,h*0.4);
      ctx.strokeStyle=color; ctx.lineWidth=2*s; ctx.strokeRect(-w/2,-h*1.15,w,h*0.4);
      // support hint
      ctx.fillRect(-w*0.06,-h*0.75,w*0.12,h*0.75);
    } else { // 'lane' or 'moving' full block (pillar/statue-base/rolling stone)
      if(e.type==='moving'){
        ctx.fillStyle = this.shade('#8a8a8a',10);
        ctx.beginPath(); ctx.arc(0,-h*0.35,h*0.42,0,Math.PI*2); ctx.fill();
        ctx.strokeStyle = color; ctx.lineWidth=2*s; ctx.stroke();
      } else {
        ctx.fillStyle = this.shade(this.theme.road,-6);
        ctx.fillRect(-w*0.32,-h*1.1,w*0.64,h*1.1);
        ctx.strokeStyle = color; ctx.lineWidth=2*s; ctx.strokeRect(-w*0.32,-h*1.1,w*0.64,h*1.1);
        ctx.fillStyle = color; ctx.globalAlpha=0.5;
        ctx.fillRect(-w*0.32,-h*1.1,w*0.64,h*0.14);
        ctx.globalAlpha=1;
      }
    }
    if(e.risky){
      ctx.strokeStyle='#ff6a6a'; ctx.lineWidth=1.5*s; ctx.globalAlpha=0.7;
      ctx.strokeRect(-w*0.5,-h*1.2,w,h*1.2);
      ctx.globalAlpha=1;
    }
    ctx.restore();
  },

  drawDecoy(ctx,e,x,y,s){
    // confusion-driven fake obstacle: translucent, flickers, never collides
    const flicker = 0.18 + Math.abs(Math.sin(performance.now()/140))*0.14;
    ctx.save();
    ctx.globalAlpha = flicker;
    ctx.translate(x,y);
    const w=46*s,h=46*s;
    ctx.fillStyle = '#ffffff';
    if(e.type==='jump') ctx.fillRect(-w/2,-h*0.32,w,h*0.32);
    else ctx.fillRect(-w*0.32,-h*1.1,w*0.64,h*1.1);
    ctx.restore();
  },

  drawCollectible(ctx,e,x,y,s){
    const colors = { spark:'#ffe89a', wisdom:'#9adcff', lotus:'#ff9ad4', symbol:'#ffd24a' };
    const col = colors[e.ctype]||'#ffe89a';
    const bob = Math.sin(performance.now()/220 + x*0.02)*4*s;
    ctx.save();
    ctx.translate(x, y - 26*s + bob);
    ctx.shadowColor = col; ctx.shadowBlur = 12*s;
    ctx.fillStyle = col;
    if(e.ctype==='symbol'){
      this.drawStar(ctx,0,0,7*s,3.4*s,6);
    } else {
      const r = e.ctype==='lotus'?10*s:e.ctype==='wisdom'?8*s:6*s;
      ctx.beginPath(); ctx.arc(0,0,r,0,Math.PI*2); ctx.fill();
    }
    ctx.restore();
  },
  drawStar(ctx,cx,cy,outerR,innerR,points){
    ctx.beginPath();
    for(let i=0;i<points*2;i++){
      const r = i%2===0?outerR:innerR;
      const a = (Math.PI/points)*i - Math.PI/2;
      const x = cx+Math.cos(a)*r, y=cy+Math.sin(a)*r;
      i===0?ctx.moveTo(x,y):ctx.lineTo(x,y);
    }
    ctx.closePath(); ctx.fill();
  },

  drawPlayer(ctx,p){
    const x = this.laneScreenX(this.currentLaneX(p), 0.86);
    let y = this.laneScreenY(0.86);
    const s = this.scaleAtZ(0.86)*1.05;
    let jumpOffset=0, squash=1, stretch=1;
    if(p.jumping){
      jumpOffset = Math.sin(p.jumpT*Math.PI)*70*s;
      stretch = 1+Math.sin(p.jumpT*Math.PI)*0.15;
    }
    let slideSquash=1;
    if(p.sliding){ slideSquash = 0.55; }
    y -= jumpOffset;
    ctx.save();
    ctx.translate(x,y);
    // shadow
    ctx.globalAlpha = 0.35*(1-jumpOffset/140);
    ctx.fillStyle='#000';
    ctx.beginPath(); ctx.ellipse(0, 6*s + jumpOffset*0.9, 20*s, 6*s, 0,0,Math.PI*2); ctx.fill();
    ctx.globalAlpha=1;

    const bodyH = 44*s*stretch*slideSquash;
    const bodyW = 24*s*(1/slideSquash>1.3?1.3:1/slideSquash);
    ctx.fillStyle = this.theme.accent;
    ctx.strokeStyle = '#1b1330'; ctx.lineWidth=2;
    ctx.beginPath();
    ctx.moveTo(0,-bodyH);
    ctx.quadraticCurveTo(bodyW/2, -bodyH*0.6, bodyW*0.4, 0);
    ctx.quadraticCurveTo(0, 4, -bodyW*0.4, 0);
    ctx.quadraticCurveTo(-bodyW/2, -bodyH*0.6, 0, -bodyH);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // small golden head glow to suggest divine spark companion
    ctx.beginPath();
    ctx.fillStyle = '#fff4d6';
    ctx.arc(0,-bodyH-6*s,7*s,0,Math.PI*2); ctx.fill();
    ctx.restore();
  },

  /* ---------------- helpers for UI numbers ---------------- */
  fmtDistance(m){ return Math.floor(m)+' m'; }
};

/* =========================== INPUT =========================== */
const Input = {
  init(){
    window.addEventListener('keydown', e=>{
      if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key)) e.preventDefault();
      switch(e.key){
        case 'ArrowLeft': case 'a': case 'A': Game.moveLane(-1); break;
        case 'ArrowRight': case 'd': case 'D': Game.moveLane(1); break;
        case 'ArrowUp': case 'w': case 'W': case ' ': Game.doJump(); break;
        case 'ArrowDown': case 's': case 'S': Game.doSlide(); break;
        case 'Escape':
          if(Game.state==='running') Game.pauseRun();
          else if(Game.state==='paused') Game.resumeRun();
          break;
      }
    }, {passive:false});

    // touch buttons
    const bind = (id,fn)=>{
      const el = document.getElementById(id);
      if(!el) return;
      el.addEventListener('touchstart', ev=>{ ev.preventDefault(); fn(); }, {passive:false});
      el.addEventListener('click', fn);
    };
    bind('touch-left', ()=>Game.moveLane(-1));
    bind('touch-right', ()=>Game.moveLane(1));
    bind('touch-jump', ()=>Game.doJump());
    bind('touch-slide', ()=>Game.doSlide());

    // swipe on canvas
    let sx=0,sy=0,st=0,active=false;
    const canvas = document.getElementById('game-canvas');
    canvas.addEventListener('touchstart', e=>{
      if(Game.state!=='running') return;
      const t=e.changedTouches[0]; sx=t.clientX; sy=t.clientY; st=performance.now(); active=true;
    }, {passive:true});
    canvas.addEventListener('touchend', e=>{
      if(!active) return; active=false;
      if(Game.state!=='running') return;
      const t = e.changedTouches[0];
      const dx = t.clientX-sx, dy = t.clientY-sy;
      const adx=Math.abs(dx), ady=Math.abs(dy);
      const dt = performance.now()-st;
      if(Math.max(adx,ady) < 24 || dt>700) return;
      if(adx>ady){ Game.moveLane(dx>0?1:-1); }
      else { dy<0 ? Game.doJump() : Game.doSlide(); }
    }, {passive:true});

    canvas.addEventListener('click', ()=>AudioManager.resume());
  }
};

/* =========================== UI LAYER =========================== */
const UI = {
  screens:{},
  scoreFlashEl:null,
  init(save){
    document.querySelectorAll('.screen').forEach(el=>{ this.screens[el.id.replace('screen-','')] = el; });
    document.body.addEventListener('click', e=>{
      const btn = e.target.closest('[data-action]');
      if(!btn) return;
      AudioManager.ui();
      this.handleAction(btn.getAttribute('data-action'), btn);
    });
    // settings bindings
    const opt = (id)=>document.getElementById(id);
    opt('opt-music').checked = save.settings.music;
    opt('opt-sfx').checked = save.settings.sfx;
    opt('opt-reduced-motion').checked = save.settings.reducedMotion;
    opt('opt-high-contrast').checked = save.settings.highContrast;
    opt('opt-difficulty').value = save.settings.difficulty;
    opt('opt-master-lock').disabled = !save.masterUnlocked;
    if(save.masterUnlocked) opt('opt-master-lock').textContent='Master';

    opt('opt-music').addEventListener('change', e=>{
      const s=SaveManager.get(); s.settings.music=e.target.checked; SaveManager.save();
      AudioManager.setMusicOn(e.target.checked);
    });
    opt('opt-sfx').addEventListener('change', e=>{
      const s=SaveManager.get(); s.settings.sfx=e.target.checked; SaveManager.save();
      AudioManager.setSfxOn(e.target.checked);
    });
    opt('opt-reduced-motion').addEventListener('change', e=>{
      const s=SaveManager.get(); s.settings.reducedMotion=e.target.checked; SaveManager.save();
      Game.reducedMotion = e.target.checked;
      document.body.classList.toggle('reduced-motion', e.target.checked);
    });
    opt('opt-high-contrast').addEventListener('change', e=>{
      const s=SaveManager.get(); s.settings.highContrast=e.target.checked; SaveManager.save();
      Game.highContrast = e.target.checked;
      document.body.classList.toggle('high-contrast', e.target.checked);
    });
    opt('opt-difficulty').addEventListener('change', e=>{
      const s=SaveManager.get(); s.settings.difficulty=e.target.value; SaveManager.save();
    });

    this.showScreen('title');
  },

  handleAction(action, btn){
    const save = SaveManager.get();
    switch(action){
      case 'begin-journey': this.renderHub(); this.showScreen('hub'); break;
      case 'divine-run': this.openEntry('divine', null); break;
      case 'daily-run': this.openEntry('daily', null); break;
      case 'how-to-play': this.showScreen('howto'); break;
      case 'settings': this.showScreen('settings'); break;
      case 'credits': this.showScreen('credits'); break;
      case 'back-title': this.showScreen('title'); break;
      case 'back-hub': this.renderHub(); this.showScreen('hub'); break;
      case 'reset-save':
        SaveManager.reset();
        location.reload();
        break;
      case 'start-run':
        Game.startRun(this._pendingMode, this._pendingWorldId);
        break;
      case 'pause-run': Game.pauseRun(); break;
      case 'resume-run': Game.resumeRun(); break;
      case 'restart-run': Game.restartRun(); break;
      case 'quit-to-hub': Game.quitToHub(); break;
      case 'run-again': Game.startRun(Game.mode, Game.worldId); break;
      case 'revive-yes': Game.reviveYes(); break;
      case 'revive-no': Game.reviveNo(); break;
      default:
        if(action && action.startsWith('world:')){
          const id = action.split(':')[1];
          this.openEntry('world', id);
        }
    }
  },

  openEntry(mode, worldId){
    this._pendingMode = mode; this._pendingWorldId = worldId;
    const save = SaveManager.get();
    let best, title, tagline;
    if(mode==='divine'){ best = save.divineBest; title='Divine Run'; tagline='How far can you go?'; }
    else if(mode==='daily'){ best = save.dailyRun; title="Today's Divine Run"; tagline='A new path, seeded by the date.'; }
    else { const w = worldById(worldId); best = save.bestByWorld[worldId]||{score:0,distance:0,combo:0}; title=w.name; tagline=w.endless; }
    document.getElementById('entry-title').textContent = title;
    document.getElementById('entry-tagline').textContent = tagline;
    document.getElementById('entry-best-score').textContent = Math.floor(best.bestScore!==undefined?best.bestScore:best.score||0);
    document.getElementById('entry-best-distance').textContent = Math.floor(best.bestDistance!==undefined?best.bestDistance:best.distance||0)+'m';
    document.getElementById('entry-best-combo').textContent = '×'+(best.bestCombo!==undefined?best.bestCombo:best.combo||0);
    this.showScreen('run-entry');
  },

  renderHub(){
    const save = SaveManager.get();
    const lightsEl = document.getElementById('hub-lights');
    lightsEl.innerHTML = WORLDS.map(w=>`<span class="hub-light-dot ${save.lightsLit[w.id]?'lit':''}" title="${w.lesson}"></span>`).join('');
    const worldsEl = document.getElementById('hub-worlds');
    worldsEl.innerHTML = WORLDS.map(w=>{
      const best = save.bestByWorld[w.id];
      const lit = save.lightsLit[w.id];
      return `<button class="world-card" data-action="world:${w.id}">
        <span class="wc-name">${w.name}${lit?' ✦':''}</span>
        <span class="wc-theme">${w.endless} · goal ${w.milestone}m</span>
        <span class="wc-best">${best? 'Best '+best.distance+'m · ×'+best.combo : 'Not yet run'}</span>
      </button>`;
    }).join('');
  },

  showScreen(name){
    Object.values(this.screens).forEach(el=>el.classList.remove('active'));
    if(this.screens[name]) this.screens[name].classList.add('active');
    document.getElementById('touch-controls').classList.toggle('hidden', name!=='hud');
  },
  hideAllOverlaysExceptCanvas(){ this.showScreen('hud'); },

  updateHUD(r){
    document.getElementById('hud-distance').textContent = Game.fmtDistance(r.distance);
    document.getElementById('hud-score').textContent = Math.floor(r.score);
    document.getElementById('hud-combo').textContent = r.combo>1 ? ('COMBO ×'+r.combo) : '';
    document.getElementById('hud-sparks').textContent = r.sparks;
  },
  setHudWorldLabel(text){ document.getElementById('hud-world').textContent = text; },
  flashScore(){
    const el = document.getElementById('hud-score');
    el.style.transform='scale(1.15)';
    setTimeout(()=>{ el.style.transform='scale(1)'; }, 140);
  },

  showInnerToast(text){
    const el = document.getElementById('hud-inner-toast');
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(this._innerToastTimer);
    this._innerToastTimer = setTimeout(()=>el.classList.remove('show'), 1800);
  },

  showFloatText(text,x,y,color){
    const layer = document.getElementById('toast-layer');
    const el = document.createElement('div');
    el.className='toast';
    el.textContent=text;
    el.style.left = x+'px'; el.style.top = y+'px';
    el.style.color = color||'#ffdd8a';
    el.style.fontSize = '18px';
    el.style.transform='translate(-50%,-50%)';
    layer.appendChild(el);
    setTimeout(()=>el.remove(), 950);
  },
  showCinematicSequence(lines){
    const layer = document.getElementById('toast-layer');
    lines.forEach((line,i)=>{
      setTimeout(()=>{
        const el = document.createElement('div');
        el.className='toast toast-cinematic';
        el.textContent=line;
        layer.appendChild(el);
        setTimeout(()=>el.remove(), 3300);
      }, i*2600);
    });
    AudioManager.bell();
  },

  renderResults(r, theme, lightAwarded, journeyComplete){
    document.getElementById('results-title').textContent = journeyComplete ? 'The Obstacle Was Never The End' :
      (r.collided ? 'The Path Ends Here' : 'Journey Paused');
    const grid = document.getElementById('results-grid');
    const rows = [
      ['Score', Math.floor(r.score)],
      ['Distance', Math.floor(r.distance)+' m'],
      ['Best Combo', '×'+r.bestComboRun],
      ['Divine Sparks', r.sparks],
      ['Perfect Dodges', r.perfectDodges],
      ['Near Misses', r.nearMisses]
    ];
    grid.innerHTML = rows.map(([l,v])=>`<div class="result-row"><span class="rlabel">${l}</span><span class="rvalue">${v}</span></div>`).join('');
    const inner = document.getElementById('results-inner');
    const chips = [
      lightAwarded ? `<span class="inner-chip">✦ ${theme.lesson} light earned</span>` : '',
      journeyComplete ? `<span class="inner-chip">✦ Ganpati Bappa Morya — journey complete</span>` : '',
      `<span class="inner-chip">Fear ${Math.round(Game.inner.fear)}</span>`,
      `<span class="inner-chip">Anger ${Math.round(Game.inner.anger)}</span>`,
      `<span class="inner-chip">Greed ${Math.round(Game.inner.greed)}</span>`,
      `<span class="inner-chip">Confusion ${Math.round(Game.inner.confusion)}</span>`,
      `<span class="inner-chip">Doubt ${Math.round(Game.inner.doubt)}</span>`,
    ].filter(Boolean);
    inner.innerHTML = chips.join('');
  }
};

/* =========================== BOOT =========================== */
window.addEventListener('DOMContentLoaded', ()=>Game.init());

})();
