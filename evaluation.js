/* A3 evaluation extension. Runs inside the original workspace, not a separate UI. */
function evaluationEvent(event, details={}) {
  if(!Array.isArray(s.events)) s.events=[];
  s.events.push({at:new Date().toISOString(),event,mode,participant:s.participant||"UNASSIGNED",
    version:current()?.number??null,...details});
  save();
}
function evalId(){return globalThis.crypto?.randomUUID?.()||Date.now()+"-"+Math.random().toString(36).slice(2)}
function syncEvaluation(){
  const research=mode==="research", manual=research||mode==="ollama";
  $("researchToggle").hidden=!manual;
  if(!manual)$("researchPanel").hidden=true;
  $("pendingNotice").hidden=!(research&&s.pending);
  $("pendingNotice").textContent=s.pending?"Researcher-assisted response pending. No automatic AI call is being made.":"";
  $("send").disabled=busy||!!s.pending;
  $("restore").disabled=busy||!!s.pending||!current();
  $("versions").disabled=busy||!!s.pending;
  $("runMode").disabled=busy||!!s.pending;
  $("newProject").disabled=busy||!!s.pending;
  $("participant").value=s.participant||"";
  $("participant").disabled=!!(s.messages.length||s.versions.length||s.pending);
  $("applyResearch").disabled=busy||!(research&&s.pending);
  $("cancelResearch").disabled=busy||!s.pending;
  $("attachEvidence").disabled=busy||!!s.pending||!current()||!manual;
  $("requestContext").value=JSON.stringify(s.pending||{currentOutline:current()?.outline||null,version:current()?.number||null,
    selectedReferences:records().filter(x=>x.selected).map(x=>({title:x.title,url:x.url})),
    recentConversation:s.messages.slice(-12)},null,2);
}
function renderProvenance(){
  const root=$("provenance"), draft=current(); root.replaceChildren();
  root.append(el("h3","Generation reference records"));
  if(!draft){root.append(el("p","No outline yet.","muted"));return}
  root.append(el("p","Mode: "+draft.mode+". Candidate works below are not generation sources.","muted"));
  const g=draft.generation;
  if(draft.authorRequest)root.append(el("p","Author request: "+draft.authorRequest,"muted"));
  if(g){
    root.append(el("p","Response method: "+g.method+" · "+g.tool,"muted"));
    if(g.context_note)root.append(el("p","Context record: "+g.context_note,"muted"));
    const refs=g.supplied_references||[];
    if(!refs.length)root.append(el("p","No external reference material recorded as supplied.","muted"));
    refs.forEach(r=>{
      root.append(el("p",r.title+" — supplied context: "+r.supplied_context,"muted"));
      if(r.url){const a=el("a","Open supplied reference");a.href=r.url;a.target="_blank";a.rel="noopener noreferrer";root.append(a)}
    });
  }else root.append(el("p",draft.mode==="demo"?"Prewritten demo; no model was called.":"No verified external generation-reference record for this version.","muted"));
  root.append(el("p","Model training sources and causal influence are unknown. A supplied reference is not proof it was used.","minor"));
}
function renderEvaluation(event){
  const t=performance.now();render();
  evaluationEvent(event,{domUpdateMs:Math.round((performance.now()-t)*100)/100});
}
function submitResearchTurn(){
  if(busy||s.pending)return;
  const txt=$("message").value.trim();
  if(!txt||txt.length>12000){feedback("Enter a story idea of 1–12,000 characters.");return}
  if(!s.participant){$("researchPanel").hidden=false;feedback("Researcher: set an anonymous participant ID before starting.");return}
  s.pending={id:evalId(),at:new Date().toISOString(),message:txt,currentOutline:current()?.outline||null,
    baseVersion:current()?.number||null,history:s.messages.slice(-12),
    selectedReferences:records().filter(x=>x.selected).map(x=>({title:x.title,url:x.url,comparison:x.comparison}))};
  s.messages.push({role:"user",text:txt});$("message").value="";
  evaluationEvent("research_request",{requestId:s.pending.id});
  renderEvaluation("research_pending_render");
  feedback("Request recorded. The researcher will supply a labelled response.");
}
async function applyResearchResponse(){
  if(mode!=="research"||busy||!s.pending)return;
  const pending=s.pending;
  busy=true;syncEvaluation();
  try{
    const response=JSON.parse($("researchResponse").value);
    const result=await api("/api/evaluation",{mode:"research",action:"turn",response});
    if(s.pending?.id!==pending.id||current()?.number!==(pending.baseVersion??undefined)){
      // Empty project has no current version.
      if(s.pending?.id!==pending.id||(current()?.number??null)!==pending.baseVersion)throw Error("Request context changed.");
    }
    s.messages.push({role:"assistant",text:"[RESEARCHER-ASSISTED · "+result.generation.method+"] "+result.message});
    if(!Array.isArray(s.turnRecords))s.turnRecords=[];
    s.turnRecords.push({request:pending,generation:result.generation,updated:result.updated});
    if(result.updated){
      s.versions.push({number:s.versions.length+1,outline:result.outline,change_summary:result.change_summary,
        time:new Date().toISOString(),mode:"research",generation:result.generation,authorRequest:pending.message,
        history:JSON.parse(JSON.stringify(s.messages))});
      s.current=s.versions.length-1;epoch++;active=null;s.recordsByVersion[s.current]=result.records;
      $("evidenceStatus").textContent="Researcher-curated candidates for this version only; no automatic search.";
    }
    s.pending=null;$("researchResponse").value="";$("researchPanel").hidden=true;
    evaluationEvent("research_response",{requestId:pending.id,method:result.generation.method,updated:result.updated,
      researcherTurnElapsedMs:Date.now()-Date.parse(pending.at),candidateCount:result.records.length});
    renderEvaluation("research_response_render");
    feedback(result.updated?"Researcher-supplied version loaded.":"Researcher-supplied discussion response; outline unchanged.");
  }catch(e){evaluationEvent("research_response_error",{reason:e.message});feedback("Response rejected; existing story and request retained: "+e.message)}
  finally{busy=false;syncEvaluation()}
}
async function attachEvaluationEvidence(){
  if(busy||s.pending||!current()||!["research","ollama"].includes(mode))return;
  const index=s.current, draft=current();busy=true;syncEvaluation();
  try{
    const response=JSON.parse($("researchResponse").value);
    const result=await api("/api/evaluation",{mode:"research",action:"evidence",currentOutline:draft.outline,response});
    if(s.current!==index||current()!==draft)throw Error("Active version changed.");
    const prior=records();
    s.recordsByVersion[index]=result.records.map(x=>{
      const old=prior.find(y=>y.id===x.id&&y.url===x.url&&y.comparison===x.comparison&&
        y.highlightText===x.highlightText&&y.sectionIndex===x.sectionIndex&&y.review_basis===x.review_basis);
      return {...x,selected:!!old?.selected,reviewed:!!old?.reviewed};
    });
    epoch++;active=null;$("researchResponse").value="";$("researchPanel").hidden=true;
    $("evidenceStatus").textContent="Manually supplied candidates; no automatic retrieval.";
    evaluationEvent("manual_evidence_attached",{candidateCount:result.records.length});
    renderEvaluation("manual_evidence_render");feedback("Candidate evidence loaded for the active version.");
  }catch(e){evaluationEvent("manual_evidence_error",{reason:e.message});feedback("Evidence rejected; existing records retained: "+e.message)}
  finally{busy=false;syncEvaluation()}
}
function initEvaluation(){
  $("researchToggle").onclick=()=>{$("researchPanel").hidden=!$("researchPanel").hidden;syncEvaluation()};
  $("saveParticipant").onclick=()=>{
    if(s.messages.length||s.versions.length||s.pending){feedback("Start a new project to change participant ID.");return}
    const value=$("participant").value.trim();
    if(!/^[A-Za-z0-9_-]{1,24}$/.test(value)){feedback("Use an anonymous ID such as P01 or DEV01.");return}
    s.participant=value;evaluationEvent("participant_set");syncEvaluation();feedback("Anonymous participant ID saved.");
  };
  $("applyResearch").onclick=applyResearchResponse;
  $("attachEvidence").onclick=attachEvaluationEvidence;
  $("cancelResearch").onclick=()=>{
    if(busy||!s.pending)return;
    const id=s.pending.id;s.pending=null;
    s.messages.push({role:"assistant",text:"[RESEARCHER-ASSISTED] Request cancelled; no outline was generated."});
    evaluationEvent("research_cancelled",{requestId:id});renderEvaluation("cancel_render");feedback("Request cancelled.");
  };
  $("newProject").onclick=()=>{
    if(busy||s.pending)return;
    if((s.messages.length||s.versions.length||s.events?.length)&&!confirm("Start a new project? Export the current project first. Continuing clears the active local project."))return;
    epoch++;active=null;s=defaultState();$("message").value="";$("researchResponse").value="";
    $("researchPanel").hidden=true;$("evidenceStatus").textContent="Source review becomes available after an outline is created.";
    save();render();feedback("New project created. No previous participant data is loaded.");
  };
  $("records").addEventListener("click",e=>{const a=e.target.closest("a");if(a)evaluationEvent("evidence_link_open",{recordId:a.closest(".record")?.dataset.id})});
  syncEvaluation();
}
