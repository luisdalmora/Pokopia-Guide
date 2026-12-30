// Heights are the Y of the first free block above each exposed face.
// Each column is ordered from the sky down and ends in a zero.
const palette = [
 '367498','4daac9','b7d878','9acd75','cfb882','d9c895','b49974','f4dd99',
 '84c682','aa966f','d8ac78','99b981','99d983','c09173','92796d','9d91aa',
 'd1b173','cbb297','d8ccad','849591','b0ce8a','c6bda9','bcd97c','f1e2bd',
 'dfcd9c','e3bb89','cac6ba','a89381','afa594','d5bd91','b79675','d3cac0'
].map(hex=>[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)));

export function terrain(data, bounds, ceiling=128) {
  const {w,h}=bounds, n=w*h;
  const height=new Uint8Array(n), material=new Uint8Array(n), depth=new Uint8Array(n);
  let pos=0;
  for(let i=0;i<n;i++){
    while(data[pos]){
      const y=data[pos++], m=data[pos++];
      if(y>ceiling)continue;
      if(!height[i]){ height[i]=y; material[i]=m; }
      else if(material[i]===1 && !depth[i])depth[i]=height[i]-y;
    }
    pos++;
  }
  if(pos!==data.length)throw Error('Invalid map');
  const pixels=new Uint8ClampedArray(n*4);
  for(let i=0;i<n;i++){
    const y=height[i],m=material[i],water=m===1;
    const left=i%w?height[i-1]:0,up=i>=w?height[i-w]:0;
    const shadow=Math.min(1,Math.max(left-y,up-y,0)*.29);
    const ridge=Math.min(1,Math.max(y-left,y-up,0)*.36);
    const tint=water?1.2-Math.min(24,depth[i]||24)*.016:
      .97+Math.min(.13,(y-34)*.005)-shadow*.25+ridge*.12;
    for(let c=0;c<3;c++)pixels[i*4+c]=m?palette[m][c]*tint:palette[0][c];
    pixels[i*4+3]=m?255:0;
  }
  return pixels;
}

export function projectField(pin,bounds){
  return {...pin,left:100*(pin.x+.5-bounds.x)/bounds.w,top:100*(pin.z+.5-bounds.z)/bounds.h};
}
