import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const block=html.match(/\/\* PURE LOGIC START \*\/([\s\S]*?)\/\* PURE LOGIC END \*\//);
assert.ok(block,'pure logic block exists');
const logic=Function(`${block[1]};return {phaseScore,comboMultiplier,grade,sortInsert,aggregate,ghostPace,clutchTemplates,reactionRoundScore,feedbackFor,targetPattern,clutchData,scoreMilestone,flickPenalty,pointerPoint,targetBounds,bounceTarget,versusOutcome,staffRects}`)();
let failed=0;function check(name,fn){try{fn();console.log(`PASS ${name}`)}catch(e){failed++;console.error(`FAIL ${name}: ${e.message}`)}}
check('phase scoring formulas',()=>{assert.ok(!html.includes('*comboMultiplier(p.combo-1)'),'FLICK combo multiplier applied once');assert.equal(logic.phaseScore('FLICK',{speed:10}),150);assert.equal(logic.phaseScore('FLICK',{speed:5}),125);assert.equal(logic.phaseScore('FLICK',{speed:5,bonus:true}),500);assert.equal(logic.phaseScore('REACTION',{reaction:250}),750);assert.equal(logic.phaseScore('CLUTCH',{quality:180,aim:250}),430)});
check('combo multiplier',()=>{assert.equal(logic.comboMultiplier(4),1);assert.equal(logic.comboMultiplier(5),1.25);assert.equal(logic.comboMultiplier(10),1.5)});
check('grade thresholds',()=>{assert.equal(logic.grade(22000),'S');assert.equal(logic.grade(15000),'A');assert.equal(logic.grade(8000),'B');assert.equal(logic.grade(7999),'C')});
check('leaderboard sort, insert, trim',()=>{let a=logic.sortInsert([{score:10},{score:30}],{score:20},2);assert.deepEqual(a.map(x=>x.score),[30,20]);assert.equal(logic.sortInsert([{score:1}],{score:2},1)[0].score,2)});
check('stats aggregation',()=>{let a=logic.aggregate([{score:10,mode:'solo',phases:{FLICK:4}},{score:30,mode:'versus',phases:{REACTION:20}}]);assert.deepEqual(a,{plays:2,average:20,best:30,modes:{solo:1,versus:1},phases:{FLICK:2,REACTION:10,CLUTCH:0}})});
check('ghost pace',()=>{assert.equal(logic.ghostPace(10000,45),5000);assert.equal(logic.ghostPace(0,90),12000)});
check('clutch library has 12 map point templates and feedback tiers',()=>{assert.ok(logic.clutchTemplates.length>=12);for(const t of logic.clutchTemplates){assert.ok(t.points.length>=3);assert.equal(t.feedback.length,3);assert.ok(t.points.every(p=>p.length===3));assert.ok(t.best>=0&&t.best<t.points.length)}});
check('clutch feedback grades',()=>{const t=logic.clutchTemplates[0];assert.equal(logic.feedbackFor(t,t.best),t.feedback[0]);assert.equal(logic.feedbackFor(t,(t.best+1)%3),t.feedback[1]);assert.match(logic.feedbackFor(t,-1),/./)});
check('reaction multi round scoring',()=>{assert.equal(logic.reactionRoundScore([{ms:100},{ms:300,fake:false}]),800);assert.equal(logic.reactionRoundScore([{ms:100,fake:true}]),400);assert.equal(logic.reactionRoundScore([]),0)});
check('bomb penalty updates total and FLICK score without going negative',()=>{const p={score:700,phases:{FLICK:500}};assert.equal(logic.flickPenalty(p,250),250);assert.deepEqual(p,{score:450,phases:{FLICK:250}});const capped={score:100,phases:{FLICK:100}};assert.equal(logic.flickPenalty(capped,250),100);assert.deepEqual(capped,{score:0,phases:{FLICK:0}})});
check('pointer coordinates map scaled and unscaled canvases',()=>{const rect={left:10,top:20,width:200,height:400};assert.deepEqual(logic.pointerPoint(110,220,rect,200,400),{x:100,y:200});assert.deepEqual(logic.pointerPoint(110,220,rect,400,800),{x:200,y:400})});
check('moving and double target generation',()=>{const moving=logic.targetPattern(0,1),double=logic.targetPattern(0,2);assert.equal(moving.length,1);assert.equal(moving[0].kind,'moving');assert.equal(double.length,2);assert.ok(double.every(t=>t.kind==='double'&&typeof t.drift==='number'))});

check('clutch player data stays in range and win rates total 100',()=>{for(let i=0;i<24;i++){const d=logic.clutchData(i);assert.equal(d.win[0]+d.win[1],100);assert.equal(d.players.length,2);assert.ok(d.players.every(p=>Number(p.kda)>0&&p.hs>=0&&p.hs<=100&&p.clutch>=0&&p.clutch<=100));assert.ok(d.economy.every(v=>v>=0));assert.ok(d.teams.every(Boolean))}});

check('score milestone thresholds',()=>{assert.equal(logic.scoreMilestone(4999),0);assert.equal(logic.scoreMilestone(5000),5000);assert.equal(logic.scoreMilestone(12999),10000)});

check('versus FLICK targets bounce inside their own half',()=>{const w=1000;for(const i of[0,1]){const b=logic.targetBounds(i,2,w,30);const t={x:i===0?w/2-5:w-5,vx:80};logic.bounceTarget(t,b.lo,b.hi);assert.ok(t.x<=b.hi&&t.vx<0);const t2={x:i===0?5:w/2+5,vx:-80};logic.bounceTarget(t2,b.lo,b.hi);assert.ok(t2.x>=b.lo&&t2.vx>0)}assert.deepEqual(logic.targetBounds(0,1,w,30),{lo:30,hi:970})});
check('versus outcome treats equal scores as draw',()=>{assert.equal(logic.versusOutcome(500,500),'draw');assert.equal(logic.versusOutcome(600,500),0);assert.equal(logic.versusOutcome(400,500),1)});
check('staff button rects are the hit areas',()=>{const r=logic.staffRects(1000,800);assert.equal(r.length,3);assert.ok(r.every(([x,y,w2,h2])=>y===800*.57&&h2===68&&x>=0&&x+w2<=1000));assert.ok(html.includes('staffRects(w,h).findIndex'),'hit test reuses drawn rects')});
check('hitstop does not pause the 90 second clock',()=>{assert.ok(html.includes("if(state==='playing')tickClock(dt)"),'clock advances during hitstop');assert.ok(!html.includes('if(hitstop>0){hitstop-=dt;return}'),'no bare hitstop return')});
check('documented keys are implemented',()=>{assert.ok(html.includes("k==='.'"),"P2 '.' shoots");assert.ok(html.includes("k==='Escape'"),'Escape exits initials')});

if(failed)process.exitCode=1;
