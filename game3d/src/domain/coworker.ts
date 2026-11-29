import type {Session,ActionResult} from './session.ts';

export interface JoshProgress {introduced:boolean;debriefed:boolean}
export const newJosh=():JoshProgress=>({introduced:false,debriefed:false});
export const joshTrust=(s:Session)=>Number(s.josh.introduced)+Number(s.josh.debriefed);
export function validJosh(s:Session):boolean {
  const j=s.josh;return Boolean(j&&typeof j.introduced==='boolean'&&typeof j.debriefed==='boolean'&&
    (!j.debriefed||(j.introduced&&s.service?.closeout)));
}
export function talkToJosh(state:Session):ActionResult {
  const event={actionId:'shop.talk-josh' as const,outcome:'reviewed' as const,title:'Josh · shop technician',dialog:true};
  if(state.areaId!=='shop')return {state,event:{...event,outcome:'blocked',dialog:false,message:'Josh is back at the shop.'}};
  const paid=state.service?.closeout;
  const changed=!state.josh.introduced||Boolean(paid&&!state.josh.debriefed);
  const s=changed?{...state,josh:{introduced:true,debriefed:Boolean(paid)||state.josh.debriefed}}:state;
  let message:string;
  const choices:NonNullable<ActionResult['event']['choices']>=[];
  if(paid){
    message=paid.risky?`“Thanks for telling me what actually happened. The next tech needs that note, not ‘all good.’” Josh reads the saved handoff: ${paid.cause} Your callback cleanup assignment follows that cause.`:
      '“You tested the whole path before handing it back? Good. That saves the next tech from chasing your ghost.” Josh remembers the verified handoff and is comfortable sharing the next room’s background with you.';
    message+=' Debrief saved. Josh remembers that you brought the result back; no extra pay or XP is awarded for repeating this conversation.';
  }else if(s.workday.morningBriefed&&s.career.nextAssignment==='serviceDispatch'&&!s.service){
    message='“Conshohocken? Ask when the fault started. Trace the source through every coupler before blaming the display. I can walk you through the signal path, or you can review the ticket yourself.” Choose one preparation; it stays saved for this service call.';
    choices.push({actionId:'service.prep-josh',label:'Ask Josh to walk through the signal path',detail:'Existing preparation: +1 to the later signal check and 1 less energy for that check.'},
      {actionId:'service.prep-review',label:'Review the work order myself',detail:'Existing preparation: +1 signal check; display inspection costs 1 less energy.'},
      {actionId:'service.prep-none',label:'Go with the ticket as written',detail:'No preparation bonus. You can still gather evidence onsite.'});
  }else if(s.service){
    message=s.service.preparation==='josh'?'“You’ve got my signal-path notes. Check every link and tell me what the final room test actually does.” Josh’s advice is saved: +1 signal check, 1 less energy for that check.':`“You picked ${s.service.preparation==='review'?'the work-order review':'the ticket without extra prep'}. Stick with the evidence once you’re onsite.” Preparation is already committed; talking again does not change it or add another bonus.`;
  }else if(s.workday.morningBriefed&&s.career.nextAssignment==='callbackCleanupDispatch'){
    message=`“Supervisor has you on callback cleanup. These are the notes the next tech needs: ${s.career.risks.map(r=>r.cause).join(' ')}” Josh recognizes the saved first-day consequence. Conshohocken preparation belongs to a service assignment; it cannot replace the callback assignment.`;
  }else if(s.workday.handedOff&&!s.workday.shiftClosed){
    message=`“Back from Center City? Put the actual handoff in the shift report, especially anything temporary.” ${s.career.risks.map(r=>r.cause).join(' ')||'The first-day handoff has no named callback debt.'} Review the shift at the workbench to close the day.`;
  }else if(s.workday.shiftClosed){
    message='“Back in one piece. Check in with the supervisor for tomorrow’s assignment; then come find me if you want the room’s history.” Josh remembers your introduction.';
  }else{
    message=state.josh.introduced?'“Cart frames first, displays second. And don’t leave a mystery adapter for the next tech. Supervisor’s got your assignment.”':'“Hey, I’m Josh. I keep the shop gear behaving, mostly. Supervisor’s at dispatch. Get the cart boxes into Van #3; come find me before a service call if you want the room’s history.” Introduction saved; Josh will recognize you next shift.';
  }
  return {state:s,event:{...event,message:`${message} Rapport: ${joshTrust(s)===2?'trusted follow-up':joshTrust(s)===1?'introduced':'new coworker'}.`,choices}};
}
