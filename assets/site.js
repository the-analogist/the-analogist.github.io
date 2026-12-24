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
const papers=()=>get("papers").then(a=>a.filter(p=>p.status==="live"));

function home(P,path){
  const newest=[...P].sort((a,b)=>b.added.localeCompare(a.added)||b.id.localeCompare(a.id)).slice(0,3);
  $("newest").innerHTML=newest.map(p=>`<a class="row" href="${href(p)}"><span class="a"><small>${e(p.field)}</small><b>${e(p.title)}</b><span>${e(p.authors_short)}, ${p.year}</span></span>${wave()}<span class="s">${e(p.hook)}</span></a>`).join("");
  $("total").textContent=P.length;
  const count={};
  P.forEach(p=>{const c=count[p.field]=count[p.field]||{n:0,f:p.fields[0]};c.n++});
  const max=Math.max(...Object.values(count).map(c=>c.n));
  $("bars").innerHTML=`<p class="mute" style="font-size:16px">By field</p>`+Object.entries(count).sort((a,b)=>b[1].n-a[1].n).map(([name,c])=>`<a class="bar" href="${filter("field",c.f)}"><span>${e(name)}</span><span class="trk"><i style="width:${c.n/max*100}%"></i></span><b>${c.n}</b></a>`).join("");
  $("path").innerHTML=path.start.map(s=>[P.find(p=>p.id===s.id),s.note]).filter(s=>s[0]).slice(0,3).map(([p,note],i)=>`<a class="step" href="${href(p)}"><small>Step ${i+1} · ${e(p.level)} · ${p.minutes} minutes</small><b>${e(short(p))}</b><span class="mute">${e(note)}</span></a>`).join("");
}

function library(P,T){
  const u=new URLSearchParams(location.search);
  const S={q:u.get("q")||"",level:u.get("level")||"",field:u.get("field")||"",method:u.get("method")||""};
  const hay=p=>[p.id,p.title,p.authors.join(" "),p.authors_short,p.doi,p.discipline,p.field,p.hook,p.keywords,p.published_in,...p.fields,...p.methods].join(" ").toLowerCase();
  function draw(){
    const w=S.q.toLowerCase().replace(/https?:\/\/(dx\.)?doi\.org\//g,"").split(/\s+/).filter(Boolean);
    const base=P.filter(p=>{const h=hay(p);return(!S.level||p.level===S.level)&&w.every(x=>h.includes(x))});
    const res=base.filter(p=>(!S.field||p.fields.includes(S.field))&&(!S.method||p.methods.includes(S.method)));
    const chips=(names,k,prop,ok,oprop)=>names.map(({name:n})=>`<button type="button" class="chip" data-k="${k}" data-v="${e(n)}" aria-pressed="${S[k]===n}"><span>${e(n)}</span><span>${base.filter(p=>p[prop].includes(n)&&(!S[ok]||p[oprop].includes(S[ok]))).length}</span></button>`).join("");
    const on=document.activeElement,keep=on&&on.classList.contains("chip")?on.dataset:null;
    $("cf").innerHTML=chips(T.fields,"field","fields","method","methods");
    $("cm").innerHTML=chips(T.methods,"method","methods","field","fields");
    if(keep)document.querySelectorAll(".chip").forEach(b=>{if(b.dataset.k===keep.k&&b.dataset.v===keep.v)b.focus({preventScroll:true})});
    $("cnt").textContent=res.length===1?"1 paper":res.length+" papers";
    $("clr").style.display=S.q||S.level||S.field||S.method?"":"none";
    $("results").innerHTML=res.length?res.map(p=>`<article class="card"><p class="m">${e(p.field)}. ${e(p.method)}. ${e(p.level)}, ${p.minutes} minutes. ${e(p.id)}</p><h2><a href="${href(p)}">${e(p.title)}</a></h2><p class="by">${e(p.authors_short)}. <i>${e(p.published_in)}</i>, ${p.year}.${p.doi?` DOI ${e(p.doi)}`:""}</p><div class="st">${wave(40,30)}<p>${e(p.hook)}</p></div></article>`).join("")
      :`<div class="card"><h2 style="font-weight:400;font-size:30px;margin-bottom:8px">No explainer here yet</h2><p style="max-width:56ch">Know a paper that belongs here? <a href="${root}contact/">Ask us to explain it</a>, with its title or DOI.</p></div>`;
    const n=new URLSearchParams(Object.entries(S).filter(x=>x[1])).toString();
    history.replaceState(null,"",location.pathname+(n?"?"+n:""));
  }
  $("q").value=S.q;$("lv").value=S.level;S.level=$("lv").value;
  $("q").addEventListener("input",x=>{S.q=x.target.value;draw()});
  $("lv").addEventListener("change",x=>{S.level=x.target.value;draw()});
  document.querySelector(".side").addEventListener("click",x=>{const b=x.target.closest(".chip");if(!b)return;const d=b.dataset;S[d.k]=S[d.k]===d.v?"":d.v;draw()});
  $("clr").addEventListener("click",()=>{S.q=S.level=S.field=S.method="";$("q").value="";$("lv").value="";draw();$("q").focus()});
  draw();
}

function paths(P,path){
  $("tracks").innerHTML=path.paths.map(t=>{
    const list=t.papers.map(id=>P.find(p=>p.id===id)).filter(Boolean);
    if(!list.length)return "";
    return `<section class="track"><div><h2>${e(t.title)}</h2><p class="mute">${e(t.note)}</p><p class="mute" style="font-size:16px;margin-top:8px">${list.length} paper${list.length===1?"":"s"} · ${list.reduce((a,p)=>a+p.minutes,0)} minutes</p></div><ol>${list.map(p=>`<li><div><a href="${href(p)}">${e(short(p))}</a><p class="mute" style="font-size:16px">${e(p.authors_short)}, ${p.year} · ${e(p.level)} · ${p.minutes} minutes</p></div></li>`).join("")}</ol></section>`}).join("");
}

function topics(P,T){
  const nf=f=>P.filter(p=>p.fields.includes(f)).length,nm=m=>P.filter(p=>p.methods.includes(m)).length;
  $("tstat").innerHTML=`<div><b>${P.length}</b>papers explained</div><div><b>${T.fields.filter(f=>nf(f.name)).length}</b>of ${T.fields.length} fields covered</div><div><b>${P.reduce((a,p)=>a+p.minutes,0)}</b>minutes of reading</div>`;
  $("tgrid").innerHTML=T.fields.map(f=>{const n=nf(f.name);return `<a class="topic${n?"":" zero"}" href="${filter("field",f.name)}"><h3><span>${e(f.name)}</span><span>${n}</span></h3><p>${e(f.note)}</p></a>`}).join("");
  $("mgrid").innerHTML=T.methods.map(m=>`<a href="${filter("method",m.name)}"><h3>${e(m.name)} · ${nm(m.name)}</h3><p class="mute">${e(m.note)}</p></a>`).join("");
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
if(page==="home")run(["papers","path"],home,"newest");
if(page==="papers")run(["papers","topics"],library,"results");
if(page==="paths")run(["papers","path"],paths,"tracks");
if(page==="topics")run(["papers","topics"],topics,"tgrid");
if(page==="contact")contact();
if(page==="paper")paper();
})();
