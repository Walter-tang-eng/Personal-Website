"use strict";
// A standalone, bounded version of the encounter. The original character rigs
// are rendered offline. Each atlas holds idle, locomotion, attack and hurt.
(() => {
  const panel = document.querySelector('#lab');
  const q = key => panel.querySelector(key);
  const canvas = q('#arena'), ctx = canvas.getContext('2d', {alpha:false});
  const guns = [...panel.querySelectorAll('.gun')];
  const creatures = [...panel.querySelectorAll('.creature')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const tr = (zh,en) => document.documentElement.lang === 'en' ? en : zh;
  const clamp = (v,lo,hi) => Math.max(lo,Math.min(v,hi));
  const rnd = (lo,hi) => lo+Math.random()*(hi-lo);
  const weapons = [
    {capacity:7, time:.22, pellets:1, barrel:[1020,532]},
    {capacity:3, time:.46, pellets:5, barrel:[935,551]}
  ];
  const hpMax = [60,150];
  // Projected head ellipses, floor contact and crops for torso, left and right parts.
  const heads = [[[0.5296,0.2066,0.0523,0.0823,0.877,[601,394,88,362,196,59],[592,1131,75,100,152,143,169,178],[188,1131,70,103,260,147,314,193]],
    [0.5442,0.2154,0.0537,0.0845,0.8748,[1587,394,103,359,188,62],[174,1243,79,88,147,141,172,183],[675,1131,71,100,266,147,319,192]],
    [0.5382,0.2075,0.0513,0.0815,0.8767,[697,394,110,362,175,60],[724,1243,83,81,139,139,154,151],[1095,766,50,114,262,133,293,193]],
    [0.5052,0.2031,0.0518,0.0813,0.879,[1134,4,87,365,198,58],[635,1243,81,83,147,145,172,183],[1429,766,56,109,260,139,300,188]],
    [0.4691,0.2071,0.0548,0.0818,0.8786,[4,394,87,364,197,59],[1197,1131,69,97,153,146,171,182],[1564,766,59,107,252,143,293,190]],
    [0.4537,0.2149,0.0548,0.084,0.8777,[1133,394,100,361,183,62],[261,1243,54,85,158,141,179,160],[1493,766,63,108,247,142,293,191]],
    [0.4607,0.2089,0.0528,0.0817,0.8795,[99,394,98,363,195,60],[815,1243,58,80,166,143,186,193],[4,1131,79,104,253,142,284,167]],
    [0.4967,0.2031,0.0497,0.0813,0.8804,[1229,4,91,365,192,58],[323,1243,61,85,159,141,198,159],[266,1131,70,103,255,145,297,193]],
    [0.5164,0.2044,0.0504,0.0798,0.8891,[713,4,87,369,199,58],[417,1341,65,69,157,134,181,168],[1294,1341,80,63,259,143,320,168]],
    [0.5481,0.2106,0.0517,0.0797,0.8903,[924,4,89,367,204,61],[720,1341,67,66,167,129,191,164],[340,1341,69,70,268,147,316,178]],
    [0.5737,0.2151,0.0525,0.0789,0.8929,[1328,4,95,365,206,64],[961,1341,70,65,173,127,200,159],[491,1243,52,84,277,149,312,187]],
    [0.5915,0.2174,0.0525,0.0784,0.8944,[1431,4,103,365,207,66],[1478,1341,77,62,174,129,203,156],[1274,1131,41,94,280,151,308,194]],
    [0.6,0.2191,0.0513,0.0786,0.8989,[1021,4,105,366,208,67],[414,1422,86,53,171,137,201,157],[1323,1131,44,94,279,154,308,175]],
    [0.5986,0.2167,0.0507,0.0791,0.9049,[398,4,102,371,210,65],[313,1422,93,54,166,142,197,160],[392,1243,42,85,284,155,309,181]],
    [0.585,0.2107,0.0498,0.0799,0.8994,[508,4,104,371,211,62],[4,1422,94,57,161,141,192,164],[115,1341,52,72,288,155,321,191]],
    [0.557,0.2082,0.0508,0.0802,0.8934,[808,4,108,368,208,61],[795,1341,90,66,158,142,188,171],[1215,1341,71,64,281,153,307,168]],
    [0.5166,0.2157,0.0513,0.08,0.8924,[1542,4,95,365,204,64],[551,1243,76,84,159,145,186,184],[254,1341,78,71,269,152,326,183]],
    [0.4677,0.2355,0.0529,0.0798,0.8968,[4,766,86,357,198,74],[1631,766,61,106,163,148,184,202],[1645,1131,80,90,255,149,309,191]],
    [0.4221,0.251,0.0567,0.0794,0.8912,[313,766,105,346,175,82],[1153,766,44,114,168,154,181,214],[961,1131,76,98,242,148,286,198]],
    [0.3967,0.2483,0.0577,0.078,0.8857,[573,766,113,345,162,81],[1381,766,40,111,164,152,178,211],[344,1131,76,103,231,149,276,200]],
    [0.3915,0.2318,0.0554,0.0761,0.8774,[195,766,110,347,161,74],[754,1131,41,100,159,144,172,190],[1205,766,77,112,227,144,273,202]],
    [0.3951,0.2189,0.0524,0.0761,0.8926,[1241,394,106,361,163,68],[442,1243,41,85,158,139,170,186],[1290,766,83,112,224,141,276,199]],
    [0.4042,0.2105,0.0502,0.078,0.9105,[290,4,100,373,169,64],[1588,1243,50,73,148,142,164,179],[91,1131,89,104,226,138,289,187]],
    [0.4212,0.2026,0.0486,0.0793,0.9175,[4,4,92,382,178,59],[893,1341,60,66,141,146,161,175],[1458,1131,96,92,232,136,299,177]],
    [0.4475,0.1979,0.0485,0.0802,0.9095,[104,4,85,381,189,56],[1039,1341,67,65,141,145,162,175],[1229,1243,97,76,241,137,310,170]],
    [0.4811,0.198,0.0496,0.0802,0.8991,[197,4,85,376,194,56],[644,1341,68,67,147,140,172,170],[1114,1341,93,65,250,139,318,168]],
    [0.4969,0.2166,0.0513,0.0869,0.8778,[1355,394,116,361,181,62],[881,1243,79,79,139,145,152,184],[968,1243,79,79,261,145,325,184]],
    [0.51,0.2617,0.0534,0.0914,0.8698,[844,766,122,337,181,81],[1646,1243,82,73,135,150,187,175],[1497,1243,83,74,264,150,298,178]],
    [0.5091,0.2081,0.0521,0.0869,0.8757,[205,394,106,363,184,58],[1334,1243,77,76,144,142,159,175],[1419,1243,70,76,259,143,310,179]],
    [0.4983,0.2363,0.0452,0.0806,0.8848,[98,766,89,351,195,74],[1659,1341,47,58,179,141,194,170],[1714,1341,38,58,255,141,277,168]],
    [0.5063,0.2167,0.0466,0.0813,0.8876,[815,394,88,362,196,65],[259,1422,46,55,180,137,194,160],[563,1422,39,52,254,136,276,162]],
    [0.4991,0.2033,0.0533,0.0836,0.8895,[620,4,85,370,199,57],[201,1422,50,56,176,134,191,156],[508,1422,47,53,251,135,276,159]],
    [0.4855,0.213,0.054,0.0859,0.8839,[1645,4,96,365,196,60],[566,1341,70,68,154,145,171,171],[490,1341,68,69,256,144,303,175]],
    [0.4834,0.215,0.0526,0.0861,0.8786,[911,394,112,362,185,61],[1055,1243,77,79,141,145,154,182],[1140,1243,81,79,259,145,325,183]],
    [0.5002,0.2183,0.0505,0.0873,0.8817,[1031,394,94,362,194,62],[1375,1131,75,93,146,146,158,188],[1562,1131,75,92,260,147,321,189]],
    [0.5366,0.2651,0.0525,0.0885,0.8942,[426,766,139,346,187,84],[1382,1341,88,63,141,151,197,170],[106,1422,87,57,275,158,330,181]],
    [0.5661,0.3287,0.0599,0.077,0.9031,[974,766,113,314,193,120],[4,1341,103,73,136,132,213,170],[175,1341,71,72,280,131,301,166]],
    [0.5412,0.2771,0.0531,0.0869,0.8959,[694,766,142,341,185,90],[1563,1341,88,60,142,148,198,170],[610,1422,88,49,277,160,324,181]],
    [0.5015,0.2227,0.0505,0.0879,0.8834,[1479,394,100,361,192,64],[4,1243,77,90,144,146,156,186],[89,1243,77,89,261,148,324,188]],
    [0.478,0.2127,0.0501,0.086,0.8785,[319,394,87,363,191,60],[1045,1131,69,98,146,145,158,192],[803,1131,73,99,253,145,313,190]],
    [0.4693,0.2128,0.0506,0.0855,0.8779,[414,394,85,363,190,60],[1122,1131,67,98,145,145,158,193],[428,1131,75,101,249,144,310,192]],
    [0.478,0.2121,0.05,0.0858,0.8782,[507,394,86,363,192,60],[884,1131,69,99,146,145,159,193],[511,1131,73,101,252,144,312,192]]],
    [[0.4975,0.5029,0.0554,0.079,0.8494,[496,499,239,217,120,191],[1238,1560,94,49,160,190,185,208],[1000,1437,89,53,274,193,342,216]],
    [0.5307,0.5157,0.0548,0.0794,0.8493,[695,269,241,218,122,190],[516,1560,95,50,160,189,184,206],[1498,1371,91,54,274,192,343,216]],
    [0.5053,0.4773,0.0552,0.0767,0.8497,[944,269,238,218,122,191],[1340,1560,95,49,160,190,185,207],[598,1499,91,52,274,193,342,217]],
    [0.4984,0.4673,0.0557,0.077,0.849,[863,4,238,222,121,187],[1128,1620,95,48,160,191,185,208],[697,1499,91,52,274,194,342,217]],
    [0.4607,0.5004,0.0555,0.079,0.8494,[743,499,240,217,118,191],[1443,1560,95,49,159,190,185,208],[1597,1371,91,54,273,192,342,216]],
    [0.4905,0.5177,0.0555,0.0805,0.8488,[991,499,239,217,116,190],[102,1560,95,51,159,189,185,208],[1103,1371,90,55,273,191,342,216]],
    [0.4171,0.4734,0.0561,0.0765,0.849,[1190,269,238,218,114,190],[619,1560,95,50,158,190,171,205],[4,1437,91,54,272,192,341,216]],
    [0.448,0.4641,0.0549,0.0763,0.8485,[1109,4,237,222,116,185],[1231,1620,95,48,158,191,180,208],[796,1499,90,52,273,194,341,217]],
    [0.4749,0.536,0.0551,0.0804,0.8466,[994,725,241,216,118,191],[1546,1560,94,49,160,190,185,207],[103,1437,89,54,274,192,341,216]],
    [0.4877,0.5807,0.0546,0.0794,0.8389,[1492,725,243,213,119,190],[722,1560,94,50,161,189,184,205],[1201,1371,89,55,274,191,341,213]],
    [0.499,0.639,0.0533,0.0746,0.8268,[252,950,242,209,122,188],[894,1499,92,52,163,187,184,202],[212,1371,87,57,274,189,341,209]],
    [0.507,0.6543,0.0529,0.0725,0.8209,[751,950,241,207,124,188],[1097,1437,92,53,164,186,185,201],[307,1371,87,57,274,189,341,208]],
    [0.5086,0.5774,0.055,0.0797,0.8119,[1243,950,244,202,120,188],[994,1499,94,52,161,187,183,205],[402,1371,89,57,274,189,342,212]],
    [0.5052,0.4078,0.0569,0.0786,0.7576,[1000,950,235,206,120,158],[205,1560,96,51,157,188,186,204],[1003,1371,92,56,273,190,343,217]],
    [0.5033,0.2479,0.0562,0.0719,0.6724,[634,4,221,240,116,84],[1096,1499,97,52,156,187,184,215],[499,1371,95,57,271,189,347,220]],
    [0.5051,0.1608,0.0544,0.0781,0.6137,[4,4,201,257,114,39],[200,1437,95,54,157,186,182,211],[1630,1171,96,58,270,188,344,221]],
    [0.5031,0.1583,0.0542,0.0781,0.6099,[213,4,199,256,114,38],[303,1437,95,54,157,186,182,211],[4,1371,96,58,270,188,343,221]],
    [0.4918,0.2286,0.0555,0.0731,0.6093,[249,269,215,220,111,74],[1201,1499,97,52,156,187,182,211],[602,1371,96,57,271,189,343,220]],
    [0.475,0.3439,0.0558,0.0723,0.6115,[729,1171,217,165,112,130],[309,1560,96,51,157,188,188,223],[1298,1371,94,55,272,191,342,219]],
    [0.4599,0.4508,0.0553,0.0782,0.6355,[1182,1171,215,129,115,178],[824,1560,96,50,158,189,184,206],[406,1437,92,54,273,192,342,218]],
    [0.4492,0.4981,0.0554,0.0791,0.6902,[954,1171,220,142,117,191],[1648,1560,95,49,159,190,185,208],[1197,1437,92,53,273,193,342,217]],
    [0.4428,0.5146,0.0555,0.0794,0.7529,[494,1171,227,171,120,191],[4,1620,94,49,160,190,185,207],[1297,1437,90,53,274,193,342,217]],
    [0.4404,0.5194,0.0555,0.0798,0.8066,[1495,950,237,197,116,191],[106,1620,94,49,160,190,185,207],[1395,1437,90,53,274,193,341,217]],
    [0.4429,0.5209,0.0553,0.0801,0.8389,[4,950,240,213,116,191],[208,1620,94,49,160,190,185,207],[1493,1437,90,53,274,193,341,217]],
    [0.4504,0.5217,0.0551,0.0802,0.8486,[1238,499,239,217,117,191],[310,1620,94,49,160,190,185,207],[1591,1437,90,53,274,193,341,217]],
    [0.4618,0.5222,0.0549,0.0803,0.8489,[1485,499,240,217,117,191],[412,1620,94,49,160,190,185,208],[4,1499,90,53,274,193,342,217]],
    [0.4749,0.536,0.0551,0.0804,0.8466,[1243,725,241,216,118,191],[514,1620,94,49,160,190,185,207],[506,1437,89,54,274,192,341,216]],
    [0.5016,0.6514,0.0529,0.0729,0.8237,[502,950,241,208,123,188],[102,1499,91,53,164,186,186,201],[706,1371,87,57,274,189,341,209]],
    [0.5071,0.4978,0.0562,0.0811,0.79,[4,1171,242,192,119,188],[1306,1499,95,52,159,187,183,207],[801,1371,90,57,274,189,342,215]],
    [0.5044,0.1773,0.0549,0.0776,0.6253,[420,4,206,254,114,48],[201,1499,96,53,156,186,182,211],[108,1371,96,58,270,188,343,220]],
    [0.4918,0.2286,0.0555,0.0731,0.6093,[472,269,215,220,111,74],[1409,1499,97,52,156,187,182,211],[899,1371,96,57,271,189,343,220]],
    [0.4569,0.4648,0.0553,0.0786,0.6484,[1405,1171,217,129,115,184],[928,1560,96,50,158,189,184,207],[603,1437,92,54,273,192,342,218]],
    [0.4411,0.5178,0.0555,0.0795,0.7812,[254,1171,232,185,118,191],[616,1620,94,49,160,190,185,207],[305,1499,90,53,274,193,342,217]],
    [0.4479,0.5215,0.0551,0.0802,0.8485,[4,725,240,217,116,191],[718,1620,94,49,160,190,185,207],[403,1499,90,53,274,193,341,217]],
    [0.4975,0.5029,0.0554,0.079,0.8494,[252,725,239,217,120,191],[820,1620,94,49,160,190,185,208],[501,1499,89,53,274,193,342,216]],
    [0.5309,0.4568,0.0548,0.0743,0.8136,[1436,269,241,218,122,190],[1032,1560,95,50,160,189,184,206],[703,1437,91,54,274,192,343,216]],
    [0.5054,0.4017,0.0545,0.0675,0.8,[4,499,238,218,122,191],[922,1620,95,49,160,190,185,207],[1514,1499,91,52,274,193,342,217]],
    [0.4983,0.3946,0.0548,0.0676,0.8013,[1354,4,238,222,121,187],[1334,1620,95,48,160,191,185,208],[1613,1499,91,52,274,194,342,217]],
    [0.4607,0.4405,0.055,0.0722,0.8115,[499,725,240,217,118,191],[1025,1620,95,49,159,190,185,208],[802,1437,91,54,273,192,342,216]],
    [0.4905,0.4746,0.0553,0.0778,0.8233,[747,725,239,217,116,190],[413,1560,95,51,159,189,185,208],[1400,1371,90,55,273,191,342,216]],
    [0.4172,0.4508,0.056,0.0741,0.835,[250,499,238,218,114,190],[1135,1560,95,50,158,190,171,205],[901,1437,91,54,272,192,341,216]],
    [0.448,0.4544,0.0549,0.0753,0.8431,[4,269,237,222,116,185],[1437,1620,95,48,158,191,180,208],[4,1560,90,52,273,194,341,217]]]];
  const cell = 480;
  const mask = document.createElement('canvas');
  mask.width=240;mask.height=720;
  const durability=[20,30];
  let limbs=[20,20], pieces=[], staggerAt=-10, staggerSide=1, showZones=true;
  let holdUntil=-1, holdFrame=0;
  const sample = mask.getContext('2d',{willReadFrequently:true});
  let images, loading=false, seen=false, raf=0, last=0, now=0;
  let W=1280, H=720, gun=0, enemy=0, hp=60, heat=0;
  let ammo=[7,3], reload=null, fireAt=0, hitAt=-10, shotAt=-10, changeAt=-10;
  let hurtAt=-10, fadeAt=-10, attackAt=-10, wakeAt=-1, spawnAt=-1, approach=0;
  let mark='', markUntil=0, angle=0, framePose, lastGun=0, hitDirection=1;
  let strikes=[], sparks=[], dents=[], cases=[], flashPos=[0,0];
  const aim={x:640,y:360}, pressed=new Set();
  let sound=false, bank={}, audio, gain;
  // No audio context, decoding, playback or focus change until a deliberate opt-in.
  async function enableAudio(){
    if(audio){await audio.resume();return;}
    const Audio = window.AudioContext || window.webkitAudioContext;
    audio=new Audio();gain=audio.createGain();gain.gain.value=.42;gain.connect(audio.destination);
    await audio.resume();
    await Promise.all(['shot','pump','load','rack'].map(async key=>{
      const r=await fetch('assets/'+key+'.wav');
      if(!r.ok)throw Error('Sound unavailable');
      bank[key]=await audio.decodeAudioData(await r.arrayBuffer());
    }));
  }
  function play(name,rate=1,level=.5,delay=0){
    if(!sound || !bank[name] || document.hidden || !seen)return;
    const src=audio.createBufferSource(),volume=audio.createGain();
    src.buffer=bank[name];src.playbackRate.value=rate;volume.gain.value=level;
    src.connect(volume);volume.connect(gain);src.start(audio.currentTime+delay);
  }
  q('#sfx').addEventListener('click',async()=>{
    sound=!sound;
    q('#sfx').setAttribute('aria-pressed',String(sound));
    if(gain)gain.gain.value=sound ? .42:0;
    if(!sound)return;
    try{ await enableAudio();play('rack',1.1,.22); }
    catch{
      sound=false;bank={};if(audio)audio.close().catch(()=>{});audio=null;gain=null;
      q('#sfx').setAttribute('aria-pressed','false');
      notify(tr('音效不可用','Audio unavailable'));
    }
  });
  function notify(text,hold=.9){
    mark=text;markUntil=now+hold;
    q('#flash-text').textContent=text;
    q('#flash-text').classList.add('shown');
  }
  function hud(){
    q('#part-name').textContent=enemy?tr('后腿耐久','Leg HP'):tr('手臂耐久','Arm HP');
    q('#parts').textContent=limbs.join(' · ');
    q('#foe-name').textContent=creatures[enemy].querySelector('span').textContent;
    q('#foe-hp').textContent=hp+' / '+hpMax[enemy];
    q('.vitals b').style.transform='scaleX('+hp/hpMax[enemy]+')';
    q('.vitals i').style.transform='scaleX('+hp/hpMax[enemy]+')';
    q('#clip-name').textContent=reload ? tr('装填中','Loading') : guns[gun].querySelector('span').textContent;
    q('#rounds').textContent=ammo[gun]+' / '+weapons[gun].capacity;
    q('#reload').disabled=!!reload || ammo[gun]===weapons[gun].capacity;
  }
  function setAim(x,y){aim.x=clamp(x,0,W);aim.y=clamp(y,0,H);}
  function centre(){setAim(.5*W,H*(enemy ? .436:.42));}
  function resetFoe(){
    limbs=[durability[enemy],durability[enemy]];pieces=[];staggerAt=-10;holdUntil=-1;
    hp=hpMax[enemy];wakeAt=-1;approach=0;attackAt=fadeAt=hurtAt=-10;spawnAt=now;
    framePose=null;hitAt=-10;strikes.length=0;hud();
  }
  function reset(){
    ammo=[7,3];reload=null;heat=0;fireAt=0;shotAt=changeAt=-10;
    strikes=[];sparks=[];dents=[];cases=[];
    q('#damage').textContent=q('#pellets').textContent='—';
    q('#flash-text').classList.remove('shown');
    resetFoe();centre();spawnAt=-1;
    if(images)draw();
  }
  function chooseGun(index){
    if(gun===index)return;
    lastGun=gun;gun=index;changeAt=now;shotAt=-10;fireAt=now+.14;heat=0;
    reload=null;
    guns.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===gun)));
    play('pump',1.2,.28);
    hud();
  }
  function startReload(){
    if(reload || ammo[gun]>=weapons[gun].capacity)return;
    reload={start:now,next:now+(gun ? .62:1.08)};
    play('pump',gun?1:1.36,.47);hud();
  }
  function updateReload(){
    if(!reload || now<reload.next)return;
    ammo[gun]=gun?ammo[gun]+1:weapons[gun].capacity;
    play('load',gun?1:1.24,.62);
    if(ammo[gun]===weapons[gun].capacity){
      reload=null;play('rack',gun?1:1.32,.43,.09);
    }else reload.next+=.62;
    hud();
  }
  guns.forEach((b,i)=>b.addEventListener('click',()=>chooseGun(i)));
  creatures.forEach((b,i)=>b.addEventListener('click',()=>{
    enemy=i;creatures.forEach((el,j)=>el.setAttribute('aria-pressed',String(j===i)));
    reset();
  }));
  q('#zones').addEventListener('click',()=>{
    showZones=!showZones;
    q('#zones').setAttribute('aria-pressed',String(showZones));
    if(images)draw();
  });
  q('#reload').addEventListener('click',startReload);
  q('#reborn').addEventListener('click',reset);
  document.querySelector('.language').addEventListener('click',()=>{
    q('#flash-text').classList.remove('shown');hud();
  });
  function pose(){
    const pain=now-hurtAt, jump=now-attackAt, elapsed=now-fadeAt;
    let f=reduced.matches?0:Math.floor(now*3.8)%8;
    if(wakeAt>=0 && !reduced.matches)f=8+Math.floor((now-wakeAt)*(enemy?22:16))%18;
    if(jump<.58)f=26+Math.min(7,Math.floor(jump*14));
    if(pain<.33 || !hp)f=34+Math.min(hp?7:3,Math.floor(pain*24));
    if(hp && now<holdUntil)f=holdFrame;
    const s=H*(enemy?1.12:.82)*(1+approach*(enemy ? .26:.25));
    const limp=now-staggerAt;
    const sway=reduced.matches?0:Math.sin(limp*10)*Math.max(0,1-limp/1.8)*.035*staggerSide;
    const push=reduced.matches || now<holdUntil ? 0 : Math.max(0,1-pain/.32)*Math.sin(Math.min(1,pain/.24)*Math.PI);
    const x=W*.5 + H*(sway+Math.sin(now*2.18)*approach*.047+push*.04*hitDirection);
    const floor=H*(.82+approach*.096);
    const top=floor-s*heads[enemy][f][4]+(!hp?H*.36*Math.pow(Math.min(1,elapsed/.51),2):0);
    return {x:x-s/2,y:top,s,f,floor,cx:x};
  }
  // The WebP contains three tight crops of each pose, rendered from the same
  // rig. Crawler legs lie behind its chest. Mad Fool's arms reach towards us.
  function layer(c,i,rect,x,y,scale){
    const [sx,sy,w,h,dx,dy]=rect;
    c.drawImage(images[1+i],sx,sy,w,h,x+scale*dx,y+scale*dy,w*scale,h*scale);
  }
  function sprite(c,p,x,y,w){
    const track=heads[enemy][p.f];
    const order=enemy?[1,2,0]:[0,1,2];
    for(const k of order)if(!k||limbs[k-1]>0)layer(c,enemy,track[k+5],x,y,w/cell);
  }
  function anchor(p,j){
    const part=heads[enemy][p.f][6+j];
    return [p.x+part[6]*p.s/cell,p.y+part[7]*p.s/cell];
  }
  function snapshot(p){
    // All pellets see the same pose and occlusion. Removed parts no longer
    // contribute pixels to the hit mask, even while they fall past the target.
    const frame=heads[enemy][p.f], [hx,hy,rx,ry]=frame;
    sample.clearRect(0,0,240,720);
    for(let k=0;k<3;k++)if(!k || limbs[k-1])layer(sample,enemy,frame[k+5],0,k*240,.5);
    const pixels=sample.getImageData(0,0,240,720).data;
    const points=[anchor(p,0),anchor(p,1)];
    const hitRadius=Math.max(13,Math.min(24,10*H/canvas.clientHeight));
    return (x,y)=>{
      const u=(x-p.x)/p.s,v=(y-p.y)/p.s;
      if(u<0 || v<0 || u>=1 || v>=1)return 0;
      const j=(Math.floor(v*240)*240+Math.floor(u*240))*4+3;
      const body=pixels[j]>78;
      if(body && ((u-hx)/rx)**2+((v-hy)/ry)**2<1.13)return 2;
      if(enemy && body)return 1;
      for(let n=0;n<2;n++){
        if(!limbs[n])continue;
        const [tx,ty]=points[n];
        if(pixels[j+(n+1)*240*240*4]>78)return 3+n;
        if(!body && Math.hypot(tx-x,ty-y)<hitRadius)return 3+n;
      }
      return body?1:0;
    };
  }
  function detach(p,j){
    const part=heads[enemy][p.f][6+j], side=j?1:-1;
    const [, ,w,h,dx,dy]=part, k=p.s/cell;
    const x=p.x+(dx+w*.5)*k,y=p.y+(dy+h*.5)*k;
    const floor=p.floor-H*.015;
    // Rotate around the part's centre of mass, then settle along the floor.
    const travel=(gun ? .265:.21)*H*side;
    const flight=.38+Math.max(0,floor-y)/H*.32;
    pieces.push({part,x,y,k,side,at:now,floor,travel,flight});
    staggerAt=now;staggerSide=side;attackAt=-10;
    const [ax,ay]=anchor(p,j);
    for(let n=0;n<(reduced.matches?3:18);n++){
      sparks.push({x:ax,y:ay,vx:side*rnd(-90,325),vy:rnd(-195,120),
        col:n%3?'#a82122':'#e34a35',life:rnd(.21,.6),at:now});
    }
  }
  function sendParticles(x,y,hit){
    for(let i=0;i<(reduced.matches?2:hit?11:6);i++){
      const t=rnd(0,2*Math.PI), speed=rnd(65,470);
      sparks.push({x,y,vx:Math.cos(t)*speed,vy:Math.sin(t)*speed-80,
        col:hit?(i%2?'#ff7556':'#ffb679'):(i%2?'#ffe290':'#fff9de'),at:now,life:rnd(.13,.42)});
    }
  }
  function fire(){
    if(!images || !hp || !framePose || now-spawnAt<.17 || now<fireAt)return;
    if(!ammo[gun]){startReload();return;}
    if(reload && !gun)return;
    reload=null;const w=weapons[gun];
    shotAt=now;fireAt=now+w.time;
    ammo[gun]--;angle=rnd(-.015,.015);
    play('shot',gun?rnd(.95,1.05):rnd(1.42,1.54),gun ? .72:.51);
    if(gun){play('pump',1,.53,.19);play('rack',1,.46,.34);}
    const test=snapshot(framePose);
    const spread=gun ? H*.061 : Math.min(.012,heat*.005)*H;
    let damage=0,hits=0,critical=0;
    const losses=[0,0];
    for(let i=0;i<w.pellets;i++){
      const x=aim.x+rnd(-spread,spread),y=aim.y+rnd(-spread,spread),zone=test(x,y);
      const mult=zone>2?1:zone;
      if(zone>2)losses[zone-3]+=10;
      if(mult){damage+=10*mult;hits++;if(mult===2)critical++;}
      else dents.push({x,y,at:now});
      strikes.push({x,y,mult,at:now});
      sendParticles(x,y,mult);
    }
    if(hits){
      hp=Math.max(0,hp-damage);hitAt=hurtAt=now;hitDirection=aim.x<framePose.cx?1:-1;
      if(wakeAt<0)wakeAt=now;
      const partHit=losses.some(Boolean);
      let severed=false;
      for(let j=0;j<2;j++)if(losses[j]){
        limbs[j]=Math.max(0,limbs[j]-losses[j]);
        if(!limbs[j]){detach(framePose,j);severed=true;}
      }
      // A partial arm/leg hit arrests the target long enough for a follow-up.
      holdUntil=partHit && !severed ? now+.82:-1;holdFrame=framePose.f;
      if(holdUntil<0)approach=Math.max(0,approach-(gun ? .175:.039));
      attackAt=-10;
      if(!hp)fadeAt=now;
      let label=critical?tr('爆头','Headshot'):tr('命中','Hit');
      if(partHit)label=enemy?tr('后腿','Leg hit'):tr('手臂','Arm hit');
      if(!hp)label=tr('击倒','Down');
      if(severed)label=enemy?tr('断腿','Leg severed'):tr('断臂','Arm severed');
      notify(label+'  −'+damage,severed||!hp?1.24:.9);
    }else notify(tr('未命中','Miss'),.47);
    heat=Math.min(3,heat+1);
    q('#damage').textContent=damage;
    q('#pellets').textContent=hits+' / '+w.pellets;
    if(!reduced.matches)cases.push({x:flashPos[0]+H*.17,y:flashPos[1]+H*.05,at:now+.15*gun,vx:rnd(280,510),vy:rnd(-395,-305),shell:gun});
    if(!ammo[gun])startReload();
    hud();draw();
  }
  function glow(x,y,r,color,end){
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,end||'transparent');
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  function line(x,y,u,v,col,width){
    ctx.strokeStyle=col;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
  }
  function circle(x,y,r,color){
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  }
  function weapon(){
    const age=now-shotAt, switched=now-changeAt, magazine=reload?(now-reload.start):0;
    const swap=reduced.matches ? 0 : Math.max(0,1-switched/.21);
    const which=swap>.5?lastGun:gun, w=weapons[which];
    const kick=reduced.matches?0:Math.exp(-age*(gun?11:18))*Math.sin(Math.min(Math.PI,age*(gun?14:23)));
    const lift=reload?clamp(magazine*3,0,1)*clamp((reload.next-now)*4,0,1):0;
    const holster=Math.sin(swap*Math.PI)*.46 + (reduced.matches ? 0 :lift*.15);
    const size=H*.00114;
    const yaw=(aim.x-W*.5)/W, pitch=(aim.y-H*.5)/H;
    const x=W*(.5+yaw*.115)+size*(w.barrel[0]-800)+kick*30;
    const y=H*(.646+pitch*.091+holster)+size*(w.barrel[1]-545)-kick*(gun?45:24)+(reduced.matches?0:Math.sin(now*2)*1.9);
    const rotation=-yaw*.18+pitch*-.25+kick*(gun ? .17:.09)+angle*.65-lift*.13;
    flashPos=[x,y];
    if(age<.105){
      ctx.save();
      ctx.translate(x,y);ctx.rotate(Math.atan2(aim.y-y,aim.x-x));
      ctx.globalCompositeOperation='lighter';
      const f=(1-age/.105)*(gun?1.25:.86)*(reduced.matches ? .35:1);
      glow(0,0,174*f,'#ff9b4473');
      for(let i=0;i<10;i++){
        const a=i*2.4, len=(i===0?130:24+(i*13)%55)*f;
        ctx.save();ctx.rotate(a);
        ctx.fillStyle=i%2?'#ffcc67bb':'#ff8219e8';
        ctx.beginPath();ctx.moveTo(-6,-14*f);ctx.lineTo(len,0);ctx.lineTo(0,17*f);ctx.closePath();ctx.fill();ctx.restore();
      }
      circle(0,0,24*f,'#fffbd0');ctx.restore();
    }
    ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.scale(size,size);
    ctx.drawImage(images[3+which],-w.barrel[0],-w.barrel[1]);ctx.restore();
    if(age<.12 && !reduced.matches){
      ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=1-age/.12;
      glow(x,y,180,'#ffab5552');
      ctx.restore();
    }
    for(const c of cases){
      const t=now-c.at;
      if(t<0)continue;
      ctx.save();ctx.translate(c.x+t*c.vx,c.y+c.vy*t+1050*t*t);ctx.rotate(t*18);
      ctx.fillStyle=c.shell?'#b1351c':'#bd8137';
      ctx.fillRect(-10,-5,20,10);ctx.fillStyle='#ffe190';ctx.fillRect(-10,-5,3,10);ctx.fillRect(-7,-4,17,1.6);ctx.restore();
    }
  }
  function fallenParts(){
    for(const item of pieces){
      const {part,x,y,k,side,at,floor,travel,flight}=item;
      const t=now-at;if(t>3.8)continue;
      const u=reduced.matches?1:clamp(t/flight,0,1);
      const bounce=reduced.matches?1:clamp((t-flight)/.18,0,1);
      const [sx,sy,w,h]=part;
      const finalAngle=(h>w?Math.PI/2:Math.PI)*side;
      const landing=floor-k*Math.min(w,h)*.24;
      const xx=x+travel*(1.35*u-.35*u*u+.12*bounce);
      const yy=y+(landing-y)*u*u-260*u*(1-u)-Math.sin(Math.PI*bounce)*14;
      const alpha=clamp((3.8-t)*1.15,0,1);
      ctx.save();ctx.globalAlpha=alpha*u;
      ctx.translate(xx,floor);ctx.scale(1,.15);
      glow(0,0,k*Math.max(w,h)*.82,'#090608f5');ctx.restore();
      ctx.save();ctx.globalAlpha=alpha;
      ctx.translate(xx,yy);
      ctx.scale(k,k*(1-.48*u*u));
      ctx.rotate(finalAngle*u+Math.sin(Math.PI*bounce)*.13);
      ctx.drawImage(images[1+enemy],sx,sy,w,h,-w*.5,-h*.5,w,h);
      ctx.restore();
    }
  }
  function targets(){
    if(!showZones || !hp || now-spawnAt<.14)return;
    const r=clamp(10*H/canvas.clientHeight,14,24);
    const count=durability[enemy]/10;
    for(let j=0;j<2;j++){
      if(!limbs[j])continue;
      const [x,y]=anchor(framePose,j);
      const hot=Math.hypot(aim.x-x,aim.y-y)<r*1.5;
      ctx.save();ctx.translate(x,y);
      ctx.globalAlpha=hot ? .95:.84;
      ctx.lineCap='round';
      for(let i=0;i<count;i++){
        const theta=Math.PI*2/count,a=-Math.PI/2+i*theta;
        ctx.beginPath();ctx.arc(0,0,r,a+.15,a+theta-.15);
        ctx.lineWidth=6;ctx.strokeStyle='#100b0ad0';ctx.stroke();
        ctx.lineWidth=3;
        ctx.strokeStyle=i>=limbs[j]/10?'#ffe5c138':hot?'#fff6dd':limbs[j]<durability[enemy]?'#ff6744':'#ffb074';
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  function paintFoe(){
    const p=pose(),fall=hp?0:Math.min(1,(now-fadeAt)/.54);
    framePose=p;
    const a=clamp((now-spawnAt)*5,0,1)*(1-fall);
    if(!a)return;
    ctx.save();ctx.globalAlpha=a;
    ctx.save();ctx.translate(p.cx,p.floor);ctx.scale(enemy?1.65:1,.26);
    glow(0,0,p.s*.31,'#000e');ctx.restore();
    if(enemy){
      ctx.save();ctx.translate(p.cx,p.floor-.04*p.s);ctx.scale(1,.27);
      glow(0,0,p.s*.32,'#03091293');ctx.restore();
    }
    // Backscattering from the fixtures in the hallway.
    glow(p.cx,p.floor-p.s*.38,p.s*.67,'rgba(97,165,185,.12)');
    if(!reduced.matches && !enemy){
      ctx.save();ctx.translate(p.cx,p.floor);ctx.scale(1,-.42);ctx.globalAlpha=a*.14;
      sprite(ctx,p,-p.s/2,-p.s*heads[enemy][p.f][4],p.s);ctx.restore();
    }
    // A short recoil from the original animation and a dissolve on defeat.
    if(fall && !reduced.matches){
      ctx.translate(p.cx,p.floor);ctx.rotate(hitDirection*fall*.7);ctx.translate(-p.cx,-p.floor);
    }
    sprite(ctx,p,p.x,p.y,p.s);
    if(now-hitAt<.145){
      ctx.globalCompositeOperation='lighter';
      ctx.globalAlpha=(1-(now-hitAt)/.145)*.66*a;
      sprite(ctx,p,p.x,p.y,p.s);
    }
    ctx.restore();
  }
  function effects(){
    for(const s of sparks){
      const t=now-s.at, x=s.x+s.vx*t, y=s.y+s.vy*t+510*t*t;
      ctx.globalAlpha=Math.max(0,1-t/s.life);
      line(x,y,x+s.vx*.017,y+s.vy*.017,s.col,3);
    }
    for(const s of strikes){
      const t=now-s.at;
      ctx.globalAlpha=clamp((.72-t)*3,0,1);
      circle(s.x,s.y,s.mult===2?6.8:4.9,s.mult?'#ff8144':'#c3b89d');
      circle(s.x,s.y,2.6,'#fff8de');
      if(s.mult && t<.62){
        ctx.font='bold 25px Consolas,monospace';ctx.textAlign='center';
        const txt=s.mult===2?'20':'10';
        const y=s.y-17-(reduced.matches?0:Math.sqrt(t)*76);
        ctx.strokeStyle='#150c08bb';ctx.lineWidth=4;ctx.strokeText(txt,s.x,y);
        ctx.fillStyle=s.mult===2?'#ffce70':'#fffcde';ctx.fillText(txt,s.x,y);
      }
    }
    ctx.globalAlpha=1;
  }
  function draw(){
    if(!images)return;
    const force=reduced.matches?0:Math.exp(-(now-shotAt)*22)*(gun?1:.45);
    const scale=Math.max(W/1680,H/945)*1.055;
    const dx=(W-1680*scale)*.5+(reduced.matches ? 0 : (W*.5-aim.x)*.025)+force*angle*500;
    const dy=(H-945*scale)*.5+(reduced.matches ? 0 : (H*.5-aim.y)*.018)+force*11;
    ctx.drawImage(images[0],dx,dy,1680*scale,945*scale);
    for(const d of dents){
      ctx.globalAlpha=Math.min(1,4-(now-d.at));circle(d.x,d.y,5,'#998879');circle(d.x,d.y,3.7,'#140d0c');
    }
    ctx.globalAlpha=1;
    const beam=ctx.createRadialGradient(aim.x,aim.y,10,aim.x,aim.y,H*.76);
    beam.addColorStop(0,'#f8d79b24');beam.addColorStop(.46,'#07142933');beam.addColorStop(1,'#02030cbb');
    ctx.fillStyle=beam;ctx.fillRect(0,0,W,H);
    for(let i=0;i<36;i++){
      const t=reduced.matches?0:now;
      circle((i*217+Math.sin(t*.4+i)*22)%W,(H+i*89-t*(2+i%5))%H,1.2,'#ffe8c044');
    }
    paintFoe();fallenParts();effects();weapon();targets();
    const grad=ctx.createLinearGradient(0,0,0,H);
    grad.addColorStop(0,'#040713d6');grad.addColorStop(.17,'#04071300');grad.addColorStop(.76,'#04071300');grad.addColorStop(1,'#040713c4');
    ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
    if(now-attackAt>.34 && now-attackAt<.85 && hp>0){
      ctx.globalAlpha=Math.sin((now-attackAt-.34)*Math.PI/.51);
      const red=ctx.createRadialGradient(W/2,H/2,100,W/2,H/2,W*.63);
      red.addColorStop(0,'#6e000000');red.addColorStop(1,'#d72b2588');
      ctx.fillStyle=red;ctx.fillRect(0,0,W,H);ctx.globalAlpha=1;
    }
    const hit=now-hitAt<.23;
    const gap=(gun?14:8)+force*8, arm=gun?13:10;
    for(let j=0;j<4;j++){
      const angle=Math.PI*(j*.5+(hit ? .25:0));
      const x=Math.cos(angle), y=Math.sin(angle);
      const v=[aim.x+x*gap,aim.y+y*gap,aim.x+x*(gap+arm),aim.y+y*(gap+arm)];
      line(...v,'#080508bc',5);line(...v,hit?'#ffba70':'#fff9d7',2.6);
    }
    circle(aim.x,aim.y,2.3,'#fff');
    if(reload){
      ctx.strokeStyle='#ffbd84';ctx.lineWidth=3;
      ctx.beginPath();ctx.arc(aim.x,aim.y,31,-Math.PI/2,2*Math.PI*clamp(1-(reload.next-now)/(gun ? .62:1.08),0,1)-Math.PI/2);ctx.stroke();
    }
  }
  function tick(stamp){
    raf=0;
    if(!active())return;
    // Spend frames on a live encounter. A stationary, unfocused target only breathes.
    const quiet = wakeAt<0 && hp && !reload && !pressed.size && now-shotAt>1.2 &&
      now-changeAt>.3 && now-spawnAt>.25 && !canvas.matches(':hover,:focus');
    const budget=quiet ? 62 : 15;
    if(stamp-last<budget){raf=requestAnimationFrame(tick);return;}
    const dt=Math.min(.1,(stamp-last)*.001);last=stamp;now+=dt;
    const dir=key=>Number(pressed.has('Arrow'+key));
    if(pressed.size)setAim(aim.x+(dir('Right')-dir('Left'))*340*dt,aim.y+(dir('Down')-dir('Up'))*340*dt);
    if(now>=markUntil && mark){mark='';q('#flash-text').classList.remove('shown');}
    heat=Math.max(0,heat-dt*1.4);
    updateReload();
    if(!hp && now-fadeAt>1.35)resetFoe();
    if(hp && wakeAt>=0 && now>holdUntil && now-hurtAt>.31 && now-staggerAt>.52 && !reduced.matches){
      const pace=enemy?1-pieces.length*.23:1;
      approach=Math.min(1,approach+dt*.155*pace);
      if(approach>=1 && now-attackAt>1.2)attackAt=now;
      if(approach>=1 && now-attackAt>.65){
        approach=0;wakeAt=-1;spawnAt=now;
      }
    }
    sparks=sparks.filter(s=>now-s.at<s.life);
    strikes=strikes.filter(s=>now-s.at<.72);
    dents=dents.filter(s=>now-s.at<4);
    cases=cases.filter(s=>now-s.at<1.1);
    draw();raf=requestAnimationFrame(tick);
  }
  function active(){return seen && images && !document.hidden && !document.querySelector('dialog[open]');}
  function sync(){
    if(active() && !raf){last=performance.now();raf=requestAnimationFrame(tick);}
    if(!active())pressed.clear();
    if(gain)gain.gain.value=active()&&sound ? .42:0;
  }
  function fit(){
    const r=canvas.getBoundingClientRect();
    if(!r.height)return;
    W=canvas.width=Math.round(H*r.width/r.height);
    centre();draw();
  }
  function pointer(e){
    const r=canvas.getBoundingClientRect();
    setAim((e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height);
  }
  canvas.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')pointer(e);});
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0 || !e.isPrimary || e.pointerType==='touch')return;
    canvas.focus({preventScroll:true});pointer(e);fire();
  });
  // Tap on release. The browser cancels the gesture if it becomes a page scroll.
  let touch=null;
  canvas.addEventListener('pointerdown',e=>{
    if(e.isPrimary && e.pointerType==='touch')touch={id:e.pointerId,x:e.clientX,y:e.clientY};
  });
  canvas.addEventListener('pointercancel',()=>touch=null);
  canvas.addEventListener('pointerup',e=>{
    if(!touch || e.pointerId!==touch.id)return;
    if(Math.hypot(e.clientX-touch.x,e.clientY-touch.y)<14){pointer(e);fire();}
    touch=null;
  });
  canvas.addEventListener('click',e=>{if(!e.detail && !e.pointerType)fire();});
  canvas.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
      e.preventDefault();pressed.add(e.key);return;
    }
    if(e.code==='Space' || e.key==='Enter'){e.preventDefault();if(!e.repeat)fire();}
  });
  canvas.addEventListener('keyup',e=>pressed.delete(e.key));
  canvas.addEventListener('blur',()=>pressed.clear());
  window.addEventListener('blur',()=>pressed.clear());
  panel.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;
    switch(e.key.toLowerCase()){
      case '1': chooseGun(0);break;
      case '2': chooseGun(1);break;
      case 'r': startReload();break;
      case 't': reset();break;
      default:return;
    }
    e.preventDefault();
  });
  const changed = new MutationObserver(sync);
  document.querySelectorAll('dialog').forEach(d=>changed.observe(d,{attributes:true,attributeFilter:['open']}));
  document.addEventListener('visibilitychange',sync);
  async function load(){
    if(loading || images)return;
    loading=true;q('#loader').hidden=false;q('#retry').hidden=true;
    try{
      const files=['corridor.jpg','fool.webp','crawler.webp','pistol.webp','shotgun.webp'];
      images=await Promise.all(files.map(async file=>{
        const im=new Image();im.src='assets/'+file;await im.decode();return im;
      }));
      creatures.forEach((b,i)=>{
        const g=b.querySelector('canvas').getContext('2d');
        const [x,y]=heads[i][0];
        const size=i?198:152;
        const k=124/size;
        for(const n of (i?[6,7,5]:[5,6,7]))layer(g,i,heads[i][0][n],62-x*cell*k,124*.38-y*cell*k,k);
      });
      fit();reset();sync();
    }catch(e){images=null;q('#retry').hidden=false;}
    finally{q('#loader').hidden=true;loading=false;}
  }
  q('#retry').addEventListener('click',load);
  panel.hidden=false;
  new ResizeObserver(fit).observe(canvas);
  const observe = new IntersectionObserver(([entry])=>{
    seen=entry.isIntersecting;
    if(seen)load();
    sync();
  });
  observe.observe(canvas);
})();
