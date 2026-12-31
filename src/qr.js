/* Small QR encoder: byte mode, level L, versions 1 to 5 (up to 106 characters). Returns rows of booleans or null. */
function qrMatrix(text){
  const bytes=[...new TextEncoder().encode(text)], DATA=[19,34,55,80,108], EC=[7,10,15,20,26];
  const v=DATA.findIndex(d=>bytes.length+2<=d); if(v<0) return null;
  const nD=DATA[v], nE=EC[v], n=21+v*4, bits=[];
  const put=(x,l)=>{for(let i=l-1;i>=0;i--)bits.push(x>>i&1)};
  put(4,4); put(bytes.length,8); bytes.forEach(b=>put(b,8));
  for(let i=0;i<4&&bits.length<nD*8;i++)bits.push(0);
  while(bits.length%8)bits.push(0);
  const cw=[]; for(let i=0;i<bits.length;i+=8)cw.push(parseInt(bits.slice(i,i+8).join(''),2));
  for(let p=0;cw.length<nD;p++)cw.push(p%2?17:236);
  const exp=[],log=[]; for(let i=0,x=1;i<255;i++){exp[i]=x;log[x]=i;x<<=1;if(x>255)x^=285}
  const mul=(a,b)=>a&&b?exp[(log[a]+log[b])%255]:0;
  let gen=[1];
  for(let i=0;i<nE;i++){const g=Array(gen.length+1).fill(0);gen.forEach((c,j)=>{g[j]^=c;g[j+1]^=mul(c,exp[i])});gen=g}
  const rem=cw.concat(Array(nE).fill(0));
  for(let i=0;i<nD;i++){const f=rem[i];if(f)gen.forEach((c,j)=>rem[i+j]^=mul(c,f))}
  const all=cw.concat(rem.slice(nD));
  const M=Array.from({length:n},()=>Array(n).fill(null));
  const finder=(r,c)=>{for(let i=-1;i<8;i++)for(let j=-1;j<8;j++){const y=r+i,x=c+j;if(y<0||x<0||y>=n||x>=n)continue;
    const d=Math.max(Math.abs(i-3),Math.abs(j-3));M[y][x]=d!==2&&d<4}};
  finder(0,0);finder(0,n-7);finder(n-7,0);
  if(v){const a=n-7;for(let i=-2;i<3;i++)for(let j=-2;j<3;j++)M[a+i][a+j]=Math.max(Math.abs(i),Math.abs(j))!==1}
  for(let i=8;i<n-8;i++)M[6][i]=M[i][6]=i%2===0;
  const mask=0; let f=(1<<3|mask),d=f<<10; for(let i=14;i>=10;i--)if(d>>i&1)d^=0x537<<(i-10);
  f=(f<<10|d)^0x5412;
  for(let i=0;i<15;i++){const b=!!(f>>i&1);
    if(i<6)M[i][8]=b;else if(i<8)M[i+1][8]=b;else M[n-15+i][8]=b;
    if(i<8)M[8][n-1-i]=b;else if(i<9)M[8][7]=b;else M[8][14-i]=b}
  M[n-8][8]=true;
  let k=0;const total=all.length*8;
  for(let c=n-1,up=true;c>0;c-=2,up=!up){if(c===6)c--;
    for(let t=0;t<n;t++){const y=up?n-1-t:t;for(let x=c;x>c-2;x--)if(M[y][x]===null){
      const b=k<total?all[k>>3]>>(7-k%8)&1:0;k++;M[y][x]=!!(b^((y+x)%2===0?1:0))}}}
  return M;
}
