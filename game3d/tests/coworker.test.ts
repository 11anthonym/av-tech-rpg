import test from 'node:test';
import assert from 'node:assert/strict';
import {newSession,resolveAction} from '../src/domain/session.ts';
import type {Session} from '../src/domain/session.ts';
import type {ActionId} from '../src/content/ids.ts';
import {joshTrust} from '../src/domain/coworker.ts';
import {freshSave,parseSave} from '../src/persistence/save.ts';
import {getArea} from '../src/world/areas.ts';
import {morning} from './first-shift.ts';
import {knownServiceConditions} from '../src/domain/service.ts';
import {responseOptions,controlled} from '../src/domain/service-rules.ts';

const act=(s:Session,id:ActionId)=>{const r=resolveAction(s,id);assert.notEqual(r.event.outcome,'blocked',id);return r.state;};
const saved=(s:Session)=>parseSave(JSON.stringify({...freshSave(),session:s,position:getArea(s.areaId).spawn})).session;
test('Josh recognizes an introduction after reload without charging effort or changing career rewards',()=>{
  const fresh=newSession(),intro=resolveAction(fresh,'shop.talk-josh');
  assert.equal(intro.state.josh.introduced,true);assert.equal(fresh.josh.introduced,false);assert.equal(joshTrust(saved(intro.state)),1);
  assert.deepEqual(intro.state.career,fresh.career);assert.equal(intro.state.energy,100);assert.deepEqual(intro.state.completedActions,[]);
  assert.equal(resolveAction(intro.state,'shop.talk-josh').state,intro.state);
  assert.equal(resolveAction({...intro.state,areaId:'centerCityGarage'},'shop.talk-josh').event.outcome,'blocked');
});
test('direct advice keeps canonical preparation prerequisites, check benefit and one-time selection',()=>{
  assert.equal(resolveAction(newSession(),'shop.talk-josh').event.choices?.length,0);
  const start=act(morning(),'shop.talk-josh'),dialog=resolveAction(start,'shop.talk-josh');
  assert.deepEqual(dialog.event.choices?.map(c=>c.actionId),['service.prep-josh','service.prep-review','service.prep-none']);
  let s=act(start,'service.prep-josh');assert.equal(saved(s).service?.preparation,'josh');
  assert.equal(resolveAction(s,'service.prep-review').state,s);
  assert.match(resolveAction(saved(s),'shop.talk-josh').event.message,/advice is saved/);
  for(const id of ['service.depart','service-client','service-display','service-room-pressure','service-pickup','client-symptom-timeline','service.method.negotiate-verification-window'] as const)s=act(s,id);
  const check=s.service!.checks.find(c=>c.id==='signal-path')!;
  let unprepared=act(morning(),'service.prep-none');
  for(const id of ['service.depart','service-client','service-display','service-room-pressure','service-pickup','client-symptom-timeline','service.method.negotiate-verification-window'] as const)unprepared=act(unprepared,id);
  const without=unprepared.service!.checks.find(c=>c.id==='signal-path')!;
  assert.equal(check.score,without.score+1);
  let reviewed=act(morning(),'service.prep-review');
  for(const id of ['service.depart','service-client','service-display','service-room-pressure','service-pickup','client-symptom-timeline','service.method.negotiate-verification-window'] as const)reviewed=act(reviewed,id);
  // The extra score can also avoid a failure surcharge. Compare equal-score
  // preparations to isolate Josh's additional one-energy signal-check benefit.
  const peer=reviewed.service!.checks.find(c=>c.id==='signal-path')!;
  assert.equal(check.score,peer.score);assert.equal(check.energyCost,peer.energyCost-1);
  assert(s.service!.preparation==='josh');assert.equal(saved(s).josh.introduced,true);
});
test('a debrief remembers the actual saved callback cause without duplicate pay, XP or relationship credit',()=>{
  let s=morning();
  for(const id of ['shop.talk-josh','service.prep-josh','service.depart','service-client','service-display','service-room-pressure','service-pickup','client-symptom-timeline','service.method.negotiate-verification-window','service.take-item','service.install','service.take-item','service.install','service.test.skip'] as const)s=act(s,id);
  for(let i=0;i<s.service!.incidents.length;i++)if(!s.service!.incidents[i]!.recovery)s=act(s,`service.recover.${i}.carry`);
  s=act(s,'service.closeout');s=act(s,'serviceOfficeToShop');
  const before=structuredClone(s.career),r=resolveAction(s,'shop.talk-josh');
  assert.match(r.event.message,/callback cleanup/);assert(r.event.message.includes(s.service!.closeout!.cause));
  s=saved(r.state);assert.equal(joshTrust(s),2);assert.deepEqual(s.career,before);
  assert.equal(resolveAction(s,'shop.talk-josh').state,s);
});
test('older v6 careers gain a safe coworker default and malformed coworker state preserves strict save validation',()=>{
  const old=JSON.parse(JSON.stringify(freshSave()));delete old.session.josh;
  assert.deepEqual(parseSave(JSON.stringify(old)).session.josh,{introduced:false,debriefed:false});
  for(const bad of [{introduced:'yes',debriefed:false},{introduced:false,debriefed:true},{introduced:true,debriefed:true}])
    assert.throws(()=>parseSave(JSON.stringify({...freshSave(),session:{...newSession(),josh:bad}})),/coworker/);
});
test('the callback-assigned morning references its real cause and cannot offer unrelated service preparation',()=>{
  const s=morning('rush'),r=resolveAction(s,'shop.talk-josh');
  assert.equal(r.state.career.nextAssignment,'callbackCleanupDispatch');
  assert(r.event.message.includes(s.career.risks[0]!.cause));assert.equal(r.event.choices?.length,0);
  assert.deepEqual(r.state.career,s.career);assert.equal(saved(r.state).josh.introduced,true);
});
test('a controlled service outcome earns a distinct remembered follow-up, with rewards unchanged',()=>{
  let s=morning();
  for(const id of ['shop.talk-josh','service.prep-josh','service.depart','service-client','service-display','service-room-pressure','service-pickup','client-symptom-timeline','service.method.negotiate-verification-window'] as const)s=act(s,id);
  for(const c of knownServiceConditions(s))if(!controlled(s,c.id))s=act(s,`service.response.${c.id}.${responseOptions(c.id)[0]!.id}`);
  for(const id of ['service.take-item','service.install','service.take-item','service.install','service.test.full'] as const)s=act(s,id);
  for(let i=0;i<s.service!.incidents.length;i++)if(!s.service!.incidents[i]!.recovery)s=act(s,`service.recover.${i}.stabilize`);
  s=act(s,'service.closeout');assert.equal(s.service!.closeout!.risky,false);s=act(s,'serviceOfficeToShop');
  const r=resolveAction(s,'shop.talk-josh');assert.match(r.event.message,/verified handoff/);
  assert.deepEqual(r.state.career,s.career);assert.equal(joshTrust(saved(r.state)),2);
});
