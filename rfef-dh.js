(async function(ADMIN){
  /* Favorito «Cargar actas DH (RFEF)». Se ejecuta en marcadores.rfef.es (cualquier página).
     Se pulsa en el listado de una jornada de DH Juvenil Grupo 7: recorre todas las jornadas despacio (modo suave), lee las actas que falten
     y el calendario, y lo envía a la página de administración de la web del Juvenil A. */
  var CC='33836116', CG='33836123', TEMP='22', NJOR=30, PAUSA=8000;
  /* nombres de los equipos tal como los usa la web */
  var CANON=['Valencia C.F.','Villarreal C.F.','Elche C.F.','C.D. Castellón','R.C.D. Mallorca','Real Murcia C.F.','C.D. San Francisco','Murcia Promises C.F.','Patacona C.F.','C.D. Roda','Torrent C.F.','Penya Arrabal','UCAM C.F.','Kelme C.F.','F.C. Cartagena','Levante U.D.'];
  var flat=function(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()};
  var key=function(s){return flat(s).replace(/ /g,'').replace('clubdefutbol','cf').replace('universidadcatolicademurcia','').replace(/^sc(?=penya)/,'')};
  var canon=function(n){var k=key(n);for(var i=0;i<CANON.length;i++)if(key(CANON[i])===k)return CANON[i];return String(n||'').replace(/\s+/g,' ').trim()};
  var clean=function(s){return String(s||'').replace(/\u00a0/g,' ').replace(/\s+/g,' ').trim()};
  /* código numérico estable para cada árbitro (la RFEF no da código) */
  var refCode=function(n){var s=flat(n),h=0;for(var i=0;i<s.length;i++){h=(h*31+s.charCodeAt(i))%90000000}return 900000000+h};
  var dec=async function(r){var cs=(/charset=([\w-]+)/i.exec(r.headers.get('content-type')||'')||[])[1]||'iso-8859-15';try{return new TextDecoder(cs).decode(await r.arrayBuffer())}catch(e){return new TextDecoder('iso-8859-15').decode(await r.arrayBuffer())}};
  var dom=function(h){var d=new DOMParser().parseFromString(h,'text/html');d.querySelectorAll('script,style').forEach(function(e){e.remove()});return d};
  /* la RFEF devuelve vacío a las peticiones «fetch» de algunas páginas: se abren en un marco oculto, como una visita normal */
  var viaFrame=function(url,need){return new Promise(function(res){
    var f=document.createElement('iframe');f.style.cssText='position:fixed;width:20px;height:20px;left:-60px;top:-60px;opacity:0';
    var done=false,fin=function(h){if(done)return;done=true;clearInterval(iv);setTimeout(function(){f.remove()},50);res(h||'')};
    var iv=setInterval(function(){try{var d=f.contentDocument;if(d&&d.readyState==='complete'&&d.body&&(!need||d.body.innerHTML.indexOf(need)>=0||d.body.innerHTML.length>5000)&&d.location.href!=='about:blank'){fin(d.documentElement.outerHTML)}}catch(e){fin('')}},400);
    setTimeout(function(){try{fin(f.contentDocument.documentElement.outerHTML)}catch(e){fin('')}},25000);
    f.src=url;document.body.appendChild(f);
  })};
  var getHtml=async function(url,need){
    try{var r=await fetch(url,{cache:'no-cache'});if(r.status===200){var h=await dec(r);if(h.length>3000&&(!need||h.indexOf(need)>=0))return h}}catch(e){}
    return await viaFrame(url,need);
  };
  var sleep=function(ms){return new Promise(function(r){setTimeout(r,ms)})};
  var iso=function(s){var m=/(\d\d)-(\d\d)-(\d{4})/.exec(s||'');return m?m[3]+'-'+m[2]+'-'+m[1]:''};
  var minOf=function(s){var m=/(\d+)'(?:\+(\d+))?/.exec(s||'');return m?Number(m[1]):0};

  /* ---- listado de una jornada ---- */
  function parseJornada(d,jor){
    var out=[];
    Array.prototype.forEach.call(d.querySelectorAll('a[href*="NFG_LstComparativaEquipos"][href*="equipo1="]'),function(cmp){
      var tb=cmp.closest('table'); if(!tb) return;
      var h4=tb.querySelectorAll('td.td_widget h4'); if(h4.length<2) return;
      var href=cmp.getAttribute('href'), e1=(/equipo1=(\d+)/.exec(href)||[])[1], e2=(/equipo2=(\d+)/.exec(href)||[])[1];
      var act=tb.querySelector('a[href*="NFG_CmpPartido"]'), id=act?(/CodActa=(\d+)/.exec(act.getAttribute('href'))||[])[1]:null;
      var hs=Array.prototype.map.call(tb.querySelectorAll('span.horario'),function(x){return clean(x.textContent)});
      var t=clean(tb.textContent), ar=/rbitro:\s*(.+?)\s*$/.exec(t);
      var vd=tb.querySelector('div.col-sm-6.font_widgetL'),ven='';if(vd){var cn=vd.cloneNode(true);Array.prototype.forEach.call(cn.querySelectorAll('span'),function(x){x.remove()});ven=clean(cn.textContent)}
      out.push({jor:jor,ven:ven,L:Number(e1),V:Number(e2),local:canon(clean(h4[0].textContent)),visit:canon(clean(h4[h4.length-1].textContent)),
        acta:id,date:iso(hs[0]),time:/\d\d:\d\d/.test(hs[1]||'')?hs[1]:'',ref:ar?clean(ar[1]):'',susp:/Suspendido/i.test(t)});
    });
    return out;
  }

  /* ---- acta de un partido ---- */
  function parseActa(d,m,html){
    var txt=clean(d.body.textContent), names={}, nombres={};
    /* alineaciones: el primer bloque «Titulares/Suplentes» es el local, el segundo el visitante */
    var lin=[[],[]], bySide=[{},{}], side=-1, seen=0;
    Array.prototype.forEach.call(d.querySelectorAll('h5'),function(h){
      var lab=clean(h.textContent); if(lab!=='Titulares'&&lab!=='Suplentes') return;
      if(lab==='Titulares'){side=seen;seen++}
      if(side<0||side>1) return;
      var tbl=h.nextElementSibling; while(tbl&&tbl.tagName!=='TABLE') tbl=tbl.nextElementSibling; if(!tbl) return;
      Array.prototype.forEach.call(tbl.querySelectorAll('tr[onclick*="jugador="]'),function(tr){
        var cod=(/jugador=(\d+)/.exec(tr.getAttribute('onclick'))||[])[1], td=tr.querySelectorAll('td');
        var dor=clean(td[0]&&td[0].textContent), nm=clean(tr.querySelector('.list_jugadores')?tr.querySelector('.list_jugadores').textContent:td[td.length-1].textContent);
        if(!cod) return; nombres[cod]=nm; bySide[side][flat(nm)]=cod; bySide[side]['#'+dor]=cod;
        lin[side].push([cod,dor,lab==='Titulares'?'1':'0','','0'].join(':'));
      });
    });
    if((!lin[0].length||!lin[1].length)&&html){ /* plan B: leer el HTML como texto */
      lin=[[],[]];bySide=[{},{}];
      var marks=[],re0=/>\s*(Titulares|Suplentes)\s*</g,mm;while((mm=re0.exec(html)))marks.push({i:mm.index,t:mm[1]});
      var tcount=0;marks.forEach(function(k){if(k.t==='Titulares'){k.side=tcount;tcount++}else k.side=Math.max(0,tcount-1)});
      var re1=/jugador=(\d+)[^>]*>[\s\S]*?<td[^>]*>\s*(\d*)\s*<\/td>[\s\S]*?list_jugadores[^>]*>([^<]*)</g;
      while((mm=re1.exec(html))){var at=mm.index,mk=null;marks.forEach(function(k){if(k.i<at)mk=k});if(!mk||mk.side>1)continue;
        var cod=mm[1],dor=mm[2],nm=clean(mm[3].replace(/&[a-z]+;/g,' '));if(nombres[cod]&&bySide[mk.side][flat(nm)])continue;
        nombres[cod]=nm;bySide[mk.side][flat(nm)]=cod;bySide[mk.side]['#'+dor]=cod;lin[mk.side].push([cod,dor,mk.t==='Titulares'?'1':'0','','0'].join(':'))}
    }
    var who=function(nm,dor){var k=flat(nm);for(var s=0;s<2;s++){if(bySide[s][k])return [s,bySide[s][k]]}return null};
    /* goles (en el orden del acta) */
    var g=[[],[]], flags=[];
    var gh=Array.prototype.find.call(d.querySelectorAll('.number'),function(x){return clean(x.textContent)==='Goles'});
    if(gh){var gt=gh.parentElement.querySelector('table');
      if(gt)Array.prototype.forEach.call(gt.querySelectorAll('tr'),function(tr){
        var tds=tr.querySelectorAll('td'); if(tds.length<2) return;
        var a=tr.querySelector('a.lgol'), ti=(a&&a.getAttribute('title')||'')+' '+(tr.querySelector('i.fa-futbol')?tr.querySelector('i.fa-futbol').getAttribute('style'):'');
        var tipo=/propia|red/i.test(ti)?'102':(/penal|21,\s*114/i.test(ti)?'101':'100');
        var c2=Array.prototype.filter.call(tds,function(x){return /\(\d+'/.test(x.textContent)}).pop()||tds[tds.length-1], mn=minOf(c2.textContent), nm=clean(c2.textContent.replace(/\(\d+'(\+\d+)?\)/,'')), w=who(nm);
        if(!w){flags.push('Goleador sin identificar: '+nm);return}
        g[w[0]].push(mn+':'+w[1]+':'+tipo);
      })}
    var gl=0,gv=0;g[0].forEach(function(x){if(/:102$/.test(x))gv++;else gl++});g[1].forEach(function(x){if(/:102$/.test(x))gl++;else gv++});
    /* entrenadores */
    var co=[];Array.prototype.forEach.call(d.querySelectorAll('h5 strong'),function(s){if(/^Entrenador:?$/.test(clean(s.textContent))){var t=s.parentElement.querySelector('td[style*="padding-left"]');co.push(t?clean(t.textContent):'')}});
    /* cambios: bloques «Sustituciones» en orden local, visitante */
    var sb=[[],[]],si=0;
    Array.prototype.forEach.call(d.querySelectorAll('h4'),function(h){
      if(!/^Sustituciones/.test(clean(h.textContent))) return; var s=si++; if(s>1) return;
      var n=h.nextElementSibling;
      while(n&&n.tagName==='TABLE'){
        var trs=n.querySelectorAll('tr');
        if(trs.length>=2){var mn=minOf(trs[0].textContent);
          var pick=function(tr){var tds=tr.querySelectorAll('td'),dd=[];Array.prototype.forEach.call(tds,function(x){dd.push(clean(x.textContent))});var nm=dd.filter(function(x){return /,/.test(x)})[0]||'',dor=dd.filter(function(x){return /^\d+$/.test(x)})[0]||'';return bySide[s][flat(nm)]||bySide[s]['#'+dor]};
          var up=pick(trs[0]),dn=pick(trs[1]); if(up&&dn) sb[s].push(mn+':'+up+':'+dn); else flags.push('Cambio sin identificar ('+mn+"')");}
        n=n.nextElementSibling;
      }
    });
    /* tarjetas: tabla de dos columnas (local | visitante) tras «Tarjetas» */
    var tj=[[],[]];
    Array.prototype.forEach.call(d.querySelectorAll('h4'),function(h){
      if(clean(h.textContent)!=='Tarjetas') return;
      var cont=h.parentElement, cols=[];
      var t0=h.nextElementSibling; while(t0&&t0.tagName!=='TABLE') t0=t0.nextElementSibling;
      if(t0){cols.push(t0); var tdp=h.closest('td'), nx=tdp&&tdp.nextElementSibling; if(nx){var t1=nx.querySelector('table'); if(t1) cols.push(t1)}}
      cols.forEach(function(tb,s){
        var rows=Array.prototype.map.call(tb.querySelectorAll('tr'),function(tr){var im=tr.querySelector('img'),src=im?im.getAttribute('src'):'',nm=clean(tr.textContent.replace(/\(\d+'(\+\d+)?\)/,''));return {src:src,mn:minOf(tr.textContent),nm:nm}});
        rows.forEach(function(r){
          var cod=bySide[s][flat(r.nm)]; if(!cod){var w=who(r.nm);if(w)cod=w[1]} if(!cod){if(r.nm)flags.push('Tarjeta sin jugador (técnico?): '+r.nm);return}
          var am=/amar/i.test(r.src), ro=/roj/i.test(r.src);
          if(am&&ro) tj[s].push(r.mn+':'+cod+':100:1'); else if(ro) tj[s].push(r.mn+':'+cod+':101:0'); else tj[s].push(r.mn+':'+cod+':100:0');
        });
      });
    });
    /* árbitros */
    var arb=[],arbN={};
    Array.prototype.forEach.call(d.querySelectorAll('h5'),function(h){var s=h.querySelector('strong');if(!s)return;var lab=clean(s.textContent);if(!/^.rbitro/.test(lab))return;var hc=h.cloneNode(true);hc.querySelectorAll('strong').forEach(function(x){x.remove()});var nm=clean(hc.textContent);if(!nm)return;var c=refCode(nm);arbN[c]=nm;arb.push(c+':'+(/Asistente/i.test(lab)?'A':'P'))});
    var est=/Estadio:\s*(.+?)\s+Ciudad:/.exec(txt);
    return {acta:{L:m.L,V:m.V,a:arb,c:Number(m.acta),cm:est?est[1]:'',co0:co[0]||'',co1:co[1]||'',d:m.date,e:['',''],g0:g[0],g1:g[1],gl:gl,gv:gv,h:m.time,j:m.jor,l:lin,ot:0,s0:sb[0],s1:sb[1],t0:tj[0],t1:tj[1]},nombres:nombres,arbitros:arbN,flags:flags};
  }
  if(window.__RFEF_TEST) return {parseJornada:parseJornada,parseActa:parseActa};

  var box=document.createElement('div');box.style.cssText='position:fixed;right:12px;top:12px;z-index:2147483647;background:#0b1233;color:#fff;padding:12px 14px;border-radius:12px;font:600 14px system-ui;max-width:360px;box-shadow:0 8px 30px rgba(0,0,0,.5)';document.body.appendChild(box);
  var say=function(t){box.textContent=t};
  var AO=new URL(ADMIN).origin,ready=false,win=null,want=null;
  window.addEventListener('message',function(ev){if(ev.origin!==AO)return;if(ev.data&&ev.data.ffcvReady)ready=true;if(ev.data&&ev.data.dhWant)want=ev.data.dhWant});
  try{win=window.open(ADMIN,'dh_admin')}catch(e){}
  say('Abriendo la página de administración…');
  for(var w=0;w<30&&!ready&&win;w++){try{win.postMessage({ffcvPing:1},AO)}catch(e){}await sleep(500)}
  /* se pulsa sobre el listado de cualquier jornada de DH Grupo 7 */
  var q=new URLSearchParams(location.search),cur=Number(q.get('CodJornada')||0);
  var base='/pnfg/NPcd/NFG_CmpJornada?cod_primaria=1000120&CodTemporada='+TEMP+'&CodCompeticion='+CC+'&CodGrupo='+CG+'&CodJornada=';
  var list=[],aborted=null;
  if(!/NFG_CmpJornada/i.test(location.pathname)||q.get('CodGrupo')!==CG||!cur){
    say('Abre primero en la RFEF el listado de una jornada de División de Honor Juvenil Grupo 7 y pulsa el favorito ahí.');setTimeout(function(){box.remove()},15000);return}
  /* modo suave: jornada a jornada (listado y luego sus actas), con pausas. Todo lo leído se guarda en este navegador,
     así que si se corta o cierras la pestaña, al volver a pulsar sigue por donde iba sin repetir nada. */
  var LS=function(k,v){try{if(v===undefined)return JSON.parse(localStorage.getItem(k)||'{}');localStorage.setItem(k,JSON.stringify(v))}catch(e){return {}}};
  var CA=LS('dhj_rfef_actas2'),CJ=LS('dhj_rfef_jor2'),nOk=0;
  var soft=async function(url,need,what){
    var waits=[20];
    for(var t=0;t<=waits.length;t++){
      try{var r=await fetch(url,{cache:'no-cache'});if(r.status===200){var h=await dec(r);if(h.length>3000&&(!need||h.indexOf(need)>=0))return h}}catch(e){}
      if(t<waits.length){for(var k=waits[t];k>0;k--){say('La RFEF frena un poco con '+what+'. Reintento en '+k+' s… (llevo '+nOk+' actas; puedes dejarlo trabajando)');await sleep(1000)}}
    }
    return '';
  };
  var askWant=async function(ids,jors){want=null;if(!(win&&ready))return null;try{win.postMessage({dhList:1,ids:ids,jors:jors},AO)}catch(e){return null}for(var w2=0;w2<40&&!want;w2++)await sleep(300);return want};
  var actas=[],nombres={},arbitros={},flags=[],skipped=[],dbg=null,ids=[];
  /* fotos de los jugadores: las actas las llevan; se recogen de las mismas actas que se leen (no se guardan en el navegador, solo viajan con el envío) */
  var fotos={};
  var fotosOf=function(d){var o={};Array.prototype.forEach.call(d.querySelectorAll('tr[onclick*="jugador="]'),function(tr){var c=(/jugador=(\d+)/.exec(tr.getAttribute('onclick'))||[])[1],im=tr.querySelector('img'),src=im?im.getAttribute('src'):'';if(c&&/^data:image\//.test(src)&&src.length>1500)o[c]=src});return o};
  var hsh=function(t){var x=5381;for(var i=0;i<t.length;i++)x=((x*33)^t.charCodeAt(i))>>>0;return x.toString(16)};
  var sinActa=0;
  /* una jornada por pulsación: la que tienes abierta, leída de la propia página (pedir listados a la RFEF por detrás es lo que bloquea) */
  var ALL=!!window.__all,first=ALL?Math.max(1,cur-3):cur,lastP=cur,readJ={};
  for(var j=first;(ALL?j<=NJOR:j<=cur)&&!aborted;j++){
    var pj;
    if(j===cur)pj=parseJornada(dom(document.documentElement.outerHTML),cur);
    else{say('Jornada '+j+': leyendo el listado… (llevo '+nOk+' actas)');
      var hj=await soft(base+j,'NFG_LstComparativaEquipos','la jornada '+j);
      if(!hj){aborted='La RFEF dejó de responder en la jornada '+j+'.';break}
      pj=parseJornada(dom(hj),j);await sleep(PAUSA)}
    if(pj.length){CJ[j]=pj;LS('dhj_rfef_jor2',CJ);readJ[j]=1}
    list=list.concat(pj);
    var jid=pj.filter(function(m){return m.acta}).map(function(m){return m.acta});
    if(jid.length){sinActa=0;lastP=j}else if(++sinActa>=2)break;
    ids=ids.concat(jid);
    var wj=await askWant(jid,jid.map(function(){return j}));
    var todo=pj.filter(function(m){return m.acta&&(!wj||wj.indexOf(m.acta)>=0)});
    for(var i=0;i<todo.length&&!aborted;i++){
      var m=todo[i];
      if(CA[m.acta]){continue}
      say('Jornada '+j+': acta '+(i+1)+' de '+todo.length+' ('+m.local+' - '+m.visit+')… llevo '+nOk+' actas');
      try{var aurl='/pnfg/NPcd/NFG_CmpPartido?cod_primaria=1000120&CodActa='+m.acta+'&cod_acta='+m.acta;
        var html=await soft(aurl,'Titulares','el acta de '+m.local+' - '+m.visit);
        if(!html){aborted='La RFEF dejó de responder en la jornada '+j+'.';break}
        var dh=dom(html),p=parseActa(dh,m,html);
        if(!p.acta.l[0].length||!p.acta.l[1].length){
          if(!dbg){var bt=clean(dom(html).body?dom(html).body.textContent:'');dbg={acta:m.acta,url:aurl,status:200,ct:'',len:html.length,titulares:(html.match(/Titulares/g)||[]).length,jugador:(html.match(/jugador=/g)||[]).length,texto:bt.slice(0,600),html:html.slice(0,3000)}}
          skipped.push(m.acta);continue}
        p.flags=p.flags.map(function(f){return 'J'+m.jor+' '+m.local+'-'+m.visit+': '+f});
        try{Object.assign(fotos,fotosOf(dh))}catch(e){}
        CA[m.acta]=p;LS('dhj_rfef_actas2',CA);nOk++;
      }catch(e){aborted='Error en un acta de la jornada '+j+': '+e;break}
      await sleep(PAUSA);
    }
    todo.forEach(function(m){var p=CA[m.acta];if(!p)return;actas.push(p.acta);Object.assign(nombres,p.nombres);Object.assign(arbitros,p.arbitros);p.flags.forEach(function(f){flags.push(f)})});
  }
  /* anticiparse: además de la jornada abierta, se leen los listados de las siguientes (y la anterior, por si hay aplazados) para recoger árbitros, horas y campos ya asignados y cualquier cambio */
  if(!aborted){var look=ALL?[lastP+1,lastP+2,lastP+3]:[cur+1,cur+2,cur+3,cur-1];
    for(var li=0;li<look.length;li++){var jx=look[li];if(jx<1||jx>30||readJ[jx])continue;
      say('Mirando también la jornada '+jx+' (árbitros, horas y campos)… (llevo '+nOk+' actas)');
      var hx=await soft(base+jx,'NFG_LstComparativaEquipos','la jornada '+jx);
      if(!hx){flags.push('No pude leer la jornada '+jx+': sus horarios no se han actualizado. Vuelve a pulsar el favorito.');break}
      var px=parseJornada(dom(hx),jx);await sleep(PAUSA);
      if(!px.length)continue;
      var asig=px.filter(function(m){return !m.acta&&(m.ref||m.date)}).length;
      if(jx>cur&&!asig)continue;
      CJ[jx]=px;LS('dhj_rfef_jor2',CJ);readJ[jx]=1;list=list.concat(px);}
  }
  /* se envía también todo lo leído en pulsaciones anteriores (por si aún no se guardó) */
  var got={};actas.forEach(function(a){got[a.c]=1});Object.keys(CA).forEach(function(id){var p=CA[id];if(got[p.acta.c])return;actas.push(p.acta);Object.assign(nombres,p.nombres);Object.assign(arbitros,p.arbitros)});
  if(aborted)aborted+=' Guarda lo leído en administración y vuelve a pulsar el favorito más tarde: seguirá por donde iba.';
  if(!list.length){say('No encuentro los partidos. Recarga la página de la jornada y vuelve a pulsar el favorito.');setTimeout(function(){box.remove()},15000);return}
  var equipos={};list.forEach(function(m){if(m.L)equipos[m.L]=m.local;if(m.V)equipos[m.V]=m.visit});
  /* porteros del grupo (para marcar la posición P en las alineaciones) */
  if(actas.length&&!aborted){try{var lastJ=list.filter(function(m){return m.acta}).reduce(function(x,m){return Math.max(x,m.jor)},0)||1;
    var hp=await soft('/pnfg/NPcd/NFG_CMP_Porteros?cod_primaria=1000120&CodJornada='+lastJ+'&codcompeticion='+CC+'&codtemporada='+TEMP+'&codgrupo='+CG,'','los porteros');
    var gkTxt=hp?' '+flat(dom(hp).body.textContent)+' ':'';
    if(gkTxt)actas.forEach(function(ac){ac.l.forEach(function(side){side.forEach(function(x,k){var q=x.split(':');if(gkTxt.indexOf(' '+flat(nombres[q[0]])+' ')>=0){q[3]='P';side[k]=q.join(':')}})})});}catch(e){}}
  /* calendario: partidos sin acta (por jugar o suspendidos) */
  var cals={};list.forEach(function(m){if(m.acta||m.jor<(ALL?first:Math.max(1,cur-1)))return;var c=m.ref?refCode(m.ref):'';if(c)arbitros[c]=m.ref;(cals[m.jor]=cals[m.jor]||[]).push([m.date,m.time,m.L,m.V,c||'','','',m.ven||''])});
  var pack={auto:1,ffcvActas:1,dh:1,jor:0,cal:[],cals:cals,equipos:equipos,actas:actas,sanc:[],nombres:nombres,arbitros:arbitros,skipped:skipped,flags:flags,dbg:dbg,aborted:aborted,total:ids.length,at:new Date().toISOString()};
  window.__dhPack=pack;
  var txt=JSON.stringify(pack);
  /* envío: se vuelve a buscar la pestaña de administración por si se recargó o tardó en abrir */
  var send=async function(){
    ready=false;
    try{win=window.open(ADMIN,'dh_admin');window.__dhWin=win}catch(e){}
    for(var w3=0;w3<40&&!ready&&win;w3++){try{win.postMessage({ffcvPing:1},AO)}catch(e){}await sleep(500)}
    if(win&&ready){try{win.postMessage(pack,AO);
      /* fotos de los jugadores de las actas leídas ahora (la imagen repetida en varios jugadores es el dibujo «sin foto»: se descarta) */
      var cn={};Object.keys(fotos).forEach(function(c){var k=hsh(fotos[c]);cn[k]=(cn[k]||0)+1});
      var fp={};Object.keys(fotos).forEach(function(c){if(cn[hsh(fotos[c])]<3)fp[c]=fotos[c]});
      if(Object.keys(fp).length)win.postMessage({rfefFotos:1,fotos:fp,leidas:nOk,fallos:[],at:new Date().toISOString(),junto:1},AO);
      return true}catch(e){}}
    return false;
  };
  say('Enviando a la página de administración…');
  var sent=await send();
  /* recuadro final: se queda hasta que lo cierres */
  box.textContent='';box.style.maxWidth='380px';
  var msg=document.createElement('div');box.appendChild(msg);
  var mk=function(t,fn){var b=document.createElement('button');b.textContent=t;b.style.cssText='margin:10px 8px 0 0;padding:7px 12px;border:0;border-radius:8px;background:#fff;color:#0b1233;font:700 13px system-ui;cursor:pointer';b.onclick=fn;box.appendChild(b);return b};
  var head=(aborted?'⚠ '+aborted+' ':'')+'Jornada '+cur+': '+nOk+' actas nuevas leídas ('+actas.length+' en total enviadas). ';
  msg.textContent=head+(sent?(ALL?'✔ Enviadas y guardadas solas en administración.':'✔ Enviadas a la página de administración: se guardan solas.'):'No se pudo enviar a la página de administración. Ábrela, entra con tu email y pulsa «Reintentar envío», o copia los datos y pégalos allí.');
  mk('Reintentar envío',async function(){msg.textContent='Enviando…';var ok=await send();msg.textContent=head+(ok?'✔ Enviadas a la página de administración: vuelve a esa pestaña.':'Sigue sin responder la página de administración. Usa «Copiar datos».')});
  mk('Copiar datos',async function(){try{await navigator.clipboard.writeText(txt);msg.textContent=head+'✔ Copiados. En la página de administración abre «Si no llegan los datos, pégalos aquí» y pégalos.'}catch(e){msg.textContent='No se pudo copiar: '+e}});
  mk('Cerrar',function(){clearTimeout(nx);box.remove()});
  /* pasa sola a la jornada siguiente: allí solo hay que volver a pulsar el favorito */
  var nx=null;
  if(!ALL&&!aborted&&cur<NJOR){var nmsg=document.createElement('div');nmsg.style.cssText='margin-top:10px;color:#ffd84d';box.appendChild(nmsg);
    var secs=6;var tick=function(){if(secs<=0){location.href=base+(cur+1);return}nmsg.textContent='Paso a la jornada '+(cur+1)+' en '+secs+' s. Cuando cargue, vuelve a pulsar el favorito (si esa jornada aún no se ha jugado, ya has terminado: ve a administración y pulsa Guardar).';secs--;nx=setTimeout(tick,1000)};tick()}
})
