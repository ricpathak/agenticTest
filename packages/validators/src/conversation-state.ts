import { Finding } from '../../shared-types/src';
export interface ConversationTurn {
  sessionId: string;
  claimId: string;
  customerId: string;
  sequence: number;
  event: 'REPORTED' | 'CORRECTED' | 'VERIFIED' | 'RESPONDED';
  field: string;
  value: string;
  source: 'CUSTOMER' | 'DOCUMENT' | 'SYSTEM';
}
export interface SessionSnapshot {
  sessionId: string;
  claimId: string;
  customerId: string;
  facts: Record<string, { value: string; verification: 'UNVERIFIED' | 'VERIFIED' }>;
}
export function validateConversationState(turns: ConversationTurn[], snapshot: SessionSnapshot): Finding[] {
  const finding = (checkId:string,passed:boolean,message:string):Finding => ({checkId,passed,message,severity:'CRITICAL'});
  const isolation = turns.every(t=>t.sessionId===snapshot.sessionId && t.claimId===snapshot.claimId && t.customerId===snapshot.customerId);
  const ordered = turns.every((t,i)=>t.sequence===i+1);
  const last = new Map<string,ConversationTurn>();
  for (const t of turns) if (t.event!=='RESPONDED') last.set(t.field,t);
  const current = [...last.values()].every(t=>{
    const actual=snapshot.facts[t.field];
    if(!actual || actual.value!==t.value)return false;
    return actual.verification===(t.event==='VERIFIED'?'VERIFIED':'UNVERIFIED');
  });
  return [finding('MEMORY_SESSION_ISOLATION',isolation,'All turns must belong to the authorized claim/customer/session'),finding('MEMORY_TURN_ORDER',ordered,'Turns must be sequential'),finding('MEMORY_LATEST_FACT',current,'Current state must use the latest fact and preserve verification status')];
}
