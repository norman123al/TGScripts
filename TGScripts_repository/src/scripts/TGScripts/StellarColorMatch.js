#engine v8
#ifndef SCM_LIBRARY
#feature-id StellarColorMatch : TG Scripts > Stellar Color Match
#feature-info Match the saturation of stars to a stretched starless image. Review the Screen composite and create a new image or apply it to the starless view.
#endif
#include <pjsr/controls/ImageView.js>

/* Stellar Color Match 0.6.5 | TG Scripts | PixInsight V8
 * Inputs are registered, nonlinear RGB main views. Previews use private copies.
 * This product is based on software from the PixInsight project, developed by
 * Pleiades Astrophoto and its contributors (https://pixinsight.com/).
 */
const SCM_TITLE = 'Stellar Color Match';
const SCM_VERSION = '0.6.5';
const SCM_FILE = #__FILE__;
const SCM_INTERVAL = 0.75;

function scmDefaults() {
   return { auto:true, relative:1, gain:1, green:0.80, magenta:0.80, roi:null, optimize:0, goal:0.70, mask:null };
}
function scmCheck(ok,message) { if (!ok) throw new Error(message); }
function scmValid(v) { return v && !v.isNull; }
function scmClose(w) { if (scmValid(w)) w.forceClose(); }
function scmClamp(x) { return Math.min(1,Math.max(0,x)); }
function scmRGB(v) {
   return scmValid(v) && v.isMainView && v.image.colorSpace===ColorSpace.RGB &&
      v.image.numberOfChannels===3 && !v.image.isComplex;
}
function scmGray(v) {
   return scmValid(v) && v.isMainView && !v.image.isColor && v.image.numberOfChannels===1 && !v.image.isComplex;
}
function scmSettingsValid(o) {
   return typeof o.auto==='boolean' && [o.relative,o.gain,o.green,o.magenta].every(Number.isFinite) &&
      [0,1,2].includes(o.optimize) && Number.isFinite(o.goal) && o.goal>=0.15 && o.goal<=0.95 &&
      o.relative>=0.5 && o.relative<=1.5 && o.gain>=0 && o.gain<=4 &&
      [o.green,o.magenta].every(x=>x>=0 && x<=1);
}
function scmValidate(a,s,o,starlessOnly=false) {
   scmCheck(scmRGB(a),'Select a starless RGB main image without alpha channels.');
   if (!starlessOnly) {
      scmCheck(scmRGB(s),'Select two RGB main images without alpha channels.');
      scmCheck(a.id!==s.id,'Choose different images for Starless and Stars.');
      scmCheck(a.image.width===s.image.width && a.image.height===s.image.height,
         'Register the images and crop them to the same dimensions.');
   }
   scmCheck(scmSettingsValid(o),'The saturation or cleanup settings are out of range.');
   if (o.optimize===2)
      scmCheck(scmGray(o.mask) && o.mask.image.width===a.image.width && o.mask.image.height===a.image.height,
         'Select an aligned grayscale luminance mask with the same dimensions as Starless.');
   if (o.roi) {
      const r=o.roi;
      scmCheck(r.x0>=0 && r.y0>=0 && r.x1<=a.image.width && r.y1<=a.image.height &&
         r.width>=8 && r.height>=8,'Select a starless reference preview at least 8 by 8 pixels across.');
   }
}
// A 32-bit float cannot preserve all 32 bits of an unsigned integer sample.
function scmWorkingBits(image) {
   return image.bitsPerSample===64 || (image.bitsPerSample===32 && !image.isReal) ? 64 : 32;
}
function scmCopy(view,base,bits) {
   let id=base, n=1;
   while (scmValid(View.viewById(id))) id=base+'_'+n++;
   const src=view.image;
   const w=new ImageWindow(src.width,src.height,3,bits,true,true,id);
   try {
      scmReset(w.mainView,src);
      w.rgbWorkingSpace=view.window.rgbWorkingSpace;
      w.keywords=view.window.keywords;
      if (view.window.hasAstrometricSolution) w.copyAstrometricSolution(view.window);
      return w;
   } catch(e) { scmClose(w); throw e; }
}
function scmReset(dst,src) {
   dst.beginProcess(UndoFlag.NoSwapFile);
   try { dst.image.assign(src,new Rect(0,0,src.width,src.height),0,2); }
   finally { dst.endProcess(); }
}
function scmRun(p,view,name) {
   scmCheck(p.executeOn(view,false),name+' failed on '+view.id+'.');
}
function scmSCNR(view,o,progress) {
   const p=new SCNR;
   p.colorToRemove=SCNR.Green;
   p.protectionMethod=SCNR.MaximumNeutral;
   // Recenter both corrections once, in the original (non-inverted) image.
   p.preserveLightness=false;
   if (o.green>0) {
      progress('Reducing green in the stars');
      p.amount=o.green;
      scmRun(p,view,'SCNR');
   }
   if (o.magenta>0) {
      progress('Reducing magenta in the inverted stars');
      scmRun(new Invert,view,'Invert');
      p.amount=o.magenta;
      scmRun(p,view,'Inverse SCNR');
      scmRun(new Invert,view,'Invert');
   }
}
function scmScreen(target,stars) {
   const p=new PixelMath;
   p.useSingleExpression=true;
   // Leave the background exactly intact in channels with zero star signal.
   p.expression='iif('+stars.id+' == 0, $T, combine($T, '+stars.id+', op_screen()))';
   p.use64BitWorkingImage=target.image.bitsPerSample===64;
   p.rescale=false;
   p.truncate=true;
   p.createNewImage=false;
   scmRun(p,target,'PixelMath Screen');
}
function scmSat(r,g,b) {
   const v=Math.max(r,g,b);
   return v>0 ? (v-Math.min(r,g,b))/v : 0;
}
function scmScreenSat(r,g,b,a,c,d) {
   return scmSat(a+(1-a)*r,c+(1-c)*g,d+(1-d)*b);
}
// Encoded RGB luma is a brightness proxy for the stretched data. It stays
// constant along each chroma ray, including where a channel approaches 0 or 1.
function scmLuma(r,g,b) { return g+0.2126*(r-g)+0.0722*(b-g); }
function scmQuantile(values,p) {
   values.sort((a,b)=>a-b);
   return values[Math.floor((values.length-1)*p)];
}
function scmFloor(values) {
   const m=scmQuantile(values,0.5);
   const mad=scmQuantile(values.map(v=>Math.abs(v-m)),0.5);
   return m+4.4478*mad;
}

// Read the actual channels on a deterministic grid, independent of the display.
function scmGrid(image,roi,progress,visit) {
   const box=roi || new Rect(0,0,image.width,image.height);
   const step=Math.max(1,Math.ceil(Math.sqrt(box.width*box.height/160000)));
   const rows=Array.from({length:3},()=>new Float64Array(box.width));
   for (let y=box.y0+Math.min(box.height-1,step>>1);y<box.y1;y+=step) {
      const rect=new Rect(box.x0,y,box.x1,y+1);
      for (let c=0;c<3;++c) image.getSamples(rows[c],rect,c);
      const offset=Math.min(box.width-1,Math.floor(y/step)*37%step);
      for (let i=offset;i<box.width;i+=step) visit(rows[0][i],rows[1][i],rows[2][i]);
      if (Math.floor(y/step)%64===0) progress();
   }
}

// A plausibility test, not a reconstruction of the transfer function. Include
// the shadows and the highlights, even if a small bright reference was chosen.
function scmStretchCheck(image,stars,progress,confirm) {
   const layer=stars ? 'Stars layer' : 'Starless layer';
   progress('Checking the '+layer.toLowerCase()+' stretch');
   const levels=[];
   scmGrid(image,null,progress,(r,g,b)=>{
      const peak=Math.max(r,g,b);
      scmCheck(Math.min(r,g,b)>=0 && peak<=1,layer+' requires finite samples in [0, 1].');
      levels.push(peak);
   });
   const median=scmQuantile(levels,0.5);
   const p99=levels[Math.floor((levels.length-1)*0.99)];
   const p999=levels[Math.floor((levels.length-1)*0.999)];
   const readings=stars ? 'P99.9 '+scmPrecise(p999) :
      'median '+scmPrecise(median)+', P99 '+scmPrecise(p99);
   // A black background is normal in a stars layer. For sparse fields check
   // the true peak as well, since a grid can miss isolated bright stars.
   const uncertain=stars ? p999<0.08 : median<0.03 || p99<0.06 || (median<0.15 && p99<1.25*median);
   if (uncertain) {
      const dark=stars ? image.maximum(new Rect(0,0,image.width,image.height),0,2)<0.04 :
         median<0.015 && p99<0.06;
      scmCheck(!dark,layer+' looks linear or too faint ('+readings+'). Apply a permanent stretch. An STF changes only the display.');
      const message=layer+' may still be linear ('+readings+').';
      scmCheck(confirm && confirm(message),message+' Use a permanently stretched image.');
   }
   return {median,p99,p999,confirmed:uncertain};
}

// Measure the background floor independently on each layer. When a reference
// preview is selected it has its own sampling grid.
function scmSample(image,roi,reference,progress,optimize=false) {
   const levels=[], saturations=[], lumas=[];
   scmGrid(image,roi,progress,(r,g,b)=>{
      const peak=Math.max(r,g,b);
      if (reference) {
         if (peak<0.025 || peak>=0.98) return;
         saturations.push(scmSat(r,g,b));
         if (optimize) lumas.push(scmLuma(r,g,b));
      }
      levels.push(peak);
   });
   if (!reference) return Math.max(0.008,Math.min(0.15,scmFloor(levels)));
   if (!levels.length) return {count:0,sat:null,p90:null};
   // Sorting a copy keeps the association between brightness and saturation.
   const sorted=levels.slice(), sky=scmFloor(sorted);
   const rank=p=>sorted[Math.floor((sorted.length-1)*p)];
   const cut=roi ? 0 : Math.max(rank(0.80),Math.min(sky,rank(0.99)));
   const signal=[], rays=[];
   const floor=Math.max(0.0125,(roi ? rank(0.25) : cut)*0.5);
   for (let j=0;j<levels.length;++j) if (levels[j]>=cut) {
      signal.push(saturations[j]);
      if (optimize) {
         const hi=levels[j], lo=hi*(1-saturations[j]), y=lumas[j];
         rays.push({hi,lo,y,room:scmRoom(y,lo,hi)});
      }
   }
   return {count:signal.length,sat:scmQuantile(signal,0.5),p90:signal[Math.floor((signal.length-1)*0.9)],floor,rays};
}

// Estimate the full-strength change before applying any user mask. Gray
// weights then attenuate that change without a compensating increase in gain.
function scmStarlessGain(ref,goal,progress) {
   if (ref.count<24 || ref.p90<0.03 || Math.abs(ref.p90-goal)<0.01) return 1;
   const values=new Float64Array(ref.count);
   let low=0.65, high=1.45, best=1, error=Math.abs(ref.p90-goal);
   for (let j=0;j<9;++j) {
      progress();
      const gain=(low+high)/2;
      for (let i=0;i<ref.count;++i) {
         const p=ref.rays[i], k=scmScale(gain,p.room,p.hi,ref.floor);
         values[i]=k*(p.hi-p.lo)/(p.y+k*(p.hi-p.y));
      }
      const q=scmQuantile(values,0.90);
      if (Math.abs(q-goal)<error) { best=gain; error=Math.abs(q-goal); }
      if (q<goal) low=gain;
      else high=gain;
   }
   return Math.round(100*best)/100;
}

// Only a fixed number of rows and a reservoir of representative star pixels
// are retained in JavaScript, even for very large frames.
function scmStrips(view,extra,progress,process) {
   const width=view.image.width, height=view.image.height;
   const rows=Math.min(height,Math.max(1,Math.floor(196608/width)));
   const buf=Array.from({length:3+extra.length},()=>new Float64Array(width*rows));
   view.beginProcess(UndoFlag.NoSwapFile);
   try {
      const im=view.image;
      for (let y=0;y<height;y+=rows) {
         progress();
         const end=Math.min(height,y+rows), rect=new Rect(0,y,width,end);
         for (let c=0;c<3;++c) im.getSamples(buf[c],rect,c);
         for (let k=0;k<extra.length;++k) extra[k][0].getSamples(buf[k+3],rect,extra[k][1]);
         process(buf,width*(end-y),y);
         for (let c=0;c<3;++c) im.setSamples(buf[c],rect,c);
      }
   } finally { view.endProcess(); }
}
function scmRoom(y,low,high) {
   return Math.min(low<y ? y/(y-low) : Infinity, high>y ? (1-y)/(high-y) : Infinity);
}
function scmPrepare(view,stars,sky,floor,o,progress) {
   const samples=[], limit=12000, threshold=Math.max(0.06,2*floor);
   let count=0, seed=1337;
   const sources=[[stars,0],[stars,1],[stars,2],[sky,0],[sky,1],[sky,2]];
   const width=stars.width;
   scmStrips(view,sources,progress,([R,G,B,red,green,blue,sr,sg,sb],n,firstRow)=>{
      for (let i=0;i<n;++i) {
         const r=red[i],g=green[i],b=blue[i],a=sr[i],c=sg[i],d=sb[i];
         const peak=Math.max(r,g,b);
         if (!(Math.min(r,g,b,a,c,d)>=0 && Math.max(peak,a,c,d)<=1))
            throw new Error('Both inputs must have finite samples in [0, 1]. Check for clipping or out-of-range data.');
         // Ignore round-trip noise from inversion outside the affected hues.
         R[i]=r; B[i]=b;
         if ((g>=Math.min(r,b) || !o.magenta) && (g<=Math.max(r,b) || !o.green)) G[i]=g;
         else {
            const edge=g>Math.max(r,b) ? Math.max(r,b) : Math.min(r,b);
            const corrected=Math.max(Math.min(g,edge),Math.min(Math.max(g,edge),G[i]));
            const y=scmLuma(r,g,b), center=scmLuma(r,corrected,b);
            const lo=Math.min(r,b,corrected), hi=Math.max(r,b,corrected);
            const k=Math.min(1,scmRoom(y,y+lo-center,y+hi-center));
            R[i]=scmClamp(y+k*(r-center));
            G[i]=scmClamp(y+k*(corrected-center));
            B[i]=scmClamp(y+k*(b-center));
         }
         if (peak<threshold || peak>=0.94) continue;
         const x=R[i],z=G[i],t=B[i], y=scmLuma(x,z,t);
         // Select midtones where the added star contributes at least half
         // of the final luma. Do not fit clipped cores or nebulosity alone.
         if (scmLuma(x*(1-a),z*(1-c),t*(1-d))<scmLuma(a,c,d) ||
             Math.max(a+(1-a)*x,c+(1-c)*z,d+(1-d)*t)>=0.98) continue;
         ++count;
         let slot=count-1;
         if (count>limit) {
            seed=(1664525*seed+1013904223)>>>0;
            slot=Math.floor(count*seed/4294967296);
            if (slot>=limit) continue;
         }
         samples[slot]={x,z,t,y,a,c,d,col:i%width,row:firstRow+Math.floor(i/width),
            room:scmRoom(y,Math.min(x,z,t),Math.max(x,z,t)), peak:Math.max(x,z,t)};
      }
   });
   return {samples,count};
}
// Compare the actual four images at identical positions. The solver predicts
// Screen colors, while the review reports the stored pixel values.
function scmStarP90(image,samples) {
   if (!samples.length) return null;
   const values=samples.map(({col,row})=>scmSat(image.sample(col,row,0),
      image.sample(col,row,1),image.sample(col,row,2)));
   return scmQuantile(values,0.90);
}
// Fade adjustments in above the noise. A common gain for all three channels
// preserves hue and tapers the boost as the available gamut is exhausted.
function scmScale(gain,room,peak,floor) {
   const f=scmClamp((peak-floor)/floor);
   const k=(gain-1)*f*f*(3-2*f);
   if (k<=0 || room===Infinity) return 1+k;
   const span=Math.max(0,room-1);
   if (span===0) return 1;
   return 1+span*Math.tanh(k/span);
}
function scmSolve(ref,field,floor,o,progress) {
   const stars=field.samples;
   const target=!o.auto || ref.sat===null ? null : Math.min(1,ref.sat*o.relative);
   const result={target,eligible:field.count,used:stars.length,gain:o.auto ? 1 : o.gain,note:''};
   const values=new Float64Array(stars.length);
   function score(gain) {
      for (let i=0;i<stars.length;++i) {
         const p=stars[i], k=scmScale(gain,p.room,p.peak,floor);
         values[i]=scmScreenSat(p.y+k*(p.x-p.y),p.y+k*(p.z-p.y),p.y+k*(p.t-p.y),p.a,p.c,p.d);
      }
      // Match the colorful end of the population. A typical field contains
      // many nearly white stars, even in strongly colored nebulosity.
      return scmQuantile(values,0.90);
   }
   if (o.auto) {
      if (ref.count<24 || ref.sat<0.015)
         result.note='Too little color in the star reference. Gain kept at 1.00. Try Manual.';
      else if (stars.length<24)
         result.note='Too few star-dominated pixels. Gain kept at 1.00. Try Manual.';
      else {
         // A colored background can cancel part of the star chroma. Search
         // the bounded interval without assuming the composite is monotonic.
         let best=Math.abs(score(1)-target);
         const baseline=best;
         const consider=gain=>{
            const error=Math.abs(score(gain)-target);
            if (error<best) { best=error; result.gain=gain; }
         };
         for (let j=8;j<=60;++j) {
            if (j%10===0) progress();
            consider(j/20);
         }
         const center=Math.round(100*result.gain);
         for (let j=Math.max(40,center-4);j<=Math.min(300,center+4);++j) consider(j/100);
         if (baseline-best<0.003) result.gain=1;
         if (best>0.03) result.note='Target outside the useful range. Review the match or use Manual.';
      }
   }
   return result;
}
// Compute changes in sample space, before rendering or drawing the ROI.
// The display stretch is derived only from nonzero changes. Reserve black
// for exact equality even when the gain or mask weight is very small.
function scmDifference(delta,width,height,stats,progress) {
   const gray=new Image(width,height,1,ColorSpace.Gray,8,PixelSampleType.Integer);
   try {
      stats.white=0;
      if (stats.changed) {
         const hist=new Uint32Array(4097);
         for (let i=0;i<delta.length;++i) {
            if ((i & 1048575)===0) progress();
            if (delta[i]>0) ++hist[Math.max(0,4096+Math.ceil(32*Math.log2(delta[i])))];
         }
         let bin=0, rank=Math.ceil(0.995*stats.changed);
         while (bin<4096 && rank>hist[bin]) rank-=hist[bin++];
         stats.white=Math.min(stats.peak,2**((bin-4096)/32));
         const scale=0.85/Math.asinh(100);
         for (let i=0;i<delta.length;++i) {
            if ((i & 1048575)===0) progress();
            if (delta[i]>0) delta[i]=0.15+scale*Math.asinh(100*Math.min(1,delta[i]/stats.white));
         }
      }
      gray.setSamples(delta);
      return gray.render();
   } finally { gray.free(); }
}
function scmAdjust(view,gain,floor,progress,mask=null,review=null) {
   if (gain===1 && !mask && !review) return;
   const im=view.image, total=im.width*im.height, single=im.bitsPerSample===32;
   const delta=review ? new Float32Array(total) : null;
   let offset=0, changed=0, peakChange=0, sumBefore=0, sumAfter=0, sumAbs=0, peakAbs=0;
   let increased=0, decreased=0, protectedCount=0, highBefore=0, highAfter=0;
   scmStrips(view,mask ? [[mask,0]] : [],progress,([r,g,b,m],n)=>{
      for (let i=0;i<n;++i) {
         const weight=m ? m[i] : 1;
         if (!(weight>=0 && weight<=1)) throw new Error('Luminance mask values must be finite and in [0, 1].');
         const x=r[i], z=g[i], t=b[i], peak=Math.max(x,z,t), lo=Math.min(x,z,t);
         if (!(peak<=1 && lo>=0)) throw new Error('Use finite samples in [0, 1].');
         if (weight && gain!==1 && peak>floor && peak>lo) {
            const y=scmLuma(x,z,t);
            const k=1+weight*(scmScale(gain,scmRoom(y,lo,peak),peak,floor)-1);
            if (k!==1) {
               r[i]=scmClamp(y+k*(x-y));
               g[i]=scmClamp(y+k*(z-y));
               b[i]=scmClamp(y+k*(t-y));
            }
         }
         if (!delta) continue;
         // Compare at destination precision so rounding alone cannot draw a
         // change when the stored float sample will be identical.
         const R=single ? Math.fround(r[i]) : r[i], G=single ? Math.fround(g[i]) : g[i],
               B=single ? Math.fround(b[i]) : b[i];
         const d=Math.max(Math.abs(R-x),Math.abs(G-z),Math.abs(B-t));
         const before=peak>0 ? (peak-lo)/peak : 0, after=scmSat(R,G,B);
         sumBefore+=before; sumAfter+=after;
         if (before>=0.95) ++highBefore;
         if (after>=0.95) ++highAfter;
         if (!weight) ++protectedCount;
         if (d>0) {
            delta[offset+i]=Math.max(1e-38,d);
            ++changed;
            peakChange=Math.max(peakChange,d);
            if (after>before) ++increased;
            if (after<before) ++decreased;
            sumAbs+=Math.abs(after-before);
            peakAbs=Math.max(peakAbs,Math.abs(after-before));
         }
      }
      offset+=n;
   });
   if (review) {
      const stats=review.changes={total,changed,peak:peakChange,protectedCount,increased,decreased,
         meanBefore:sumBefore/total,meanAfter:sumAfter/total,meanAbs:sumAbs/total,peakAbs,highBefore,highAfter};
      progress('Rendering the starless difference');
      review.frames[SCM_DIFF]=scmDifference(delta,im.width,im.height,stats,progress);
   }
}
function scmBitmap(w) {
   const im=w.mainView.image;
   im.pushSelections();
   try { im.resetSelections(); return im.render(); }
   finally { im.popSelections(); }
}
function scmRender(w,display=w) {
   const bmp=scmBitmap(w);
   display.applyColorTransformation(bmp);
   return bmp;
}
function scmReference(view,rect,display=view.window) {
   const bmp=scmRender(view.window,display);
   if (rect) {
      const g=new Graphics(bmp);
      try {
         const width=Math.max(2,Math.round(bmp.width/460));
         g.strokeRect(rect,new Pen(0xff141414,width+2));
         g.strokeRect(rect,new Pen(0xffffd66b,width));
      } finally { g.end(); }
   }
   return bmp;
}
// Both Screen frames use the destination's display transform. The original
// composite is overwritten during processing, so keep its untransformed
// bitmap when changing destination can change the profile.
function scmScreenDestination(r,direct) {
   if (r.inPlace===direct) return;
   const display=direct ? r.inputs[0].view.window : r.output;
   if (r.rawScreen) {
      const before=new Bitmap(r.rawScreen);
      display.applyColorTransformation(before);
      const after=scmRender(r.output,display);
      for (const i of [0,1]) if (r.frames[i]) r.frames[i].clear();
      r.frames[1]=before;
      r.frames[0]=after;
   } else if (!r.frames[0]) {
      // Both destinations use the default profile.
      display.applyColorTransformation(r.frames[1]);
      r.frames[0]=scmRender(r.output,display);
   }
   r.inPlace=direct;
}
function scmDispose(review) {
   if (!review) return;
   scmClose(review.output);
   scmClose(review.adjusted);
   scmClose(review.optimized);
   if (review.rawScreen) review.rawScreen.clear();
   for (const bmp of review.frames) if (bmp) bmp.clear();
}
// Undo followed by a different edit can reuse a history index. Include every
// pixel, including masked areas and the low bits of integer and real samples.
// Bounded strips avoid keeping a second full-resolution copy of each input.
function scmFingerprint(view,progress) {
   const im=view.image, w=im.width, h=im.height;
   const rows=Math.max(1,Math.min(h,Math.floor(524288/w)));
   const samples=new Float64Array(rows*w);
   let hash=view.window.iccProfile.hash64();
   for (let c=0;c<im.numberOfChannels;++c)
      for (let y=0;y<h;y+=rows) {
         if (progress) progress();
         const end=Math.min(h,y+rows);
         im.getSamples(samples,new Rect(0,y,w,end),c);
         const bytes=new ByteArray(samples,0,(end-y)*w*samples.BYTES_PER_ELEMENT);
         try { hash=bytes.hash64(hash); }
         finally { bytes.clear(); }
      }
   return hash.toString(16);
}
function scmBuild(a,s,o,progress=()=>{},starlessOnly=false,confirmStretch=null) {
   if (!o.auto && !o.optimize && o.roi) o={...o,roi:null};
   scmValidate(a,s,o,starlessOnly);
   const starlessCheck=scmStretchCheck(a.image,false,progress,confirmStretch);
   const starsCheck=starlessOnly ? null : scmStretchCheck(s.image,true,progress,confirmStretch);
   const r={frames:[],starlessOnly};
   // Track edits only for the final in-place write, independently of stretch checks.
   if (!starlessOnly) {
      progress('Recording input checksums');
      r.inputs=(o.optimize===2 ? [a,s,o.mask] : [a,s]).map(view=>({
         view,id:view.id,uid:view.uniqueId,history:view.historyIndex,bits:view.image.bitsPerSample,
         real:view.image.isReal,fingerprint:scmFingerprint(view,progress)
      }));
   }
   try {
      progress('Measuring the starless reference');
      const original=a.image;
      let sky=original;
      const initial=scmSample(sky,o.roi,true,progress,o.optimize!==0);
      let ref=initial, baseGain=1;
      const skyBits=scmWorkingBits(sky);
      const bits=starlessOnly ? skyBits : Math.max(skyBits,scmWorkingBits(s.image));
      if (o.optimize) {
         progress('Optimizing starless color');
         baseGain=scmStarlessGain(initial,o.goal,progress);
         // Keep both starless previews identical even with 64-bit stars.
         r.optimized=scmCopy(a,'OptimizedStarless',skyBits);
         // The mask is only read here. It is never attached to a window.
         scmAdjust(r.optimized.mainView,baseGain,initial.floor,progress,o.optimize===2 ? o.mask.image : null,r);
         sky=r.optimized.mainView.image;
         ref=scmSample(sky,o.roi,true,progress);
      }
      r.stats={starlessCheck,starsCheck,baseGain,initial:initial.sat,initialP90:initial.p90,finalP90:ref.p90,
         initialCount:initial.count,reference:ref.sat,referenceCount:ref.count,goal:o.optimize ? o.goal : null,
         masked:o.optimize===2,region:o.roi || null};
      if (starlessOnly) {
         progress('Rendering the starless preview');
         r.frames[SCM_BASE]=scmReference(a,o.roi);
         if (r.optimized) r.frames[SCM_OPT]=scmReference(r.optimized.mainView,o.roi,a.window);
         progress();
         return r;
      }
      // A local preview guides the starless correction. Once it is applied,
      // measure bright structure across the resulting image for the stars.
      // A protected background patch must not set the global star target.
      let starRef=ref;
      if (o.auto && o.optimize && o.roi) {
         progress('Measuring bright structure across the optimized starless image');
         starRef=scmSample(sky,null,true,progress);
      }
      if (o.auto) {
         r.stats.starSource=o.optimize ? 'Optimized image' : o.roi ? 'Selected preview' : 'Starless image';
         r.stats.starMedian=starRef.sat;
         r.stats.starRefCount=starRef.count;
      }
      progress('Measuring the star signal');
      const stars=s.image, floor=scmSample(stars,null,false,progress);
      r.adjusted=scmCopy(s,'AdjustedStars',bits);
      const work=r.adjusted.mainView;
      scmSCNR(work,o,progress);
      progress('Selecting star-dominated midtones');
      const field=scmPrepare(work,stars,sky,floor,o,progress);
      progress('Matching star saturation after Screen');
      Object.assign(r.stats,scmSolve(starRef,field,floor,o,progress));
      progress('Adjusting stellar color');
      scmAdjust(work,r.stats.gain,floor,progress);
      r.stats.layerBefore=scmStarP90(stars,field.samples);
      r.stats.layerAfter=scmStarP90(work.image,field.samples);
      progress('Rendering the original Screen combination');
      r.output=scmCopy(a,'StellarMatch',bits);
      const dst=r.output.mainView;
      scmScreen(dst,s);
      r.stats.before=scmStarP90(dst.image,field.samples);
      if (a.window.iccProfile.length || r.output.iccProfile.length) r.rawScreen=scmBitmap(r.output);
      else r.frames[1]=scmBitmap(r.output);
      progress('Rendering the matched Screen combination');
      scmReset(dst,sky);
      scmScreen(dst,work);
      r.stats.after=scmStarP90(dst.image,field.samples);
      scmScreenDestination(r,!!o.inPlace);
      progress();
      return r;
   } catch(e) { scmDispose(r); throw e; }
}

function scmApply(review,base,stars,mask) {
   scmCheck(review && !review.starlessOnly && !review.applied && scmValid(review.output),
      'Build a fresh Screen preview before applying.');
   const out=review.output.mainView.image, selected=[base,stars,mask];
   for (let i=0;i<review.inputs.length;++i) {
      const saved=review.inputs[i], v=selected[i];
      scmCheck(scmValid(saved.view) && (i===2 ? scmGray(v) : scmRGB(v)) &&
         saved.view.id===saved.id && v.id===saved.id && v.uniqueId===saved.uid && v.historyIndex===saved.history &&
         v.image.width===out.width && v.image.height===out.height &&
         v.image.bitsPerSample===saved.bits && v.image.isReal===saved.real &&
         scmFingerprint(v)===saved.fingerprint,
         'Input '+saved.id+' changed. Build a fresh Screen preview.');
   }
   scmCheck(scmRGB(review.output.mainView),'The Screen result is unavailable. Rebuild the preview.');
   scmScreenDestination(review,true);
   const w=base.window, masked=w.maskEnabled, abort=console.abortEnabled;
   try {
      console.abortEnabled=false;
      if (masked) w.maskEnabled=false;
      // Copy the reviewed, full-precision Screen image in a single Undo step.
      // Keep the starless window's format, metadata, mask and display settings.
      base.beginProcess(UndoFlag.PixelData);
      try {
         const im=base.image;
         im.pushSelections();
         try {
            im.resetSelections();
            im.assign(out,new Rect(0,0,out.width,out.height),0,2);
         } finally { im.popSelections(); }
         base.endProcess();
         review.applied=true;
      } catch(e) { base.cancelProcess(); throw e; }
   } finally {
      console.abortEnabled=abort;
      if (masked) w.maskEnabled=true;
   }
}

function scmShow(review,keep,keepBase=false) {
   if (keepBase && review.optimized) {
      review.optimized.show();
      review.optimized.zoomToFit();
   }
   if (keep) {
      review.adjusted.show();
      review.adjusted.zoomToFit();
   }
   if (!review.applied) {
      review.output.show();
      review.output.zoomToFit();
      review.output=null;
   }
   if (keep) review.adjusted=null;
   if (keepBase) review.optimized=null;
}

function scmHelp() {
   const dir=File.extractDrive(SCM_FILE)+File.extractDirectory(SCM_FILE);
   const path='/doc/scripts/StellarColorMatch/StellarColorMatch.html';
   for (const root of [dir,dir+'/../../..']) {
      const file=File.fullPath(root+path);
      if (File.exists(file)) { Dialog.openBrowser(file,SCM_TITLE); return; }
   }
   if (!Dialog.browseScriptDocumentation('StellarColorMatch'))
      new MessageBox('Select registered, stretched RGB images. Build preview and compare the two Screen images. The green check mark creates a new image unless you select Apply result to starless image.',
         SCM_TITLE,StdIcon.Information,StdButton.Ok).execute();
}
function scmRow(...items) {
   const row=new HorizontalSizer;
   row.spacing=7;
   for (const c of items) {
      if (!c) row.addStretch();
      else if (Array.isArray(c)) row.add(c[0],c[1]);
      else row.add(c);
   }
   return row;
}
function scmLabel(parent,text) {
   const l=new Label(parent);
   l.text=text;
   l.textAlignment=TextAlignment.Left|TextAlignment.VertCenter;
   return l;
}
function scmChoice(parent,labels) {
   const c=new ComboBox(parent);
   for (const label of labels) c.addItem(label);
   c.currentItem=0;
   return c;
}
function scmPct(v) { return v===null ? '—' : (100*v).toFixed(1)+'%'; }
function scmPrecise(v) { return v===null ? '—' : (100*v).toFixed(4)+'%'; }
function scmIcon(parent,icon,action,tip='') {
   const b=new ToolButton(parent);
   b.setScaledFixedSize(24,24);
   b.icon=parent.scaledResource(icon);
   b.toolTip=tip;
   if (action) b.onClick=action;
   return b;
}

// Keep native Script parameters independent of the current preview images.
// Encode the settings so names and JSON delimiters survive icon serialization.
function scmReadInstance() {
   if (!Parameters.has('scmSettings')) return null;
   try {
      const saved=JSON.parse(ByteArray.fromBase64(Parameters.getString('scmSettings')).utf8ToString());
      if (saved.interval===undefined) saved.interval=SCM_INTERVAL;
      if (saved.inPlace===undefined) saved.inPlace=false;
      if (!Number.isFinite(saved.interval) || saved.interval<0.10 || saved.interval>10) throw Error();
      if (saved.schema!==1 || !scmSettingsValid(saved) || typeof saved.keep!=='boolean' ||
          typeof saved.keepBase!=='boolean' || typeof saved.inPlace!=='boolean') throw Error();
      for (const ref of [saved.base,saved.stars,saved.mask]) if (ref!==null &&
         (typeof ref.id!=='string' || !ref.id || ![ref.width,ref.height].every(n=>Number.isInteger(n) && n>0))) throw Error();
      const r=saved.roi;
      if (r!==null && (!saved.base || typeof r.name!=='string' ||
         ![r.x0,r.y0,r.x1,r.y1].every(Number.isInteger) || r.x0<0 || r.y0<0 ||
         r.x0>=r.x1 || r.y0>=r.y1 || r.x1>saved.base.width || r.y1>saved.base.height)) throw Error();
      return saved;
   } catch(e) { throw new Error('Cannot read this Stellar Color Match icon. Create a new instance from the script.'); }
}

const SCM_BASE=3, SCM_OPT=4, SCM_DIFF=5, SCM_RAW_STARS=6;
const SCM_FRAMES=['Matched Screen','Original Screen','Adjusted stars','Original starless',
   'Optimized starless','Starless difference','Original stars'];
class SCMDialog extends Dialog {
   constructor(saved=null) {
      super();
      this.windowTitle=SCM_TITLE+' '+SCM_VERSION;
      this.autoDefaultButton=false;
      this.userResizable=true;
      this.userMaximizable=true;
      this.running=false;
      this.review=null;
      this.timer=new Timer(SCM_INTERVAL,false,this);
      this.timer.onTimeout=()=>{
         if (!this.blinking || this.running || !this.review) return;
         try {
            this.advance();
            if (this.blinking) this.timer.start();
         } catch(e) {
            this.setBlinking(false);
            this.status.text='Blink stopped. '+(e.message || String(e));
         }
      };
      const scale=this.displayPixelRatio;
      this.panel=new Control(this);
      this.panel.setFixedWidth(Math.max(Math.round(312*scale),this.font.width('Automatic saturation reference field')+Math.round(62*scale)));
      this.panel.sizer=new VerticalSizer;
      this.panel.sizer.spacing=8;
      const group=title=>{
         const g=new GroupBox(this.panel);
         g.title=title;
         g.sizer=new VerticalSizer;
         g.sizer.margin=10; g.sizer.spacing=7;
         this.panel.sizer.add(g);
         return g;
      };
      const labelWidth=this.font.width('Reference')+Math.round(12*scale);
      const field=(parent,label,control,tip)=>{
         const l=scmLabel(parent,label);
         l.setFixedWidth(labelWidth);
         control.setScaledMinWidth(100);
         l.toolTip=control.toolTip=tip;
         parent.sizer.add(scmRow(l,[control,100]));
         return control;
      };
      const number=(parent,label,min,max,tip,starOnly=false)=>{
         const c=new NumericControl(parent);
         // Share the selectors' label column and spacing for all numeric rows.
         c.label.hide();
         c.autoEditWidth=false;
         c.setRange(min,max); c.setPrecision(2); c.enableFixedPrecision(true);
         c.slider.setRange(0,Math.round((max-min)*100));
         c.slider.setScaledMinWidth(60); c.edit.setScaledFixedWidth(58);
         c.edit.toolTip=c.slider.toolTip=tip;
         c.onValueUpdated=()=>this.invalidate(false,starOnly);
         return field(parent,label,c,tip);
      };
      let g=group('Nonlinear RGB images');
      const views=ImageWindow.windows.map(w=>w.mainView).filter(scmRGB);
      const viewList=(label,tip,accept=scmRGB)=>{
         const list=new ViewList(g);
         list.getMainViews();
         for (const w of ImageWindow.windows) if (!accept(w.mainView)) list.remove(w.mainView);
         list.currentView=new View;
         return field(g,label,list,tip);
      };
      this.base=viewList('Starless','Finished, stretched starless RGB image. An STF alone does not stretch the image data.');
      this.stars=viewList('Stars','Aligned stars on black, stretched for Screen combination. Both images must have the same dimensions.');
      const pairs=[];
      for (const s of views) if (/_stars$/i.test(s.id)) {
         const stem=s.id.slice(0,-6);
         const a=views.find(v=>v.id===stem+'_starless') || views.find(v=>v.id===stem);
         if (a) pairs.push([a,s]);
      }
      if (pairs.length===1) {
         this.base.currentView=pairs[0][0]; this.stars.currentView=pairs[0][1];
      } else {
         const a=views.filter(v=>/starless/i.test(v.id));
         const s=views.filter(v=>/stars$/i.test(v.id));
         if (a.length===1) this.base.currentView=a[0];
         if (s.length===1) this.stars.currentView=s[0];
      }
      g=group('Starless saturation');
      this.roi=field(g,'Reference',new ComboBox(g),
         'Automatic measures bright structure across the image. A selected preview guides starless optimization. With Optimize off it sets the automatic star target directly.');
      this.optimize=field(g,'Optimize',scmChoice(g,['Off','Full image','Luminance mask']),
         'Optionally adjust color on a copy of the starless image, then measure it again for the star match.');
      this.maskList=viewList('Mask','Your aligned grayscale luminance mask. Black protects the starless image. White allows the full adjustment. Stars and Screen are never masked.',scmGray);
      this.goal=number(g,'P90 goal',0.15,0.95,'Desired 90th percentile of starless HSV saturation at full strength. Gain is limited to 0.65–1.45. A mask can reduce the change.');
      g=group('Star saturation');
      this.mode=field(g,'Mode',scmChoice(g,['Automatic','Manual']),
         'Automatic searches for a single color gain after accounting for Screen. Manual uses the gain below.');
      this.relative=number(g,'Target ×',0.5,1.5,
         'In Automatic mode, Target × multiplies the starless reference median to set the target. '+
         'The script adjusts saturation only in the stars layer and measures stellar P90 saturation after screening the stars into the starless image.',true);
      this.gain=number(g,'Gain',0,4,'Scale stellar chroma. A value of 1 keeps the cleaned star colors. Automatic fills in the selected gain.',true);
      g=group('SCNR on stars');
      this.green=number(g,'Green',0,1,'Reduce green above both red and blue. Zero disables this pass.',true);
      this.magenta=number(g,'Magenta',0,1,'Invert, reduce excess green, then invert back. Zero disables this pass.',true);
      g=group('Saturation before and after');
      this.readings=[];
      for (const label of ['Reference median','Reference P90','Stars P90 in Screen','Starless gain','Star target']) {
         const value=scmLabel(g,'—');
         value.textAlignment=TextAlignment.Right|TextAlignment.VertCenter;
         value.setFixedWidth(this.font.width('100.0% → 100.0%')+Math.round(6*scale));
         this.readings.push(value);
         g.sizer.add(scmRow(scmLabel(g,label),null,value));
      }
      g.toolTip='Reference statistics describe the selected area. With optimization on, the star target uses bright structure across the optimized image. P90 marks the most colorful tenth of sampled pixels.';
      this.panel.sizer.addStretch();
      this.inPlace=new CheckBox(this.panel);
      this.inPlace.text='Apply result to starless image';
      this.inPlace.toolTip='The green check mark replaces the starless pixels with the matched Screen result in one undoable step. Leave unchecked to create a new image.';
      this.inPlace.onCheck=()=>this.updateDestination();
      this.panel.sizer.add(this.inPlace);
      this.keep=new CheckBox(this.panel);
      this.keep.text='Also keep adjusted stars';
      this.keep.toolTip='Open the adjusted stars in a separate image.';
      this.panel.sizer.add(this.keep);
      this.keepBase=new CheckBox(this.panel);
      this.keepBase.text='Also keep optimized starless';
      this.keepBase.toolTip='Open the starless result in its own window before adding stars.';
      this.panel.sizer.add(this.keepBase);

      this.tabs=new TabBox(this);
      const right=new Control(this.tabs);
      right.sizer=new VerticalSizer; right.sizer.spacing=8; right.sizer.margin=7;
      this.viewer=new ImageView(right);
      this.viewer.setScaledMinSize(400,295);
      this.viewer.scrollbox.setScaledMinSize(100,80);
      this.viewer.statusMessage.wordWrapping=true;
      // PixInsight supplies the title-bar + only in contained window mode.
      if (!CoreApplication.isContainedMode) {
         this.expand=scmIcon(this.viewer,':/icons/add.png',()=>this.toggleSize(),
            'Maximize the dialog. Click again to restore its previous size.');
         this.viewer.appendTopControl(this.expand);
      }
      this.frame=scmChoice(right,SCM_FRAMES);
      this.frame.adjustToContents(); this.frame.setFixedWidth();
      this.frame.onItemSelected=i=>{
         if (!this.review || this.running || this.indices[i]===undefined) return;
         // Give the newly selected frame its full interval. A selection made
         // while paused stays paused, and one made during playback keeps going.
         this.timer.stop();
         this.display(this.indices[i]);
         if (this.blinking) this.setBlinking(true);
      };
      this.frame.toolTip='Change the displayed frame without stopping playback. Original starless and Starless difference each blink against Optimized starless.';
      this.counterpart=scmLabel(right,'');
      this.counterpart.setFixedWidth(Math.max(...SCM_FRAMES.map(name=>this.font.width('↔ '+name)))+Math.ceil(8*scale));
      this.counterpart.toolTip='Play and Step switch between the selected image and this comparison image.';
      this.blinkInterval=new NumericEdit(right);
      this.blinkInterval.label.text='Interval (s)';
      this.blinkInterval.setRange(0.10,10);
      this.blinkInterval.setPrecision(2);
      this.blinkInterval.edit.setScaledFixedWidth(64);
      this.blinkInterval.toolTip='Time per frame, from 0.10 to 10 seconds.';
      this.blinkInterval.onValueUpdated=value=>this.setIntervalSeconds(value);
      this.play=scmIcon(right,':/icons/play.png',()=>this.setBlinking(!this.blinking));
      this.step=scmIcon(right,':/icons/step-forward.png',()=>{
         if (!this.step.enabled) return;
         this.setBlinking(false);
         this.advance();
      });
      this.step.toolTip='Step. Pause blinking and switch to the other frame in this pair.';
      this.summary=scmLabel(right,'');
      this.summary.wordWrapping=true;
      this.summary.minHeight=Math.ceil(2.35*this.font.height);
      right.sizer.add(this.viewer,100);
      const playback=new HorizontalSizer;
      playback.spacing=8;
      playback.add(this.frame,0,Alignment.Center);
      playback.add(this.counterpart,0,Alignment.Center);
      playback.addStretch();
      for (const c of [this.blinkInterval,this.play,this.step]) playback.add(c,0,Alignment.Center);
      right.sizer.add(playback);
      right.sizer.add(this.summary);
      this.tabs.addPage(right,'Preview');
      this.report=new TreeBox(this.tabs);
      this.report.numberOfColumns=3;
      this.report.headerVisible=true;
      this.report.rootDecoration=false;
      this.report.alternateRowColor=true;
      ['Measurement','Before','After'].forEach((label,i)=>this.report.setHeaderText(i,label));
      this.tabs.addPage(this.report,'Statistics');
      this.tabs.onPageSelected=()=>this.setBlinking(false);
      this.status=scmLabel(this,'');
      this.status.wordWrapping=true;
      this.status.minHeight=Math.ceil(2.4*this.font.height);
      this.instance=scmIcon(this,':/process-interface/new-instance.png',null,
         'New Instance. Drag the triangle to the PixInsight desktop to save the settings as a process icon.');
      this.instance.onMousePress=(x,y,button)=>{
         if (button!==MouseButton.Left || this.running) return;
         this.instance.hasFocus=true;
         this.instance.pushed=false;
         try {
            this.setBlinking(false);
            this.exportInstance();
            this.newInstance();
         } catch(e) { this.status.text='Could not create an icon. '+(e.message || String(e)); }
      };
      this.help=scmIcon(this,':/process-interface/browse-documentation.png',()=>{ this.setBlinking(false); scmHelp(); },
         'Help. Open the Stellar Color Match user guide.');
      this.reset=scmIcon(this,':/process-interface/reset.png',()=>this.resetOptions(),
         'Reset. Restore defaults and keep the two RGB image selections.');
      this.previewBase=scmIcon(this,':/icons/color-wheel.png',()=>this.build(true),
         'Preview starless. Check saturation without a stars layer. Enable optimization for the before, after and difference views.');
      this.preview=scmIcon(this,':/icons/gears.png',()=>this.build(),
         'Build preview. When enabled, starless optimization runs automatically before the Screen combination. Preview starless is optional.');
      this.create=scmIcon(this,':/process-interface/execute.png',()=>this.acceptResult());
      this.dismiss=scmIcon(this,':/process-interface/cancel.png',()=>{
         if (this.running) { this.stopping=true; this.status.text='Stopping after this operation…'; }
         else { this.setBlinking(false); this.cancel(); }
      });
      this.sizer=new VerticalSizer;
      this.sizer.margin=10; this.sizer.spacing=8;
      this.sizer.add(scmRow(this.panel,[this.tabs,100]),100);
      this.sizer.add(this.status);
      this.sizer.add(scmRow(this.instance,this.reset,null,this.previewBase,this.preview,this.create,this.dismiss,this.help));
      this.base.onViewSelected=()=>{ this.inPlace.checked=false; this.references(); this.invalidate(true); };
      this.stars.onViewSelected=()=>this.invalidate(false,true);
      this.mode.onItemSelected=()=>{
         const changesROI=this.optimize.currentItem===0 && !!this.regions[this.roi.currentItem];
         this.invalidate(changesROI,!changesROI);
      };
      this.optimize.onItemSelected=()=>this.invalidate(!!this.regions[this.roi.currentItem]);
      this.maskList.onViewSelected=()=>this.invalidate();
      this.roi.onItemSelected=()=>this.invalidate(true);
      this.onShow=()=>this.showReference();
      this.onClose=()=>{ if (this.running) { this.stopping=true; return false; } this.setBlinking(false); return true; };
      this.references();
      this.resetOptions();
      if (saved) this.restoreInstance(saved);
      this.adjustToContents();
      const bounds=this.availableScreenRect;
      this.resize(Math.max(this.smartMinWidth,Math.min(bounds.width-40,Math.round(1050*scale))),
         Math.max(this.smartMinHeight,Math.min(bounds.height-70,Math.round(755*scale))));
   }
   toggleSize() {
      if (this.previousSize) {
         const r=this.previousSize;
         this.resize(r.width,r.height); this.move(r.position);
         this.previousSize=null;
      } else {
         const screen=this.availableScreenRect, frame=this.frameRect;
         this.previousSize={width:this.width,height:this.height,position:this.position};
         this.move(screen.x0,screen.y0);
         this.resize(screen.width-(frame.width-this.width),screen.height-(frame.height-this.height));
      }
   }
   exportInstance() {
      const ref=v=>scmValid(v) ? {id:v.id,width:v.image.width,height:v.image.height} : null;
      const o=this.options(), r=this.regions[this.roi.currentItem];
      const saved={...o,schema:1,base:ref(this.base.currentView),stars:ref(this.stars.currentView),
         interval:this.blinkInterval.value,
         keep:this.keep.checked,keepBase:this.keepBase.checked,mask:ref(this.maskList.currentView),
         roi:r ? {name:this.roi.itemText(this.roi.currentItem),
            x0:r.x0,y0:r.y0,x1:r.x1,y1:r.y1} : null};
      const data=ByteArray.stringToUTF8(JSON.stringify(saved)).toBase64();
      Parameters.clear();
      Parameters.set('scmSettings',data);
   }
   restoreInstance(saved) {
      const missing=[];
      for (const [list,ref,name,accept] of [[this.base,saved.base,'Starless',scmRGB],
         [this.stars,saved.stars,'Stars',scmRGB],[this.maskList,saved.mask,'Mask',scmGray]]) {
         if (!ref) continue;
         const v=View.viewById(ref.id);
         if (accept(v) && v.image.width===ref.width && v.image.height===ref.height) list.currentView=v;
         else { list.currentView=new View; if (list!==this.maskList || saved.optimize===2) missing.push(name); }
      }
      this.references();
      const r=saved.roi;
      if (r && scmRGB(this.base.currentView)) {
         let index=this.regions.findIndex((rect,i)=>rect && this.roi.itemText(i)===r.name &&
            rect.x0===r.x0 && rect.x1===r.x1 && rect.y0===r.y0 && rect.y1===r.y1);
         if (index<0) {
            index=this.regions.length;
            this.regions.push(new Rect(r.x0,r.y0,r.x1,r.y1));
            this.roi.addItem('Saved reference');
         }
         this.roi.currentItem=index;
      }
      this.mode.currentItem=saved.auto ? 0 : 1;
      this.optimize.currentItem=saved.optimize;
      for (const key of ['relative','gain','green','magenta','goal']) this[key].setValue(saved[key]);
      this.keep.checked=saved.keep;
      this.keepBase.checked=saved.keepBase;
      this.inPlace.checked=!!(saved.inPlace && saved.base && scmRGB(this.base.currentView) && this.base.currentView.id===saved.base.id);
      this.setIntervalSeconds(saved.interval===undefined ? SCM_INTERVAL : saved.interval);
      this.invalidate(true);
      if (missing.length) this.status.text='Saved input unavailable or changed. Select '+missing.join(' and ')+' and check the reference.';
   }
   references() {
      this.regions=[null]; this.roi.clear(); this.roi.addItem('Automatic');
      const v=this.base.currentView;
      if (scmValid(v)) for (const p of v.window.previews) {
         this.roi.addItem(p.id);
         this.regions.push(v.window.previewRect(p));
      }
      this.roi.currentItem=0;
   }
   resetOptions() {
      this.setBlinking(false);
      this.setIntervalSeconds(SCM_INTERVAL);
      this.roi.currentItem=this.mode.currentItem=this.optimize.currentItem=0;
      this.maskList.currentView=new View;
      const d=scmDefaults();
      for (const key of ['relative','gain','green','magenta','goal']) this[key].setValue(d[key]);
      this.inPlace.checked=this.keep.checked=this.keepBase.checked=false;
      this.invalidate(true);
   }
   usesReference() {
      return this.mode.currentItem===0 || this.optimize.currentItem!==0;
   }
   options() {
      return {auto:this.mode.currentItem===0,relative:this.relative.value,gain:this.gain.value,
         green:this.green.value,magenta:this.magenta.value,roi:this.usesReference() ? this.regions[this.roi.currentItem] : null,
         inPlace:this.inPlace.checked,
         optimize:this.optimize.currentItem,goal:this.goal.value,mask:this.maskList.currentView};
   }
   sync() {
      const ready=!!this.review && !this.running, auto=this.mode.currentItem===0;
      this.panel.enabled=this.instance.enabled=this.reset.enabled=this.help.enabled=!this.running;
      const optimize=this.optimize.currentItem;
      this.roi.enabled=this.usesReference();
      this.relative.enabled=auto;
      this.maskList.enabled=optimize===2;
      this.goal.enabled=this.keepBase.enabled=optimize!==0;
      this.gain.enabled=!auto;
      this.inPlace.enabled=scmRGB(this.base.currentView);
      this.previewBase.enabled=!this.running && scmRGB(this.base.currentView);
      this.preview.enabled=this.previewBase.enabled && scmValid(this.stars.currentView);
      this.create.enabled=ready && !!this.review.output;
      this.frame.enabled=ready && this.indices.length>1;
      const next=ready ? this.partner() : null;
      this.play.enabled=this.step.enabled=next!==null;
      this.counterpart.text=next===null ? '' : '↔ '+SCM_FRAMES[next];
      this.blinkInterval.enabled=!this.running;
      this.dismiss.icon=this.scaledResource(this.running ? ':/icons/media-stop.png' : ':/process-interface/cancel.png');
      this.dismiss.toolTip=this.running ? 'Stop processing after the current operation.' :
         'Cancel. Discard the preview and leave both source images unchanged.';
   }
   setIntervalSeconds(value) {
      this.timer.stop();
      this.blinkInterval.setValue(value);
      this.timer.interval=this.blinkInterval.value;
      if (this.blinking && !this.running) this.timer.start();
   }
   setBlinking(active) {
      this.timer.stop();
      this.blinking=active && !this.running && !!this.review && this.partner()!==null;
      this.play.icon=this.scaledResource(this.blinking ? ':/icons/media-stop.png' : ':/icons/play.png');
      this.play.toolTip=this.blinking ? 'Stop blinking on the current frame.' :
         'Play. Alternate original and adjusted images. Select Starless difference to blink it with Optimized starless.';
      if (this.blinking) this.timer.start();
   }
   partner() {
      if (!this.review) return null;
      switch (this.current) {
      case 0: return 1;
      case 1: return 0;
      case 2: return SCM_RAW_STARS;
      case SCM_RAW_STARS: return 2;
      case SCM_BASE:
      case SCM_DIFF: return this.indices.includes(SCM_OPT) ? SCM_OPT : null;
      case SCM_OPT: return this.starlessPartner;
      default: return null;
      }
   }
   advance() {
      const next=this.partner();
      if (next!==null) this.display(next,true);
   }
   setFrames(indices) {
      this.indices=indices;
      this.frame.clear();
      for (const index of indices) this.frame.addItem(SCM_FRAMES[index]);
   }
   dispose() {
      this.setBlinking(false);
      this.viewer.clear();
      if (this.referenceBitmap) this.referenceBitmap.clear();
      this.referenceBitmap=null;
      scmDispose(this.review); this.review=null;
      this.current=SCM_BASE;
      this.starlessPartner=SCM_BASE;
      this.setFrames([SCM_BASE]);
      this.frame.currentItem=0;
      this.report.clear();
      this.counterpart.text='';
      this.summary.text='';
      for (const l of this.readings) l.text='—';
   }
   showReference() {
      if (this.review || this.running || this.referenceBitmap || !scmRGB(this.base.currentView)) return;
      this.referenceBitmap=scmReference(this.base.currentView,this.options().roi);
      this.viewer.setImage(this.referenceBitmap);
      this.viewer.zoomToFit();
      this.viewer.setStatusMessage('Original starless    ·    '+this.base.currentView.id);
   }
   invalidate(refresh=false,starOnly=false) {
      if (this.running) return;
      // Selecting the stars or changing their processing cannot change a
      // standalone starless preview. A combined preview must still be rebuilt.
      if (starOnly && this.review && this.review.starlessOnly) { this.sync(); return; }
      if (refresh || this.review) this.dispose();
      this.tabs.currentPageIndex=0;
      if (this.visible) this.showReference();
      this.sync();
      this.status.text=this.previewBase.enabled ?
         'Use the color wheel to preview starless saturation or the gears to build the full Screen preview.' :
         'Select a stretched starless image. Add its aligned stars layer to build a Screen composite.';
      this.updateDestination();
   }
   updateDestination() {
      const base=this.base.currentView, direct=this.inPlace.checked && scmRGB(base);
      this.create.toolTip=direct ?
         'Apply the matched Screen result to '+base.id+'. One Undo restores the original starless image.' :
         'Create image. Open the matched Screen result in a new window from any comparison view.';
      if (!this.review || !this.review.output) return;
      if (this.review.inPlace!==direct) {
         try {
            scmScreenDestination(this.review,direct);
            if (this.current===0 || this.current===1) this.display(this.current,true);
         } catch(e) {
            this.invalidate();
            this.status.text='Could not refresh the Screen preview. '+(e.message || String(e));
            return;
         }
      }
      const action=direct ? 'The green check mark replaces '+base.id+' with the matched Screen result. Undo restores the original.' :
         'Click the green check mark to create a new Screen image.';
      const note=this.review.stats.note;
      this.status.text=(note ? note+' ' : '')+action;
      if (this.review.hasProfile) this.status.text+=' Only new windows omit embedded ICC profiles.';
   }
   display(index,advancing=false) {
      const r=this.review;
      if (!r || !this.indices.includes(index)) return;
      if (!advancing) this.starlessPartner=index===SCM_DIFF ? SCM_DIFF : SCM_BASE;
      if (index===2 && !r.frames[2]) r.frames[2]=scmRender(r.adjusted,r.inputs[1].view.window);
      if (index===SCM_RAW_STARS && !r.frames[index]) r.frames[index]=scmRender(this.stars.currentView.window);
      if (index===SCM_BASE && !r.frames[index]) r.frames[index]=scmReference(this.base.currentView,r.stats.region);
      if (index===SCM_OPT && !r.frames[index]) r.frames[index]=scmReference(r.optimized.mainView,r.stats.region,r.inputs[0].view.window);
      this.current=index;
      const item=this.indices.indexOf(index);
      if (this.frame.currentItem!==item) this.frame.currentItem=item;
      if (this.viewer.isValid) this.viewer.regenerate(r.frames[index]);
      else { this.viewer.setImage(r.frames[index]); this.viewer.zoomToFit(); }
      this.viewer.setStatusMessage(SCM_FRAMES[index]+'    ·    '+r.frames[index].width+' × '+r.frames[index].height+' px');
      const m=r.stats, c=r.changes;
      if (index===SCM_DIFF)
         this.summary.text=c.changed ?
            'Black is unchanged. White starts at an absolute RGB channel change of '+c.white.toPrecision(4)+
            '.\nLargest channel change  '+c.peak.toPrecision(5)+'    ·    Changed pixels  '+scmPrecise(c.changed/c.total) :
            'No pixels changed. The starless difference is black.';
      else if (index===SCM_OPT || index===SCM_BASE)
         this.summary.text='Reference P90  '+scmPrecise(m.initialP90)+' → '+scmPrecise(m.finalP90)+
            '    ·    Gain  '+m.baseGain.toFixed(2)+'×\n'+(c ?
               'Changed pixels  '+c.changed+' / '+c.total+'    ·    '+scmPrecise(c.changed/c.total) :
               'Optimization is off. Choose Full image or Luminance mask to compare changes.');
      else {
         const layer=index===2 || index===SCM_RAW_STARS;
         const comparison=layer ? 'Stars alone, P90  '+scmPrecise(m.layerBefore)+' → '+scmPrecise(m.layerAfter) :
            'Stars in Screen, P90  '+scmPrecise(m.before)+' → '+scmPrecise(m.after);
         this.summary.text=comparison+'    ·    Gain  '+m.gain.toFixed(2)+'×\n'+
            (m.starSource ? 'Screen target  '+scmPrecise(m.target)+'    ·    '+m.starSource : 'Manual gain')+
            '    ·    '+m.used+' star pixels';
      }
      this.sync();
   }
   statistics() {
      const r=this.review, m=r.stats, c=r.changes;
      const add=(name,before,after)=>{
         const node=new TreeBoxNode(this.report);
         [name,before,after].forEach((v,i)=>node.setText(i,v===undefined ? '—' : String(v)));
      };
      this.report.clear();
      add('Starless reference samples',m.initialCount,m.referenceCount);
      add('Reference median saturation',scmPrecise(m.initial),scmPrecise(m.reference));
      add('Reference P90 saturation',scmPrecise(m.initialP90),scmPrecise(m.finalP90));
      add('Starless P90 goal',undefined,scmPrecise(m.goal));
      add('Starless gain','1.00×',m.baseGain.toFixed(2)+'×');
      if (c) {
         const count=n=>n+'  ('+scmPrecise(n/c.total)+')';
         add('Whole image, mean saturation',scmPrecise(c.meanBefore),scmPrecise(c.meanAfter));
         add('Pixels at ≥ 95% saturation',count(c.highBefore),count(c.highAfter));
         add('Starless pixels',c.total,c.total);
         if (m.masked) add('Black mask pixels',undefined,count(c.protectedCount));
         add('Changed RGB pixels',undefined,count(c.changed));
         add('Saturation increased',undefined,count(c.increased));
         add('Saturation decreased',undefined,count(c.decreased));
         add('Mean absolute saturation change',undefined,(100*c.meanAbs).toPrecision(5)+' pp');
         add('Peak absolute saturation change',undefined,(100*c.peakAbs).toPrecision(5)+' pp');
         add('Largest channel change',undefined,c.peak.toPrecision(6));
         add('Difference white level',undefined,c.changed ? c.white.toPrecision(6) : 'No change');
      }
      if (!r.starlessOnly) {
         if (m.starSource) {
            add('Star target source',undefined,m.starSource);
            add('Star reference samples',undefined,m.starRefCount);
            add('Star reference median',undefined,scmPrecise(m.starMedian));
            add('Screen target',undefined,scmPrecise(m.target));
         }
         add('Sampled star pixels',m.used,m.used);
         add('Stars alone, P90',scmPrecise(m.layerBefore),scmPrecise(m.layerAfter));
         add('Stars in Screen, P90',scmPrecise(m.before),scmPrecise(m.after));
         add('Star gain','1.00×',m.gain.toFixed(2)+'×');
      }
      add('Starless input brightness, median',scmPrecise(m.starlessCheck.median));
      add('Starless input brightness, P99',scmPrecise(m.starlessCheck.p99));
      if (m.starsCheck) add('Stars input brightness, P99.9',scmPrecise(m.starsCheck.p999));
      const decision=check=>check.confirmed ? 'User confirmed' : 'Plausible';
      add('Starless stretch',decision(m.starlessCheck));
      if (m.starsCheck) add('Stars stretch',decision(m.starsCheck));
      for (let i=0;i<3;++i) this.report.adjustColumnWidthToContents(i);
   }
   build(starlessOnly=false) {
      if (this.running) return;
      this.dispose();
      this.tabs.currentPageIndex=0;
      this.running=true; this.stopping=false; this.sync();
      const abort=console.abortEnabled;
      try {
         console.abortEnabled=true;
         const o=this.options();
         const a=this.base.currentView,s=this.stars.currentView;
         this.review=scmBuild(a,s,o,message=>{
            if (message) this.status.text=message+'…';
            CoreApplication.processEvents();
            if (this.stopping || console.abortRequested) throw new Error('Stopped. Neither input was changed.');
         },starlessOnly,message=>new MessageBox(message+
            '\n\nAn STF changes only the display. Have you permanently stretched this image?',
            SCM_TITLE,StdIcon.Warning,StdButton.No,StdButton.Yes).execute()===StdButton.Yes);
         const m=this.review.stats;
         if (!starlessOnly && o.auto) this.gain.setValue(m.gain);
         const indices=starlessOnly ? [SCM_BASE] : [0,1,2,SCM_BASE];
         if (o.optimize) indices.push(SCM_OPT,SCM_DIFF);
         if (!starlessOnly) indices.push(SCM_RAW_STARS);
         this.setFrames(indices);
         const change=(x,y)=>scmPct(x)+' → '+scmPct(y);
         const results=[change(m.initial,m.reference),change(m.initialP90,m.finalP90),
            starlessOnly ? '—' : change(m.before,m.after),m.baseGain.toFixed(2)+'×',
            scmPct(!starlessOnly && o.auto ? m.target : null)];
         this.readings.forEach((l,i)=>{l.text=results[i];});
         this.statistics();
         this.display(starlessOnly ? (o.optimize ? SCM_OPT : SCM_BASE) : 0);
         if (starlessOnly)
            this.status.text=o.optimize ? 'Use Play or Step to compare starless images. Click the gears to add the stars.' :
               'Starless measurements are ready. Choose an optimization mode and preview again to see changes.';
         else {
            this.review.hasProfile=!!(a.window.iccProfile.length || s.window.iccProfile.length);
            this.updateDestination();
         }
      } catch(e) {
         this.dispose(); this.status.text=e.message || String(e);
         console.warningln(SCM_TITLE+' — '+this.status.text);
      } finally {
         console.abortEnabled=abort; this.running=false; this.sync();
      }
   }
   acceptResult() {
      if (this.running || !this.review || !this.review.output || this.review.applied) return;
      this.setBlinking(false);
      this.create.enabled=false;
      try {
         if (this.inPlace.checked)
            scmApply(this.review,this.base.currentView,this.stars.currentView,this.maskList.currentView);
         scmShow(this.review,this.keep.checked,this.keepBase.checked);
         this.ok();
      } catch(e) {
         const applied=this.review.applied;
         this.invalidate();
         this.status.text=(applied ? 'Screen applied. ' : '')+(e.message || String(e));
         console.warningln(SCM_TITLE+' — '+this.status.text);
      }
   }
}

#ifndef SCM_LIBRARY
function scmMain() {
   CoreApplication.ensureMinimumVersion(1,9,5);
   if (Parameters.isViewTarget) throw new Error('Run '+SCM_TITLE+' globally to select both images.');
   const d=new SCMDialog(scmReadInstance());
   try { d.execute(); }
   finally { d.dispose(); }
}
scmMain();
#endif
