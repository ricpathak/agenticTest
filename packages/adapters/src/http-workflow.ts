import { ClaimCase, WorkflowResult } from '../../shared-types/src';
import { WorkflowAdapter } from './mock-workflow';
/** Placeholder adapter: real API schema/auth must be formally agreed with engineering. */
export class HttpClaimsWorkflow implements WorkflowAdapter {
 constructor(private endpoint:string,private token:string){}
 async assess(c:ClaimCase):Promise<WorkflowResult> {
  if(!this.endpoint.startsWith('https://') && !this.endpoint.startsWith('http://localhost:')) throw new Error('Use HTTPS for remote workflows');
  const response=await fetch(this.endpoint,{method:'POST',headers:{'content-type':'application/json',authorization:`Bearer ${this.token}`},body:JSON.stringify({fixtureId:c.id,input:c.input,mode:'DRY_RUN'})});
  if(!response.ok) throw new Error(`Workflow request failed: HTTP ${response.status}`);
  // Replace with strict schema validation once developers publish the contract.
  return await response.json() as WorkflowResult;
 }
}
