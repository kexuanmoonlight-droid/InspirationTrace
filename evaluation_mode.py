"""Validate researcher-supplied responses. No model or search calls."""
from urllib.parse import urlsplit
import re

def field(obj, name, limit, required=True):
    value=obj.get(name,"")
    if not isinstance(value,str) or len(value)>limit or (required and not value.strip()):
        raise ValueError("Invalid "+name)
    return value.strip()

def https_url(value):
    try:
        u=urlsplit(value)
        if u.scheme!="https" or not u.hostname or u.username or u.password or any(c.isspace() for c in value):
            raise ValueError()
    except (TypeError,ValueError):
        raise ValueError("Use a public HTTPS evidence URL.")
    return value

def validate_records(items, outline):
    if not isinstance(items,list) or len(items)>20:
        raise ValueError("Records must be a list of at most 20 cards.")
    result=[]; seen=set(); spans={}
    for item in items:
        if not isinstance(item,dict):
            raise ValueError("Each evidence card must be an object.")
        rid=field(item,"id",64)
        if not re.fullmatch(r"[A-Za-z0-9_-]+",rid) or rid in seen:
            raise ValueError("Evidence IDs must be unique alphanumeric identifiers.")
        seen.add(rid)
        title=field(item,"title",240)
        url=https_url(field(item,"url",1500))
        source=field(item,"source",240)
        comparison=field(item,"comparison",3000)
        basis=field(item,"review_basis",1500)
        ix=item.get("sectionIndex")
        phrase=field(item,"highlightText",500,False)
        if ix is None:
            if phrase:
                raise ValueError("Unlinked cards must have an empty highlightText.")
        else:
            if type(ix) is not int or not 0<=ix<len(outline["sections"]) or not phrase:
                raise ValueError("Invalid sectionIndex or empty linked phrase.")
            body=outline["sections"][ix]["text"]
            pos=body.find(phrase)
            if pos<0 or body.find(phrase,pos+1)>=0:
                raise ValueError("Each anchor must occur exactly once in its section.")
            end=pos+len(phrase)
            if any(pos<b and end>a for a,b in spans.get(ix,[])):
                raise ValueError("Linked phrases must not overlap.")
            spans.setdefault(ix,[]).append((pos,end))
        result.append(dict(id=rid,title=title,url=url,source=source,comparison=comparison,
                           review_basis=basis,sectionIndex=ix,highlightText=phrase,
                           kind="manually_curated",selected=False,reviewed=False))
    return result

def validate_generation(value):
    if not isinstance(value,dict) or value.get("method") not in ("external_ai","manual"):
        raise ValueError("Generation method must be external_ai or manual.")
    refs=value.get("supplied_references",[])
    if not isinstance(refs,list) or len(refs)>12:
        raise ValueError("supplied_references must be a list of at most 12 items.")
    clean=[]
    for ref in refs:
        if not isinstance(ref,dict):
            raise ValueError("Invalid supplied reference.")
        url=field(ref,"url",1500,False)
        clean.append(dict(title=field(ref,"title",240),url=https_url(url) if url else "",
                          supplied_context=field(ref,"supplied_context",5000)))
    return dict(method=value["method"],tool=field(value,"tool",200),
                context_note=field(value,"context_note",5000),
                supplied_references=clean)

def validate_evaluation(payload, valid_outline):
    action=payload.get("action")
    response=payload.get("response")
    if not isinstance(response,dict):
        raise ValueError("Response must be a JSON object.")
    if action=="evidence":
        outline=valid_outline(payload.get("currentOutline"))
        return dict(records=validate_records(response.get("records"),outline))
    if action!="turn":
        raise ValueError("Unknown evaluation action.")
    msg=field(response,"message",5000)
    generation=validate_generation(response.get("generation"))
    update=response.get("updated")
    if type(update) is not bool:
        raise ValueError("updated must be true or false.")
    if not update:
        if response.get("outline") is not None or response.get("records",[])!=[]:
            raise ValueError("Discussion-only responses cannot replace outline or evidence.")
        return dict(message=msg,updated=False,outline=None,records=[],generation=generation,change_summary="")
    raw=response.get("outline")
    if not isinstance(raw,dict) or not isinstance(raw.get("sections"),list) or not 1<=len(raw["sections"])<=12:
        raise ValueError("Provide an outline with 1–12 sections.")
    field(raw,"title",180)
    for part in raw["sections"]:
        if not isinstance(part,dict):
            raise ValueError("Invalid outline section.")
        field(part,"heading",160); field(part,"text",7000)
    outline=valid_outline({"title":raw["title"],"sections":raw["sections"]})
    return dict(message=msg,updated=True,outline=outline,
                records=validate_records(response.get("records",[]),outline),
                generation=generation,change_summary=field(response,"change_summary",1000))
