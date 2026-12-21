export type ImpMood = 'idle' | 'tense' | 'happy' | 'singed' | 'descend'

export type SceneDraw = {
  t: number
  w: number
  h: number
  level: number
  mood: ImpMood
  drop: number
  skin?: string
  reducedMotion: boolean
}

type Canvas = CanvasRenderingContext2D
const black='#100d1b', bone='#ffe0a0'
const sides=[-1,1]
const {floor,round,sin,abs}=Math
// One sprite pixel is three physical pixels. Ramps run from shadow to fire.
const ramps=[
 '38162b 722039 b73a36 f87536 ffd574',
 '132037 194059 167180 3bcdc1 b8ffdd',
 '2b1a36 614052 a67667 e5ae75 fff0bd',
 '251a40 432d65 765399 c482dc ffdbeb',
 '45142a 88182b d33222 ff771b ffee78',
 '380d2d 720e38 b91a47 ff5260 ffb478',
 '152634 244545 46764a 99bf40 e6ff8a',
 '38152d 73203a c13835 f66840 ffc670',
 '341a27 662533 ab3e2e f6822a ffd575',
 '171737 282659 474993 6e9efc bcedff',
 '341729 64303a a65932 eea431 fff094',
 '350c23 760d29 c30f2b ff4326 ffc75b',
].map(r=>r.split(' ').map(v=>'#'+v))

function pen(ctx:Canvas){
  function rect(x:number,y:number,w:number,h:number,c:string){
    ctx.fillStyle=c
    ctx.fillRect(round(x)*3,round(y)*3,round(w)*3,round(h)*3)
  }
  function dot(x:number,y:number,c:string){rect(x,y,1,1,c)}
  function line(x:number,y:number,u:number,v:number,c:string){
    const count=Math.max(abs(x-u),abs(y-v),1)
    for(let i=0;i<=count;i++)dot(x+(u-x)*i/count,y+(v-y)*i/count,c)
  }
  function disc(x:number,y:number,r:number,c:string){
    for(let j=-r;j<=r;j++){
      const w=floor(Math.sqrt(r*r-j*j))
      rect(x-w,y+j,2*w+1,1,c)
    }
  }
  // Half sprites are drawn from the center seam outwards.
  function sprite(x:number,y:number,rows:string[],colors:string[],mirror=1){
    rows.forEach((row,j)=>{
      for(let i=0;i<row.length;i++)if(row[i]!=='.'){
        const c=colors[Number(row[i])]
        dot(x+i*mirror,y+j,c)
        if(mirror===1 && i)dot(x-i,y+j,c)
      }
    })
  }
  return {rect,dot,line,disc,sprite}
}

function terrain(ctx:Canvas,n:number){
  const {rect,line,disc,dot}=pen(ctx)
  const [dark,mid,lit,hot,fire]=ramps[n-1]
  const rnd=(i:number)=>floor(abs(sin(78.3*i+n)*7192))
  rect(0,0,160,80,dark)
  for(let i=0;i<3;i++){
    const y=20+i*14,c=[mid,lit,hot][i]
    rect(0,y,160,60-y,c)
    for(let x=0;x<160;x++)for(let j=1;j<=5;j++)
      if((x+j)%2===0 && rnd(x+j)>j*950)dot(x,y-j,c)
  }
  const moon=[1,2,4,7,10,12].includes(n)
  if(moon){
    const a=n===12?99:67
    disc(a,28,15,hot)
    disc(a,28,13,fire)
    if(n===10 || n===12)disc(a,28,11,black)
    if(n===2 || n===4)disc(a+4,24,12,mid)
  }
  for(let i=0;i<55;i++)rect(rnd(i)%160,18+rnd(i+5)%29,3+rnd(i+3)%21,1,i%3?mid:lit)
  for(let i=0;i<2;i++){
    const c=i?dark:mid
    for(let x=0;x<160;x++){
      const y=round(44+i*8+4*sin(x*.15+n)+3*sin(x*.36)+rnd(x)%4)
      rect(x,y,1,65-y,c)
      if(x%9===0 && n!==7){
        const h=6+rnd(x+i)%14
        rect(x,y-h,5,h+5,c)
        for(let j=0;j<6;j++)rect(x+floor(j/2),y-h-j,5-2*floor(j/2),1,c)
        rect(x+2,y-h+3,1,3,hot)
      }
    }
  }
  // Light well
  // Backlight the silhouettes against the distant spires.
  for(let j=0;j<22;j++){
    const w=round(Math.sqrt(22*22-j*j))
    for(const s of sides){
      for(let k=-w;k<=w;k++){
        const d=k*k+j*j
        if(d<210 || (d<340 && (k+j)%2===0) || (k%3===0 && j%3===0))
          dot(99+k,43+s*j,d<135?hot:lit)
      }
    }
  }
  rect(0,57,160,23,lit)
  for(let i=0;i<165;i++)rect(rnd(i)%160,57+rnd(i+75)%14,1+rnd(i+6)%10,1,i%3?mid:hot)
  for(const s of sides){
    const X=(i:number)=>s<0?i:159-i
    for(let j=0;j<3;j++){
      const x=X(j*18+4),y=12+rnd(j+s)%19
      if(n===1 || n===7){
        for(let k=0;k<5;k++){
          const a=x+round(3*sin(k*3)),b=58-k*10
          for(let l=0;l<5-k;l++)line(a+l,b,x+l+3*sin((k+1)*3),b-11,black)
          for(const d of sides){
            line(a,b,a+9*d,b-5,black)
            line(a+d*7,b-4,a+d*6,b-11,black)
            line(a+d*9,b-5,a+d*13,b-12,black)
          }
        }
        if(n===1){
          rect(x+8,24,1,13,black)
          disc(x+8,38,2,black)
          rect(x+7,40,3,6,black)
        }
      }else if([3,4,6,8,11,12].includes(n)){
        rect(x-4,0,9,60,black)
        rect(x-2,0,5,58,dark)
        rect(x+3,0,1,58,mid)
        for(let k=0;k<8;k++)rect(x-3,k*8,7,1,black)
        for(let k=0;k<12;k++)rect(x-12+k,0,25-k*2,9+k,black)
        if(n===3 || n===8){
          for(let k=0;k<5;k++){
            const a=x-8+k*4
            disc(a,53,2,black)
            rect(a-1,53,3,1,hot)
            dot(a,53,black)
            rect(a-1,55,3,6,black)
          }
        }
        if(n===6 || n===12){
          rect(x,19,1,18,hot)
          rect(x-3,30,7,1,hot)
        }
      }else if(n===5 || n===9){
        rect(x-5,y,11,40,black)
        rect(x-6,y,13,2,dark)
        rect(x-3,y+4,7,37,mid)
        rect(x-2,y+5,4,36,hot)
        rect(x-1,y+6,1,36,fire)
      }else{
        for(let k=0;k<32;k++)rect(x-floor(k/5),y+k,1+2*floor(k/5),1,black)
        line(x,y,x+6,y+31,lit)
      }
    }
  }
  for(let x=0;x<160;x++){
    const y=65+rnd(floor(x/4))%3
    rect(x,y,1,80-y,black)
    rect(x,y,1,1,lit)
    rect(x,y+1,1,1+rnd(x)%4,dark)
    if(x%7===0)rect(x,y,1,6,black)
  }
  for(let i=0;i<70;i++)rect(rnd(i)%160,70+rnd(i+90)%10,rnd(i+3)%5,1,dark)
  // Raised obsidian shelf
  for(let j=0;j<8;j++)rect(75-j,61+j,49+j*2,1,j===0?hot:j<3?mid:black)
  for(let i=0;i<13;i++)rect(77+4*i,62,1,2,black)
}

// Bone, hood, hound and crowned masks. 5 marks a luminous eye.
const skull=['033320','3334320','223330','100020','105500','210010','02330','00320','0020']
const hood=['100','2100','12100','011200','0012100','5001210','05001200','00001210','10000120','010001100']
const hound=['....0','...020','..0220','012320','122210','012100','005510','120000','3210','0020','430']
const helm=['0....0','20..03','320032','2323210','1322100','012100','005500','100010','210120','21010','0100']
const plate=['111100','0222100320','210002333210','122211022110','011100100000','222210.01120','100010.01210','12210..0010','0110...0320','22120..0100','011100','102210','100110','00.010','...0220']
const robe=['222100','0112100','00112210','01001110','02100100','0121010','1012010','1001100','2100110','2100110','12100110','01100120','01210010','001100110','011010010','0100100010']
const wing=['..............00','............021','..........02310','........0232100','......022100110','....02110111010','..02110110111010','0210110110011010','11011101110110100','10111011110111010','01110011110011100','01100011110001110','01000011100000110','00...011000...010','.....0100......00','.....00']
function demon(ctx:Canvas,n:number,t:number,mood:ImpMood){
  const {rect,dot,line,disc,sprite}=pen(ctx)
  const [dark,mid,lit,hot,fire]=ramps[n-1]
  const x=99,beat=round(sin(t*3)),flap=round(sin(t*6)*3)
  const strike=Math.max(0,sin(t*2.4+1))**5
  const y=38+beat+(mood==='happy'?2:0)
  const colors=[black,mid,lit,hot,bone,fire]
  const ivory=[black,'#593546','#ad7054','#e8b781',bone,fire]
  const cloth=[black,mid,lit,hot,hot,fire]
  const open=round(strike*4)
  function jaws(a:number,b:number){
    rect(a-3,b,7,open+3,black)
    for(const s of sides){
      rect(a+2*s,b,1,2,bone)
      dot(a+s,b+open+1,hot)
    }
    rect(a-2,b+open+2,5,1,lit)
  }
  function horns(a:number,b:number,r:number){
    for(const s of sides){
      for(let i=0;i<=r;i++){
        const k=a+s*(4+round(5*sin(i/r*2.4)))
        const j=b-i+round(2*sin(i/r*4))
        disc(k,j,i<r/2?2:1,black)
        line(k,j,k+s*(i<r/2?2:0),j,i%3===0?lit:bone)
      }
    }
  }
  function blade(a:number,b:number,s:number){
    const u=a+s*(6+open*2),v=b-15+open*4
    for(let i=-1;i<2;i++)line(a+i,b,u+i,v,i?black:lit)
    line(u,v,u-s*7,v-2,bone)
    line(u-s*7,v-2,u-s*13,v+3,bone)
    line(u-s*13,v+3,u-s*14,v+7,hot)
    line(u,v+1,u-s*10,v+1,black)
    disc(a,b,2,black)
    dot(a,b,fire)
  }
  function wings(){
    for(const s of sides){
      ctx.save()
      ctx.translate(x*3,(y+3)*3)
      ctx.scale(s,1)
      wing.forEach((row,j)=>{
        for(let i=0;i<row.length;i++)if(row[i]!=='.')
          dot(i+4,j-8+round(flap*i/15),cloth[Number(row[i])])
      })
      ctx.restore()
    }
  }
  function flame(a:number,b:number,h:number){
    for(let j=0;j<h;j++){
      const w=floor(4*(1-j/h)),k=a+round(sin(j*.6+t*6)*j/6)
      rect(k-w,b-j,2*w+1,1,hot)
      if(w>0)rect(k-w+1,b-j,2*w-1,1,fire)
    }
  }
  switch(n){
    case 1:
      sprite(x,y+8,robe,cloth)
      for(const s of sides){
        for(let i=0;i<3;i++){
          line(x+s*4,y+3,x+s*(12+open),y-5+i,black)
          line(x+s*(12+open),y-5+i,x+s*13,y-11,black)
        }
        for(let i=0;i<3;i++){
          const a=x+s*(6+3*i)
          line(a,y+1-3*i,a-s*2,y-5-3*i,black)
          dot(a-s*2,y-5-3*i,fire)
        }
      }
      sprite(x,y,skull,ivory)
      jaws(x,y+7)
      break
    case 2:
      sprite(x,y+7,robe,cloth)
      sprite(x,y-1,hood,colors)
      blade(x-8,y+12,-1)
      for(let i=0;i<3;i++)rect(x-13+i*8,59+i,8,1,hot)
      break
    case 3:
      for(const s of sides){
        for(let i=0;i<4;i++){
          const a=x+s*(8+i*2),b=y+16-open-i%2*3
          line(a,58,a+s*2,b,black)
          line(a,57,a+s*2,b+1,bone)
          dot(a+2*s,b,hot)
        }
      }
      sprite(x,y+7,plate,ivory)
      sprite(x,y,skull,ivory)
      jaws(x,y+6)
      break
    case 4:
      wings()
      sprite(x,y+5,plate,cloth)
      sprite(x,y-2,hound,colors)
      jaws(x,y+6)
      break
    case 5:
      for(const s of sides){
        disc(x+8*s,y+12,5,black)
        disc(x+8*s,y+12,4,mid)
        flame(x+10*s,y+14,8+open*2)
      }
      sprite(x,y+8,plate,colors)
      horns(x,y+3,9)
      sprite(x,y,hound,colors)
      jaws(x,y+8)
      break
    case 6:
      disc(x,y,10,hot)
      disc(x,y,9,dark)
      for(let i=0;i<12;i++)dot(x+8*sin(i*.524+t),y+8*Math.cos(i*.524+t),fire)
      sprite(x,y+7,robe,colors)
      sprite(x,y,hood,ivory)
      for(const s of sides){
        line(x+s*4,y+9,x+s*12,y+6-open,black)
        flame(x+s*12,y+6-open,6+beat)
      }
      break
    case 7:{
      for(let i=0;i<19;i++){
        const a=x+round(7*sin(i*.4+t*3)),b=58-i
        disc(a,b,5,black)
        disc(a,b,4,mid)
        rect(a-2,b,4,1,i%3?lit:hot)
        line(a+4,b,a+7,b-4,black)
      }
      const a=x+round(7*sin(7.2+t*3))
      sprite(a,34,hound,colors)
      jaws(a,42)
      line(a,45+open,a-6,46+open*2,hot)
      break
    }
    case 8:
      sprite(x,y+8,plate,cloth)
      for(const s of [-1,1,0]){
        const a=x+s*11,b=y+(s?3+s*beat:-3)
        sprite(a,b,hound,s?colors:ivory)
        jaws(a,b+8)
      }
      break
    case 9:
      sprite(x,y+8,plate,ivory)
      sprite(x,y,helm,colors)
      line(x-7,y+16,x-13-open,y+1+open*3,bone)
      rect(x-19-open,y-3+open*3,12,7,black)
      rect(x-18-open,y-2+open*3,10,4,mid)
      rect(x-18-open,y-2+open*3,10,1,fire)
      break
    case 10:
      wings()
      sprite(x,y+6,robe,cloth)
      sprite(x,y-3,hood,ivory)
      blade(x+7,y+11,1)
      break
    case 11:
      sprite(x,y+8,plate,colors)
      horns(x,y+4,7)
      sprite(x,y,skull,ivory)
      for(let i=-2;i<=2;i++)rect(x+i*2,y-4+abs(i),1,5,fire)
      for(const s of sides){
        const a=x+s*(13+flap)
        line(x+s*6,y+9,a,y+7,hot)
        line(a,y+7,a,y+16+open,hot)
        disc(a,y+16+open,4,black)
        rect(a-3,y+15+open,7,1,fire)
      }
      break
    case 12:
      wings()
      sprite(x,y+8,plate,colors)
      horns(x,y+3,11)
      sprite(x,y-2,helm,ivory)
      for(const s of sides)flame(x+s*10,y+16,9+open*2)
      jaws(x,y+6)
  }
}

const backgrounds=new Map<number,HTMLCanvasElement>()
export function drawHellBackdrop(ctx:Canvas,level:number,scene:SceneDraw){
  const n=Math.min(12,Math.max(1,round(level)))
  let bg=backgrounds.get(n)
  if(!bg){
    bg=document.createElement('canvas')
    bg.width=480
    bg.height=240
    terrain(bg.getContext('2d')!,n)
    backgrounds.set(n,bg)
  }
  ctx.save()
  ctx.beginPath()
  ctx.rect(0,0,480,240)
  ctx.clip()
  ctx.drawImage(bg,0,0)
  const t=scene.reducedMotion?0:floor(scene.t*10)/10
  const {dot,rect,line,disc}=pen(ctx)
  const [,mid,lit,hot,fire]=ramps[n-1]
  for(let i=0;i<32;i++){
    const x=(i*37+t*7)%160
    rect(x,57+i%8,2+i%5,1,i%3?hot:fire)
    dot((i*71+sin(t+i)*4)%160,65-(i*23+t*(3+i%4))%64,i%3?hot:fire)
  }
  for(const a of [9,54,138,155]){
    const h=14+(a*19)%22
    const swing=sin(t*1.8+a)*3
    for(let i=0;i<h;i++){
      const u=a+round(swing*i/h)
      rect(u-1,i,3,1,black)
      if(i%4===1)dot(u,i,mid)
    }
    const k=a+round(swing)
    if(n===4){
      disc(k,h,4,black)
      rect(k-5,h+2,11,2,black)
      rect(k-4,h+2,8,1,lit)
      dot(k+round(swing/2),h+4,fire)
    }else{
      line(k,h,k,h+5,black)
      line(k,h+5,k+3,h+3,black)
      rect(k+3,h+1,1,3,black)
    }
  }
  for(const a of [16,65,131,151]){
    rect(a-2,57,5,11,black)
    rect(a-4,56,9,3,black)
    rect(a-3,57,7,1,mid)
    for(let j=-2;j<=2;j++){
      const h=round(5+sin(t*7+j+a)*2-abs(j))
      rect(a+j,56-h,1,h,hot)
      rect(a+j,57-h/2,1,h/2,fire)
    }
  }
  demon(ctx,n,t,scene.mood)
  ctx.restore()
}

export function drawHellElevator(ctx:Canvas,scene:SceneDraw){
  const {rect,line,sprite,dot}=pen(ctx)
  const t=scene.reducedMotion?0:floor(scene.t*10)/10
  const b=62+round(scene.drop/3),x=34
  const hit=scene.mood==='singed',win=scene.mood==='happy'
  const y=b-17+round(sin(4*t))+(hit?2:0)
  const palette=scene.skin==='frost'?['#293873','#488ed0','#80efff']:
    scene.skin==='venom'?['#215147','#63b83a','#cbff61']:
    scene.skin==='void'?['#532173','#a247ca','#ef89ff']:['#55223b','#aa3040','#ff6635']
  const c=[black,...palette,bone,hit?'#ff411f':'#feea82']
  for(const s of sides){
    const a=x+s*14
    rect(a-1,0,3,b,black)
    for(let j=b;j>0;j-=4)rect(a,j,1,2,'#98524a')
    line(a,b-4,x+s*9,b,black)
  }
  for(let j=0;j<8;j++)rect(x-6-j/2+sin(t*6+j*.7),y+7+j,6,1,j%3?c[2]:c[1])
  sprite(x,y+6,['1110','12210','21210','01100','23210','01010','01.10','01.10','00.000'],c)
  sprite(x,y,['....0','0..03','21032','23210','11110','00500','0100','010'],c)
  const a=x+(win?3:10),v=y+(win?-5:scene.mood==='tense'?1:7)
  line(x+4,y+11,a,v,bone)
  line(x+5,y+11,a+1,v,c[3])
  rect(x+3,y+10,5,1,black)
  if(hit)for(let j=0;j<5;j++)dot(x+j*2-4,y-(t*9+j*3)%7,c[3])
  rect(x-17,b,35,5,black)
  rect(x-16,b,33,1,c[3])
  for(let j=-3;j<=3;j++)rect(x+j*4,b+2,2,1,c[2])
}

export function drawHellLevel(ctx:Canvas,level:number,scene:SceneDraw){
  drawHellBackdrop(ctx,level,scene)
  drawHellElevator(ctx,scene)
}

