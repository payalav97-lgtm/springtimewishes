/* Timer holds elapsed listening time only. Background suspension pauses it. */
(function(global){
  'use strict';
  class SessionClock{
    constructor(seconds=180){this.reset(seconds);}
    reset(seconds=this.total/1000){this.total=Math.max(1,Math.min(3600,Number(seconds)||180))*1000;this.elapsed=0;this.startedAt=null;this.completed=false;}
    start(now){if(this.completed)return false;if(this.startedAt===null)this.startedAt=now;return true;}
    pause(now){if(this.startedAt!==null){this.elapsed=Math.min(this.total,this.elapsed+Math.max(0,now-this.startedAt));this.startedAt=null;}if(this.elapsed>=this.total)this.completed=true;}
    read(now){const elapsed=Math.min(this.total,this.elapsed+(this.startedAt===null?0:Math.max(0,now-this.startedAt)));return {running:this.startedAt!==null,elapsed,remaining:Math.max(0,this.total-elapsed),progress:elapsed/this.total,finished:elapsed>=this.total};}
  }
  global.AftertoneSessionClock=SessionClock;
})(typeof window!=='undefined'?window:globalThis);
