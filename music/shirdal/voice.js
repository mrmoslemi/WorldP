const words={
land:'1',water:'2',tree:'3',wind:'4',ice:'5',
human:'112',shirdal:'515',see:'45',hear:'42',infer:'41',cliff:'51',nest:'313',danger:'551',safe:'21',approach:'13',leave:'31',wait:'222',refuse:'11',agree:'33',self:'15',you:'52',hidden:'54',rise:'135',break:'521',food:'212',young:'353',ask:'25',intend:'35',echo:'414',past:'321',empty:'12',choose:'434'}
const phrases=[
['ask cliff ice','Is there ice on the cliff?'],
['see cliff ice','I can see ice on the cliff.'],
['see cliff ice+break danger','I see the ice splitting on the cliff. Danger.'],
['intend you cliff approach','I want you to come to the cliff.'],
['refuse hear cliff ice+break','No. I hear the cliff ice cracking.'],
['choose land+tree approach','I choose to come to the wooded ground.'],
['agree intend self wait','Agreed. I’ll wait.'],
['see tree+tree human','I see a human in the jungle.'],
['infer nest young hidden','I think the chick is out of sight at the nest.'],
['echo wind+rise shirdal leave','Someone reports a Shirdal leaving on a thermal.'],
['past see water+water human+young','I saw a human child by the sea.'],
['see cliff empty','I can see the cliff is clear.'],
['see cliff hidden','The cliff is obscured from my sight.']]
const dialogue=[3,4,5,6]
function render(line,bird,id=0){
if(bird)return throat(line,id)
let a=[],sr=24000, silence=t=>{for(let i=0;i<t*sr;i++)a.push(0)}
silence(.06)
for(let group of line.split(' ')){
let notes=group.split('+').map(w=>words[w]).join('|')
for(let j=0;j<notes.length;j++){
if(notes[j]==='|'){silence(.075);continue}
let d=+notes[j],last=j===notes.length-1, dur=(last?.315:.129)*(bird?1:1.09), p=0,noise=0
for(let i=0;i<dur*sr;i++){
let t=i/sr,x=t/dur, f=[0,370,440,554,659,831][d]
let bend=bird?-.14*Math.exp(-26*x)+.046*Math.sin(4*x)-.105*x**7+.012*Math.sin(91*t):-.026*Math.exp(-20*x)+.004*Math.sin(32*t)
p+=2*Math.PI*f*(1+bend)/sr
noise=.7*noise+.3*(Math.random()*2-1)
let env=Math.min(1,t/.016)*Math.min(1,(dur-t)/.048)**2*(1-.23*x)
let v=bird?Math.sin(p+.27*Math.sin(p*2.013))+.34*Math.sin(p*2)+.32*Math.sin(p*.5)*(1+.5*Math.sin(182*t))+.13*noise:Math.sin(p)+.16*Math.sin(2*p)+.095*Math.sin(3*p)+noise*(.18+.45*Math.exp(-35*t))
a.push(.44*env*v)}
silence(last?.23:.031)}
}
silence(.32)
for(let i=2856;i<a.length;i++)a[i]+=.115*a[i-2856]
return a}
function exchange(){return dialogue.flatMap((id,i)=>render(phrases[id][0],i===1||i===2))}
function wav(a){
let b=new ArrayBuffer(44+2*a.length),v=new DataView(b)
function str(i,s){for(let c of s)v.setUint8(i++,c.charCodeAt(0))}
str(0,'RIFF');str(8,'WAVEfmt ');str(36,'data')
for(let [i,n] of [[4,b.byteLength-8],[16,16],[24,24000],[28,48000],[40,2*a.length]])v.setUint32(i,n,true)
for(let [i,n] of [[20,1],[22,1],[32,2],[34,16]])v.setUint16(i,n,true)
a.forEach((s,i)=>v.setInt16(44+2*i,Math.round(32000*Math.tanh(s)),true))
return b}

const turns=[
[0,'ask nest young','Is the chick in the nest?'],
[1,'refuse hear cliff young','No. I hear it on the cliff.'],
[0,'danger ice+break','Danger! The ice is breaking!'],
[1,'wait see young','Wait. I can see it.'],
[1,'see young wind+rise','The chick’s caught a rising wind.'],
[0,'ask safe','Is it safe?'],
[1,'safe young rise','Safe. It’s climbing.'],
[0,'agree intend self approach','Good. I’m coming.']]
function throat(line,id=0,scene=false){
const R=24000,T=2*Math.PI,S=Math.sin,E=Math.exp,r=Math.random,N=()=>2*r()-1
let a=[],pos=.055
function layer(start,len,fn){
let j=Math.round(start*R),n=Math.floor(len*R)
for(let i=0;i<n;i++,j++)a[j]=(a[j]||0)+fn(i/R,i/n)}
function clack(time,g){
let f=(id?970:670)*(.88+.25*r())
layer(time,.084,(t,x)=>g*(.55*N()*E(-740*t)+E(-110*t)*(.44*S(T*f*t)+.25*S(T*f*2.71*t))+.34*S(T*f*.32*t)*E(-54*t)))}
function roll(time,d,g){
let p=0,q=0,l=0
layer(time,d,(t,x)=>{
p+=T*(id?122:84)*(1+.22*S(5*x)+.06*N())/R
q+=T*(19-10*x)/R
l=.78*l+.22*N()
return g*S(Math.PI*x)**.6*(.45+.55*(.5+.5*S(q))**3)*(.6*Math.tanh(2.4*S(p+.38*S(3*p)))+.32*S(3.1*p)+.49*l)})}
if(scene||r()<.32){
let n=id?2:3
for(let k=0;k<n;k++)clack(pos+k*(id?.065:.092),.83-k*.13)
roll(pos+.03,id?.24:.42,id?.26:.48);pos+=id?.25:.41}
let groups=line.split(' ')
for(let [gi,group] of groups.entries()){
let alert=group==='danger',question=group==='ask',soft=group==='safe'||group==='agree'
if(alert||group==='refuse')roll(pos-.04,.55,.49)
let code=group.split('+').map(w=>words[w]).join('|')
for(let j=0;j<code.length;j++){
if(code[j]==='|'){pos+=.074;continue}
let d=+code[j],last=j===code.length-1, trill=last&&(soft||group==='young'||group==='rise'||alert||group==='wait'),
dur=(last?(trill?.48:.31):.112)*(id?.91:1.08)*(.82+.36*r()),f=[0,370,440,554,659,831][d]*(id?1.31:.936)
let p=0,q=0,h=0,z=0,b=0,c=0,rate=14+7*r(),lift=question||group==='rise',peak=.1+.19*r()
layer(pos,dur,(t,x)=>{
let pulse=S(T*rate*t*(.86+.25*x)), flutter=trill?pulse:.21*pulse
let bend=1-(last?.25:.34)*E(-19*x)+peak*S(Math.PI*x)*E(-2*x)+(lift?.34:-.31)*x**4+.059*flutter+.009*S(235*t)
p+=T*f*bend*(1+.006*N())/R
q+=T*f*(2.04+.18*S(5*x)+.22*x)*bend/R
h+=T*f*(id?.254:.198)*(1+.13*S(6*x)+.08*N())/R
z=.85*z+.15*N();b=.45*b+.55*N();c=.92*c+.08*b
let env=Math.min(1,t/.012)*Math.min(1,(1-x)*dur/.052)**1.6*(1-.28*x)
let wh=S(p+.19*S(2*p)+.08*z)+.27*S(2*p)+(.13+.28*E(-9*x))*S(q+.3*S(q))
let rasp=(id?.16:.36)*Math.tanh(2*S(h+.46*S(4*h)+.24*z))*(.6+.4*S(152*t))
return env*((trill?.54+.46*pulse:1)*(.35*wh+.064*(b-c))+.47*rasp+.06*z)})
pos+=dur+(last?0:.013+r()*.027)}
if(scene&&group==='wait'){clack(pos,.69);clack(pos+.054,.5)}
pos+=.105+r()*.115}
if(scene&&!id)roll(pos-.19,.43,.32)
let out=Float32Array.from({length:Math.floor((pos+.38)*R)},(_,i)=>a[i]||0)
for(let i=0;i<out.length;i++)out[i]+=.089*(out[i-3147]||0)+.047*(out[i-5320]||0)
return Array.from(out)}
function pair(){
let L=[],R=[],offset=0
for(let [k,[id,line]] of turns.entries()){
let a=throat(line,id,true)
for(let [side,ch] of [L,R].entries()){
let near=side===id
for(let i=0;i<a.length;i++){
let j=offset+i+(near?0:9)
ch[j]=(ch[j]||0)+a[i]*(near?1:.53)
let e=j+(near?6540:4920)
ch[e]=(ch[e]||0)+a[i]*.063}}
offset+=a.length+Math.floor(24000*[-.19,-.49,-.31,.16,-.21,.06,-.18,0][k])}
let stereo=[],wind=0
for(let i=0;i<Math.max(L.length,R.length);i++){
wind=.987*wind+.013*(Math.random()-.5)
for(let ch of [L,R])stereo.push(1.34*((ch[i]||0)+.084*wind))}
let buf=wav(stereo),v=new DataView(buf)
v.setUint16(22,2,true);v.setUint32(28,96000,true);v.setUint16(32,4,true)
return buf}
