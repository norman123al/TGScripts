#engine v8
#ifndef SCM_LIBRARY
#feature-id StellarColorMatch : TG Scripts > Stellar Color Match
#feature-info Match the saturation of stars to a stretched starless image. Review the Screen composite and create a new image or apply it to the starless view.
#endif
#include <pjsr/controls/ImageView.js>

/* Stellar Color Match 1.0.5 | TG Scripts | PixInsight V8
 * Inputs are registered, nonlinear RGB main views. Previews use private copies.
 * This product is based on software from the PixInsight project, developed by
 * Pleiades Astrophoto and its contributors (https://pixinsight.com/).
 */
const SCM_TITLE = 'Stellar Color Match';
const SCM_VERSION = '1.0.5';
const SCM_FILE = #__FILE__;
const SCM_INTERVAL = 0.75;
const SCM_INPUT_DELAY = 0.60;
const SCM_REFRESH_DELAY = 2;
const SCM_FILTER_DELAY = 3;
const SCM_WITH_MASK='Starless image with mask';
const SCM_WITHOUT_MASK='Starless image without mask';
const SCM_BACKGROUND=1; // Reference list starts with Automatic and Background.

const SCM_TONE={adaptive:false,maxGain:1.45,desaturate:false,skyAmount:40,lossLimit:0.50,
   mtf:0.50,detailMask:false,lhe:false,radius:64,contrast:2,lheAmount:0.30,
   usm:false,sigma:2,usmAmount:0.35,
   lct:false,lctAmount:0.25,edge:0.15,minScale:2,maxScale:64,midtones:0.50,noise:0,protect:true,
   multiscale:false,transform:0,firstLayer:2,lastLayer:3,bias:0.10,dering:true};
function scmFilters(o) {
   return [o.lhe && 'LHE',o.lct && 'LCT',o.multiscale && 'MLT',o.usm && 'UnsharpMask'].filter(Boolean);
}
function scmDefaults() {
   return { auto:true, relative:1, gain:1, green:0.80, magenta:0.80, roi:null, background:false, optimize:0, goal:0.70, mask:null,
      ...SCM_TONE };
}
function scmUsesMask(o) { return o.desaturate || o.optimize===2 || (scmFilters(o).length>0 && o.detailMask); }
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
function scmMaskFits(a,mask) {
   return scmRGB(a) && scmGray(mask) &&
      mask.image.width===a.image.width && mask.image.height===a.image.height;
}
function scmSettingsIssue(o,activeOnly=false) {
   // Disabled ranges are editable again when re-enabled. Icons store every range.
   if ((!activeOnly || o.multiscale) && o.firstLayer>o.lastLayer)
      return 'Choose a last multiscale layer at or above the first layer.';
   if ((!activeOnly || o.lct) && o.minScale>o.maxScale)
      return 'The minimum Laplacian scale must be at most the maximum scale.';
   const valid=(x,low,high)=>Number.isFinite(x) && x>=low && x<=high;
   const ok=[o.auto,o.adaptive,o.desaturate,o.detailMask,o.lhe,o.usm,o.lct,o.protect,o.multiscale,o.dering,o.background].every(x=>typeof x==='boolean') &&
      !(o.background && o.roi) &&
      valid(o.maxGain,1,3) && valid(o.skyAmount,0,100) && valid(o.lossLimit,0,10) &&
      valid(o.mtf,0.01,0.99) && Number.isInteger(o.radius) && valid(o.radius,16,512) &&
      [0,1].includes(o.transform) && valid(o.bias,0.01,0.50) &&
      [o.firstLayer,o.lastLayer].every(n=>Number.isInteger(n) && valid(n,1,6)) &&
      valid(o.lctAmount,-1,1) && valid(o.edge,0.01,1) && valid(o.noise,0,10) &&
      valid(o.midtones,0,1) && [o.minScale,o.maxScale].every(n=>Number.isInteger(n) && valid(n,1,512)) &&
      valid(o.contrast,1,8) && valid(o.lheAmount,0.01,1) && valid(o.sigma,0.5,20) &&
      valid(o.usmAmount,0.01,0.95) && [o.relative,o.gain,o.green,o.magenta].every(Number.isFinite) &&
      [0,1,2].includes(o.optimize) && Number.isFinite(o.goal) && o.goal>=0.15 && o.goal<=0.95 &&
      o.relative>=0.5 && o.relative<=1.5 && o.gain>=0 && o.gain<=4 &&
      [o.green,o.magenta].every(x=>x>=0 && x<=1);
   return ok ? '' : 'The color, midtones or detail settings are out of range.';
}
function scmSettingsValid(o) { return !scmSettingsIssue(o); }
function scmValidate(a,s,o,starlessOnly=false) {
   scmCheck(scmRGB(a),'Select a starless RGB main image without alpha channels.');
   if (!starlessOnly) {
      scmCheck(scmRGB(s),'Select two RGB main images without alpha channels.');
      scmCheck(a.id!==s.id,'Choose different images for Starless and Stars.');
      scmCheck(a.image.width===s.image.width && a.image.height===s.image.height,
         'Register the images and crop them to the same dimensions.');
   }
   const issue=scmSettingsIssue(o,true);
   scmCheck(!issue,issue);
   if (scmUsesMask(o))
      scmCheck(scmMaskFits(a,o.mask),
         'Select an aligned grayscale luminance mask with the same dimensions as Starless.');
   if (o.roi) {
      const r=o.roi;
      scmCheck([r.x0,r.y0,r.x1,r.y1].every(Number.isSafeInteger) && r.x0>=0 && r.y0>=0 && r.x1<=a.image.width && r.y1<=a.image.height &&
         r.width>=8 && r.height>=8,'Select a starless reference preview at least 8 by 8 pixels across.');
   }
}
// A 32-bit float cannot preserve all 32 bits of an unsigned integer sample.
function scmWorkingBits(image) {
   return image.bitsPerSample===64 || (image.bitsPerSample===32 && !image.isReal) ? 64 : 32;
}
function scmWindow(src,base,bits,color=true) {
   let id=base, n=1;
   while (scmValid(View.viewById(id))) id=base+'_'+n++;
   return new ImageWindow(src.width,src.height,color ? 3 : 1,bits,true,color,id);
}
function scmCopy(view,base,bits,src=view.image) {
   const w=scmWindow(src,base,bits);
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
function scmMidtones(view,m) {
   const p=new HistogramTransformation, h=p.H;
   h[3][1]=m; // RGB/K midtones, with black and white points unchanged.
   p.H=h;
   scmRun(p,view,'HistogramTransformation');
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
      for (let i=offset;i<box.width;i+=step) visit(rows[0][i],rows[1][i],rows[2][i],box.x0+i,y);
      if (Math.floor(y/step)%64===0) progress();
   }
}

// Find one quiet, relatively dark patch on the original starless image.
// Ignore the outer border and reject tiles dominated by clipped samples.
// Never rank by saturation, since this would bias the color measurement.
function scmBackground(image,progress) {
   const w=image.width, h=image.height;
   const message='No usable background patch. Choose Automatic or a starless preview under Reference.';
   scmCheck(w>=8 && h>=8,message);
   const grid=n=>Math.max(1,Math.min(12,Math.floor(n/16)));
   const cols=grid(w), rows=grid(h);
   const dx=Math.floor((w-2*Math.floor(w/32))/cols), dy=Math.floor((h-2*Math.floor(h/32))/rows);
   const x0=Math.floor((w-cols*dx)/2), y0=Math.floor((h-rows*dy)/2);
   const tiles=Array.from({length:cols*rows},(_,i)=>({i,levels:[],total:0}));
   scmGrid(image,new Rect(x0,y0,x0+cols*dx,y0+rows*dy),progress,(r,g,b,x,y)=>{
      const tile=tiles[Math.floor((y-y0)/dy)*cols+Math.floor((x-x0)/dx)];
      ++tile.total;
      const peak=Math.max(r,g,b);
      if (peak>=0.025 && peak<0.98 && Math.min(r,g,b)>0) tile.levels.push(scmLuma(r,g,b));
   });
   const candidates=tiles.filter(t=>t.levels.length>=24 && t.levels.length>=0.95*t.total);
   scmCheck(candidates.length>0,message);
   for (const t of candidates) {
      const a=t.levels, n=a.length-1;
      t.median=scmQuantile(a,0.5); // Sorts in place.
      t.spread=a[Math.floor(0.90*n)]-a[Math.floor(0.10*n)];
   }
   // A dim but noisy lane is a poor reference. Penalize variation and
   // distance from a low, outlier-resistant estimate of the sky equally.
   const dark=scmQuantile(candidates.map(t=>t.median),0.10);
   const score=t=>t.spread+Math.abs(t.median-dark);
   const best=candidates.reduce((a,b)=>score(b)<score(a) ? b : a);
   const x=x0+(best.i%cols)*dx, y=y0+Math.floor(best.i/cols)*dy;
   return new Rect(x,y,x+dx,y+dy);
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
      'median '+scmPrecise(median)+', P99 '+scmPrecise(p99)+', P99.9 '+scmPrecise(p999);
   // For a compact galaxy even P99 can measure mostly sky. Only reconsider
   // low contrast, never a faint input. Require support beyond a few outliers
   // on small grids, and reject a highlight percentile near clipping.
   const faint=median<0.03 || p99<0.06;
   const lowContrast=!stars && !faint && median<0.15 && p99<1.25*median;
   const bright=Math.max(0.20,2*median);
   const compact=lowContrast && p999>=bright && p999<0.98 &&
      levels.length>=24 && levels[levels.length-24]>=bright;
   // A black background is normal in a stars layer. For sparse fields check
   // the true peak as well, since a grid can miss isolated bright stars.
   const uncertain=stars ? p999<0.08 : faint || (lowContrast && !compact);
   if (uncertain) {
      const dark=stars ? image.maximum(new Rect(0,0,image.width,image.height),0,2)<0.04 :
         median<0.015 && p99<0.06;
      scmCheck(!dark,layer+' looks linear or too faint ('+readings+'). Apply a permanent stretch. An STF changes only the display.');
      const message=layer+' may still be linear ('+readings+').';
      scmCheck(confirm && confirm(message,stars),message+' Use a permanently stretched image.');
   }
   return {median,p99,p999,compact,confirmed:uncertain};
}

const SCM_MIN_PEAKS=8;
// Compare the original layers independently of the mask, MTF, SCNR and
// saturation solver. A weak stars layer can yield zero matching samples even
// on a genuinely starless image, so that count is not evidence of overlap.
function scmStarOverlap(base,stars) {
   const w=stars.width,h=stars.height;
   let tested=0,matched=0;
   // Look for a compact bright center supported by neighboring pixels. The
   // upper quartile of the surrounding ring rejects slopes and broad ridges.
   function contrast(im,x,y) {
      const level=(i,j)=>scmLuma(im.sample(i,j,0),im.sample(i,j,1),im.sample(i,j,2));
      const center=level(x,y);
      if (center<0.025) return 0;
      const near=[level(x-1,y),level(x+1,y),level(x,y-1),level(x,y+1)];
      const ring=[level(x-8,y),level(x+8,y),level(x,y-8),level(x,y+8),
         level(x-6,y-6),level(x-6,y+6),level(x+6,y-6),level(x+6,y+6)];
      const local=scmQuantile(ring,0.75),peak=center-local;
      if (peak<=0 || Math.max(...near)>center+0.1*peak) return 0;
      const support=0.25*(near[0]+near[1]+near[2]+near[3])-local;
      return support>=0.15*peak ? peak : 0;
   }
   // One candidate per tile prevents a single bright star or galaxy from
   // dominating the comparison. Bound the search area on large sensors.
   const nx=Math.min(12,Math.floor(w/18)),ny=Math.min(12,Math.floor(h/18));
   function span(k,n,size) {
      const lo=Math.floor(size*k/n),hi=Math.floor(size*(k+1)/n);
      const inset=Math.max(0,Math.floor((hi-lo-192)/2));
      return [Math.max(8,lo+inset),Math.min(size-8,hi-inset)];
   }
   stars.pushSelections();
   try {
      stars.resetSelections();
      for (let j=0;j<ny;++j) {
         const [top,bottom]=span(j,ny,h);
         for (let i=0;i<nx;++i) {
            const [left,right]=span(i,nx,w);
            const p=stars.maximumPosition(new Rect(left,top,right,bottom),0,2);
            if (p.x<left || p.x>=right || p.y<top || p.y>=bottom) continue;
            const signal=contrast(stars,p.x,p.y);
            if (signal<0.05) continue;
            ++tested;
            if (contrast(base,p.x,p.y)>=Math.max(0.025,0.20*signal)) ++matched;
         }
      }
   } finally { stars.popSelections(); }
   return {matched,tested,warning:tested>=SCM_MIN_PEAKS && 3*matched>=2*tested};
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
function scmStarlessGain(ref,goal,progress,maxGain=1.45) {
   if (ref.count<24 || ref.p90<0.03 || Math.abs(ref.p90-goal)<0.01) return 1;
   const values=new Float64Array(ref.count);
   // An upper limit must not change the search for a reduction.
   let low=0.65, high=goal>ref.p90 ? maxGain : 1.45, best=1, error=Math.abs(ref.p90-goal);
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
   return Math.min(maxGain,Math.round(100*best)/100);
}

function scmGoalGain(fit,goal,progress,maxGain) {
   if (goal!==fit.goal || maxGain!==fit.maxGain) {
      fit.gain=scmStarlessGain(fit.ref,goal,progress,maxGain);
      fit.goal=goal;
      fit.maxGain=maxGain;
   }
   return fit.gain;
}

// Match Image.assign's native conversion for both RGB restoration and
// comparison. Reading 8/16-bit samples as doubles and then rounding them
// to single precision can differ from the working copy by one float step.
function scmOriginalRGB(image,bits) {
   const Samples=bits===32 ? Float32Array : Float64Array;
   return [0,1,2].map(channel=>[image,channel,Samples]);
}

// Only a fixed number of rows and a reservoir of representative star pixels
// are retained in JavaScript, even for very large frames.
function scmStrips(view,extra,progress,process) {
   const width=view.image.width, height=view.image.height;
   const rows=Math.min(height,Math.max(1,Math.floor(196608/width)));
   const channels=view.image.numberOfChannels;
   const buf=Array.from({length:channels},()=>new Float64Array(width*rows));
   for (const [,,Samples=Float64Array] of extra) buf.push(new Samples(width*rows));
   view.beginProcess(UndoFlag.NoSwapFile);
   try {
      const im=view.image;
      for (let y=0;y<height;y+=rows) {
         progress();
         const end=Math.min(height,y+rows), rect=new Rect(0,y,width,end);
         for (let c=0;c<channels;++c) im.getSamples(buf[c],rect,c);
         for (let k=0;k<extra.length;++k) extra[k][0].getSamples(buf[k+channels],rect,extra[k][1]);
         process(buf,width*(end-y),y);
         for (let c=0;c<channels;++c) im.setSamples(buf[c],rect,c);
      }
   } finally { view.endProcess(); }
}
function scmMaskWeight(m,i) {
   const w=m ? m[i] : 1;
   if (!(w>=0 && w<=1)) throw new Error('Luminance mask values must be finite and in [0, 1].');
   return w;
}
// Filter only CIE Y. Blend once, in Y, before putting luminance back into
// the private RGB copy. Never attach a mask to the source or a Screen image.
function scmDetail(view,source,o,progress) {
   const im=view.image, bits=im.bitsPerSample, total=im.width*im.height;
   const before=new Image(im.width,im.height,1,ColorSpace.Gray,bits,PixelSampleType.Float);
   let gray;
   try {
      progress('Extracting starless luminance');
      im.getLuminance(before);
      gray=scmWindow(im,'StarlessY',bits,false);
      const y=gray.mainView;
      y.beginProcess(UndoFlag.NoSwapFile);
      try { y.image.assign(before); } finally { y.endProcess(); }
      if (o.lhe) {
         progress('Equalizing local contrast in starless luminance');
         const p=new LocalHistogramEqualization;
         p.radius=o.radius; p.slopeLimit=o.contrast; p.amount=o.lheAmount;
         p.histogramBins=LocalHistogramEqualization.Bit8; p.circularKernel=true;
         scmRun(p,y,'LocalHistogramEqualization');
      }
      if (o.lct && o.lctAmount!==0) {
         progress('Adjusting edge-aware contrast in starless luminance');
         const p=new LocalContrastTransformation;
         p.linear=false;
         p.amount=o.lctAmount; p.edgeThreshold=o.edge;
         p.minScale=o.minScale; p.maxScale=o.maxScale;
         p.midtonesProtection=o.midtones; p.highlightProtection=o.protect;
         p.noiseThreshold=o.noise;
         scmRun(p,y,'LocalContrastTransformation');
      }
      if (o.multiscale) {
         progress('Sharpening selected starless scales');
         const p=new MultiscaleLinearTransform;
         p.transform=o.transform===0 ? MultiscaleLinearTransform.SecondGenerationStarletTransform :
            MultiscaleLinearTransform.SecondGenerationMultiscaleLinearTransform;
         const first=o.firstLayer, last=o.lastLayer;
         // Only bias selected detail bands. Always preserve the residual.
         p.layers=Array.from({length:last+1},(_,i)=>{
            const selected=i>=first-1 && i<last;
            return [true,selected,selected ? o.bias : 0,false,3,1,1];
         });
         p.noiseThresholding=false;
         p.deringing=o.dering;
         p.outputDeringingMaps=false;
         p.linear=false;
         scmRun(p,y,'MultiscaleLinearTransform');
      }
      if (o.usm) {
         progress('Sharpening starless luminance');
         const p=new UnsharpMask;
         p.sigma=o.sigma; p.amount=o.usmAmount;
         p.outputDeringingMaps=false;
         scmRun(p,y,'UnsharpMask');
      }
      progress('Combining starless luminance');
      const extra=[[before,0]];
      if (o.detailMask) extra.push([o.mask.image,0]);
      let sum=0, result=0, changed=0, protectedCount=0;
      scmStrips(y,extra,progress,([after,original,mask],n)=>{
         for (let i=0;i<n;++i) {
            const weight=scmMaskWeight(mask,i), a=original[i], b=after[i];
            if (!(a>=0 && a<=1 && b>=0 && b<=1)) throw Error('Invalid starless luminance sample.');
            if (!weight) ++protectedCount;
            const value=weight===1 ? b : a+weight*(b-a);
            after[i]=bits===32 ? Math.fround(value) : value;
            if (after[i]!==a) ++changed;
            sum+=a; result+=after[i];
         }
      });
      if (changed) {
         view.beginProcess(UndoFlag.NoSwapFile);
         try { im.setLuminance(y.image); } finally { view.endProcess(); }
         // Even a round trip through an identical Y can change RGB by a
         // few low bits. Restore such pixels before measuring saturation.
         if (changed<total)
            scmStrips(view,[[before,0],[y.image,0],...scmOriginalRGB(source,bits)],progress,
               ([r,g,b,a,z,R,G,B],n)=>{
                  for (let i=0;i<n;++i) if (a[i]===z[i]) { r[i]=R[i]; g[i]=G[i]; b[i]=B[i]; }
               });
      }
      return {lhe:o.lhe,lct:o.lct,multiscale:o.multiscale,usm:o.usm,masked:o.detailMask,meanBefore:sum/total,meanAfter:result/total,
         changed,protectedCount};
   } finally { scmClose(gray); before.free(); }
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
   // Match like percentiles on the optimized image. Its median can be
   // dominated by nearly neutral sky even when the subject is colorful.
   const reference=o.optimize ? ref.p90 : ref.sat;
   const target=!o.auto || reference===null ? null : Math.min(1,reference*o.relative);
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
      // Measuring the cleaned stars requires stellar samples, not a colorful
      // reference. Keep this baseline even when matching falls back to unity.
      if (stars.length>=24) result.cleaned=score(1);
      if (ref.count<24 || reference<0.015)
         result.note='Too little color in the star reference. Gain kept at 1.00. Try Manual.';
      else if (stars.length<24)
         result.note='Too few star-dominated pixels. Gain kept at 1.00. Try Manual.';
      else {
         // A colored background can cancel part of the star chroma. Search
         // the bounded interval without assuming the composite is monotonic.
         const cleaned=result.cleaned;
         // Keep existing color after MTF and SCNR at the default setting.
         // A lower Target or Manual gain still permits deliberate reductions.
         const protect=o.optimize && o.relative>=1;
         if (protect && cleaned>=target) {
            result.note='Stars already meet the target after cleanup. Gain kept at 1.00.';
            return result;
         }
         const minimum=protect ? 100 : 40;
         let best=Math.abs(cleaned-target);
         const baseline=best;
         const consider=gain=>{
            const error=Math.abs(score(gain)-target);
            if (error<best) { best=error; result.gain=gain; }
         };
         for (let j=minimum/5;j<=60;++j) {
            if (j%10===0) progress();
            consider(j/20);
         }
         const center=Math.round(100*result.gain);
         for (let j=Math.max(minimum,center-4);j<=Math.min(300,center+4);++j) consider(j/100);
         if (baseline-best<0.003) result.gain=1;
         if (best>0.03) result.note='Target outside the useful range. Review the match or use Manual.';
      }
   }
   return result;
}
// Compute changes in sample space, before rendering or drawing the ROI.
// The display stretch is derived only from nonzero changes. Reserve black
// for exact equality even when the gain or mask weight is very small.
function scmStretchDifference(delta,stats,progress,bytes=null) {
   stats.white=0;
   if (!stats.changed) return bytes || delta;
   const hist=new Uint32Array(4097);
   // Nearly all samples in a large image land between two table entries
   // that round to the same bin or display level. Both curves are monotone.
   // Evaluate the original formula whenever a boundary could intervene.
   const n=65536, fast=stats.changed>=4*n;
   const binFor=d=>Math.max(0,4096+Math.ceil(32*Math.log2(d)));
   const bins=fast ? new Uint16Array(n+1) : null, k=n/stats.peak;
   if (fast) for (let j=1;j<=n;++j) bins[j]=binFor(j/k);
   for (let i=0;i<delta.length;++i) {
      if ((i & 1048575)===0) progress();
      const d=delta[i];
      if (d>0) {
         const j=Math.floor(d*k);
         ++hist[fast && j>0 && j<n && bins[j]===bins[j+1] ? bins[j] : binFor(d)];
      }
   }
   let bin=0, rank=Math.ceil(0.995*stats.changed);
   while (bin<4096 && rank>hist[bin]) rank-=hist[bin++];
   stats.white=Math.min(stats.peak,2**((bin-4096)/32));
   const scale=0.85/Math.asinh(100);
   const tone=d=>0.15+scale*Math.asinh(100*Math.min(1,d/stats.white));
   if (fast) {
      const result=bytes || delta;
      // Image.setSamples converts float samples natively. Leave ties to
      // PixInsight, including values within roundoff of an 8-bit boundary.
      const level=d=>{
         const v=255*tone(d);
         if (!bytes && Math.abs(v-Math.floor(v)-0.5)<0.0001) return 0;
         return Math.round(v);
      };
      const levels=new Uint8Array(n+1), factor=n/stats.white;
      for (let j=0;j<=n;++j) levels[j]=level(j/factor);
      for (let i=0;i<delta.length;++i) {
         if ((i & 1048575)===0) progress();
         const d=delta[i];
         if (d>0) {
            const j=Math.floor(d*factor);
            const code=j>=n ? 255 : levels[j]===levels[j+1] ? levels[j] : 0;
            if (bytes) result[i]=code || level(d);
            else result[i]=code ? code/255 : tone(d);
         }
      }
      return result;
   }
   for (let i=0;i<delta.length;++i) {
      if ((i & 1048575)===0) progress();
      if (delta[i]>0) {
         const v=tone(delta[i]);
         if (bytes) bytes[i]=Math.round(255*v);
         else delta[i]=v;
      }
   }
   return bytes || delta;
}
function scmSkyDifference(map,w,h) {
   const gray=new Image(w,h,1,ColorSpace.Gray,8,PixelSampleType.Integer);
   try {
      gray.setSamples(map);
      return gray.render();
   } finally { gray.free(); }
}
function scmDifference(delta,width,height,stats,progress,review) {
   const gray=new Image(width,height,1,ColorSpace.Gray,8,PixelSampleType.Integer);
   try {
      gray.setSamples(scmStretchDifference(delta,stats,progress));
      const bitmap=gray.render();
      // Keep the 8-bit source for the stage cache, not a second RGBA bitmap.
      if (review.cacheDifference) review.gray=gray;
      return bitmap;
   } finally { if (review.gray!==gray) gray.free(); }
}
// Define the two populations before choosing a cutoff. Even the faintest
// nonzero mask samples count as foreground, each with the same weight.
// Bin their optimized HSV saturation, using the lower edge of each bin
// for a conservative bound on how much color the fade can remove.
const SCM_SKY_CUTOFF=0.05;
function scmSkyProfile(im,mask,progress) {
   const bins=new Float64Array(4096);
   const w=im.width,rows=Math.max(1,Math.floor(196608/w));
   const [m,r,g,b]=Array.from({length:4},()=>new Float64Array(w*rows));
   let count=0,sum=0;
   for (let y=0;y<im.height;y+=rows) {
      progress();
      const end=Math.min(y+rows,im.height), rect=new Rect(0,y,w,end), n=w*(end-y);
      mask.getSamples(m,rect,0);
      let colors=false;
      for (let i=0;i<n;++i) {
         const weight=scmMaskWeight(m,i);
         if (!weight) continue;
         if (!colors) {
            im.getSamples(r,rect,0); im.getSamples(g,rect,1); im.getSamples(b,rect,2);
            colors=true;
         }
         const sat=scmSat(r[i],g[i],b[i]);
         ++count; sum+=sat;
         if (weight<SCM_SKY_CUTOFF)
            bins[Math.floor(weight/SCM_SKY_CUTOFF*bins.length)]+=sat;
      }
   }
   return {bins,count,sum};
}
function scmSkyWeight(m,cutoff) {
   if (m===0) return 1;
   if (m>=cutoff) return 0;
   const t=m/cutoff;
   return 1-t*t*(3-2*t);
}
function scmSkyPlan(profile,o,bits) {
   const {sum,count,bins}=profile, amount=o.skyAmount/100, limit=o.lossLimit/100;
   // Shrinking RGB about luma by k retains at least k times the original
   // HSV saturation since the peak channel can only decrease. Allow for
   // rounding to working precision. Only the small histogram is searched.
   const budget=limit*sum-count*(bits===32 ? 1e-6 : 1e-14);
   const fits=cutoff=>{
      let bound=0;
      for (let i=0;i<bins.length;++i) {
         const m=SCM_SKY_CUTOFF*i/bins.length;
         if (m>=cutoff) break;
         bound+=bins[i]*scmSkyWeight(m,cutoff);
      }
      return amount*bound<=budget;
   };
   let cutoff=SCM_SKY_CUTOFF;
   if (amount && count && !fits(cutoff)) {
      let lo=0,hi=cutoff;
      for (let k=0;k<20;++k) {
         const mid=(lo+hi)/2;
         if (fits(mid)) lo=mid; else hi=mid;
      }
      cutoff=lo;
   }
   return {amount,limit,cutoff};
}
// Compare coherent chroma with small-scale residuals on the starless RGB
// after detail processing. Only the small grid survives between edits.
function scmNoiseField(im,mask,progress) {
   const w=im.width,h=im.height;
   const cols=Math.max(1,Math.round(w/24)), rows=Math.max(1,Math.round(h/24));
   const confidence=new Float32Array(cols*rows), noise=new Float32Array(cols*rows);
   confidence.fill(1);
   const length=w*(Math.ceil(h/rows)+4);
   const [r,g,b]=Array.from({length:3},()=>new Float32Array(length));
   const m=mask ? new Float32Array(length) : null;
   let measured=0,samples=0;
   for (let ty=0;ty<rows;++ty) {
      progress();
      const y0=Math.floor(ty*h/rows), y1=Math.floor((ty+1)*h/rows);
      const top=Math.max(0,y0-2), box=new Rect(0,top,w,Math.min(h,y1+2));
      if (mask) mask.getSamples(m,box,0);
      let loaded=false;
      for (let tx=0;tx<cols;++tx) {
         const x0=Math.floor(tx*w/cols), x1=Math.floor((tx+1)*w/cols);
         const residuals=[],signal=[];
         for (let y=y0+1;y<y1;y+=3)
            for (let x=x0+1;x<x1;x+=3) {
               const i=(y-top)*w+x, d=1+((x+y)&1);
               if (x<d || y<d || x+d>=w || y+d>=h || (m && !m[i])) continue;
               if (!loaded) {
                  im.getSamples(r,box,0); im.getSamples(g,box,1); im.getSamples(b,box,2);
                  loaded=true;
               }
               // Symmetric neighbors cancel a smooth color gradient. Avoid
               // clipped cores, strong brightness edges and protected pixels.
               const light=scmLuma(r[i],g[i],b[i]), edge=Math.max(0.012,0.15*light);
               let u=0,v=0,ok=true;
               for (let n=0;n<5;++n) {
                  const j=n===0 ? i : n===1 ? i-d : n===2 ? i+d : n===3 ? i-d*w : i+d*w;
                  const peak=Math.max(r[j],g[j],b[j]);
                  if ((m && !m[j]) || peak<0.015 || peak>=0.98 ||
                      Math.abs(scmLuma(r[j],g[j],b[j])-light)>edge) { ok=false; break; }
                  u+=r[j]-g[j];
                  v+=b[j]-g[j];
               }
               if (!ok) continue;
               const du=(5*(r[i]-g[i])-u)/4, dv=(5*(b[i]-g[i])-v)/4;
               residuals.push(Math.max(Math.abs(du),Math.abs(dv),Math.abs(du-dv)));
               signal.push(Math.max(Math.abs(u),Math.abs(v),Math.abs(u-v))/5);
            }
         if (residuals.length<12) continue;
         ++measured; samples+=residuals.length;
         const k=ty*cols+tx, n=scmQuantile(residuals,0.5);
         if (n<=1e-8) continue;
         noise[k]=n;
         // Fade in the extra saturation between 0.5 and 4 times the
         // typical local color residual. This is not a calibrated sigma.
         const t=scmClamp((scmQuantile(signal,0.5)/n-0.5)/3.5);
         confidence[k]=t*t*(3-2*t);
      }
   }
   return {cols,rows,dx:cols/w,dy:rows/h,confidence,noise,measured,samples};
}
function scmNoiseWeight(field,x,y,chroma) {
   const {cols,rows,dx,dy,confidence,noise}=field;
   const u=Math.max(0,Math.min(cols-1,(x+0.5)*dx-0.5));
   const v=Math.max(0,Math.min(rows-1,(y+0.5)*dy-0.5));
   const i=Math.floor(u),j=Math.floor(v), fx=u-i,fy=v-j;
   const a=j*cols+i,b=i+1<cols ? a+1 : a,c=j+1<rows ? a+cols : a,d=c+(b-a);
   const wa=(1-fx)*(1-fy),wb=fx*(1-fy),wc=(1-fx)*fy,wd=fx*fy;
   const f=wa*confidence[a]+wb*confidence[b]+wc*confidence[c]+wd*confidence[d];
   if (f>=1-1e-12) return 1;
   // Keep strongly colored fine structures even in a mostly noisy cell.
   const n=wa*noise[a]+wb*noise[b]+wc*noise[c]+wd*noise[d];
   if (chroma>=8*n) return 1;
   const t=scmClamp(chroma/(4*n)-1);
   return scmClamp(f+(1-f)*t*t*(3-2*t));
}
function scmAdjust(view,gain,floor,progress,mask=null,review=null,original=null,plan=null,adaptive=null) {
   if (gain===1 && !mask && !review) return;
   const im=view.image, total=im.width*im.height, single=im.bitsPerSample===32;
   const width=im.width;
   const delta=review ? new Float32Array(total) : null;
   // Without earlier edits both comparisons are identical. Otherwise record
   // just the last color step in the same pass, before display quantization.
   const skyDelta=plan && review && review.frames[SCM_PRE_SKY] ? new Float32Array(total) : null;
   let skyChanged=0,skyPeak=0;
   let eligible=0,moderated=0,requested=0,retained=0,maximum=1;
   let offset=0, changed=0, peakChange=0, sumBefore=0, sumAfter=0, sumAbs=0, peakAbs=0;
   let increased=0, decreased=0, protectedCount=0, highBefore=0, highAfter=0;
   let fg=0,fgBefore=0,fgAfter=0,bgBefore=0,bgAfter=0;
   const sources=original ? scmOriginalRGB(original,im.bitsPerSample) : [];
   if (mask) sources.push([mask,0]);
   scmStrips(view,sources,progress,(buf,n)=>{
      const [r,g,b]=buf, m=mask ? buf[buf.length-1] : null;
      const X=original ? buf[3] : r, Z=original ? buf[4] : g, T=original ? buf[5] : b;
      for (let i=0;i<n;++i) {
         const weight=scmMaskWeight(m,i);
         const oldR=X[i], oldG=Z[i], oldB=T[i];
         const x=r[i], z=g[i], t=b[i], peak=Math.max(x,z,t), lo=Math.min(x,z,t);
         if (!(peak<=1 && lo>=0) || (original && !(Math.min(oldR,oldG,oldB)>=0 && Math.max(oldR,oldG,oldB)<=1)))
            throw new Error('Use finite samples in [0, 1].');
         if (plan) {
            const amount=plan.amount*scmSkyWeight(weight,plan.cutoff);
            if (amount && peak>lo) {
               const y=scmLuma(x,z,t), k=1-amount;
               r[i]=y+k*(x-y);
               g[i]=y+k*(z-y);
               b[i]=y+k*(t-y);
            }
         } else if (weight && gain!==1 && peak>floor && peak>lo) {
            const y=scmLuma(x,z,t);
            let k=1+weight*(scmScale(gain,scmRoom(y,lo,peak),peak,floor)-1);
            if (adaptive && k>1) {
               const i0=offset+i;
               const f=scmNoiseWeight(adaptive,i0%width,Math.floor(i0/width),peak-lo);
               ++eligible;
               requested+=k-1;
               if (f<1) ++moderated;
               k=Math.min(gain,1+f*(k-1));
               retained+=k-1;
               maximum=Math.max(maximum,k);
            }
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
         const d=Math.max(Math.abs(R-oldR),Math.abs(G-oldG),Math.abs(B-oldB));
         const same=x===oldR && z===oldG && t===oldB;
         const prior=peak>0 ? (peak-lo)/peak : 0;
         const before=same ? prior : scmSat(oldR,oldG,oldB), after=d>0 ? scmSat(R,G,B) : before;
         // Measure this step alone against the already optimized layer.
         // The overall difference still compares the final result to the input.
         if (plan) {
            if (skyDelta) {
               const change=same ? d : Math.max(Math.abs(R-x),Math.abs(G-z),Math.abs(B-t));
               if (change>0) {
                  skyDelta[offset+i]=Math.max(1e-38,change);
                  ++skyChanged;
                  skyPeak=Math.max(skyPeak,change);
               }
            }
            if (weight>0) { ++fg; fgBefore+=prior; fgAfter+=after; }
            else { bgBefore+=prior; bgAfter+=after; }
         }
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
      if (plan) {
         const bg=total-fg;
         const loss=fgBefore ? Math.max(0,1-fgAfter/fgBefore) : 0;
         scmCheck(loss<=plan.limit,'Foreground saturation loss exceeds the limit. Set Max loss to zero for full protection.');
         stats.sky={...plan,fg,bg,loss,fgBefore:fg ? fgBefore/fg : null,fgAfter:fg ? fgAfter/fg : null,
            bgBefore:bg ? bgBefore/bg : null,bgAfter:bg ? bgAfter/bg : null};
      }
      progress('Rendering the starless difference');
      review.frames[SCM_DIFF]=scmDifference(delta,im.width,im.height,stats,progress,review);
      if (skyDelta) {
         progress('Measuring the background difference');
         // Share one immutable byte per pixel across previews. Only the first
         // display needs an RGBA bitmap, even after switching Screen modes.
         stats.sky.changed=skyChanged;
         stats.sky.peak=skyPeak;
         review.skyMap=new Uint8Array(total);
         scmStretchDifference(skyDelta,stats.sky,progress,review.skyMap);
      } else if (plan) {
         Object.assign(stats.sky,{changed,peak:stats.peak,white:stats.white});
      }
   }
   if (adaptive) return {cells:adaptive.cols*adaptive.rows,measured:adaptive.measured,
      samples:adaptive.samples,eligible,moderated,maximum,retained:requested ? retained/requested : null};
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
// The background display bitmap is stretched/profiled and only eight bits.
// Share the exact pre-correction RGB stage with the active review, including
// when a later Screen stage evicts it. No full-size signed delta arrays.
function scmStageCopy(src) {
   const image=new Image(src.width,src.height,src.numberOfChannels,src.colorSpace,src.bitsPerSample,PixelSampleType.Float);
   try { image.assign(src); return image; }
   catch(e) { image.free(); throw e; }
}
function scmKeepColor(cache,key,src) {
   const stage=cache && cache.get('starless',key);
   if (!stage) {
      scmCheck(src,'The pre-desaturation samples are no longer available. Refresh the preview.');
      return {image:scmStageCopy(src),refs:1};
   }
   ++stage.refs;
   return stage;
}
function scmReleaseStage(stage) {
   if (stage && --stage.refs===0) stage.image.free();
}
function scmDispose(review) {
   if (!review) return;
   // The starless presentation borrows all resources from its Screen review.
   if (review.screen) review=review.screen;
   scmReleaseStage(review.preColor);
   review.preColor=null;
   if (review.gray) review.gray.free();
   scmClose(review.output);
   scmClose(review.adjusted);
   scmClose(review.optimized);
   if (review.rawScreen) review.rawScreen.clear();
   for (const bmp of review.frames) if (bmp) bmp.clear();
}
// Undo followed by a different edit can reuse a history index. Include every
// pixel, including masked areas and the low bits of integer and real samples.
// Bounded strips avoid keeping a second full-resolution copy of each input.
function scmFingerprint(view,progress,checkRange=false) {
   const im=view.image, w=im.width, h=im.height;
   const rows=Math.max(1,Math.min(h,Math.floor(524288/w)));
   // Single precision distinguishes all 8/16-bit integers and 32-bit
   // floats. Preserve the low bits of 32-bit integers and doubles.
   const Samples=scmWorkingBits(im)===32 ? Float32Array : Float64Array;
   const samples=new Samples(rows*w);
   let hash=view.window.iccProfile.hash64();
   for (let c=0;c<im.numberOfChannels;++c)
      for (let y=0;y<h;y+=rows) {
         if (progress) progress();
         const end=Math.min(h,y+rows);
         im.getSamples(samples,new Rect(0,y,w,end),c);
         // A midtones transform could clip an invalid unsampled original.
         if (checkRange && im.isReal)
            for (let i=0;i<(end-y)*w;++i)
               if (!(samples[i]>=0 && samples[i]<=1)) throw Error('Stars layer requires finite samples in [0, 1].');
         const bytes=new ByteArray(samples,0,(end-y)*w*samples.BYTES_PER_ELEMENT);
         try { hash=bytes.hash64(hash); }
         finally { bytes.clear(); }
      }
   return hash.toString(16);
}
// This cache is separate from the current review. It owns no windows.
// Keep one completed result per stage within a pixel byte budget.
class SCMCache {
   constructor(limit=1024*1024*1024) {
      this.limit=limit;
      this.size=0;
      this.items=new Map;
   }
   remove(name) {
      const entry=this.items.get(name);
      if (entry) {
         this.items.delete(name);
         this.size-=entry.size;
         scmReleaseStage(entry);
         if (name==='starless') {
            const sky=this.items.get('background');
            if (sky && sky.beforeKey===entry.key && sky.changes.sky.changed)
               this.remove('background');
         }
         if (entry.diff) entry.diff.free();
         if (entry.before) entry.before.clear();
      }
   }
   clear() {
      this.chroma=this.fit=this.profile=null;
      for (const name of this.items.keys()) this.remove(name);
   }
   get(name,key) {
      const entry=this.items.get(name);
      if (!entry || entry.key!==key) return null;
      this.items.delete(name);
      this.items.set(name,entry);
      return entry;
   }
   // Ownership of an optional 8-bit gray difference transfers on success.
   put(name,key,src,values,diff=null) {
      this.remove(name);
      const size=src.width*src.height*(src.numberOfChannels*src.bitsPerSample/8+(diff ? 1 : 0));
      if (size>this.limit) return false;
      // Prefer keeping both RGB stages to retaining the intermediate
      // difference map. It can be rendered again if the user switches off.
      const plain=this.items.get('starless');
      if (name==='background' && plain && plain.diff && plain.size+size>this.limit) {
         const bytes=plain.diff.width*plain.diff.height;
         if (plain.size+size-bytes<=this.limit) {
            plain.diff.free(); plain.diff=null;
            plain.size-=bytes; this.size-=bytes;
         }
      }
      // A cached background comparison needs both numerical endpoints.
      // Prefer the reusable pre-correction stage if only one fits.
      const paired=name==='background' && values.beforeKey && values.changes.sky.changed;
      if (paired && (!this.get('starless',values.beforeKey) || plain.size+size>this.limit)) return false;
      while (this.size+size>this.limit) this.remove(this.items.keys().next().value);
      const image=scmStageCopy(src);
      try {
         // The background stage shares one comparison bitmap with the
         // review. A separate Bitmap handle survives disposal of either.
         const entry={key,image,diff,size,refs:1,...values};
         if (entry.before) entry.before=new Bitmap(entry.before);
         this.items.set(name,entry);
         if (paired) this.get('starless',values.beforeKey);
         this.size+=size;
         return true;
      } catch(e) { image.free(); throw e; }
   }
}
function scmInputKey(v,hash) {
   const im=v.image, rgb=v.window.rgbWorkingSpace;
   return JSON.stringify([v.id,v.uniqueId,im.width,im.height,im.bitsPerSample,im.isReal,im.numberOfChannels,im.colorSpace,hash,
      rgb.gamma,rgb.srgbGamma,...rgb.x,...rgb.y,...rgb.Y]);
}
// A NoSwapFile edit can leave history and computed properties untouched.
// Share fresh pixel keys only within one synchronous validation or build.
function scmReviewKey(a,s,o,measured=new Map) {
   try {
      const keys=[];
      const views=s ? [a,s] : [a];
      if (o && scmUsesMask(o)) views.push(o.mask);
      for (const v of views) {
         if (!scmValid(v)) return null;
         if (!measured.has(v.uniqueId))
            measured.set(v.uniqueId,scmInputKey(v,scmFingerprint(v)));
         keys.push([v.historyIndex,measured.get(v.uniqueId)]);
      }
      // The input consistency check depends only on the two original layers.
      if (!o) return JSON.stringify(keys);
      // The automatic gain is a result. Destination changes only affect display.
      const roi=o.roi && [o.roi.x0,o.roi.y0,o.roi.x1,o.roi.y1];
      return JSON.stringify([keys,{...o,roi,mask:undefined,inPlace:undefined,
         detailMask:scmFilters(o).length ? o.detailMask : false,gain:o.auto ? null : o.gain}]);
   } catch(e) { return null; } // Unavailable inputs or statistics require a fresh preview.
}
function scmBuild(a,s,o,progress=()=>{},starlessOnly=false,confirmStretch=null,cache=null,prior=null,measured=null) {
   o={background:false,...SCM_TONE,...o};
   if (!o.auto && !o.optimize) { o.roi=null; o.background=false; }
   scmValidate(a,s,o,starlessOnly);
   const starlessCheck=scmStretchCheck(a.image,false,progress,confirmStretch);
   const starsCheck=starlessOnly ? null : scmStretchCheck(s.image,true,progress,confirmStretch);
   if (o.background) {
      progress('Locating the background reference');
      // Reuse this rectangle through detail, saturation and Screen comparisons.
      o.roi=scmBackground(a.image,progress);
   }
   const r={frames:[],starlessOnly};
   // Both output destinations require the original Screen inputs.
   if (!starlessOnly) {
      progress('Recording input checksums');
      r.inputs=(scmUsesMask(o) ? [a,s,o.mask] : [a,s]).map(view=>({
         view,id:view.id,uid:view.uniqueId,history:view.historyIndex,bits:view.image.bitsPerSample,
         real:view.image.isReal,fingerprint:scmFingerprint(view,progress,view===s && o.mtf!==0.5)
      }));
   }
   try {
      const keyFor=(v,index)=>{
         if (!cache && !measured) return '';
         const key=scmInputKey(v,r.inputs ? r.inputs[index].fingerprint : scmFingerprint(v,progress));
         if (measured) measured.set(v.uniqueId,key);
         return key;
      };
      const imageKey=keyFor(a,0), maskKey=scmUsesMask(o) ? keyFor(o.mask,2) : '';
      const detailKey=JSON.stringify([imageKey,o.detailMask && scmFilters(o).length ? maskKey : '',o.lhe,o.radius,o.contrast,o.lheAmount,
         o.lct,o.lctAmount,o.minScale,o.maxScale,o.noise,o.midtones,o.protect,o.edge,
         o.multiscale,o.transform,o.firstLayer,o.lastLayer,o.bias,o.dering,o.usm,o.sigma,o.usmAmount]);
      const rect=o.roi;
      // P90 is a request. Only the solved gain affects the pixels. Keep the
      // measured rays for the last full-precision input, detail and region.
      const basis=JSON.stringify([detailKey,o.optimize,o.optimize===2 ? maskKey : '',
         rect && [rect.x0,rect.y0,rect.x1,rect.y1]]);
      const fit=o.optimize && cache && cache.fit && cache.fit.key===basis ? cache.fit : null;
      let plainKey,profileKey,skyKey,baseGain=1;
      const setKeys=gain=>{
         baseGain=gain;
         plainKey=JSON.stringify([basis,gain,o.adaptive && gain>1]);
         profileKey=JSON.stringify([plainKey,maskKey]);
         skyKey=o.desaturate ? JSON.stringify([profileKey,o.skyAmount,o.lossLimit]) : plainKey;
      };
      if (!o.optimize) setKeys(1);
      else if (fit) setKeys(scmGoalGain(fit,o.goal,progress,o.maxGain));
      const stage=o.desaturate ? 'background' : 'starless';
      const original=a.image;
      let sky=original;
      const detail=scmFilters(o).length>0;
      // Promote an already reviewed starless image directly, even if it is
      // larger than the stage cache. Compare the full input fingerprints first.
      const promote=cache && prior && skyKey && prior.skyKey===skyKey && (!prior.optimized || scmValid(prior.optimized));
      const cached=!promote && cache && (o.desaturate || o.optimize || detail) && cache.get(stage,skyKey);
      const done=cached && cached.diff ? cached : null;
      const prepared=!promote && !done && cache && (o.optimize || detail) && cache.get('starless',plainKey);
      const known=promote ? prior : done || prepared;
      if (!known && !fit) progress('Measuring the starless reference');
      const initial=known ? known.initial : fit ? fit.initial : scmSample(sky,o.roi,true,progress,!!o.optimize && !detail);
      let ref=initial, luminance=null, adaptation=null;
      const skyBits=scmWorkingBits(sky);
      const bits=starlessOnly ? skyBits : Math.max(skyBits,scmWorkingBits(s.image));
      if (promote) {
         progress('Reusing the starless preview');
         r.frames=prior.frames;
         prior.frames=[];
         r.optimized=prior.optimized;
         prior.optimized=null;
         if (r.optimized) sky=r.optimized.mainView.image;
         r.changes=prior.changes;
         r.skyMap=prior.skyMap;
         r.preColor=prior.preColor;
         prior.preColor=null;
         ({baseGain,luminance,adaptation}=prior.stats);
         ref=prior.ref;
      } else if (o.optimize || detail || o.desaturate) {
         // Keep both starless previews identical even with 64-bit stars.
         const filtered=!known && detail && cache && cache.get('detail',detailKey);
         const source=known || filtered;
         r.optimized=scmCopy(a,'OptimizedStarless',skyBits,source ? source.image : original);
         const base=r.optimized.mainView;
         sky=base.image;
         if (done) {
            progress('Reusing processed starless image');
            ({luminance,baseGain,ref,adaptation}=done);
            r.changes={...done.changes};
            r.skyMap=done.skyMap;
            r.frames[SCM_DIFF]=done.diff.render();
            if (done.before) {
               r.frames[SCM_PRE_SKY]=new Bitmap(done.before);
               if (done.changes.sky.changed) r.preColor=scmKeepColor(cache,done.beforeKey);
            }
         } else {
            if (prepared) {
               progress('Reusing starless color before background desaturation');
               ({luminance,baseGain,adaptation}=prepared);
            } else if (filtered) {
               progress('Reusing starless luminance');
               luminance=filtered.luminance;
            } else if (detail) {
               luminance=scmDetail(base,original,o,progress);
               if (cache && o.optimize) cache.put('detail',detailKey,sky,{luminance});
            }
            if (!prepared && o.optimize) {
               progress('Optimizing starless color');
               if (fit) ref=fit.ref;
               else {
                  if (detail) ref=scmSample(sky,o.roi,true,progress,true);
                  setKeys(scmStarlessGain(ref,o.goal,progress,o.maxGain));
                  if (cache) cache.fit={key:basis,initial,ref,goal:o.goal,maxGain:o.maxGain,gain:baseGain};
               }
            }
            const colorMask=o.optimize===2 ? o.mask.image : null;
            let field=null;
            if (!prepared && o.adaptive && baseGain>1) {
               // Only changes to the measured pixels or their active mask
               // invalidate the estimate. The goal and reference do not.
               const key=JSON.stringify([detailKey,colorMask ? maskKey : '']);
               field=cache && cache.chroma;
               if (!field || field.key!==key) {
                  progress('Measuring local color noise');
                  field={key,...scmNoiseField(sky,colorMask,progress)};
                  if (cache) cache.chroma=field;
               }
            }
            r.cacheDifference=!!cache;
            if (o.desaturate) {
               if (!prepared && (detail || o.optimize)) {
                  if (o.optimize) adaptation=scmAdjust(base,baseGain,ref.floor,progress,colorMask,null,null,null,field) || null;
                  if (cache) cache.put('starless',plainKey,sky,{luminance,baseGain,adaptation,initial:{...initial,rays:null}});
               }
               // Capture the exact processed RGB before the single color
               // pass. It must survive eviction of the full-precision stage.
               // With no earlier edits, Original starless is already that view.
               if (detail || o.optimize) {
                  const last=cache && cache.items.get('background');
                  r.frames[SCM_PRE_SKY]=last && last.before && last.beforeKey===plainKey ?
                     new Bitmap(last.before) : scmReference(base,o.roi,a.window);
               }
               const mask=o.mask.image;
               let profile=cache && cache.profile;
               if (!profile || profile.key!==profileKey) {
                  progress('Measuring foreground saturation');
                  profile={key:profileKey,...scmSkyProfile(sky,mask,progress)};
                  if (cache) cache.profile=profile;
               }
               const plan=scmSkyPlan(profile,o,skyBits);
               if (plan.amount && (detail || o.optimize)) r.preColor=scmKeepColor(cache,plainKey,sky);
               progress('Desaturating the starless background');
               scmAdjust(base,1,0,progress,mask,r,original,plan);
               if (r.preColor && !r.changes.sky.changed) {
                  scmReleaseStage(r.preColor);
                  r.preColor=null;
               }
            } else {
               const effect=scmAdjust(base,prepared ? 1 : baseGain,ref.floor,progress,colorMask,r,
                  detail || prepared ? original : null,null,field);
               if (effect) adaptation=effect;
            }
            ref=scmSample(sky,o.roi,true,progress);
            if (cache) {
               const values={luminance,baseGain,adaptation,ref,initial:{...initial,rays:null},changes:r.changes};
               if (r.frames[SCM_PRE_SKY]) {
                  values.before=r.frames[SCM_PRE_SKY];
                  values.beforeKey=plainKey;
                  values.skyMap=r.skyMap;
               }
               if (!cache.put(stage,skyKey,sky,values,r.gray)) r.gray.free();
               r.gray=null;
            }
         }
      }
      if (o.optimize && cache) r.fit=cache.fit;
      r.stats={starlessCheck,starsCheck,baseGain,adaptive:!!o.optimize && o.adaptive,adaptation,initial:initial.sat,initialP90:initial.p90,finalP90:ref.p90,
         initialCount:initial.count,reference:ref.sat,referenceCount:ref.count,goal:o.optimize ? o.goal : null,maxGain:o.optimize ? o.maxGain : null,
         masked:o.optimize===2,background:o.background,region:o.roi || null,luminance};
      if (starlessOnly) {
         r.skyKey=skyKey;
         r.initial={...initial,rays:null};
         r.ref=ref;
         progress('Rendering the starless preview');
         r.frames[SCM_BASE]=scmReference(a,o.roi);
         if (r.optimized) r.frames[SCM_OPT]=scmReference(r.optimized.mainView,o.roi,a.window);
         progress();
         return r;
      }
      r.starlessStats={...r.stats,starsCheck:null};
      // A local preview guides the starless correction. Once it is applied,
      // measure bright structure across the resulting image for the stars.
      // A protected background patch must not set the global star target.
      let starRef=ref;
      if (o.auto && o.optimize && o.roi) {
         progress('Measuring bright structure across the optimized starless image');
         starRef=scmSample(sky,null,true,progress);
      }
      if (o.auto) {
         r.stats.starSource=o.optimize ? 'Optimized image' : o.background ? 'Background' :
            o.roi ? 'Selected preview' : detail ? 'Processed starless' : 'Starless image';
         r.stats.starMedian=starRef.sat;
         r.stats.starP90=starRef.p90;
         r.stats.starRefCount=starRef.count;
      }
      const mtfKey=JSON.stringify([keyFor(s,1),bits,o.mtf]);
      const fieldKey=JSON.stringify([mtfKey,skyKey,o.green,o.magenta]);
      const clean=cache && cache.get('field',fieldKey);
      const toned=!clean && cache && o.mtf!==0.5 && cache.get('mtf',mtfKey);
      r.adjusted=scmCopy(s,'AdjustedStars',bits,clean ? clean.image : toned ? toned.image : s.image);
      const work=r.adjusted.mainView;
      let floor,field;
      r.stats.mtf=o.mtf;
      if (clean) {
         progress('Reusing cleaned stars and matching samples');
         ({floor,field}=clean);
      } else {
         let stars=s.image;
         if (o.mtf!==0.5) {
            if (toned) {
               progress('Reusing stellar midtones');
               stars=toned.image;
            } else {
               progress('Adjusting stellar midtones');
               scmMidtones(work,o.mtf);
               if (cache) cache.put('mtf',mtfKey,work.image,{});
               const saved=cache && cache.get('mtf',mtfKey);
               if (saved) stars=saved.image;
               else {
                  r.output=scmCopy(a,'StellarMatch',bits,work.image);
                  stars=r.output.mainView.image;
               }
            }
         }
         progress('Measuring the star signal');
         floor=scmSample(stars,null,false,progress);
         scmSCNR(work,o,progress);
         progress('Selecting star-dominated midtones');
         field=scmPrepare(work,stars,sky,floor,o,progress);
         if (cache) cache.put('field',fieldKey,work.image,{floor,field});
      }
      progress('Matching star saturation after Screen');
      Object.assign(r.stats,scmSolve(starRef,field,floor,o,progress));
      progress('Adjusting stellar color');
      scmAdjust(work,r.stats.gain,floor,progress);
      r.stats.layerBefore=scmStarP90(s.image,field.samples);
      r.stats.layerAfter=scmStarP90(work.image,field.samples);
      progress('Rendering the original Screen combination');
      if (r.output) scmReset(r.output.mainView,original);
      else r.output=scmCopy(a,'StellarMatch',bits);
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

function scmCheckOutput(review,base,stars,mask) {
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
}
function scmApply(review,base,stars,mask) {
   scmCheckOutput(review,base,stars,mask);
   const out=review.output.mainView.image;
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

function scmShow(review,keep,keepBase=false,selected=null) {
   // Validate before exposing any of the optional layers. A successful
   // in-place application has already validated and changed its target.
   if (!review.applied)
      scmCheckOutput(review,...(selected || review.inputs.map(i=>i.view)));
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
      new MessageBox('Select registered, stretched RGB images. Turn on Screen stars to compare the two Screen images. The green check mark opens Output. Choose a new image or apply to the starless image, then confirm.',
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
   b.icon=typeof icon==='function' ? icon(b) : parent.scaledResource(icon);
   b.toolTip=tip;
   if (action) b.onClick=action;
   return b;
}
// Render the custom symbols in logical pixels for their actual controls.
// Native action buttons continue to use PixInsight's scaled resources.
function scmSVG(control,w,h,body) {
   const xml='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'">'+body+'</svg>';
   const bytes=ByteArray.stringToUTF8(xml);
   try {
      return Bitmap.fromSVGData(bytes,w,h,1,SVGRenderOption.Default|SVGRenderOption.LogicalPixels,control);
   } finally { bytes.clear(); }
}
function scmLibraryIcon(control) {
   return scmSVG(control,18,18,
      '<path fill="#1674b7" d="M1 3h4v13H1zM6 2h4v14H6z"/>'+
      '<path fill="#555" d="M10.5 4l3.5-1 3.5 12-3.5 1z"/>'+
      '<path stroke="white" d="M2 6h2m3-1h2m3 2 2-.6M2 13h2m3 0h2"/>');
}
function scmSwitchIcon(control,on) {
   return scmSVG(control,34,18,
      '<rect width="34" height="18" rx="9" fill="'+(on ? '#1872b7' : '#74787c')+'"/>'+
      '<circle cx="'+(on ? 25 : 9)+'" cy="9" r="7" fill="white"/>');
}

// Keep native Script parameters independent of the current preview images.
// Encode the settings so names and JSON delimiters survive icon serialization.
function scmValidateIcon(saved) {
   const validName=n=>typeof n==='string' && n.trim().length && !/[\x00-\x1f\x7f]/.test(n);
   const size=n=>Number.isSafeInteger(n) && n>0 && n<=2147483647;
   scmCheck(saved.schema===1,'Unsupported settings version.');
   scmCheck(scmSettingsValid(saved),'Check the numerical ranges, layer order, scales and processing options.');
   scmCheck([saved.autoPreview,saved.screenStars,saved.keep,saved.keepBase,saved.inPlace,saved.portable]
      .every(v=>typeof v==='boolean'),'Invalid preview or output option.');
   scmCheck(Number.isFinite(saved.interval) && saved.interval>=0.10 && saved.interval<=10,
      'Blink interval must be between 0.10 and 10 seconds.');
   for (const ref of [saved.base,saved.stars,saved.mask])
      scmCheck(ref===null || (ref && validName(ref.id) && size(ref.width) && size(ref.height)),
         'Invalid image identifier or dimensions.');
   scmCheck(!saved.portable || !(saved.base || saved.stars || saved.mask || saved.roi || saved.inPlace || saved.screenStars),
      'A portable preset cannot specify inputs or direct application.');
   scmCheck(saved.pendingMask===undefined ||
      (saved.pendingMask===true && !saved.portable && !saved.mask && !saved.inPlace),
      'Invalid pending mask settings.');
   scmCheck(!saved.inPlace || !!saved.base,'Direct application requires a saved target.');
   const r=saved.roi;
   // An inactive reference can be smaller than the sampling minimum. Apply
   // that limit only in scmValidate when a build uses the selected region.
   scmCheck(r===null || (r && saved.base && validName(r.name) &&
      [r.x0,r.y0,r.x1,r.y1].every(Number.isSafeInteger) && r.x0>=0 && r.y0>=0 &&
      r.x0<r.x1 && r.y0<r.y1 && r.x1<=saved.base.width && r.y1<=saved.base.height),
      'The saved reference is invalid or outside the image.');
}
function scmReadInstance() {
   if (!Parameters.has('scmSettings')) return null;
   try {
      const encoded=Parameters.getString('scmSettings');
      if (!encoded.length || encoded.length>65536) throw Error();
      const saved={background:false,...SCM_TONE,...JSON.parse(ByteArray.fromBase64(encoded).utf8ToString())};
      if (saved.interval===undefined) saved.interval=SCM_INTERVAL;
      if (saved.inPlace===undefined) saved.inPlace=false;
      if (saved.autoPreview===undefined) saved.autoPreview=true;
      if (saved.screenStars===undefined) saved.screenStars=!!(saved.base && saved.stars);
      if (saved.portable===undefined) saved.portable=false;
      scmValidateIcon(saved);
      return saved;
   } catch(e) {
      const reason=e instanceof SyntaxError ? '' : (e.message || '');
      throw new Error('Cannot read this Stellar Color Match icon. '+(reason ? reason+' ' : '')+
         'Create a new instance from the script.');
   }
}

const SCM_BASE=3, SCM_OPT=4, SCM_DIFF=5, SCM_RAW_STARS=6, SCM_PRE_SKY=7, SCM_SKY_DIFF=8;
const SCM_FRAMES=['Matched Screen','Original Screen','Adjusted stars','Original starless',
   'Optimized starless','Starless difference','Original stars','Before desaturation','Background difference'];
// Read the actual processing samples at the cursor. For integer inputs,
// use the same native conversion as scmOriginalRGB in the difference pass.
function scmDifferenceSample(review,source,index,x,y) {
   if (!review) return null;
   const r=review.screen || review;
   if (!scmValid(r.optimized)) return null;
   const after=r.optimized.mainView.image, sky=index===SCM_SKY_DIFF;
   if (sky && !r.changes.sky.changed) return [0,0,0,0];
   const before=sky && r.preColor ? r.preColor.image : scmValid(source) ? source.image : null;
   if (!before || before.width!==after.width || before.height!==after.height) return null;
   const a=[],b=[];
   if (before.isReal) {
      for (let c=0;c<3;++c) a.push(before.sample(x,y,c));
   } else {
      const buf=after.bitsPerSample===32 ? new Float32Array(1) : new Float64Array(1);
      const rect=new Rect(x,y,x+1,y+1);
      for (let c=0;c<3;++c) {
         before.getSamples(buf,rect,c);
         a.push(buf[0]);
      }
   }
   for (let c=0;c<3;++c) b.push(after.sample(x,y,c));
   return [b[0]-a[0],b[1]-a[1],b[2]-a[2],100*(scmSat(...b)-scmSat(...a))];
}
function scmDeltaText(d) {
   if (!d) return '---';
   const signed=(v,places=5)=>{
      const x=Math.abs(v);
      // A real change smaller than the fixed precision must not read as zero.
      // Leave space for the sign even with a two- or three-digit exponent.
      const digits=x<1e-99 ? 0 : x<1e-9 ? 1 : 2;
      const s=x && x<10**(-places) ? x.toExponential(digits) : x.toFixed(places);
      return (v<0 ? '−' : v>0 ? '+' : '')+s;
   };
   return 'ΔR '+signed(d[0])+' ΔG '+signed(d[1])+' ΔB '+signed(d[2])+' ΔS '+signed(d[3],3)+' pp';
}
function scmDifferenceFrame(i) { return i===SCM_DIFF || i===SCM_SKY_DIFF; }
function scmSkyComparison(i) { return i===SCM_PRE_SKY || i===SCM_SKY_DIFF; }
// The dialog owns temporary choices. Only its confirmation can commit a result.
function scmOverlapLabel(parent) {
   const label=scmLabel(parent,'');
   label.useRichText=true;
   label.wordWrapping=true;
   label.minHeight=Math.ceil(3.6*label.font.height);
   label.toolTip='Check that Starless is the version before the stars were added. Compare the original layers at 1:1. This warning is advisory.';
   label.setCheck=check=>{
      label.text=check && check.warning ?
         '<b>⚠ Starless may already contain stars</b><br/>'+check.matched+' of '+check.tested+
         ' peaks match the Stars layer.<br/>Screen may add the same stars twice.' : '';
      label.visible=!!(check && check.warning);
   };
   label.setCheck(null);
   return label;
}
class SCMOutputDialog extends Dialog {
   constructor(owner) {
      super();
      this.windowTitle=SCM_TITLE+' — Output';
      this.autoDefaultButton=false;
      const saved=owner.destination, r=owner.review;
      const id=r.inputs[0].id;
      const target=scmLabel(this,'Starless image    '+(id.length>42 ? id.slice(0,20)+'…'+id.slice(-20) : id));
      target.useRichText=false;
      target.toolTip=id;
      const group=title=>{
         const g=new GroupBox(this);
         g.title=title;
         g.sizer=new VerticalSizer;
         g.sizer.margin=8; g.sizer.spacing=6;
         return g;
      };
      const result=group('Matched Screen result');
      this.newImage=new RadioButton(result);
      this.newImage.text='Create a new image';
      this.newImage.toolTip='Open the full-resolution composite in a new window. Both inputs stay unchanged.';
      this.inPlace=new RadioButton(result);
      this.inPlace.text='Apply result to starless image';
      this.inPlace.toolTip='Replace the pixels of '+id+' with the reviewed composite. One Undo restores the original.';
      (saved.inPlace ? this.inPlace : this.newImage).checked=true;
      result.sizer.add(this.newImage);
      result.sizer.add(this.inPlace);
      const note=scmLabel(result,'');
      result.sizer.add(note);
      const extra=group('Additional images');
      this.keep=new CheckBox(extra);
      this.keep.text='Also keep adjusted stars';
      this.keep.checked=saved.keep;
      this.keep.toolTip='Open a separate copy of the stars used for Screen.';
      this.keepBase=new CheckBox(extra);
      this.keepBase.text='Also keep optimized starless';
      this.keepBase.enabled=!!r.optimized;
      this.keepBase.checked=!!r.optimized && saved.keepBase;
      this.keepBase.toolTip=r.optimized ? 'Open the processed starless layer before adding stars.' :
         'Enable starless saturation optimization or a detail filter to keep this layer.';
      extra.sizer.add(this.keep);
      extra.sizer.add(this.keepBase);
      owner.addPresetButtons(this,()=>this.options());
      this.confirm=new PushButton(this);
      this.confirm.icon=this.scaledResource(':/process-interface/execute.png');
      this.confirm.onClick=()=>{ this.selection=this.options(); this.ok(); };
      this.dismiss=new PushButton(this);
      this.dismiss.icon=this.scaledResource(':/process-interface/cancel.png');
      this.dismiss.toolTip='Return to the preview without creating or replacing any image.';
      this.dismiss.escapeButton=true;
      this.dismiss.onClick=()=>this.cancel();
      const describe=direct=>{
         note.text=direct ? 'One Undo restores the original starless image.' : 'Both input images remain unchanged.';
         this.confirm.toolTip=direct ? 'Apply the matched Screen result to '+id+'.' : 'Create the selected images.';
      };
      describe(saved.inPlace);
      // Refresh only the display transform, including the two sides of a split.
      const select=direct=>{
         describe(direct);
         try { owner.renderDestination(direct); }
         catch(e) { this.renderError=e; this.cancel(); }
      };
      this.newImage.onCheck=on=>{ if (on) select(false); };
      this.inPlace.onCheck=on=>{ if (on) select(true); };
      this.sizer=new VerticalSizer;
      this.sizer.margin=10; this.sizer.spacing=8;
      this.sizer.add(target);
      this.overlapLabel=scmOverlapLabel(this);
      this.overlapLabel.setCheck(owner.overlap);
      this.sizer.add(this.overlapLabel);
      this.sizer.add(result);
      this.sizer.add(extra);
      if (r.hasProfile) this.sizer.add(scmLabel(this,'New images omit embedded ICC profiles.'));
      this.sizer.add(scmRow(this.instance,this.library,null,this.confirm,this.dismiss));
      this.setScaledMinWidth(360);
      this.adjustToContents();
   }
   options() {
      return {inPlace:this.inPlace.checked,keep:this.keep.checked,keepBase:this.keepBase.checked};
   }
}

class SCMDialog extends Dialog {
   constructor(saved=null) {
      super();
      this.windowTitle=SCM_TITLE+' '+SCM_VERSION;
      this.autoDefaultButton=false;
      this.userResizable=true;
      this.userMaximizable=true;
      this.running=false;
      this.review=null;
      this.prepared=null;
      this.pending=null;
      this.cache=new SCMCache;
      this.confirmed={};
      this.heldSlider=null;
      this.refreshTimer=new Timer(SCM_REFRESH_DELAY,false,this);
      this.refreshTimer.onTimeout=()=>{
         const job=this.pending;
         if (!job || job.edit || this.heldSlider || !this.visible || this.running || !this.autoPreview.checked) return;
         this.build(job.starlessOnly,job);
      };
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
      const labelWidth=this.font.width('Reference')+Math.round(12*scale);
      // Allow for the tab inset, selector margins and the drop-down arrow.
      this.panel.setFixedWidth(Math.max(Math.round(312*scale),
         labelWidth+this.font.width(SCM_WITHOUT_MASK)+Math.round(94*scale)));
      this.panel.sizer=new VerticalSizer;
      this.panel.sizer.spacing=5;
      let section=this.panel;
      const group=title=>{
         const g=new GroupBox(section);
         g.title=title;
         g.sizer=new VerticalSizer;
         g.sizer.margin=8; g.sizer.spacing=5;
         section.sizer.add(g);
         return g;
      };
      const addRow=(parent,row)=>{
         // Align the outer frames with the tab box and the fields with its contents.
         if (parent.parent===this.panel) {
            const inset=new HorizontalSizer;
            inset.addSpacing(8); inset.add(row,100); inset.addSpacing(8);
            row=inset;
         }
         parent.sizer.add(row);
      };
      const field=(parent,label,control,tip)=>{
         const l=scmLabel(parent,label);
         l.setFixedWidth(labelWidth);
         control.setScaledMinWidth(100);
         l.toolTip=control.toolTip=tip;
         addRow(parent,scmRow(l,[control,100]));
         return control;
      };
      // A render disables the panel. Starting it during a drag can leave a
      // native slider waiting for a release that went to a disabled control.
      const endSlide=()=>{
         if (!this.heldSlider) return;
         this.heldSlider=null;
         if (this.pending && this.autoPreview.checked && this.visible && !this.running)
            this.queueRefresh();
      };
      // A new edit elsewhere ends a missed drag even if the old slider
      // stays enabled. Keep updates from the drag itself deferred. A plain
      // sync or internal invalidation is not evidence of a mouse release.
      const edited=(refresh=false,starOnly=false,slider=null,change)=>{
         if (this.heldSlider!==slider) endSlide();
         this.invalidate(refresh,starOnly,true,false,{delay:SCM_REFRESH_DELAY,...change});
      };
      const number=(parent,label,min,max,tip,starOnly=false,integer=false)=>{
         const c=new NumericControl(parent);
         // Share the selectors' label column and spacing for all numeric rows.
         c.label.hide();
         c.autoEditWidth=false;
         c.setReal(!integer);
         c.setRange(min,max);
         if (!integer) { c.setPrecision(2); c.enableFixedPrecision(true); }
         // NumericControl rounds slider input to tenths below 100 steps.
         // Keep typed hundredths stable when the same position is selected.
         c.slider.setRange(0,integer ? max-min : Math.max(100,Math.round((max-min)*100)));
         c.slider.setScaledMinWidth(60); c.edit.setScaledFixedWidth(58);
         c.edit.toolTip=c.slider.toolTip=tip;
         const slider=c.slider;
         slider.mouseTracking=true;
         slider.onMousePress=(x,y,button)=>{
            if (button===MouseButton.Left) {
               this.heldSlider=slider;
               this.refreshTimer.stop(); // Also defer a previously queued edit.
            }
            return false;
         };
         slider.onMouseRelease=(x,y,button)=>{
            if (button===MouseButton.Left && this.heldSlider===slider) endSlide();
            return false;
         };
         slider.onMouseMove=(x,y,buttons)=>{
            if (buttons & MouseButton.Left) return this.heldSlider!==slider;
            // A passive move can be the first event after loss of capture.
            // Resume pending work but never let the slider follow the pointer.
            endSlide();
            return true;
         };
         slider.onHide=()=>{ if (this.heldSlider===slider) endSlide(); };
         // A second field can be in use before the previous edit renders.
         // Enter leaves the field focused, so also catch another edit there.
         const evaluate=c.evaluate, getFocus=c.edit.onGetFocus;
         let evaluating=false;
         const pauseEdit=()=>{
            if (this.pending && !this.heldSlider && !evaluating && this.pending.edit!==c) {
               this.refreshTimer.stop();
               this.pending.edit=c;
               this.status.text='Press Enter or leave the field to update the preview.';
            }
         };
         const finishEdit=()=>{
            if (this.pending && this.pending.edit===c) this.queueRefresh();
         };
         c.edit.onGetFocus=()=>{ if (getFocus) getFocus.call(c.edit); pauseEdit(); };
         c.edit.onMousePress=(x,y,b)=>{ if (b===MouseButton.Left) pauseEdit(); return false; };
         c.edit.onTextUpdated=()=>{ if (c.edit.hasFocus) pauseEdit(); };
         c.edit.onHide=finishEdit;
         // Enter and focus loss evaluate even if the value is unchanged.
         // A validated change can also end a missed drag on this slider.
         c.evaluate=()=>{
            evaluating=true;
            try { return evaluate.call(c); }
            finally {
               evaluating=false;
               finishEdit();
            }
         };
         c.onValueUpdated=()=>edited(false,starOnly,evaluating ? null : slider,{goalEdit:c===this.goal || c===this.maxGain});
         return field(parent,label,c,tip);
      };
      let g=group('Nonlinear RGB inputs and mask');
      const viewList=(label,tip,accept=scmRGB)=>{
         const list=new ViewList(g);
         list.getMainViews();
         for (const w of ImageWindow.windows) if (!accept(w.mainView)) list.remove(w.mainView);
         // Only a saved process instance can supply initial input views.
         list.currentView=new View;
         return field(g,label,list,tip);
      };
      this.base=viewList('Starless','Finished, stretched starless RGB image. An STF alone does not stretch the image data. Selecting both layers checks for matching star peaks before processing.');
      this.stars=viewList('Stars','Aligned stars on black, stretched for Screen combination. Both images must have the same dimensions.');
      this.maskList=viewList('Mask','Select an aligned grayscale image the same size as Starless. Optimize and Starless detail → Apply to default to Starless image with mask. The first compatible mask restores your saved choices and subsequent edits. A wrong-sized mask leaves those choices pending. Black protects against detail and saturation optimization. Background desaturation uses the opposite polarity with automatic foreground protection. The mask is read-only. Stars and Screen are never masked.',scmGray);
      this.overlap=null;
      this.overlapLabel=scmOverlapLabel(g);
      addRow(g,this.overlapLabel);
      this.settings=new TabBox(this.panel);
      this.panel.sizer.add(this.settings);
      // A TabBox reserves the tallest page by default. Measure the tab strip
      // at the actual display scale, then size the box to the visible page.
      let tabInset=0;
      const fitPage=p=>{
         if (!p.smartMinHeight) return;
         if (!tabInset) {
            // Reserve enough height for every page below the statistics,
            // so changing tabs never forces the preview to resize.
            this.panel.setMinHeight(this.panel.smartMinHeight);
            tabInset=this.settings.height-p.height;
         }
         this.settings.setFixedHeight(tabInset+p.smartMinHeight);
      };
      const page=name=>{
         const p=new Control(this.settings);
         p.sizer=new VerticalSizer;
         p.sizer.spacing=5;
         p.sizer.margin=3;
         this.settings.addPage(p,name);
         return p;
      };
      const toggle=(parent,label,tip)=>{
         const box=new CheckBox(parent);
         box.text=label;
         box.toolTip=tip;
         box.onCheck=()=>edited();
         parent.sizer.add(box);
         return box;
      };
      this.starlessTab=0;
      section=page('Starless color');
      const color=section;
      color.onShow=()=>{ this.starlessTab=0; fitPage(color); };
      g=group('Starless saturation');
      this.roi=field(g,'Reference',new ComboBox(g),
         'Automatic measures bright structure. Background finds a dark, even patch without a PixInsight preview. You can also choose a named preview. With Optimize off, this reference sets the automatic star target. With Optimize on, it guides starless saturation and the stars use the whole optimized image.');
      this.optimize=field(g,'Optimize',new ComboBox(g),
         'Selecting a mask turns on masked saturation optimization by default. Choose Off to skip foreground optimization or Starless image without mask for full coverage. Background desaturation is independent.');
      this.goal=number(g,'P90 goal',0.15,0.95,'Desired 90th percentile of starless HSV saturation at full strength. The mask and available color range can reduce the effect. Goals that produce the same gain reuse the preview.');
      this.maxGain=number(g,'Max gain ×',1,3,'Upper limit for starless saturation optimization. At 1.45× the distance from gray can increase by up to 45% before masking and color protection. Raising this limit can amplify color noise. At 1.00× only reductions are possible.');
      this.adaptive=toggle(g,'Noise-adaptive saturation',
         'Reduce only the extra starless saturation in areas dominated by local color noise. Strong color keeps its boost. Max gain × remains the ceiling. Reductions, background desaturation and the stars layer are unaffected.');
      this.skyGroup=g=group('Background color');
      this.desaturate=toggle(g,'Desaturate background',
         'Reduce color in the starless background after detail and saturation optimization, before matching stars. Black mask pixels receive the full amount. The mask and stars are unchanged.');
      this.skyAmount=number(g,'Amount %',0,100,
         'Percentage of background color to remove at constant RGB luma. At 40%, black mask pixels keep 60% of their color. At 100% they become gray.',false,true);
      this.lossLimit=number(g,'Max loss %',0,10,
         'Maximum relative drop in mean HSV saturation over all nonzero mask pixels, measured against the optimized foreground. The protection threshold automatically decreases from 0.05 as needed. Zero protects every nonzero mask pixel.');
      this.showSkyGroup=selected=>{
         this.skyGroup.visible=selected;
         if (color.visible) { color.ensureLayoutUpdated(); fitPage(color); }
      };
      section.sizer.addStretch();
      section=page('Starless detail');
      const detail=section;
      detail.onShow=()=>{ this.starlessTab=1; fitPage(detail); };
      g=group('Starless luminance only');
      this.detailScope=field(g,'Apply to',new ComboBox(g),
         'A selected mask limits starless luminance adjustments by default. Choose Starless image without mask for full coverage. Selecting a mask leaves the filter switches unchanged.');
      this.filters=new TabBox(section);
      section.sizer.add(this.filters);
      const filterPage=name=>{
         const p=new Control(this.filters);
         p.sizer=new VerticalSizer;
         p.sizer.spacing=4;
         p.onShow=()=>{
            if (!tabInset || !p.smartMinHeight) return;
            this.filters.setFixedHeight(tabInset+p.smartMinHeight);
            fitPage(detail);
         };
         this.filters.addPage(p,name);
         return p;
      };
      const filterToggle=(parent,label,tip)=>{
         const box=toggle(parent,label,tip+' Auto preview waits '+SCM_FILTER_DELAY+' seconds after enabling this filter so you can adjust its settings.');
         box.onCheck=()=>edited(false,false,null,{delay:box.checked ? SCM_FILTER_DELAY : SCM_REFRESH_DELAY});
         return box;
      };
      section=filterPage('LHE / USM');
      g=group('Local contrast');
      this.lhe=filterToggle(g,'LocalHistogramEqualization (LHE)',
         'Enhance local contrast on starless luminance before sharpening and saturation optimization.');
      this.radius=number(g,'Radius',16,512,'Circular neighborhood radius in pixels. Start at 64. Smaller radii emphasize finer structures and noise.',false,true);
      this.contrast=number(g,'Contrast',1,8,'Limit the slope of the local histogram transfer. Start at 2. Higher values can enhance noise.');
      this.lheAmount=number(g,'Amount',0.01,1,'Fraction of the LHE result to blend with the original luminance.');
      g=group('Sharpening');
      this.usm=filterToggle(g,'UnsharpMask',
         'Sharpen starless luminance after any local contrast adjustment and before saturation optimization.');
      this.sigma=number(g,'Sigma',0.5,20,'Gaussian standard deviation in pixels. Smaller values sharpen finer details.');
      this.usmAmount=number(g,'Amount',0.01,0.95,'Sharpening strength. Start low and inspect edges and noise at 1:1.');
      section.sizer.addStretch();
      section=filterPage('Laplacian');
      g=group('Edge-aware contrast');
      this.lct=filterToggle(g,'LocalContrastTransformation','Enhance or soften structures in nonlinear starless luminance after LHE and before sharpening. The combined result is masked once.');
      this.lctAmount=number(g,'Amount',-1,1,'Increase contrast above zero or soften below zero. Start at 0.25.');
      this.edge=number(g,'Edge limit',0.01,1,'Smaller differences are treated as detail. Lower this threshold to protect stronger edges.');
      this.minScale=number(g,'Min scale',1,512,'Smallest detail size in pixels. Raise it to avoid emphasizing fine noise.',false,true);
      this.maxScale=number(g,'Max scale',1,512,'Largest detail size in pixels. Must be at least Min scale.',false,true);
      this.midtones=number(g,'Midtones',0,1,'Midtones protection. Higher values concentrate processing on midtones, protecting shadows and highlights.');
      this.noise=number(g,'Noise σ',0,10,'Noise threshold in standard deviations. Increase to suppress contrast changes in noisy regions. Zero disables it.');
      this.protect=toggle(g,'Protect highlights','Reduce changes near bright cores and saturated luminance.');
      section.sizer.addStretch();
      section=filterPage('Multiscale');
      g=group('Second-generation sharpening');
      this.multiscale=filterToggle(g,'MultiscaleLinearTransform','Sharpen selected bands of starless CIE Y after local contrast and before UnsharpMask. Start with one sharpening method.');
      this.transform=field(g,'Transform',scmChoice(g,['Starlet','Multiscale linear']),
         'Choose a second-generation transform. Both preserve the residual and use positive reconstruction.');
      this.transform.onItemSelected=()=>edited();
      this.firstLayer=number(g,'First layer',1,6,'First layer to sharpen. Layer 1 includes the finest detail and noise. Start at 2.',false,true);
      this.lastLayer=number(g,'Last layer',1,6,'Last layer to sharpen. Each successive layer roughly doubles the structure size.',false,true);
      this.bias=number(g,'Bias',0.01,0.50,'Positive bias applied only to the selected layers. Start with 0.10 and inspect at 1:1.');
      this.dering=toggle(g,'Reduce ringing','Enable native deringing to limit dark rings at high-contrast boundaries.');
      section.sizer.addStretch();
      section=this.starsPage=page('Stars');
      this.starsPage.onShow=()=>fitPage(this.starsPage);
      g=group('Star brightness and saturation');
      this.mtf=number(g,'MTF',0.01,0.99,
         'Stars only. Below 0.50 brightens the stars, above 0.50 dims them. At 0.50 the midtones transfer is skipped. Runs before SCNR, saturation matching and Screen.',true);
      this.mode=field(g,'Mode',scmChoice(g,['Automatic','Manual']),
         'Automatic searches for a single color gain after accounting for Screen. Manual uses the gain below.');
      this.relative=number(g,'Target ×',0.5,1.5,
         'In Automatic mode, Target × scales the measured P90 saturation of the optimized starless image. With Optimize off it scales the reference median. At 1.00 or higher, optimization preserves or boosts the cleaned star colors. '+
         'The script adjusts saturation only in the stars layer and measures stellar P90 saturation after screening the stars into the starless image.',true);
      this.gain=number(g,'Gain',0,4,'Scale stellar chroma. A value of 1 keeps the cleaned star colors. Automatic fills in the selected gain.',true);
      g=group('SCNR on stars');
      this.green=number(g,'Green',0,1,'Reduce green above both red and blue. Zero disables this pass.',true);
      this.magenta=number(g,'Magenta',0,1,'Invert, reduce excess green, then invert back. Zero disables this pass.',true);
      section.sizer.addStretch();
      section=this.panel;
      g=group('Saturation before and after');
      this.readings=[];
      for (const label of ['Reference median','Reference P90','Stars P90 in Screen','Starless gain','Star target']) {
         const value=scmLabel(g,'—');
         value.textAlignment=TextAlignment.Right|TextAlignment.VertCenter;
         value.setFixedWidth(this.font.width('100.0% → 100.0%')+Math.round(6*scale));
         this.readings.push(value);
         addRow(g,scmRow(scmLabel(g,label),null,value));
      }
      g.toolTip='Reference statistics describe the selected area. With optimization on, the star target uses the measured P90 of bright structure across the optimized image. P90 marks the most colorful tenth of sampled pixels.';
      this.panel.sizer.addStretch();

      this.tabs=new TabBox(this);
      const right=new Control(this.tabs);
      right.sizer=new VerticalSizer; right.sizer.spacing=8; right.sizer.margin=7;
      this.viewer=new ImageView(right);
      this.viewer.setScaledMinSize(400,295);
      this.viewer.scrollbox.setScaledMinSize(100,80);
      this.viewer.statusMessage.wordWrapping=true;
      this.split=scmIcon(right,':/real-time-preview/split-view.png',()=>{
         if (!this.split.enabled) return;
         this.setBlinking(false);
         // The frame selector follows the left side, including after a swap.
         this.display(this.split.checked ? this.splitFrames()[0] : this.current,!this.split.checked);
      },'Split view. Drag the divider to compare the selected pair. Play or Step swaps sides. Turn off to show the left image alone.');
      this.split.checkable=true;
      this.divider=0.5;
      this.installDivider();
      this.installPixelReadout();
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
      this.frame.toolTip='Choose the displayed frame or the left side of Split view. Before desaturation isolates the background correction. Background difference amplifies that correction alone. Starless difference shows all starless changes.';
      this.counterpart=scmLabel(right,'');
      this.counterpart.setFixedWidth(Math.max(...SCM_FRAMES.map(name=>this.font.width('↔ '+name)))+Math.ceil(8*scale));
      this.counterpart.toolTip='Play and Step switch between the selected image and this comparison image.';
      this.blinkInterval=new NumericEdit(right);
      this.blinkInterval.label.text='Interval (s)';
      this.blinkInterval.setRange(0.10,10);
      this.blinkInterval.setPrecision(2);
      this.blinkInterval.edit.setScaledFixedWidth(64);
      this.blinkInterval.toolTip='Time per frame, from 0.10 to 10 seconds.';
      this.blinkInterval.onValueUpdated=value=>{ endSlide(); this.setIntervalSeconds(value); };
      this.play=scmIcon(right,':/icons/play.png',()=>{
         if (this.split.checked && !this.blinking) this.advance();
         this.setBlinking(!this.blinking);
      });
      this.step=scmIcon(right,':/icons/step-forward.png',()=>{
         if (!this.step.enabled) return;
         this.setBlinking(false);
         this.advance();
      });
      this.step.toolTip='Step. Pause and show the other frame. In Split view, swap sides.';
      this.summary=scmLabel(right,'');
      this.summary.wordWrapping=true;
      this.summary.minHeight=Math.ceil(2.35*this.font.height);
      right.sizer.add(this.viewer,100);
      const playback=new HorizontalSizer;
      playback.spacing=8;
      playback.add(this.frame,0,Alignment.Center);
      playback.add(this.counterpart,0,Alignment.Center);
      playback.addStretch();
      for (const c of [this.split,this.blinkInterval,this.play,this.step]) playback.add(c,0,Alignment.Center);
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
      this.tabs.onPageSelected=()=>{
         this.setBlinking(false);
         if (this.pending) this.pending.blink=false;
      };
      this.busy=scmLabel(this,'');
      this.busy.toolTip='Rendering the preview. Stop cancels after the current operation.';
      this.status=scmLabel(this,'');
      this.status.wordWrapping=true;
      this.status.minHeight=Math.ceil(2.4*this.font.height);
      this.addPresetButtons(this,()=>this.destination);
      this.help=scmIcon(this,':/process-interface/browse-documentation.png',()=>{ this.setBlinking(false); scmHelp(); },
         'Help. Open the Stellar Color Match user guide.');
      this.reset=scmIcon(this,':/process-interface/reset.png',()=>this.resetOptions(),
         'Reset. Restore defaults and keep the two RGB image selections.');
      this.screenStars=new ToolButton(this);
      this.screenStars.setScaledFixedSize(40,24);
      this.screenStars.checkable=true;
      this.switchIcons=[scmSwitchIcon(this.screenStars,false),scmSwitchIcon(this.screenStars,true)];
      this.screenStars.iconWidth=this.switchIcons[0].width;
      this.screenStars.iconHeight=this.switchIcons[0].height;
      this.screenStars.onClick=()=>{
         endSlide();
         if (!this.switchReview()) this.invalidate(false,false,true,this.screenStars.checked);
      };
      this.screenLabel=scmLabel(this,'Screen stars');
      this.screenLabel.onMousePress=(x,y,b)=>{
         if (b===MouseButton.Left && this.screenStars.enabled) {
            this.screenStars.checked=!this.screenStars.checked;
            this.screenStars.onClick();
         }
      };
      this.screenLabel.toolTip=this.screenStars.toolTip='Off previews starless adjustments alone. On opens the Stars tab for brightness, saturation and SCNR and adds the selected stars with Screen. Turning it off hides the tab and keeps its settings. Once Screen is ready, switch between both previews without processing unchanged inputs again. A completed Screen preview enables the Output dialog. The mask only affects starless processing.';
      this.autoPreview=new CheckBox(this);
      this.autoPreview.text='Auto preview';
      this.autoPreview.toolTip='Automatically update the preview and statistics '+SCM_REFRESH_DELAY+' seconds after the last parameter edit or slider release. Each change restarts the delay. Enabling a starless detail filter gives you '+SCM_FILTER_DELAY+' seconds to start adjusting it. Press Enter or leave the field to finish typing. With Screen stars off, select a mask to preview optimized starless color, then use Play or Step to compare. If the stretch is uncertain, use Refresh preview to confirm it.';
      this.autoPreview.onCheck=enabled=>{
         endSlide();
         this.sync();
         if (this.review || this.running) return;
         this.invalidate(!enabled,false,enabled);
      };
      this.refresh=scmIcon(this,':/icons/reload.png',()=>this.build(!this.screenStars.checked),
         'Refresh preview. Run the enabled starless luminance and saturation adjustments. With Screen stars on, apply stellar MTF, SCNR and saturation matching before Screen.');
      this.create=scmIcon(this,':/process-interface/execute.png',()=>this.acceptResult());
      this.dismiss=scmIcon(this,':/process-interface/cancel.png',()=>{
         if (this.running) { this.stopping=true; this.status.text='Stopping after this operation…'; }
         else { this.cancelRefresh(); this.setBlinking(false); this.cancel(); }
      });
      this.sizer=new VerticalSizer;
      this.sizer.margin=10; this.sizer.spacing=8;
      this.sizer.add(scmRow(this.panel,[this.tabs,100]),100);
      this.sizer.add(scmRow(this.busy,[this.status,100]));
      const actions=scmRow(this.instance,this.library,this.reset,null,this.screenLabel,this.screenStars);
      actions.addSpacing(10);
      actions.add(this.autoPreview);
      actions.add(this.refresh);
      actions.addSpacing(10);
      actions.add(this.create); actions.add(this.dismiss); actions.add(this.help);
      this.sizer.add(actions);
      // A mask can be selected before Starless. Keep the preset pending until
      // both views are available and pass the same size check as processing.
      const acceptPresetMask=()=>{
         if (!this.presetMask || !scmMaskFits(this.base.currentView,this.maskList.currentView)) return;
         this.presetMask=null;
         if (this.maskNotice && this.status.text.startsWith(this.maskNotice))
            this.status.text=this.status.text.slice(this.maskNotice.length);
         this.maskNotice='';
      };
      this.base.onViewSelected=()=>{
         this.destination.inPlace=false;
         acceptPresetMask();
         this.dispose(); // A different input can have different dimensions.
         this.references();
         this.checkLayers();
         endSlide();
         this.invalidate(true);
      };
      this.stars.onViewSelected=()=>{
         if (!scmRGB(this.stars.currentView)) this.screenStars.checked=false;
         this.checkLayers();
         endSlide();
         this.invalidate(false,true);
         if (this.review && this.review.starlessOnly) this.statistics();
      };
      this.mode.onItemSelected=()=>{
         const changesROI=this.optimize.currentItem===0 && this.roi.currentItem!==0;
         edited(changesROI,!changesROI);
      };
      this.optimize.onItemSelected=()=>{
         if (this.presetMask) this.presetMask.optimize=this.optimize.currentItem;
         edited(this.roi.currentItem!==0);
      };
      this.desaturate.onCheck=()=>{
         if (this.presetMask) this.presetMask.desaturate=this.desaturate.checked;
         edited();
      };
      this.detailScope.onItemSelected=()=>{
         if (this.presetMask) this.presetMask.detailMask=this.detailScope.currentItem===1;
         if (scmFilters(this.options()).length) edited();
         else endSlide();
      };
      this.maskList.onViewSelected=()=>{
         endSlide();
         // On removal, keep the old scopes long enough to invalidate a masked preview.
         const scopes=this.options();
         if (scmGray(scopes.mask)) {
            // Show the saved scopes even if validation rejects this candidate.
            Object.assign(scopes,this.presetMask || {optimize:2,detailMask:true});
            acceptPresetMask();
         }
         this.maskChoices(scopes);
         if (scmUsesMask(scopes)) this.invalidate();
         else this.sync(); // The first mask enables background controls even when unused.
      };
      this.roi.onItemSelected=()=>edited(true);
      this.onShow=()=>{ if (!this.review) this.invalidate(true); };
      this.onClose=()=>{
         if (this.running) { this.stopping=true; return false; }
         this.cancelRefresh(); this.setBlinking(false); return true;
      };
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
   addPresetButtons(dialog,choices) {
      dialog.instance=scmIcon(dialog,':/process-interface/new-instance.png',null,
         'New Instance. Drag onto the PixInsight desktop to save the settings and current output choices.');
      dialog.library=scmIcon(dialog,scmLibraryIcon,null,
         'Portable preset. Drag onto an open PixInsight library or the workspace. Omits image IDs, named previews and direct application.');
      const drag=(source,portable,button)=>{
         if (button!==MouseButton.Left || this.running) return;
         source.hasFocus=true;
         source.pushed=false;
         try {
            this.setBlinking(false);
            this.exportInstance(portable,choices());
            dialog.newInstance();
         } catch(e) {
            const message='Could not create an icon. '+(e.message || String(e));
            if (dialog===this) this.status.text=message;
            else new MessageBox(message,SCM_TITLE,StdIcon.Warning,StdButton.Ok).execute();
         }
      };
      dialog.instance.onMousePress=(x,y,b)=>drag(dialog.instance,false,b);
      dialog.library.onMousePress=(x,y,b)=>drag(dialog.library,true,b);
   }
   exportInstance(portable=false,output=this.destination) {
      const ref=v=>scmValid(v) ? {id:v.id,width:v.image.width,height:v.image.height} : null;
      const o=this.options(), r=this.regions[this.roi.currentItem];
      const saved={...o,schema:1,portable,base:ref(this.base.currentView),stars:ref(this.stars.currentView),
         interval:this.blinkInterval.value,autoPreview:this.autoPreview.checked,screenStars:this.screenStars.checked,
         ...output,mask:ref(this.maskList.currentView),
         background:this.roi.currentItem===SCM_BACKGROUND,
         roi:r ? {name:this.roi.itemText(this.roi.currentItem),
            x0:r.x0,y0:r.y0,x1:r.x1,y1:r.y1} : null};
      // Library items are deliberately invisible to PJSR. A portable
      // instance stores processing intent independently of workspace IDs.
      if (portable)
         Object.assign(saved,{portable:true,base:null,stars:null,mask:null,roi:null,inPlace:false,screenStars:false});
      // Preserve the intended scopes, not the temporary unmasked fallback.
      // Even Off and Full image can be explicit choices for the first mask.
      if (this.presetMask) {
         Object.assign(saved,this.presetMask);
         if (!portable) Object.assign(saved,{pendingMask:true,mask:null,inPlace:false});
      }
      scmValidateIcon(saved);
      const data=ByteArray.stringToUTF8(JSON.stringify(saved)).toBase64();
      Parameters.clear();
      Parameters.set('scmSettings',data);
   }
   restoreInstance(saved) {
      saved={...SCM_TONE,...saved};
      const missing=[];
      for (const [list,ref,name,accept] of [[this.base,saved.base,'Starless',scmRGB],
         [this.stars,saved.stars,'Stars',scmRGB],[this.maskList,saved.mask,'Mask',scmGray]]) {
         if (!ref) continue;
         const v=View.viewById(ref.id);
         if (accept(v) && v.image.width===ref.width && v.image.height===ref.height) list.currentView=v;
         else { list.currentView=new View; if (list!==this.maskList) missing.push(name); }
      }
      this.references();
      const r=saved.roi;
      if (saved.background) this.roi.currentItem=SCM_BACKGROUND;
      else if (r && scmRGB(this.base.currentView)) {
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
      // A missing saved mask expands the adjustment to the full frame.
      // Make that visible and default to a new window for this restoration.
      this.maskNotice=scmUsesMask(saved) && !scmGray(this.maskList.currentView) ?
         'Saved mask unavailable. Enabled adjustments use the full starless image. ' : '';
      // Even Off and Full image are explicit choices. Keep both scopes until
      // the first compatible mask is selected, including intervening edits.
      const noMask=!scmGray(this.maskList.currentView);
      const needsMask=saved.desaturate && noMask;
      const pending=noMask && (saved.portable || saved.pendingMask || saved.mask ||
         saved.optimize===2 || saved.detailMask || saved.desaturate);
      this.presetMask=pending ?
         {optimize:saved.optimize,detailMask:saved.detailMask,desaturate:saved.desaturate} : null;
      if (saved.portable && (saved.optimize===2 || saved.detailMask))
         this.maskNotice='Portable preset uses the full image until you select a mask. ';
      if (needsMask) this.maskNotice='Background desaturation waits for a mask. '+
         (saved.optimize===2 || (saved.detailMask && scmFilters(saved).length) ? 'Other adjustments use the full image. ' : '');
      this.loadAdjustments(saved);
      this.autoPreview.checked=saved.autoPreview!==false;
      this.screenStars.checked=saved.screenStars!==false && scmRGB(this.base.currentView) && scmRGB(this.stars.currentView);
      this.destination={keep:saved.keep,keepBase:saved.keepBase,
         inPlace:!!(!pending && !this.maskNotice && saved.inPlace && saved.base && scmRGB(this.base.currentView) && this.base.currentView.id===saved.base.id)};
      this.setIntervalSeconds(saved.interval===undefined ? SCM_INTERVAL : saved.interval);
      this.checkLayers();
      this.invalidate(true,false,false);
      if (missing.length) this.status.text='Saved input unavailable or changed. Select '+missing.join(' and ')+' and check the reference.';
   }
   checkLayers(measured=new Map) {
      const a=this.base.currentView, s=this.stars.currentView;
      let check=null;
      if (scmRGB(a) && scmRGB(s) && a.id!==s.id &&
          a.image.width===s.image.width && a.image.height===s.image.height) {
         const key=scmReviewKey(a,s,null,measured);
         if (key && this.overlap && this.overlap.key===key) return;
         check={key,...scmStarOverlap(a.image,s.image)};
      }
      this.overlap=check;
      this.overlapLabel.setCheck(check);
   }
   references() {
      // Background belongs to the preset. Named previews belong to one image.
      const background=this.roi.currentItem===SCM_BACKGROUND;
      const v=this.base.currentView;
      const previews=scmValid(v) ? v.window.previews : [];
      this.regions=[null,null];
      this.roi.clear();
      this.roi.addItem('Automatic');
      this.roi.addItem(previews.some(p=>p.id.toLowerCase()==='background') ? 'Background (auto)' : 'Background');
      for (const p of previews) {
         this.roi.addItem(p.id);
         this.regions.push(v.window.previewRect(p));
      }
      this.roi.currentItem=background ? SCM_BACKGROUND : 0;
   }
   maskChoices(o) {
      const selected=scmGray(this.maskList.currentView);
      for (const list of [this.optimize,this.detailScope]) {
         list.clear();
         if (list===this.optimize) list.addItem('Off');
         list.addItem(selected ? SCM_WITHOUT_MASK : 'Full image');
         if (selected) list.addItem(SCM_WITH_MASK);
      }
      this.optimize.currentItem=selected ? o.optimize : Math.min(o.optimize,1);
      this.detailScope.currentItem=selected && o.detailMask ? 1 : 0;
      this.detailScope.enabled=selected;
      this.desaturate.checked=selected && o.desaturate;
      this.showSkyGroup(selected);
   }
   loadAdjustments(o) {
      this.lhe.checked=o.lhe;
      this.adaptive.checked=o.adaptive;
      this.usm.checked=o.usm;
      this.lct.checked=o.lct;
      this.protect.checked=o.protect;
      this.multiscale.checked=o.multiscale;
      this.dering.checked=o.dering;
      this.transform.currentItem=o.transform;
      this.maskChoices(o);
      for (const key of ['skyAmount','lossLimit','relative','gain','green','magenta','goal','maxGain','mtf','radius','contrast','lheAmount','sigma','usmAmount','lctAmount','edge','minScale','maxScale','midtones','noise','firstLayer','lastLayer','bias'])
         this[key].setValue(o[key]);
   }
   resetOptions() {
      this.heldSlider=null;
      this.setBlinking(false);
      this.split.checked=false;
      this.divider=0.5;
      this.confirmed={};
      this.screenStars.checked=scmRGB(this.stars.currentView) && scmRGB(this.base.currentView);
      this.autoPreview.checked=true;
      this.cache.clear();
      this.setIntervalSeconds(SCM_INTERVAL);
      this.roi.currentItem=this.mode.currentItem=0;
      this.maskNotice='';
      this.presetMask=null;
      this.maskList.currentView=new View;
      this.loadAdjustments(scmDefaults());
      this.destination={inPlace:false,keep:false,keepBase:false};
      this.invalidate(true);
   }
   usesReference() {
      return this.mode.currentItem===0 || this.optimize.currentItem!==0;
   }
   options() {
      return {auto:this.mode.currentItem===0,relative:this.relative.value,gain:this.gain.value,
         green:this.green.value,magenta:this.magenta.value,roi:this.usesReference() ? this.regions[this.roi.currentItem] : null,
         background:this.usesReference() && this.roi.currentItem===SCM_BACKGROUND,
         inPlace:this.destination.inPlace,
         mtf:this.mtf.value,lhe:this.lhe.checked,usm:this.usm.checked,detailMask:this.detailScope.currentItem===1,
         radius:this.radius.value,contrast:this.contrast.value,lheAmount:this.lheAmount.value,
         lct:this.lct.checked,lctAmount:this.lctAmount.value,edge:this.edge.value,
         minScale:this.minScale.value,maxScale:this.maxScale.value,midtones:this.midtones.value,
         noise:this.noise.value,protect:this.protect.checked,
         multiscale:this.multiscale.checked,transform:this.transform.currentItem,dering:this.dering.checked,
         firstLayer:this.firstLayer.value,lastLayer:this.lastLayer.value,bias:this.bias.value,
         sigma:this.sigma.value,usmAmount:this.usmAmount.value,
         desaturate:this.desaturate.checked,skyAmount:this.skyAmount.value,lossLimit:this.lossLimit.value,
         optimize:this.optimize.currentItem,goal:this.goal.value,maxGain:this.maxGain.value,adaptive:this.adaptive.checked,mask:this.maskList.currentView};
   }
   sync() {
      const ready=!!this.review && !this.running, auto=this.mode.currentItem===0;
      this.autoPreview.enabled=!this.running;
      const base=scmRGB(this.base.currentView), screen=this.screenStars.checked;
      this.screenStars.enabled=this.screenLabel.enabled=!this.running && base && scmRGB(this.stars.currentView);
      this.screenStars.icon=this.switchIcons[screen ? 1 : 0];
      this.refresh.visible=!this.autoPreview.checked || !!this.retryPreview;
      this.refresh.enabled=!this.running && base && (!screen || scmRGB(this.stars.currentView));
      this.panel.enabled=this.library.enabled=this.instance.enabled=this.reset.enabled=this.help.enabled=!this.running;
      const optimize=this.optimize.currentItem;
      this.roi.enabled=this.usesReference();
      // Reuse the same page so edits survive toggles. A refresh must not steal focus.
      if (screen && this.settings.numberOfPages===2) {
         this.settings.addPage(this.starsPage,'Stars');
         this.settings.currentPageIndex=2;
      } else if (!screen && this.settings.numberOfPages===3) {
         if (this.settings.currentPageIndex===2) this.settings.currentPageIndex=this.starlessTab;
         this.settings.removePage(2);
      }
      this.relative.enabled=screen && auto;
      this.mode.enabled=this.mtf.enabled=this.green.enabled=this.magenta.enabled=screen;
      const count=scmFilters(this.options()).length, detail=count>0;
      for (const key of ['lctAmount','edge','minScale','maxScale','midtones','noise','protect'])
         this[key].enabled=this.lct.checked;
      for (const key of ['transform','firstLayer','lastLayer','bias','dering'])
         this[key].enabled=this.multiscale.checked;
      this.settings.setPageLabel(1,'Starless detail'+(detail ? ' ('+count+')' : ''));
      this.radius.enabled=this.contrast.enabled=this.lheAmount.enabled=this.lhe.checked;
      this.sigma.enabled=this.usmAmount.enabled=this.usm.checked;
      this.adaptive.enabled=this.goal.enabled=this.maxGain.enabled=optimize!==0;
      this.desaturate.enabled=scmGray(this.maskList.currentView);
      this.skyAmount.enabled=this.lossLimit.enabled=this.desaturate.enabled && this.desaturate.checked;
      this.gain.enabled=screen && !auto;
      // A disabled slider can no longer receive a release or a passive move.
      // Let invalidate() schedule the latest valid settings after sync().
      if (this.heldSlider && !this.heldSlider.enabled) this.heldSlider=null;
      this.create.enabled=ready && screen && !!this.review.output && !this.review.applied;
      this.frame.enabled=ready && this.indices.length>1;
      const next=ready ? this.partner() : null;
      this.split.enabled=next!==null && !scmDifferenceFrame(this.current);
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
   splitFrames() {
      const i=this.current;
      if (i===SCM_PRE_SKY || (i===SCM_OPT && scmSkyComparison(this.starlessPartner))) return [SCM_PRE_SKY,SCM_OPT];
      return i===0 || i===1 ? [1,0] : i===2 || i===SCM_RAW_STARS ? [SCM_RAW_STARS,2] : [SCM_BASE,SCM_OPT];
   }
   installPixelReadout() {
      const view=this.viewer, vp=view.scrollbox.viewport, row=view.coords_Control.sizer;
      const label=view.pixelValue_Label=new Label(view), swatch=new Control(view);
      const tip='RGB previews show normalized 8-bit display values including the display profile and reference outline. '+
         'On a difference map the swatch shows stretched gray. ΔR, ΔG and ΔB show signed changes in normalized RGB samples. ΔS is the HSV saturation change in percentage points. '+
         'Starless difference compares the final starless result with the original. Background difference isolates the desaturation step. Positive values mean an increase.';
      label.toolTip=swatch.toolTip=tip;
      label.text='---';
      label.setFixedWidth(view.xValue_Label.font.width('ΔR +0.00000 ΔG +0.00000 ΔB +0.00000 ΔS +100.000 pp')+view.logicalPixelsToPhysical(6));
      swatch.setScaledFixedSize(14,14);
      row.insert(row.numberOfItems-1,swatch,0,Alignment.Center);
      row.insert(row.numberOfItems-1,label);
      let pointer=null,color=null;
      swatch.onPaint=()=>{
         if (color===null) return;
         const g=new Graphics(swatch);
         try {
            g.fillRect(swatch.boundsRect,new Brush(color));
            g.strokeRect(swatch.boundsRect,new Pen(0xff777777));
         } finally { g.end(); }
      };
      const set=(control,text)=>{ if (control.text!==text) control.text=text; };
      // Read the original display bitmap, never the zoom reduction, divider
      // or viewport. A repaint also handles a stationary pointer during blink.
      view.refreshPixelReadout=()=>{
         const p=pointer && view.isValid && pointer.x>=0 && pointer.y>=0 &&
            pointer.x<vp.width && pointer.y<vp.height ? view.viewportToImage(pointer.x,pointer.y) : null;
         let pixel=null, text='---';
         if (p) {
            let frame=this.review ? this.review.frames[this.current] : this.referenceBitmap;
            const split=this.splitBounds();
            if (split) frame=this.pair[(pointer.x>=split.x)===this.reversed ? 0 : 1];
            if (frame && p.x>=0 && p.y>=0 && p.x<frame.width && p.y<frame.height) {
               const x=Math.floor(p.x),y=Math.floor(p.y);
               pixel=frame.pixel(x,y);
               if (scmDifferenceFrame(this.current))
                  text=scmDeltaText(scmDifferenceSample(this.review,this.base.currentView,this.current,x,y));
               else {
                  const value=shift=>(((pixel>>>shift)&255)/255).toFixed(6);
                  text='R '+value(16)+'  G '+value(8)+'  B '+value(0);
               }
            }
         }
         set(view.xValue_Label,pixel===null ? '---' : format('%8.2f',p.x));
         set(view.yValue_Label,pixel===null ? '---' : format('%8.2f',p.y));
         set(label,text);
         if (color!==pixel) { color=pixel; swatch.update(); }
      };
      const clear=()=>{ pointer=null; view.refreshPixelReadout(); };
      vp.tracking=true;
      for (const event of ['onMouseMove','onMouseWheel','onMousePress','onMouseRelease']) {
         const original=vp[event];
         vp[event]=function(x,y,...args) {
            if (original) original.call(this,x,y,...args);
            pointer={x,y};
            view.refreshPixelReadout();
         };
      }
      for (const event of ['onLeave','onHide']) {
         const original=vp[event];
         vp[event]=function() { if (original) original.call(this); clear(); };
      }
      const paint=vp.onPaint;
      vp.onPaint=function(x0,y0,x1,y1) {
         paint.call(this,x0,y0,x1,y1);
         view.refreshPixelReadout();
      };
   }
   installDivider() {
      const view=this.viewer, vp=view.scrollbox.viewport;
      this.unit=vp.logicalPixelsToPhysical(1);
      this.grip=vp.logicalPixelsToPhysical(7);
      this.drag=null;
      const resize=new Cursor(StdCursor.HorizontalSize);
      let saved=null;
      this.hoverDivider=on=>{
         if (on && !saved) { saved=vp.cursor; vp.cursor=resize; }
         if (!on && saved) { vp.cursor=saved; saved=null; }
      };
      view.onCustomPaint=g=>this.paintSplit(g);
      view.onCursorBackground=(x,y)=>{
         const s=this.splitBounds();
         if (!s) return null;
         const bmp=this.pair[0];
         if (x<0 || y<0 || x>=bmp.width || y>=bmp.height) return null;
         return (view.imageToViewport(x,y).x>=s.x)===this.reversed ?
            bmp.pixel(Math.floor(x),Math.floor(y)) : null;
      };
      const hit=(s,x,y)=>s && y>=s.top && y<=s.bottom && Math.abs(x-s.x)<=this.grip;
      const slide=x=>{
         const s=this.splitBounds();
         if (!s) return;
         this.divider=scmClamp((x-this.drag-s.left)/(s.right-s.left));
         vp.update();
      };
      // Only a left drag on the handle overrides ImageView's own navigation.
      const down=vp.onMousePress, move=vp.onMouseMove, up=vp.onMouseRelease, leave=vp.onLeave, hide=vp.onHide;
      // ImageView scrolls to the release point. If capture was lost, end
      // the pan at its last drag position before routing a hover or new press.
      let pan=null;
      const recoverPan=(buttons,mods)=>{
         if (pan && !(buttons & pan.button)) {
            if (view.scrolling) up.call(vp,pan.x,pan.y,pan.button,buttons,mods);
            pan=null;
         }
      };
      vp.onMousePress=(x,y,button,buttons,mods)=>{
         recoverPan(buttons & ~button,mods);
         const s=this.splitBounds();
         if (button===MouseButton.Left) this.drag=null;
         if (button===MouseButton.Left && !mods && !view.scrolling && hit(s,x,y)) {
            this.setBlinking(false);
            this.drag=x-s.x;
            this.hoverDivider(true);
         } else {
            this.hoverDivider(false);
            down.call(vp,x,y,button,buttons,mods);
            if (view.scrolling && !pan) pan={x,y,button};
         }
      };
      vp.onMouseMove=(x,y,buttons,mods)=>{
         recoverPan(buttons,mods);
         if (pan) { pan.x=x; pan.y=y; }
         if (this.drag!==null) {
            if (buttons & MouseButton.Left) { slide(x); return; }
            this.drag=null; // Lost release. Resume normal hover without moving the divider.
         }
         this.hoverDivider(false);
         move.call(vp,x,y,buttons,mods);
         if (!buttons && !mods && hit(this.splitBounds(),x,y)) this.hoverDivider(true);
      };
      vp.onMouseRelease=(x,y,button,buttons,mods)=>{
         if (button===MouseButton.Left && this.drag!==null) {
            slide(x);
            this.drag=null;
            this.hoverDivider(hit(this.splitBounds(),x,y));
         } else {
            if (pan && button===pan.button) pan=null;
            up.call(vp,x,y,button,buttons,mods);
         }
      };
      vp.onLeave=()=>{ this.hoverDivider(false); if (leave) leave.call(vp); };
      vp.onHide=()=>{ recoverPan(0,0); this.clearDivider(); if (hide) hide.call(vp); };
   }
   clearDivider() {
      this.drag=null;
      this.hoverDivider(false);
      if (this.reduced) this.reduced.clear();
      this.reduced=null;
   }
   releaseSplit() {
      this.clearDivider();
      this.pair=null;
   }
   splitBounds() {
      if (!this.pair || !this.viewer.isValid) return null;
      const port=this.viewer.scrollbox.viewport, bmp=this.pair[0];
      const a=this.viewer.imageToViewport(0,0), b=this.viewer.imageToViewport(bmp.width,bmp.height);
      const left=Math.max(0,a.x),right=Math.min(port.width,b.x),top=Math.max(0,a.y),bottom=Math.min(port.height,b.y);
      if (right<=left || bottom<=top) return null;
      const margin=Math.min(this.grip,(right-left)/4);
      const x=Math.round(Math.max(left+margin,Math.min(right-margin,left+this.divider*(right-left))));
      return {a,b,left,right,top,bottom,x};
   }
   paintSplit(g) {
      const s=this.splitBounds();
      if (!s) return;
      const {a,b,x,right,top,bottom}=s;
      const bmp=this.pair[0], scale=(b.x-a.x)/bmp.width;
      const zoom=scale<0.999 ? -Math.round(1/scale) : Math.round(scale);
      // Match ImageView's integer reduction and pixel geometry on both halves.
      if (this.reduced && this.reducedZoom!==zoom) { this.reduced.clear(); this.reduced=null; }
      if (zoom<0 && !this.reduced) {
         const image=bmp.toImage();
         try { this.reduced=image.render(zoom,false,true); this.reducedZoom=zoom; }
         finally { image.free(); }
      }
      g.pushState();
      try {
         g.resetTransformation();
         g.pushState();
         try {
            g.clipRect=this.reversed ? new Rect(x,0,Math.ceil(right),Math.ceil(bottom)) :
               new Rect(0,0,x,Math.ceil(bottom));
            g.clipping=true;
            g.translateTransformation(a.x,a.y);
            if (zoom<0) g.drawBitmap(0,0,this.reduced);
            else g.drawScaledBitmap(0,0,b.x-a.x,b.y-a.y,bmp);
         } finally { g.popState(); }
         const t=this.unit, mid=Math.round((top+bottom)/2);
         g.antialiasing=true;
         for (const pen of [new Pen(0xd0111820,3*t),new Pen(0xfffafafa,t)]) {
            g.pen=pen;
            g.drawLine(x,top,x,bottom);
            if (bottom-top>2*this.grip)
               for (const dx of [-1,1]) for (const dy of [-1,1])
                  g.drawLine(x+dx*this.grip,mid,x+dx*3*t,mid+dy*4*t);
         }
      } finally { g.popState(); }
   }
   showBitmap(bmp) {
      if (this.viewer.isValid) this.viewer.regenerate(bmp);
      else { this.viewer.setImage(bmp); this.viewer.zoomToFit(); }
   }
   refreshSplit() {
      const index=this.current, r=this.review;
      if (!r || !this.indices.includes(index)) return;
      let show=index, label=SCM_FRAMES[index], reuse=false;
      if (this.split.checked && this.partner()!==null && !scmDifferenceFrame(index)) {
         const [original,processed]=this.splitFrames();
         this.ensureFrame(original);
         this.ensureFrame(processed);
         show=processed;
         // Keep both bitmaps and the current reduction across side swaps.
         reuse=this.pair && this.pair[0]===r.frames[original] && this.pair[1]===r.frames[processed];
         if (!reuse) {
            this.clearDivider();
            this.pair=[r.frames[original],r.frames[processed]];
         }
         this.reversed=index===processed;
         label+='   |   '+SCM_FRAMES[this.reversed ? original : processed];
      } else {
         this.split.checked=false;
         this.releaseSplit();
         this.ensureFrame(show);
      }
      const bmp=r.frames[show];
      if (reuse) this.viewer.scrollbox.viewport.update();
      else this.showBitmap(bmp);
      this.viewer.refreshPixelReadout();
      this.viewer.setStatusMessage(label+'    ·    '+bmp.width+' × '+bmp.height+' px');
   }
   setBlinking(active) {
      this.timer.stop();
      this.blinking=active && !this.running && !!this.review && this.partner()!==null;
      this.play.icon=this.scaledResource(this.blinking ? ':/icons/media-stop.png' : ':/icons/play.png');
      this.play.toolTip=this.blinking ? 'Stop blinking on the current frame.' :
         'Play. Alternate images or swap sides in Split view. Choose Background difference to blink the amplified background correction against Optimized starless.';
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
      case SCM_PRE_SKY:
      case SCM_SKY_DIFF:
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
   cancelRefresh() {
      this.refreshTimer.stop();
      this.pending=null;
   }
   dispose(keepView=false,keepCache=false,promote=false,goalEdit=false) {
      // A pending P90-only edit can borrow the last result after validation.
      // Keep it inaccessible to Output and all display controls meanwhile.
      if (goalEdit && this.review) {
         const owner=this.review.screen || this.review;
         // Wait for release before solving a genuine drag. For a committed
         // value release obsolete full-size windows immediately.
         if (owner.fit && (this.heldSlider ||
             scmGoalGain(owner.fit,this.goal.value,()=>{},this.maxGain.value)===owner.stats.baseGain)) {
            this.goalReview=this.review;
            this.review=null;
         }
      } else if (!goalEdit) {
         scmDispose(this.goalReview);
         this.goalReview=null;
      }
      if (!keepCache) this.cache.clear();
      scmDispose(this.prepared);
      this.prepared=null;
      if (promote && this.review && this.review.skyKey) {
         this.prepared=this.review;
         this.review=null;
      }
      this.cancelRefresh();
      this.setBlinking(false);
      this.releaseSplit();
      if (!keepView) this.viewer.clear();
      if (this.referenceBitmap) this.referenceBitmap.clear();
      this.referenceBitmap=null;
      scmDispose(this.review); this.review=null;
      this.viewer.refreshPixelReadout();
      if (!keepView) {
         this.current=SCM_BASE;
         this.setFrames([SCM_BASE]);
         this.frame.currentItem=0;
      }
      this.starlessPartner=SCM_BASE;
      this.report.clear();
      this.counterpart.text='';
      this.summary.text='';
      for (const l of this.readings) l.text='—';
   }
   showReference() {
      if (this.review || this.running || this.referenceBitmap || !scmRGB(this.base.currentView)) return;
      this.referenceBitmap=scmReference(this.base.currentView,this.options().roi);
      this.current=SCM_BASE;
      this.setFrames([SCM_BASE]);
      this.frame.currentItem=0;
      this.showBitmap(this.referenceBitmap);
      this.viewer.refreshPixelReadout();
      this.viewer.setStatusMessage('Original starless    ·    '+this.base.currentView.id);
   }
   queueRefresh(delay=SCM_REFRESH_DELAY) {
      // Only enabling a detail filter gets the longer delay. Any subsequent
      // edit replaces that request and uses the ordinary preview timer.
      const job=this.pending, name=job.starlessOnly ? 'starless' : 'Screen';
      job.edit=null;
      this.status.text=delay===SCM_FILTER_DELAY ? 'Adjust filter settings now. Auto preview starts in '+delay+' seconds.' :
         'Waiting to update the '+name+' preview…';
      this.refreshTimer.interval=delay;
      if (!this.heldSlider) this.refreshTimer.start();
   }
   invalidate(refresh=false,starOnly=false,schedule=true,promote=false,{goalEdit=false,delay=SCM_INPUT_DELAY}={}) {
      if (this.running) return;
      const base=this.base.currentView, stars=this.stars.currentView;
      const starlessOnly=!this.screenStars.checked;
      // Star controls cannot change an explicitly requested starless preview.
      if (starOnly && starlessOnly && (!this.review || this.review.starlessOnly) &&
          (!this.pending || this.pending.starlessOnly)) { this.sync(); return; }
      this.retryPreview=false;
      if (schedule && this.autoPreview.checked && this.visible && scmRGB(base)) {
         const job=this.pending || {frame:this.review ? this.current : null,partner:this.starlessPartner,
            hadOptimized:!!(this.review && this.review.optimized),blink:this.blinking,
            starlessOnly:this.review ? this.review.starlessOnly : starlessOnly};
         if (job.starlessOnly!==starlessOnly) job.frame=null;
         job.starlessOnly=starlessOnly;
         // ImageView owns a copy of the displayed bitmap. Keep it and the
         // viewport, but discard all outputs and disable Apply immediately.
         this.dispose(true,true,promote,goalEdit);
         if (refresh) this.showReference();
         this.sync();
         try { scmValidate(base,stars,this.options(),starlessOnly); }
         catch(e) {
            this.showReference();
            this.status.text=this.maskNotice+(e.message || String(e));
            return;
         }
         this.pending=job;
         const name=starlessOnly ? 'starless' : 'Screen';
         this.viewer.setStatusMessage('Previous preview · updating '+name+'…');
         this.queueRefresh(delay);
         return;
      }
      if (refresh || this.review || this.pending || this.prepared) this.dispose(true,true,promote);
      this.tabs.currentPageIndex=0;
      if (this.visible) this.showReference();
      this.sync();
      this.status.text=this.refresh.enabled ?
         'Click Refresh preview to update the '+(starlessOnly ? 'starless image.' : 'Screen composite.') :
         'Select a stretched starless image. Add its aligned stars layer to build a Screen composite.';
      if (this.refresh.enabled && this.maskNotice) this.status.text=this.maskNotice+this.status.text;
      this.updateDestination();
   }
   renderDestination(direct) {
      if (!this.review || !this.review.output || this.review.inPlace===direct) return;
      scmScreenDestination(this.review,direct);
      if (this.current===0 || this.current===1) this.display(this.current,true);
   }
   updateDestination() {
      const base=this.base.currentView, direct=this.destination.inPlace && scmRGB(base);
      this.create.toolTip='Output. Choose a new window or apply the matched Screen result to '+
         (scmRGB(base) ? base.id : 'the starless image')+'. You can also keep either processed layer. Requires a complete Screen preview.';
      if (!this.review || !this.review.output) return;
      this.renderDestination(direct);
      const m=this.review.stats;
      const note=this.overlap && this.overlap.warning && m.starSource && m.used<24 ?
         'Too few star-dominated pixels. Check the original layers before applying.' : m.note;
      this.status.text=this.maskNotice+(note ? note+' ' : '')+
         'Click the green check mark to choose output options.'+
         (direct ? ' Saved destination is '+base.id+'. One Undo restores the original.' : '');
   }
   display(index,advancing=false) {
      const r=this.review;
      if (!r || !this.indices.includes(index)) return;
      if (!advancing) this.starlessPartner=index===SCM_DIFF || scmSkyComparison(index) ? index : SCM_BASE;
      this.current=index;
      const item=this.indices.indexOf(index);
      if (this.frame.currentItem!==item) this.frame.currentItem=item;
      this.refreshSplit();
      this.summarize(index,r);
   }
   ensureFrame(index) {
      const r=this.review;
      if (index===2 && !r.frames[2]) r.frames[2]=scmRender(r.adjusted,r.inputs[1].view.window);
      if (index===SCM_RAW_STARS && !r.frames[index]) r.frames[index]=scmRender(this.stars.currentView.window);
      if (index===SCM_SKY_DIFF && !r.frames[index]) {
         const all=r.frames[SCM_DIFF];
         r.frames[index]=r.skyMap ? scmSkyDifference(r.skyMap,all.width,all.height) : new Bitmap(all);
      }
      if (index===SCM_PRE_SKY && !r.frames[index]) {
         this.ensureFrame(SCM_BASE);
         r.frames[index]=new Bitmap(r.frames[SCM_BASE]);
      }
      if (index===SCM_BASE && !r.frames[index]) r.frames[index]=scmReference(this.base.currentView,r.stats.region);
      if (index===SCM_OPT && !r.frames[index]) r.frames[index]=scmReference(r.optimized.mainView,r.stats.region,this.base.currentView.window);
   }
   summarize(index,r) {
      const m=r.stats, c=r.changes;
      if (index===SCM_SKY_DIFF) {
         const p=c.sky;
         this.summary.text=p.changed ?
            'Background desaturation only. Black is unchanged. White starts at '+p.white.toPrecision(4)+
            '.\nLargest channel change  '+p.peak.toPrecision(5)+'    ·    Changed pixels  '+scmPrecise(p.changed/c.total) :
            'Background desaturation changed no pixels. The background difference is black.';
      } else if (index===SCM_DIFF)
         this.summary.text=c.changed ?
            'Black is unchanged. White starts at an absolute RGB channel change of '+c.white.toPrecision(4)+
            '.\nLargest channel change  '+c.peak.toPrecision(5)+'    ·    Changed pixels  '+scmPrecise(c.changed/c.total) :
            'No pixels changed. The starless difference is black.';
      else if (index===SCM_PRE_SKY || (index===SCM_OPT && scmSkyComparison(this.starlessPartner))) {
         const p=c.sky;
         this.summary.text='Background desaturation  '+(index===SCM_PRE_SKY ? 'Off' : scmPct(p.amount))+
            '    ·    Background saturation  '+scmPrecise(p.bgBefore)+' → '+scmPrecise(p.bgAfter)+
            '\nForeground saturation  '+scmPrecise(p.fgBefore)+' → '+scmPrecise(p.fgAfter)+
            '    ·    Loss  '+scmPrecise(p.fg ? p.loss : null);
      } else if (index===SCM_OPT || index===SCM_BASE)
         this.summary.text=(m.background ? 'Background' : 'Reference')+' P90  '+scmPrecise(m.initialP90)+' → '+scmPrecise(m.finalP90)+
            '    ·    Gain  '+m.baseGain.toFixed(2)+'×'+(m.luminance ?
               '    ·    '+scmFilters(m.luminance).join(' + ') : '')+'\n'+(c ?
               c.sky ? 'Background  '+scmPrecise(c.sky.bgBefore)+' → '+scmPrecise(c.sky.bgAfter)+
                  '    ·    Foreground loss  '+scmPrecise(c.sky.fg ? c.sky.loss : null)+
                  '    ·    Threshold  '+c.sky.cutoff.toFixed(6) :
               'Changed pixels  '+c.changed+' / '+c.total+'    ·    '+scmPrecise(c.changed/c.total) :
               'Enable saturation optimization or starless detail to compare changes.');
      else {
         const layer=index===2 || index===SCM_RAW_STARS;
         const comparison=layer ? 'Stars alone, P90  '+scmPrecise(m.layerBefore)+' → '+scmPrecise(m.layerAfter) :
            'Stars in Screen, P90  '+scmPrecise(m.before)+' → '+scmPrecise(m.after);
         this.summary.text=comparison+'    ·    Gain  '+m.gain.toFixed(2)+'×    ·    MTF  '+m.mtf.toFixed(2)+'\n'+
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
      if (m.background) {
         const box=m.region;
         add('Background reference',undefined,box.width+' × '+box.height+' at ('+box.x0+', '+box.y0+')');
      }
      add('Starless reference samples',m.initialCount,m.referenceCount);
      add('Reference median saturation',scmPrecise(m.initial),scmPrecise(m.reference));
      add('Reference P90 saturation',scmPrecise(m.initialP90),scmPrecise(m.finalP90));
      add('Starless P90 goal',undefined,scmPrecise(m.goal));
      if (m.maxGain!==null)
         add('Maximum starless gain',undefined,m.maxGain.toFixed(2)+'×'+
            (m.baseGain===m.maxGain && m.baseGain>1 ? ' (limit reached)' : ''));
      add('Starless gain','1.00×',m.baseGain.toFixed(2)+'×');
      if (m.adaptive) {
         const e=m.adaptation;
         add('Noise-adaptive saturation',undefined,!e ? 'No boost requested' :
            !e.measured ? 'Too few samples' : !e.eligible ? 'No eligible pixels' : 'On');
         if (e) {
            add('Local areas measured',undefined,e.measured+' / '+e.cells);
            add('Color noise samples',undefined,String(e.samples));
            add('Boost reduced, eligible pixels',undefined,e.moderated+' / '+e.eligible);
            add('Extra saturation boost retained',undefined,scmPrecise(e.retained));
            add('Peak local gain',undefined,e.maximum.toFixed(3)+'×');
         }
      }
      if (c) {
         const count=n=>n+'  ('+scmPrecise(n/c.total)+')';
         if (c.sky) {
            const p=c.sky;
            add('Background desaturation',undefined,scmPct(p.amount));
            add('Background mean saturation',scmPrecise(p.bgBefore),scmPrecise(p.bgAfter));
            add('Foreground mean saturation',scmPrecise(p.fgBefore),scmPrecise(p.fgAfter));
            add('Foreground loss limit',undefined,scmPrecise(p.limit));
            add('Measured foreground loss',undefined,scmPrecise(p.fg ? p.loss : null));
            add('Protection threshold',SCM_SKY_CUTOFF.toFixed(2),p.cutoff.toFixed(6));
            add('Foreground pixels (mask > 0)',undefined,count(p.fg));
            add('Background pixels (mask = 0)',undefined,count(p.bg));
            add('Pixels changed by desaturation',undefined,count(p.changed));
            add('Desaturation peak channel change',undefined,p.peak.toPrecision(6));
            add('Background difference white level',undefined,p.changed ? p.white.toPrecision(6) : 'No change');
         }
         add('Whole image, mean saturation',scmPrecise(c.meanBefore),scmPrecise(c.meanAfter));
         add('Pixels at ≥ 95% saturation',count(c.highBefore),count(c.highAfter));
         add('Starless pixels',c.total,c.total);
         const y=m.luminance;
         if (y) {
            add('Luminance processing',undefined,scmFilters(y).join(' + '));
            add('Detail scope',undefined,y.masked ? SCM_WITH_MASK : 'Full image');
            add('Mean CIE Y, detail step',scmPrecise(y.meanBefore),scmPrecise(y.meanAfter));
            add('Changed luminance samples',undefined,count(y.changed));
         }
         if (m.masked || (y && y.masked)) add('Black mask pixels',undefined,count(m.masked ? c.protectedCount : y.protectedCount));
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
            add('Star reference P90',undefined,scmPrecise(m.starP90));
            if (m.cleaned!==undefined) add('Screen P90 at star gain 1.00',undefined,scmPrecise(m.cleaned));
            add('Screen target',undefined,scmPrecise(m.target));
         }
         add('Stellar midtones (MTF)','0.50',m.mtf.toFixed(2));
         add('Sampled star pixels',m.used,m.used);
         add('Stars alone, P90',scmPrecise(m.layerBefore),scmPrecise(m.layerAfter));
         add('Stars in Screen, P90',scmPrecise(m.before),scmPrecise(m.after));
         add('Star gain','1.00×',m.gain.toFixed(2)+'×');
      }
      add('Starless input brightness, median',scmPrecise(m.starlessCheck.median));
      add('Starless input brightness, P99',scmPrecise(m.starlessCheck.p99));
      add('Starless input brightness, P99.9',scmPrecise(m.starlessCheck.p999));
      if (m.starsCheck) add('Stars input brightness, P99.9',scmPrecise(m.starsCheck.p999));
      const decision=check=>check.confirmed ? 'User confirmed' :
         check.compact ? 'Plausible (compact highlights)' : 'Plausible';
      add('Starless stretch',decision(m.starlessCheck));
      if (m.starsCheck) add('Stars stretch',decision(m.starsCheck));
      const check=this.overlap;
      if (check) {
         add('Matching peaks in Starless',undefined,check.matched+' of '+check.tested);
         add('Input consistency',undefined,check.warning ? 'Possible duplicate stars' :
            check.tested<SCM_MIN_PEAKS ? 'Too few peaks to assess' : 'No strong overlap detected');
      }
      for (let i=0;i<3;++i) this.report.adjustColumnWidthToContents(i);
   }
   confirmStretch(message,stars,job) {
      const v=stars ? this.stars.currentView : this.base.currentView;
      const key=stars ? 'stars' : 'starless';
      // Recheck the stretch on every run. Only reuse a manual confirmation
      // for an automatic refresh of exactly the same input in this dialog.
      if (job) {
         const prior=this.confirmed[key];
         if (prior && prior.uid===v.uniqueId && prior.history===v.historyIndex &&
             prior.fingerprint===scmFingerprint(v)) return true;
         this.retryPreview=true;
         throw Error(message+' Click Refresh preview to confirm the stretch.');
      }
      delete this.confirmed[key];
      if (new MessageBox(message+
         '\n\nAn STF changes only the display. Have you permanently stretched this image?',
         SCM_TITLE,StdIcon.Warning,StdButton.No,StdButton.Yes).execute()!==StdButton.Yes) return false;
      this.confirmed[key]={uid:v.uniqueId,history:v.historyIndex,fingerprint:scmFingerprint(v)};
      return true;
   }
   switchReview() {
      if (this.running) return false;
      // Switching back before the first Screen build starts cancels that job.
      const back=!this.screenStars.checked && this.prepared;
      const screen=back || (this.review && (this.review.screen || this.review));
      if (!screen || !screen.key || screen.applied || (screen.optimized && !scmValid(screen.optimized))) return false;
      if (!back && (this.pending || !scmValid(screen.output) || !scmValid(screen.adjusted))) return false;
      const o=this.options();
      const measured=new Map;
      const key=scmReviewKey(this.base.currentView,back ? null : this.stars.currentView,o,measured);
      this.checkLayers(measured);
      if (screen.key!==key) return false;
      const blink=this.pending ? this.pending.blink : this.blinking;
      this.cancelRefresh();
      this.prepared=null;
      if (this.referenceBitmap) this.referenceBitmap.clear();
      this.referenceBitmap=null;
      this.setBlinking(false);
      this.releaseSplit();
      this.starlessPartner=SCM_BASE;
      // Only one completed review is retained, regardless of the switch count.
      // Keep Screen outputs inaccessible while showing its starless layers.
      this.review=back || this.screenStars.checked ? screen : {
         starlessOnly:true,screen,frames:screen.frames,stats:screen.starlessStats,
         optimized:screen.optimized,changes:screen.changes,skyMap:screen.skyMap
      };
      try {
         this.presentReview(o,null);
         if (blink && this.tabs.currentPageIndex===0) this.setBlinking(true);
         return true;
      } catch(e) {
         this.dispose(true,true);
         return false;
      }
   }
   presentReview(o,job) {
      const a=this.base.currentView, s=this.stars.currentView, starlessOnly=this.review.starlessOnly;
      const m=this.review.stats;
      if (!starlessOnly && o.auto) this.gain.setValue(m.gain);
      const indices=starlessOnly ? [SCM_BASE] : [0,1,2,SCM_BASE];
      if (this.review.optimized) indices.push(SCM_OPT,SCM_DIFF);
      if (this.review.changes && this.review.changes.sky) indices.push(SCM_PRE_SKY,SCM_SKY_DIFF);
      if (!starlessOnly) indices.push(SCM_RAW_STARS);
      this.setFrames(indices);
      const change=(x,y)=>scmPct(x)+' → '+scmPct(y);
      const results=[change(m.initial,m.reference),change(m.initialP90,m.finalP90),
         starlessOnly ? '—' : change(m.before,m.after),m.baseGain.toFixed(2)+'×',
         scmPct(!starlessOnly && o.auto ? m.target : null)];
      this.readings.forEach((l,i)=>{l.text=results[i];});
      this.statistics();
      let frame=starlessOnly ? (this.review.optimized ? SCM_OPT : SCM_BASE) : 0;
      if (job && scmSkyComparison(job.partner) && !indices.includes(job.partner)) {
         // The selected comparison disappeared. Do not silently resume
         // blinking all edits against the unmodified source.
         job.blink=false;
         this.split.checked=false;
         if (scmSkyComparison(job.frame) || job.frame===SCM_OPT)
            job.frame=this.review.optimized ? SCM_OPT : SCM_BASE;
      }
      if (job && indices.includes(job.frame)) {
         frame=job.frame;
         if (frame===SCM_BASE && !job.hadOptimized && this.review.optimized) frame=SCM_OPT;
         if (frame===SCM_DIFF || scmSkyComparison(frame)) this.starlessPartner=frame;
         else if (frame===SCM_OPT && indices.includes(job.partner)) this.starlessPartner=job.partner;
      }
      this.display(frame,!!job);
      if (starlessOnly)
         this.status.text=this.maskNotice+(this.review.optimized ? 'Use Play or Step to compare starless images. ' :
            'Starless measurements are ready. ')+(scmRGB(s) ? 'Turn on Screen stars to preview the composite.' :
            'Select a stars image and turn on Screen stars to preview the composite.');
      else {
         this.review.hasProfile=!!(a.window.iccProfile.length || s.window.iccProfile.length);
         this.updateDestination();
      }
   }
   restoreGoal(job) {
      const current=this.goalReview, owner=current.screen || current;
      if (!owner.key || !owner.fit || owner.applied || current.starlessOnly!==job.starlessOnly ||
          !scmValid(owner.optimized) || (!owner.starlessOnly && (!scmValid(owner.output) || !scmValid(owner.adjusted))))
         return false;
      const a=this.base.currentView,s=owner.starlessOnly ? null : this.stars.currentView,o=this.options();
      // Check the pixels once, including a borrowed Screen's stars layer.
      const measured=new Map;
      if (!o.optimize || scmGoalGain(owner.fit,o.goal,()=>{},o.maxGain)!==owner.stats.baseGain ||
          owner.key!==scmReviewKey(a,s,{...o,goal:owner.stats.goal,maxGain:owner.stats.maxGain},measured))
         return false;
      const key=scmReviewKey(a,s,o,measured);
      if (!key) return false;
      this.checkLayers(measured);
      this.cancelRefresh();
      this.goalReview=null;
      owner.key=key;
      for (const stats of [owner.stats,owner.starlessStats])
         if (stats) { stats.goal=o.goal; stats.maxGain=o.maxGain; }
      this.review=current;
      this.presentReview(o,job);
      if (job.blink && this.tabs.currentPageIndex===0) this.setBlinking(true);
      return true;
   }
   build(starlessOnly=false,job=null) {
      if (this.running) return;
      if (job && this.goalReview && this.restoreGoal(job)) return;
      const prior=this.prepared;
      this.prepared=null;
      this.dispose(true,true);
      if (!job) {
         this.screenStars.checked=!starlessOnly;
         this.tabs.currentPageIndex=0;
      }
      this.retryPreview=false;
      this.running=true; this.stopping=false; this.sync();
      const abort=console.abortEnabled;
      try {
         console.abortEnabled=true;
         const o=this.options();
         const a=this.base.currentView,s=this.stars.currentView;
         const started=Date.now();
         this.busy.text='◐';
         const progress=message=>{
            const elapsed=Date.now()-started;
            if (elapsed>=1000) this.busy.text='◐◓◑◒'[Math.floor(elapsed/160)%4]+' '+Math.floor(elapsed/1000)+' s';
            if (message) this.status.text=message+'…';
            CoreApplication.processEvents();
            if (this.stopping || console.abortRequested) throw new Error('Stopped. Neither input was changed.');
         };
         const confirm=(message,stars)=>this.confirmStretch(message,stars,job);
         const measured=new Map;
         this.review=scmBuild(a,s,o,progress,starlessOnly,confirm,this.cache,prior,measured);
         this.review.key=scmReviewKey(a,starlessOnly ? null : s,o,measured);
         this.checkLayers(measured);
         this.presentReview(o,job);
      } catch(e) {
         this.retryPreview=true;
         this.dispose(); this.status.text=e.message || String(e);
         console.warningln(SCM_TITLE+' — '+this.status.text);
      } finally {
         scmDispose(prior);
         this.busy.text='';
         console.abortEnabled=abort; this.running=false; this.sync();
         if (this.retryPreview && this.visible && !this.stopping) this.showReference();
         if (job && job.blink && this.review && this.tabs.currentPageIndex===0) this.setBlinking(true);
      }
   }
   chooseOutput() {
      const dialog=new SCMOutputDialog(this);
      const accepted=dialog.execute();
      if (dialog.renderError) throw dialog.renderError;
      return accepted ? dialog.selection : null;
   }
   acceptResult() {
      const review=this.review;
      if (this.running || !this.screenStars.checked || !review || !review.output || review.applied) return;
      const resume=this.blinking;
      this.setBlinking(false);
      this.create.enabled=false;
      try {
         const options=this.chooseOutput();
         if (this.review!==review) return;
         if (!options) {
            this.renderDestination(this.destination.inPlace);
            this.sync();
            if (resume) this.setBlinking(true);
            return;
         }
         this.renderDestination(options.inPlace);
         const selected=[this.base.currentView,this.stars.currentView,this.maskList.currentView];
         if (options.inPlace) scmApply(review,...selected);
         scmShow(review,options.keep,options.keepBase,selected);
         this.ok();
      } catch(e) {
         this.invalidate(true,false,false);
         this.status.text=(review.applied ? 'Screen applied. ' : '')+(e.message || String(e));
         console.warningln(SCM_TITLE+' — '+this.status.text);
      }
   }
}

#ifndef SCM_LIBRARY
function scmMain() {
   CoreApplication.ensureMinimumVersion(1,9,6);
   scmCheck(typeof LocalContrastTransformation==='function','Stellar Color Match requires PixInsight 1.9.6 build 1727 or later.');
   if (Parameters.isViewTarget) throw new Error('Run '+SCM_TITLE+' globally to select both images.');
   const d=new SCMDialog(scmReadInstance());
   try { d.execute(); }
   finally { d.dispose(); }
}
scmMain();
#endif
