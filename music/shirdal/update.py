p='voice.js'
s=open(p).read().replace('function render(line,bird){','function render(line,bird,id=0){\nif(bird)return throat(line,id)')
s+='\n'+open('birds.js').read()
open(p,'w').write(s)
p='index.html'
h=open(p).read()
h=h[:h.index('const words=')]+s+h[h.index('</script>'):]
h=h.replace('<button class=main id=demo>', '''<button class=main id=pair>▶ Two Shirdals · The first flight</button><button onclick="player.pause()">Stop</button>
<p id=story></p><p>Ice-Rise calls from the left with a deep throat rattle and three bill clicks. Wind-Wait answers from the right with two quick clicks and a higher whistle. The clicks identify the speakers in this exchange. Trills stretch the last note of a word.</p>
<h2>Human and Shirdal</h2><button class=main id=demo>''').replace(' · 13 s','').replace('<option>Shirdal throat</option><option>Ledge pipe</option>','<option>Ice-Rise</option><option>Ledge pipe</option><option>Wind-Wait</option>').replace("!el('voice').selectedIndex","el('voice').selectedIndex!==1,el('voice').selectedIndex===2?1:0")
h=h.replace("el('demo').onclick", """el('story').innerHTML=turns.map(([i,s,t])=>'<b>'+['Ice-Rise','Wind-Wait'][i]+'</b>　'+t).join('<br>')
el('pair').onclick=()=>{player.pause();if(url)URL.revokeObjectURL(url);player.src=url=URL.createObjectURL(new Blob([pair()],{type:'audio/wav'}));player.play()}
el('demo').onclick""")
open(p,'w').write(h)
