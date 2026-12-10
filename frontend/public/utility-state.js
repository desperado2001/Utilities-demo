/* One authoritative browser state for controls, executive view and Copilot selection. */
(() => {
 globalThis.createUtilityState = function createUtilityState() {
  let value={snapshot:null,selected:1,stale:true,error:'Connecting to edge engine...'};
  let lastRequest=-1;
  const listeners=new Set();
  const publish=()=>{for(const listener of listeners)listener(value);};
  return {
   getState:()=>value,
   subscribe(listener){listeners.add(listener);listener(value);return()=>listeners.delete(listener);},
   apply(snapshot,request){
    const previous=value.snapshot;
    const sameRun=previous && previous.run_id===snapshot.run_id;
    if(sameRun && snapshot.revision<previous.revision)return false;
    if((!sameRun || snapshot.revision===previous?.revision) && request<lastRequest)return false;
    lastRequest=Math.max(lastRequest,request);
    const selected=snapshot.sites.some(site=>site.id===value.selected)?value.selected:snapshot.sites[0].id;
    value={snapshot,selected,stale:false,error:''};publish();return true;
   },
   select(id){
    if(!value.snapshot?.sites.some(site=>site.id===id))return;
    value={...value,selected:id};publish();
   },
   fail(error,request){
    if(request<lastRequest)return;
    lastRequest=request;value={...value,stale:true,error};publish();
   }
  };
 };
 globalThis.utilityState=globalThis.createUtilityState();
})();
