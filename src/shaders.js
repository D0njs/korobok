// Шейдеры «Коробка» (WebGL2). Всё в единицах поля 360×600; uView = видимая часть мира (x0, y0, ширина, высота).
//
// Кадр собирается так: заслонки -> карта света (лучи к каждому огню, тени ложатся на стол) -> буфер огня
// (прошлый кадр сносится вверх и остывает) -> рисунок стола под светом -> спрайты в три краски -> огонь -> искры.
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform vec4 uView; uniform float uTime; uniform vec2 uShake;
vec2 uvOf(vec2 w){ return vec2((w.x-uView.x)/uView.z, 1.-(w.y-uView.y)/uView.w); }
`;
const FRAG = HEAD + `out vec4 o;
float mx(vec3 c){ return max(c.r,max(c.g,c.b)); }
`;
// Свет, упавший на точку: rgb с тенями, a без теней. Направление на огонь берётся из уклона карты.
const LIT = `uniform sampler2D uLight; uniform vec2 uLs;
vec2 toLight(vec2 uv){
  vec2 e=uLs*1.6;
  vec2 g=vec2(texture(uLight,uv+vec2(e.x,0.)).a-texture(uLight,uv-vec2(e.x,0.)).a,
              texture(uLight,uv-vec2(0.,e.y)).a-texture(uLight,uv+vec2(0.,e.y)).a);
  return g/(length(g)+.012);
}
`;

// Полный экран одним треугольником
export const FULL_V = HEAD + `out vec2 v; out vec2 p;
void main(){ vec2 c=vec2((gl_VertexID<<1)&2, gl_VertexID&2); v=c;
  p=uView.xy+vec2(c.x,1.-c.y)*uView.zw; gl_Position=vec4(c*2.-1.,0.,1.); }`;

// Круглые штампы: заслонки, огни, впрыск в буфер огня. i0 = x,y,r,сила; i1 = rgb + доп.
export const DISC_V = HEAD + `layout(location=0) in vec2 aQ; layout(location=1) in vec4 i0; layout(location=2) in vec4 i1;
out vec2 q; out vec2 p; flat out vec4 s; flat out vec4 c;
void main(){ q=aQ; s=i0; c=i1; p=i0.xy+aQ*i0.z;
  vec2 u=uvOf(p); gl_Position=vec4(u*2.-1.,0.,1.); }`;
const DISC_IN = `in vec2 q; in vec2 p; flat in vec4 s; flat in vec4 c;
`;
export const OCC_F = FRAG + DISC_IN + `void main(){ float d=length(q); o=vec4(smoothstep(1.,.45,d)*s.w); }`;
export const SPLAT_F = FRAG + DISC_IN + `void main(){ float d=dot(q,q); if(d>1.) discard; float a=(1.-d); a*=a; o=vec4(c.rgb*s.w*a, c.a*a); }`;

export const LIGHT_F = FRAG + DISC_IN + `uniform sampler2D uOcc; uniform int uSteps;
void main(){
  float d2=dot(q,q); if(d2>=1.) discard;
  float a=1.-d2; a*=a; a*=s.w/(1.+5.*d2);
  float sh=1.;
  if(c.a>0.){
    vec2 st=(s.xy-p)/float(uSteps+1), w=p; float sum=0.;
    for(int i=0;i<uSteps;i++){ w+=st; sum+=texture(uOcc,uvOf(w)).r; }
    sh=exp(-sum*length(st)*c.a);
  }
  o=vec4(c.rgb*a*sh, a);
}`;

// Буфер огня: снос вверх с завихрением, остывание. Сквозняк сдувает вбок, вспышка толкает, перемотка тянет к свече.
export const FIRE_F = FRAG + `in vec2 v; in vec2 p; uniform sampler2D uPrev,uNoise; uniform float uDt,uCool,uPull; uniform vec2 uGust;
uniform vec4 uWind[4]; uniform vec4 uPush[4];
void main(){
  vec4 n=texture(uNoise,p*.0040+vec2(.05,.21)*uTime), m=texture(uNoise,p*.0125+vec2(-.09,.47)*uTime);
  vec2 vel=vec2((n.r-.5)*86.+(m.b-.5)*62., -74.+(n.b-.5)*52.+(m.r-.5)*40.);
  vel+=uGust*(.6+.8*m.r);
  vec2 dc=vec2(180.,300.)-p; float dl=length(dc)+1.;
  vel=mix(vel, dc/dl*(120.+dl*.9)+vec2(-dc.y,dc.x)/dl*(70.+dl*.35)+vel*.35, uPull);
  for(int i=0;i<4;i++){
    float k=1.-smoothstep(uWind[i].y*.55,uWind[i].y*1.15,abs(p.y-uWind[i].x));
    vel+=vec2(uWind[i].z,(n.b-.5)*abs(uWind[i].z)*.7)*k;
    vec2 e=p-uPush[i].xy; float el=length(e)+.001, r=uPush[i].z+.001;
    vel+=e/el*uPush[i].w*smoothstep(r,0.,el)*smoothstep(0.,r*.3,el);
  }
  vec4 c=texture(uPrev,uvOf(p-vel*uDt));
  float h=mx(c.rgb);
  c.rgb*=exp(-uDt*uCool*(1.+.55/(.12+h)));
  c.rgb=max(c.rgb-uDt*.05,0.); c.a*=exp(-uDt*1.5);
  o=min(c,vec4(6.));
}`;

// Стол: рисунок виден только под огнём. Спад света набран зерном, как распыл краски на плакате,
// а рельеф клеёнки, досок и снега проступает от косого света.
export const BG_F = FRAG + LIT + `in vec2 v; in vec2 p; uniform sampler2D uBg,uNoise,uRelief; uniform vec4 uBgRect; uniform vec4 uGrade;
uniform vec3 uNight; uniform float uDay,uHaze;
void main(){
  vec2 w=p-uShake, uv=uvOf(w), b=(w-uBgRect.xy)/uBgRect.zw;
  vec4 L=texture(uLight,uv); vec2 dir=toLight(uv);
  vec3 alb=texture(uBg,b).rgb;
  vec2 px=dir*.55, bx=px/uBgRect.zw;
  float ha=dot(texture(uBg,b-bx).rgb-texture(uBg,b+bx).rgb,vec3(.33));
  float hr=texture(uRelief,(w-px)*uGrade.x).r-texture(uRelief,(w+px)*uGrade.x).r;
  float rel=1.+ha*.5+hr*uGrade.y;
  vec4 N=texture(uNoise,w*.0117), S=texture(uNoise,w*.0053+uTime*vec2(.004,.011)), G=texture(uNoise,w*.0061);
  vec3 l=L.rgb+uDay; float k=mx(l);
  vec3 hue=l/(k+1e-4);
  float x=min(k*(1.22+uGrade.z)/(1.+k*.62),1.12);
  float q=x*4., f=fract(q); float st=(floor(q)+smoothstep(N.g-.16,N.g+.16,f))/4.;
  x=mix(x,st,.62*smoothstep(.95,.5,x));
  hue=mix(pow(hue,vec3(2.1)),hue,smoothstep(.02,.62,x));
  vec3 c=alb*hue*x*rel*.98;
  c*=.93+.14*G.b; 
  c+=alb*uNight*(.7+.6*G.r);
  c+=hue*L.a/(1.+L.a)*uHaze*(.35+S.r*.9);
  vec2 e=(p-uView.xy)/uView.zw-.5; c*=1.-.45*smoothstep(.32,.78,length(e*vec2(.82,1.)));
  c+=(N.a-.5)*.012;
  o=vec4(c,1.);
}`;

// Спрайты в три краски: R, G, B атласа это количество каждой краски, цвет задаётся на месте.
// i0 x,y,hw,hh | i1 угол, прозрачность, обгорание, дрожь | i2 место в атласе | i3 краска 1 + доля света
// i4 краска 2 + яркость кромки в темноте | i5 краска 3 (светится сама) + зерно случайности
export const SPRITE_V = HEAD + `layout(location=0) in vec2 aQ; layout(location=1) in vec4 i0; layout(location=2) in vec4 i1;
layout(location=3) in vec4 i2; layout(location=4) in vec4 i3; layout(location=5) in vec4 i4; layout(location=6) in vec4 i5;
out vec2 uv; out vec2 p; out vec2 q; flat out vec4 k1; flat out vec4 a1; flat out vec4 a2; flat out vec4 a3; flat out vec2 ax;
void main(){ q=aQ; k1=i1; a1=i3; a2=i4; a3=i5;
  uv=mix(i2.xy,i2.zw,aQ*.5+.5);
  vec2 l=aQ*i0.zw; float t=floor(uTime*9.)/9.;
  l+=max(i1.w,0.)*vec2(sin(aQ.y*2.3+t*7.+i5.w*17.),cos(aQ.x*2.1+t*6.+i5.w*11.));
  float s=sin(i1.x),c=cos(i1.x); ax=vec2(c,s);
  p=i0.xy+vec2(l.x*c-l.y*s,l.x*s+l.y*c);
  vec2 u=uvOf(p+uShake); gl_Position=vec4(u*2.-1.,0.,1.); }`;
export const SPRITE_F = FRAG + LIT + `in vec2 uv; in vec2 p; in vec2 q; flat in vec4 k1; flat in vec4 a1; flat in vec4 a2; flat in vec4 a3; flat in vec2 ax;
uniform sampler2D uAtlas,uNoise;
void main(){
  vec4 t=texture(uAtlas,uv); if(t.a<.004) discard;
  float half1=1., hw=.01; if(k1.w<0.){ half1=dot(q,vec2(cos(k1.w),sin(k1.w))); hw=fwidth(half1)*1.2; if(half1<0.) discard; }   // разрублена: видна одна половина, край раскалён
  vec2 lu=uvOf(p); vec4 L=texture(uLight,lu); vec2 dir=toLight(lu);
  vec4 N=texture(uNoise,p*.0117), B=texture(uNoise,uv*3.1+a3.w*3.7);
  float k=mx(L.rgb); vec3 hue=k>.001?L.rgb/k:vec3(1.); float air=L.a/(1.+L.a*.6);
  vec2 n=vec2(q.x*ax.x-q.y*ax.y,q.x*ax.y+q.y*ax.x);
  float face=clamp(dot(n,dir)*1.25+.35,0.,1.);
  vec3 lt=mix(vec3(1.),hue,.75)*air;
  float g=smoothstep(N.g-.35,N.g+.35,air*1.35);
  vec3 c=t.r*a1.rgb*mix(vec3(1.),lt*(.35+.65*face)*(.55+.45*g)+.03,a1.w);
  c+=t.g*a2.rgb*(a2.w+lt*(.25+1.5*face)*a1.w);
  c+=t.b*a3.rgb;
  float al=t.a;
  if(k1.z>.001){
    float d=B.r*.62+B.b*.38+(k1.w<0.?half1*.9:0.), th=k1.z*1.18-.12;
    float keep=smoothstep(th,th+.03,d), rimg=smoothstep(th+.15,th+.02,d);
    c=mix(c*(1.-.75*rimg),t.a*vec3(2.2,.72,.16),rimg*rimg*.95); c*=keep; al*=keep;
  }
  float edge=1.; if(k1.w<0.){ c=mix(c,al*vec3(2.4,1.25,.42),smoothstep(.10,.01,half1)); edge=clamp(half1/hw,0.,1.); }
  o=vec4(c,al)*k1.y*edge;
}`;

// Язык пламени: плоские полосы цвета, как вырезанные из бумаги. i0 x,y,размер,наклон | i1 rgb, прозрачность | i2 зерно, вытянутость, жар, вид
export const FLAME_V = HEAD + `layout(location=0) in vec2 aQ; layout(location=1) in vec4 i0; layout(location=2) in vec4 i1; layout(location=3) in vec4 i2;
out vec2 q; flat out vec4 c; flat out vec4 k;
void main(){ c=i1; k=i2; q=vec2(aQ.x*1.15,aQ.y*1.2+.8);
  vec2 l=vec2(aQ.x*1.15,-(aQ.y*1.2+.8)*i2.y)*i0.z; float s=sin(i0.w),co=cos(i0.w);
  vec2 p=i0.xy+vec2(l.x*co-l.y*s,l.x*s+l.y*co);
  vec2 u=uvOf(p+uShake); gl_Position=vec4(u*2.-1.,0.,1.); }`;
export const FLAME_F = FRAG + `in vec2 q; flat in vec4 c; flat in vec4 k; uniform sampler2D uNoise;
float body(vec2 u,float s){ // >0 внутри языка; s: масштаб полосы
  float h=(u.y+.30)/(2.05*s); if(h<=0.||h>=1.) return -1.;
  float w=.565*s*pow(sin(3.1416*pow(h,.62)),.82)*(1.-.34*h);
  return w-abs(u.x);
}
void main(){
  float t=uTime*1.; vec2 u=q; float up=clamp(q.y,0.,2.);
  float n1=texture(uNoise,vec2(q.x*.10+k.x*.37,q.y*.085+t*.62+k.x)).r-.5, n2=texture(uNoise,vec2(q.x*.23-k.x*.21,q.y*.19+t*1.25+k.x*.5)).b-.5;
  u.x+=(n1*.95+n2*.5)*up*.62; u.y+=n2*.35*up;
  float a=body(u,1.), b=body(u+vec2(n2*.10,.06),.70), d=body(u+vec2(-n1*.08,.09),.42);
  float A=smoothstep(-.035,.035,a), B=smoothstep(-.03,.03,b), D=smoothstep(-.03,.03,d);
  vec3 deep=c.rgb*c.rgb*vec3(1.,.72,.72)+c.rgb*.12, mid=c.rgb*1.08, core=mix(c.rgb,vec3(1.,.97,.86),.86);
  vec3 col=mix(mix(deep,mid,B),core*1.1,D);
  float blue=smoothstep(.10,-.26,q.y)*(1.-D*.7); col=mix(col,vec3(.14,.26,.80),blue*.7*k.w);
  float halo=exp(-3.2*dot(q-vec2(0.,.45),(q-vec2(0.,.45))*vec2(1.6,.9)));
  float al=A*(1.-.35*blue);
  o=vec4(col*al*k.z+c.rgb*halo*.30*k.z*(1.-A), al*.92)*c.a;
}`;

// Огонь из буфера на экран: мягкое сглаживание и три ступени цвета
export const SHOW_F = FRAG + LIT + `in vec2 v; in vec2 p; uniform sampler2D uFire,uNoise; uniform vec2 uFs; uniform float uFrost;
vec4 cubic(vec2 u){ vec2 e=uFs*.5; return .25*(texture(uFire,u+e)+texture(uFire,u-e)+texture(uFire,u+vec2(e.x,-e.y))+texture(uFire,u+vec2(-e.x,e.y))); }
void main(){
  vec2 w=p-uShake, uv=uvOf(w); vec4 f=cubic(uv); float h=mx(f.rgb);
  vec4 N=texture(uNoise,w*.0117); vec3 hue=f.rgb/(h+1e-3);
  float g=(N.g-.5)*.12;
  float a=smoothstep(.13,.22,h+g*.7), b=smoothstep(.46,.60,h+g), d=smoothstep(1.15,1.45,h+g);
  vec3 c=mix(mix(hue*hue*vec3(.92,.70,.62),hue*vec3(1.,.93,.86),b),mix(hue,vec3(1.,.96,.82),.75),d); float ca=a*mix(mix(.62,.86,b),.97,d);
  vec4 L=texture(uLight,uv); float sm=f.a*(.55+.6*N.r); vec3 smoke=(L.rgb*.30+vec3(.012,.014,.02))*sm;
  float al=clamp(sm*.34,0.,.6)*(1.-ca);
  o=vec4(c*ca+smoke*.5*(1.-ca)+f.rgb*.10,ca+al);
  if(uFrost>.004){ // метель: чем холоднее огоньку, тем дальше молочный лёд ползёт от краёв
    vec2 e=min(p-uView.xy,uView.xy+uView.zw-p); float ed=min(e.x,e.y*.8), need=uFrost*(26.+90.*texture(uNoise,p*.0043).r+18.*texture(uNoise,p*.021).b);
    float ice=smoothstep(need,0.,ed)*(.42+.30*texture(uNoise,p*.0117).g);
    o=o*(1.-ice*.6)+vec4(vec3(.58,.80,1.)*ice*(.30+.55*mx(L.rgb)),ice*.45);
  }
}`;

// Ленты: светящийся след. a0 x,y,поперёк,мягкость | a1 rgba
export const RIBBON_V = HEAD + `layout(location=0) in vec4 a0; layout(location=1) in vec4 a1; out vec2 s; out vec4 c; out vec2 p;
void main(){ s=a0.zw; c=a1; p=a0.xy; vec2 u=uvOf(a0.xy+uShake); gl_Position=vec4(u*2.-1.,0.,1.); }`;
export const RIBBON_F = FRAG + `in vec2 s; in vec4 c; in vec2 p; uniform sampler2D uNoise;
void main(){ float d=abs(s.x);
  if(s.y>20.){ // клинок росчерка: плоский, как вырезанный из бумаги. Белая сердцевина, цветная кайма, отсвет вокруг
    float w=fwidth(d)+.015, rim=smoothstep(.62+w,.62-w,d), in1=smoothstep(.34+w,.34-w,d), h=(1.-d)*(1.-d);
    o=vec4((mix(c.rgb*1.15,vec3(1.12,1.07,.95),in1)*rim+c.rgb*h*1.6*(1.-rim))*c.a,rim*c.a); return; }
  float k=exp(-d*d*s.y)*(1.-d*d), n=texture(uNoise,p*.0117).g;
  float core=smoothstep(.30,.08,d)*step(3.,s.y);
  k*=.72+.5*n; o=vec4((c.rgb*k+core*mix(c.rgb,vec3(1.),.7)*.8)*c.a,0.); }`;

// Фигуры одним шейдером. i0 x,y,hw,hh | i1 угол, вид, a, b | i2 rgba
export const SHAPE_V = HEAD + `layout(location=0) in vec2 aQ; layout(location=1) in vec4 i0; layout(location=2) in vec4 i1; layout(location=3) in vec4 i2;
out vec2 q; out vec2 p; flat out vec2 h; flat out vec4 k; flat out vec4 c;
void main(){ q=aQ; h=i0.zw; k=i1; c=i2; vec2 l=aQ*i0.zw; float s=sin(i1.x),co=cos(i1.x);
  p=i0.xy+vec2(l.x*co-l.y*s,l.x*s+l.y*co); vec2 u=uvOf(p+uShake); gl_Position=vec4(u*2.-1.,0.,1.); }`;
export const SHAPE_F = FRAG + LIT + `in vec2 q; in vec2 p; flat in vec2 h; flat in vec4 k; flat in vec4 c; uniform sampler2D uNoise;
const float PI=3.14159265;
float band(float x,float w,float e){ return smoothstep(w+e,w-e,abs(x)); }
void main(){
  int T=int(k.y+.5); float a=k.z,b=k.w,r=length(q),an=atan(q.y,q.x); vec2 l=q*h;
  vec4 N=texture(uNoise,p*.0117); float e=.45/max(h.x,1.);
  vec3 col=c.rgb; float A=0.,add=1.;          // add=1 светится, 0 кроет
  if(T==0){ A=max(0.,1.-r*r); A*=A; }
  else if(T==1){ float t=q.x*.5+.5; A=t*t*smoothstep(1.,.72,abs(q.y)/max(t,.05))*smoothstep(1.,.93,q.x); }
  else if(T==2||T==3){
    vec4 L=texture(uLight,uvOf(p)); float n=texture(uNoise,q*.11+a).r;
    if(T==2) A=smoothstep(.02,-.02,r-.55-n*.5); else { A=max(0.,1.-r*r)*smoothstep(.2,.75,n+.25*(1.-r)); }
    col=c.rgb*(L.rgb*.9+.015); add=0.;
  }
  else if(T==4){ float n=texture(uNoise,vec2(an*.32+b,b)).r-.5; float R=.86+n*.10; A=smoothstep(a,0.,abs(r-R))*smoothstep(N.g-.5,N.g+.2,c.a*1.4); }
  else if(T==5){ // звезда вспышки: плоская, как на этикетке
    float n=max(b,3.), s=abs(fract(an/(2.*PI)*n+a*.12)-.5)*2.; float inner=.50+.10*sin(floor(an/(2.*PI)*n+a*.12)*2.4);
    float R=mix(inner,.97,s*s*.55+s*.45), w=1.4/max(h.x,1.), g=(N.g-.5)*.05; float in1=smoothstep(R+w,R-w*.2,r), in2=smoothstep(w,-w,r-R*.74+g), in3=smoothstep(w,-w,r-R*.44+g);
    float hole=smoothstep(a*1.25-.05,a*1.25+.02,r+(N.g-.5)*.16), line=smoothstep(R-w*2.4,R-w*1.2,r)+smoothstep(.09,.03,r+(N.g-.5)*.16-a*1.25)*step(.01,a);
    A=in1*hole; col=mix(mix(c.rgb,mix(c.rgb,vec3(1.,.93,.70),.62),in2),vec3(1.,.97,.88),in3); col=mix(col,c.rgb*vec3(.34,.10,.10),clamp(line,0.,1.)*.92); add=.04;
  }
  else if(T==6){ float n=max(b,1.), d=abs(fract(an/(2.*PI)*n+a)-.5)*2.; A=band(r-.93,.028+e*.5,e)*smoothstep(.62,.5,d); add=.4; }
  else if(T==7){ float s=q.x*h.x/7.-a*6., d=abs(fract(s)-.5)*2.; A=smoothstep(.62,.5,d)*smoothstep(1.,.6,abs(q.y))*smoothstep(1.,.86,abs(q.x)); add=.35; }
  else if(T==8){ // сквозняк: завитки ветра, как в старых картах
    float on=1.-a, dr=b, y=l.y, x=l.x*dr;
    float sum=0.;
    for(int i=0;i<6;i++){
      float fi=float(i), yy=(fi-2.5)*h.y*.36, sp=mix(26.,330.,on)*(1.+.23*sin(fi*7.1)), L=150.+37.*sin(fi*3.7);
      float ph=fract((x-uTime*sp)/(L*2.)+fi*.377), xx=(ph-.5)*L*2., tl=L*.42;
      float wv=sin((x+fi*40.)*.045+uTime*2.)*2.4;
      float hd=xx-tl*.35;                                  // голова завитка
      float line=band(y-yy-wv,mix(.55,1.15,on),.5)*smoothstep(-tl,tl*.1,xx)*step(hd,0.);
      vec2 cc=vec2(hd,y-yy-wv+(mod(fi,2.)<.5?6.5:-6.5)); float rr=length(cc), aa=atan(cc.y*(mod(fi,2.)<.5?1.:-1.),cc.x);
      float curl=band(rr-6.5+1.5*smoothstep(-1.6,3.,aa),mix(.55,1.1,on),.5)*step(-1.75,aa)*step(aa,2.6)*step(-2.,hd+8.);
      sum+=max(line,curl);
    }
    float edge=smoothstep(1.,.72,abs(q.y));
    float dash=band(abs(q.y)-.97,.02,.012)*step(.45,fract((x-uTime*30.)/16.));
    A=min(sum,1.)*edge*mix(.55,1.,on)+dash*.7+on*edge*(.10+.16*texture(uNoise,vec2((x-uTime*420.)*.0016,y*.02)).r); add=.45;
    A*=smoothstep(h.x,h.x-max(10.,60.-h.x*.3),abs(l.x));   // короткая полоса тает к краям
  }
  else if(T==9){ // волна: стена воды с пенными когтями, гребень смотрит по ходу
    float on=1.-a, x=l.x*b, y=l.y, yn=y/h.y, wob=texture(uNoise,vec2(y*.006,uTime*.22)).r-.5;
    float yy=mod(y+uTime*13.,17.)-8.5, lobe=sqrt(max(0.,1.-yy*yy/72.3)), base=h.x*(.18-.55*yn*yn*yn*yn)+wob*9.;
    float edge=base+lobe*11., d=edge-x;                    // d>0 внутри воды
    float in1=smoothstep(-.5,.5,d), tail=smoothstep(-h.x,base*.4,x);
    float foam=band(d-1.8,1.9,.6)+band(d-8.5-2.*sin(y*.2),.7,.5)*.9+band(d-15.-3.*sin(y*.17+1.),.6,.5)*.6;
    vec2 g=vec2(x-edge-5.,yy); float spray=smoothstep(1.7,1.,length(g-vec2(1.+3.*fract(uTime*2.),0.)));
    float cap=smoothstep(1.,.93,abs(yn));
    A=(in1*tail*mix(.22,.80,on)+foam*in1*.9*mix(.6,1.,on)+spray*.8*on)*cap;
    col=mix(c.rgb*(.45+.35*tail),vec3(.93,.99,1.),clamp(foam*in1+spray,0.,1.)); add=.12;
  }
  else if(T==10||T==21){ // иней: шестилучевые папоротники, растут от середины; 21: узор на стекле у края экрана
    float s6=PI/3., aa=mod(an+b+s6*.5,s6)-s6*.5; vec2 u=vec2(cos(aa),abs(sin(aa)))*r; float grow=1.05*(1.-a)+.05;
    float st=band(u.y,.016,e); float br=0.;
    for(int i=1;i<6;i++){ float x0=float(i)*.155; vec2 d=u-vec2(x0,0.); float along=dot(d,vec2(.5,.866)), off=abs(dot(d,vec2(.866,-.5))); br=max(br,smoothstep(.013+e,.013,off)*step(0.,along)*step(along,.30*(1.-x0*.72))); }
    float rim=T==21?0.:band(r-.95,.014,e)*step(.3,fract(an*9.+N.r));
    float fill=smoothstep(1.,.2,r)*(.10+.22*smoothstep(.45,.7,N.r));
    A=max(st,br)*step(r,grow)+rim*(.4+.6*a)+fill*(1.-a); A*=smoothstep(1.,.97,r); add=.40;
  }
  else if(T==11){ // прожектор: резкий круг холодного света
    float in1=smoothstep(1.,.97,r), rg=band(r-.955,.02,e); float d=step(.5,fract(an*5.09+uTime*.4));
    A=mix(rg*d*.9+in1*.05, in1*(.20+.10*N.g)+rg*.9, 1.-a); add=.65;
  }
  else if(T==12){ float n=max(b,1.), d=abs(fract(an/(2.*PI)*n+a)-.5)*2.; float w=.20/r; A=smoothstep(w+.08,w-.05,d)*smoothstep(.70,.73,r)*smoothstep(1.,.96,r-.02*sin(a*40.)); add=.4; }
  else if(T==13){ vec4 L=texture(uLight,uvOf(p)); A=max(0.,1.-r*r)*min(1.,mx(L.rgb)*1.3); col=c.rgb*(L.rgb*.5+.5); }
  else if(T==14){ // капля и её след
    float y=q.y, w=.62*sqrt(max(0.,1.-pow((y-.42)/.52,2.)))*step(y,.94)*step(-.1,y); if(y<.42) w=min(.62,.62*pow(clamp((y+.95)/1.37,0.,1.),1.35));
    float in1=smoothstep(.05,-.03,abs(q.x)-w); float hi=smoothstep(.06,0.,length((q-vec2(-.20,.46))*vec2(1.,.62))-.11);
    A=in1*.95; col=mix(c.rgb*(.42+.55*smoothstep(-.6,.9,y)),vec3(1.),hi); col=mix(col,vec3(.86,.96,1.),band(abs(q.x)-w+.06,.05,.03)*.75); add=.15;
  }
  else if(T==15){ A=smoothstep(1.,.95,r)*smoothstep(.80,.86,length(q-vec2(a,-a*.25))); add=.4; }
  else if(T==16){ // лужа огня: a сколько осталось, b вид (0 сера, 1 угли, 2 газ)
    float n1=texture(uNoise,p*.010+vec2(0.,uTime*.20)).r,n2=texture(uNoise,p*.026+vec2(uTime*.05,uTime*.42)).b;
    float v=1.-r+(n1-.5)*.75+(n2-.5)*.35-.10; float cr=1.-smoothstep(.0,.09,abs(texture(uNoise,p*.017+3.).r-.5));
    float o1=smoothstep(.02,.07,v), o2=smoothstep(.30,.36,v), o3=smoothstep(.56,.62,v);
    if(b>.5&&b<1.5){ float g=.6+.4*sin(uTime*5.+n1*9.); A=o1*.85; col=mix(vec3(.10,.03,.02),c.rgb*1.15,clamp(cr*g+o3*.5,0.,1.)); add=.2; }
    else { col=mix(mix(c.rgb*c.rgb*.8,c.rgb,o2),mix(c.rgb,vec3(1.,.98,.86),.7),o3); A=o1*mix(.55,.9,o2); add=.35; }
    A*=smoothstep(0.,.18,a);
  }
  else if(T==17){ // луч маяка из середины
    float x=(q.x+1.)*h.x, y=q.y*h.y, t=abs(y)/max(x,1.); float in1=smoothstep(.3115,.285,t);
    float n=texture(uNoise,vec2(x*.0021-uTime*.02,t*.55+uTime*.01)).r; A=in1*(.30+.70*n)*smoothstep(34.,70.,x)*smoothstep(2.*h.x,h.x*.2,x)+band(t-.300,.006,.006)*.8*smoothstep(40.,90.,x)*smoothstep(2.*h.x,h.x*.5,x);
  }
  else if(T==18){ // дуга: сколько осталось. Тёмный обвод держит её и на светлом, и на чёрном
    float f=fract(.25+an/(2.*PI)), w=1.1/max(h.x,1.), on=step(f,a), arc=band(r-.90,w*1.1,w*.6)*on, thin=band(r-.90,w*.42,w*.5)*.38, dk=band(r-.90,w*2.2,w)*mix(.45,.85,on);
    A=max(dk,max(arc,thin)); col=mix(vec3(.05,.02,.02),c.rgb,max(arc,thin)/max(A,.001)); add=.10*max(arc,thin);
  }
  else if(T==19){ // прицел: круг сжимается к месту удара
    float R=.60, d=abs(fract(an/(2.*PI)*b+uTime*.35)-.5)*2.; float ring=band(r-R,.022+e*.4,e)*smoothstep(.62,.5,d), shr=band(r-R-.38*a,.012+e*.4,e);
    float ha=smoothstep(.62,.5,abs(fract((l.x+l.y)*.085-uTime*.8)-.5)*2.)*smoothstep(R,R-.03,r);
    A=ring+shr*(1.-a*.6)+ha*.22*(1.-a*.5); add=.4;
  }
  else if(T==20){ // тонкие лучи, растут наружу: a сколько выросло, b сколько лучей
    float n=max(b,1.), d=abs(fract(an/(2.*PI)*n+uTime*.03)-.5)/n*2.*PI*r*h.x, R=.74+.24*a;
    A=smoothstep(.85,.35,d)*step(.74,r)*smoothstep(R+.015,R-.015,r); add=.5;
  }
  else { A=smoothstep(1.,.98,r); }
  A*=c.a; o=vec4(col*A,A*(1.-add));
}`;
