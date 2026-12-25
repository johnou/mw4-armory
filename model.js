// Original illustrative models. Coordinates are arbitrary drawing units.
// The small software renderer also works on machines where WebGL is disabled.
(() => {
  'use strict';
  const rubber=[37,43,50,.12], dark=[53,63,75,.38], black=[20,26,32,.08],
    alloy=[88,103,117,.7], steel=[125,137,147,.88], frame=[70,80,92,.53],
    polymer=[54,61,68,.22], trim=[35,191,182,.42], glass=[11,66,79,.78],
    lamp=[103,246,218,.26], red=[237,112,62,.32], white=[171,188,191,.5];
  const sides=[-1,1];
  const turn=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);

  // Triangulate outlines once, including concave stock and grip profiles.
  function triangulate(p) {
    const list=p.map((_,i)=>i), out=[];
    let remaining=list.length*list.length;
    for(let i=0;list.length>2 && remaining-->0;) {
      const n=list.length, a=list[i%n], b=list[(i+1)%n], c=list[(i+2)%n];
      if(turn(p[a],p[b],p[c])<0 || list.some(j=>j!==a && j!==b && j!==c &&
        turn(p[a],p[b],p[j])>=0 && turn(p[b],p[c],p[j])>=0 && turn(p[c],p[a],p[j])>=0)) {i++; continue;}
      out.push([a,b,c]); list.splice((i+1)%n,1);
    }
    return out;
  }
  function bevelProfile(p,distance){
    const n=p.length;
    const normals=p.map(([x,y],i)=>{
      const [x2,y2]=p[(i+1)%n], length=Math.hypot(x2-x,y2-y)||1;
      return [(y-y2)/length,(x2-x)/length];
    });
    return p.map(([x,y],i)=>{
      const [a,b]=normals[(i+n-1)%n], [c,d]=normals[i];
      const f=distance/Math.max(.4,1+a*c+b*d);
      return [x+(a+c)*f,y+(b+d)*f];
    });
  }
  function model(o) {
    const points=[], faces=[];
    const weapon=o.weapon;
    const wood=[121,79,53,.28],bronze=[126,109,84,.37],olive=[89,95,80,.26],slate=[70,90,105,.31];
    const furniture={
      'han-86':slate,'kastov-762':wood,'hyeon-burst':olive,'patriot-xmr':bronze,
      'oden':olive,'vel-46':bronze,'ppsh-41':wood,'wz-55-striga':slate,
      'type-73':olive,'apoc-338':bronze,'mosin-nagant':wood,'oris-8-6':olive,
      'astaroth-57':bronze,'signal-50':slate,'krait-p68':olive,'rpg-8':wood
    }[weapon]||polymer;
    function point(x,y,z){points.push(x,y,z); return points.length-3;}
    function join(a,b,mat){
      for(let i=0;i<a.length;i++){
        const j=(i+1)%a.length;
        faces.push([a[i],a[j],b[j],mat],[a[i],b[j],b[i],mat]);
      }
    }
    function shape(p,h,mat,bevel=0,z=0){
      if(p.reduce((a,[x,y],i)=>a+x*p[(i+1)%p.length][1]-y*p[(i+1)%p.length][0],0)<0)p.reverse();
      const inset=bevel?bevelProfile(p,bevel):p;
      const rings=sides.map(s=>{
        const cap=inset.map(([x,y])=>point(x,y,z+s*h));
        if(!bevel)return {edge:cap,cap};
        const edge=p.map(([x,y])=>point(x,y,z+s*(h-bevel)));
        join(edge,cap,mat);return {edge,cap};
      });
      join(rings[0].edge,rings[1].edge,mat);
      for(const [a,b,c] of triangulate(inset))for(const {cap} of rings)faces.push([cap[a],cap[b],cap[c],mat]);
    }
    function box(x,y,x2,y2,h,m,b=0,z=0){
      shape([[x,y],[x2,y],[x2,y2],[x,y2]],h,m,b,z);
    }
    function rod(x1,x2,y,z,r,m,n=24,r2=r,axis='x'){
      const rings=[x1,x2].map((x,i)=>Array.from({length:n},(_,k)=>{
        const a=2*Math.PI*k/n, radius=i?r2:r;
        const py=y+radius*Math.cos(a), pz=z+radius*Math.sin(a);
        return axis==='x'?point(x,py,pz):point(pz,py,x);
      }));
      join(rings[0],rings[1],m);
      for(const ring of rings)for(let i=2;i<n;i++)faces.push([ring[0],ring[i-1],ring[i],m]);
    }
    function pin(x,y,h,r=.075,material=alloy){
      rod(-h,h,y,x,r,material,12,r,'z');
      rod(-h-.006,h+.006,y,x,r*.55,black,6,r*.55,'z');
    }
    function strip(x,y,dx,dy,w,h,mat){
      shape([[x,y],[x+w,y],[x+dx+w,y+dy],[x+dx,y+dy]],h,mat);
    }
    function rail(x1,x2,y,width=.238){
      box(x1,y,x2,y+.095,width-.04,dark,.023);
      const count=Math.floor((x2-x1)/.19);
      for(let i=0;i<count;i++)box(x1+i*.19,y+.072,x1+i*.19+.126,y+.18,width,alloy,.022);
    }
    function plate(x,y,h){
      for(let i=0;i<3;i++)strip(x+i*.115,y,.09,.19,.064,h,i===0?trim:steel);
      for(let i=0;i<5;i++)box(x+.49,y+.038*i,x+.73-i*.015,y+.038*i+.014,h,white);
    }
    function grip(x,y,h=.323){
      const base=y-1.83;
      shape([[x-.35,y+.17],[x+.42,y+.15],[x+.33,y-.41],[x-.04,base+.23],
        [x-.01,base],[x-.89,base],[x-.9,base+.15],[x-.53,y-.38]],h,polymer,.075);
      const g=o.rear?h+.04:h+.008;
      shape([[x-.427,y-.37],[x+.21,y-.39],[x-.143,base+.14],[x-.784,base+.14]],g,weapon==='mojave-357'?wood:rubber,.038);
      for(let i=0;i<10;i++)strip(x-.699+i*.032,base+.235+i*.113,.008,.042,.505,g+.015,weapon==='mojave-357'?bronze:o.rear?frame:dark);
      box(x-.9,base-.054,x-.008,base+.06,h+.012,dark,.031);
      if(o.rear)box(x-.79,base+.015,x-.14,base+.05,h+.016,trim);
      pin(x-.134,y-.23,h+.009,.071);
      // Trigger guard, lever and shoe
      strip(x+.23,y-.76,.01,.115,1.08,.22,frame);
      strip(x+1.29,y-.76,.21,.56,.14,.22,frame);
      box(x+1.50,y-.21,x+1.64,y+.12,.22,frame);
      shape([[x+.75,y+.09],[x+.96,y+.09],[x+.86,y-.27],[x+.9,y-.43],[x+1.04,y-.54],
        [x+.9,y-.56],[x+.74,y-.38],[x+.72,y-.17]],.093,o.bolt?steel:dark,.016);
    }
    function pad(x,y,height,h){
      box(x,y,x+.28,y+height,h,rubber,.079);
      for(let i=.17;i<height-.099;i+=.12)box(x-.02,y+i,x+.166,y+i+.054,h+.004,polymer,.015);
    }
    function foregrip(x,y){
      box(x-.365,y-.18,x+.365,y+.068,.316,alloy,.046);
      shape([[x-.28,y-.175],[x+.27,y-.175],[x+.37,y-1.11],[x+.41,y-1.29],
        [x-.15,y-1.29],[x-.205,y-.58]],.237,rubber,.057);
      for(let i=0;i<7;i++)box(x-.14-i*.014,y-1.17+i*.107,x+.34-i*.014,y-1.13+i*.107,.243,polymer,.01);
      pin(x,y-.07,.324,.068);
    }
    function muzzle(x,y,r=.22){
      if(o.suppressor||weapon==='x-58-nyx'||weapon==='axion'){
        rod(x,x+1.6,y,0,.346,dark,32);
        for(let i=0;i<5;i++)rod(x+.065+i*.068,x+.096+i*.068,y,0,.352,alloy);
        rod(x+1.57,x+1.64,y,0,.345,steel,28,.307);
        rod(x+1.64,x+1.643,y,0,.199,black);
        return;
      }
      const len=o.muzzle===1?.84:o.muzzle?.63:.28;
      const radius=o.muzzle?r+.064:r+.029;
      rod(x,x+len,y,0,radius,dark,32);
      if(o.muzzle) {
        for(let i=0;i<3;i++){
          const a=x+.11+i*(len-.19)/3;
          rod(a,a+.06,y,0,radius+.019,alloy,24);
          box(a+.064,y-.12,a+.13,y+.12,radius+.004,black,.012);
        }
      }
      rod(x+len-.054,x+len,y,0,radius+.012,steel,32,radius-.026);
      rod(x+len,x+len+.002,y,0,r*.78,black);
    }
    function sight(x,y){
      box(x,y,x+.54,y+.128,.316,polymer,.028);
      pin(x+.284,y+.061,.328,.052);
      box(x+.16,y+.111,x+.311,y+.322,.172,dark,.039);
      box(x+.19,y+.30,x+.257,y+.347,.12,trim);
    }
    function holograph(x,y){
      box(x-.78,y,x+.71,y+.159,.386,dark,.038);
      for(const offset of [-.51,.45])pin(x+offset,y+.082,.4,.069);
      shape([[x-.61,y+.117],[x-.48,y+.424],[x+.04,y+.433],[x+.176,y+.89],
        [x+.537,y+.867],[x+.651,y+.138]],.29,alloy,.048);
      box(x+.235,y+.444,x+.654,y+.808,.222,glass,.042);
      box(x+.41,y+.47,x+.451,y+.796,.304,trim);
      rod(-.392,.392,y+.279,x-.286,.155,dark,18,.155,'z');
      pin(x-.286,y+.279,.399,.087);
    }
    function scope(x,y){
      for(const j of [-.676,.55]){
        box(x+j-.212,y,x+j+.212,y+.416,.32,dark,.04);
        rod(x+j-.12,x+j+.12,y+.61,0,.37,frame);
        pin(x+j,y+.105,.337,.069);
      }
      const cy=y+.61;
      rod(x-1.65,x+1.23,cy,0,.285,polymer,30);
      rod(x-1.81,x-.984,cy,0,.352,dark);
      rod(x+.96,x+1.561,cy,0,.277,alloy,32,.546);
      rod(x+1.56,x+2.01,cy,0,.546,frame,32);
      rod(x+2.01,x+2.04,cy,0,.486,rubber,32);
      rod(x+2.04,x+2.046,cy,0,.412,glass,32);
      for(let i=0;i<7;i++)rod(x-1.72+i*.083,x-1.676+i*.083,cy,0,.369,frame);
      rod(x+1.80,x+1.854,cy,0,.551,trim);
      box(x-.293,cy-.223,x+.236,cy+.495,.258,dark,.064);
      pin(x-.025,cy,.41,.236,frame);
      pin(x-.025,cy,.42,.141,steel);
    }
    function shotgun(){
      // Nested receiver shell, cheek piece, butt assembly and action window
      shape([[-5.37,.608],[-4.86,.836],[-1.95,.836],[-1.61,.737],[1.33,.737],
        [1.73,.27],[1.68,-.81],[1.42,-.978],[.093,-.978],[-.264,-1.092],[-1.81,-1.092],[-2.15,-.926],[-5.37,-.926]],.523,frame,.093);
      const end=o.stock?-5.915:-5.45;
      box(end,-1.039,-5.187,.705,.527,polymer,.079);
      pad(end-.227,-1.196,1.946,.56);
      if(o.stock){
        box(end+.047,-.95,-5.26,-.036,.556,dark,.031);
        for(let i=0;i<4;i++)strip(end+.111,-.843+i*.181,.059,.059,.409,.56,frame);
        box(end+.046,.167,end+.194,.574,.537,trim);
      }
      shape([[-5.35,.336],[-5.275,.756],[-4.936,.924],[-2.166,.924],[-1.79,.645],[-1.93,.336]],.58,polymer,.068);
      for(let i=0;i<8;i++)strip(-5.058+i*.146,.443,.078,.297,.068,.585,rubber);
      shape([[-5.245,.297],[-1.886,.297],[-1.517,-.14],[-1.714,-.756],[-5.245,-.756]],.546,dark,.045);
      shape([[-5.132,.132],[-4.765,.132],[-4.274,-.606],[-5.132,-.606]],.552,frame,.022);
      pin(-4.923,-.224,.567,.141);
      box(-4.166,-.456,-2.116,.156,.559,black,.021);
      box(-4.06,-.385,-2.187,.073,.572,o.bolt?alloy:dark,.022);
      for(let i=0;i<7;i++)strip(-3.946+i*.121,-.323,.138,.333,.053,.577,o.bolt?steel:frame);
      box(-2.872,-.319,-2.236,.013,.576,polymer,.018);
      box(-2.765,-.18,-2.388,-.098,.58,o.bolt?trim:black);
      pin(-1.828,-.417,.553,.08);
      plate(-3.227,.499,.584);
      grip(-.291,-.937);
      shape([[-1.631,.504],[-1.357,.692],[1.242,.692],[1.53,.22],[1.41,-.786],
        [-1.26,-.786],[-1.562,-.544]],.569,alloy,.066);
      shape([[-1.291,.495],[1.088,.495],[1.30,.189],[1.179,-.256],[-1.087,-.256],[-1.291,-.114]],.577,frame,.027);
      box(-1.084,.071,.96,.223,.585,rubber,.023);
      box(-.92,.109,.346,.177,.598,steel,.016);
      box(.322,.036,.842,.258,.673,dark,.054);
      for(let i=0;i<5;i++)strip(.404+i*.069,.088,.033,.112,.027,.676,alloy);
      for(const [x,y] of [[-1.31,-.553],[-1.162,.343],[1.313,-.598],[1.113,.337],[.073,-.524]])pin(x,y,.596);
      pin(-.613,-.497,.61,.151,dark);
      strip(-.703,-.52,.025,.048,.216,.622,red);
      plate(.323,-.645,.58);
      box(-1.658,-.905,-.872,-.754,.59,polymer,.021);
      // Twin cylindrical lower tubes and top barrel
      for(const s of sides){
        rod(1.38,5.085,-.33,s*.299,.286,alloy);
        rod(4.945,5.181,-.33,s*.299,.292,dark);
        rod(5.18,5.236,-.33,s*.299,.238,steel,18,.186);
        rod(5.232,5.245,-.33,s*.299,.133,black);
      }
      const tip=o.barrel?5.758:5.31;
      rod(1.29,tip,.327,0,.313,frame,32);
      if(o.barrel){
        for(let i=0;i<5;i++)rod(5.17+i*.086,5.22+i*.086,.327,0,.327,alloy);
      }
      muzzle(tip,.327,.313);
      shape([[4.537,.716],[4.913,.716],[5.01,.22],[5.01,-.622],[4.54,-.635]],.607,dark,.063);
      pin(4.763,-.129,.617,.115);
      shape([[1.418,.714],[4.707,.714],[4.658,.33],[1.63,.19]],.428,frame,.059);
      for(let i=0;i<8;i++)strip(1.8+i*.318,.37,.056,.199,.198,.431,black);
      rail(-1.812,4.876,.708);
      sight(-1.77,.887);sight(4.289,.887);
      // Sliding hand guard with molded ribs
      shape([[1.861,.084],[4.076,.084],[4.463,-.235],[4.463,-.715],[4.238,-.884],
        [1.784,-.884],[1.698,-.449]],.654,polymer,.096);
      for(let i=0;i<10;i++){
        const x=1.854+i*.242;
        shape([[x,-.78],[x+.113,-.78],[x+.281,-.059],[x+.17,-.059]],.683,rubber,.027);
      }
      box(2.07,-.916,4.008,-.807,.461,dark,.032);
      if(o.under)foregrip(3.008,-.911);
      if(o.optic)holograph(-.336,.883);
      if(o.apex){
        // Twin lamp housing and angled activation plate
        const x=2.375;
        box(x-.901,.893,x+.902,1.046,.452,dark,.046);
        shape([[x-.78,1.027],[x-.643,1.319],[x-.294,1.463],[x+.611,1.463],
          [x+.785,1.309],[x+.785,1.027]],.409,frame,.052);
        for(const s of sides){
          rod(x+.63,x+.961,1.253,s*.227,.207,dark);
          rod(x+.965,x+1.006,1.253,s*.227,.169,trim);
          rod(x+1.007,x+1.024,1.253,s*.227,.119,lamp);
        }
        box(x-.382,1.137,x+.51,1.324,.424,rubber,.023);
        for(let i=0;i<4;i++)box(x-.26+i*.157,1.169,x-.157+i*.157,1.288,.429,i===3?glass:trim);
        pin(x-.625,.975,.461,.055);pin(x+.583,.975,.461,.055);
      }
    }
    function longGun(category){
      const compact=category==='smg', heavy=category==='lmg', sniper=category==='sniper-rifle',
        marksman=category==='marksman-rifle', scoped=sniper||marksman, classic=weapon==='mosin-nagant',
        drum=weapon==='ppsh-41',bullpup=weapon==='oden'||weapon==='cronen-squall',
        rezi=weapon==='rezi-12',grenadier=weapon==='pm-40-anvil', massive=weapon==='astaroth-57'||weapon==='signal-50';
      const front=({'han-86':4.76,'axion':3.3,'kastov-762':3.38,'oden':3.37,'wz-55-striga':2.12,
        'finn-lmg':4.26,'apoc-338':5.42,'mar-9':4.19,'oris-8-6':3.57,'signal-50':5.56,'vel-46':2.22,
        'pm-40-anvil':3.95})[weapon]||(compact?2.54:heavy?5.01:scoped?4.824:4.177);
      const tip=front+(sniper?3.53:marksman?2.101:compact?.329:grenadier?.45:1.393)+(o.barrel?.612:0);
      // Stock and telescoping butt
      const x=-(compact&&!drum?4.471:5.82)-(o.stock?.41:0);
      if(!drum&&!classic){
        rod(x+.21,-1.69,.041,0,.353,alloy);
        for(let i=0;i<5;i++)rod(-2.906+i*.142,-2.841+i*.142,.041,0,.356,dark);
      }
      if(bullpup){
        shape([[x,-1.208],[x,.547],[-1.88,.547],[-1.88,-.361],[-2.34,-.911],[x+.42,-.911]],.42,furniture,.078);
        box(x+.174,.105,-2.163,.667,.442,frame,.062);
        for(let i=0;i<8;i++)strip(x+.41+i*.185,.214,.124,.295,.084,.447,rubber);
        plate(x+.324,-.529,.429);
      }else if(drum||classic){
        shape([[x,-1.241],[x,.401],[x+1.732,.267],[x+2.464,-.103],[-2.19,.176],[-1.339,-.21],
          [-1.368,-.713],[x+2.562,-.556],[x+.377,-1.241]],.394,wood,.081);
        for(let i=0;i<6;i++)strip(x+.283,-.561+i*.138,1.609,.132,.143,.402,bronze);
      }else if(!compact){
        shape([[x,-1.222],[x,.086],[x+.304,.457],[x+2.665,.457],[x+2.665,-.304],
          [x+2.048,-.433],[x+.647,-1.222]],.367,furniture,.062);
        shape([[x+.31,.131],[x+.628,.562],[x+2.442,.562],[x+2.658,.06],[x+.448,-.232]],.422,frame,.05);
        for(let i=0;i<6;i++)strip(x+.616+i*.171,.018,.137,.299,.086,.429,dark);
        shape([[x+.328,-.421],[x+1.619,-.421],[x+.648,-.945],[x+.328,-.945]],.372,rubber,.02);
      }else{
        box(x,-.171,-2.833,.406,.334,furniture,.051);
        strip(x+.091,-.811,1.103,.729,.283,.24,polymer);
      }
      pad(x-.084,-1.299,1.738,.393);
      pin(x+.182,-.006,.41,.095);
      if(o.stock)box(x+.198,-.88,x+.266,-.254,.39,trim);
      if(drum||classic){
        box(-1.049,-1.394,.389,-1.278,.181,dark,.032);
        strip(-1.137,-1.39,-.139,.746,.127,.181,dark);
        strip(.314,-1.39,.14,.746,.134,.181,dark);
        strip(-.737,-.789,.096,-.379,.129,.116,alloy);
      }else grip(-1.06,-.75);
      // Layered upper and lower receivers
      shape([[-2.09,.53],[1.281,.53],[1.423,.04],[1.061,-1.106],[.353,-1.106],
        [.267,-.787],[-1.426,-.787],[-1.679,-.407],[-2.09,-.335]],.429,frame,.071);
      box(-2.06,.044,1.232,.662,.455,alloy,.049);
      box(-1.67,.147,.687,.493,.478,rubber,.031);
      box(-1.567,.215,.593,.432,.481,o.bolt?steel:frame,.034);
      box(-1.388,.101,-.887,.502,.622,dark,.059);
      for(let i=0;i<4;i++)strip(-1.326+i*.081,.147,.053,.281,.036,.624,frame);
      box(-1.112,-.531,.052,-.079,.46,polymer,.036);
      pin(-1.533,-.24,.461,.095);pin(-.84,-.345,.487,.117);
      strip(-.901,-.298,-.011,.036,.184,.491,red);
      pin(-.196,-.351,.483,.06);pin(.887,-.17,.493,.053);
      plate(.081,-.561,.469);
      if(drum){
        rod(-.527,.527,-1.427,1.147,1.031,dark,36,1.031,'z');
        rod(-.554,.554,-1.427,1.147,.915,alloy,36,.915,'z');
        rod(-.564,.564,-1.427,1.147,.857,frame,36,.857,'z');
        for(let i=0;i<12;i++){
          const a=i*Math.PI/6,dx=Math.sin(a),dy=Math.cos(a);
          shape([[.29,-.048],[.802,-.062],[.802,.062],[.29,.048]].map(([u,v])=>
            [1.147+dx*u-dy*v,-1.427+dy*u+dx*v]),.571,dark,.019);
        }
        pin(1.147,-1.427,.588,.232);
      }else if(rezi||grenadier){
        rod(.381,tip-.174,-.685,0,grenadier?.35:.263,frame);
        shape([[1.47,-.244],[3.869,-.244],[4.127,-.951],[1.633,-.951]],.397,polymer,.074);
        for(let i=0;i<10;i++)strip(1.71+i*.213,-.861,-.133,.49,.107,.416,rubber);
        if(grenadier)rod(1.337,tip,.217,0,.527,frame);
      }else if(heavy){
        box(.201,-2.302,1.999,-.845,.604,polymer,.11);
        box(.21,-1.307,1.99,-1.084,.62,alloy,.043);
        for(let i=0;i<5;i++)strip(.426+i*.304,-2.14,.043,.674,.116,.612,dark);
        for(let i=0;i<4;i++)rod(.63+i*.149,.726+i*.149,-.312-i*.102,.519,.071,steel,10);
      }else if(sniper||classic||weapon==='oris-8-6'){
        box(.236,-1.61,1.13,-1.041,.366,dark,.044);
        box(.212,-1.671,1.17,-1.559,.39,alloy,.025);
      }else{
        const w=compact?.614:.947, shift=bullpup?-4.217:0;
        const moved=path=>path.map(([px,py])=>[px+shift,py]);
        shape(moved([[.29,-.76],[.29+w,-.76],[.404+w,-1.685],[.717+w,-2.54],[.717,-2.702],[.399,-1.766]]),.331,dark,.061);
        shape(moved([[.681,-2.59],[.681+w,-2.438],[.749+w,-2.616],[.749,-2.791]]),.359,frame,.034);
        for(let i=0;i<3;i++){
          strip(shift+.671+i*w*.236,-2.457,-.241,.709,.091,.337,rubber);
          strip(shift+.422+i*w*.236,-1.735,-.054,.569,.09,.337,rubber);
        }
      }
      // Free-floating shroud and vent strips
      rod(1.179,tip,.217,0,massive||rezi?.294:.171,frame);
      box(1.06,-.306,front,.661,.444,drum?frame:furniture,.106);
      for(let i=1.28;i+.216<front;i+=.327){
        strip(i,.311,.043,.129,.19,.451,black);
        strip(i,-.172,.043,.123,.19,.451,rubber);
      }
      box(1.18,.042,front-.098,.223,.476,frame,.027);
      for(let i=1.314;i+.215<front;i+=.541)pin(i,.135,.484,.057,dark);
      if(classic||drum)box(-2.051,.619,front,.83,.261,frame,.038);
      else rail(-2.059,front,.654);
      if(!rezi&&!grenadier&&!classic&&!drum)rail(1.416,front-.071,-.445,.181);
      if(!compact){
        rod(front+.322,front+.547,.217,0,.216,dark);
        box(front+.338,.21,front+.517,.574,.179,frame,.044);
        rod(front-.062,front+.471,.502,0,.061,alloy);
      }
      muzzle(tip,.217,grenadier?.524:massive||rezi?.294:.177);
      if(heavy||sniper){
        for(const s of sides){
          shape([[front-.361,-.382],[front-.221,-.382],[front-.71,-2.139],[front-.85,-2.139]],.073,alloy,.016,s*.424);
          rod(front-.368,front-.196,-.276,s*.424,.159,dark,12);
          box(front-.846,-2.227,front-.528,-2.107,.145,dark,.025,s*.424);
        }
      }
      sight(front-.59,.827);
      if(scoped&&(!classic||o.optic))scope(-.51,.828);
      else{
        sight(-1.956,.827);
        if(o.optic||o.apex)holograph(-.361,.828);
      }
      if(o.under)foregrip(Math.min(2.379,front-.43),rezi||grenadier?-.931:-.406);
      if(weapon==='han-86'&&o.apex)rod(1.48,4.647,-.734,0,.392,dark);
      if(o.apex)box(1.338,.093,1.771,.175,.479,trim);
    }
    function pistol(){
      const heavy=weapon==='50-gs',revolver=weapon==='mojave-357';
      const tip=heavy?2.36:revolver?2.994:1.93;
      shape([[-1.817,.103],[-1.77,.59],[1.519,.59],[1.847,.39],[1.847,-.14],
             [-1.242,-.14],[-1.462,.103]],.315,heavy?steel:alloy,.066);
      shape([[-1.843,-.083],[1.81,-.083],[1.76,-.412],[.76,-.468],[-.171,-.52],
        [-.322,-.468],[-1.31,-.517],[-1.503,-.216],[-1.94,-.241]],.304,furniture,.043);
      grip(-.922,-.432,.328);
      for(let i=0;i<7;i++)strip(-1.617+i*.116,-.032,.137,.473,.058,.324,dark);
      for(let i=0;i<4;i++)strip(.878+i*.162,-.028,.138,.401,.071,.323,dark);
      box(-.436,.169,.527,.557,.329,dark,.039);
      box(-.383,.215,.484,.529,.334,frame,.023);
      plate(-.367,-.39,.31);
      pin(-.75,-.27,.336,.081);
      if(revolver){
        rod(-1.056,.228,.109,0,.603,frame,24);
        for(let i=0;i<6;i++)rod(-.871,.072,.109+.573*Math.sin(i*Math.PI/3),.573*Math.cos(i*Math.PI/3),.047,dark,8);
        box(.23,.081,tip-.043,.592,.272,steel,.052);
      }
      if(heavy)box(-1.537,-.039,tip-.044,.691,.29,steel,.049);
      sight(tip-.839,heavy?.68:.578);
      if(o.optic||o.apex)holograph(-1,.582);else sight(-1.623,.582);
      rod(1.755,tip,.233,0,.195,dark);
      muzzle(tip-.025,.233,heavy?.218:.136);
    }
    function launcher(){
      if(weapon==='rpg-8'){
        rod(-5.123,2.218,.174,0,.355,frame);
        rod(-5.928,-5.074,.174,0,.701,dark,32,.353);
        rod(-4.417,-1.559,.174,0,.417,wood);
        for(let i=0;i<6;i++)rod(-4.38+i*.536,-4.274+i*.536,.174,0,.446,dark);
        rod(2.218,3.456,.174,0,.306,olive,28,.739);
        rod(3.456,5.691,.174,0,.739,olive,28,.148);
        rod(3.523,3.669,.174,0,.729,bronze);
        box(-1.309,-.564,1.306,-.109,.301,dark,.061);
        grip(-.669,-.531);foregrip(1.403,-.233);sight(1.473,.519);
        holograph(-.891,.534);
        return;
      }
      rod(-4.83,4.637,.162,0,.728,frame,36);
      for(const x of [-4.689,-4.169,-2.772,-1.377,1.125,2.033,4.041,4.472])
        rod(x,x+.135,.162,0,.785,dark,36);
      rod(4.589,4.785,.162,0,.824,alloy,36);
      rod(4.785,4.793,.162,0,.679,black,36);
      rod(-5.325,-4.725,.162,0,.936,polymer,36,.761);
      box(-1.82,-.898,1.541,.019,.517,polymer,.09);
      grip(-1.041,-.817);foregrip(1.825,-.502);
      box(-2.574,-.222,-1.54,.552,.775,polymer,.035);
      plate(-2.437,.067,.78);
      scope(-.274,.846);
      if(weapon==='jokr'){
        box(-2.836,-1.178,.957,.826,.914,olive,.149);
        for(let i=0;i<7;i++) strip(-2.503+i*.423,-.951,.083,1.35,.124,.926,polymer);
        rod(3.711,4.431,.162,0,.974,olive);
      }
    }
    function blade(){
      shape([[-.564,.402],[2.448,.402],[2.845,.291],[4.566,.138],[3.102,-.41],
        [2.614,-.51],[-.571,-.51]],.087,steel,.052);
      shape([[-.511,.318],[2.44,.318],[3.481,.137],[2.329,-.211],[-.555,-.211]],.092,alloy,.035);
      box(-3.872,-.375,-.434,.324,.297,polymer,.08);
      for(let i=0;i<12;i++)strip(-3.726+i*.239,-.302,.162,.542,.101,.304,rubber);
      box(-.773,-.738,-.506,.669,.324,frame,.049);
      pin(-3.652,.003,.316,.122);pin(-1.008,.003,.316,.122);
      plate(-.339,-.068,.097);
    }
    if(weapon==='rezi-12'||weapon==='pm-40-anvil')longGun(o.category);
    else switch(o.category){
      case 'launcher':launcher();break;
      case 'melee':blade();break;
      case 'pistol':pistol();break;
      case 'assault-rifle':case 'marksman-rifle':case 'sniper-rifle':
      case 'smg':case 'lmg':longGun(o.category);break;
      default:shotgun();
    }
    return {points:new Float32Array(points),faces};
  }
  // Orthographic orbit. Fit using the initial framing so a turn never changes magnification.
  const defaultYaw=.38,defaultPitch=.206;
  function projection(yaw,pitch){
    const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),
      roll=.117,co=Math.cos(roll),si=Math.sin(roll);
    return [cy*co+sy*sp*si,-cp*si,-sy*co+cy*sp*si,
            -cy*si+sy*sp*co,-cp*co,sy*si+cy*sp*co,sy*cp,sp,cy*cp];
  }
  function bounds(points){
    const p=projection(defaultYaw,defaultPitch),min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
    for(let i=0;i<points.length;i+=3)for(let k=0;k<3;k++){
      const n=k*3,d=p[n]*points[i]+p[n+1]*points[i+1]+p[n+2]*points[i+2];
      if(d<min[k])min[k]=d;if(d>max[k])max[k]=d;
    }
    const [x,y,z]=min.map((a,i)=>(a+max[i])/2);
    return {w:max[0]-min[0],h:max[1]-min[1],x:p[0]*x+p[3]*y+p[6]*z,
      y:p[1]*x+p[4]*y+p[7]*z,z:p[2]*x+p[5]*y+p[8]*z};
  }
  function draw(view,surface,yaw,pitch,zoom,quick){
    const {mesh:{points,faces},frame:f,screen:v}=view;
    const {width:w,height:h,image,depth}=surface;
    const data=image.data,p=projection(yaw,pitch);
    const scale=zoom*Math.min(w*.927/f.w,h*.884/f.h);
    for(let i=0;i<points.length;i+=3){
      const x=points[i]-f.x,y=points[i+1]-f.y,z=points[i+2]-f.z;
      v[i]=w/2+scale*(p[0]*x+p[1]*y+p[2]*z);
      v[i+1]=h/2+scale*(p[3]*x+p[4]*y+p[5]*z);
      v[i+2]=scale*(p[6]*x+p[7]*y+p[8]*z);
    }
    depth.fill(-1e9);data.fill(0);
    for(let j=0;j<faces.length;j++){
      const face=faces[j],m=face[3];
      let a=face[0],b=face[1],c=face[2];
      if(v[a+1]>v[b+1]){const k=a;a=b;b=k;}
      if(v[b+1]>v[c+1]){const k=b;b=c;c=k;}
      if(v[a+1]>v[b+1]){const k=a;a=b;b=k;}
      const ax=v[a],ay=v[a+1],az=v[a+2],bx=v[b],by=v[b+1],cx=v[c],cy=v[c+1];
      const y0=Math.max(0,Math.ceil(ay)),y1=Math.min(h,Math.ceil(cy));
      if(y0>=y1 || (ax<0&&bx<0&&cx<0)||(ax>w&&bx>w&&cx>w))continue;
      const ux=bx-ax,uy=by-ay,uz=v[b+2]-az,vx=cx-ax,vy=cy-ay,vz=v[c+2]-az;
      const nz=ux*vy-uy*vx;
      if(Math.abs(nz)<.00001)continue;
      const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,inv=(nz>0?1:-1)/Math.sqrt(nx*nx+ny*ny+nz*nz);
      const x=nx*inv,y=ny*inv,z=nz*inv;
      // Broad overhead studio light, narrow cool rim and a brushed reflection.
      const key=Math.max(0,-.31*x-.786*y+.53*z),
        glint=Math.max(0,-.16*x-.412*y+.897*z),
        edge=(1-z)*(1-z),metal=m[3],
        spec=metal*(79*Math.pow(glint,25)+38*Math.max(0,y*.84+x*.36)+34*edge),
        diffuse=.535+.87*key-.1*y, rim=edge*29;
      const r=m[0]*diffuse+spec*.85+rim*.31,g=m[1]*diffuse+spec+rim*.84,bl=m[2]*diffuse+spec*1.14+rim;
      const slope1=ux/uy,slope2=(cx-bx)/(cy-by),slope3=vx/vy;
      const dx=-nx/nz,dy=-ny/nz;
      for(let row=y0;row<y1;row++){
        const s=ax+(row-ay)*slope3,t=row<by?ax+(row-ay)*slope1:bx+(row-by)*slope2;
        const start=Math.max(0,Math.ceil(Math.min(s,t))),end=Math.min(w,Math.ceil(Math.max(s,t)));
        let d=az+(start-ax)*dx+(row-ay)*dy;
        for(let i=row*w+start,last=row*w+end;i<last;i++,d+=dx){
          if(d<=depth[i])continue;
          depth[i]=d;
          const k=i*4;
          data[k]=r;data[k+1]=g;data[k+2]=bl;data[k+3]=255;
        }
      }
    }
    if(quick)return;
    // Screen-space contact shading and a subtle matte grain.
    const spacing=Math.max(2,Math.round(scale*.071)),offsets=[1,-1,w,-w,spacing,-spacing,w*spacing,-w*spacing];
    for(let i=0;i<depth.length;i++){
      const d=depth[i];if(d<-1e8)continue;
      let ao=0;
      for(let k=0;k<offsets.length;k++){
        const gap=depth[i+offsets[k]]-d;
        if(gap>(k<4?1.4:spacing*.88) && gap<scale*.68)ao+=.081;
      }
      const grain=(((Math.imul(i,12345679)^Math.imul(i,76413))>>>12)%13-6)*.91;
      for(let k=i*4;k<i*4+3;k++)data[k]=data[k]*(1-ao)+grain;
    }
  }

  window.createWeaponPreview=function(canvas){
    const ctx=canvas.getContext('2d',{alpha:true});
    let view,surface,yaw,pitch,zoom,drag=null,animation=null,timer=null,destroyed=false,settings={};
    const elementStyle=canvas.style;
    const previousTouch=elementStyle.touchAction,previousCursor=elementStyle.cursor;
    elementStyle.touchAction='none';elementStyle.cursor='grab';
    function paint(quick){
      if(!canvas.clientWidth||!canvas.clientHeight||!view||destroyed)return;
      const ratio=Math.min(quick?1:2.1,Math.sqrt((quick?230000:1450000)/(canvas.clientWidth*canvas.clientHeight)));
      const width=Math.max(1,Math.round(canvas.clientWidth*ratio)),height=Math.max(1,Math.round(canvas.clientHeight*ratio));
      if(!surface||surface.width!==width||surface.height!==height){
        canvas.width=width;canvas.height=height;
        surface={width,height,image:ctx.createImageData(width,height),depth:new Float32Array(width*height)};
      }
      draw(view,surface,yaw,pitch,zoom,quick);
      ctx.putImageData(surface.image,0,0);
    }
    function queue(quick=false){
      if(destroyed)return;
      if(animation!=null)cancelAnimationFrame(animation);
      animation=requestAnimationFrame(()=>{animation=null;paint(quick);});
    }
    function reset(){
      yaw=defaultYaw;pitch=defaultPitch;zoom=1;queue();
    }
    function update(options={}){
      settings={...settings,...options};
      const mesh=model(settings);
      view={mesh,frame:bounds(mesh.points),screen:new Float32Array(mesh.points.length)};
      queue();
    }
    const events={
      pointerdown(e){
        if(e.button!==0||drag)return;
        drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch};
        canvas.setPointerCapture(e.pointerId);elementStyle.cursor='grabbing';
      },
      pointermove(e){
        if(!drag||drag.id!==e.pointerId)return;
        yaw=drag.yaw+(e.clientX-drag.x)*.009;
        pitch=Math.max(-1.51,Math.min(1.51,drag.pitch+(e.clientY-drag.y)*.009));
        queue(true);
      },
      lostpointercapture(e){
        if(!drag||drag.id!==e.pointerId)return;
        drag=null;elementStyle.cursor='grab';queue();
      },
      wheel(e){
        if(e.ctrlKey||e.metaKey)return;
        e.preventDefault();
        zoom=Math.min(2.6,Math.max(.65,zoom*Math.exp(-e.deltaY*.001)));
        queue(true);clearTimeout(timer);timer=setTimeout(()=>queue(),130);
      },
      dblclick:reset
    };
    for(const [name,fn] of Object.entries(events))canvas.addEventListener(name,fn,{passive:false});
    const observer=new ResizeObserver(()=>queue());
    observer.observe(canvas);reset();update();
    return {update,reset,destroy(){
      destroyed=true;observer.disconnect();cancelAnimationFrame(animation);clearTimeout(timer);
      for(const [name,fn] of Object.entries(events))canvas.removeEventListener(name,fn);
      elementStyle.touchAction=previousTouch;elementStyle.cursor=previousCursor;
      view=surface=null;
    }};
  };
})();
