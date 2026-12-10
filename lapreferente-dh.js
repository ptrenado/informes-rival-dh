(async function(ADMIN){
  /* Favorito «Cargar LaPreferente DH». Se ejecuta en www.lapreferente.com (cualquier página).
     Lee la plantilla de los 16 equipos de División de Honor Juvenil Grupo 7 (temporada 2026/2027) y de cada jugador:
     nombre completo, posición, posición específica, fecha de nacimiento, lugar, altura y equipo de procedencia.
     Datos NO oficiales: la web los usa solo para rellenar huecos y los marca con (LP). */
  var TEAMS=[
    ['Valencia C.F.',5116],['Villarreal C.F.',5120],['Elche C.F.',5119],['C.D. Castellón',5115],['R.C.D. Mallorca',3145],
    ['Real Murcia C.F.',5111],['C.D. San Francisco',5066],['Murcia Promises C.F.',25098],['Patacona C.F.',26555],['C.D. Roda',7568],
    ['Torrent C.F.',15878],['Penya Arrabal',9845],['UCAM C.F.',5110],['Kelme C.F.',11055],['F.C. Cartagena',8760],['Levante U.D.',5112]
  ];
  var TEMP='20262027', CONC=3, PAUSA=200;
  var sleep=function(ms){return new Promise(function(r){setTimeout(r,ms)})};
  var clean=function(s){return String(s==null?'':s).replace(/ /g,' ').replace(/\s+/g,' ').trim()};
  var get=async function(path){
    for(var k=0;k<4;k++){
      try{
        var r=await fetch(path,{credentials:'include'});
        if(r.status===429||r.status>=500){await sleep(2500*(k+1));continue}
        if(!r.ok) throw new Error('HTTP '+r.status);
        return new DOMParser().parseFromString(new TextDecoder('iso-8859-1').decode(await r.arrayBuffer()),'text/html');
      }catch(e){ if(k===3) throw e; await sleep(1200) }
    }
  };
  var field=function(txt,label,next){
    var re=new RegExp(label+':\\s*(.*?)\\s*(?:'+next+')'); var m=re.exec(txt); return m?clean(m[1]):'';
  };
  var parsePlayer=function(d){
    var txt=clean((d.querySelector('body')||d).textContent);
    var i=txt.indexOf('CLUB AL QUE PERTENECE'); if(i<0) return {};
    txt=txt.slice(i,i+900);
    var o={}, f=field(txt,'FECHA DE NACIMIENTO','EDAD:|ALTURA:|EQUIPO DE PROCEDENCIA:|OTRAS OBSERVACIONES:|$');
    var m=/(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(f); o.nac=m?('0'+m[1]).slice(-2)+'/'+('0'+m[2]).slice(-2)+'/'+m[3]:''; o.by=m?+m[3]:'';
    o.pos=field(txt,'POSICI.N','POSICI.N ESPEC.FICA:|LUGAR DE NACIMIENTO:|FECHA DE NACIMIENTO:');
    o.pe=field(txt,'POSICI.N ESPEC.FICA','LUGAR DE NACIMIENTO:|FECHA DE NACIMIENTO:|EDAD:');
    o.lug=field(txt,'LUGAR DE NACIMIENTO','FECHA DE NACIMIENTO:|EDAD:|ALTURA:');
    var h=/ALTURA:\s*(\d{2,3})/.exec(txt); o.cm=h?h[1]:'';
    o.ant=field(txt,'EQUIPO DE PROCEDENCIA','OTRAS OBSERVACIONES:|$');
    return o;
  };
  if(window.__LP_TEST) return {parsePlayer:parsePlayer,TEAMS:TEAMS};

  var box=document.createElement('div');
  box.style.cssText='position:fixed;right:12px;top:12px;z-index:2147483647;background:#0b1233;color:#fff;padding:12px 14px;border-radius:12px;font:600 14px system-ui;max-width:380px;box-shadow:0 8px 30px rgba(0,0,0,.5)';
  document.body.appendChild(box);
  var say=function(t){box.textContent=t};
  var AO=new URL(ADMIN).origin, ready=false, win=null;
  window.addEventListener('message',function(ev){ if(ev.origin!==AO) return; if(ev.data&&ev.data.ffcvReady) ready=true });
  try{ win=window.open(ADMIN,'dh_admin') }catch(e){}
  say('Abriendo la página de administración…');
  for(var w=0;w<30&&!ready&&win;w++){ try{win.postMessage({ffcvPing:1},AO)}catch(e){} await sleep(500) }

  var pack={lpDh:1,at:new Date().toISOString(),teams:[],fallos:[]};
  window.__lpPack=pack;
  for(var t=0;t<TEAMS.length;t++){
    var T={name:TEAMS[t][0],id:TEAMS[t][1],pl:[]};
    say('Plantilla '+(t+1)+'/'+TEAMS.length+': '+T.name+'…');
    var list=[];
    try{
      var dp=await get('/index.php?IDequipo='+T.id+'&temp_equipo='+TEMP), seen={};
      Array.prototype.forEach.call(dp.querySelectorAll('tr'),function(tr){
        var a=tr.querySelector('a[href]'); if(!a||tr.children.length<9) return;
        var href=a.getAttribute('href')||''; if(!/(^|\/)J\d+C\d+\//.test(href)||seen[href]) return; seen[href]=1;
        var td=Array.prototype.map.call(tr.children,function(c){return c.textContent||''});
        var parts=td[2].split('\n').map(clean).filter(Boolean);
        var ed=clean(td[5]);
        list.push({h:href.replace(/^\//,''),apodo:parts[0]||clean(a.textContent),n:parts[1]||parts[0]||clean(a.textContent),dem:clean(td[3]),d:/^\d{1,2}$/.test(clean(td[1]))?clean(td[1]):'',ed:/^\d{2}$/.test(ed)?ed:''});
      });
    }catch(e){ pack.fallos.push(T.name+': plantilla ('+(e.message||e)+')'); pack.teams.push(T); continue }
    var idx=0, done=0;
    var worker=async function(){
      while(idx<list.length){
        var it=list[idx++];
        try{
          var o=parsePlayer(await get('/'+it.h)); await sleep(PAUSA);
          T.pl.push(Object.assign({u:it.h.split('/').pop().replace(/\.html$/,''),ap:it.apodo,n:it.n,dem:it.dem,d:it.d},it.ed?{a:+it.ed}:{},o));
        }catch(e){ pack.fallos.push(T.name+' · '+it.n+' ('+(e.message||e)+')') }
        done++; say('Plantilla '+(t+1)+'/'+TEAMS.length+': '+T.name+' · '+done+'/'+list.length);
      }
    };
    var ws=[]; for(var c=0;c<CONC;c++) ws.push(worker()); await Promise.all(ws);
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
  var nP=0,nY=0; pack.teams.forEach(function(t){nP+=t.pl.length;t.pl.forEach(function(p){if(p.by)nY++})});
  box.textContent='';
  var h=document.createElement('div'); h.textContent=(sent?'✔ Enviado. ':'No se pudo enviar. ')+nP+' jugadores, '+nY+' con año de nacimiento.'+(pack.fallos.length?' Fallos: '+pack.fallos.length+'.':''); box.appendChild(h);
  var b=document.createElement('button'); b.textContent='Cerrar'; b.style.cssText='margin:8px 8px 0 0;padding:6px 10px;border-radius:8px;border:0;font-weight:700';
  b.onclick=function(){box.remove()}; box.appendChild(b);
  if(!sent){ var b2=document.createElement('button'); b2.textContent='Reintentar envío'; b2.style.cssText='margin-top:8px;padding:6px 10px;border-radius:8px;border:0;font-weight:700'; b2.onclick=async function(){ h.textContent='Enviando…'; var ok=await send(); h.textContent=ok?'✔ Enviado.':'No se pudo enviar.' }; box.appendChild(b2) }
})
