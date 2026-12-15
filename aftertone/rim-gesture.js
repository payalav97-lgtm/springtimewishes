(function(root){
  'use strict';
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function geometry(width,height,mobile=false){
    const scale=Math.max(width/1260,height/1100);
    const x=(width-1260*scale)*(mobile?.5:.56);
    const y=(height-1100*scale)*(mobile?.5:.46);
    return {cx:x+609*scale,cy:y+534*scale,rx:491*scale,ry:385*scale,width,height};
  }
  function position(x,y,g){
    const nx=(x-g.cx)/g.rx,ny=(y-g.cy)/g.ry;
    const radius=Math.hypot(nx,ny),angle=Math.atan2(ny,nx);
    const tolerance=clamp(30/Math.min(g.rx,g.ry),.12,.30);
    const error=Math.abs(radius-1);
    const contact=error>tolerance?0:1-Math.pow(error/tolerance,2);
    return {radius,angle,contact};
  }
  function angleDelta(a,b){return Math.atan2(Math.sin(a-b),Math.cos(a-b));}
  class Tracker{
    constructor(){this.reset();}
    reset(){this.previous=null;this.speed=0;this.contact=0;this.angle=0;this.lastMove=0;this.travel=0;}
    begin(p,time){this.reset();this.previous={...p,time};this.contact=p.contact;this.angle=p.angle;this.lastMove=time;}
    move(p,time){
      if(!this.previous){this.begin(p,time);return;}
      const dt=(time-this.previous.time)/1000;
      if(dt<.002)return;
      const delta=angleDelta(p.angle,this.previous.angle);
      const continuous=p.contact>0&&this.previous.contact>0&&dt<.22&&Math.abs(delta)<.85;
      const target=continuous?clamp(Math.abs(delta)/dt,0,8):0;
      const smoothing=1-Math.exp(-dt/.085);
      this.speed+= (target-this.speed)*smoothing;
      if(continuous)this.travel+=Math.abs(delta);
      this.contact=p.contact;this.angle=p.angle;this.lastMove=time;
      this.previous={...p,time};
    }
    sample(time){
      const idle=Math.max(0,time-this.lastMove);
      const freshness=idle<90?1:Math.exp(-(idle-90)/70);
      return {speed:this.speed*freshness,contact:idle>400?0:this.contact,pressure:.55,angle:this.angle};
    }
  }
  const api={geometry,position,angleDelta,Tracker};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  root.AftertoneGesture=api;
})(typeof window!=='undefined'?window:globalThis);
