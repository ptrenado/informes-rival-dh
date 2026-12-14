(async function(ADMIN){
  /* Favorito de árbitros FFCV (3ª RFEF Gr. 6, temporada 26-27). Se pulsa en ffcv.es (cualquier página).
     Pregunta a administración qué actas ya están guardadas, mira las jornadas nuevas y lee solo las actas que faltan (una cada ~8 s, como una persona).
     Lo leído se recuerda en este navegador: la primera vez tarda más; las siguientes solo lo nuevo. */
  var T='22',COMP='905431604',GRP='905431605',NJ=34,KEY='fav_ffcv_'+T;
  var box=document.createElement('div');box.style.cssText='position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:2147483647;background:#0b1233;color:#fff;padding:14px 18px;border-radius:12px;font:600 15px system-ui;max-width:520px;box-shadow:0 8px 30px rgba(0,0,0,.6);border:3px solid #ffd84d;text-align:center';document.body.appendChild(box);
  var say=function(t){box.textContent='🔎 Árbitros · '+t+(window.__arbFin?'':' — no cierres esta pestaña')};
  if(location.hostname.replace(/^www\./,'')!=='ffcv.es'){say('Este favorito es para ffcv.es.');setTimeout(function(){box.remove()},8000);return}
  var sleep=function(ms){return new Promise(function(r){setTimeout(r,ms)})};
  var pausa=function(){return sleep(6500+Math.random()*3000)};
  var CA={};try{CA=JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){}
  CA.rows=CA.rows||{};CA.bad=CA.bad||{};
  var save=function(){try{localStorage.setItem(KEY,JSON.stringify(CA))}catch(e){}};
  var iso=function(f){var m=String(f||'').match(/(\d\d)-(\d\d)-(\d{4})/);return m?m[3]+'-'+m[2]+'-'+m[1]:''};
  var mk=function(){var f=document.createElement('iframe');f.style.cssText='position:fixed;left:-9999px;top:0;width:1000px;height:800px';document.body.appendChild(f);return f};
  /* administración */
  var AO=new URL(ADMIN).origin,ready=false,win=null,have=null;
  window.addEventListener('message',function(ev){if(ev.origin!==AO)return;if(ev.data&&ev.data.ffcvReady)ready=true;if(ev.data&&ev.data.arbHaveRes)have=ev.data.arbHaveRes});
  try{win=window.open(ADMIN,'ffcv_admin')}catch(e){}
  say('Abriendo la página de administración…');
  for(var w=0;w<30&&!ready&&win;w++){try{win.postMessage({ffcvPing:1},AO)}catch(e){}await sleep(500)}
  if(!ready){say('No he podido hablar con la página de administración. Ábrela, entra con tu email y vuelve a pulsar el favorito.');return}
  try{win.postMessage({arbHave:1,pre:'F'},AO)}catch(e){}
  for(var w1=0;w1<60&&!have;w1++)await sleep(500);
  if(!have){say('La página de administración no responde. Comprueba que has entrado con tu email.');return}
  var HID={};(have.ids||[]).forEach(function(i){HID[i]=1});
  async function listJ(j){
    var f=mk();
    try{
      f.src='/competiciones/?view=partidos&cod_temporada='+T+'&cod_competicion='+COMP+'&cod_grupo='+GRP+'&cod_jornada='+j;
      await new Promise(function(r){f.onload=r;setTimeout(r,45000)});
      var d=f.contentDocument,cards=[];for(var i=0;i<24&&!cards.length;i++){await sleep(600);cards=[].slice.call(d.querySelectorAll('.match-card'))}
      if(!cards.length)return null;
      var s=d.getElementById('sel-jornada');
      if(s&&String(s.value)!==String(j)){var first=cards[0].dataset.codacta;s.value=String(j);s.dispatchEvent(new Event('change',{bubbles:true}));
        for(var k=0;k<20;k++){await sleep(500);var c=[].slice.call(d.querySelectorAll('.match-card'));if(c.length&&c[0].dataset.codacta!==first){cards=c;break}}}
      var sel=d.getElementById('sel-jornada');if(sel&&String(sel.value)!==String(j))return null;
      return cards.map(function(c){return {id:c.dataset.codacta,j:j,played:c.dataset.jugado==='1'}});
    }catch(e){return null}finally{f.remove()}
  }
  function build(it,m){
    var pr=(m.arbitros_partido||[]).find(function(a){return /Principal/i.test(a.tipo_arbitro)});var ref=pr?String(pr.nombre_arbitro).replace(/\s+,/g,',').replace(/\s+/g,' ').trim():'';
    var side=function(k){var Tt=m['tarjetas_equipo_'+(k?'visitante':'local')]||[];var dbl={};Tt.forEach(function(c){if(c.segunda_amarilla==='1')dbl[c.codjugador]=1});
      var y=[],r=[];Tt.forEach(function(c){var mi=Math.min(90,parseInt(c.minuto,10)||0);if(c.codigo_tipo_amonestacion==='101'||c.segunda_amarilla==='1')r.push([mi,k]);else if(!dbl[c.codjugador])y.push([mi,k])});return {y:y,r:r}};
    var a=side(0),b=side(1);
    var staff=function(n){return (m[n+'_local']||[]).length+(m[n+'_visitante']||[]).length};
    var pen=[0,0];(m.goles_equipo_local||[]).forEach(function(g){if(g.tipo_gol==='101')pen[0]++});(m.goles_equipo_visitante||[]).forEach(function(g){if(g.tipo_gol==='101')pen[1]++});
    return {acta:it.id,date:iso(m.fecha),jor:+m.jornada,comp:'3ª Federación Gr. 6',local:String(m.equipo_local||'').trim(),visit:String(m.equipo_visitante||'').trim(),gl:+m.goles_local,gv:+m.goles_visitante,ref:ref,y:a.y.concat(b.y).sort(function(p,q){return p[0]-q[0]}),r:a.r.concat(b.r),sy:staff('amonestaciones_tecnicos'),sr:staff('expulsiones_tecnicos'),sraw:'',pen:pen,flags:[]};
  }
  async function readActa(it){
    var f=mk(),m=null;
    try{f.src='/competiciones/partidos/partido.php?cod_partido='+it.id;await new Promise(function(r){f.onload=r;setTimeout(r,45000)});
      for(var i=0;i<24&&!m;i++){await sleep(500);try{var mj=f.contentWindow.MATCH_JSON;if(mj&&String(mj.codacta)!=='0'&&mj.jornada)m=JSON.parse(JSON.stringify(mj))}catch(e){}}
    }catch(e){}finally{f.remove()}
    if(!m)return 'bad';
    if(!(m.jugadores_equipo_local||[]).length||!(m.jugadores_equipo_visitante||[]).length)return 'empty';
    var row=build(it,m);if(!row.ref)return 'empty';
    CA.rows[it.id]=row;save();return 'ok';
  }
  var aborted=null,todo=[],seen=0;
  var j0=Math.max(1,(have.maxJor||1)-1);
  for(var j=j0;j<=NJ&&!aborted;j++){
    say('FFCV: mirando la jornada '+j+'…');
    var l=await listJ(j);
    if(!l){aborted='La FFCV no carga el listado (límite de peticiones). Espera 30 minutos y vuelve a pulsar: lo ya leído se conserva.';break}
    var pl=l.filter(function(x){return x.played});seen+=pl.length;
    pl.forEach(function(x){if(!HID[x.id]&&!CA.rows[x.id]&&(CA.bad[x.id]||0)<3)todo.push(x)});
    if(!pl.length)break;
    await pausa();
  }
  var ok=0,pend=todo.length;
  for(var i=0;i<todo.length&&!aborted;i++){
    var it=todo[i];say('FFCV: leyendo acta '+(i+1)+' de '+pend+' (jornada '+it.j+')… ~'+Math.ceil((pend-i)*8.5/60)+' min');
    var res=await readActa(it);
    if(res==='ok')ok++;else{CA.bad[it.id]=(CA.bad[it.id]||0)+(res==='empty'?3:1);save();if(res==='bad'){aborted='La FFCV no devuelve el acta '+it.id+' (límite de peticiones). Espera 30 minutos y vuelve a pulsar: lo ya leído se envía igualmente.';break}}
    if(i<todo.length-1)await pausa();
  }
  var rows=Object.keys(CA.rows).map(function(k){return CA.rows[k]});
  var pack={rfefDH:1,pre:'F',src:'FFCV (árbitros)',jor:0,rows:rows,skipped:[],aborted:aborted,total:seen,admit:[],at:new Date().toISOString()};
  var sent=false;try{win.postMessage(pack,AO);sent=true}catch(e){}
  if(!sent){try{await navigator.clipboard.writeText(JSON.stringify(pack))}catch(e){}}
  window.__arbFin=1;say((aborted?'⚠ '+aborted+' ':'')+seen+' partidos jugados vistos, '+ok+' actas nuevas leídas. '+(sent?'✔ Enviado.':'No se pudo enviar.'));
  var gb=document.createElement('button');gb.textContent='➡ Ir a administración y pulsar Guardar';gb.style.cssText='display:block;margin:10px auto 0;padding:8px 14px;border:0;border-radius:8px;background:#ffd84d;color:#0b1233;font:700 14px system-ui;cursor:pointer';gb.onclick=function(){try{win.focus()}catch(e){}};box.appendChild(gb);
})
