import { ClaimCase, WorkflowResult } from '../../shared-types/src';
import { WorkflowAdapter } from './mock-workflow';

const isObj=(v:unknown):v is Record<string,unknown>=>typeof v==='object'&&v!==null&&!Array.isArray(v);
const isStr=(v:unknown)=>typeof v==='string'&&v.length>0;
export function parseWorkflowResponse(v:unknown):WorkflowResult {
 if(!isObj(v)||!isStr(v.runId)||!isStr(v.claimId)||!isStr(v.ruleId)||typeof v.message!=='string'||
 !['RECEIVED','DOCUMENT_VERIFIED','ASSESSMENT_READY','NEEDS_REVIEW','ASSESSED','COMMUNICATION_READY'].includes(String(v.state))||
 !['PAYABLE','NOT_PAYABLE','NEEDS_REVIEW'].includes(String(v.decision))||
 !(v.benefitJPY===null||(typeof v.benefitJPY==='number'&&Number.isSafeInteger(v.benefitJPY)&&v.benefitJPY>=0))||
 typeof v.requiresHumanReview!=='boolean'||typeof v.authorizedDecision!=='boolean'||!Array.isArray(v.events)||v.events.length>1000)
 throw new Error('Invalid workflow response envelope');
 for(const e of v.events) if(!isObj(e)||!isStr(e.agentId)||!isStr(e.claimId)||!isStr(e.runId)||
 !['COMPLETED','FAILED','NEEDS_REVIEW'].includes(String(e.status))||!isStr(e.inputRef)||!isObj(e.output)||
 !Array.isArray(e.evidenceRefs)||!e.evidenceRefs.every(isStr)||!Array.isArray(e.toolCalls)||!e.toolCalls.every(isStr)||
 !isStr(e.timestamp)||Number.isNaN(Date.parse(String(e.timestamp)))) throw new Error('Invalid agent trace event');
 return v as unknown as WorkflowResult;
}
export class HttpClaimsWorkflow implements WorkflowAdapter {
 constructor(private endpoint:string,private token:string,private timeoutMs=15000){
  const u=new URL(endpoint);
  const local=u.protocol==='http:'&&['localhost','127.0.0.1','::1'].includes(u.hostname);
  if(u.protocol!=='https:'&&!local)throw new Error('HTTPS required for remote endpoint');
  if(u.username||u.password||u.hash)throw new Error('Credentials in URL prohibited');
  if(!Number.isInteger(timeoutMs)||timeoutMs<100||timeoutMs>120000)throw new Error('Invalid timeout');
  if(!local&&!token)throw new Error('QA credential required');
 }
 async assess(c:ClaimCase):Promise<WorkflowResult>{
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),this.timeoutMs);
  try{
   const response=await fetch(this.endpoint,{method:'POST',
    headers:{'content-type':'application/json',...(this.token?{authorization:'Bearer '+this.token}:{})},
    body:JSON.stringify({fixtureId:c.id,input:c.input,mode:'DRY_RUN'}),
    signal:controller.signal,redirect:'error',cache:'no-store'});
   if(!response.ok)throw new Error('Workflow HTTP '+response.status);
   if(!(response.headers.get('content-type')??'').includes('application/json'))throw new Error('JSON response required');
   const n=Number(response.headers.get('content-length')??0);
   if(n>2000000)throw new Error('Response too large');
   const raw=await response.text();
   if(raw.length>2000000)throw new Error('Response too large');
   let json:unknown;
   try{json=JSON.parse(raw)}catch{throw new Error('Malformed workflow JSON')}
   return parseWorkflowResponse(json);
  }catch(e){if(controller.signal.aborted)throw new Error('Workflow timed out');throw e}
  finally{clearTimeout(timeout)}
 }
}
