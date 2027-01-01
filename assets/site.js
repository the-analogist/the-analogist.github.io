/* The Analogist: shared behaviour. Lists and counts come from data/*.json. */
(function(){
"use strict";
const root=document.body.dataset.root,page=document.body.dataset.page;
const $=i=>document.getElementById(i);
const e=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const get=n=>fetch(root+"data/"+n+".json").then(r=>{if(!r.ok)throw new Error(n+": "+r.status);return r.json()});
const href=p=>`${root}papers/${encodeURIComponent(p.id)}/`;
const filter=(k,v)=>`${root}papers/?${k}=${encodeURIComponent(v)}`;
const short=p=>p.title.split(":")[0];
const wave=(w=56,h=40)=>`<svg width="${w}" height="${h}" viewBox="0 0 56 40" fill="none" stroke-linecap="round" stroke-width="6" aria-hidden="true" style="flex:none"><path d="M6 14c8-9 15-9 22-2s14 7 22-2" stroke="#14284B"/><path d="M6 30c8-9 15-9 22-2s14 7 22-2" stroke="#B8792B"/></svg>`;
/* A paper whose field label says "Research methods" also counts in that field. */
const METHODS_FIELD="Research methods";
const papers=()=>get("papers").then(a=>a.filter(p=>p.status==="live").map(p=>p.field.includes(METHODS_FIELD)&&!p.fields.includes(METHODS_FIELD)?{...p,fields:[...p.fields,METHODS_FIELD]}:p));

/* Fields or methods from topics.json with their number of papers, largest first, without empty ones. */
const byCount=(P,names,key)=>names.map(t=>({...t,n:P.filter(p=>p[key].includes(t.name)).length})).filter(t=>t.n).sort((a,b)=>b.n-a.n);
const HOME_FIELDS=15;

/* TA numbers are given out in the order papers are explained. */
const latest=(a,b)=>b.id.localeCompare(a.id,"en",{numeric:true});

/* The two marks explained on the About page, with the same icons. */
const MARKS={
  "Checked by our team":'<path d="M14 25l7 7 14-16" stroke-width="3.6"/>',
  "Reviewed by the author":'<path d="M15 33l2.5-8L30 12.5l5.5 5.5L23 30.5zM14 37h20" stroke-width="3"/>'
};
const mark=t=>`<span class="mark"><svg width="28" height="28" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="24" cy="24" r="21.5" stroke-width="2.4"/>${MARKS[t]}</svg>${t}</span>`;
const marks=p=>(p.team_approved?mark("Checked by our team"):"")+(p.approved?mark("Reviewed by the author"):"");

/* "approved" is the date an author approved the explainer, "team_approved" the date our team did. */
const newestBy=date=>(a,b)=>date(b).localeCompare(date(a))||latest(a,b);
const byAuthor=newestBy(p=>p.approved||"");
const byAnyone=newestBy(p=>[p.approved||"",p.team_approved||""].sort()[1]);

function home(P,path,T){
  const row=p=>`<a class="row" href="${href(p)}"><span class="a"><small>${e(p.field)}</small><b>${e(p.title)}</b><span>${e(p.authors_short)}, ${p.year}</span>${marks(p)}</span>${wave()}<span class="s">${e(p.hook)}</span></a>`;
  $("newest").innerHTML=[...P].sort(latest).slice(0,3).map(row).join("");
  const approved=P.filter(p=>p.approved).sort(byAuthor).slice(0,3);
  $("approvedlist").innerHTML=approved.map(row).join("");
  $("approved").hidden=!approved.length;
  $("total").textContent=P.length;
  const count=byCount(P,T.fields,"fields").slice(0,HOME_FIELDS),max=count[0].n;
  $("bars").innerHTML=`<p class="mute" style="font-size:16px">By field</p>`+count.map(f=>`<a class="bar" href="${filter("field",f.name)}"><span>${e(f.name)}</span><span class="trk"><i style="width:${f.n/max*100}%"></i></span><b>${f.n}</b></a>`).join("");
  $("path").innerHTML=path.start.map(s=>[P.find(p=>p.id===s.id),s.note]).filter(s=>s[0]).slice(0,3).map(([p,note],i)=>`<a class="step" href="${href(p)}"><small>Step ${i+1} · ${e(p.level)} · ${p.minutes} minutes</small><b>${e(short(p))}</b><span class="mute">${e(note)}</span></a>`).join("");
}

const PER_PAGE=20;
const journal=p=>p.published_in.replace(/^The /,"");
const unpublished=p=>/preprint|working paper/i.test(p.published_in);
const SORTS={
  "":latest,
  "oldest":(a,b)=>latest(b,a),
  "year-new":(a,b)=>b.year-a.year||latest(a,b),
  "year-old":(a,b)=>a.year-b.year||latest(a,b),
  "title":(a,b)=>a.title.replace(/^\W+/,"").localeCompare(b.title.replace(/^\W+/,""),"en"),
  "short":(a,b)=>a.minutes-b.minutes||latest(a,b),
  "approved":byAnyone
};
/* Each filter returns the values that a paper matches. */
const FILTERS={
  field:p=>p.fields,
  method:p=>p.methods,
  journal:p=>unpublished(p)?[]:[journal(p)],
  jel:p=>[...new Set((p.jel||[]).flatMap(c=>[c[0],c.slice(0,2),c]))],
  year:p=>[String(p.year)],
  type:p=>[unpublished(p)?"preprint":"published"],
  review:p=>p.approved||p.team_approved?[p.approved&&"author",p.team_approved&&"team"].filter(Boolean):["none"],
  level:p=>[p.level]
};

/* Links to the pages of a long list. address(n) gives the link of page n. */
function pager(page,pages,address){
  if(pages<2)return "";
  const near=[...new Set([1,page-1,page,page+1,pages])].filter(n=>n>=1&&n<=pages);
  const link=(n,text,extra="")=>`<a href="${e(address(n))}" data-page="${n}"${extra}>${text}</a>`;
  let html=page>1?link(page-1,"Previous",' rel="prev"'):"",last=0;
  near.forEach(n=>{
    if(n-last===2)html+=link(n-1,n-1,` aria-label="Page ${n-1}"`);
    else if(n-last>2)html+="<span>…</span>";
    html+=link(n,n,` aria-label="Page ${n}"${n===page?' aria-current="page"':""}`);
    last=n;
  });
  return html+(page<pages?link(page+1,"Next",' rel="next"'):"");
}

function library(P,T){
  $("ttotal").innerHTML=`<b>${P.length}</b> papers explained`;
  const keys=Object.keys(FILTERS),S={};
  const rows=P.map(p=>({p,
    v:Object.fromEntries(keys.map(k=>[k,FILTERS[k](p)])),
    hay:[p.id,p.title,p.authors.join(" "),p.authors_short,p.doi,p.discipline,p.field,p.hook,p.keywords,p.published_in,...p.fields,...p.methods,...(p.jel||[])].join(" ").toLowerCase()}));
  const selects=[...document.querySelectorAll("#more select")];
  const jelName=c=>T.jel[c]?`${c} ${T.jel[c]}`:c;
  const all=k=>[...new Set(rows.flatMap(r=>r.v[k]))];
  /* Options of each list: [value, label], or {label, options} for a group. */
  const OPTIONS={
    journal:["Any journal",all("journal").sort().map(j=>[j,j])],
    jel:["Any JEL code",all("jel").filter(c=>c.length===1).sort().map(l=>({label:jelName(l),options:[[l,`All of ${l}`],...all("jel").filter(c=>c.length===2&&c[0]===l).sort().map(c=>[c,jelName(c)])]}))],
    year:["Any year",all("year").sort().reverse().map(y=>[y,y])],
    type:["Both",[["published","Published in a journal"],["preprint","Preprint or working paper"]]],
    review:["All papers",[["author","The author"],["team","Our team"],["none","No one yet"]]],
    level:["Any level",["Beginner","Intermediate","Advanced"].map(l=>[l,l])]
  };
  /* These lists keep a choice that has no papers, so readers see that it exists. */
  const SHOW_EMPTY=["review"];
  function read(){
    const u=new URLSearchParams(location.search);
    S.q=u.get("q")||"";S.sort=u.get("sort") in SORTS?u.get("sort"):"";
    keys.forEach(k=>S[k]=u.get(k)||"");
    S.page=parseInt(u.get("page"),10)||1;
    $("q").value=S.q;$("so").value=S.sort;
  }
  const address=page=>{
    const n=new URLSearchParams();
    ["q",...keys,"sort"].forEach(k=>{if(S[k])n.set(k,S[k])});
    if(page>1)n.set("page",page);
    return location.pathname+(String(n)?"?"+n:"");
  };
  const matches=(r,skip)=>keys.every(k=>k===skip||!S[k]||r.v[k].includes(S[k]));
  function card({p}){
    const jel=(p.jel||[]).length?`<p class="m" style="margin:-10px 0 16px">JEL ${e(p.jel.join(", "))}${p.jel_source==="suggested"?" (our suggestion)":""}</p>`:"";
    return `<article class="card"><p class="m">${e(p.field)}. ${e(p.method)}. ${e(p.level)}, ${p.minutes} minutes. ${e(p.id)}</p>${marks(p)}<h2><a href="${href(p)}">${e(p.title)}</a></h2><p class="by">${e(p.authors_short)}. <i>${e(p.published_in)}</i>, ${p.year}.${p.doi?` DOI ${e(p.doi)}`:""}</p>${jel}<div class="st">${wave(40,30)}<p>${e(p.hook)}</p></div></article>`;
  }
  function draw(){
    const w=S.q.toLowerCase().replace(/https?:\/\/(dx\.)?doi\.org\//g,"").split(/\s+/).filter(Boolean);
    const base=rows.filter(r=>w.every(x=>r.hay.includes(x)));
    const res=base.filter(r=>matches(r)).sort((a,b)=>SORTS[S.sort](a.p,b.p));
    /* The number beside a choice is what the reader would get by picking it. */
    const counts=k=>{const c={};base.forEach(r=>{if(matches(r,k))r.v[k].forEach(v=>c[v]=(c[v]||0)+1)});return c};
    const chips=(names,k)=>{const c=counts(k);return names.map(({name:n})=>`<button type="button" class="chip" data-k="${k}" data-v="${e(n)}" aria-pressed="${S[k]===n}"><span>${e(n)}</span><span>${c[n]||0}</span></button>`).join("")};
    const on=document.activeElement,keep=on&&on.classList.contains("chip")?on.dataset:null;
    $("cf").innerHTML=chips(T.fields,"field");
    $("cm").innerHTML=chips(T.methods,"method");
    if(keep)document.querySelectorAll(".chip").forEach(b=>{if(b.dataset.k===keep.k&&b.dataset.v===keep.v)b.focus({preventScroll:true})});
    selects.forEach(el=>{
      const k=el.dataset.k,c=counts(k),[any,list]=OPTIONS[k];
      const opt=([v,label])=>c[v]||S[k]===v||SHOW_EMPTY.includes(k)?`<option value="${e(v)}">${e(label)} (${c[v]||0})</option>`:"";
      let html=list.map(o=>{if(Array.isArray(o))return opt(o);const inner=o.options.map(opt).join("");return inner&&`<optgroup label="${e(o.label)}">${inner}</optgroup>`}).join("");
      const known=list.some(o=>Array.isArray(o)?o[0]===S[k]:o.options.some(x=>x[0]===S[k]));
      if(S[k]&&!known)html+=opt([S[k],S[k]]);
      el.innerHTML=`<option value="">${any}</option>`+html;
      el.value=S[k];
    });
    const picked=selects.filter(el=>S[el.dataset.k]).length;
    $("mn").textContent=picked?` (${picked} in use)`:"";
    const pages=Math.max(1,Math.ceil(res.length/PER_PAGE));
    S.page=Math.min(Math.max(S.page,1),pages);
    const from=(S.page-1)*PER_PAGE,shown=res.slice(from,from+PER_PAGE);
    $("cnt").textContent=pages>1?`Papers ${from+1} to ${from+shown.length} of ${res.length}`:res.length===1?"1 paper":res.length+" papers";
    $("clr").style.display=S.q||keys.some(k=>S[k])?"":"none";
    const noTeam=S.review==="team"&&!rows.some(r=>r.v.review.includes("team"));
    $("results").innerHTML=res.length?shown.map(card).join("")
      :noTeam?`<div class="card"><h2 style="font-weight:400;font-size:30px;margin-bottom:8px">Our team has not approved a paper yet</h2><p style="max-width:56ch">Read <a href="${root}about/#check">how we check</a> to see what our team’s mark will mean.</p></div>`
      :`<div class="card"><h2 style="font-weight:400;font-size:30px;margin-bottom:8px">No explainer here yet</h2><p style="max-width:56ch">Know a paper that belongs here? <a href="${root}about/#contact">Ask us to explain it</a>, with its title or DOI.</p></div>`;
    $("pager").innerHTML=pager(S.page,pages,address);
  }
  /* Any new search, filter or order starts again at page 1. */
  const change=()=>{S.page=1;draw();history.replaceState(null,"",address(1))};
  $("q").addEventListener("input",x=>{S.q=x.target.value;change()});
  $("so").addEventListener("change",x=>{S.sort=x.target.value;change()});
  selects.forEach(el=>el.addEventListener("change",()=>{S[el.dataset.k]=el.value;change()}));
  document.querySelector(".side").addEventListener("click",x=>{const b=x.target.closest(".chip");if(!b)return;const d=b.dataset;S[d.k]=S[d.k]===d.v?"":d.v;change()});
  $("clr").addEventListener("click",()=>{S.q="";keys.forEach(k=>S[k]="");$("q").value="";change();$("q").focus()});
  $("pager").addEventListener("click",x=>{
    const a=x.target.closest("a");
    if(!a||x.ctrlKey||x.metaKey||x.shiftKey||x.altKey)return;
    x.preventDefault();
    S.page=+a.dataset.page;draw();history.pushState(null,"",address(S.page));
    $("cnt").focus({preventScroll:true});$("cnt").scrollIntoView();
  });
  addEventListener("popstate",()=>{read();draw()});
  read();
  $("more").open=matchMedia("(min-width:761px)").matches||selects.some(el=>S[el.dataset.k]);
  draw();
  history.replaceState(null,"",address(S.page));
}

const PER_PATH_PAGE=20;
const onPath=(P,t)=>t.papers.map(id=>P.find(p=>p.id===id)).filter(Boolean);
const size=list=>`${list.length} paper${list.length===1?"":"s"} · ${list.reduce((a,p)=>a+p.minutes,0)} minutes`;

function paths(P,path){
  $("tracks").innerHTML=path.paths.map(t=>[t,onPath(P,t)]).filter(([,list])=>list.length).map(([t,list])=>`<a class="topic" href="${root}paths/${t.slug}/"><h2><span>${e(t.title)}</span></h2><p>${e(t.note)}</p><p class="n">${size(list)}</p></a>`).join("");
}

function onePath(P,path){
  const list=onPath(P,path.paths.find(t=>t.slug===document.body.dataset.path));
  $("allp").innerHTML=path.paths.filter(t=>onPath(P,t).length).map(t=>`<a href="${root}paths/${t.slug}/"${t.slug===document.body.dataset.path?' aria-current="page"':""}>${e(t.title)}</a>`).join("");
  const here=$("allp").querySelector("[aria-current]");
  $("allp").scrollLeft=here.offsetLeft-$("allp").offsetLeft-24;
  const pages=Math.max(1,Math.ceil(list.length/PER_PATH_PAGE));
  const now=Math.min(Math.max(parseInt(new URLSearchParams(location.search).get("page"),10)||1,1),pages);
  const from=(now-1)*PER_PATH_PAGE,shown=list.slice(from,from+PER_PATH_PAGE);
  $("psum").textContent=size(list)+(pages>1?`. Showing ${from+1} to ${from+shown.length}.`:"");
  $("tracks").style.counterReset=`k ${from}`;
  $("tracks").innerHTML=shown.map(p=>`<li><div><a href="${href(p)}">${e(short(p))}</a><p class="mute" style="font-size:16px">${e(p.authors_short)}, ${p.year} · ${e(p.level)} · ${p.minutes} minutes</p>${marks(p)}</div></li>`).join("");
  $("pager").innerHTML=pager(now,pages,n=>location.pathname+(n>1?`?page=${n}`:""));
}

function topics(P,T){
  const list=(names,key,k)=>byCount(P,names,key).map(t=>`<a class="trow" href="${filter(k,t.name)}"><b>${e(t.name)}</b><span class="mute">${e(t.note)}</span><span class="n">${t.n}</span></a>`).join("");
  $("tfields").innerHTML=list(T.fields,"fields","field");
  $("tmethods").innerHTML=list(T.methods,"methods","method");
  /* All topics: two-character JEL codes under their letter. "General" codes are left to the letter's own link. */
  const n={};
  P.forEach(p=>new Set((p.jel||[]).map(c=>c.slice(0,2))).forEach(c=>n[c]=(n[c]||0)+1));
  const codes=Object.keys(n).filter(c=>T.jel[c]&&c[1]!=="0"),letters=[...new Set(codes.map(c=>c[0]))].sort();
  $("ttotal").innerHTML=`<b>${codes.length}</b> topics covered`;
  $("tall").innerHTML=letters.map(l=>`<section><h3><a href="${filter("jel",l)}">${e(T.jel[l])}</a></h3>${codes.filter(c=>c[0]===l).sort((a,b)=>n[b]-n[a]||a.localeCompare(b)).map(c=>`<a class="sub" href="${filter("jel",c)}"><span>${e(T.jel[c])}</span><span>${n[c]}</span></a>`).join("")}</section>`).join("");
  /* The home page links to #all, which opens the full list and goes to it. */
  const box=$("talls");
  if(location.hash==="#all"){box.open=true;box.scrollIntoView()}
  box.addEventListener("toggle",()=>history.replaceState(null,"",location.pathname+location.search+(box.open?"#all":"")));
}

function contact(){
  $("cform").addEventListener("submit",x=>{
    x.preventDefault();
    const s=`[${$("ctype").value}] ${$("csub").value}`.trim();
    location.href=`mailto:theanalogist.sci@gmail.com?subject=${encodeURIComponent(s)}&body=${encodeURIComponent($("cmsg").value)}`;
    $("csent").textContent="Your email app should open now.";
  });
}

function paper(){
  /* A page says in words which marks it has; this adds the icon to each. */
  const badge=document.querySelector(".acts p");
  if(badge)[...badge.childNodes].forEach(n=>{
    const t=n.nodeType===3?n.data.trim():"";
    if(Object.hasOwn(MARKS,t)){
      const box=document.createElement("template");box.innerHTML=mark(t);
      n.replaceWith(box.content);
    }
  });
  const parts=[...document.querySelectorAll(".part")],nav=[...document.querySelectorAll(".parts a")];
  const show=id=>{
    if(!parts.some(s=>s.id===id))return false;
    parts.forEach(s=>s.classList.toggle("on",s.id===id));
    nav.forEach(a=>{if(a.hash==="#"+id)a.setAttribute("aria-current","true");else a.removeAttribute("aria-current")});
    return true;
  };
  nav.forEach(a=>a.addEventListener("click",x=>{x.preventDefault();show(a.hash.slice(1));history.replaceState(null,"",a.hash)}));
  $("tocite").addEventListener("click",x=>{x.preventDefault();show("cite");history.replaceState(null,"","#cite");$("cite").scrollIntoView({behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"})});
  const fromHash=()=>{const id=location.hash.slice(1);if(show(id))$(id).scrollIntoView()};
  addEventListener("hashchange",fromHash);
  if(location.hash)fromHash();
  const copy=$("cp");
  document.querySelectorAll(".sty").forEach(b=>b.addEventListener("click",()=>{
    document.querySelectorAll(".sty").forEach(o=>o.setAttribute("aria-pressed",o===b));
    document.querySelectorAll(".cite").forEach(c=>c.classList.toggle("on",c.dataset.cite===b.dataset.sty));
    copy.textContent="Copy citation";
  }));
  copy.addEventListener("click",()=>{
    const fail=()=>copy.textContent="Select the text above to copy it";
    if(!navigator.clipboard)return fail();
    navigator.clipboard.writeText(document.querySelector(".cite.on").textContent).then(()=>copy.textContent="Copied",fail);
  });
}

const run=(names,fn,box)=>Promise.all(names.map(n=>n==="papers"?papers():get(n))).then(a=>fn(...a)).catch(err=>{console.error(err);$(box).innerHTML="<p>This list could not load. Please refresh the page.</p>"});
if(page==="home")run(["papers","path","topics"],home,"newest");
if(page==="papers")run(["papers","topics"],library,"results");
if(page==="paths")run(["papers","path"],paths,"tracks");
if(page==="path")run(["papers","path"],onePath,"tracks");
if(page==="topics")run(["papers","topics"],topics,"tfields");
if(page==="about")contact();
if(page==="paper")paper();
})();
