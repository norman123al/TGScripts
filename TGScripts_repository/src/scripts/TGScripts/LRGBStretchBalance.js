#engine v8
#ifndef LSB_LIBRARY
#feature-id LRGBStretchBalance : TG Scripts > LRGB Stretch Balance
#feature-info Match registered linear L and RGB images with MultiscaleAdaptiveStretch. Apply the LRGB combination or stretch both images separately.
#endif
#include <pjsr/controls/ImageView.js>
#include "lib/TGFileProtection.js"

/* LRGB Stretch Balance 0.9.2 | TG Scripts | PixInsight 1.9.5+, V8
 * All trials use hidden windows. Only the explicit Apply action edits the inputs.
 * This product is based on software from the PixInsight project, developed by
 * Pleiades Astrophoto and its contributors (https://pixinsight.com/).
 */
const LSB_VERSION = '0.9.2';
const LSB_INSTANCE_FORMAT = 1;
// Keep linked setups distinct so 0.7.1 cannot silently restore them by ID.
const LSB_LINKED_FORMAT = 2;
// Older versions must reject separate stretches instead of applying LRGB.
const LSB_STRETCH_FORMAT = 3;
const LSB_DIFFERENCE = 4;
const LSB_LIMITS = 5;
const LSB_SKY = 6;
const LSB_WITHOUT_CONTRAST = 7;
const LSB_CONTRAST_LABEL = 'Without local contrast';
const LSB_ENHANCED_L = 8;
const LSB_ENHANCED_LABEL = 'L with local contrast';
const LSB_HAS_CONTRAST = CoreApplication.versionBuild>=1727 && typeof LocalContrastTransformation==='function';
const LSB_LIMIT_COLORS = [0,0xffb000,0x00dfff,0xff45c8]; // none, absolute, increase, both
const LSB_BLINK_INTERVAL = 0.75;
const LSB_REFRESH_DELAY = 0.6;
const LSB_TITLE = 'LRGB Stretch Balance';
const LSB_FILE = #__FILE__;
const LSB_SCALES = [8,16,32,64,128,256,512,1024];
// Minimum, maximum and display precision shared by the controls and saved settings.
const LSB_RANGES = {
   ceiling:[0.010,0.500,3], saturation:[0.10,1,2], target:[0.001,0.500,3],
   unit:[0,1,2], contrast:[0.01,1,2], interval:[0.10,10,2]
};

function lsbDefaults() {
   const mas = {target:0.080, aggression:0.55, compression:0.50, recovery:0.80, scale:256};
   return {auto:true, ceiling:0.100, saturation:0.90, rise:0.03, roi:null,
      localContrast:false, contrastAmount:0.25,
      l:{...mas}, rgb:{...mas, enhance:false, amount:0.50, boost:0.35, mask:true}};
}
function lsbExists(v) { return v && !v.isNull; }
function lsbClose(w) { if (lsbExists(w)) w.forceClose(); }
function lsbBound(x,a,b) { return Math.min(b,Math.max(a,x)); }
function lsbRound(x,n=3) { return Number(x.toFixed(n)); }
function lsbRect(r) { return new Rect(r.x,r.y,r.x+r.w,r.y+r.h); }
function lsbQuantile(sorted,p) { return sorted[Math.floor((sorted.length-1)*p)]; }
function lsbCheck(ok,message) { if (!ok) throw new Error(message); }
function lsbState(v) {
   const im=v.image;
   return {view:v, id:v.id, history:v.historyIndex, width:im.width, height:im.height,
      bits:im.bitsPerSample, channels:im.numberOfChannels, ws:JSON.stringify(v.window.rgbWorkingSpace)};
}
function lsbUnchanged(state) {
   const v=state.view;
   lsbCheck(lsbExists(v) && v.isMainView,'An input has closed. Select both images again.');
   const s=lsbState(v);
   lsbCheck(Object.keys(s).every(k=>k==='view' || s[k]===state[k]) && v.image.isReal,
      'The input '+state.id+' changed. Build a fresh preview.');
}
// Applies to both live images and the dimensions stored in process icons.
function lsbGridError(a,b) {
   if ([a,b].some(im=>im && Math.min(im.width,im.height)<128))
      return 'Use images of at least 128 by 128 pixels.';
   if (a && b && (a.width!==b.width || a.height!==b.height))
      return 'Register RGB to the L pixel grid and crop both to identical dimensions. Binning alone cannot define the alignment.';
   return '';
}
function lsbValidate(l,rgb,o) {
   lsbCheck([l,rgb].every(v=>lsbExists(v) && v.isMainView),'Choose both main images.');
   const a=l.image, b=rgb.image;
   lsbCheck(!a.isColor && a.numberOfChannels===1 && b.colorSpace===ColorSpace.RGB && b.numberOfChannels===3,
      'Use a single-channel L and a three-channel RGB without alpha channels.');
   lsbCheck(a.isReal && b.isReal,'Convert both inputs to 32- or 64-bit floating point first.');
   const gridError=lsbGridError(a,b);
   lsbCheck(!gridError,gridError);
   lsbCheck(o.ceiling>=0.01 && o.ceiling<=0.50 && o.saturation>=0.1 && o.saturation<=1 && o.rise>=0 && o.rise<=1,
      'Check the background and saturation limits.');
   if (o.localContrast) {
      lsbCheck(LSB_HAS_CONTRAST,'Local contrast requires LocalContrastTransformation on PixInsight build 1727 or later.');
      lsbCheck(Number.isFinite(o.contrastAmount) && o.contrastAmount>=0.01 && o.contrastAmount<=1,
         'Use a local contrast amount between 0.01 and 1.00.');
   }
   if (o.roi) {
      const r=o.roi;
      lsbCheck(r.x>=0 && r.y>=0 && r.w>=16 && r.h>=16 && r.x+r.w<=a.width && r.y+r.h<=a.height,
         'Choose a sky preview of at least 16 by 16 pixels inside the common image.');
   }
   if (!o.auto) for (const p of [o.l,o.rgb]) {
      lsbCheck(p.target>=0.001 && p.target<=o.ceiling+1e-9,
         'Both MAS targets must be at or below your background limit.');
      lsbCheck([p.aggression,p.compression,p.recovery].every(x=>x>=0 && x<=1) &&
         LSB_SCALES.includes(p.scale),'Check the manual MAS settings.');
   }
}

// Sample registered pixels at the same stride. Averaging the small image
// would suppress background noise and bias the MAS shadows estimate.
function lsbCopy(v,step=1,reference=null) {
   let id='TG_Balance', i=0;
   while (lsbExists(View.viewById(id))) id='TG_Balance_'+(++i);
   const src=v.image, n=src.numberOfChannels;
   const width=Math.ceil(src.width/step), height=Math.ceil(src.height/step);
   const w=new ImageWindow(width,height,n,src.bitsPerSample,true,src.isColor,id);
   try {
      const t=w.mainView;
      t.beginProcess(UndoFlag.NoSwapFile);
      try {
         const dst=t.image;
         if (step===1) dst.assign(src,new Rect(0,0,width,height),0,n-1);
         else {
            const row=new Float64Array(src.width), data=new Float64Array(width*height);
            for (let c=0;c<n;++c) {
               for (let j=0;j<height;++j) {
                  src.getSamples(row,new Rect(0,j*step,src.width,j*step+1),c);
                  for (let x=0;x<width;++x) data[j*width+x]=row[x*step];
               }
               // A small preview needs denser samples than the rest of the
               // field. Pick one source pixel per cell, without averaging.
               if (reference) {
                  const {roi,r}=reference;
                  for (let j=0;j<r.h;++j) {
                     const y=roi.y+Math.floor((j+0.5)*roi.h/r.h);
                     src.getSamples(row,new Rect(roi.x,y,roi.x+roi.w,y+1),c);
                     const start=(r.y+j)*width+r.x;
                     for (let i=0;i<r.w;++i)
                        data[start+i]=row[Math.floor((i+0.5)*roi.w/r.w)];
                  }
               }
               dst.setSamples(data,new Rect(0,0,width,height),c);
            }
         }
         dst.resetSelections();
      } finally { t.endProcess(); }
      w.rgbWorkingSpace=v.window.rgbWorkingSpace;
      return w;
   } catch(e) { lsbClose(w); throw e; }
}

function lsbBackground(im,r,linear=false) {
   const box=lsbRect(r), med=[];
   for (let c=0;c<im.numberOfChannels;++c) med.push(im.median(box,c,c));
   lsbCheck(med.every(Number.isFinite),'The reference has invalid pixel samples.');
   if (linear) lsbCheck(Math.min(...med)>0,'Choose unclipped sky with a positive median in every channel.');
   return Math.max(...med);
}

// Rank brightness independently in the two exposures. Penalize variation,
// luminous outliers and the very darkest tiles (often registration edges).
function lsbSky(l,rgb) {
   const side=Math.max(16,Math.floor(Math.min(l.width,l.height)/12));
   const candidates=[];
   for (let j=0;j<10;++j) for (let i=0;i<10;++i) {
      const r={x:Math.round((l.width-side)*(i+1)/11),y:Math.round((l.height-side)*(j+1)/11),w:side,h:side};
      const channels=[];
      for (const im of [l,rgb]) for (let c=0;c<im.numberOfChannels;++c) {
         const a=new Float64Array(side*side);
         im.getSamples(a,lsbRect(r),c);
         a.sort();
         const m=lsbQuantile(a,0.5), lo=lsbQuantile(a,0.05), hi=lsbQuantile(a,0.95);
         if (lo>0 && hi>lo && isFinite(hi))
            channels.push([m,hi-lo,lsbQuantile(a,0.99)-m]);
      }
      if (channels.length===4) candidates.push({r,channels,score:0});
   }
   lsbCheck(candidates.length>=4,'Too little unclipped sky. Crop registration borders or choose a sky preview.');
   for (let c=0;c<4;++c) for (let k=0;k<3;++k) {
      candidates.sort((a,b)=>a.channels[c][k]-b.channels[c][k]);
      for (let i=0;i<candidates.length;++i) {
         const rank=i/(candidates.length-1);
         candidates[i].score+=(c===0 ? 3 : 1)*(k===0 ? Math.abs(rank-0.18) : rank*(k===1 ? 0.32 : 0.22));
      }
   }
   return candidates.sort((a,b)=>a.score-b.score)[0].r;
}

function lsbStretch(source,p,roi,step=1) {
   const w=lsbCopy(source);
   try {
      const m=new MultiscaleAdaptiveStretch;
      m.targetBackground=p.target;
      m.aggressiveness=p.aggression;
      m.dynamicRangeCompression=p.compression;
      m.contrastRecovery=p.recovery>0;
      m.contrastRecoveryIntensity=p.recovery;
      m.scaleSeparation=lsbBound(2**Math.round(Math.log2(p.scale/step)),8,1024);
      m.saturationEnabled=!!p.enhance && source.image.isColor;
      if (m.saturationEnabled) {
         m.saturationAmount=p.amount;
         m.saturationBoost=p.boost;
         m.saturationLightnessMask=p.mask;
      }
      m.backgroundROIEnabled=true;
      m.backgroundROIX0=roi.x; m.backgroundROIY0=roi.y;
      m.backgroundROIWidth=roi.w; m.backgroundROIHeight=roi.h;
      lsbCheck(m.executeOn(w.mainView,false),'MultiscaleAdaptiveStretch failed. See the Process Console.');
      return w;
   } catch(e) { lsbClose(w); throw e; }
}

function lsbCombine(l,rgb) {
   const p=new LRGBCombination;
   // The color channels already reside in the target. Route only the L input.
   const routes=p.channels;
   for (let c=0;c<3;++c) routes[c][0]=false;
   routes[3][0]=true;
   routes[3][1]=l.mainView.id;
   p.channels=routes;
   lsbCheck(p.executeOn(rgb.mainView,false),'LRGBCombination failed. See the Process Console.');
}

// Use the very same MAS results and saturation limits for both sides.
// Release the comparison window before processing the final luminance.
function lsbWithoutContrast(l,rgb,o,frames,progress) {
   const copy=lsbCopy(rgb.mainView);
   try {
      const match=lsbReference(l.mainView.image,copy.mainView.image,progress);
      lsbCombine(l,copy);
      const guard=lsbProtect(copy,match.sat,o.saturation,o.rise,progress);
      frames[LSB_WITHOUT_CONTRAST]=copy.mainView.image.render();
      return {mean:match.mean,changed:guard.changed};
   } finally { lsbClose(copy); }
}

function lsbEnhanceL(l,amount) {
   const p=new LocalContrastTransformation;
   p.linear=false;
   p.amount=amount;
   p.noiseThreshold=2;
   p.highlightProtection=true;
   p.highlightThreshold=0.90;
   lsbCheck(p.executeOn(l.mainView,false),'LocalContrastTransformation failed. See the Process Console.');
}

// Trial measurements use paired positions throughout the field. CIE L* is
// the component replaced by LRGBCombination, including for nondefault RGBWS.
function lsbTrial(v,settings,r,step) {
   const w=lsbStretch(v,settings,r,step);
   let light;
   try {
      const im=w.mainView.image, n=im.width*im.height, color=im.isColor;
      const samples=new Float32Array(n);
      if (color) { light=new Image; im.getLightness(light); light.getSamples(samples); }
      else im.getSamples(samples);
      const sky=lsbBackground(im,r), scalar=color ? light : im;
      const m=scalar.median(lsbRect(r),0,0);
      const noise=1.4826*scalar.MAD(m,lsbRect(r),0,0);
      const skip=Math.max(1,Math.floor(n/50000)), values=[];
      let black=0,white=0;
      for (let i=0;i<n;i+=skip) {
         const x=samples[i];
         if (x<=0.00001) ++black;
         if (x>=0.99999) ++white;
         values.push(x);
      }
      values.sort((a,b)=>a-b);
      const peak=lsbQuantile(values,0.998);
      lsbCheck(Number.isFinite(peak+sky+noise) && peak>0,'MAS produced no usable signal. Check the sky reference and linear data.');
      return {p:settings, samples, sky, noise, peak, m, skip, black:black/values.length, white:white/values.length};
   } finally { if (light) light.free(); lsbClose(w); }
}

function lsbScore(a,b,limit) {
   // Give bright structures and intermediate signals their own votes even
   // when most of the field is empty. Underestimating L increases chroma risk.
   const sum=[0,0,0,0], counts=[0,0,0,0];
   for (let i=0;i<a.samples.length;i+=a.skip) {
      const x=a.samples[i], y=b.samples[i], d=x-y;
      const k=y<b.m+2*b.noise ? 0 : y<0.30 ? 1 : y<0.65 ? 2 : 3;
      sum[k]+=Math.abs(d)*(d<0 ? 1.35 : 1);
      counts[k]++;
   }
   let loss=0;
   for (let k=0;k<4;++k) loss+=sum[k]/Math.max(20,counts[k]);
   for (const t of [a,b]) {
      loss+=8*Math.max(0,t.sky-limit*0.97)+0.5*Math.abs(t.sky-limit*0.82);
      loss+=0.7*Math.max(0,t.noise-t.m*0.3)+2*t.black+5*t.white;
      loss+=0.14*Math.max(0,0.56-t.peak)+0.25*Math.max(0,t.peak-0.965);
   }
   return loss;
}

function lsbSearch(l,rgb,r,step,o,progress) {
   const scale=lsbBound(2**Math.round(Math.log2(Math.min(l.image.width,l.image.height)*step/12)),32,512);
   const target=f=>lsbBound(lsbRound(f*o.ceiling),0.001,o.ceiling);
   const trial=(v,p)=>{
      progress('Testing MAS on '+(v.image.isColor?'RGB':'L')+'  ·  trial '+(++n)+' of 13');
      return lsbTrial(v,p,r,step);
   };
   let n=0, best=null;
   const colors=[],mono=[];
   for (const [f,aggression,compression,recovery] of [[0.82,0.55,0.50,0.80],[0.69,0.40,0.62,0.68],
      [0.90,0.64,0.40,0.85],[0.82,0.48,0.28,0.65]]) {
      const p={target:target(f),aggression,compression,recovery,scale};
      colors.push(trial(rgb,{...o.rgb,...p,enhance:false}));
      mono.push(trial(l,p));
   }
   function compare(a,b) {
      const score=lsbScore(a,b,o.ceiling);
      if (!best || score<best.score) best={a,b,score};
   }
   for (const a of mono) for (const b of colors) compare(a,b);
   // Refine L against the selected RGB lightness, in either direction.
   const base=best.a.p, ref=best.b;
   const matched=lsbBound(lsbRound(base.target*ref.m/Math.max(0.001,best.a.m)),0.001,target(0.95));
   for (const [da,dc,f] of [[0,0,1],[-0.18,0,1],[0.18,0,1],[0,0.22,0.9],[0,-0.22,1.1]]) {
      const p={...base, target:lsbBound(lsbRound(matched*f),0.001,target(0.95)),
         aggression:lsbRound(lsbBound(base.aggression+da,0.10,0.88),2),
         compression:lsbRound(lsbBound(base.compression+dc,0.04,0.95),2)};
      const a=trial(l,p);
      for (const b of colors) compare(a,b);
   }
   return {l:best.a.p,rgb:best.b.p};
}

function lsbPlan(l,rgb,o,progress) {
   if (!o.auto && o.roi) return {l:o.l,rgb:o.rgb,roi:o.roi};
   let step=Math.max(1,Math.ceil(Math.sqrt(l.image.width*l.image.height/640000)));
   step=Math.min(step,Math.max(1,Math.floor(Math.min(l.image.width,l.image.height)/128)));
   let a,b;
   try {
      progress('Reading the common field');
      let roi=o.roi,r=roi,reference=null;
      if (roi && step>1) {
         // The trial grid samples source coordinates 0, step, 2*step, ...
         // Round both ends up to keep precisely those in the half-open ROI.
         const x=Math.ceil(roi.x/step), y=Math.ceil(roi.y/step);
         const w=Math.ceil((roi.x+roi.w)/step)-x, h=Math.ceil((roi.y+roi.h)/step)-y;
         r={x,y,w,h};
         if (w<16 || h<16) {
            // Reserve enough space in the trial images for MAS, but fill
            // it exclusively from the user's rectangle in both originals.
            r.w=Math.max(16,w); r.h=Math.max(16,h);
            r.x=lsbBound(x-Math.floor((r.w-w)/2),0,Math.ceil(l.image.width/step)-r.w);
            r.y=lsbBound(y-Math.floor((r.h-h)/2),0,Math.ceil(l.image.height/step)-r.h);
            reference={roi,r};
         }
      }
      const lv=step===1 ? l : (a=lsbCopy(l,step,reference)).mainView;
      const cv=step===1 ? rgb : (b=lsbCopy(rgb,step,reference)).mainView;
      if (!roi) {
         progress('Evaluating 100 sky regions');
         r=lsbSky(lv.image,cv.image);
         roi={x:r.x*step,y:r.y*step,w:r.w*step,h:r.h*step};
      }
      const params=o.auto ? lsbSearch(lv,cv,r,step,o,progress) : {l:o.l,rgb:o.rgb};
      return {...params,roi};
   } finally { lsbClose(a); lsbClose(b); }
}

function lsbSaturation(r,g,b) {
   const high=Math.max(r,g,b);
   return high>0 ? (high-Math.min(r,g,b))/high : 0;
}

// Full-resolution scan, bounded working buffers. Keep just the reference
// saturation while the RGB working window becomes the combination target.
function lsbStrips(im,progress,fn) {
   const w=im.width,h=im.height,rows=Math.min(h,Math.max(1,Math.floor(262144/w)));
   const values=[0,1,2].map(()=>new Float64Array(rows*w));
   for (let y=0;y<h;y+=rows) {
      progress(null);
      const box=new Rect(0,y,w,Math.min(h,y+rows));
      for (let c=0;c<3;++c) im.getSamples(values[c],box,c);
      if (fn(values,box,y*w,box.height*w))
         for (let c=0;c<3;++c) im.setSamples(values[c],box,c);
   }
}
function lsbReference(l,rgb,progress) {
   // Keep the precision used to compute saturation. Rounding the reference
   // down could otherwise make an unchanged color exceed a zero-rise cap.
   const sat=new Float64Array(rgb.width*rgb.height), lt=new Image;
   const lum=new Float64Array(Math.max(rgb.width,262144)), light=new Float64Array(lum.length);
   let sum=0, n=0, signal=0, signalN=0;
   try {
      lsbStrips(rgb,progress,([r,g,b],box,start,count)=>{
         rgb.getLightness(lt,box);
         lt.getSamples(light);
         l.getSamples(lum,box,0);
         for (let i=0;i<count;++i) {
            const d=Math.abs(lum[i]-light[i]);
            sum+=d; ++n;
            if (light[i]>0.20) { signal+=d; ++signalN; }
            sat[start+i]=lsbSaturation(r[i],g[i],b[i]);
         }
         return false;
      });
      lsbCheck(Number.isFinite(sum),'Invalid samples after stretching. Check both images.');
      return {sat, mean:sum/n, bright:signalN ? signal/signalN : null};
   } finally { lt.free(); }
}

// Blend only excess chroma toward a neutral pixel of identical CIE Y.
// Use the image's transfer curve in both directions. Bisection keeps the
// valid side of the HSV bound even for a channel clipped to zero. Once a
// reference sample is consumed, reuse its slot for the absolute RGB change.
function lsbProtect(window,ref,limit,rise,progress,limitMask) {
   const ws=window.rgbWorkingSpace, y=ws.Y, norm=y[0]+y[1]+y[2];
   const decode=ws.srgbGamma ? x=>x<=0.04045 ? x/12.92 : ((x+0.055)/1.055)**2.4 : x=>x**ws.gamma;
   const encode=ws.srgbGamma ? x=>x<=0.0031308 ? 12.92*x : 1.055*x**(1/2.4)-0.055 : x=>x**(1/ws.gamma);
   let changed=0, before=0, after=0, clipped=0, peakChange=0;
   const exceeded=[0,0,0,0];
   const v=window.mainView;
   const single=v.image.bitsPerSample===32;
   v.beginProcess(UndoFlag.NoSwapFile);
   try {
      lsbStrips(v.image,progress,([r,g,b],box,start,count)=>{
         let dirty=false;
         for (let i=0;i<count;++i) {
            const max=Math.max(r[i],g[i],b[i]), min=Math.min(r[i],g[i],b[i]);
            if (!(min>=0 && max<=1)) throw new Error('Combination produced invalid or out-of-range samples.');
            const s=max>0 ? (max-min)/max : 0, allowed=ref[start+i]+rise, cap=Math.min(limit,allowed);
            ref[start+i]=0;
            if (max>=0.99999) ++clipped;
            before=Math.max(before,s);
            let finalS=s;
            // Reserve the rounding margin for the blend itself. At or below
            // the limit, leave every channel exactly as LRGBCombination wrote it.
            if (s>cap) {
               // Classify the original saturation against each limit independently.
               // The stricter limit still determines the single correction.
               const reason=(s>limit ? 1 : 0) | (s>allowed ? 2 : 0);
               ++exceeded[reason];
               const R=decode(r[i]), G=decode(g[i]), B=decode(b[i]);
               const Y=(R*y[0]+G*y[1]+B*y[2])/norm;
               const high=Math.max(R,G,B)-Y, low=Math.min(R,G,B)-Y;
               let a=0, z=1;
               for (let k=0;k<15;++k) {
                  const t=(a+z)*0.5;
                  if (encode(Y+t*low)>=(1-cap+1e-6)*encode(Y+t*high)) a=t;
                  else z=t;
               }
               const oldR=r[i], oldG=g[i], oldB=b[i];
               r[i]=encode(Y+a*(R-Y)); g[i]=encode(Y+a*(G-Y)); b[i]=encode(Y+a*(B-Y));
               // Compare at the destination precision, before either frame
               // is quantized for display. A luminance difference would
               // suppress the very color corrections we want to see.
               const delta=Math.max(Math.abs(oldR-(single ? Math.fround(r[i]) : r[i])),
                  Math.abs(oldG-(single ? Math.fround(g[i]) : g[i])),
                  Math.abs(oldB-(single ? Math.fround(b[i]) : b[i])));
               ref[start+i]=delta;
               peakChange=Math.max(peakChange,delta);
               finalS=lsbSaturation(r[i],g[i],b[i]);
               dirty=true;
               if (delta>0) {
                  ++changed;
                  // Two bits per pixel until the user first opens the color map.
                  const j=start+i;
                  if (limitMask) limitMask[Math.floor(j/4)]|=reason<<((j&3)*2);
               }
            }
            after=Math.max(after,finalS);
         }
         return dirty;
      });
   } finally { v.endProcess(); }
   lsbCheck(Number.isFinite(after) && after<=limit,'Saturation protection failed. No input changed.');
   return {changed,before,after,over:exceeded[1]+exceeded[3],overRise:exceeded[2]+exceeded[3],
      overBoth:exceeded[3],clipped,total:ref.length,peakChange};
}

// Display only. Exclude unchanged pixels from the stretch estimate so the
// scale works even when protection affects a tiny fraction of the field.
function lsbDifferenceFrame(delta,width,height,progress) {
   const hist=new Uint32Array(1025); // 32 logarithmic bins per stop
   let n=0, peak=0;
   for (let i=0;i<delta.length;++i) {
      if ((i & 1048575)===0) progress(null);
      const d=delta[i];
      if (d>0) {
         ++hist[lsbBound(1024+Math.ceil(32*Math.log2(d)),0,1024)];
         peak=Math.max(peak,d);
         ++n;
      }
   }
   if (n) {
      // The upper half percent can reach white. The asinh curve lifts
      // weak corrections and reserves black exclusively for zero change.
      let bin=0, rank=Math.ceil(0.995*n);
      while (bin<1024 && rank>hist[bin]) rank-=hist[bin++];
      const white=Math.min(peak,2**((bin-1024)/32)), scale=0.85/Math.asinh(100);
      for (let i=0;i<delta.length;++i) {
         if ((i & 1048575)===0) progress(null);
         if (delta[i]>0) delta[i]=0.15+scale*Math.asinh(100*Math.min(1,delta[i]/white));
      }
   }
   const gray=new Image(width,height,1,ColorSpace.Gray,8,PixelSampleType.Integer);
   try {
      gray.setSamples(delta);
      return gray.render();
   } finally { gray.free(); }
}

// Use the exact same stretch as Protection difference. The brightest channel
// of each marked pixel has the gray value of the original difference bitmap.
function lsbLimitFrame(gray,mask) {
   const palette=new Uint32Array(4*256);
   for (let reason=0;reason<4;++reason) {
      const color=LSB_LIMIT_COLORS[reason];
      for (let level=0;level<256;++level) {
         const component=shift=>Math.round(((color>>shift)&255)*level/255);
         palette[reason*256+level]=0xff000000|(component(16)<<16)|(component(8)<<8)|component(0);
      }
   }
   const frame=new Bitmap(gray.width,gray.height);
   const src=new Uint32Array(gray.pixelData()), dst=new Uint32Array(frame.pixelData());
   for (let i=0;i<dst.length;++i) {
      const reason=(mask[Math.floor(i/4)]>>((i&3)*2))&3;
      dst[i]=palette[reason*256+(src[i]&255)];
   }
   return frame;
}

function lsbDispose(result) {
   if (!result) return;
   lsbClose(result.output);
   if (result.frames) for (const b of result.frames) if (b) b.clear();
   result.output=null; result.frames=null; result.limitMask=null;
}

// Convert a neutral display sample to normalized CIE L*. The inverse of
// the merge is particularly nonlinear in dark pure-gamma working spaces.
function lsbNeutralLightness(x,ws) {
   const y=ws.srgbGamma ? (x<=0.04045 ? x/12.92 : ((x+0.055)/1.055)**2.4) : x**ws.gamma;
   return y<=(6/29)**3 ? (24389/2700)*y : 1.16*Math.cbrt(y)-0.16;
}

function lsbBuild(l,rgb,o,progress) {
   lsbValidate(l,rgb,o);
   const inputs=[lsbState(l),lsbState(rgb)];
   const plan=lsbPlan(l,rgb,o,progress), roi=plan.roi;
   for (const v of [l,rgb]) lsbBackground(v.image,roi,true);
   const maxPass=o.auto ? 4 : 1;
   for (let pass=1;pass<=maxPass;++pass) {
      let a,b,keep=false,frames=[];
      try {
         const suffix=pass===1 ? '' : '  ·  sky correction '+(pass-1);
         progress('Stretching full-resolution L'+suffix);
         a=lsbStretch(l,plan.l,roi);
         progress('Stretching full-resolution RGB'+suffix);
         b=lsbStretch(rgb,plan.rgb,roi);
         const masSky=lsbBackground(a.mainView.image,roi), rgbSky=lsbBackground(b.mainView.image,roi);
         frames[2]=a.mainView.image.render();
         let lSky=masSky, comparison=null;
         if (o.localContrast) {
            progress('Preparing protected LRGB without local contrast');
            comparison=lsbWithoutContrast(a,b,o,frames,progress);
            progress('Enhancing local contrast on stretched L');
            lsbEnhanceL(a,o.contrastAmount);
            lSky=lsbBackground(a.mainView.image,roi);
            frames[LSB_ENHANCED_L]=a.mainView.image.render();
         }
         progress('Measuring CIE lightness and RGB saturation');
         const match=lsbReference(a.mainView.image,b.mainView.image,progress);
         frames[1]=b.mainView.image.render();
         progress('Combining L with stretched RGB');
         lsbCombine(a,b);
         lsbClose(a); a=null;
         frames[3]=b.mainView.image.render();
         progress('Checking every pixel for excess saturation');
         const delta=match.sat;
         match.sat=null;
         const limitMask=new Uint8Array(Math.ceil(delta.length/4));
         const guard=lsbProtect(b,delta,o.saturation,o.rise,progress,limitMask);
         const finalSky=lsbBackground(b.mainView.image,roi);
         const sky=Math.max(masSky,lSky,rgbSky,finalSky), ok=sky<=o.ceiling;
         if (!ok && pass<maxPass) {
            // Restart from both linear inputs, never stretch a trial twice.
            const goal=0.93*o.ceiling, ws=b.rgbWorkingSpace;
            const lightRatio=lsbNeutralLightness(goal,ws)/lsbNeutralLightness(finalSky,ws);
            const next=(p,f)=>Math.max(0.001,Math.floor(1000*p.target*f+1e-8)/1000);
            plan.l={...plan.l,target:next(plan.l,Math.min(goal/Math.max(masSky,lSky),lightRatio,1))};
            plan.rgb={...plan.rgb,target:next(plan.rgb,Math.min(goal/rgbSky,goal/finalSky,1))};
            continue;
         }
         progress('Stretching the protection difference');
         frames[LSB_DIFFERENCE]=lsbDifferenceFrame(delta,b.mainView.image.width,b.mainView.image.height,progress);
         progress('Preparing full-resolution preview');
         inputs.forEach(lsbUnchanged);
         frames[0]=b.mainView.image.render();
         keep=true;
         return {inputs,plan,frames,output:b,guard,match,lSky,rgbSky,finalSky,ok,pass,
            comparison,masSky,contrastAmount:o.localContrast ? o.contrastAmount : 0,
            limitMask:guard.changed ? limitMask : null,ceiling:o.ceiling,saturation:o.saturation};
      } finally {
         lsbClose(a);
         if (!keep) lsbDispose({output:b,frames});
      }
   }
}

function lsbSkyOK(result,stretchOnly) {
   return !!result && (stretchOnly ? Math.max(result.masSky,result.rgbSky)<=result.ceiling : result.ok);
}

// Prepare both images before locking either original. Finish all assignments
// before ending either process so a failed copy can be cancelled on both.
function lsbWriteImages(result,images) {
   result.inputs.forEach(lsbUnchanged);
   const inputs=images.length===1 ? [result.inputs[1]] : result.inputs;
   const targets=images.map((out,i)=>{
      const state=inputs[i], v=state.view;
      lsbCheck(out.width===state.width && out.height===state.height && out.colorSpace===v.image.colorSpace &&
         out.numberOfChannels===state.channels && out.isReal && out.bitsPerSample===state.bits,
         'Unexpected result format for '+state.id+'.');
      return {v,out,history:state.history,masked:v.window.maskEnabled,stf:v.stf,begun:false};
   });
   const abort=console.abortEnabled;
   try {
      console.abortEnabled=false;
      for (const t of targets) t.v.window.maskEnabled=false;
      for (const t of targets) {
         t.v.beginProcess(UndoFlag.PixelData);
         t.begun=true;
      }
      for (const {v,out} of targets) {
         const im=v.image;
         im.pushSelections();
         try {
            im.resetSelections();
            im.assign(out,new Rect(0,0,out.width,out.height),0,out.numberOfChannels-1);
         } finally { im.popSelections(); }
      }
      for (const t of targets) {
         t.v.endProcess();
         t.begun=false;
      }
      // Avoid applying a second visual stretch to the nonlinear images.
      for (const {v} of targets) v.stf=[0,1,2,3].map(()=>[0.5,0,1,0,1]);
      result.applied=true;
   } catch(e) {
      for (const t of targets) if (t.begun) t.v.cancelProcess();
      for (const t of targets) {
         if (t.v.historyIndex!==t.history) t.v.historyIndex=t.history;
         t.v.stf=t.stf;
      }
      throw e;
   } finally {
      console.abortEnabled=abort;
      for (const t of targets) t.v.window.maskEnabled=t.masked;
   }
}

function lsbApply(result,stretchOnly=false,progress=()=>{}) {
   lsbCheck(lsbSkyOK(result,stretchOnly) && !result.applied && lsbExists(result.output),
      'Build a preview that meets the background limit first.');
   if (!stretchOnly) {
      lsbWriteImages(result,[result.output.mainView.image]);
      return;
   }
   // Keep the full-precision MAS plan, not two extra full-size images during
   // review. The display bitmaps are only for inspection.
   const {inputs,plan,ceiling}=result;
   inputs.forEach(lsbUnchanged);
   let a,b;
   try {
      progress('Preparing stretched L');
      a=lsbStretch(inputs[0].view,plan.l,plan.roi);
      progress('Preparing stretched RGB');
      b=lsbStretch(inputs[1].view,plan.rgb,plan.roi);
      const images=[a.mainView.image,b.mainView.image];
      lsbCheck(images.every(im=>lsbBackground(im,plan.roi)<=ceiling),
         'A stretched image exceeds the background limit. Build a fresh preview.');
      progress('Applying stretches to L and RGB');
      lsbWriteImages(result,images);
   } finally { lsbClose(a); lsbClose(b); }
}

function lsbHelp() {
   const dir=File.extractDrive(LSB_FILE)+File.extractDirectory(LSB_FILE);
   const name='/doc/scripts/LRGBStretchBalance/LRGBStretchBalance.html';
   for (const root of [dir,dir+'/../../..']) {
      const file=File.fullPath(root+name);
      if (File.exists(file)) { Dialog.openBrowser(file,LSB_TITLE+' — User Guide'); return; }
   }
   if (!Dialog.browseScriptDocumentation('LRGBStretchBalance'))
      new MessageBox('Use registered linear L and RGB. Build a preview and inspect the sky reference. '+
         'Choose Manual to refine the MAS parameters. Click the green check mark to choose how to apply the stretch. '+
         'Keep the doc folder beside the script to open the full guide.',LSB_TITLE,StdIcon.Information,StdButton.Ok).execute();
}

function lsbRow(...controls) {
   const row=new HorizontalSizer;
   row.spacing=7;
   for (const c of controls) {
      if (!c) row.addStretch();
      else if (Array.isArray(c)) row.add(c[0],c[1]);
      else row.add(c);
   }
   return row;
}
function lsbLabel(parent,text,width) {
   const c=new Label(parent); c.text=text;
   if (width) c.setFixedWidth(width);
   c.textAlignment=TextAlignment.Left|TextAlignment.VertCenter;
   return c;
}
function lsbBox(parent,title) {
   const c=new GroupBox(parent); c.title=title;
   c.sizer=new VerticalSizer; c.sizer.margin=9; c.sizer.spacing=6;
   return c;
}
function lsbChoice(parent,items,width) {
   const c=new ComboBox(parent);
   for (const item of items) c.addItem(item);
   c.currentItem=0;
   if (width) c.setFixedWidth(width);
   else {
      c.adjustToContents();
      c.setFixedWidth();
   }
   return c;
}
function lsbButton(parent,icon,action) {
   const c=new ToolButton(parent);
   c.setScaledFixedSize(24,24);
   c.icon=parent.scaledResource(icon);
   c.onClick=action;
   return c;
}
function lsbViewList(parent,color) {
   const views=new ViewList(parent);
   views.getMainViews();
   const valid=[];
   for (const w of ImageWindow.windows) {
      if (w.mainView.image.isColor===color) valid.push(w.mainView);
      else views.remove(w.mainView);
   }
   views.currentView=valid.length===1 ? valid[0] : new View;
   return views;
}
const LSB_LABELS=['Protected LRGB','Stretched RGB','Stretched L','LRGB before protection','Protection difference','Protection by limit','Sky reference'];
const LSB_LIMIT_TIP='Amber marks the saturation ceiling alone, cyan the maximum increase alone and magenta both limits. Black is unchanged. Inspect individual pixels at 1:1.';

function lsbPercent(n,total) {
   const pct=100*n/total;
   return n>0 && pct<0.001 ? '<0.001%' : pct.toFixed(3)+'%';
}

function lsbLimitLegend(g) {
   const entry=(reason,label,count)=>{
      const color=LSB_LIMIT_COLORS[reason].toString(16).padStart(6,'0');
      return '<span style="color:#'+color+'">■</span> '+label+' '+lsbPercent(count,g.total).replace('<','&lt;');
   };
   return [entry(1,'Saturation only',g.over-g.overBoth),entry(2,'Increase only',g.overRise-g.overBoth),
      entry(3,'Both',g.overBoth)].join('&nbsp;&nbsp;')+
      '<br/>Black is unchanged. Brighter colors show larger corrections.';
}

// ImageView renders Protected LRGB and owns all navigation. Paint the
// comparison on one side of the visible image using the same pixel grid.
function lsbInstallSplit(dialog) {
   const view=dialog.viewer, vp=view.scrollbox.viewport;
   const unit=vp.logicalPixelsToPhysical(1), hit=vp.logicalPixelsToPhysical(7);
   const resize=new Cursor(StdCursor.HorizontalSize);
   let drag=null, cursor=null, reduced=null;
   function layout() {
      if (!dialog.split.checked || !view.isValid) return null;
      const bitmap=dialog.review ? dialog.review.frames[dialog.comparisonFrame] : dialog.pendingSplit;
      if (!bitmap) return null;
      const origin=view.imageToViewport(0,0), end=view.imageToViewport(bitmap.width,bitmap.height);
      const left=Math.max(0,origin.x), right=Math.min(vp.width,end.x);
      const top=Math.max(0,origin.y), bottom=Math.min(vp.height,end.y);
      if (right<=left || bottom<=top) return null;
      const margin=Math.min(hit,(right-left)/4);
      const x=Math.round(lsbBound(left+dialog.splitPosition*(right-left),left+margin,right-margin));
      return {bitmap,origin,left,right,top,bottom,x,scale:(end.x-origin.x)/bitmap.width};
   }
   function hover(on) {
      if (on && !cursor) { cursor=vp.cursor; vp.cursor=resize; }
      if (!on && cursor) { vp.cursor=cursor; cursor=null; }
   }
   function clear() {
      drag=null;
      hover(false);
      if (reduced) { reduced.image.clear(); reduced=null; }
   }
   view.onCustomPaint=g=>{
      const s=layout();
      if (!s) return;
      const {bitmap,origin,x,top,bottom,scale}=s;
      g.pushState();
      try {
         g.resetTransformation();
         g.clipRect=dialog.frame===0 ? new Rect(x,0,vp.width,vp.height) : new Rect(0,0,x,vp.height);
         g.translateTransformation(origin.x,origin.y);
         if (scale>=1)
            g.drawScaledBitmap(0,0,Math.round(bitmap.width*scale),Math.round(bitmap.height*scale),bitmap);
         else {
            // Match ImageView's integer reduction. Cache just this rendition
            // so dragging and swapping sides never resample the source.
            const zoom=-Math.round(1/scale);
            if (!reduced || reduced.source!==bitmap || reduced.zoom!==zoom) {
               if (reduced) { reduced.image.clear(); reduced=null; }
               const im=bitmap.toImage();
               try { reduced={source:bitmap,zoom,image:im.render(zoom,false,true)}; }
               finally { im.free(); }
            }
            g.drawBitmap(0,0,reduced.image);
         }
      } finally { g.popState(); }
      g.pushState();
      try {
         g.resetTransformation();
         const y=Math.round((top+bottom)/2);
         g.antialiasing=true;
         for (const pen of [new Pen(0xd0111820,3*unit),new Pen(0xfffafafa,unit)]) {
            g.pen=pen;
            g.drawLine(x,top,x,bottom);
            if (bottom-top>2*hit) for (const dx of [-1,1]) for (const dy of [-1,1])
               g.drawLine(x+dx*hit,y,x+dx*3*unit,y+dy*4*unit);
         }
      } finally { g.popState(); }
   };
   const down=vp.onMousePress, move=vp.onMouseMove, up=vp.onMouseRelease, leave=vp.onLeave, hide=vp.onHide;
   const over=(s,x,y)=>s && y>=s.top && y<=s.bottom && Math.abs(x-s.x)<=hit;
   function slide(s,x) {
      dialog.splitPosition=lsbBound((x-drag-s.left)/(s.right-s.left),0,1);
      vp.update();
   }
   vp.onMousePress=function(x,y,button,buttons,mods) {
      const s=layout();
      if (button===MouseButton.Left && !mods && !view.scrolling && over(s,x,y)) {
         if (dialog.blinking) dialog.setBlinking(false);
         drag=x-s.x; hover(true);
      } else { hover(false); down.call(this,x,y,button,buttons,mods); }
   };
   vp.onMouseMove=function(x,y,buttons,mods) {
      const s=layout();
      if (drag!==null && s) { slide(s,x); return; }
      hover(false);
      move.call(this,x,y,buttons,mods);
      if (!buttons && !mods && over(s,x,y)) hover(true);
   };
   vp.onMouseRelease=function(x,y,button,buttons,mods) {
      if (drag!==null && button===MouseButton.Left) {
         const s=layout();
         if (s) slide(s,x);
         drag=null; hover(over(layout(),x,y));
      } else up.call(this,x,y,button,buttons,mods);
   };
   vp.onLeave=function() { hover(false); if (leave) leave.call(this); };
   vp.onHide=function() { clear(); if (hide) hide.call(this); };
   return clear;
}

// Check the complete setup before any NumericEdit can clamp a value or a
// view lookup can change a selection. The same checks guard both exports.
function lsbValidateInstance(saved) {
   const record=x=>x!==null && typeof x==='object' && !Array.isArray(x);
   lsbCheck(record(saved),'Cannot read this process icon. Expected an LRGB Stretch Balance setup.');
   if (!('formatVersion' in saved)) {
      // Versions through 0.7.0 wrote unversioned settings. Older icons lack
      // whole groups of controls, never just one member of a group.
      saved={...saved,formatVersion:LSB_INSTANCE_FORMAT};
      if (!('localContrast' in saved) && !('contrastAmount' in saved)) {
         saved.localContrast=false;
         saved.contrastAmount=lsbDefaults().contrastAmount;
         if (!('split' in saved) && !('splitPosition' in saved)) {
            saved.split=false;
            saved.splitPosition=0.5;
         }
      }
   }
   const linked=saved.formatVersion===LSB_LINKED_FORMAT, separate=saved.formatVersion===LSB_STRETCH_FORMAT;
   const combined=saved.formatVersion===LSB_INSTANCE_FORMAT ||
      (linked && (saved.lView?.filePath || saved.rgbView?.filePath));
   lsbCheck(separate ? saved.stretchOnly===true : combined && !('stretchOnly' in saved),
      'Unsupported LRGB Stretch Balance settings format. Open this icon with a compatible script version.');

   const errors=[];
   function range(label,value,[lo,hi,digits]) {
      if (Number.isFinite(value) && value>=lo && value<=hi) return true;
      const actual=Number.isFinite(value) ? ' ('+value+')' : '';
      errors.push(label+actual+' must be a number from '+lo.toFixed(digits)+' to '+hi.toFixed(digits)+'.');
      return false;
   }
   function flag(label,value) {
      if (typeof value!=='boolean') errors.push(label+' must be on or off.');
   }
   flag('Automatic mode',saved.auto);
   if ('autoPreview' in saved) flag('Auto preview',saved.autoPreview);
   const validLimit=range('Background',saved.ceiling,LSB_RANGES.ceiling);
   range('Saturation',saved.saturation,LSB_RANGES.saturation);
   range('Max. saturation increase',saved.rise,LSB_RANGES.unit);
   flag('Local contrast on L',saved.localContrast);
   range('Local contrast amount',saved.contrastAmount,LSB_RANGES.contrast);
   if (saved.localContrast===true && !LSB_HAS_CONTRAST)
      errors.push('Local contrast requires LocalContrastTransformation on PixInsight 1.9.6 build 1727 or later.');
   for (const [channel,p] of [['L',saved.l],['RGB',saved.rgb]]) {
      if (!record(p)) { errors.push('Missing or invalid '+channel+' MAS settings.'); continue; }
      if (range(channel+' target background',p.target,LSB_RANGES.target) &&
          saved.auto===false && validLimit && p.target>saved.ceiling+1e-9)
         errors.push(channel+' target background ('+p.target+') exceeds the Background limit ('+saved.ceiling+') in Manual mode.');
      range(channel+' aggressiveness',p.aggression,LSB_RANGES.unit);
      range(channel+' range compression',p.compression,LSB_RANGES.unit);
      range(channel+' contrast recovery',p.recovery,LSB_RANGES.unit);
      if (!LSB_SCALES.includes(p.scale))
         errors.push(channel+' scale separation must be one of '+LSB_SCALES.join(', ')+' pixels.');
      if (channel==='RGB') {
         flag('Enhance RGB saturation',p.enhance);
         range('RGB saturation amount',p.amount,LSB_RANGES.unit);
         range('RGB saturation boost',p.boost,LSB_RANGES.unit);
         flag('MAS lightness mask',p.mask);
      }
   }
   range('Blink interval (s)',saved.interval,LSB_RANGES.interval);
   flag('Split view',saved.split);
   range('Split divider position',saved.splitPosition,LSB_RANGES.unit);
   if (LSB_LABELS.indexOf(saved.comparison)<1 &&
       !([LSB_CONTRAST_LABEL,LSB_ENHANCED_LABEL].includes(saved.comparison) && saved.localContrast===true))
      errors.push('The selected comparison is unavailable for these settings.');

   const views=[];
   for (const [name,ref] of [['Luminance',saved.lView],['RGB target',saved.rgbView]]) {
      if (ref===null) continue; // An unassigned input is valid in a reusable preset.
      if (!record(ref) || typeof ref.id!=='string' || !/^[a-zA-Z_][a-zA-Z_0-9]*$/.test(ref.id) ||
          ![ref.width,ref.height].every(x=>Number.isSafeInteger(x) && x>0))
         errors.push(name+' requires a valid main image ID and positive integer dimensions.');
      else {
         views.push(ref);
         if ('filePath' in ref && (!(linked || separate) || !lsbLocalPath(ref.filePath)))
            errors.push(name+' has an invalid local file reference.');
      }
   }
   const gridError=lsbGridError(...views);
   if (gridError) errors.push(gridError);
   const r=saved.roi;
   if (r!==null && (!record(r) || ![r.x,r.y,r.w,r.h].every(Number.isSafeInteger) ||
       r.x<0 || r.y<0 || r.w<16 || r.h<16 || !views.length ||
       views.some(v=>r.x>v.width-r.w || r.y>v.height-r.h)))
      errors.push('The sky rectangle must be at least 16 × 16 pixels and fit inside the saved images.');
   if ('skyName' in saved && (typeof saved.skyName!=='string' || !saved.skyName.trim() || !r))
      errors.push('The sky reference name requires a saved sky rectangle.');
   if (errors.length)
      throw new Error('Invalid LRGB Stretch Balance settings.\n\n'+errors.join('\n'));
   return saved;
}

// Keep the nested MAS settings and sky rectangle together as a single Script
// parameter. Base64 keeps JSON punctuation out of the process argument list.
function lsbReadInstance() {
   if (!Parameters.has('lsbSettings')) return null;
   let saved;
   try {
      const payload=Parameters.getString('lsbSettings');
      const json=ByteArray.fromBase64(payload).utf8ToString();
      if (ByteArray.stringToUTF8(json).toBase64()!==payload) throw Error();
      saved=JSON.parse(json);
   } catch(e) {
      throw new Error('Cannot read this LRGB Stretch Balance process icon. The saved settings are damaged.');
   }
   return lsbValidateInstance(saved);
}

function lsbStoreInstance(settings) {
   const payload=ByteArray.stringToUTF8(JSON.stringify(lsbValidateInstance(settings))).toBase64();
   Parameters.clear();
   Parameters.set('lsbSettings',payload);
}

// Let PixInsight serialize the current script, including its actual path and
// checksum. In an XPSM library the item owns the instance identifier.
function lsbLibraryProcess(settings) {
   const previous=(new Script).parameters;
   try {
      // Do not copy unrelated launch parameters into a shareable preset.
      lsbStoreInstance(settings);
      const xml=(new Script).toSource('XPSM 1.0').trim();
      lsbCheck(/^<instance\b[^>]*\bclass="Script"/.test(xml),'PixInsight could not serialize this script.');
      return xml.replace(/^(<instance\b[^>]*?)\s+id="[^"]*"/,'$1');
   } finally {
      Parameters.clear();
      for (const [key,value] of previous) Parameters.set(key,value);
   }
}

function lsbXML(text) {
   return text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function lsbLocalPath(path) {
   return typeof path==='string' && !/[\x00-\x1f]/.test(path) &&
      /^(?:[A-Za-z]:)?\/(?!\/)/.test(path.replace(/\\/g,'/'));
}
function lsbLinkPath(view) {
   if (!lsbExists(view) || !view.isMainView) return '';
   const w=view.window, path=w.filePath;
   return !w.isNew && !w.isModified && !w.fileURL && lsbLocalPath(path) ? path : '';
}

function lsbResolveInput(ref,color) {
   const matches=v=>lsbExists(v) && v.isMainView && v.image.isColor===color &&
      v.image.width===ref.width && v.image.height===ref.height;
   if (!ref.filePath) {
      const v=View.viewById(ref.id);
      return matches(v) ? v : null;
   }
   // A renamed view can reopen under a new ID. Never use the old ID to
   // break a tie, or as a fallback when a linked file is unavailable.
   let found=null;
   for (const w of ImageWindow.windows) {
      const v=w.mainView;
      if (!matches(v)) continue;
      const path=lsbLinkPath(v);
      if (!path) continue;
      try {
         if (!File.exists(path) || !File.sameFile(path,ref.filePath)) continue;
      } catch(e) { continue; }
      if (found) return null;
      found=v;
   }
   return found;
}

function lsbImageReference(view,path) {
   lsbCheck(path && lsbLinkPath(view)===path && File.exists(path),
      'An input changed or its file is missing. Save the image locally or clear its link.');
   // A reference identifies a file, with no way to select an image in a container.
   const file=new FileFormatInstance(new FileFormat(File.extractExtension(path),true,false));
   try {
      const items=file.open(path,'verbosity 0'), im=view.image;
      lsbCheck(items && items.length===1 && items[0].width===im.width && items[0].height===im.height &&
         items[0].numberOfChannels===im.numberOfChannels,
         'Use a matching single-image file for '+view.id+' or clear its link.');
   } finally { if (file.isOpen) file.close(); }
   return '<imageReference url="'+lsbXML(File.fileURI(path))+'"/>';
}

function lsbLibraryXML(owner,options,id) {
   lsbCheck(CoreApplication.versionBuild>=1727,'PixInsight libraries require build 1727 or later.');
   const saved=owner.instanceSettings(), plan=owner.outputReady() ? owner.review.plan : null;
   const items=[];
   function add(name,type,xml) {
      const i=items.length;
      items.push('<item id="'+name+'" type="'+type+'" xpos="'+(24+(i%2)*210)+'" ypos="'+
         (24+Math.floor(i/2)*96)+'">'+xml+'</item>');
   }
   if (!options.portable) {
      for (const [name,view,ref,path] of [['Luminance',owner.l.currentView,saved.lView,options.lPath],
                                        ['RGB',owner.rgb.currentView,saved.rgbView,options.rgbPath]]) {
         if (!path) continue;
         add(name,'imageReference',lsbImageReference(view,path));
         if (!saved.stretchOnly) saved.formatVersion=LSB_LINKED_FORMAT;
         ref.filePath=path;
      }
   }
   function preset(settings) {
      if (options.portable) {
         settings={...settings,lView:null,rgbView:null,roi:null};
         delete settings.skyName;
      }
      add(settings.auto?'Automatic':'Manual','process',lsbLibraryProcess(settings));
   }
   preset(saved);
   if (options.alternative) {
      if (saved.auto) {
         lsbCheck(plan,'Build a successful automatic preview before including a Manual setup.');
         owner.review.inputs.forEach(lsbUnchanged);
         preset({...saved,auto:false,l:plan.l,rgb:plan.rgb,roi:plan.roi});
      } else preset({...saved,auto:true});
   }
   let description='**'+LSB_TITLE+' '+LSB_VERSION+'**\n\nOpen the linear L and RGB images first. Run a setup globally, check the inputs and sky reference, then build a fresh preview.';
   if (options.portable) description+='\n\nReusable settings with automatic sky selection.';
   const notes=options.notes.trim().replace(/\r\n?/g,'\n');
   if (notes) {
      lsbCheck(!/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/.test(notes),'Remove control characters from the notes.');
      // A fenced block keeps user text literal in the Markdown description.
      let fence='~~~';
      for (const run of notes.match(/~+/g)||[]) if (run.length>=fence.length) fence=run+'~';
      description+='\n\n**Processing notes**\n\n'+fence+'\n'+notes+'\n'+fence;
   }
   return ['<?xml version="1.0" encoding="UTF-8"?>','<xpsm version="1.1" xmlns="http://www.pixinsight.com/xpsm">',
      '<library id="'+id+'" xpos="160" ypos="160" workspace="Workspace01" treeView="true" bullet="star-blue">',
      '<description>'+lsbXML(description)+'</description>',...items,'</library>','</xpsm>',''].join('\n');
}

function lsbSaveLibrary(owner,options,path) {
   lsbCheck(File.extractExtension(path).toLowerCase()==='.xpsm','Choose a file with the .xpsm extension.');
   const name=File.extractName(path).replace(/[^A-Za-z0-9_]+/g,'_').slice(0,60);
   const id=/^[A-Za-z_]/.test(name) ? name : 'LRGB_'+name;
   const xml=lsbLibraryXML(owner,options,id);
   TGFileProtection.writeTextFile(path,xml,'LRGB library');
}

class LSBLibraryDialog extends Dialog {
   constructor(owner) {
      super(owner);
      this.windowTitle='Save LRGB library';
      this.autoDefaultButton=false;
      this.sizer=new VerticalSizer; this.sizer.margin=12; this.sizer.spacing=9;
      const group=lsbBox(this,'Process icons');
      this.sizer.add(group);
      const option=(parent,text,checked)=>{
         const c=new CheckBox(parent);
         c.text=text; c.checked=checked; parent.sizer.add(c);
         return c;
      };
      const auto=owner.mode.currentItem===0;
      group.sizer.add(lsbLabel(group,'Current settings · '+(auto?'Automatic':'Manual')));
      this.alternative=option(group,auto?'Also save Manual with the calculated MAS values':'Also save Automatic to repeat the stretch search',false);
      this.alternative.enabled=!auto || owner.outputReady();
      if (!this.alternative.enabled) this.alternative.toolTip='Build a successful automatic preview first.';
      this.portable=option(group,'Reuse on other images (omit input IDs and sky rectangle)',false);
      const links=lsbBox(this,'Optional image references');
      this.sizer.add(links);
      const link=(name,v)=>{
         const path=lsbLinkPath(v);
         const title=path ? File.extractNameAndExtension(path) : '';
         const c=option(links,name+'   ·   '+(path ? (title.length>48 ? title.slice(0,22)+'…'+title.slice(-22) : title).replace(/&/g,'&&') :
            lsbExists(v)?'Save changes to a local file first':'No input selected'),false);
         c.path=path;
         c.toolTip=path || 'Only saved, unmodified local images can be linked.';
         c.enabled=!!path;
         return c;
      };
      this.l=link('Luminance',owner.l.currentView);
      this.rgb=link('RGB',owner.rgb.currentView);
      this.portable.onCheck=on=>{links.enabled=!on;};
      this.sizer.add(lsbLabel(this,'Processing notes (optional)'));
      this.notes=new TextBox(this);
      this.notes.setScaledMinSize(440,78);
      this.sizer.add(this.notes,100);
      const hint=lsbLabel(this,'The library stores the script path and any linked image paths. Images stay on disk. Open them before running a setup.'+
         (CoreApplication.platform==='Windows'?' Saving checks the destination drive with Windows mountvol.exe /L.':''));
      hint.useRichText=false; hint.wordWrapping=true; hint.setScaledFixedWidth(460);
      this.sizer.add(hint);
      const save=lsbButton(this,':/icons/save.png',()=>this.save(owner));
      save.toolTip='Save as a PixInsight library (.xpsm).';
      const cancel=lsbButton(this,':/process-interface/cancel.png',()=>this.cancel());
      cancel.toolTip='Cancel without saving a library.';
      this.sizer.add(lsbRow(null,save,cancel));
      this.adjustToContents();
   }
   options() {
      const portable=this.portable.checked;
      return {alternative:this.alternative.enabled && this.alternative.checked,portable,
         lPath:!portable && this.l.checked ? this.l.path : '',
         rgbPath:!portable && this.rgb.checked ? this.rgb.path : '',notes:this.notes.text};
   }
   save(owner) {
      const file=new SaveFileDialog;
      file.caption='Save LRGB library';
      file.filters=[['PixInsight process icons','.xpsm']];
      file.selectedFileExtension='.xpsm';
      file.initialPath='LRGB_Stretch_Balance.xpsm'; file.overwritePrompt=true;
      if (!file.execute()) return;
      try {
         lsbSaveLibrary(owner,this.options(),file.filePath);
         this.ok();
      } catch(e) {
         new MessageBox(e.message || String(e),this.windowTitle,StdIcon.Error,StdButton.Ok).execute();
      }
   }
}

class LSBOutputDialog extends Dialog {
   constructor(result,preferSeparate) {
      super();
      this.windowTitle=LSB_TITLE+' — Output';
      this.sizer=new VerticalSizer; this.sizer.margin=12; this.sizer.spacing=10;
      const inputs=new VerticalSizer;
      inputs.spacing=3;
      for (const [i,label] of ['Luminance','RGB target'].entries()) {
         const id=result.inputs[i].id;
         const name=lsbLabel(this,id.length>42 ? id.slice(0,20)+'…'+id.slice(-20) : id);
         name.useRichText=false; name.toolTip=id;
         inputs.add(lsbRow(lsbLabel(this,label,this.font.width('Luminance  ')),name,null));
      }
      this.sizer.add(inputs);
      const group=lsbBox(this,'How should the stretch be applied?');
      const option=(text,description,separate)=>{
         const radio=new RadioButton(group);
         radio.text=text;
         radio.enabled=lsbSkyOK(result,separate);
         group.sizer.add(radio);
         const detail=lsbLabel(group,radio.enabled ? description :
            'Unavailable. The sky exceeds the background limit of '+result.ceiling.toFixed(3)+'.');
         const row=new HorizontalSizer;
         row.addSpacing(20); row.add(detail);
         group.sizer.add(row);
         return radio;
      };
      this.combined=option('Replace RGB with LRGB','Write Protected LRGB to RGB and leave L unchanged.',false);
      group.sizer.addSpacing(4);
      this.separate=option('Stretch L and RGB only','Apply MAS to both originals and keep them separate.',true);
      this.separate.checked=this.separate.enabled && (preferSeparate || !this.combined.enabled);
      this.combined.checked=this.combined.enabled && !this.separate.checked;
      this.sizer.add(group);
      this.confirm=new PushButton(this);
      this.confirm.icon=this.scaledResource(':/process-interface/execute.png');
      this.confirm.toolTip='Apply the selected output.';
      this.confirm.defaultButton=true;
      this.confirm.enabled=this.combined.enabled || this.separate.enabled;
      this.confirm.onClick=()=>this.ok();
      this.dismiss=new PushButton(this);
      this.dismiss.icon=this.scaledResource(':/process-interface/cancel.png');
      this.dismiss.toolTip='Return to the preview without changing either image.';
      this.dismiss.escapeButton=true;
      this.dismiss.onClick=()=>this.cancel();
      for (const button of [this.confirm,this.dismiss]) button.setScaledFixedSize(34,26);
      this.sizer.add(lsbRow(null,this.confirm,this.dismiss));
      this.adjustToContents(); this.setFixedSize();
   }
}

class LSBDialog extends Dialog {
   constructor(saved=null) {
      super();
      this.windowTitle=LSB_TITLE+' '+LSB_VERSION;
      this.userMaximizable=true;
      this.autoDefaultButton=false;
      this.running=false;
      this.review=null;
      this.refreshPending=false;
      this.pendingSplit=null;
      this.refreshTimer=new Timer(LSB_REFRESH_DELAY,false,this);
      this.refreshTimer.onTimeout=()=>{
         if (this.refreshPending && this.autoPreview.checked && this.visible && !this.running && !this.review)
            this.build(true);
      };
      this.timer=new Timer(LSB_BLINK_INTERVAL,false,this);
      this.timer.onTimeout=()=>{
         if (!this.blinking || !this.review || this.running) return;
         try {
            this.advanceFrame();
            this.timer.start();
         } catch(e) {
            this.setBlinking(false);
            this.status.text='Playback stopped. '+(e.message || String(e));
         }
      };
      this.panel=new Control(this);
      this.panel.sizer=new VerticalSizer;
      this.panel.sizer.spacing=8;
      const scale=this.displayPixelRatio;
      const nameWidth=this.font.width('Scale separation (px)')+Math.round(15*scale);
      const fieldWidth=Math.max(this.font.width('0.0000')+Math.round(17*scale),Math.round(74*scale));
      const width=nameWidth+fieldWidth*2+Math.round(38*scale);
      this.panel.setFixedWidth(width);
      const number=(parent,[lo,hi,digits],tip)=>{
         const n=new NumericEdit(parent); n.label.hide(); n.autoEditWidth=false;
         n.setRange(lo,hi); n.setPrecision(digits); n.enableFixedPrecision(true);
         n.edit.setFixedWidth(fieldWidth); n.setFixedWidth(fieldWidth);
         n.toolTip=tip; n.onValueUpdated=()=>this.invalidate();
         return n;
      };
      const selectorLabelWidth=this.font.width('Sky reference')+Math.round(9*scale);
      const addField=(g,label,field)=>{
         const t=lsbLabel(g,label,selectorLabelWidth);
         field.setScaledMinWidth(100);
         g.sizer.add(lsbRow(t,[field,100]));
      };
      let g=lsbBox(this.panel,'Linear images');
      this.l=lsbViewList(g,false);
      this.rgb=lsbViewList(g,true);
      this.l.toolTip='Registered mono luminance. Only stretching the images separately changes L.';
      this.rgb.toolTip='Registered, color-calibrated RGB. Output determines whether this image receives the LRGB combination or the RGB stretch.';
      addField(g,'Luminance',this.l);
      addField(g,'RGB target',this.rgb);
      this.roi=new ComboBox(g);
      this.roi.toolTip='Automatic selects one dim, uniform region from 100 candidates across L, R, G and B. Both MAS stretches use the same rectangle. Select Sky reference below the image to see it, or choose an existing preview here to override it.';
      addField(g,'Sky reference',this.roi);
      this.panel.sizer.add(g);
      g=lsbBox(this.panel,'MultiscaleAdaptiveStretch');
      this.mode=lsbChoice(g,['Automatic','Manual']);
      this.mode.toolTip='Automatic estimates both stretches. Choose Manual after a preview to refine the measured settings.';
      g.sizer.add(lsbRow(lsbLabel(g,'Settings',selectorLabelWidth),this.mode,null));
      this.manual=new Control(g);
      this.manual.sizer=new VerticalSizer;
      this.manual.sizer.spacing=5;
      const m=this.manual;
      this.fields={};
      const pair=(name,left,right,tip)=>{
         const t=lsbLabel(m,name,nameWidth);
         if (tip) t.toolTip=tip;
         m.sizer.add(lsbRow(t,null,left,right));
      };
      const header=name=>{
         const t=lsbLabel(m,name,fieldWidth);
         t.textAlignment=TextAlignment.Center;
         return t;
      };
      pair('',header('L'),header('RGB'));
      for (const [k,name,tip] of [
         ['target','Target background','Desired MAS target, bounded by the background limit. Actual medians are measured again.'],
         ['aggression','Aggressiveness','Higher values move the black point toward the sky peak. Watch faint signal and noise.'],
         ['compression','Range compression','Increase to protect bright, compact structures. Zero disables dynamic range compression.'],
         ['recovery','Contrast recovery','Set the recovery intensity. Zero switches contrast recovery off.'],
         ['scale','Scale separation (px)','Boundary in pixels between small and large structures for contrast recovery.']]) {
         const controls=this.fields[k]=[];
         for (let i=0;i<2;++i) {
            let c;
            if (k==='scale') {
               c=lsbChoice(m,LSB_SCALES.map(String),fieldWidth); c.toolTip=tip;
               c.onItemSelected=()=>this.invalidate();
            } else c=number(m,k==='target' ? LSB_RANGES.target : LSB_RANGES.unit,tip);
            controls.push(c);
         }
         pair(name,controls[0],controls[1],tip);
      }
      this.enhance=new CheckBox(m); this.enhance.text='Enhance RGB saturation';
      this.enhance.toolTip='Enhance color during the RGB stretch. The saturation limits apply only to the LRGB combination.';
      m.sizer.add(this.enhance);
      this.amount=number(m,LSB_RANGES.unit,'Strength of the optional MAS saturation enhancement.');
      this.boost=number(m,LSB_RANGES.unit,'Higher values favor enhancement of less saturated colors.');
      m.sizer.add(lsbRow(lsbLabel(m,'Amount'),this.amount,null,lsbLabel(m,'Boost'),this.boost));
      this.mask=new CheckBox(m); this.mask.text='Use MAS lightness mask';
      m.sizer.add(this.mask);
      g.sizer.add(m);
      this.panel.sizer.add(g);
      g=lsbBox(this.panel,'Protection limits');
      this.ceiling=number(g,LSB_RANGES.ceiling,'Maximum reference median, checked for stretched L and each RGB channel before and after the merge.');
      this.saturation=number(g,LSB_RANGES.saturation,'Maximum HSV saturation in the protected LRGB combination. Separate stretches are unaffected.');
      this.rise=number(g,LSB_RANGES.unit,'Limit the increase over the stretched RGB saturation at each pixel. Zero allows no increase. One uses only the absolute limit.');
      g.sizer.add(lsbRow(lsbLabel(g,'Background'),null,this.ceiling));
      g.sizer.add(lsbRow(lsbLabel(g,'Saturation'),null,this.saturation));
      g.sizer.add(lsbRow(lsbLabel(g,'Max. saturation increase'),null,this.rise));
      this.panel.sizer.add(g);
      this.localContrast=new CheckBox(this.panel);
      this.localContrast.text='Local contrast on L';
      this.localContrast.toolTip=LSB_HAS_CONTRAST ?
         'Enhance L after MAS for the LRGB combination only. Protect highlights above 0.90 and suppress enhancement of noise at 2σ. Separate stretches skip this step.' :
         'Requires LocalContrastTransformation on PixInsight 1.9.6 build 1727 or later.';
      this.localContrast.enabled=LSB_HAS_CONTRAST;
      this.localContrast.onCheck=()=>this.invalidate();
      this.contrastAmount=number(this.panel,LSB_RANGES.contrast,'Local contrast strength on stretched L. Start at 0.25 and check noise, star cores and color before applying.');
      const contrast=lsbRow(this.localContrast,null,lsbLabel(this.panel,'Amount'),this.contrastAmount);
      contrast.margin=9;
      this.panel.sizer.add(contrast);
      this.panel.sizer.addStretch();
      this.tabs=new TabBox(this);
      const page=new Control(this.tabs);
      this.viewer=new ImageView(page);
      // ImageView normally refits on every tab return. Only build() fits a new pair.
      this.viewer.onShow=()=>this.viewer.scrollbox.viewport.update();
      this.viewer.setScaledMinSize(400,270);
      this.viewer.scrollbox.setScaledMinSize(100,80);
      this.viewer.statusMessage.wordWrapping=true;
      this.compare=lsbChoice(page,[...LSB_LABELS,LSB_CONTRAST_LABEL,LSB_ENHANCED_LABEL]);
      this.compare.toolTip='Select the displayed image or the left side in Split view. Protection difference shows the size of each correction. Protection by limit shows why it was made. '+LSB_LIMIT_TIP+' Sky reference outlines the shared background region in yellow.';
      this.split=lsbButton(page,CoreApplication.versionBuild>=1727 ?
         ':/real-time-preview/split-view.png' : ':/icons/window-split.png',()=>{
         if (!this.split.enabled) return;
         this.setBlinking(false);
         this.clearSplit();
         this.showFrame(this.split.checked && this.frame===0 ? this.comparisonFrame : this.frame);
      });
      this.split.checkable=true;
      this.split.toolTip='Split view. Drag the divider to compare the selected image with Protected LRGB. Play or Step swaps sides. Turn off to show the left image alone.';
      this.clearSplit=lsbInstallSplit(this);
      this.blinkInterval=new NumericEdit(page);
      this.blinkInterval.label.text='Interval (s):';
      const [minInterval,maxInterval,intervalDigits]=LSB_RANGES.interval;
      this.blinkInterval.setRange(minInterval,maxInterval);
      this.blinkInterval.setPrecision(intervalDigits);
      this.blinkInterval.edit.setScaledFixedWidth(64);
      this.blinkInterval.toolTip='Time to show each image before switching, from 0.10 to 10 seconds.';
      this.blinkInterval.onValueUpdated=value=>this.setBlinkInterval(value);
      this.play=lsbButton(page,':/icons/play.png',()=>this.setBlinking(!this.blinking));
      this.step=lsbButton(page,':/icons/step-forward.png',()=>{
         if (!this.step.enabled) return;
         this.setBlinking(false);
         this.advanceFrame();
      });
      this.step.toolTip='Pause playback and switch images. In Split view, swap the two sides.';
      this.compare.onItemSelected=index=>{this.setBlinking(false); this.showFrame(index);};
      this.summary=lsbLabel(page,'');
      this.summary.wordWrapping=true;
      this.summary.minHeight=Math.ceil(2.4*this.font.height);
      page.sizer=new VerticalSizer; page.sizer.margin=7; page.sizer.spacing=7;
      const playback=new HorizontalSizer;
      playback.spacing=8;
      playback.add(this.compare,0,Alignment.Center);
      playback.addStretch();
      for (const c of [this.split,this.blinkInterval,this.play,this.step]) playback.add(c,0,Alignment.Center);
      page.sizer.add(this.viewer,100);
      page.sizer.add(playback);
      page.sizer.add(this.summary);
      this.tabs.addPage(page,'Preview');
      this.report=new TreeBox(this.tabs);
      this.report.numberOfColumns=2; this.report.headerVisible=true;
      this.report.alternateRowColor=true; this.report.rootDecoration=false;
      this.report.setHeaderText(0,'Measurement'); this.report.setHeaderText(1,'Result');
      this.tabs.addPage(this.report,'Measurements');
      this.tabs.onPageSelected=()=>this.setBlinking(false);
      this.status=lsbLabel(this,'');
      this.status.wordWrapping=true;
      this.status.minHeight=Math.ceil(2.2*this.font.height);
      this.instance=new ToolButton(this);
      this.instance.setScaledFixedSize(24,24);
      this.instance.icon=this.scaledResource(':/process-interface/new-instance.png');
      this.instance.toolTip='New Instance. Drag the triangle to the PixInsight workspace or an open library to save the current settings as a process icon.';
      this.instance.onMousePress=(x,y,button)=>{
         if (button!==MouseButton.Left || this.running) return;
         this.instance.hasFocus=true;
         this.instance.pushed=false;
         this.refreshTimer.stop();
         this.setBlinking(false);
         try {
            this.exportInstance();
            this.newInstance();
         } catch(e) {
            new MessageBox('Could not create a process icon.\n\n'+(e.message || String(e)),
               this.windowTitle,StdIcon.Warning,StdButton.Ok).execute();
         } finally { this.schedulePreview(); }
      };
      if (CoreApplication.versionBuild>=1727) {
         this.library=lsbButton(this,':/library/library-icon.png',()=>{
            if (this.running) return;
            this.refreshTimer.stop();
            this.setBlinking(false);
            try {
               if (new LSBLibraryDialog(this).execute())
                  this.status.text='Library saved. Open the .xpsm file in PixInsight, then open both linear images before running a setup.';
            } catch(e) {
               this.status.text='Could not open Save library. '+(e.message || String(e));
            } finally { this.schedulePreview(); }
         });
         this.library.toolTip='Save library. Export settings, optional image references and notes to a PixInsight library (.xpsm).';
      }
      this.autoPreview=new CheckBox(this);
      this.autoPreview.text='Auto preview';
      this.autoPreview.toolTip='After the first preview, update it 0.6 seconds after the last processing edit. Turn off to refresh manually with the magnifying glass.';
      this.autoPreview.onCheck=()=>this.schedulePreview();
      this.preview=lsbButton(this,':/toolbar/view-zoom.png',()=>this.build());
      this.preview.toolTip='Build preview from temporary copies of L and RGB. Both input images stay unchanged.';
      this.apply=lsbButton(this,':/process-interface/execute.png',()=>this.accept());
      this.apply.toolTip='Choose how to apply the stretch to L and RGB.';
      this.closeButton=lsbButton(this,':/process-interface/cancel.png',()=>{
         if (this.running) { this.interrupted=true; this.status.text='Stopping after the current operation…'; }
         else this.cancel();
      });
      this.reset=lsbButton(this,':/process-interface/reset.png',()=>this.defaults());
      this.reset.toolTip='Restore defaults, keep both input selections and refresh an existing preview.';
      this.help=lsbButton(this,':/process-interface/browse-documentation.png',()=>{
         this.refreshTimer.stop();
         this.setBlinking(false);
         try { lsbHelp(); } finally { this.schedulePreview(); }
      });
      this.help.toolTip='Open the user guide.';
      this.sizer=new VerticalSizer; this.sizer.margin=10; this.sizer.spacing=8;
      this.sizer.add(lsbRow(this.panel,[this.tabs,100]),100);
      this.sizer.add(this.status);
      const buttons=lsbRow(this.instance,...(this.library?[this.library]:[]),this.reset,null);
      buttons.add(this.autoPreview,0,Alignment.Center);
      buttons.addSpacing(8);
      for (const c of [this.preview,this.apply,this.closeButton,this.help]) buttons.add(c);
      this.sizer.add(buttons);
      this.l.onViewSelected=this.rgb.onViewSelected=()=>{
         // Carry a one-input reference across selection of its partner only.
         const completing=this.singleInput && lsbExists(this.l.currentView) && lsbExists(this.rgb.currentView);
         const r=completing ? this.regions[this.roi.currentItem] : null;
         this.references(r,r ? this.roi.itemText(this.roi.currentItem) : '');
         this.invalidate(false);
         if (r && !this.roi.currentItem)
            this.status.text='Sky reference reset to Automatic. Check that the selected images share the same pixel grid.';
      };
      this.roi.onItemSelected=this.mode.onItemSelected=this.enhance.onCheck=this.mask.onCheck=()=>this.invalidate();
      this.onShow=()=>this.schedulePreview();
      this.onHide=()=>{this.refreshTimer.stop();this.setBlinking(false);};
      this.onClose=()=>{
         if (this.running) { this.interrupted=true; return false; }
         this.refreshTimer.stop(); this.setBlinking(false); return true;
      };
      this.defaults();
      if (saved) this.restoreInstance(saved);
      this.adjustToContents();
      const screen=this.availableScreenRect;
      this.resize(Math.max(this.smartMinWidth,Math.min(screen.width-40,Math.round(1040*scale))),
         Math.max(this.smartMinHeight,Math.min(screen.height-70,Math.round(670*scale))));
   }

   instanceSettings() {
      const input=v=>lsbExists(v) ? {id:v.id,width:v.image.width,height:v.image.height} : null;
      const saved={formatVersion:LSB_INSTANCE_FORMAT,...this.options(),autoPreview:this.autoPreview.checked,
         lView:input(this.l.currentView),rgbView:input(this.rgb.currentView),
         interval:this.blinkInterval.value,comparison:this.compare.itemText(this.comparisonFrame),
         split:this.split.checked,splitPosition:this.splitPosition};
      if (this.preferSeparate) {
         saved.formatVersion=LSB_STRETCH_FORMAT;
         saved.stretchOnly=true;
      }
      if (saved.roi) saved.skyName=this.roi.itemText(this.roi.currentItem);
      return saved;
   }
   exportInstance() {
      lsbStoreInstance(this.instanceSettings());
   }
   restoreInstance(saved) {
      // Check direct restores as well as icons decoded from Parameters.
      saved=lsbValidateInstance(saved);
      this.dispose();
      this.autoPreview.checked=saved.autoPreview ?? true;
      const missing=[];
      for (const [list,ref,color] of [[this.l,saved.lView,false],[this.rgb,saved.rgbView,true]]) {
         if (!ref) {
            // A partial setup leaves its other input for the user to select.
            if (saved.lView || saved.rgbView) list.currentView=new View;
            continue;
         }
         const v=lsbResolveInput(ref,color);
         if (v) list.currentView=v;
         else {
            // Never silently substitute the only other open image.
            list.currentView=new View;
            missing.push(color ? 'RGB target' : 'luminance');
         }
      }
      this.references(missing.length ? null : saved.roi,saved.skyName);
      this.mode.currentItem=saved.auto ? 0 : 1;
      this.preferSeparate=saved.stretchOnly===true;
      this.ceiling.setValue(saved.ceiling); this.saturation.setValue(saved.saturation); this.rise.setValue(saved.rise);
      this.setParameters(saved);
      this.setBlinkInterval(saved.interval);
      this.comparisonFrame=[...LSB_LABELS,LSB_CONTRAST_LABEL,LSB_ENHANCED_LABEL].indexOf(saved.comparison);
      this.split.checked=saved.split;
      this.splitPosition=saved.splitPosition;
      this.invalidate();
      if (missing.length)
         this.status.text='Saved image unavailable, changed or ambiguous. Select '+missing.join(' and ')+' manually and check the sky reference.';
      else if (saved.roi && !this.roi.currentItem)
         this.status.text='Saved sky rectangle unavailable. Check the automatic sky reference before applying.';
   }
   references(region=null,skyName='') {
      this.regions=[null]; this.roi.clear(); this.roi.addItem('Automatic');
      const inputs=[this.rgb.currentView,this.l.currentView].filter(lsbExists);
      this.singleInput=inputs.length===1;
      for (const v of inputs) {
         for (const p of v.window.previews) {
            const r=v.window.previewRect(p);
            this.regions.push({x:r.x0,y:r.y0,w:r.width,h:r.height});
            this.roi.addItem(v.id+' / '+p.id);
         }
      }
      this.roi.currentItem=0;
      if (!region || !inputs.length || lsbGridError(...inputs.map(v=>v.image))) return;
      const {x,y,w,h}=region;
      if (x<0 || y<0 || w<16 || h<16 ||
          inputs.some(v=>x+w>v.image.width || y+h>v.image.height)) return;
      let index=this.regions.findIndex((box,i)=>box && this.roi.itemText(i)===skyName &&
         box.x===x && box.y===y && box.w===w && box.h===h);
      if (index<0) {
         // Reuse the saved coordinates without editing either input's previews.
         index=this.regions.length;
         this.regions.push(region);
         this.roi.addItem('Saved sky rectangle');
      }
      this.roi.currentItem=index;
   }
   setParameters(p) {
      // Automatic MAS updates only the stretch fields, preserving this choice.
      if ('localContrast' in p) {
         if (p.localContrast && !LSB_HAS_CONTRAST)
            throw new Error('This setup uses LocalContrastTransformation. Open it in PixInsight 1.9.6 build 1727 or later.');
         this.localContrast.checked=p.localContrast;
         this.contrastAmount.setValue(p.contrastAmount);
      }
      for (const k of Object.keys(this.fields)) for (let i=0;i<2;++i) {
         const c=this.fields[k][i], value=(i ? p.rgb : p.l)[k];
         if (k==='scale') c.currentItem=LSB_SCALES.indexOf(value);
         else c.setValue(value);
      }
      this.enhance.checked=p.rgb.enhance;
      this.mask.checked=p.rgb.mask;
      this.amount.setValue(p.rgb.amount);
      this.boost.setValue(p.rgb.boost);
   }
   options() {
      const o=lsbDefaults();
      o.auto=this.mode.currentItem===0;
      o.localContrast=this.localContrast.checked;
      o.contrastAmount=this.contrastAmount.value;
      o.ceiling=this.ceiling.value; o.saturation=this.saturation.value; o.rise=this.rise.value;
      o.roi=this.regions[this.roi.currentItem];
      for (const k of Object.keys(this.fields)) for (let i=0;i<2;++i) {
         const c=this.fields[k][i];
         (i ? o.rgb : o.l)[k]=k==='scale' ? LSB_SCALES[c.currentItem] : c.value;
      }
      o.rgb.enhance=this.enhance.checked; o.rgb.mask=this.mask.checked;
      o.rgb.amount=this.amount.value; o.rgb.boost=this.boost.value;
      return o;
   }
   defaults() {
      if (this.running) return;
      const o=lsbDefaults();
      this.autoPreview.checked=true;
      this.references();
      this.mode.currentItem=0;
      this.preferSeparate=false;
      this.comparisonFrame=1; // Stretched RGB is the initial blink partner.
      this.split.checked=false; this.splitPosition=0.5;
      this.setBlinkInterval(LSB_BLINK_INTERVAL);
      this.ceiling.setValue(o.ceiling); this.saturation.setValue(o.saturation); this.rise.setValue(o.rise);
      this.setParameters(o); this.invalidate(false);
   }
   // Only an edit to a previously built preview can arm the one-shot timer.
   // Read the latest controls at timeout, never a captured plan or image.
   schedulePreview() {
      this.refreshTimer.stop();
      if (!this.refreshPending || this.running || !this.visible || this.review) return;
      if (!this.autoPreview.checked) {
         this.status.text='Click the magnifying glass to update the preview.';
         return;
      }
      try {
         lsbValidate(this.l.currentView,this.rgb.currentView,this.options());
      } catch(e) {
         this.status.text=e.message || String(e);
         return;
      }
      this.status.text='Waiting for preview update…';
      this.refreshTimer.start();
   }
   invalidate(keepDisplay=true) {
      if (this.running) return;
      this.refreshPending=this.refreshPending || !!this.review;
      this.releaseReview(keepDisplay);
      if (this.localContrast.checked) {
         if (this.compare.numberOfItems===LSB_WITHOUT_CONTRAST) {
            this.compare.addItem(LSB_CONTRAST_LABEL);
            this.compare.addItem(LSB_ENHANCED_LABEL);
         }
      } else {
         while (this.compare.numberOfItems>LSB_WITHOUT_CONTRAST) this.compare.removeItem(LSB_WITHOUT_CONTRAST);
         if (this.comparisonFrame>=LSB_WITHOUT_CONTRAST) this.comparisonFrame=1;
         if (this.frame>=LSB_WITHOUT_CONTRAST) this.frame=1;
      }
      this.report.clear();
      this.viewer.setStatusMessage(this.viewer.isValid ? 'Preview out of date' : 'Click the magnifying glass below.');
      this.summary.useRichText=false;
      this.summary.toolTip='';
      this.summary.text=this.refreshPending ? '' :
         'Choose Protection difference to see the size of corrections or Protection by limit to see which limits were exceeded.';
      this.status.text='Use aligned, linear images on the same pixel grid. Build a preview to review the stretches and combination.';
      this.sync();
      this.schedulePreview();
   }
   outputReady() {
      // Both outputs require valid MAS skies. The combination has extra checks.
      return lsbSkyOK(this.review,true);
   }
   outputStatus() {
      if (!this.outputReady())
         this.status.text='Sky exceeds the limit. Lower the manual targets or select a different sky reference and rebuild.';
      else if (!lsbSkyOK(this.review,false))
         this.status.text='Only separate stretches meet the background limit. Adjust the stretch or sky reference for LRGB.';
      else
         this.status.text='Click the green check mark to choose how to apply the stretch.';
   }
   sync() {
      const busy=this.running, ready=!!this.review && !busy;
      this.panel.enabled=!busy;
      this.manual.enabled=this.mode.currentItem===1;
      this.contrastAmount.enabled=this.localContrast.checked;
      this.amount.enabled=this.boost.enabled=this.mask.enabled=this.enhance.checked;
      for (let i=0;i<2;++i) this.fields.scale[i].enabled=this.fields.recovery[i].value>0;
      this.preview.enabled=!busy && !!lsbExists(this.l.currentView) && !!lsbExists(this.rgb.currentView);
      this.autoPreview.enabled=this.blinkInterval.enabled=!busy;
      this.compare.enabled=this.split.enabled=this.play.enabled=this.step.enabled=ready;
      this.apply.enabled=ready && this.outputReady() && !this.review.applied;
      this.instance.enabled=this.help.enabled=this.reset.enabled=!busy;
      if (this.library) this.library.enabled=!busy;
      this.closeButton.icon=this.scaledResource(busy ? ':/icons/media-stop.png' : ':/process-interface/cancel.png');
      this.closeButton.toolTip=busy ? 'Stop after the current operation. Keep both inputs unchanged.' :
         'Cancel and discard the preview without changing either input.';
   }
   showFrame(index) {
      if (!this.review) return;
      const frames=this.review.frames;
      if (index!==0) this.comparisonFrame=index;
      // In a reversed split the selected frame is zero, but the comparison
      // still needs its newly computed map on the other side.
      const split=this.split.checked, display=split ? this.comparisonFrame : index;
      if (display===LSB_LIMITS && !frames[display]) {
         const gray=frames[LSB_DIFFERENCE];
         frames[display]=this.review.limitMask ? lsbLimitFrame(gray,this.review.limitMask) : new Bitmap(gray);
         this.review.limitMask=null;
      }
      if (display===LSB_SKY && !frames[display]) {
         frames[display]=new Bitmap(frames[0]);
         const g=new Graphics(frames[display]);
         try {
            const r=lsbRect(this.review.plan.roi), width=Math.max(2,Math.round(frames[0].width/450));
            g.strokeRect(r,new Pen(0xff171717,width+2));
            g.strokeRect(r,new Pen(0xffffd66b,width));
         } finally { g.end(); }
      }
      this.frame=index;
      this.compare.currentItem=index;
      const base=split ? 0 : index;
      if (this.baseFrame!==base) {
         this.viewer.regenerate(frames[base]);
         this.baseFrame=base;
      } else this.viewer.forceRedraw();
      this.viewer.setStatusMessage(split ?
         'Left · '+this.compare.itemText(index)+'    |    Right · '+this.compare.itemText(index===0 ? this.comparisonFrame : 0) :
         this.compare.itemText(index)+'    ·    '+frames[index].width+' × '+frames[index].height+' px');
      const r=this.review, g=r.guard, fraction=lsbPercent(g.changed,g.total);
      this.summary.useRichText=display===LSB_LIMITS;
      this.summary.toolTip=display===LSB_LIMITS ? LSB_LIMIT_TIP : '';
      if (!g.changed && (display===LSB_LIMITS || display===LSB_DIFFERENCE))
         this.summary.text='No pixels changed. The two LRGB images are identical.';
      else if (display===LSB_LIMITS)
         this.summary.text=lsbLimitLegend(g);
      else if (display===LSB_DIFFERENCE)
         this.summary.text='Black is unchanged. Brighter gray shows larger corrections.\n'+
            'Changed pixels  '+fraction+'     ·     Largest channel change  '+g.peakChange.toPrecision(4);
      else if (display===LSB_WITHOUT_CONTRAST)
         this.summary.text='Same stretches and saturation limits. Only Protected LRGB includes local contrast.\n'+
            'Saturation reduced without contrast  '+lsbPercent(r.comparison.changed,g.total)+'     ·     With contrast  '+fraction;
      else if (display===1 || display===2 || display===LSB_ENHANCED_L) {
         const sky=display===1 ? r.rgbSky : display===2 ? r.masSky : r.lSky;
         this.summary.text=this.compare.itemText(display)+'  ·  Sky  '+sky.toFixed(5)+'  /  '+r.ceiling.toFixed(5)+' limit\n'+
            (display===1 ? 'Highest of the three channel medians after MAS.' :
             display===2 ? 'Luminance after MAS, before any local contrast enhancement.' :
             'Enhanced luminance used for the LRGB combination only.');
      }
      else
         this.summary.text='Protected LRGB  ·  Sky  '+r.finalSky.toFixed(5)+'  /  '+r.ceiling.toFixed(5)+'  ·  Peak saturation  '+g.after.toFixed(5)+
            '\nSaturation reduced in '+fraction+' of pixels. '+(g.clipped ? 'Check bright star cores.' : '');
      this.sync();
   }
   advanceFrame() {
      this.showFrame(this.frame===0 ? this.comparisonFrame : 0);
   }
   setBlinkInterval(value) {
      this.timer.stop();
      this.blinkInterval.setValue(value);
      this.timer.interval=this.blinkInterval.value;
      if (this.blinking && !this.running) this.timer.start();
   }
   setBlinking(on) {
      this.timer.stop();
      this.blinking=on && !!this.review && !this.running;
      this.play.icon=this.scaledResource(this.blinking ? ':/icons/media-stop.png' : ':/icons/play.png');
      this.play.toolTip=this.blinking ? 'Stop playback on the current frame.' :
         this.split.checked ? 'Swap the two sides at each blink interval.' : 'Blink the protected result and the selected comparison.';
      if (this.blinking) this.timer.start();
      this.sync();
   }
   measurements() {
      const r=this.review, g=r.guard, p=r.plan, roi=p.roi;
      const f=x=>x.toFixed(5);
      const add=(name,value)=>{
         const item=new TreeBoxNode(this.report);
         item.setText(0,name);item.setText(1,String(value));
      };
      this.report.clear();
      add('Sky reference (x, y)',roi.x+', '+roi.y+'   ·   '+roi.w+' × '+roi.h+' px');
      add('Background limit',f(r.ceiling));
      if (r.comparison) {
         add('Local contrast amount on L',r.contrastAmount.toFixed(2));
         add('L median before local contrast',f(r.masSky));
      }
      add(r.comparison ? 'L median after local contrast' : 'Stretched L median',f(r.lSky));
      add('Stretched RGB, highest channel median',f(r.rgbSky));
      add('Final LRGB, highest channel median',f(r.finalSky));
      if (r.comparison) add('Mean L / RGB L* error without local contrast',f(r.comparison.mean));
      add('Mean absolute L / RGB L* difference',f(r.match.mean));
      add('Mean difference where RGB L* > 0.2',r.match.bright===null ? 'No pixels' : f(r.match.bright));
      add('Peak HSV saturation before protection',f(g.before));
      add('Peak HSV saturation after protection',f(g.after));
      const count=(label,n)=>add(label,n+'   ·   '+lsbPercent(n,g.total));
      count('Over saturation limit (includes both)',g.over);
      count('Over increase limit (includes both)',g.overRise);
      count('Saturation only (amber)',g.over-g.overBoth);
      count('Increase only (cyan)',g.overRise-g.overBoth);
      count('Both limits (magenta)',g.overBoth);
      if (r.comparison) count('Pixels corrected without local contrast',r.comparison.changed);
      count('Pixels with reduced saturation',g.changed);
      add('Largest absolute RGB channel change',g.peakChange.toPrecision(5));
      count('Near-white channel before protection',g.clipped);
      add('Full-resolution passes',r.pass);
      this.report.adjustColumnWidthToContents(0); this.report.adjustColumnWidthToContents(1);
   }
   progress(message) {
      if (message) this.status.text=message+'…';
      CoreApplication.processEvents();
      if (this.interrupted || console.abortRequested) throw new Error('Stopped. The inputs are unchanged.');
   }
   build(automatic=false) {
      if (this.running) return;
      this.running=true; this.interrupted=false;
      this.refreshPending=false;
      this.releaseReview(true);
      this.report.clear();
      this.summary.text='';
      this.viewer.setStatusMessage('Updating preview…');
      if (!automatic) this.tabs.currentPageIndex=0;
      this.sync();
      const abort=console.abortEnabled;
      try {
         console.abortEnabled=true;
         const o=this.options();
         this.review=lsbBuild(this.l.currentView,this.rgb.currentView,o,m=>this.progress(m));
         if (o.auto) this.setParameters(this.review.plan);
         this.releaseSplit();
         if (this.viewer.isValid) {
            // Regenerate the same frame at the existing zoom and pan.
            this.baseFrame=-1;
            this.showFrame(this.frame);
         } else {
            this.viewer.setImage(this.review.frames[0]);
            this.baseFrame=0;
            this.viewer.zoomToFit();
            this.showFrame(this.split.checked ? this.comparisonFrame : 0);
         }
         this.measurements();
         this.outputStatus();
      } catch(e) {
         this.dispose();
         this.viewer.setStatusMessage('Click the magnifying glass below.');
         this.status.text=e.message || String(e);
         console.warningln(LSB_TITLE+' — '+this.status.text);
      } finally {
         console.abortEnabled=abort;
         this.running=false;
         this.sync();
      }
   }
   accept() {
      if (!this.apply.enabled || this.running || !this.review) return;
      try {
         if (this.blinking) this.setBlinking(false);
         const r=this.review;
         r.inputs.forEach(lsbUnchanged);
         const choice=new LSBOutputDialog(r,this.preferSeparate);
         if (!choice.execute() || this.review!==r) return;
         this.running=true; this.interrupted=false;
         this.sync();
         lsbCheck(this.l.currentView.id===r.inputs[0].id && this.rgb.currentView.id===r.inputs[1].id,
            'Input selection changed. Rebuild the preview.');
         lsbApply(r,choice.separate.checked,m=>this.progress(m));
         this.running=false;
         this.ok();
      } catch(e) {
         this.running=false;
         this.dispose();
         this.invalidate(false);
         this.status.text=e.message || String(e);
      }
   }
   releaseSplit() {
      this.clearSplit();
      if (this.pendingSplit) { this.pendingSplit.clear(); this.pendingSplit=null; }
   }
   releaseReview(keepDisplay) {
      this.refreshTimer.stop();
      // Retain only the displayed bitmaps. Release the full-resolution
      // output immediately so Apply and library export cannot use it.
      if (!keepDisplay) {
         this.releaseSplit();
         this.viewer.clear();
         this.compare.currentItem=0;
      } else if (this.review && this.split.checked) {
         this.pendingSplit=this.review.frames[this.comparisonFrame];
         this.review.frames[this.comparisonFrame]=null;
      }
      lsbDispose(this.review);
      this.review=null;
      this.setBlinking(false);
   }
   dispose() {
      this.refreshPending=false;
      this.releaseReview(false);
   }
}

#ifndef LSB_LIBRARY
function lsbMain() {
   CoreApplication.ensureMinimumVersion(1,9,5);
   if (Parameters.isViewTarget) throw new Error('Run '+LSB_TITLE+' globally to select both images.');
   let saved;
   try { saved=lsbReadInstance(); }
   catch(e) {
      new MessageBox((e.message || String(e))+'\n\nNo settings were loaded. Run the script from the Script menu to create a new icon.',
         LSB_TITLE,StdIcon.Warning,StdButton.Ok).execute();
      return;
   }
   const dialog=new LSBDialog(saved);
   try { dialog.execute(); }
   finally { dialog.dispose(); }
}
lsbMain();
#endif
