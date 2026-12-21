import { useEffect, useRef } from 'react'

// One logical pixel per cell, matching the nearest-neighbour arena art.
function paint(ctx: CanvasRenderingContext2D, frame: number) {
  const ink = '#100c19', rock = '#27172b', rim = '#603046'
  const red = '#ae2432', ember = '#ff5826', gold = '#ffbd53', light = '#ffefac'
  function box(x:number, y:number, w:number, h:number, color:string) {
    ctx.fillStyle = color
    ctx.fillRect(Math.round(x), Math.round(y), w, h)
  }
  function fire(x:number, y:number, size:number) {
    for (let i=-size; i<=size; i++) {
      const height = 2 + 2*(size-Math.abs(i)) + (frame*7 + x + i*3)%5
      box(x+i,y-height,1,height,ember)
      box(x+i,y-Math.floor(height*.6),1,Math.floor(height*.6),gold)
      if (Math.abs(i)<2) box(x+i,y-3,1,3,light)
    }
  }
  const noise = (i:number) => Math.floor(Math.abs(Math.sin(i*389)*7139))
  ;[ink,rock,rim,red,ember,gold].forEach((c,i)=>{
    box(0,12*i,192,12,c)
    if(i) for(let x=0;x<192;x+=2) box(x,12*i-noise(x)%4,1,1,c)
  })
  for(let i=0;i<62;i++){
    const x=i*3, h=noise(i)%26
    box(x,67-h,4,h,rim)
    box(x+1,63-h,1,4,rim)
  }
  box(0,67,192,21,ember)
  for(let i=0;i<105;i++) box((noise(i)+frame)%192,67+noise(i+12)%21,noise(i)%13,1,i%2?gold:red)
  for(const side of [-1,1]){
    ctx.save()
    ctx.translate(96,0)
    ctx.scale(side,1)
    for(const [x,y] of [[65,18],[42,30],[22,24]]){
      box(x-9,y,19,52-y+21,ink)
      for(let i=0;i<16;i++)box(x-(i>>1),y-15+i,1+2*(i>>1),1,ink)
      for(let i=0;i<4;i++)box(x-10,y+12*i,21,2,rock)
      for(let i=0;i<3;i++){
        box(x-6+i*5,y+5,2,5,red)
        box(x-6+i*5,y+7,1,3, gold)
      }
      box(x-8,y,1,72-y,rim)
    }
    for(let i=0;i<44;i++){
      const y=20+Math.sin(i/44*Math.PI)*12
      box(36+i,y,1,2,ink)
    }
    for(let i=0;i<15;i++)box(0,29+i,4+i,42-i,ink)
    for(let i=0;i<12;i++)box(0,38+i,i+1,31-i,red)
    for(let i=0;i<4;i++){
      box(i*3,51,2,18,ember)
      box(i*3,60,1,9,gold)
    }
    for(let i=0;i<8;i++){
      box(13+i,47-i*2,2,2,rim)
      box(11,48+i*3,3,2,rock)
    }
    for(let i=0;i<10;i++)box(0,69+i*2,13+i*3,2,i%2?rock:ink)
    for(let i=0;i<8;i++)box(12+i*4,68+i*2,5,2,rim)
    box(40,61,11,20,ink)
    box(38,60,15,3,rock)
    fire(45,60,4)
    box(77,58,20,30,ink)
    fire(83,58,2)
    ctx.restore()
  }
  // The portcullis keeper
  const mask=['1.............1','11...........11','121..11111..121','.1111222221111.','..11233333211..','...122222221...','...110020011...','....1022201....','....1220221....','.....12121.....','.....11111.....']
  mask.forEach((row,j)=>[...row].forEach((v,i)=>{
    if(v!=='.') box(89+i,31+j,1,1,[frame%35<2?red:gold,ink,rim,'#bc775c'][+v])
  }))
  for(let i=0;i<54;i++)box(noise(i)%192,84-((noise(i+25)+frame*(1+i%2))%79),1,1,i%2?gold:ember)
  const imp=['1.......1','12.....21','122111221','.1222221.','.1131311.','..11111..','..12121..','.1122211.','..11111..','..11.11..']
  imp.forEach((row,j)=>[...row].forEach((v,i)=>{
    if(v!=='.')box(92+i,72+j,1,1,[ink,ink,red,light][+v])
  }))
}

export function Gates(){
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(()=>{
    const ctx=ref.current?.getContext('2d')
    if(!ctx) return
    const reduced=matchMedia('(prefers-reduced-motion: reduce)')
    let frame=4
    paint(ctx,frame)
    const id=setInterval(()=>{
      if(!document.hidden && !reduced.matches) paint(ctx,++frame)
    },110)
    return ()=>clearInterval(id)
  },[])
  return <div className="gates">
    <canvas ref={ref} width={192} height={88} aria-hidden="true"/>
    <div className="gate-title">HOTTER <span>THAN</span> HECK</div>
  </div>
}
