(async function(ADMIN){
  /* Favorito «Cargar BeSoccer DH». Se ejecuta en es.besoccer.com (cualquier página).
     Lee las plantillas de los 16 equipos de División de Honor Juvenil Grupo 7 y, de cada jugador, su foto,
     fecha de nacimiento (edad), altura, pie, valor, ELO, equipo anterior y trayectoria.
     Lo envía a la página de administración de la web del Juvenil A, que lo guarda como datos BeSoccer de cada equipo. */
  var TEAMS=[
    ['Valencia C.F.','valencia-cf-juvenil'],['Villarreal C.F.','villarreal-cf-juvenil'],['Elche C.F.','elche-cf-juvenil'],
    ['C.D. Castellón','cd-castellon-juvenil'],['R.C.D. Mallorca','rcd-mallorca-juvenil'],['Real Murcia C.F.','real-murcia-juvenil'],
    ['C.D. San Francisco','cd-san-francisco-juvenil'],['Murcia Promises C.F.','academia-grana-juvenil'],['Patacona C.F.','patacona-cf-juvenil'],
    ['C.D. Roda','cd-roda-juvenil'],['Torrent C.F.','torrent-club-de-futbol-a-juvenil'],['Penya Arrabal','ad-penya-arrabal-juvenil'],
    ['UCAM C.F.','ucam-murcia-cf-juvenil'],['Kelme C.F.','kelme-juvenil'],['F.C. Cartagena','cartagena-fc-juveniles'],['Levante U.D.','levante-juvenil']
  ];
  var CONC=3, PAUSA=150;
  var sleep=function(ms){return new Promise(function(r){setTimeout(r,ms)})};
  var clean=function(s){return String(s==null?'':s).replace(/ /g,' ').replace(/\s+/g,' ').trim()};
  var get=async function(path){
    for(var k=0;k<4;k++){
      try{
        var r=await fetch(path,{credentials:'include'});
        if(r.status===429||r.status>=500){await sleep(2500*(k+1));continue}
        if(!r.ok) throw new Error('HTTP '+r.status);
        return new DOMParser().parseFromString(await r.text(),'text/html');
      }catch(e){ if(k===3) throw e; await sleep(1200) }
    }
  };
  var ldPerson=function(d){
    var s=d.querySelectorAll('script[type="application/ld+json"]');
    for(var i=0;i<s.length;i++){ try{ var j=JSON.parse(s[i].textContent); if(j&&j['@type']==='Person'&&(j.birthDate||j.height||j.nationality)) return j }catch(e){} }
    return null;
  };
  var ageOf=function(iso){
    var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(iso||''); if(!m) return '';
    var n=new Date(), a=n.getFullYear()-(+m[1]);
    if(n.getMonth()+1<+m[2]||(n.getMonth()+1===+m[2]&&n.getDate()<+m[3])) a--;
    return a>0&&a<60?a:'';
  };
  var rowVal=function(d,label){
    var rows=d.querySelectorAll('.table-row');
    for(var i=0;i<rows.length;i++){ var c=rows[i].children; if(c.length>=2&&clean(c[0].textContent)===label) return clean(c[1].textContent) }
    return '';
  };
  var parsePlayer=function(d){
    var o={}, p=ldPerson(d)||{};
    var bd=p.birthDate||''; o.a=ageOf(bd);
    var bm=/^(\d{4})-(\d{2})-(\d{2})/.exec(bd); var fecha=bm?bm[3]+'/'+bm[2]+'/'+bm[1]:'';
    var lugar=[p.birthPlace&&p.birthPlace.name,p.nationality&&p.nationality.name].filter(Boolean).join(', ');
    o.nac=fecha?fecha+(lugar?' ('+lugar+')':''):lugar;
    o.cm=p.height&&p.height.value?String(p.height.value):'';
    var pie=rowVal(d,'Pie preferido'); o.pie=/izq/i.test(pie)?'Izquierdo':/der/i.test(pie)?'Derecho':/ambi/i.test(pie)?'Ambidiestro':'';
    var ant=d.querySelector('[data-cy="prevTeam"]'); o.ant=ant?clean(ant.textContent):'';
    /* valor de mercado y ELO */
    var st=d.querySelectorAll('.stat'); o.val=''; o.elo='';
    for(var i=0;i<st.length;i++){
      var big=st[i].querySelector('.big-row'), sm=st[i].querySelectorAll('.small-row');
      var u=sm.length?clean(sm[0].textContent):'';
      if(/^[KM]\.?€$/i.test(u)&&big){ o.val=clean(big.textContent).replace(',','.')+u.charAt(0).toUpperCase(); var rr=st[i].querySelector('.round-row span'); if(rr) o.elo=clean(rr.textContent) }
    }
    if(!o.val){ var dbx=d.querySelector('.data-box'); if(dbx){ var nu=dbx.querySelector('.number'), inf=dbx.querySelector('.info'); if(nu&&inf&&/[KM]/i.test(inf.textContent)) o.val=clean(nu.textContent).replace(',','.')+clean(inf.textContent).charAt(0).toUpperCase() } }
    /* posición: «POR posición» */
    o.pos=''; var big2=d.querySelectorAll('.big-row,.stat,.table-row');
    var txt=clean((d.querySelector('main')||d.body).textContent), pm=/\b([A-ZÁÉÍÓÚ]{2,3})\s+posición/.exec(txt); if(pm) o.pos=pm[1];
    o.ph=''; if(p.image&&!/nofoto/i.test(p.image)){ var im=/players\/[a-z]+\/(\d+)\./.exec(p.image); o.ph=im?im[1]:'' }
    return o;
  };
  var parseTray=function(d){
    var out=[], rows=d.querySelectorAll('tr.parent_row');
    for(var i=0;i<rows.length;i++){
      var td=rows[i].querySelectorAll('td'); if(td.length<3) continue;
      var club=clean(td[0].textContent).replace(/,/g,' ').replace(/:/g,' '), temp=clean(td[1].textContent).replace(/^20(\d\d)\/(\d\d)$/,'$1/$2'), pj=clean(td[2].textContent);
      if(!club) continue;
      out.push(club+(temp?' '+temp:'')+':'+(pj||'0'));
    }
    return out.slice(0,14).join(',');
  };
  if(window.__BS_TEST) return {parsePlayer:parsePlayer,parseTray:parseTray,TEAMS:TEAMS};

  var box=document.createElement('div');
  box.style.cssText='position:fixed;right:12px;top:12px;z-index:2147483647;background:#0b1233;color:#fff;padding:12px 14px;border-radius:12px;font:600 14px system-ui;max-width:380px;box-shadow:0 8px 30px rgba(0,0,0,.5)';
  document.body.appendChild(box);
  var say=function(t){box.textContent=t};
  var AO=new URL(ADMIN).origin, ready=false, win=null;
  window.addEventListener('message',function(ev){ if(ev.origin!==AO) return; if(ev.data&&ev.data.ffcvReady) ready=true });
  try{ win=window.open(ADMIN,'dh_admin') }catch(e){}
  say('Abriendo la página de administración…');
  for(var w=0;w<30&&!ready&&win;w++){ try{win.postMessage({ffcvPing:1},AO)}catch(e){} await sleep(500) }

  var pack={bsDh:1,at:new Date().toISOString(),teams:[],fallos:[]};
  window.__bsPack=pack;
  for(var t=0;t<TEAMS.length;t++){
    var T={name:TEAMS[t][0],slug:TEAMS[t][1],pl:[]};
    say('Plantilla '+(t+1)+'/'+TEAMS.length+': '+T.name+'…');
    var list=[];
    try{
      var dp=await get('/equipo/plantilla/'+T.slug), seen={};
      Array.prototype.forEach.call(dp.querySelectorAll('tr.row-body'),function(r){
        var a=r.querySelector('td.name a[href*="/jugador/"]'); if(!a) return;
        var href=a.getAttribute('href'), u=href.split('/').pop(); if(seen[u]) return; seen[u]=1;
        var nb=r.querySelector('td.number-box'), d0=nb?clean(nb.textContent):'';
        list.push({u:u,d:d0,n:clean(a.textContent)});
      });
    }catch(e){ pack.fallos.push(T.name+': plantilla ('+(e.message||e)+')'); pack.teams.push(T); continue }
    var idx=0, done=0;
    var worker=async function(){
      while(idx<list.length){
        var it=list[idx++];
        try{
          var o=parsePlayer(await get('/jugador/'+it.u)); await sleep(PAUSA);
          try{ o.cl=parseTray(await get('/jugador/trayectoria/'+it.u)) }catch(e2){ o.cl='' }
          await sleep(PAUSA);
          T.pl.push(Object.assign({u:it.u,d:it.d,n:it.n},o));
        }catch(e){ pack.fallos.push(T.name+' · '+it.n+' ('+(e.message||e)+')') }
        done++; say('Plantilla '+(t+1)+'/'+TEAMS.length+': '+T.name+' · '+done+'/'+list.length);
      }
    };
    var ws=[]; for(var c=0;c<CONC;c++) ws.push(worker()); await Promise.all(ws);
    T.pl.sort(function(a,b){return (+a.d||999)-(+b.d||999)});
    pack.teams.push(T);
  }

  var send=async function(){
    ready=false;
    try{ win=window.open(ADMIN,'dh_admin') }catch(e){}
    for(var w3=0;w3<40&&!ready&&win;w3++){ try{win.postMessage({ffcvPing:1},AO)}catch(e){} await sleep(500) }
    if(win&&ready){ try{win.postMessage(pack,AO);return true}catch(e){} }
    return false;
  };
  say('Enviando a la página de administración…');
  var sent=await send();
  var nP=0,nF=0; pack.teams.forEach(function(t){nP+=t.pl.length;t.pl.forEach(function(p){if(p.ph)nF++})});
  box.textContent='';
  var h=document.createElement('div'); h.textContent=(sent?'✔ Enviado. ':'No se pudo enviar. ')+nP+' jugadores, '+nF+' con foto.'+(pack.fallos.length?' Fallos: '+pack.fallos.length+'.':''); box.appendChild(h);
  var b=document.createElement('button'); b.textContent='Cerrar'; b.style.cssText='margin:8px 8px 0 0;padding:6px 10px;border-radius:8px;border:0;font-weight:700';
  b.onclick=function(){box.remove()}; box.appendChild(b);
  if(!sent){ var b2=document.createElement('button'); b2.textContent='Reintentar envío'; b2.style.cssText='margin-top:8px;padding:6px 10px;border-radius:8px;border:0;font-weight:700'; b2.onclick=async function(){ h.textContent=(await send())?'✔ Enviado.':'Sigue sin llegar: abre la administración y vuelve a intentarlo.' }; box.appendChild(b2) }
})
