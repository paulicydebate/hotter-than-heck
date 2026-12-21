export type ImpMood = 'idle' | 'tense' | 'happy' | 'singed' | 'descend'

export type SceneDraw = {
  t: number
  w: number
  h: number
  level: number
  mood: ImpMood
  drop: number
  reducedMotion: boolean
}


type Canvas = CanvasRenderingContext2D
const ink = '#25152f', cream = '#fff1b7', gold = '#ffb643', peach = '#ff8272'
const red = '#d93857', wine = '#80244b', plum = '#493057', mint = '#71edbd'
const sides = [-1, 1]
const round = Math.round

// Each logical pixel occupies a two by two block on the game canvas.
function brushes(ctx: Canvas) {
  function box(x:number,y:number,w:number,h:number,c:string) {
    ctx.fillStyle = c
    ctx.fillRect(round(x)*2,round(y)*2,round(w)*2,round(h)*2)
  }
  function oval(x:number,y:number,w:number,h:number,c:string) {
    for(let i=-h;i<=h;i++) {
      const r=round(w*Math.sqrt(1-(i/(h+.25))**2))
      box(x-r,y+i,2*r+1,1,c)
    }
  }
  function bead(x:number,y:number,w:number,h:number,c:string,shade=wine) {
    oval(x,y,w,h,ink)
    oval(x,y,w-1,h-1,shade)
    oval(x,y-1,w-2,h-2,c)
    box(x-w*.45,y-h*.65,Math.max(1,w/3),1,cream)
  }
  function tip(x:number,y:number,w:number,h:number,c:string,lean=0) {
    for(let i=0;i<h;i++){
      const r=round(w*(1-i/h))
      box(x-r+lean*i/h,y-i,2*r+1,1,c)
    }
  }
  function star(x:number,y:number,c:string) {
    box(x-2,y,5,1,c)
    box(x,y-2,1,5,c)
    box(x,y,1,1,cream)
  }
  function face(x:number,y:number,d:number,t:number,happy=false) {
    for(const s of sides){
      const a=x+s*d
      box(a-2,y+3,5,2,peach)
      if(happy || t%3.8>3.64) {
        box(a-1,y,3,1,ink)
        box(a,y+(happy?-1:1),1,1,ink)
      } else {
        box(a-1,y-2,3,5,ink)
        box(a-1,y-2,1,2,'white')
      }
    }
    box(x-2,y+2,5,1,ink)
    box(x-1,y+3,3,1,ink)
    box(x+1,y+3,1,2,cream)
  }
  return {box,oval,bead,tip,star,face}
}

// Sky, horizon, distant silhouette, local stone, edge light, water or lava.
const palettes = [
  '522958 ff9963 a44a60 683450 ffbc49 f75a41',
  '261946 70ded3 395183 373562 73ffdc 26759c',
  '2c184b f28d66 723862 50345d ffd171 bf4a58',
  '25204b b295ff 534382 423465 fda8dc 7960ac',
  '63204b ffcb60 b93946 81344b ffe978 ff632b',
  '501947 ff93aa a73469 672751 ffe182 ed567f',
  '192046 7ee8ab 23566a 29365b baff73 25907d',
  '57254e ff9760 ac4752 743854 ffe481 ea5555',
  '471735 ffad56 932b42 62243d ffc552 ec4126',
  '181343 a279f9 463888 32285d a0faff 6245bb',
  '371b44 fbc460 914547 632f42 fff59c e78926',
  '300d39 ff3d67 920e48 5d1949 ffdf86 ff273f',
].map(row=>row.split(' ').map(c=>'#'+c))

function landscape(ctx:Canvas,n:number) {
  const {box,oval,tip,bead,star}=brushes(ctx)
  const [sky,horizon,far,stone,light,water]=palettes[n-1]
  const gradient=ctx.createLinearGradient(0,0,0,160)
  gradient.addColorStop(0,sky)
  gradient.addColorStop(1,horizon)
  ctx.fillStyle=gradient
  ctx.fillRect(0,0,480,240)
  const noise=(i:number)=>Math.floor(1000*Math.abs(Math.sin(i*78.91+n)))
  for(let i=0;i<72;i++) box(noise(i)%240,noise(i+98)%66,1,1,light)
  if([1,2,4,10].includes(n)){
    const a=n===1?98:n===4?119:146
    oval(a,38,23,23,light)
    oval(a,38,21,21,n===10?ink:cream)
    if(n===2)oval(a+7,34,19,19,sky)
  } else if(n===6 || n===12){
    // Rose window or a heart-shaped furnace
    if(n===6){
      oval(143,44,41,41,ink)
      oval(143,44,39,39,stone)
      for(let k=0;k<16;k++){
        const a=143+29*Math.cos(k*Math.PI/8),b=44+29*Math.sin(k*Math.PI/8)
        oval(a,b,6,6,ink)
        oval(a,b,5,5,k%2?peach:gold)
        star(a,b,cream)
      }
      oval(143,44,21,21,light)
    } else {
      for(const s of sides)oval(143+s*16,34,18,18,red)
      for(let i=0;i<33;i++)box(110+i,39+i,67-2*i,1,red)
      for(const s of sides)oval(143+s*12,34,12,12,peach)
    }
  } else if([3,8,9,11].includes(n)){
    for(let j=0;j<3;j++){
      const a=97+j*33,h=j===1?18:30
      box(a,0,23,h,ink)
      for(let i=0;i<11;i++)box(a+i,h+i,23-2*i,1,ink)
      box(a+2,0,19,h,stone)
      for(let i=0;i<9;i++)box(a+2+i,h+i,19-2*i,1,stone)
      star(a+11,h-6,light)
      box(a+10,h-13,3,4,light)
    }
  }
  for(let i=0;i<26;i++){
    const x=i*10,h=10+noise(i)%32
    tip(x,85,16,h,far,6)
    if(n%2===0){
      box(x,83-h,8,h,far)
      tip(x+4,84-h,6,12,far)
      box(x+3,87-h,1,4,light)
    }
  }
  box(0,80,240,40,water)
  for(let i=0;i<90;i++) box(noise(i)%240,80+noise(i+44)%21,noise(i+35)%12+1,1,i%3?far:light)
  function candle(x:number,y:number,h:number){
    box(x-3,y-h,7,h,ink)
    box(x-2,y-h,5,h-1,gold)
    box(x-2,y-h,3,h-3,cream)
    tip(x,y-h-1,3,9,peach,2)
    tip(x,y-h-1,1,6,cream)
  }
  for(const s of sides){
    const X=(i:number)=>s===1?i:239-i
    for(let i=0;i<4;i++){
      const x=X(5+i*21),y=88-noise(i)%19
      switch(n){
        case 1: // Fruit trees rooted in the caldera
          box(x-4,y-39,9,56,ink)
          for(let j=0;j<6;j++){
            const a=x+noise(i*6+j)%25-12,b=y-35-noise(j)%26
            oval(a,b,15,13,stone)
            oval(a,b-4,13,10,'#c44455')
            oval(a-3,b-9,8,5,peach)
            bead(a+3,b+4,4,5,gold)
            box(a+3,b-2,3,2,mint)
          }
          break
        case 2:
          box(x-2,y,5,30,ink)
          if(i%2===0){
            box(x,0,1,y-22,ink)
            bead(x,y-22,7,10,mint,far)
            box(x-5,y-32,11,3,ink)
            box(x-4,y-13,9,3,ink)
          }
          for(let j=0;j<21;j++)box(x+s*j,70+6*Math.sin(Math.PI*j/21),1,2,ink)
          break
        case 3:
          oval(x,y,12,13,stone)
          box(x-12,y,25,29,stone)
          for(const a of sides)oval(x+a*5,y,3,4,ink)
          candle(x,y-13,14+i*5)
          break
        case 4:
          box(x,0,2,y-34,ink)
          bead(x,y-30,7,10,gold)
          box(x-9,y-26,19,4,ink)
          box(x-8,y-25,17,2,cream)
          bead(x,y-20,3,3,peach)
          break
        case 5:
          tip(x,94,20,52+i*6,stone)
          box(x-4,49-i*6,9,50+i*6,water)
          box(x-2,49-i*6,2,50+i*6,light)
          for(let j=0;j<4;j++)oval(x+j*4,85-j*3,7,4,cream)
          break
        case 6:
          box(x-10,0,21,90,stone)
          for(let j=0;j<5;j++){
            tip(x,25+j*12,8,10,ink)
            tip(x,24+j*12,6,8,j%2?gold:peach)
            box(x,20+j*12,1,4,cream)
          }
          break
        case 7:
          box(x-3,y-12,7,37,cream)
          bead(x,y-15,13,10,i%2?mint:'#bc79fa',far)
          oval(x+5,y-17,2,3,cream)
          box(x-13,y-10,27,2,light)
          break
        case 8:
          for(let j=0;j<4;j++){
            box(x-11,44+j*12,22,11,stone)
            for(let k=-8;k<10;k+=6){
              oval(x+k,48+j*12,2,3,ink)
              box(x+k,48+j*12,1,1,light)
            }
          }
          tip(x,42,6,13,red)
          break
        case 9:
          box(x-10,0,21,89,stone)
          for(let j=0;j<8;j++)box(x-10,j*11,21,1,ink)
          oval(x,67,9,15,ink)
          tip(x,79,7,22,water)
          tip(x,79,4,15,light)
          break
        case 10:
          tip(x,96,20,45+i*9,stone)
          tip(x,61-i*9,7,10,mint)
          box(x,0,1,15+i*6,far)
          star(x,16+i*6,cream)
          break
        case 11:
          for(let j=0;j<5+i*3;j++){
            box(x-8,94-j*4,17,4,ink)
            box(x-7,94-j*4,15,3,gold)
            box(x-4,94-j*4,3,3,cream)
          }
          bead(x,69-i*12,6,7,red)
          break
        case 12:
          tip(x,98,12,48+i*9,ink,s*8)
          tip(x,94,8,37+i*9,stone,s*8)
          oval(x,76,5,7,light)
          oval(x,76,2,5,ink)
      }
    }
  }
  // Floating dais and foreground masonry
  if(n===2 || n===9){
    for(let i=0;i<5;i++){
      box(97+i*18,90,19,12,ink)
      box(98+i*18,91,17,8,'#ac5450')
      box(98+i*18,91,17,2,gold)
      box(101+i*18,95,8,1,wine)
    }
    if(n===2)for(const s of sides)tip(143+s*44,100,8,18,ink,s*9)
  } else if(n===5 || n===7){
    for(let i=-5;i<=5;i++)bead(143+9*i,95+round(Math.cos(i/2)*3),7,4,n===5?stone:mint,far)
  } else {
    oval(143,100,54,13,ink)
    oval(143,97,52,10,stone)
    oval(143,95,50,8,light)
    oval(143,94,48,7,far)
  }
  for(let i=0;i<17;i++){
    const x=i*15-5,y=103-noise(i)%5
    box(x,y,15,22,ink)
    box(x+1,y+1,13,7,stone)
    box(x+1,y+1,13,1,light)
    box(x+2,y+3,5,1,far)
    if(i%5===0)candle(x+7,y,7)
  }
}

function boss(ctx:Canvas,n:number,t:number){
  const {box,oval,tip,bead,face,star}=brushes(ctx)
  const x=143,y=66+round(2*Math.sin(t*2.5)), flap=round(4*Math.sin(t*5))
  const lilac='#cfa4ff', blue='#634da0', jade='#218385'
  oval(x,94,31,4,ink)
  function horn(a:number,b:number,s:number){
    tip(a,b,7,17,ink,s*6)
    tip(a,b-1,5,13,gold,s*5)
    tip(a,b-5,3,9,cream,s*4)
  }
  function crown(a:number,b:number){
    for(const s of [-1,0,1]){
      tip(a+s*7,b,6,12,ink,s*3)
      tip(a+s*7,b-1,4,9,gold,s*3)
      oval(a+s*10,b-12,2,2,cream)
    }
    box(a-11,b,23,4,ink)
    box(a-10,b,21,2,gold)
    bead(a,b,3,4,red)
  }
  function wings(c:string){
    for(const s of sides){
      for(let j=0;j<3;j++){
        const a=x+s*(23+j*8),b=y+5-j*7+flap
        tip(a,b,11,20,ink,8*s)
        tip(a,b-3,8,14,c,6*s)
        oval(a+s*8,b-20,2,2,gold)
      }
    }
  }
  switch(n){
    case 1: // Pip, a pumpkin with a sprouting tail
      for(const s of sides){
        horn(x+s*17,y-11,s)
        bead(x+s*23,y+16,9,8,'#89c85b',jade)
      }
      box(x-3,y-32,7,16,ink)
      box(x-2,y-31,4,12,jade)
      bead(x+8,y-31,9,5,mint,jade)
      for(const s of [...sides,0])bead(x+s*14,y,15,s?20:24,s?'#ff8535':gold,'#c7452f')
      face(x,y,8,t)
      break
    case 2:
      for(const s of sides){
        const a=x+s*35,b=y-6+s*flap
        bead(a,y+8,6,13,red)
        bead(a,b,12,12,peach)
        tip(a,b-2,5,12,ink,s*5)
        for(let j=0;j<3;j++)bead(x+s*(30-j*6),y+18+j,5,6,red)
      }
      bead(x,y+5,28,17,peach)
      face(x,y+4,12,t)
      bead(x,y-13,19,6,blue,plum)
      box(x-14,y-24,29,11,ink)
      box(x-12,y-23,25,9,cream)
      star(x,y-19,red)
      break
    case 3:
      for(const s of sides)bead(x+s*24,y+flap,7,10,mint,jade)
      bead(x,y,22,24,cream,'#e99467')
      for(let i=-2;i<=2;i++)oval(x+i*8,y+15+(i%2)*3,5,7,cream)
      oval(x,y-19,18,6,gold)
      tip(x,y-20,10,25,red,flap)
      tip(x,y-20,7,19,gold,flap)
      tip(x,y-20,4,12,cream)
      face(x,y,9,t)
      break
    case 4:
      wings(blue)
      for(const s of sides){
        tip(x+s*14,y-6,11,26,ink,s*8)
        tip(x+s*14,y-8,8,20,peach,s*7)
      }
      bead(x,y,22,18,lilac,blue)
      face(x,y,9,t)
      bead(x,y+19,10,9,gold)
      box(x-8,y+21,17,2,ink)
      break
    case 5:
      for(const s of sides){
        bead(x+s*20,y-12,10,10,'#fc9762')
        bead(x+s*20,y-12,6,6,red)
      }
      bead(x,y,26,21,'#fc9762')
      oval(x,y+6,13,8,cream)
      face(x,y,10,t,true)
      box(x-11,y-25,22,7,ink)
      box(x-10,y-24,20,5,cream)
      for(let i=-4;i<=4;i++)bead(x+i*7,y+20+round(Math.sin(i+t)*3),7,6,'#cafff6',jade)
      break
    case 6:
      for(const s of sides){
        bead(x+s*22,y+12,13,15,peach)
        bead(x+s*25,y-9+flap,19,20,red)
        bead(x+s*29,y-11+flap,10,12,gold)
        bead(x+s*29,y-11+flap,5,7,plum)
        horn(x+s*7,y-14,s)
      }
      bead(x,y+10,10,17,gold)
      bead(x,y-4,16,15,cream)
      face(x,y-4,6,t)
      break
    case 7:
      for(const s of sides)bead(x+s*21,y+17,11,8,mint,jade)
      bead(x,y+6,23,16,mint,jade)
      bead(x,y-12,32,18,lilac,blue)
      for(let i=-2;i<=2;i++)oval(x+i*11,y-19+(i%2)*4,4,3,cream)
      for(const s of sides){
        bead(x+s*14,y,9,9,mint,jade)
        oval(x+s*14,y,5,5,cream)
      }
      face(x,y,14,t)
      break
    case 8:
      bead(x,y+16,26,14,wine,plum)
      for(const s of sides)bead(x+s*17,y+24,9,5,peach)
      for(const s of [...sides,0]){
        const a=x+s*25,b=y+(s?s*flap:-9)
        for(const d of sides)tip(a+d*9,b,8,25,ink,d*5)
        bead(a,b,17,16,s?peach:gold)
        oval(a,b+5,9,6,cream)
        face(a,b,6,t+s*.5)
        bead(a,b+16,5,4,gold)
      }
      break
    case 9:
      for(const s of sides){
        bead(x+s*29,y+9+s*flap,10,12,red)
        bead(x+s*29,y+4+s*flap,8,5,peach)
      }
      bead(x,y+3,25,22,'#ad7783',plum)
      box(x-17,y+7,35,11,ink)
      for(let i=-2;i<=2;i++)tip(x+i*6,y+16,2,7+(i%2)*2,gold)
      for(let i=-1;i<=1;i++)bead(x+i*11,y-25+(i%2)*5,11,10,cream,'#d99872')
      box(x-15,y-20,31,7,cream)
      face(x,y-5,10,t)
      break
    case 10:
      for(const s of sides){
        tip(x+s*14,y,12,32,ink,s*7)
        tip(x+s*14,y-4,9,23,lilac,s*6)
        bead(x+s*25,y+10,12,8,blue,plum)
        star(x+s*34,y+flap,cream)
      }
      bead(x,y,24,20,lilac,blue)
      oval(x,y-12,6,6,cream)
      oval(x+2,y-14,5,5,lilac)
      face(x,y+2,9,t)
      for(const s of sides)for(let j=0;j<2;j++)box(x+s*20-5,y+3+j*4,11,1,ink)
      break
    case 11:
      box(x-29,y,59,24,ink)
      box(x-27,y,55,22,gold)
      box(x-22,y,45,19,wine)
      oval(x,y+9,13,6,peach)
      for(let i=-3;i<=3;i++)tip(x+i*7,y+17,3,6,cream)
      bead(x,y-10+flap,30,15,gold)
      box(x-26,y-17+flap,53,13,'#b7643f')
      face(x,y-10+flap,10,t)
      crown(x,y-24+flap)
      break
    case 12:
      wings(red)
      for(const s of sides){
        horn(x+s*20,y-8,s)
        bead(x+s*10,y-21,7,21,cream,peach)
        oval(x+s*10,y-23,3,14,peach)
        bead(x+s*14,y+18,11,8,red)
      }
      bead(x,y,24,19,cream,peach)
      crown(x,y-17)
      face(x,y,9,t)
      bead(x,y+19,7,7,red)
      star(x,y+19,cream)
  }
}

// Cache static scenery between animation frames.
const backgrounds = new Map<number,HTMLCanvasElement>()
export function drawHellBackdrop(ctx:Canvas,level:number,scene:SceneDraw){
  const n=Math.min(12,Math.max(1,Math.round(level)))
  let bg=backgrounds.get(n)
  if(!bg){
    bg=document.createElement('canvas')
    bg.width=480
    bg.height=240
    landscape(bg.getContext('2d')!,n)
    backgrounds.set(n,bg)
  }
  ctx.save()
  ctx.beginPath()
  ctx.rect(0,0,480,240)
  ctx.clip()
  ctx.drawImage(bg,0,0)
  const t=scene.reducedMotion?0:Math.floor(scene.t*12)/12
  boss(ctx,n,t)
  const {star}=brushes(ctx)
  for(let i=0;i<10;i++)star((i*67+13)%239,98-(i*41+8*t)%95,palettes[n-1][4])
  ctx.restore()
}

export function drawHellElevator(ctx:Canvas,scene:SceneDraw){
  const {box,bead,tip,face,star}=brushes(ctx)
  const t=scene.reducedMotion?0:Math.floor(scene.t*12)/12
  const x=53,b=94+round(scene.drop/2),happy=scene.mood==='happy'
  const y=b-20+round(Math.sin(t*4)*(happy?3:1))
  for(const s of sides){
    const a=x+s*23
    box(a-1,0,3,b,ink)
    for(let i=b;i>0;i-=6)box(a-1,i,2,3,gold)
    bead(a,b-2,4,5,gold)
    tip(x+s*10,y,6,18,ink,s*4)
    tip(x+s*10,y-3,4,12,cream,s*4)
    bead(x+s*7,b-4,5,4,plum)
  }
  bead(x,y+10,10,9,'#37c8b6',plum)
  bead(x,y,14,12,scene.mood==='singed'?'#a5809e':peach,red)
  face(x,y,6,t,happy)
  box(x-10,y+10,21,3,gold)
  box(x-17,y+12,10,3,gold)
  if(scene.mood==='tense'||scene.mood==='descend')bead(x+13,y-7,3,4,mint)
  if(happy)star(x,y-17,cream)
  if(scene.mood==='singed')tip(x,y-11,5,13,gold,3)
  box(x-29,b,59,9,ink)
  box(x-27,b+1,55,2,cream)
  box(x-26,b+3,53,4,wine)
  for(let i=-2;i<=2;i++)box(x+i*11-1,b+4,3,2,gold)
}

export function drawHellLevel(ctx:Canvas,level:number,scene:SceneDraw){
  drawHellBackdrop(ctx,level,scene)
  drawHellElevator(ctx,scene)
}
