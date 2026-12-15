
'use strict';

/* ---------- Gemeinsame Cloud-Schicht: Firebase Anmeldung + Realtime Database ---------- */
const FB_CONFIG={
  apiKey:"AIzaSyA37qpbsfaw-FuSgBddavezpASVYLO_yrU",
  authDomain:"dashboard-87247.firebaseapp.com",
  databaseURL:"https://dashboard-87247-default-rtdb.europe-west1.firebasedatabase.app",
  projectId:"dashboard-87247",
  storageBucket:"dashboard-87247.firebasestorage.app",
  messagingSenderId:"45748932044",
  appId:"1:45748932044:web:d9feeedfd9f74b1f1ea169"
};
const FB_VER='10.14.1';
const Cloud=(()=>{
  const M={};let auth=null,db=null,user=null,inited=null,loadErr=null,online=false;
  const authCbs=new Set(),connCbs=new Set();
  const clean=v=>v===undefined?null:JSON.parse(JSON.stringify(v));
  const errText=e=>{
    const c=(e&&e.code)||'';
    return ({
      'auth/invalid-email':'Diese E-Mail-Adresse ist nicht gültig.',
      'auth/missing-email':'Bitte E-Mail-Adresse eingeben.',
      'auth/missing-password':'Bitte Passwort eingeben.',
      'auth/invalid-credential':'E-Mail oder Passwort stimmt nicht.',
      'auth/wrong-password':'E-Mail oder Passwort stimmt nicht.',
      'auth/user-not-found':'Zu dieser E-Mail gibt es noch kein Konto.',
      'auth/email-already-in-use':'Für diese E-Mail gibt es schon ein Konto – bitte anmelden.',
      'auth/weak-password':'Das Passwort ist zu kurz (mindestens 6 Zeichen).',
      'auth/too-many-requests':'Zu viele Versuche. Bitte kurz warten und noch einmal probieren.',
      'auth/network-request-failed':'Keine Verbindung. Bitte Internet prüfen.',
      'auth/operation-not-allowed':'E-Mail-Anmeldung ist in Firebase noch nicht aktiviert.',
      'auth/user-disabled':'Dieses Konto ist gesperrt.'
    })[c]||'Das hat nicht geklappt. Bitte noch einmal versuchen.';
  };
  async function init(){
    if(inited)return inited;
    inited=(async()=>{
      try{
        const base=`https://www.gstatic.com/firebasejs/${FB_VER}/`;
        const [a,b,c]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-database.js')]);
        Object.assign(M,a,b,c);
        const app=M.initializeApp(FB_CONFIG);
        auth=M.getAuth(app);db=M.getDatabase(app);
        await new Promise(res=>{let first=true;M.onAuthStateChanged(auth,u=>{user=u;authCbs.forEach(f=>{try{f(u)}catch(e){console.error(e)}});if(first){first=false;res()}})});
        M.onValue(M.ref(db,'.info/connected'),s=>{online=!!s.val();connCbs.forEach(f=>f(online))});
      }catch(e){console.error('Firebase',e);loadErr=e}
    })();
    return inited;
  }
  const P=p=>`users/${user.uid}/${p}`;
  const api={
    init,errText,
    get user(){return user},get uid(){return user&&user.uid},get failed(){return !!loadErr},get online(){return online},
    onAuth(f){authCbs.add(f);return()=>authCbs.delete(f)},
    onConn(f){connCbs.add(f);return()=>connCbs.delete(f)},
    login:(e,p)=>M.signInWithEmailAndPassword(auth,e,p),
    register:(e,p)=>M.createUserWithEmailAndPassword(auth,e,p),
    reset:e=>M.sendPasswordResetEmail(auth,e),
    logout:()=>M.signOut(auth),
    async get(p){const s=await M.get(M.ref(db,P(p)));return s.val()},
    set(p,v){return M.set(M.ref(db,P(p)),clean(v))},
    upd(p,v){return M.update(M.ref(db,P(p)),clean(v))},
    del(p){return M.remove(M.ref(db,P(p)))},
    watch(p,cb){return M.onValue(M.ref(db,P(p)),s=>cb(s.val()),e=>console.error('watch',p,e))},
  };
  return api;
})();

/* ---------- Anmelde-Bildschirm ---------- */
const CloudUI=(()=>{
  const LOCAL_KEY='cloudLocalMode';
  const isLocal=()=>{try{return localStorage.getItem(LOCAL_KEY)==='1'}catch{return false}};
  const setLocal=v=>{try{v?localStorage.setItem(LOCAL_KEY,'1'):localStorage.removeItem(LOCAL_KEY)}catch{}};
  function show(opts){
    return new Promise(resolve=>{
      let host=document.getElementById('authHost');
      if(!host){host=document.createElement('div');host.id='authHost';document.body.appendChild(host)}
      let mode='in',busy=false;
      const draw=(msg,ok)=>{
        const fail=Cloud.failed;
        host.innerHTML=`<div class="au"><div class="au-card">
          <div class="au-brand"><span class="au-mark">${opts.mark||''}</span><b>${opts.name}</b></div>
          <h1>${mode==='in'?'Anmelden':mode==='up'?'Konto erstellen':'Passwort zurücksetzen'}</h1>
          <p class="au-sub">${mode==='reset'?'Wir schicken dir einen Link zum Zurücksetzen per E-Mail.':'Ein Konto für alle deine Apps – Dashboard, Kleiderschrank und StudySaver.'}</p>
          ${fail?`<div class="au-msg err">Die Verbindung zum Server ist nicht möglich. Bitte Internet prüfen.</div>`:''}
          <form id="auF" novalidate>
            <label class="au-l">E-Mail<input class="au-i" id="auE" type="email" autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false" required></label>
            ${mode==='reset'?'':`<label class="au-l">Passwort<span class="au-pw"><input class="au-i" id="auP" type="password" autocomplete="${mode==='in'?'current-password':'new-password'}" minlength="6" required><button type="button" id="auT" class="au-eye" aria-label="Passwort anzeigen">Zeigen</button></span></label>`}
            <div class="au-msg${ok?' ok':' err'}" id="auM" role="alert">${msg||''}</div>
            <button class="au-btn" id="auB" type="submit">${mode==='in'?'Anmelden':mode==='up'?'Konto erstellen':'Link senden'}</button>
          </form>
          <div class="au-links">
            ${mode==='in'?`<button id="auU">Neu hier? Konto erstellen</button><button id="auR">Passwort vergessen?</button>`:`<button id="auI">Zurück zur Anmeldung</button>`}
            ${opts.local&&mode==='in'?`<button id="auL" class="au-loc">Ohne Konto fortfahren (nur auf diesem Gerät)</button>`:''}
            ${fail?`<button id="auX">Erneut versuchen</button>`:''}
          </div></div></div>`;
        const $=s=>host.querySelector(s);
        if(prefill)$('#auE').value=prefill;
        $('#auF').onsubmit=async e=>{
          e.preventDefault();if(busy)return;
          const em=$('#auE').value.trim(),pw=$('#auP')?$('#auP').value:'';
          prefill=em;
          if(Cloud.failed){draw('Keine Verbindung zum Server.');return}
          busy=true;$('#auB').disabled=true;$('#auB').textContent='Einen Moment …';
          try{
            if(mode==='in')await Cloud.login(em,pw);
            else if(mode==='up')await Cloud.register(em,pw);
            else{await Cloud.reset(em);busy=false;mode='in';draw('Link gesendet. Bitte Postfach (auch Spam) prüfen.',true);return}
            host.innerHTML='';setLocal(false);resolve('user');
          }catch(err){busy=false;draw(Cloud.errText(err))}
        };
        if($('#auT'))$('#auT').onclick=()=>{const p=$('#auP');const s=p.type==='password';p.type=s?'text':'password';$('#auT').textContent=s?'Verbergen':'Zeigen'};
        if($('#auU'))$('#auU').onclick=()=>{mode='up';draw()};
        if($('#auR'))$('#auR').onclick=()=>{mode='reset';draw()};
        if($('#auI'))$('#auI').onclick=()=>{mode='in';draw()};
        if($('#auL'))$('#auL').onclick=()=>{host.innerHTML='';setLocal(true);resolve('local')};
        if($('#auX'))$('#auX').onclick=()=>location.reload();
      };
      let prefill='';draw();
    });
  }
  /* Beim Start aufrufen: liefert 'user' oder 'local' */
  async function gate(opts){
    await Cloud.init();
    if(Cloud.user)return 'user';
    if(opts.local&&isLocal())return 'local';
    return show(opts);
  }
  /* Konto-Block für die Einstellungen */
  function block(opts){
    const u=Cloud.user;
    if(!u)return `<div class="lab"><span>Konto</span></div><p class="hint" style="margin:0 0 10px">Du nutzt die App ohne Konto – deine Daten bleiben nur auf diesem Gerät.</p><button class="primary wide" id="acIn" style="margin-top:0">Anmelden oder Konto erstellen</button>`;
    return `<div class="lab"><span>Konto</span></div><div class="acbox"><div><b>${u.email||''}</b><small id="acSt">${Cloud.online?'Mit der Cloud verbunden':'Offline – wird später abgeglichen'}</small></div></div><button class="secondary" id="acOut">Abmelden</button>`;
  }
  function bind(root,opts){
    const out=root.querySelector('#acOut'),inn=root.querySelector('#acIn');
    if(out)out.onclick=async()=>{await Cloud.logout();setLocal(false);location.reload()};
    if(inn)inn.onclick=()=>{setLocal(false);location.reload()};
  }
  return {gate,show,block,bind,isLocal,setLocal};
})();

/* ---------- Store: lokaler Zustand + Cloud-Abgleich (users/<uid>/<app>/...) ---------- */
function makeStore(app,onChange){
  let S={},uid=null,pendT=null;
  const lk=()=>`st_${app}_${uid||'local'}`,pk=()=>`stp_${app}_${uid||'local'}`;
  const rd=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
  const wr=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
  const walk=(o,path,v)=>{const ks=path.split('/');let n=o;for(let i=0;i<ks.length-1;i++){if(typeof n[ks[i]]!=='object'||n[ks[i]]===null)n[ks[i]]={};n=n[ks[i]]}
    if(v==null)delete n[ks[ks.length-1]];else n[ks[ks.length-1]]=v};
  const clean=v=>v&&typeof v==='object'?JSON.parse(JSON.stringify(v)):v;
  let flushing=false;
  async function flush(){
    if(!uid||flushing)return;flushing=true;
    try{for(let guard=0;guard<5000;guard++){
      const p=rd(pk())||{},k=Object.keys(p)[0];if(k===undefined)break;
      const v=p[k];
      if(v===null)await Cloud.del(`${app}/${k}`);else await Cloud.set(`${app}/${k}`,v);
      const q=rd(pk())||{};if(JSON.stringify(q[k])===JSON.stringify(v))delete q[k];wr(pk(),q)}}
    catch(e){console.warn('Abgleich später',e)}
    flushing=false;
  }
  const api={
    get data(){return S},
    get cloud(){return !!uid},
    mode(){return uid?'user':'local'},
    local(){uid=null;S=rd(lk())||{};onChange()},
    async connect(u){
      uid=u;S=rd(lk())||{};onChange();
      const first=`stf_${app}_${u}`;
      if(!localStorage.getItem(first)){
        const loc=rd(`st_${app}_local`),rem=await Cloud.get(app);
        if(!rem&&loc&&Object.keys(loc).length){await Cloud.set(app,loc);S=loc;wr(lk(),S)}
        try{localStorage.setItem(first,'1')}catch{}
      }
      await flush();
      Cloud.watch(app,v=>{const rem=v||{};const p=rd(pk())||{};for(const [k,x] of Object.entries(p))walk(rem,k,x);S=rem;wr(lk(),S);onChange()});
      Cloud.onConn(on=>{if(on)flush()});
    },
    set(path,v){
      v=clean(v);walk(S,path,v);wr(lk(),S);
      if(uid){const p=rd(pk())||{};p[path]=v==null?null:v;wr(pk(),p);flush()}
      onChange();
    },
    del(path){api.set(path,null)},
  };
  return api;
}


/* ================= TaskTrack ================= */
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const toISO=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parseISO=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const todayISO=()=>toISO(new Date());
const addDays=(s,n)=>{const d=parseISO(s);d.setDate(d.getDate()+n);return toISO(d)};
const dayDiff=(a,b)=>Math.round((parseISO(b)-parseISO(a))/864e5);
const fmtDate=s=>{const d=parseISO(s);return `${pad(d.getDate())}.${pad(d.getMonth()+1)}.${d.getFullYear()}`};
const short=s=>{const d=parseISO(s);return `${pad(d.getDate())}.${pad(d.getMonth()+1)}.`};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const vals=o=>o&&typeof o==='object'?Object.values(o):[];
const DAYS_L=['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'];
const DAYS_S=['So','Mo','Di','Mi','Do','Fr','Sa'];
const COLORS=['#2e7d5b','#3b6fd6','#d99a1d','#c4473a','#8a4fc0','#1f8aa0','#c2569b','#6b7a70'];
const RULES={daily:'Täglich',weekdays:'Montag bis Freitag',weekly:'Jede Woche am selben Tag'};
let ST,view='today',mode='local',viewDay=null,weekOff=0,qDone=null,showDone=true,range=14;
const D=()=>ST?ST.data:{};
const cd=()=>viewDay||todayISO();
const isNow=()=>cd()===todayISO();
const cats=()=>vals(D().cats).filter(c=>c&&c.id).sort((a,b)=>(a.order||0)-(b.order||0));
const catOf=id=>cats().find(c=>c.id===id)||null;
const allTasks=()=>vals(D().tasks).filter(t=>t&&t.id&&t.d);
const tasksOn=d=>allTasks().filter(t=>t.d===d);
const recs=()=>vals(D().rec).filter(r=>r&&r.id);
function relDate(d){const n=dayDiff(todayISO(),d);return n===0?'Heute':n===-1?'Gestern':n===-2?'Vorgestern':n===1?'Morgen':n===2?'Übermorgen':DAYS_L[parseISO(d).getDay()]}
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('on'),2200)}
function seed(){
  if(!ST||(D().meta&&D().meta.seeded))return;
  [['Schule','#3b6fd6'],['Sport','#c4473a'],['Haushalt','#d99a1d'],['Privat','#8a4fc0']].forEach(([name,color],i)=>{const id='c_'+i;ST.set('cats/'+id,{id,name,color,order:i})});
  ST.set('meta/seeded',1);
}
/* Sheet */
function openSheet(h){$('#sheet').innerHTML=h;$('#sheet').classList.add('on');$('#sheetBg').classList.add('on')}
function closeSheet(){$('#sheet').classList.remove('on');$('#sheetBg').classList.remove('on')}
$('#sheetBg').onclick=closeSheet;document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet()});

/* ---- Aufgaben speichern ---- */
function putTask(t){
  ST.set('tasks/'+t.id,{id:t.id,title:t.title,d:t.d,done:!!t.done,doneAt:t.done?(t.doneAt||Date.now()):0,pr:t.pr?1:0,cat:t.cat||'',note:t.note||'',rid:t.rid||'',created:t.created||Date.now()});
}
function toggleTask(id){
  const t=allTasks().find(x=>x.id===id);if(!t)return;
  putTask({...t,done:!t.done,doneAt:t.done?0:Date.now()});
  if(!t.done&&dayDiff(todayISO(),t.d)<0)toast('Als erledigt nachgetragen');
}
function addQuick(title){
  title=title.trim();if(!title)return false;
  const d=cd(),done=qDone===null?d<todayISO():qDone;
  putTask({id:uid(),title,d,done,created:Date.now()});
  return true;
}
/* ---- Wiederholungen ---- */
const recMatches=(r,day)=>{const w=parseISO(day).getDay();return r.rule==='daily'||(r.rule==='weekdays'&&w>=1&&w<=5)||(r.rule==='weekly'&&w===r.dow)};
function recInstance(r,day){
  const id=`rt_${r.id}_${day}`;
  if(allTasks().some(t=>t.id===id))return;
  putTask({id,title:r.title,d:day,done:false,pr:r.pr,cat:r.cat,note:r.note,rid:r.id,created:Date.now()});
}
function ensureRecurring(){
  if(!ST)return;const t=todayISO();
  recs().forEach(r=>{
    if((r.mat||'')<t){if(recMatches(r,t))recInstance(r,t);ST.set(`rec/${r.id}/mat`,t)}
  });
}

/* ---- Aufgaben-Sheet (neu / bearbeiten) ---- */
let ts=null;
function taskSheet(t){
  const now=todayISO();
  ts=t?{...t,isNew:false,rule:'none'}:{id:uid(),title:'',d:cd(),done:cd()<now,doneTouched:false,pr:0,cat:'',note:'',rid:'',isNew:true,rule:'none'};
  drawTask(false);
  setTimeout(()=>{try{if(ts&&ts.isNew)$('#tsT').focus()}catch{}},320);
}
function readTask(){const a=$('#tsT'),b=$('#tsN');if(a)ts.title=a.value;if(b)ts.note=b.value}
function drawTask(keep=true){
  if(keep)readTask();
  const now=todayISO(),past=ts.d<now,rec=ts.rid?recs().find(r=>r.id===ts.rid):null;
  const dq=[[now,'Heute'],[addDays(now,-1),'Gestern'],[addDays(now,-2),'Vorgestern'],[addDays(now,1),'Morgen']];
  openSheet(`<h3>${ts.isNew?'Neue Aufgabe':'Aufgabe bearbeiten'}</h3>
    <div class="lab">Was ist zu tun?</div><input id="tsT" maxlength="120" placeholder="z. B. Mathe-Hausaufgaben" value="${esc(ts.title)}" enterkeyhint="done">
    <div class="lab">Tag</div><div class="chips">${dq.map(([d,l])=>`<button class="chip${ts.d===d?' on':''}" data-td="${d}">${l}</button>`).join('')}</div>
    <input type="date" id="tsD" value="${ts.d}" style="margin-top:8px">
    <div class="sw"><input type="checkbox" id="tsDone" ${ts.done?'checked':''}><label for="tsDone"><b>${past?'Schon erledigt':'Erledigt'}</b>${ts.isNew&&past?`<br><span class="sub">Wird für ${esc(relDate(ts.d).toLowerCase())} als erledigt eingetragen.</span>`:''}</label></div>
    <div class="lab">Kategorie</div><div class="chips"><button class="chip${!ts.cat?' on':''}" data-tc="">Keine</button>${cats().map(c=>`<button class="chip${ts.cat===c.id?' on':''}" data-tc="${c.id}"><i style="background:${c.color}"></i>${esc(c.name)}</button>`).join('')}</div>
    <div class="lab">Wichtigkeit</div><div class="chips"><button class="chip${ts.pr?' on':''}" data-tp="1">Wichtig</button></div>
    <div class="lab">Notiz (optional)</div><textarea id="tsN" rows="2" maxlength="400" placeholder="Details …">${esc(ts.note)}</textarea>
    ${ts.isNew&&!past?`<div class="lab">Wiederholen</div><select id="tsR"><option value="none">Nicht wiederholen</option>${Object.entries(RULES).map(([k,l])=>`<option value="${k}"${ts.rule===k?' selected':''}>${l}</option>`).join('')}</select>`:''}
    ${rec?`<p class="sub" style="margin-top:12px">Teil einer Wiederholung (${esc(RULES[rec.rule]||'')}). Beenden unter Mehr.</p>`:''}
    <button class="btn w" id="tsSave" style="margin-top:18px">${ts.isNew?'Hinzufügen':'Speichern'}</button>
    ${ts.isNew?'':'<button class="btn danger w" id="tsDel" style="margin-top:10px">Löschen</button>'}`);
}
$('#sheet').addEventListener('click',e=>{
  if(!ts||!$('#tsT'))return;
  const g=a=>e.target.closest(a);let x;
  if(x=g('[data-td]')){readTask();ts.d=x.dataset.td;if(ts.isNew&&!ts.doneTouched)ts.done=ts.d<todayISO();if(ts.d<todayISO())ts.rule='none';return drawTask(false)}
  if(x=g('[data-tc]')){readTask();ts.cat=x.dataset.tc;return drawTask(false)}
  if(x=g('[data-tp]')){readTask();ts.pr=ts.pr?0:1;return drawTask(false)}
  if(g('#tsDel')){const id=ts.id;ST.del('tasks/'+id);ts=null;closeSheet();return toast('Gelöscht')}
  if(g('#tsSave'))return saveTask();
});
$('#sheet').addEventListener('change',e=>{
  if(!ts||!$('#tsT'))return;
  if(e.target.id==='tsD'){const v=e.target.value;if(!v)return;readTask();ts.d=v;if(ts.isNew&&!ts.doneTouched)ts.done=v<todayISO();if(v<todayISO())ts.rule='none';drawTask(false)}
  else if(e.target.id==='tsDone'){ts.doneTouched=true;ts.done=e.target.checked}
  else if(e.target.id==='tsR')ts.rule=e.target.value;
});
function saveTask(){
  readTask();const title=ts.title.trim();
  if(!title){toast('Bitte einen Titel eingeben');return}
  const base={id:ts.id,title,d:ts.d,done:ts.done,doneAt:ts.done?(ts.doneAt||Date.now()):0,pr:ts.pr,cat:ts.cat,note:ts.note.trim(),rid:ts.rid,created:ts.created||Date.now()};
  if(ts.isNew&&ts.rule!=='none'&&ts.d>=todayISO()){
    const rid='r_'+uid();
    ST.set('rec/'+rid,{id:rid,title,cat:ts.cat,pr:ts.pr,note:base.note,rule:ts.rule,dow:parseISO(ts.d).getDay(),start:ts.d,mat:ts.d});
    putTask({...base,id:`rt_${rid}_${ts.d}`,rid});
  }else putTask(base);
  const n=ts.isNew,d=ts.d;ts=null;closeSheet();
  if(n&&d!==cd()){viewDay=d===todayISO()?null:d}
  toast(n?'Hinzugefügt':'Gespeichert');paint();
}

/* ---- Tagesansicht ---- */
const ring=(k,n,size=104)=>{const r=(size-11)/2,c=2*Math.PI*r,p=n?k/n:0;return `<div class="ring" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><circle class="tr" cx="${size/2}" cy="${size/2}" r="${r}"/><circle class="fg" cx="${size/2}" cy="${size/2}" r="${r}" stroke-dasharray="${c}" stroke-dashoffset="${c*(1-p)}"/></svg><div>${n?Math.round(p*100):0}%<small>${k}/${n}</small></div></div>`};
const dayNav=()=>{const d=cd();return `<div class="daynav"><button data-dn="-1" aria-label="Vorheriger Tag">‹</button><button data-dn="pick" class="cur"><b>${esc(relDate(d))}</b><small>${DAYS_S[parseISO(d).getDay()]}, ${fmtDate(d)}${d<todayISO()?' · Nachtrag':''}</small></button><button data-dn="1" aria-label="Nächster Tag">›</button></div>${isNow()?'':'<button class="btn sec w" data-dn="today" style="margin-top:-4px">Zurück zu heute</button>'}`};
function setDay(v){viewDay=(!v||v===todayISO())?null:v;qDone=null;paint()}
const byOpen=(a,b)=>(b.pr||0)-(a.pr||0)||(a.created||0)-(b.created||0);
function row(t,late){
  const c=catOf(t.cat);
  return `<div class="task${t.done?' done':''}"><button class="cb${t.pr&&!t.done?' pr':''}" data-tg="${t.id}" aria-label="${t.done?'Als offen markieren':'Als erledigt markieren'}" aria-pressed="${!!t.done}"></button><button class="m" data-ed="${t.id}"><b>${t.pr&&!t.done?'<span class="star">!</span> ':''}${esc(t.title)}</b>${(c||t.note||late)?`<small>${c?`<span><i style="background:${c.color}"></i>${esc(c.name)}</span>`:''}${late?`<span>${esc(relDate(t.d))}, ${short(t.d)}</span>`:''}${t.note?`<span>${esc(t.note.slice(0,40))}${t.note.length>40?' …':''}</span>`:''}</small>`:''}</button>${late?`<button class="mv" data-mv="${t.id}">Heute</button>`:''}</div>`;
}
function viewToday(){
  const d=cd(),now=isNow(),list=tasksOn(d),open=list.filter(t=>!t.done).sort(byOpen),done=list.filter(t=>t.done).sort((a,b)=>(a.doneAt||0)-(b.doneAt||0));
  const n=list.length,k=done.length,past=d<todayISO();
  const late=now?allTasks().filter(t=>!t.done&&t.d<d).sort((a,b)=>b.d.localeCompare(a.d)||byOpen(a,b)):[];
  const qd=qDone===null?past:qDone;
  const msg=!n?(past?'Für diesen Tag ist noch nichts eingetragen.':'Noch nichts geplant.'):k===n?'Alles geschafft':`${n-k} ${n-k===1?'Aufgabe':'Aufgaben'} offen`;
  return dayNav()+`<section class="panel"><div class="hero">${ring(k,n)}<div class="t"><b>${n?`${k} von ${n} erledigt`:'Leerer Tag'}</b><span>${msg}</span></div></div></section>
  <section class="panel"><form class="qa" id="qa" autocomplete="off"><input id="qaIn" maxlength="120" placeholder="${past?'Erledigte Aufgabe nachtragen …':now?'Neue Aufgabe für heute …':'Neue Aufgabe für '+esc(relDate(d).toLowerCase())+' …'}" enterkeyhint="done"><button type="button" class="tg${qd?' on':''}" data-qd="1" aria-label="Als erledigt eintragen" aria-pressed="${qd}"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg></button><button class="go" type="submit" aria-label="Hinzufügen">+</button></form>
  <div class="qh">${qd?'Neue Aufgaben werden direkt als erledigt eingetragen.':'Neue Aufgaben werden als offen eingetragen.'} Das Häkchen schaltet um.</div></section>
  ${late.length?`<section class="panel late"><div class="pl"><span>Noch offen aus früheren Tagen</span><b>${late.length}</b></div>${late.slice(0,6).map(t=>row(t,true)).join('')}${late.length>6?`<div class="sub" style="padding-top:8px">und ${late.length-6} weitere</div>`:''}<button class="btn sec w" data-mvall="1" style="margin-top:12px">Alle auf heute verschieben</button></section>`:''}
  ${open.length?`<section class="panel"><div class="pl"><span>Offen</span><b>${open.length}</b></div>${open.map(t=>row(t)).join('')}</section>`:n?'':`<section class="panel"><div class="empty">${past?'Trage oben ein, was du an diesem Tag erledigt hast.':'Tippe oben eine Aufgabe ein oder auf das Plus für mehr Optionen.'}</div></section>`}
  ${done.length?`<section class="panel"><button class="fold" data-fold="1"><span style="font:700 19px var(--serif);color:var(--ink)">Erledigt</span><span>${done.length} ${showDone?'ausblenden':'anzeigen'}</span></button>${showDone?done.map(t=>row(t)).join(''):''}</section>`:''}`;
}

/* ---- Woche ---- */
const weekStart=off=>{const t=parseISO(todayISO()),w=(t.getDay()+6)%7;t.setDate(t.getDate()-w+off*7);return toISO(t)};
function viewWeek(){
  const s=weekStart(weekOff),days=Array.from({length:7},(_,i)=>addDays(s,i)),t=todayISO();
  const stat=days.map(d=>{const l=tasksOn(d);return {d,n:l.length,k:l.filter(x=>x.done).length}});
  const N=stat.reduce((a,x)=>a+x.n,0),K=stat.reduce((a,x)=>a+x.k,0);
  return `<div class="daynav"><button data-wk="-1" aria-label="Vorherige Woche">‹</button><button class="cur" data-wk="0"><b>${weekOff===0?'Diese Woche':weekOff===-1?'Letzte Woche':weekOff===1?'Nächste Woche':short(s)+' – '+short(days[6])}</b><small>${short(s)} – ${short(days[6])}</small></button><button data-wk="1" aria-label="Nächste Woche">›</button></div>
  <section class="panel"><div class="hero">${ring(K,N)}<div class="t"><b>${K} von ${N} erledigt</b><span>${N?'in dieser Woche':'Noch nichts geplant'}</span></div></div></section>
  <section class="panel week"><div class="pl"><span>Tage</span><b>Antippen zum Öffnen</b></div>${stat.map(x=>`<button class="d${x.d===t?' now':''}" data-day="${x.d}"><b>${DAYS_S[parseISO(x.d).getDay()]}<small>${short(x.d)}</small></b><div class="pb"><u style="width:${x.n?Math.round(x.k/x.n*100):0}%"></u></div><em>${x.n?`${x.k}/${x.n}`:'–'}</em></button>`).join('')}</section>`;
}

/* ---- Statistik ---- */
function dayStat(d){const l=tasksOn(d);return {d,n:l.length,k:l.filter(x=>x.done).length}}
function streak(){let n=0,d=todayISO();if(!dayStat(d).k)d=addDays(d,-1);while(dayStat(d).k>0){n++;d=addDays(d,-1)}return n}
function viewStats(){
  const t=todayISO(),days=Array.from({length:range},(_,i)=>dayStat(addDays(t,i-range+1)));
  const N=days.reduce((a,x)=>a+x.n,0),K=days.reduce((a,x)=>a+x.k,0),max=Math.max(3,...days.map(x=>x.n));
  const W=320,H=150,L=22,B=20,bw=(W-L)/range;
  const bars=days.map((x,i)=>{const h=(H-B-8),th=x.n/max*h,dh=x.k/max*h,xx=L+i*bw+bw*.16,w=bw*.68;
    return `<rect x="${xx}" y="${H-B-th}" width="${w}" height="${th}" rx="3" fill="#dbe7de"/><rect x="${xx}" y="${H-B-dh}" width="${w}" height="${dh}" rx="3" fill="var(--acc)"/>${(range===14||i%5===0)?`<text x="${xx+w/2}" y="${H-5}" text-anchor="middle">${parseISO(x.d).getDate()}</text>`:''}`}).join('');
  const grid=[0,.5,1].map(f=>`<line class="grid" x1="${L}" x2="${W}" y1="${H-B-f*(H-B-8)}" y2="${H-B-f*(H-B-8)}"/><text x="${L-5}" y="${H-B-f*(H-B-8)+3}" text-anchor="end">${Math.round(max*f)}</text>`).join('');
  const inR=allTasks().filter(x=>x.d>=days[0].d&&x.d<=t&&x.done),by={};
  inR.forEach(x=>{const c=catOf(x.cat),k=c?c.id:'';by[k]=(by[k]||0)+1});
  const catRows=Object.entries(by).sort((a,b)=>b[1]-a[1]),cm=Math.max(1,...Object.values(by));
  const open=allTasks().filter(x=>!x.done&&x.d<t).length;
  return `<div class="chips"><button class="chip${range===14?' on':''}" data-range="14">14 Tage</button><button class="chip${range===30?' on':''}" data-range="30">30 Tage</button></div>
  <div class="kpis"><div><b>${K}</b><small>erledigt</small></div><div><b>${N?Math.round(K/N*100):0}%</b><small>Quote</small></div><div><b>${streak()}</b><small>${streak()===1?'Tag':'Tage'} in Folge</small></div></div>
  <section class="panel"><div class="pl"><span>Pro Tag</span><b>grün = erledigt</b></div><svg class="ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="Erledigte und geplante Aufgaben pro Tag">${grid}${bars}</svg></section>
  <section class="panel"><div class="pl"><span>Nach Kategorie</span><b>${K} erledigt</b></div>${catRows.length?catRows.map(([id,n])=>{const c=catOf(id);return `<div class="hb"><span>${c?esc(c.name):'Ohne Kategorie'}</span><div class="pb"><u style="width:${n/cm*100}%;background:${c?c.color:'#6b7a70'}"></u></div><em>${n}</em></div>`}).join(''):'<div class="empty">Noch nichts erledigt in diesem Zeitraum.</div>'}</section>
  <section class="panel"><div class="pl"><span>Offen aus früheren Tagen</span><b>${open}</b></div><div class="sub">${open?'Diese Aufgaben kannst du in der Tagesansicht auf heute verschieben oder abhaken.':'Nichts liegen geblieben.'}</div></section>`;
}

/* ---- Mehr ---- */
function viewMore(){
  return `<section class="panel"><div class="pl"><span>Konto</span></div><div class="acct" id="acct"></div></section>
  <section class="panel"><div class="pl"><span>Kategorien</span><b>${cats().length}</b></div>${cats().map(c=>`<div class="row"><span class="dot" style="background:${c.color}"></span><div class="m"><b>${esc(c.name)}</b></div><button class="x" data-cat="${c.id}">Bearbeiten</button></div>`).join('')||'<div class="empty">Noch keine Kategorien.</div>'}<button class="btn sec w" data-cat="new" style="margin-top:12px">Kategorie hinzufügen</button></section>
  <section class="panel"><div class="pl"><span>Wiederholungen</span><b>${recs().length}</b></div>${recs().map(r=>`<div class="row"><div class="m"><b>${esc(r.title)}</b><small>${esc(RULES[r.rule]||'')}</small></div><button class="x" data-rdel="${r.id}">Beenden</button></div>`).join('')||'<div class="sub">Lege beim Hinzufügen einer Aufgabe eine Wiederholung fest, z. B. täglich oder jede Woche. Bereits erzeugte Aufgaben bleiben erhalten.</div>'}</section>
  <section class="panel"><div class="pl"><span>Daten</span></div><button class="btn sec w" data-act="export">Backup als Datei sichern</button><div class="sub" style="margin-top:10px">Deine Aufgaben liegen nur bei dir (Gerät und dein Firebase-Konto).</div></section>`;
}
function catSheet(id){
  const c=id==='new'?null:cats().find(x=>x.id===id);let col=c?c.color:COLORS[cats().length%COLORS.length];
  openSheet(`<h3>${c?'Kategorie bearbeiten':'Neue Kategorie'}</h3><div class="lab">Name</div><input id="cgN" maxlength="24" value="${esc(c?c.name:'')}" placeholder="z. B. Lernen"><div class="lab">Farbe</div><div class="colors" id="cgC">${COLORS.map(x=>`<button data-col="${x}" class="${x===col?'on':''}" style="background:${x}" aria-label="Farbe ${x}"></button>`).join('')}</div><button class="btn w" id="cgS" style="margin-top:18px">Speichern</button>${c?'<button class="btn danger w" id="cgD" style="margin-top:10px">Löschen</button>':''}`);
  $('#cgC').onclick=e=>{const b=e.target.closest('[data-col]');if(!b)return;col=b.dataset.col;$$('#cgC button').forEach(x=>x.classList.toggle('on',x===b))};
  $('#cgS').onclick=()=>{const name=$('#cgN').value.trim();if(!name){toast('Bitte einen Namen eingeben');return}const cid=c?c.id:'c_'+uid();ST.set('cats/'+cid,{id:cid,name,color:col,order:c?(c.order||0):cats().length});closeSheet()};
  if(c)$('#cgD').onclick=()=>{allTasks().filter(t=>t.cat===c.id).forEach(t=>putTask({...t,cat:''}));ST.del('cats/'+c.id);closeSheet()};
}
function exportData(){
  const blob=new Blob([JSON.stringify({app:'tasktrack',exported:new Date().toISOString(),data:D()},null,1)],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`tasktrack-backup-${todayISO()}.json`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
function renderAcct(){
  const el=$('#acct');if(!el)return;
  if(Cloud.user){el.innerHTML=`<span>Angemeldet als <b>${esc(Cloud.user.email||'')}</b></span><button class="btn sec" id="lo" style="padding:9px 16px">Abmelden</button>`;$('#lo').onclick=async()=>{await Cloud.logout();CloudUI.setLocal(false);location.reload()}}
  else{el.innerHTML=`<span>Ohne Konto – Daten nur auf diesem Gerät.</span><button class="btn sec" id="li" style="padding:9px 16px">Anmelden</button>`;$('#li').onclick=()=>{CloudUI.setLocal(false);location.reload()}}
}

/* ---- Rahmen ---- */
const TABS=[['today','Heute',viewToday,'Heute'],['week','Woche',viewWeek,'Woche'],['stats','Statistik',viewStats,'Statistik'],['more','Mehr',viewMore,'Mehr']];
function paint(){
  $('#nav').innerHTML=TABS.map(([k,l])=>`<button data-v="${k}" class="${k===view?'on':''}">${l}</button>`).join('');
  const t=TABS.find(x=>x[0]===view);$('#ttl').textContent=t[3];
  $('#sub').textContent=view==='today'?`${DAYS_L[parseISO(cd()).getDay()]}, ${fmtDate(cd())}`:view==='stats'?`Letzte ${range} Tage`:'';
  $('#main').innerHTML=t[2]();
  $('#fab').style.display=(view==='today'||view==='week')?'flex':'none';
  renderAcct();
}
let rt=null;
function render(){
  clearTimeout(rt);rt=setTimeout(()=>{
    if($('#sheet').classList.contains('on')||(document.activeElement&&/INPUT|TEXTAREA/.test(document.activeElement.tagName)&&$('#main').contains(document.activeElement)))return;
    paint();
  },30);
}
$('#nav').onclick=e=>{const b=e.target.closest('[data-v]');if(b){view=b.dataset.v;paint();scrollTo(0,0)}};
$('#fab').onclick=()=>taskSheet(null);
$('#main').addEventListener('submit',e=>{
  e.preventDefault();if(e.target.id!=='qa')return;
  const inp=$('#qaIn');if(addQuick(inp.value)){paint();const n=$('#qaIn');if(n)n.focus()}
});
$('#main').addEventListener('click',e=>{
  const g=a=>e.target.closest(a);let x;
  if(x=g('[data-dn]')){const v=x.dataset.dn;if(v==='today')return setDay(null);
    if(v==='pick'){openSheet(`<h3>Tag wählen</h3><input type="date" id="dnD" value="${cd()}" style="margin-top:12px"><button class="btn w" id="dnOk" style="margin-top:16px">Anzeigen</button>`);$('#dnOk').onclick=()=>{const q=$('#dnD').value;if(!q)return;closeSheet();setDay(q)};return}
    return setDay(addDays(cd(),+v))}
  if(x=g('[data-tg]'))return toggleTask(x.dataset.tg);
  if(x=g('[data-ed]')){const t=allTasks().find(y=>y.id===x.dataset.ed);if(t)taskSheet(t);return}
  if(x=g('[data-mv]')){const t=allTasks().find(y=>y.id===x.dataset.mv);if(t){putTask({...t,d:todayISO()});toast('Auf heute verschoben')}return}
  if(g('[data-mvall]')){allTasks().filter(t=>!t.done&&t.d<todayISO()).forEach(t=>putTask({...t,d:todayISO()}));return toast('Alles auf heute verschoben')}
  if(g('[data-fold]')){showDone=!showDone;return paint()}
  if(g('[data-qd]')){const d=cd();qDone=!(qDone===null?d<todayISO():qDone);const v=($('#qaIn')||{}).value||'';paint();if($('#qaIn')){$('#qaIn').value=v;$('#qaIn').focus()}return}
  if(x=g('[data-wk]')){weekOff=x.dataset.wk==='0'?0:weekOff+ +x.dataset.wk;return paint()}
  if(x=g('[data-day]')){view='today';setDay(x.dataset.day);scrollTo(0,0);return}
  if(x=g('[data-range]')){range=+x.dataset.range;return paint()}
  if(x=g('[data-cat]'))return catSheet(x.dataset.cat);
  if(x=g('[data-rdel]')){ST.del('rec/'+x.dataset.rdel);return toast('Wiederholung beendet')}
  if(x=g('[data-act]')){if(x.dataset.act==='export')exportData()}
});
/* Start */
ST=makeStore('tasktrack',render);ST.local();paint();
(async()=>{
  try{mode=await CloudUI.gate({name:'TaskTrack',mark:'<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M14 22l7 7 12-14"/><path d="M14 44l7 7 12-14" opacity=".6"/><path d="M42 24h10M42 46h10"/></svg>',local:true})}catch(e){console.error(e)}
  try{if(mode==='user')await ST.connect(Cloud.uid);else ST.local()}catch(e){console.error(e);toast('Cloud gerade nicht erreichbar – lokal weiter')}
  seed();ensureRecurring();paint();
  setInterval(()=>{ensureRecurring();render()},60000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){ensureRecurring();render()}});
  if('serviceWorker' in navigator&&/^https?:/.test(location.protocol))navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
