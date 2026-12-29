#engine v8
#include <pjsr/controls/ImageView.js>
#include "lib/TGFileProtection.js"
#ifndef LDM_LIBRARY
#feature-id LRGBDeconvolutionMatch : TG Scripts > LRGB Deconvolution Match
#feature-info Prepare registered linear Luminance and RGB images for LRGB composition, including data from different telescope setups and original pixel scales. Select stars in the FWHM plot and compare their widths and halos in blink or split previews.
#endif

/* LRGB Deconvolution Match 1.20.1 -- PixInsight 1.9.5+, V8.
 * Helps prepare linear Luminance and RGB images for LRGB composition when
 * acquired with different telescope setups, potentially at different original
 * pixel scales. Inputs must already be registered to a common pixel grid.
 * Original implementation, 2026. MIT license; see accompanying LICENSE.
 * Preview interaction and automatic PSF sampling adapted from Linear Master Blend.
 * Copyright (c) 2026 SNR Weighted Masters contributors; MIT license.
 * Only BlurXTerminator changes output pixels. No stretch, normalization,
 * convolution, resampling, or LRGB combination is applied to output images.
 * Every trial starts from a pristine snapshot. BXT is never applied repeatedly
 * to the same trial. FWHM measurements use fixed source positions and one PSF
 * model family per star, with fit rejection and matched-star support checks.
 * Each RGB result supplies one linear luminance for widths, halos and previews.
 * The final comparison reuses the PSF fits from the reference and selected trial.
 * Select a plotted measurement to inspect that star in the registered previews.
 * Save a Markdown report or a PixInsight library with the setup and report.
 * Halo optimization compares background-subtracted, flux-normalized annular
 * pixel profiles at fixed radii. Calibration starts at the reference halo
 * within the selected bounds. If too few stars survive, try another halo
 * before reducing sharpening. Later halo trials preserve the FWHM match.
 * The progress indicator counts new BlurXTerminator runs in each stage.
 * Reviewed results can be created as new windows or applied to both input
 * images with Undo support. Applying results does not save files to disk.
 */
const LDM_VERSION = '1.20.1';
const LDM_SCRIPT_FILE = #__FILE__;
const LDM_DEFAULT_STARS = 0.5;
// Supported by the installed BlurXTerminator parameter interface.
const LDM_MAX_STARS = 0.7;
const LDM_MIN_HALO = -0.5;
const LDM_MAX_HALO = 0.5;
const LDM_MIN_STARS = 20;
const LDM_MIN_FWHM = 1.6;
const LDM_MEDIAN_MISMATCH = 0.05;
const LDM_TAIL_MISMATCH = 0.10; // P90 and supported field-region medians.
const LDM_MAX_TRIALS = 10;
const LDM_MAX_SHARPEN_TRIALS = 6;
const LDM_HALO_BINS = 6;
const LDM_HALO_MEDIAN = 0.10;
const LDM_HALO_TAIL = 0.25;
const LDM_HALO_MIN_STARS = 20;

function ldmExists(v) { return v != null && !v.isNull; }
function ldmUnique(base) {
   let id = base, n = 1;
   while (ldmExists(View.viewById(id))) id = base + '_' + n++;
   return id;
}
function ldmClose(w) { if (w && !w.isNull) w.forceClose(); }
function ldmAbort() {
   CoreApplication.processEvents();
   if (console.abortRequested) throw new Error('Operation aborted.');
}
function ldmMedian(a) {
   if (!a.length) return NaN;
   let s = a.slice().sort((a,b) => a-b), n = s.length;
   return n % 2 ? s[(n-1)/2] : (s[n/2-1]+s[n/2])/2;
}
function ldmQuantile(a, q) {
   if (!a.length) return NaN;
   let s = a.slice().sort((a,b) => a-b);
   return s[Math.min(s.length-1, Math.floor(q*(s.length-1)))];
}
function ldmDefaults() {
   let p=ldmBXTDefaults();
   return { l:'', rgb:'',
      reference:'auto', referenceStars:LDM_DEFAULT_STARS, referenceHalo:0,
      nonstellar:p.sharpen_nonstellar, haloMin:LDM_MIN_HALO, haloMax:LDM_MAX_HALO,
      autoDisplay:true, normalizeDisplay:true, referenceDisplay:true };
}

function ldmCopy(view, name) {
   let im = view.image;
   let w = new ImageWindow(im.width, im.height, im.numberOfNominalChannels,
      im.bitsPerSample, true, im.isColor, ldmUnique(name));
   try {
      w.mainView.beginProcess(UndoFlag.NoSwapFile);
      try { w.mainView.image.assign(im, new Rect(0,0,im.width,im.height), 0, im.numberOfNominalChannels-1); }
      finally { w.mainView.endProcess(); }
      w.mainView.image.resetSelections();
      w.rgbWorkingSpace = view.window.rgbWorkingSpace;
      w.keywords = view.window.keywords;
      w.copyAstrometricSolution(view.window);
      // Do not copy cached image statistics, source masks, previews, or STF.
      return w;
   } catch (e) { ldmClose(w); throw e; }
}

function ldmInputState(view) {
   let im=view.image;
   // Retain the actual view, never resolve a replacement target by its name.
   return {view:view,history:view.historyIndex,width:im.width,height:im.height,
      channels:im.numberOfChannels,bits:im.bitsPerSample};
}

function ldmApplyResults(inputs, outputs) {
   let states=inputs.map((s,i)=>({source:s,view:s.view,output:outputs[i],
      begun:false,committed:false,mask:null}));
   // Validate both targets before changing either image.
   for(let s of states) {
      let v=s.view,b=s.source;
      if(!ldmExists(v) || !v.isMainView)
         throw new Error('An original input image is closed. Select the inputs and calculate again.');
      let im=v.image,out=s.output;
      if(v.historyIndex!==b.history || im.width!==b.width || im.height!==b.height ||
         im.numberOfChannels!==b.channels || im.bitsPerSample!==b.bits || !im.isReal || im.isComplex)
         throw new Error('Input '+v.id+' has changed. Calculate again before applying results.');
      if(!out || out.width!==im.width || out.height!==im.height ||
         out.numberOfChannels!==im.numberOfChannels || out.bitsPerSample!==im.bitsPerSample ||
         out.isColor!==im.isColor || !out.isReal || out.isComplex)
         throw new Error('Result geometry or sample format differs from input '+v.id+'.');
   }
   let abort=console.abortEnabled;console.abortEnabled=false;
   try {
      // Reserve undo state for both images before assigning either result.
      for(let s of states) {
         s.mask=s.view.window.maskEnabled;s.view.window.maskEnabled=false;
         s.view.beginProcess(UndoFlag.PixelData);s.begun=true;
      }
      for(let s of states) {
         let im=s.view.image,out=s.output;im.pushSelections();
         try {
            im.resetSelections();
            im.assign(out,new Rect(0,0,out.width,out.height),0,out.numberOfNominalChannels-1);
         } finally {im.popSelections();}
      }
      for(let s of states) {s.view.endProcess();s.begun=false;s.committed=true;}
      return states.map(s=>s.view.id);
   } catch(e) {
      let errors=[];
      for(let s of states.slice().reverse()) {
         try {
            if(s.begun)s.view.cancelProcess();
            else if(s.committed)s.view.historyIndex=s.source.history;
         }catch(rollback){errors.push(s.view.id+': '+(rollback.message || String(rollback)));}
      }
      throw new Error((e.message || String(e))+(errors.length?
         ' Could not restore all inputs: '+errors.join('; ')+'. Inspect both images and their Undo history.':''));
   } finally {
      for(let s of states)if(s.mask!==null)s.view.window.maskEnabled=s.mask;
      console.abortEnabled=abort;
   }
}

function ldmValidate(l, rgb, o) {
   if (!ldmExists(l) || !ldmExists(rgb) || !l.isMainView || !rgb.isMainView)
      throw new Error('Select open main images for L and RGB.');
   if (l.id === rgb.id || l.image.isColor || l.image.numberOfNominalChannels !== 1 ||
       !rgb.image.isColor || rgb.image.numberOfNominalChannels !== 3)
      throw new Error('L must be grayscale and RGB must be a three-channel color image.');
   if (l.image.width !== rgb.image.width || l.image.height !== rgb.image.height)
      throw new Error('Register and crop both images to identical dimensions first.');
   for (let v of [l,rgb]) {
      let im = v.image;
      if (!im.isReal || im.isComplex || im.numberOfChannels !== im.numberOfNominalChannels)
         throw new Error('Use real floating-point images without alpha channels.');
      if (im.width < 64 || im.height < 64) throw new Error('Images must be at least 64 x 64 pixels.');
   }
   if (!['auto','l','rgb'].includes(o.reference) ||
       !Number.isFinite(o.referenceStars) || o.referenceStars < 0 || o.referenceStars > LDM_MAX_STARS ||
       !Number.isFinite(o.referenceHalo) || o.referenceHalo < LDM_MIN_HALO || o.referenceHalo > LDM_MAX_HALO ||
       !Number.isFinite(o.nonstellar) || o.nonstellar < 0 || o.nonstellar > 1 ||
       !Number.isFinite(o.haloMin) || !Number.isFinite(o.haloMax) ||
       o.haloMin < LDM_MIN_HALO || o.haloMax > LDM_MAX_HALO || o.haloMin > o.haloMax)
      throw new Error('Invalid settings. Reset the settings and try again.');
}

function ldmReference(o, initial) {
   return o.reference==='auto' ? (initial.l<=initial.rgb?'l':'rgb') : o.reference;
}

/** No gamma or CIE L* conversion: a linear weighted sum of linear RGB samples.
 * RGB working-space Y coefficients are normalized and kept fixed for all runs.
 * Image operations take place only on detached analysis buffers.
 */
function ldmLuminance(im, weights) {
   let y = new Image, t = new Image;
   try {
      let rect = new Rect(0,0,im.width,im.height);
      y.assign(im, rect, 0, 0); y.apply(weights[0], ImageOp.Mul);
      for (let c=1;c<3;++c) {
         t.assign(im, rect, c, c); t.apply(weights[c], ImageOp.Mul);
         y.apply(t, ImageOp.Add);
      }
      return y;
   } catch (e) { y.free(); throw e; }
   finally { t.free(); }
}

function ldmBXTDefaults() {
   if (typeof BlurXTerminator === 'undefined')
      throw new Error('BlurXTerminator is not available in this PixInsight session.\n\n'+
         'Install or enable the RC Astro module for this PixInsight version. Open BlurXTerminator to check its license and AI model, then run this script again. Restart PixInsight if requested during installation.');
   let p = new BlurXTerminator;
   for (let key of ['sharpen_stars','adjust_star_halos','sharpen_nonstellar'])
      if (!Number.isFinite(p[key]))
         throw new Error('This BlurXTerminator version does not expose the required parameter: ' + key);
   if(typeof p.auto_nonstellar_psf!=='boolean')
      throw new Error('This BlurXTerminator version does not expose Automatic PSF.');
   if(typeof p.correct_only!=='boolean')
      throw new Error('This BlurXTerminator version does not expose Correct Only.');
   return p;
}
function ldmBXT(strength, halo, nonstellar) {
   let p=ldmBXTDefaults();
   p.sharpen_stars=strength;
   p.adjust_star_halos=halo;
   p.sharpen_nonstellar=nonstellar;
   p.auto_nonstellar_psf=true;
   // Correct Only suppresses sharpening even when its numeric values are set.
   p.correct_only=false;
   // Remaining settings retain the installed process's defaults.
   return p;
}

// Empirical calibration of fractional width reduction, not a BXT transfer
// function. Retain the raw estimate separately from the supported setting.
function ldmEstimateStars(before,after,other,referenceStars){
   let result={valid:false,before:before,after:after,other:other,referenceStars:referenceStars};
   if(![before,after,other,referenceStars].every(Number.isFinite) || Math.min(before,after,other)<=0)
      return {...result,reason:'The FWHM measurements must be finite and positive.'};
   if(referenceStars<=0)return {...result,reason:'Reference Sharpen Stars must be greater than zero to calibrate the estimate.'};
   let reduction=1-after/before,desired=1-after/other;
   if(reduction<=1e-6)return {...result,reason:'The reference did not show a measurable FWHM reduction. Revise the reference settings.'};
   if(desired<0)return {...result,reason:'The other image is already narrower than the reference result. This estimate would require negative sharpening; choose a sharper reference result.'};
   let value=referenceStars*desired/reduction;
   if(!Number.isFinite(value))return {...result,reason:'The reference calibration produced a nonfinite Sharpen Stars estimate.'};
   return {...result,valid:true,value:value,appliedValue:Math.min(value,LDM_MAX_STARS),
      limited:value>LDM_MAX_STARS,reduction:reduction,desired:desired};
}

function ldmEstimateText(estimate){
   if(!estimate.valid)return estimate.reason;
   return estimate.value.toFixed(6)+'; initial setting '+estimate.appliedValue.toFixed(6)+
      (estimate.limited?' (limited to the BlurXTerminator maximum before measured refinement).':' (starting point for measured refinement).');
}

function ldmEstimatedBXT(estimate,halo,nonstellar){
   if(!estimate.valid)throw new Error('Cannot estimate Sharpen Stars: '+estimate.reason);
   let p;
   try{p=ldmBXT(estimate.appliedValue,halo,nonstellar);}
   catch(e){throw new Error('Estimated Sharpen Stars = '+estimate.value.toFixed(6)+'; selected setting = '+estimate.appliedValue.toFixed(6)+
      '. BlurXTerminator rejected the settings: '+(e.message || String(e))+
      ' No other-image BXT run was performed; the reference preview remains available.');}
   if(Math.abs(p.sharpen_stars-estimate.appliedValue)>1e-6*Math.max(1,Math.abs(estimate.appliedValue)))
      throw new Error('BlurXTerminator changed the selected Sharpen Stars setting from '+estimate.appliedValue+' to '+p.sharpen_stars+
         '. The script will not silently substitute a different value. The reference preview remains available.');
   return p;
}

/** Automatic full-resolution sampling and joint PSF selection follow
 * Linear Master Blend. Each accepted pair keeps its aperture and model family
 * for all later measurements. RGB is measured as working-space linear Y.
 */
function ldmCombinedFWHM(fx,fy) {
   return Number.isFinite(fx) && Number.isFinite(fy) && fx>0 && fy>0 ? Math.sqrt(fx*fy) : NaN;
}
function ldmPSFTiles(width,height) {
   let nx=Math.min(3,Math.max(1,Math.floor(width/384)));
   let ny=Math.min(3,Math.max(1,Math.floor(height/384))),tiles=[];
   for(let iy=0;iy<ny;++iy)for(let ix=0;ix<nx;++ix){
      let w=Math.min(768,Math.floor(width/nx)),h=Math.min(768,Math.floor(height/ny));
      let x=Math.round((ix+.5)*width/nx-w/2),y=Math.round((iy+.5)*height/ny-h/2);
      tiles.push(new Rect(x,y,x+w,y+h));
   }
   return tiles;
}
function ldmPSFPatch(image,rect,channel=0) {
   let patch=new Image;
   try {
      patch.assign(image,rect,channel,channel);
      patch.resetSelections();patch.rangeClippingEnabled=false;
      let row=new Float64Array(patch.width);
      for(let y=0;y<patch.height;++y){
         if((y&63)===0)ldmAbort();
         patch.getSamples(row,new Rect(0,y,patch.width,y+1),0);
         for(let value of row)if(!Number.isFinite(value))throw new Error('PSF region contains NaN or infinite samples.');
      }
      return patch;
   }catch(e){patch.free();throw e;}
}
function ldmFitPSF(image,x,y,rect,model) {
   let p=new PSF;
   p.fitSource(image,new Point(x,y),rect,model,false);
   if(!p.isValid || !(p.A>0) || !Number.isFinite(p.mad) || p.mad/p.A>.10)return null;
   if((p.x-x)**2+(p.y-y)**2>2.25)return null;
   // Native widths account for the fitted model and Moffat beta. X/Y are
   // the fitted major/minor axes, not fixed sensor coordinates.
   let fx=p.fwhmX,fy=p.fwhmY;
   if(!Number.isFinite(fx) || !Number.isFinite(fy) || fy<1 || fx<fy ||
      fx>.75*Math.min(rect.width,rect.height) || fy/fx<.5)return null;
   if(model===PSFunction.Moffat && (!(p.beta>1.05) || p.beta>9.95))return null;
   return {f:ldmCombinedFWHM(fx,fy),fx:fx,fy:fy,a:p.A,b:p.B,
      ecc:Math.sqrt(Math.max(0,1-(fy/fx)**2)),x:p.x,y:p.y,residual:p.mad/p.A};
}
function ldmPSFPairs(a,b,tile,cell) {
   let detector=new StarDetector;
   detector.sensitivity=.5;detector.upperLimit=.95;detector.allowClusteredSources=false;
   let sa=detector.stars(a),sb=detector.stars(b),pairs=[],candidates=[];
   let distance=(s,t)=>(s.pos.x-t.pos.x)**2+(s.pos.y-t.pos.y)**2;
   for(let s of sa){
      ldmAbort();let matches=sb.filter(t=>distance(s,t)<=4);
      if(matches.length!==1)continue;
      let t=matches[0];if(sa.filter(u=>distance(u,t)<=4).length!==1)continue;
      candidates.push({s:s,t:t,brightness:s.flux*t.flux,x:(s.pos.x+t.pos.x)/2,y:(s.pos.y+t.pos.y)/2});
   }
   candidates.sort((p,q)=>q.brightness-p.brightness || p.y-q.y || p.x-q.x);
   for(let candidate of candidates){
      if(pairs.length>=32)break;
      ldmAbort();let s=candidate.s,t=candidate.t;
      let radius=Math.max(8,Math.min(40,Math.ceil(1.5*Math.sqrt(Math.max(s.size,t.size)))));
      let cx=candidate.x,cy=candidate.y;
      let rect=new Rect(Math.floor(cx-radius),Math.floor(cy-radius),Math.ceil(cx+radius+1),Math.ceil(cy+radius+1));
      if(rect.x0<0 || rect.y0<0 || rect.x1>a.width || rect.y1>a.height)continue;
      if(sa.some(u=>u!==s && distance(s,u)<4*radius*radius) ||
         sb.some(u=>u!==t && distance(t,u)<4*radius*radius))continue;
      if(a.maximum(rect,0,0)>=.95 || b.maximum(rect,0,0)>=.95)continue;
      let best=null;
      for(let model of [PSFunction.Moffat,PSFunction.Gaussian]){
         let pa=ldmFitPSF(a,s.pos.x,s.pos.y,rect,model),pb=ldmFitPSF(b,t.pos.x,t.pos.y,rect,model);
         if(!pa || !pb || (pa.x-pb.x)**2+(pa.y-pb.y)**2>2.25)continue;
         let residual=pa.residual+pb.residual;
         if(!best || residual<best.residual)best={a:pa,b:pb,residual:residual,model:model};
      }
      if(best){
         best.sample={tile:tile,cell:cell,x:cx,y:cy,rect:[rect.x0,rect.y0,rect.x1,rect.y1],model:best.model};
         pairs.push(best);
      }
   }
   return pairs;
}
function ldmConsistentPairs(pairs) {
   if(!pairs.length)return [];
   let dimensions=[p=>Math.log(p.a.f),p=>Math.log(p.b.f),p=>Math.log(p.b.f/p.a.f)];
   let bounds=dimensions.map(fn=>{
      let v=pairs.map(fn),m=ldmMedian(v),mad=1.4826*ldmMedian(v.map(x=>Math.abs(x-m)));
      return {m:m,d:Math.max(.03,3.5*mad)};
   });
   return pairs.filter(p=>dimensions.every((fn,i)=>Math.abs(fn(p)-bounds[i].m)<=bounds[i].d));
}
function ldmMeasureSources(l,y,onRegion) {
   let tiles=ldmPSFTiles(l.width,l.height),pairs=[];
   for(let i=0;i<tiles.length;++i){
      if(onRegion)onRegion(i+1,tiles.length);
      ldmAbort();console.writeln('Measuring PSF region '+(i+1)+'/'+tiles.length+'...');
      let a=null,b=null,r=tiles[i];
      let cell=Math.min(2,Math.floor(3*(r.x0+r.x1)/2/l.width))+
         3*Math.min(2,Math.floor(3*(r.y0+r.y1)/2/l.height));
      try{a=ldmPSFPatch(l,r);b=ldmPSFPatch(y,r);pairs.push(...ldmPSFPairs(a,b,i,cell));}
      finally{if(a)a.free();if(b)b.free();}
   }
   let accepted=ldmConsistentPairs(pairs);
   return {tiles:tiles.length,detected:pairs.length,stars:accepted.map(p=>p.sample),
      l:accepted.map(p=>p.a),rgb:accepted.map(p=>p.b)};
}
/** Never redetect stars, reselect models, or clip the output population in
 * response to a trial. Null entries preserve the identity of failed fits.
 */
function ldmMeasure(im,stars,o,channel=0) {
   let results=new Array(stars.length).fill(null),tiles=ldmPSFTiles(im.width,im.height);
   for(let tile=0;tile<tiles.length;++tile){
      let indices=stars.map((s,i)=>i).filter(i=>stars[i].tile===tile);
      if(!indices.length)continue;
      let patch=null;
      try{
         patch=ldmPSFPatch(im,tiles[tile],channel);
         for(let i of indices){ldmAbort();let s=stars[i];results[i]=ldmFitPSF(patch,s.x,s.y,new Rect(...s.rect),s.model);}
      }finally{if(patch)patch.free();}
   }
   return results;
}

function ldmRequiredWidths(total){return Math.max(LDM_MIN_STARS,Math.ceil(total*.8));}
/** All statistics are paired: same source index on both sides. */
function ldmCompare(l, r, stars) {
   let ratios=[], absolute=[], lf=[], rf=[], cells=Array.from({length:9},()=>[]);
   for (let i=0;i<stars.length;++i) if (l[i] && r[i]) {
      let d=2*(l[i].f-r[i].f)/(l[i].f+r[i].f);
      ratios.push(d); absolute.push(Math.abs(d)); lf.push(l[i].f); rf.push(r[i].f);
      cells[stars[i].cell].push(Math.abs(d));
   }
   let enough=ratios.length>=ldmRequiredWidths(stars.length);
   let med=ldmMedian(absolute), p90=ldmQuantile(absolute,0.9);
   let regions=cells.map(c=>({n:c.length,error:ldmMedian(c)}));
   let regionOK=regions.every(c=>c.n<5 || c.error<=LDM_TAIL_MISMATCH);
   let fl=ldmMedian(lf), fr=ldmMedian(rf);
   let sampled=fl>=LDM_MIN_FWHM && fr>=LDM_MIN_FWHM;
   return { n:ratios.length, total:stars.length, enough:enough, median:med,
      p90:p90, signed:ldmMedian(ratios), l:fl, rgb:fr, regions:regions,
      sampled:sampled, pass:enough && sampled && med<=LDM_MEDIAN_MISMATCH && p90<=LDM_TAIL_MISMATCH && regionOK };
}

/** Direct pixel profiles, independent of the analytic PSF model. Geometry is
 * frozen from the reference and the original isolated-star fitting aperture.
 * Radii are pixels, never scaled to a trial's FWHM. The background annulus is
 * outside the flux aperture; signed samples preserve evidence of dark rings.
 */
function ldmHaloGeometry(star,reference) {
   let r=star.rect;
   let outer=Math.min(star.x-r[0],r[2]-1-star.x,star.y-r[1],r[3]-1-star.y)-1.5;
   let aperture=.70*outer,inner=Math.max(2,reference.f);
   if(aperture<2.5*reference.f || aperture-inner<LDM_HALO_BINS)return null;
   return {inner:inner,aperture:aperture,backgroundInner:.82*outer,outer:outer,bins:LDM_HALO_BINS};
}
function ldmPixelProfile(samples,width,height,cx,cy,g) {
   let sky=[],peak=-Infinity;
   for(let y=0;y<height;++y)for(let x=0;x<width;++x){
      let v=samples[y*width+x],r=Math.hypot(x-cx,y-cy);
      if(!Number.isFinite(v))return null;
      if(r<=g.aperture)peak=Math.max(peak,v);
      if(r>=g.backgroundInner && r<=g.outer)sky.push(v);
   }
   if(sky.length<30 || peak>=.95)return null;
   let background=ldmMedian(sky),sigma=Math.max(1e-12,1.4826*ldmMedian(sky.map(v=>Math.abs(v-background))));
   let bgError=1.2533*sigma/Math.sqrt(sky.length);
   let sum=Array(g.bins).fill(0),area=sum.slice(),squares=sum.slice();
   let flux=0,fluxArea=0,fluxSquares=0;
   // Fractional pixel coverage reduces sensitivity to the subpixel centroid.
   for(let y=0;y<height;++y)for(let x=0;x<width;++x){
      let weights=Array(g.bins).fill(0),apertureWeight=0;
      for(let sy=0;sy<4;++sy)for(let sx=0;sx<4;++sx){
         let r=Math.hypot(x+(sx+.5)/4-.5-cx,y+(sy+.5)/4-.5-cy);
         if(r<g.aperture){
            apertureWeight+=1/16;
            if(r>=g.inner)weights[Math.min(g.bins-1,Math.floor((r-g.inner)/(g.aperture-g.inner)*g.bins))]+=1/16;
         }
      }
      let v=samples[y*width+x]-background;
      flux+=apertureWeight*v;fluxArea+=apertureWeight;fluxSquares+=apertureWeight*apertureWeight;
      for(let k=0;k<g.bins;++k){sum[k]+=weights[k]*v;area[k]+=weights[k];squares[k]+=weights[k]*weights[k];}
   }
   let fluxNoise=Math.hypot(sigma*Math.sqrt(fluxSquares),bgError*fluxArea);
   if(!(flux>50*fluxNoise) || area.some(n=>n<8))return null;
   let errors=area.map((n,k)=>Math.hypot(sigma*Math.sqrt(squares[k]),bgError*n));
   let wing=sum.reduce((a,b)=>a+b,0),wingNoise=Math.hypot(sigma*Math.sqrt(squares.reduce((a,b)=>a+b,0)),bgError*area.reduce((a,b)=>a+b,0));
   let negative=sum.map((v,k)=>v < -3*errors[k]);
   let dark=negative.some((v,k)=>k>0 && v && negative[k-1]) &&
      -sum.reduce((a,v)=>a+Math.min(0,v),0)>.003*flux;
   return {profile:sum.map(v=>v/flux),errors:errors.map(v=>v/flux),wing:wing/flux,
      wingNoise:wingNoise/flux,flux:flux,background:background,sigma:sigma,dark:dark,
      inner:g.inner,aperture:g.aperture};
}
function ldmHaloProfiles(im,stars,fits,geometry) {
   let tiles=ldmPSFTiles(im.width,im.height),profiles=new Array(stars.length).fill(null);
   for(let i=0;i<stars.length;++i){
      if(!geometry[i] || !fits[i])continue;
      ldmAbort();let s=stars[i],r=s.rect,t=tiles[s.tile],w=r[2]-r[0],h=r[3]-r[1];
      let pixels=new Float64Array(w*h);
      im.getSamples(pixels,new Rect(t.x0+r[0],t.y0+r[1],t.x0+r[2],t.y0+r[3]),0);
      profiles[i]=ldmPixelProfile(pixels,w,h,fits[i].x-r[0],fits[i].y-r[1],geometry[i]);
   }
   return profiles;
}
function ldmCompareHalos(reference,other) {
   let residuals=[],errors=[],ratios=[],dark=0,total=0;
   for(let i=0;i<reference.length;++i){
      let a=reference[i];if(!a)continue;++total;
      let b=other[i];
      if(!b){for(let k=0;k<LDM_HALO_BINS;++k)residuals.push(null);continue;}
      let norm=a.profile.reduce((s,v)=>s+Math.abs(v),0)+b.profile.reduce((s,v)=>s+Math.abs(v),0);
      let delta=a.profile.map((v,k)=>2*(b.profile[k]-v)/Math.max(1e-12,norm));
      errors.push(delta.reduce((s,v)=>s+Math.abs(v),0));ratios.push(b.wing/a.wing);
      residuals.push(...delta.map(v=>Math.sqrt(LDM_HALO_BINS)*v));
      if(b.dark)++dark;
   }
   let n=errors.length,enough=n>=LDM_HALO_MIN_STARS && n>=Math.ceil(total*.8);
   let median=ldmMedian(errors),p90=ldmQuantile(errors,.9);
   return {n:n,total:total,enough:enough,median:median,p90:p90,wingRatio:ldmMedian(ratios),dark:dark,
      residuals:residuals,pass:enough && dark===0 && median<=LDM_HALO_MEDIAN && p90<=LDM_HALO_TAIL};
}
function ldmHaloText(m) {
   return 'Halo profiles: '+m.n+'/'+m.total+' stars; mismatch '+(100*m.median).toFixed(1)+
      '% median / '+(100*m.p90).toFixed(1)+'% P90; wing flux ratio '+m.wingRatio.toFixed(3)+
      '; dark rings '+m.dark+'; '+(m.pass?'PASS':'REVIEW');
}

function ldmClamp(x,lo,hi){return Math.max(lo,Math.min(hi,x));}
function ldmUsable(t){return t && t.metric.enough && t.metric.sampled && (!t.haloMetric || t.haloMetric.enough) && Number.isFinite(t.cost);}
function ldmPrefer(a,b){
   if(!ldmUsable(a))return false;
   if(!ldmUsable(b))return true;
   if(a.metric.pass!==b.metric.pass)return a.metric.pass;
   if(a.haloMetric && b.haloMetric && (a.haloMetric.dark===0)!==(b.haloMetric.dark===0))return a.haloMetric.dark===0;
   return a.cost<b.cost;
}
// Retain the same measured stars. Losing difficult fits must not improve rank.
function ldmKeepsSupport(a,b){
   return !b || b.fits.every((f,i)=>!f || !!a.fits[i]) &&
      b.profiles.every((p,i)=>!p || !!a.profiles[i]);
}
function ldmSafeCandidate(t){return ldmUsable(t) && t.haloMetric.dark===0;}
function ldmPreferWidth(a,b){
   if(!ldmSafeCandidate(a))return false;
   if(!ldmSafeCandidate(b))return true;
   if(!ldmKeepsSupport(a,b))return false;
   let x=a.widthMetric,y=b.widthMetric;
   if(Math.abs(x.median-y.median)>1e-9)return x.median<y.median;
   if(Math.abs(x.p90-y.p90)>1e-9)return x.p90<y.p90;
   return a.cost<b.cost;
}
function ldmWidthPreserved(a,b){
   return ldmSafeCandidate(a) && ldmKeepsSupport(a,b) &&
      a.widthMetric.median<=b.widthMetric.median+1e-9 &&
      a.widthMetric.p90<=b.widthMetric.p90+1e-9;
}
function ldmStartingHalo(o){return ldmClamp(o.referenceHalo,o.haloMin,o.haloMax);}
// BXT returns single-precision settings. The initial halo trial must reuse
// the retained stellar result even if the readback rounded at the sixth digit.
function ldmSettingKey(value){return Math.abs(value)<.5e-6?'0.000000':Math.fround(value).toFixed(6);}
function ldmTrialKey(stars,halo){return ldmSettingKey(stars)+':'+ldmSettingKey(halo);}

/** Calibrate on the other image itself, starting at the bounded reference halo.
 * Signed residual is positive when the other image's stars are wider, for
 * either reference choice. An unsafe endpoint may bracket the root but is
 * never retained. Flat/unbracketed responses retain the best measured trial.
 */
function ldmSharpenNewton(start,evaluate,o,log=()=>{}){
   const startHalo=ldmStartingHalo(o),cache=new Map;
   let halo=startHalo,retryHalo=null,best=null;
   function run(s){
      s=ldmClamp(s,0,LDM_MAX_STARS);
      let key=ldmTrialKey(s,halo);if(cache.has(key))return cache.get(key);
      let t=evaluate(s,halo);cache.set(key,t);
      if(ldmPreferWidth(t,best))best=t;
      return t;
   }
   function done(reason){return {best,count:cache.size,reason,startHalo,retryHalo};}
   function measured(t){return t.widthMetric.enough && Number.isFinite(t.widthResidual);}
   function coverage(t){
      const m=t.widthMetric,h=t.haloMetric;
      return Math.min(m.n/m.total,h.n/h.total);
   }
   let first=run(start);
   // A poor fit can come from the halo setting itself. Test the same strength
   // one fifth of the interval toward the side with more room. Choose one
   // halo before forming any secant, including during safety recovery.
   if(!first.widthMetric.enough || !first.haloMetric.enough){
      const direction=o.haloMax-startHalo>=startHalo-o.haloMin?1:-1;
      const alternate=ldmClamp(startHalo+direction*.2*(o.haloMax-o.haloMin),o.haloMin,o.haloMax);
      if(ldmSettingKey(alternate)!==ldmSettingKey(startHalo)){
         retryHalo=halo=alternate;
         log('Too few paired widths or halo profiles. Retrying the same Sharpen Stars at Adjust Star Halos '+halo.toFixed(6)+'.');
         const retry=run(start);
         if(ldmSafeCandidate(retry) || (!retry.haloMetric.dark && coverage(retry)>coverage(first)))
            first=retry;
         else halo=startHalo;
      }
   }
   // A centered residual cannot certify a rejected image. Back off sharpening
   // to find an admissible starting point before using its FWHM response.
   // Reserve the last recovery trial for zero so this stays within the budget.
   while(!ldmSafeCandidate(first) && first.strength>0 && cache.size<LDM_MAX_SHARPEN_TRIALS){
      let strength=cache.size===LDM_MAX_SHARPEN_TRIALS-1?0:first.strength*.8;
      let count=cache.size;first=run(strength);
      if(cache.size===count)break;
   }
   if(!ldmSafeCandidate(first))return done('No admissible stellar starting trial within the supported range and trial budget');
   if(!measured(first))return done('Insufficient paired widths for stellar calibration');
   if(first===best && first.metric.pass)return done('Measured stellar widths and halo profiles meet their criteria');
   if(first===best && Math.abs(first.widthResidual)<.005)return done('Admissible starting setting centers the paired FWHM residual');
   if(cache.size>=LDM_MAX_SHARPEN_TRIALS)return done('Stellar calibration trial budget reached after safety recovery');
   let edge=first.widthResidual>0?LDM_MAX_STARS:0;
   if(Math.abs(edge-first.strength)<1e-6)return done('Sharpen Stars is at its supported boundary');
   let second=run(edge);
   // A distant endpoint can destroy the PSF fits. Approach the supported
   // starting point from that side until a usable width is available.
   while(!measured(second) && cache.size<LDM_MAX_SHARPEN_TRIALS && Math.abs(first.strength-second.strength)>=.005){
      const count=cache.size;
      second=run((first.strength+second.strength)/2);
      if(cache.size===count)break;
   }
   if(!measured(second))return done('Endpoint has insufficient paired widths; retained the best supported result');
   if(second===best && second.metric.pass)return done('Measured stellar widths and halo profiles meet their criteria');
   if(second===best && Math.abs(second.widthResidual)<.005)return done('Admissible endpoint centers the paired FWHM residual');
   if(first.widthResidual*second.widthResidual>=0)return done('Target is not bracketed within the supported Sharpen Stars range');
   let lo=first.strength<second.strength?first:second,hi=lo===first?second:first;
   while(cache.size<LDM_MAX_SHARPEN_TRIALS){
      if(hi.strength-lo.strength<.005)return done('Stellar calibration bracket converged');
      let s=lo.strength-lo.widthResidual*(hi.strength-lo.strength)/(hi.widthResidual-lo.widthResidual);
      // Keep the secant step inside the bracket; avoid duplicate endpoint runs.
      s=ldmClamp(s,lo.strength+.002,hi.strength-.002);
      if(!Number.isFinite(s))return done('Stellar response is flat');
      let count=cache.size,t=run(s);
      if(cache.size===count)return done('No new stellar calibration step');
      if(!measured(t))return done('Stellar trial lost measurement support');
      if(t===best && t.metric.pass)return done('Measured stellar widths and halo profiles meet their criteria');
      if(t===best && Math.abs(t.widthResidual)<.005)return done('Paired FWHM residual centered by admissible measured stellar calibration');
      if(t.widthResidual*lo.widthResidual>0)lo=t;else hi=t;
   }
   return done('Stellar calibration trial budget reached');
}
// Width residuals are retained for diagnostic tests, not for halo optimization.
function ldmResiduals(reference,fits){
   return reference.map((r,i)=>r && fits[i]?Math.log(fits[i].f/r.f):null);
}
function ldmCost(residuals){
   let huber=0.10;
   return residuals.reduce((sum,r)=>{
      // Symmetric profile residuals are bounded by 2*sqrt(6), hence Huber
      // loss < 0.49. Missing profiles cannot improve the objective.
      if(r===null)return sum+1;
      let v=Math.abs(r);
      return sum+(v<=huber?0.5*v*v:huber*(v-0.5*huber));
   },0)/Math.max(1,residuals.length);
}

/** One-parameter damped Gauss-Newton with secant derivative updates.
 * Sharpen Stars is fixed by measurement before entering the search.
 * Every halo trial starts from the original image; no final repeat is needed.
 * The caller supplies its retention decision for successful termination. An
 * exploratory trial can guide the derivative without qualifying as an output.
 */
function ldmHaloNewton(o,startHalo,evaluate,log=()=>{},isRetained=t=>ldmSafeCandidate(t)){
   let span=o.haloMax-o.haloMin,cache=new Map,best=null;
   function run(x){
      x=span>0?ldmClamp(x,0,1):0;
      const setting=ldmClamp(o.haloMin+x*span,o.haloMin,o.haloMax);
      let key=ldmSettingKey(setting);
      if(cache.has(key))return cache.get(key);
      if(cache.size>=LDM_MAX_TRIALS)return null;
      let t=evaluate(setting);
      t.x=x;t.cost=ldmCost(t.residuals);cache.set(key,t);
      if(ldmPrefer(t,best))best=t;
      return t;
   }
   let x0=span>0?ldmClamp((startHalo-o.haloMin)/span,0,1):0;
   let current=run(x0),base=current;
   function result(reason){return {best:best,count:cache.size,reason:reason};}
   if(current.metric.pass && isRetained(current))return result('Calibration meets the halo and luminance FWHM criteria');
   if(span===0)return result('The halo setting is fixed');
   // Begin toward smaller wings if they are too strong, within the bounds.
   let delta=base.haloMetric.wingRatio>1?-.1:.1;
   if(x0+delta<0 || x0+delta>1)delta=-delta;
   let probe=run(x0+delta);
   if(probe===base)return result('No distinct halo probe within numerical precision');
   let J=base.residuals.map((r,i)=>r!==null && probe.residuals[i]!==null?(probe.residuals[i]-r)/delta:null);
   if(probe.metric.pass && isRetained(probe))return result('Retained halo derivative probe meets the profile and FWHM criteria');
   if(!best)return result('No usable starting or halo derivative-probe result');
   let damping=1e-3,trust=0.5,rejected=0;
   function updateDerivative(from,to){
      let dx=to.x-from.x;
      if(Math.abs(dx)<1e-8)return;
      for(let i=0;i<J.length;++i)
         J[i]=from.residuals[i]!==null && to.residuals[i]!==null?(to.residuals[i]-from.residuals[i])/dx:null;
   }
   if(best!==current){updateDerivative(current,best);current=best;}
   while(cache.size<LDM_MAX_TRIALS){
      let curvature=0,gradient=0,n=0;
      for(let i=0;i<J.length;++i){
         let r=current.residuals[i],j=J[i];
         if(r===null || !Number.isFinite(j))continue;
         let w=Math.min(1,0.1/Math.max(Math.abs(r),1e-12));
         curvature+=w*j*j;gradient+=w*j*r;++n;
      }
      if(n<Math.max(LDM_MIN_STARS,Math.ceil(J.length*.8)))return result('Too few common fits for a reliable halo derivative');
      if(curvature<1e-16)return result('Outer-profile response to the halo setting is flat');
      let lambda=damping*Math.max(curvature,1e-12)+1e-12;
      let step=ldmClamp(-gradient/(curvature+lambda),Math.max(-trust,-current.x),Math.min(trust,1-current.x));
      if(Math.abs(step)<0.002)return result('Halo Newton step converged or reached a search bound');
      let previousCount=cache.size,trial=run(current.x+step);
      if(!trial || cache.size===previousCount)return result('No new halo step within numerical precision');
      updateDerivative(current,trial);
      if(trial.metric.pass && isRetained(trial))return result('Profile and FWHM criteria reached by retained halo adjustment');
      if(ldmUsable(trial) && trial.cost<current.cost){
         log('Halo Newton accepted step; robust loss '+current.cost.toExponential(3)+' -> '+trial.cost.toExponential(3)+'.');
         let relative=(current.cost-trial.cost)/Math.max(current.cost,1e-12);
         current=trial;rejected=0;damping=Math.max(1e-6,damping*.3);trust=Math.min(.5,trust*1.4);
         if(relative<1e-4)return result('Outer-profile mismatch has converged');
      }else{
         log('Halo Newton step rejected; retaining the best image and reducing the next step.');
         damping=Math.min(1e6,damping*10);trust*=.5;
         if(++rejected>=3)return result('No improvement after three safeguarded halo steps');
      }
   }
   return result('Halo trial budget reached');
}


class LDMAnalysis {
   constructor(l,rgb,o,status,referenceOnly=false) {
      this.owned=[]; this.o=o; this.report=[]; this.outputs=null; this.status=status;
      this.appliedToInputs=false;
      this.bxtRuns=0;this.bestOther=null;this.referenceBefore=null;this.referenceOutput=null;
      this.sourceY=null;this.resultY=null;
      this.trialCache=new Map;this.searchPhase='sharpen';
      try {
         ldmValidate(l,rgb,o); ldmBXT(0,ldmStartingHalo(o),o.nonstellar); // Fail before allocating on missing BXT.
         status('Preparing the registered images...','stars');
         this.sourceL=l.id; this.sourceRGB=rgb.id;
         this.inputStates=[ldmInputState(l),ldmInputState(rgb)];
         this.l=ldmCopy(l,'LDM_source_L'); this.owned.push(this.l);
         this.rgb=ldmCopy(rgb,'LDM_source_RGB'); this.owned.push(this.rgb);
         let weights=Array.from(rgb.window.rgbWorkingSpace.Y), sum=weights.reduce((a,b)=>a+b,0);
         if (!(sum>0) || weights.some(x=>!Number.isFinite(x) || x<0)) throw new Error('Invalid RGB luminance coefficients.');
         this.weights=weights.map(x=>x/sum);
         status('Extracting linear RGB luminance...','stars');
         this.sourceY=ldmLuminance(this.rgb.mainView.image,this.weights);
         const source=ldmMeasureSources(this.l.mainView.image,this.sourceY,
            (i,n)=>status('Fitting common stars · Region '+i+' of '+n,'stars'));
         let stars=source.stars,lf=source.l,rf=source.rgb,channels=[];
         for(let c=0;c<3;++c){
            status('Checking initial star widths · '+['Red','Green','Blue'][c]+' channel','stars');
            channels.push(ldmMeasure(this.rgb.mainView.image,stars,o,c));
         }
         this.log('Automatic PSF sampling: '+source.tiles+' regions; '+source.detected+
            ' fitted pairs; '+stars.length+' after source outlier rejection.');

         this.stars=stars.filter((s,i)=>lf[i] && rf[i] && channels.every(c=>c[i]));
         if (this.stars.length<LDM_MIN_STARS)
            throw new Error('Fewer than 20 reliable common stars in L, RGB luminance, R, G and B. Check registration, saturation, noise and star detection.');
         let indices=stars.map((s,i)=>i).filter(i=>lf[i] && rf[i] && channels.every(c=>c[i]));
         this.initialL=indices.map(i=>lf[i]); this.initialRGB=indices.map(i=>rf[i]);
         this.initial=ldmCompare(this.initialL,this.initialRGB,this.stars);
         this.log('Common baseline stars: '+this.stars.length+'.');
         this.log('Baseline L / linear RGB Y: '+this.initial.l.toFixed(3)+' / '+this.initial.rgb.toFixed(3)+' px.');
         this.log('Linear RGB Y weights: '+this.weights.map(v=>v.toFixed(6)).join(', '));
         let moffat=this.stars.filter(s=>s.model===PSFunction.Moffat).length;
         this.log('Automatic per-star PSF models: '+moffat+' Moffat; '+(this.stars.length-moffat)+
            ' Gaussian. Each pair retains its model and aperture throughout.');
         this.log('Automatic PSF is enabled and Correct Only is disabled in BlurXTerminator. Remaining BXT options retain installed defaults.');
         this.log('Sharpen Nonstellar='+o.nonstellar+' (user value, fixed for both images and every trial). BXT default AI/model retained.');
         this.referenceKey=ldmReference(o,this.initial);
         this.otherKey=this.referenceKey==='l'?'rgb':'l';
         this.log('Fixed reference: '+(this.referenceKey==='l'?this.sourceL:this.sourceRGB)+
            (o.reference==='auto'?' (smaller measured baseline FWHM on the common pixel grid).':' (selected by user).'));
         this.log('Reference user settings: Sharpen Stars='+o.referenceStars+'; Adjust Star Halos='+o.referenceHalo+'.');
         if(this.referenceKey==='rgb'){this.referenceBefore=this.sourceY;this.sourceY=null;}
         else {this.referenceBefore=new Image;this.referenceBefore.assign(this.l.mainView.image);}
         let referenceOutput=this.process(this.referenceKey,o.referenceStars,o.referenceHalo);
         let referenceSettings=this.lastBXTSettings;
         this.owned.push(referenceOutput);
         status('Measuring deconvolved reference stars · 1 BXT run completed','reference');
         if(this.referenceKey==='rgb')this.resultY=ldmLuminance(referenceOutput.mainView.image,this.weights);
         let referenceFits=ldmMeasure(this.resultY || referenceOutput.mainView.image,this.stars,o);
         // The reference is already fixed by the user. Define the search cohort
         // now, excluding failed reference PSF fits. Never change this cohort
         // in response to a trial of the other image.
         let retained=[];
         this.referenceSelectedCount=this.stars.length;
         for(let i=0;i<this.stars.length;++i)if(referenceFits[i])retained.push(i);
         this.log('Fixed-reference usable stars: '+retained.length+'/'+this.stars.length+
            '. Excluding rejected reference fits before freezing the search star set.');
         this.stars=retained.map(i=>this.stars[i]);
         this.initialL=retained.map(i=>this.initialL[i]);this.initialRGB=retained.map(i=>this.initialRGB[i]);
         referenceFits=retained.map(i=>referenceFits[i]);
         this.initial=ldmCompare(this.initialL,this.initialRGB,this.stars);
         this.log('Frozen search set baseline L / RGB Y: '+this.initial.l.toFixed(3)+' / '+this.initial.rgb.toFixed(3)+' px.');
         let referenceCheck=ldmCompare(referenceFits,referenceFits,this.stars);
         this.log('Reference fit support: '+referenceCheck.n+'/'+referenceCheck.total+
            '; median FWHM '+referenceCheck.l.toFixed(3)+' px.');
         if(!referenceCheck.enough || !referenceCheck.sampled)
            throw new Error('Fixed reference: '+referenceCheck.n+'/'+referenceCheck.total+' reliable fits; '+
               referenceCheck.l.toFixed(3)+' px median FWHM. At least '+ldmRequiredWidths(this.stars.length)+
               ' fits and '+LDM_MIN_FWHM.toFixed(2)+' px are required. Check star fitting and reference settings.');
         this.target=referenceCheck.l;
         this.log('Fixed reference output FWHM: '+this.target.toFixed(3)+' px. This output is retained unchanged throughout the search.');
         this.referenceFits=referenceFits;
         this.referenceBeforeFits=(this.referenceKey==='l'?this.initialL:this.initialRGB).slice();
         this.referenceMeasurement=ldmReferenceMeasurements(this.referenceBeforeFits,referenceFits,this.referenceSelectedCount);
         this.beforeAfterMeasurements={[this.referenceKey]:this.referenceMeasurement};
         let rm=this.referenceMeasurement;
         this.log('Reference before / after BXT: '+rm.n+'/'+rm.selected+' paired stars; combined FWHM = sqrt(FWHM_x * FWHM_y).');
         this.log('Reference median combined FWHM: '+rm.before.toFixed(3)+' / '+rm.after.toFixed(3)+' px.');
         this.log('Reference median PSF X widths: '+rm.beforeX.toFixed(3)+' / '+rm.afterX.toFixed(3)+
            ' px; PSF Y widths: '+rm.beforeY.toFixed(3)+' / '+rm.afterY.toFixed(3)+' px.');
         this.log('Reference linear fit: '+ldmFitText(rm.fit)+'.');
         this.referenceOutput=referenceOutput;this.referenceSettings=referenceSettings;
         this.estimate=ldmEstimateStars(rm.before,rm.after,this.otherKey==='l'?this.initial.l:this.initial.rgb,referenceSettings.strength);
         this.log('Other-image Sharpen Stars estimate: '+ldmEstimateText(this.estimate));
         this.log('Stellar calibration on '+this.otherKey+' starts at Adjust Star Halos '+ldmStartingHalo(o).toFixed(6)+'. Sharpen Stars stays fixed during halo matching. Automatic PSF stays enabled.');
         if(!referenceOnly)this.match();
      } catch (e) { this.dispose(); throw e; }
   }
   match() {
      if(this.outputs)return; // Reuse the completed result too.
      const o=this.o,status=this.status,referenceOutput=this.referenceOutput,
         referenceSettings=this.referenceSettings,referenceFits=this.referenceFits;
      if(!referenceOutput)throw new Error('Calculate the reference first.');
      // Preflight without allocating or executing a trial. Keep the reference
      // preview available when the calibration or process parameter is rejected.
      let initialProcess=ldmEstimatedBXT(this.estimate,ldmStartingHalo(o),o.nonstellar);
      // This preflight keeps the reference preview available if the image pair
      // cannot supply enough reliable, isolated outer profiles.
      this.prepareHalos();
      try {
         this.searchPhase='sharpen';
         this.log('Refining Sharpen Stars from measured paired FWHM. At most '+LDM_MAX_SHARPEN_TRIALS+' stellar trials including any halo retry.');
         this.sharpening=ldmSharpenNewton(initialProcess.sharpen_stars,
            (strength,halo)=>this.trial(this.otherKey,strength,halo),o,s=>this.log(s));
         if(!this.bestOther)throw new Error('No sufficiently supported stellar trial without detected dark rings. Reconsider the reference settings or halo limits.');
         this.estimatedStars=this.bestOther.strength;
         this.sharpeningSettings=this.bestOther.settings;
         this.sharpeningWidth=this.bestOther.widthMetric;
         this.log('Stellar calibration: '+this.sharpening.reason+'. Refined Sharpen Stars='+this.estimatedStars.toFixed(6)+
            ', retained Adjust Star Halos='+this.sharpeningSettings.halo.toFixed(6)+'.');
         this.searchPhase='halo';
         this.haloStartRuns=this.bxtRuns;
         status('Checking the retained calibration · '+this.bxtRuns+' BXT runs completed','halo');
         this.log('Sharpen Stars stays fixed. Halo trials cannot worsen the retained median or P90 FWHM mismatch, lose measured stars, or introduce detected dark rings.');
         this.haloOptimization=ldmHaloNewton(o,this.sharpeningSettings.halo,
            halo=>this.trial(this.otherKey,this.estimatedStars,halo),s=>this.log(s),t=>t===this.bestOther);
         this.optimization={count:this.bxtRuns-1,reason:this.haloOptimization.reason};
         this.haloRuns=this.bxtRuns-this.haloStartRuns;
         if(this.haloOptimization.best!==this.bestOther)
            this.optimization.reason+='; retained the better FWHM match instead of a halo-only improvement';
         if (!this.bestOther) throw new Error('No usable candidate has sufficient PSF and halo-profile support. Revise the reference settings or image pair.');
         let fixed={strength:referenceSettings.strength,halo:referenceSettings.halo,fits:referenceFits,settings:referenceSettings};
         this.best=this.referenceKey==='l'?{l:fixed,rgb:this.bestOther}:{l:this.bestOther,rgb:fixed};
         this.log('Optimizer stopped: '+this.optimization.reason+'.');
         this.log('Actual BlurXTerminator runs: '+this.bxtRuns+' (reference 1, stellar calibration '+this.sharpening.count+
            ', additional halo trials '+this.haloRuns+'). Cached settings reused.');
         this.log('Selected stellar sharpening: L='+this.best.l.strength.toFixed(4)+'; RGB='+this.best.rgb.strength.toFixed(4));
         this.log('Selected star halo adjustment: L='+this.best.l.halo.toFixed(4)+'; RGB='+this.best.rgb.halo.toFixed(4));
         status('Comparing final L and RGB luminance · '+this.bxtRuns+' BXT runs completed','checks');
         let otherOutput=this.bestOther.window;
         let outL=this.referenceKey==='l'?referenceOutput:otherOutput;
         let outRGB=this.referenceKey==='rgb'?referenceOutput:otherOutput;
         this.outputs={l:outL,rgb:outRGB};
         // Both retained fits use the frozen star order, including null entries
         // for failed trial fits. The last trial may have been rejected.
         this.finalL=this.best.l.fits;
         this.finalRGB=this.best.rgb.fits;
         let om=ldmReferenceMeasurements(this.otherKey==='l'?this.initialL:this.initialRGB,
            this.bestOther.fits,this.referenceSelectedCount);
         this.beforeAfterMeasurements[this.otherKey]=om;
         let otherLabel=this.otherKey==='l'?'Luminance':'Extracted RGB luminance';
         this.log(otherLabel+' before / after BXT: '+om.n+'/'+om.selected+' initially selected stars paired; median combined FWHM '+
            om.before.toFixed(3)+' / '+om.after.toFixed(3)+' px.');
         this.log(otherLabel+' median PSF X widths: '+om.beforeX.toFixed(3)+' / '+om.afterX.toFixed(3)+
            ' px; PSF Y widths: '+om.beforeY.toFixed(3)+' / '+om.afterY.toFixed(3)+' px.');
         this.log(otherLabel+' linear fit: '+ldmFitText(om.fit)+'.');
         // Trials always compare L against RGB luminance, in that order.
         this.final=this.bestOther.widthMetric;
         this.haloMetric=this.bestOther.haloMetric;
         this.channelMetrics=[];
         for(let c=0;c<3;++c){
            status('Checking final star widths · '+['Red','Green','Blue'][c]+' channel · '+this.bxtRuns+' BXT runs completed','checks');
            this.channelMetrics.push(ldmCompare(this.finalL,ldmMeasure(outRGB.mainView.image,this.stars,o,c),this.stars));
         }
         this.passed=this.final.pass && this.channelMetrics.every(m=>m.pass) && this.haloMetric.pass && this.referenceDarkCount===0;
         this.settingsLines=['L ('+this.sourceL+'): '+this.settingsText(this.best.l.settings),
            'RGB ('+this.sourceRGB+'): '+this.settingsText(this.best.rgb.settings)];
         this.log('FINAL BLURXTERMINATOR SETTINGS');
         for(let line of this.settingsLines)this.log(line);
         this.log('Automatic PSF is enabled; Correct Only is disabled. Remaining process parameters retain installed defaults.');
         this.log(ldmHaloText(this.haloMetric));
         this.log('Halo wing flux ratio is other / reference after flux normalization within the common aperture. Reference dark-ring flags: '+this.referenceDarkCount+'.');
         this.log(this.describe('L vs linear RGB Y',this.final));
         for (let c=0;c<3;++c) this.log(this.describe('L vs '+['R','G','B'][c],this.channelMetrics[c]));
         for (let c=0;c<9;++c) {
            let m=this.final.regions[c];
            this.log('Field cell '+(1+Math.floor(c/3))+','+(1+c%3)+': '+m.n+' stars; '+(m.n>=5?(100*m.error).toFixed(2)+'% median absolute mismatch':'insufficient regional support (<5).'));
         }
         this.log(this.passed?'PASS: measured halo-profile and stellar-width criteria satisfied. Inspect the preview before accepting.':
            'REVIEW: the retained result does not satisfy all halo-profile, dark-ring and FWHM/channel criteria with Sharpen Stars fixed. Inspect the result; it is not certified as matched.');
         this.log('Only BXT changes output pixels. Measurements and previews do not stretch or normalize outputs.');
         this.log('Matching is approximate and model-dependent. Later stretches can change apparent star profiles.');
         // Source snapshots are no longer needed; release several full-frame buffers.
         ldmClose(this.l); ldmClose(this.rgb);
         this.owned=this.owned.filter(w=>w===outL || w===outRGB); this.l=null; this.rgb=null;
      } catch (e) { this.dispose(); throw e; }
   }
   log(s) { this.report.push(s); console.writeln(s); }
   settingsText(s){return 'Sharpen Stars='+s.strength.toFixed(6)+'; Adjust Star Halos='+s.halo.toFixed(6)+'; Sharpen Nonstellar='+s.nonstellar.toFixed(6);}
   describe(label,m) {
      return label+': '+m.l.toFixed(3)+' / '+m.rgb.toFixed(3)+' px; median |difference| '+(100*m.median).toFixed(2)+
         '%; P90 '+(100*m.p90).toFixed(2)+'%; '+m.n+'/'+m.total+' stars; '+(m.pass?'PASS':'REVIEW');
   }
   process(key,strength,halo) {
      ldmAbort();
      let w=ldmCopy((key==='l'?this.l:this.rgb).mainView,'LDM_trial_'+key);
      try {
         let p=ldmBXT(strength,halo,this.o.nonstellar);
         // Cached settings return from trial() before reaching this point.
         // The first halo evaluation reuses the retained stellar calibration.
         const stage=key===this.referenceKey?'reference':this.searchPhase;
         const trial=stage==='reference'?'Reference':stage==='sharpen'?
            'Stellar trial '+this.bxtRuns+' (max '+LDM_MAX_SHARPEN_TRIALS+')':
            'Halo trial '+(this.bxtRuns-this.haloStartRuns+1)+' (max '+(LDM_MAX_TRIALS-1)+')';
         const run=trial+' · BXT run '+(this.bxtRuns+1);
         this.status(run+' · '+(key==='l'?'L':'RGB')+' · Stars '+p.sharpen_stars.toFixed(4)+' · Halos '+p.adjust_star_halos.toFixed(4),stage);
         ++this.bxtRuns;
         if (!p.executeOn(w.mainView,false)) throw new Error('BlurXTerminator failed or was aborted.');
         this.lastBXTSettings={strength:p.sharpen_stars,halo:p.adjust_star_halos,nonstellar:p.sharpen_nonstellar};
         if(stage!=='reference')this.status(run+' · Measuring star widths and halos...',stage);
         ldmAbort(); return w;
      } catch(e) { ldmClose(w); throw e; }
   }
   prepareHalos() {
      if(this.referenceHalos)return;
      this.status('Checking which stars have reliable halo profiles · 1 BXT run completed','sharpen');
      this.haloGeometry=this.stars.map((s,i)=>ldmHaloGeometry(s,this.referenceFits[i]));
      const refImage=this.referenceKey==='rgb'?this.resultY:this.referenceOutput.mainView.image;
      const otherImage=this.otherKey==='rgb'?this.sourceY:this.l.mainView.image;
      const ref=ldmHaloProfiles(refImage,this.stars,this.referenceFits,this.haloGeometry);
      const source=ldmHaloProfiles(otherImage,this.stars,this.otherKey==='l'?this.initialL:this.initialRGB,this.haloGeometry);
      // Keep diagnostic flags in star order even for profiles excluded from matching.
      this.referenceDarkFlags=ref.map(p=>!!p?.dark);
      this.referenceDarkCount=this.referenceDarkFlags.filter(Boolean).length;
      let selected=ref.map((p,i)=>p && source[i] && !this.referenceDarkFlags[i] && p.wing>Math.max(.01,10*p.wingNoise)?p:null);
      let n=selected.filter(Boolean).length;
      this.haloReferenceCount=n;
      this.log('Halo reference selection: '+n+'/'+this.stars.length+' stars; '+this.referenceDarkCount+' reference dark-ring flags.');
      if(n<LDM_HALO_MIN_STARS)throw new Error('Only '+n+' reliable halo profiles; at least '+LDM_HALO_MIN_STARS+
         ' are required. Profiles need isolated unsaturated stars, sufficient outer-wing signal and room for a separate background annulus. The reference preview remains available.');
      this.referenceHalos=selected;
      if(this.sourceY){this.sourceY.free();this.sourceY=null;}
      this.log('Halo apertures are fixed in registered pixels. Six outer annuli start at one reference FWHM radius; flux aperture radii '+
         Math.min(...selected.filter(Boolean).map(p=>p.aperture)).toFixed(2)+' to '+Math.max(...selected.filter(Boolean).map(p=>p.aperture)).toFixed(2)+' px.');
      this.log('Halo acceptance: median profile mismatch <=10%, P90 <=25%, >=20 profiles and >=80% support, no detected dark rings. FWHM limits remain 5% / 10%.');
   }
   trial(key,strength,halo) {
      if(key===this.referenceKey)throw new Error('The fixed reference must not be searched.');
      let cacheKey=key+':'+ldmTrialKey(strength,halo);
      if(this.trialCache.has(cacheKey))return this.trialCache.get(cacheKey);
      let w=this.process(key,strength,halo),y=null;
      try {
         if(key==='rgb')y=ldmLuminance(w.mainView.image,this.weights);
         const image=y || w.mainView.image;
         const fits=ldmMeasure(image,this.stars,this.o);
         let t={strength:this.lastBXTSettings.strength,halo:this.lastBXTSettings.halo,fits:fits,settings:this.lastBXTSettings};
         t.profiles=ldmHaloProfiles(image,this.stars,fits,this.haloGeometry);
         t.haloMetric=ldmCompareHalos(this.referenceHalos,t.profiles);
         t.residuals=t.haloMetric.residuals;t.cost=ldmCost(t.residuals);
         t.widthMetric=this.referenceKey==='l'?ldmCompare(this.referenceFits,fits,this.stars):ldmCompare(fits,this.referenceFits,this.stars);
         t.widthResidual=(this.referenceKey==='l'?-1:1)*t.widthMetric.signed;
         t.metric={...t.widthMetric,pass:t.widthMetric.pass && t.haloMetric.pass && this.referenceDarkCount===0};
         let valid=fits.filter(v=>v);
         this.log('Trial '+key+' stars='+t.strength.toFixed(6)+', halos='+t.halo.toFixed(6)+': '+valid.length+' fits; median '+ldmMedian(valid.map(v=>v.f)).toFixed(3)+' px; profile loss '+t.cost.toExponential(4)+'.');
         this.log(ldmHaloText(t.haloMetric)+'; FWHM '+(t.widthMetric.pass?'PASS':'REVIEW')+'.');
         this.log('Paired FWHM mismatch: '+(100*t.widthMetric.median).toFixed(2)+'% median / '+(100*t.widthMetric.p90).toFixed(2)+'% P90.');
         let preserve=this.searchPhase!=='halo' || !this.bestOther || ldmWidthPreserved(t,this.bestOther);
         const prefer=this.searchPhase==='halo'?ldmPrefer:ldmPreferWidth;
         if(preserve && prefer(t,this.bestOther)){
            if(this.bestOther){let old=this.bestOther.window;ldmClose(old);this.owned=this.owned.filter(v=>v!==old);this.bestOther.window=null;}
            // Only the retained RGB window keeps its luminance. The trial
            // cache stores measurements without accumulating image buffers.
            if(y){
               if(this.resultY)this.resultY.free();
               this.resultY=y;y=null;
            }
            t.window=w;this.owned.push(w);this.bestOther=t;w=null;
         }
         else if(this.searchPhase==='halo' && !preserve)this.log('Retained the previous result: this halo trial worsens FWHM, loses support, or detects dark rings.');
         this.trialCache.set(cacheKey,t);
         return t;
      } finally { if(y)y.free();ldmClose(w); }
   }
   dispose() {
      for (let w of this.owned) ldmClose(w);this.owned=[];this.outputs=null;this.referenceOutput=null;
      this.trialCache.clear();
      if(this.sourceY)this.sourceY.free();this.sourceY=null;
      if(this.resultY)this.resultY.free();this.resultY=null;
      if(this.referenceBefore)this.referenceBefore.free();this.referenceBefore=null;
   }
   publish() {
      if (!this.outputs) throw new Error('Calculate a preview first.');
      let l=this.outputs.l,r=this.outputs.rgb, made=[];
      try {
         // Publishing copies permits repeated preview comparisons and keeps ownership clear.
         let a=ldmCopy(l.mainView,this.sourceL+'_BXT'); made.push(a);
         let b=ldmCopy(r.mainView,this.sourceRGB+'_BXT'); made.push(b);
         a.show(); b.show();
         return [a.mainView.id,b.mainView.id];
      } catch(e) { for(let w of made)ldmClose(w); throw e; }
   }
   applyToInputs() {
      if(!this.outputs)throw new Error('Calculate a preview first.');
      if(this.appliedToInputs)throw new Error('These results have already been applied to the input images.');
      let names=ldmApplyResults(this.inputStates,[this.outputs.l.mainView.image,this.outputs.rgb.mainView.image]);
      this.appliedToInputs=true;
      return names;
   }
}

/** Display buffers only. The shared transfer is computed from output RGB Y.
 * Optional positive affine brightness alignment helps compare star widths
 * despite different filter throughput. It is NEVER applied to output windows.
 */
function ldmDisplaySTF(im) {
   let med=im.median(),sigma=1.4826*im.MAD(med),low=Math.max(0,med-2.8*sigma);
   let x=Math.max(1e-7,Math.min(1-1e-7,(med-low)/(1-low)));
   let target=0.25,m=x*(target-1)/((2*target-1)*x-target);
   let row=[Math.max(1e-6,Math.min(1-1e-6,m)),low,1,0,1];
   return [row.slice(),row.slice(),row.slice(),[0.5,0,1,0,1]];
}
function ldmReferenceFrames(a,displaySTF) {
   if(!a.referenceBefore || !a.referenceOutput)throw new Error('Calculate the reference first.');
   let before=new Image,after=new Image;
   try {
      before.assign(a.referenceBefore);
      after.assign(a.referenceKey==='rgb'?a.resultY:a.referenceOutput.mainView.image);
      // One transfer derived from BEFORE, applied to detached buffers only.
      // No brightness normalization: show actual changes caused by BXT.
      if(displaySTF){let stf=ldmDisplaySTF(a.referenceBefore);before.applyDisplayFunction(stf);after.applyDisplayFunction(stf);}
      return [before.render(),after.render()];
   }finally{before.free();after.free();}
}
function ldmFrames(a,o) {
   const y=a.resultY,l=a.outputs.l.mainView.image;
   let dl=new Image,dr=new Image;
   try {
      dl.assign(l,new Rect(0,0,l.width,l.height),0,0);
      dr.assign(y); // Always compare extracted linear RGB luminance against L.
      if (o.normalizeDisplay) {
         let ratios=[];
         for(let i=0;i<a.stars.length;++i) if(a.finalL[i] && a.finalRGB[i]) ratios.push(a.finalRGB[i].a/a.finalL[i].a);
         let gain=ldmMedian(ratios), offset=y.median()-gain*dl.median();
         if(!(gain>0) || !Number.isFinite(gain+offset)) throw new Error('Cannot align preview brightness.');
         dl.apply(gain,ImageOp.Mul); dl.apply(offset,ImageOp.Add);
      }
      if(o.autoDisplay) {
         let stf=ldmDisplaySTF(y);
         dl.applyDisplayFunction(stf); dr.applyDisplayFunction(stf);
      }
      ldmAbort();
      return [dl.render(),dr.render()];
   } finally { dl.free(); dr.free(); }
}

function ldmDocumentationPath(scriptFile=LDM_SCRIPT_FILE,docDirectory=CoreApplication.docDirPath) {
   let relative='/scripts/LRGBDeconvolutionMatch/LRGBDeconvolutionMatch.html';
   let installed=docDirectory.replace(/[\\/]+$/,'')+relative;
   if(File.exists(installed))return installed;
   let adjacent=File.extractDrive(scriptFile)+File.extractDirectory(scriptFile)+'/doc'+relative;
   return File.exists(adjacent)?adjacent:'';
}
function ldmShowDocumentation() {
   let path=ldmDocumentationPath();
   if(path)Dialog.openBrowser(path,'LRGB Deconvolution Match - User Guide');
   else new MessageBox('The LRGB Deconvolution Match user guide is missing. Check that the TGScripts installation includes its documentation.',
      'User documentation not found',StdIcon.Warning,StdButton.Ok).execute();
}

function ldmTool(parent,resource,tip,action) {
   let b=new ToolButton(parent); b.icon=parent.scaledResource(resource);
   b.setScaledFixedSize(24,24); b.toolTip=tip; if(action)b.onClick=action; return b;
}
function ldmRow(parent,label,control) {
   let s=new HorizontalSizer; s.spacing=8;
   let t=new Label(parent); t.text=label; t.setScaledMinWidth(110);
   s.add(t); s.add(control,100); return s;
}
function ldmNumber(parent,label,value,lo,hi,digits) {
   let n=new NumericEdit(parent); n.label.text=label; n.setRange(lo,hi);
   n.setPrecision(digits); n.setValue(value); return n;
}

// Native wrapped labels can report a one-line minimum. Reserve the actual
// wrapped height so that shrinking a dialog cannot clip explanatory text.
function ldmFitLabel(label) {
   let width=Math.max(1,label.width-8*label.displayPixelRatio),lines=0;
   let text=label.text.replace(/<br\s*\/?\s*>/gi,'\n').replace(/<[^>]*>/g,'');
   for(let paragraph of text.split('\n')){
      let line='';++lines;
      for(let word of paragraph.split(/\s+/).filter(Boolean)){
         let next=line?line+' '+word:word;
         if(line && label.font.width(next)>width){++lines;line=word;}else line=next;
      }
   }
   let height=Math.ceil(lines*label.font.lineSpacing+2*label.displayPixelRatio);
   if(label.minHeight!==height)label.minHeight=height;
}



/** Ordinary least squares of vertical on horizontal FWHM, with a free intercept.
 * Fit every valid pair displayed in a series, without further
 * clipping or weighting. Center the sums to avoid cancellation.
 */
function ldmLinearFit(points) {
   let p=points.filter(v=>Number.isFinite(v.x) && Number.isFinite(v.y)),n=p.length;
   if(n<2)return {valid:false,n:n,reason:'fewer than two paired stars'};
   let mx=p.reduce((s,v)=>s+v.x,0)/n,my=p.reduce((s,v)=>s+v.y,0)/n;
   let xx=0,xy=0,yy=0;
   for(let v of p){let x=v.x-mx,y=v.y-my;xx+=x*x;xy+=x*y;yy+=y*y;}
   if(xx<=Number.EPSILON*n*Math.max(1,mx*mx))
      return {valid:false,n:n,reason:'insufficient horizontal FWHM spread'};
   let slope=xy/xx,intercept=my-slope*mx;
   let sse=p.reduce((s,v)=>s+(v.y-(slope*v.x+intercept))**2,0);
   let r2=yy>Number.EPSILON*n*Math.max(1,my*my)?ldmClamp(1-sse/yy,0,1):null;
   return {valid:true,n:n,slope:slope,intercept:intercept,r2:r2,
      xmin:Math.min(...p.map(v=>v.x)),xmax:Math.max(...p.map(v=>v.x))};
}
function ldmFitEquation(f,x='before',y='after') {
   return y+' = '+f.slope.toFixed(4)+' * '+x+' '+(f.intercept<0?'- ': '+ ')+Math.abs(f.intercept).toFixed(4)+' px';
}
function ldmFitText(f) {
   return f.valid?ldmFitEquation(f)+'; R^2 = '+(f.r2===null?'undefined (constant after widths)':f.r2.toFixed(4)):
      'unavailable ('+f.reason+')';
}
function ldmReferenceMeasurements(before,after,selected) {
   let points=[];
   for(let i=0;i<before.length;++i)if(before[i] && after[i] &&
      Number.isFinite(before[i].f) && Number.isFinite(after[i].f) && before[i].f>0 && after[i].f>0)
      points.push({index:i,x:before[i].f,y:after[i].f,
         beforeX:before[i].fx,beforeY:before[i].fy,afterX:after[i].fx,afterY:after[i].fy});
   return {points:points,n:points.length,selected:selected,fit:ldmLinearFit(points),
      before:ldmMedian(points.map(p=>p.x)),after:ldmMedian(points.map(p=>p.y)),
      beforeX:ldmMedian(points.map(p=>p.beforeX)),beforeY:ldmMedian(points.map(p=>p.beforeY)),
      afterX:ldmMedian(points.map(p=>p.afterX)),afterY:ldmMedian(points.map(p=>p.afterY))};
}
function ldmBeforeAfterSeries(a) {
   if(!a || !a.beforeAfterMeasurements)return [];
   let series=['l','rgb'].filter(key=>a.beforeAfterMeasurements[key]).map(key=>({
      key:key,label:(key==='l'?'Luminance':'RGB luminance')+(key===a.referenceKey?' [reference]':' [optimized]'),
      axes:'x: before BXT; y: after BXT',symbol:key==='l'?'blue circles':'orange squares',
      color:key==='l'?0xff55b4dc:0xffff976b,measurement:a.beforeAfterMeasurements[key]}));
   if(a.finalL && a.finalRGB)series.push({key:'final',label:'Final Luminance / RGB luminance',
      axes:'x: final Luminance; y: final RGB luminance',symbol:'green diamonds',color:0xff91d69b,
      measurement:ldmReferenceMeasurements(a.finalL,a.finalRGB,a.stars.length)});
   return series;
}

// Independent axes follow all displayed measurements, with 6% margins.
// A small minimum span handles constant or nearly constant measured widths.
function ldmAxisRange(values) {
   let finite=values.filter(Number.isFinite);
   if(!finite.length)return {min:0,max:1,step:.2,digits:1,ticks:[0,.2,.4,.6,.8,1]};
   let lo=Math.min(...finite),hi=Math.max(...finite),center=(lo+hi)/2;
   let span=Math.max(hi-lo,.02*Math.max(1,Math.abs(center)));
   let min=Math.max(0,center-.56*span),max=center+.56*span;
   let raw=(max-min)/5,power=Math.pow(10,Math.floor(Math.log10(raw)));
   let factor=[1,2,2.5,5,10].reduce((a,b)=>Math.abs(Math.log(b*power/raw))<Math.abs(Math.log(a*power/raw))?b:a);
   let step=factor*power,digits=Math.max(1,-Math.floor(Math.log10(step))+(factor===2.5?1:0)),ticks=[];
   for(let i=Math.ceil(min/step);i*step<=max+step*1e-9;++i)ticks.push(i*step);
   return {min:min,max:max,step:step,digits:Math.min(12,digits),ticks:ticks};
}
function ldmPlotBounds(points) {
   return {x:ldmAxisRange(points.map(p=>p.x)),y:ldmAxisRange(points.map(p=>p.y))};
}
// Clip to both nonzero axis ranges and the observed horizontal-width range.
function ldmFitSegment(f,bounds) {
   if(!f || !f.valid)return null;
   let lo=Math.max(bounds.x.min,f.xmin),hi=Math.min(bounds.x.max,f.xmax);
   if(f.slope===0){if(f.intercept<bounds.y.min || f.intercept>bounds.y.max)return null;}
   else {
      let a=(bounds.y.min-f.intercept)/f.slope,b=(bounds.y.max-f.intercept)/f.slope;
      lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
   }
   return lo<=hi?[{x:lo,y:ldmClamp(f.slope*lo+f.intercept,bounds.y.min,bounds.y.max)},
      {x:hi,y:ldmClamp(f.slope*hi+f.intercept,bounds.y.min,bounds.y.max)}]:null;
}
function ldmEqualitySegment(bounds) {
   return ldmFitSegment({valid:true,slope:1,intercept:0,xmin:bounds.x.min,xmax:bounds.x.max},bounds);
}
function ldmPointText(key,p) {
   const pair=key==='final'?'Final L / RGB Y':(key==='l'?'L':'RGB Y')+' before / after';
   return pair+'  '+p.x.toFixed(3)+' / '+p.y.toFixed(3)+' px';
}
function ldmStarMismatch(a,i) {
   const l=a.finalL[i],rgb=a.finalRGB[i],ref=a.referenceHalos[i],other=a.bestOther.profiles[i];
   return {width:l && rgb?2*Math.abs(l.f-rgb.f)/(l.f+rgb.f):null,
      halo:ref && other && l && rgb?ldmCompareHalos([ref],[other]):null};
}
// Measurements retain their original star indices even when fits are missing.
// The sampling rectangle and centroids are local to the same PSF tile.
function ldmInspectedStar(a,key,p) {
   const i=p.index,s=a.stars[i],im=a.referenceBefore,t=ldmPSFTiles(im.width,im.height)[s.tile];
   const rect=new Rect(t.x0+s.rect[0],t.y0+s.rect[1],t.x0+s.rect[2],t.y0+s.rect[3]);
   const x=t.x0+s.x,y=t.y0+s.y;
   let text='Star '+(i+1)+'  ('+x.toFixed(1)+', '+y.toFixed(1)+')  ·  FWHM  '+ldmPointText(key,p);
   let rings=null;
   if(a.final){
      const {width,halo}=ldmStarMismatch(a,i);
      text+='\nFinal mismatch  ·  FWHM '+(width===null?'unavailable':(100*width).toFixed(2)+'%');
      if(halo){
         text+='  ·  Halo '+(100*halo.median).toFixed(1)+'%'+(halo.dark?'  ·  Dark ring':'');
         rings=[a.best.l.fits[i],a.best.rgb.fits[i]].map(f=>({x:t.x0+f.x+.5,y:t.y0+f.y+.5,r:a.referenceHalos[i].aperture}));
      }else if(!a.referenceDarkFlags?.[i])text+='  ·  Halo unavailable';
   }
   if(a.referenceDarkFlags?.[i])text+=(a.final?'  ·  ':'\n')+'Reference dark ring';
   return {index:i,key,x,y,rect,rings,text};
}
class LDMScatter extends Control {
   constructor(parent){
      super(parent);this.analysis=null;this.points=[];this.series=[];this.bounds=ldmPlotBounds([]);this.setScaledMinSize(760,505);
      this.hover=null;this.selected=null;this.mouseTracking=true;
      this.onMouseMove=(x,y)=>this.pick(x,y);
      this.onLeave=this.onHide=()=>this.highlight(null);
      this.onMousePress=(x,y,b)=>{
         const hit=this.pick(x,y,b===MouseButton.Right);
         if(hit && b===MouseButton.Left && this.onInspect)this.onInspect(hit.key,hit.point);
      };
      this.onPaint=()=>{
         let g=new Graphics(this);
         try{
            let s=this.displayPixelRatio;
            g.fillRect(0,0,this.width,this.height,new Brush(0xff18202b));
            g.font=this.font;g.pen=new Pen(0xffe6edf3);
            if(!this.analysis || !this.points.length){g.drawText(20*s,40*s,
               'Calculate the reference preview to plot its before/after star FWHMs.');return;}
            const {legend,left,top,side,bottom,X,Y}=this.plotGeometry(),bounds=this.bounds;
            g.drawText(left,18*s,'Star FWHM comparison');
            g.drawText(left,37*s,'Vertical FWHM (px)');
            const h=this.hover,info=left+Math.max(180*s,this.font.width('Star FWHM comparison')+16*s);
            g.pen=new Pen(h?h.color:0xffc2cad4);
            g.drawText(info,18*s,h?'Star '+(h.point.index+1)+'  ·  '+ldmPointText(h.key,h.point):'Click a point to inspect the star in the preview.');
            g.pen=new Pen(0xffc2cad4);
            g.drawText(info,37*s,h && h.count>1?'Point '+(h.rank+1)+' of '+h.count+' nearby. Right-click to cycle, click to inspect.':
               'Right-click to cycle through overlapping points.');
            for(let v of bounds.x.ticks){
               let tick=v.toFixed(bounds.x.digits);
               g.pen=new Pen(0xff344051);g.drawLine(X(v),top,X(v),bottom);
               g.pen=new Pen(0xffaebacc);g.drawText(X(v)-this.font.width(tick)/2,bottom+17*s,tick);
            }
            for(let v of bounds.y.ticks){
               let tick=v.toFixed(bounds.y.digits);
               g.pen=new Pen(0xff344051);g.drawLine(left,Y(v),left+side,Y(v));
               g.pen=new Pen(0xffaebacc);
               g.drawText(left-10*s-this.font.width(tick),Y(v)+4*s,tick);
            }
            g.pen=new Pen(0xff657184);g.drawRect(left,top,left+side,bottom);
            g.antialiasing=true;
            let equality=ldmEqualitySegment(bounds);
            if(equality){g.pen=new Pen(0xffc2cad4,1.5*s,PenStyle.Dash);
               g.drawLine(X(equality[0].x),Y(equality[0].y),X(equality[1].x),Y(equality[1].y));}
            for(let series of this.series){
               let segment=ldmFitSegment(series.measurement.fit,bounds);
               if(segment){g.pen=new Pen(series.color,2*s);g.drawLine(X(segment[0].x),Y(segment[0].y),X(segment[1].x),Y(segment[1].y));}
            }
            for(let series of this.series)for(let p of series.measurement.points){
               if(series.key==='l')g.fillCircle(X(p.x),Y(p.y),2.6*s,new Brush(series.color));
               else {
                  let r=3.5*s,x=X(p.x),y=Y(p.y);g.pen=new Pen(series.color,1.5*s);
                  if(series.key==='rgb')g.drawRect(x-r,y-r,x+r,y+r);
                  else {g.drawLine(x,y-r,x+r,y);g.drawLine(x+r,y,x,y+r);g.drawLine(x,y+r,x-r,y);g.drawLine(x-r,y,x,y-r);}
               }
            }
            if(this.selected!==null)for(const series of this.series){
               const p=series.measurement.points.find(p=>p.index===this.selected);
               if(p){g.pen=new Pen(0xffffd66b,2*s);g.drawCircle(X(p.x),Y(p.y),8*s);}
            }
            if(h){g.pen=new Pen(0xffffffff,1.5*s);g.drawCircle(X(h.point.x),Y(h.point.y),6*s);}
            g.pen=new Pen(0xffe6edf3);let label='Horizontal FWHM (px)';
            g.drawText(left+(side-this.font.width(label))/2,bottom+38*s,label);
            let tx=left+side+22*s,ty=top+20*s;
            for(let line of legend){g.pen=new Pen(line.color || 0xffe6edf3);g.drawText(tx,ty,line.text);ty+=18*s;}
         }finally{g.end();}
      };
   }
   plotGeometry(){
      const s=this.displayPixelRatio,legend=this.legendLines,bounds=this.bounds;
      const legendWidth=this.legendWidth+12*s;
      const left=65*s,top=48*s,side=Math.max(40*s,Math.min(this.width-left-legendWidth-36*s,this.height-100*s)),bottom=top+side;
      return {legend,left,top,side,bottom,
         X:v=>left+side*(v-bounds.x.min)/(bounds.x.max-bounds.x.min),
         Y:v=>bottom-side*(v-bounds.y.min)/(bounds.y.max-bounds.y.min)};
   }
   highlight(hit){
      if(hit?.point!==this.hover?.point || hit?.count!==this.hover?.count || hit?.rank!==this.hover?.rank)this.update();
      this.hover=hit;
   }
   pick(x,y,cycle=false){
      if(!this.points.length)return null;
      const {X,Y}=this.plotGeometry(),s=this.displayPixelRatio,hits=[];
      for(const {key,color,measurement} of this.series)for(const point of measurement.points){
         const d=(X(point.x)-x)**2+(Y(point.y)-y)**2;
         if(d<=(7*s)**2)hits.push({key,color,point,d});
      }
      hits.sort((a,b)=>a.d-b.d);
      let rank=0;
      const h=this.hover;
      if(h && Math.hypot(x-h.x,y-h.y)<=2*s && h.cycled){
         const current=hits.findIndex(hit=>hit.point===h.point);
         if(current>=0)rank=current;
      }
      if(cycle && hits.length)rank=(rank+1)%hits.length;
      this.highlight(hits.length?{...hits[rank],rank,count:hits.length,x,y,cycled:cycle || rank!==0}:null);
      return this.hover;
   }
   legend(){
         let lines=[{text:ldmEqualitySegment(this.bounds)?'Dashed gray: y = x (equal FWHM)':'y = x lies outside the displayed ranges',color:0xffc2cad4}];
         for(let series of this.series){
            let m=series.measurement,f=m.fit;
            for(let text of [series.label+' ('+series.symbol+')',series.axes,
               m.n+' / '+m.selected+' stars paired; medians x / y (px):',
               'Combined: '+m.before.toFixed(3)+' / '+m.after.toFixed(3),
               'Major: '+m.beforeX.toFixed(3)+' / '+m.afterX.toFixed(3)+'; minor: '+m.beforeY.toFixed(3)+' / '+m.afterY.toFixed(3),
               f.valid?ldmFitEquation(f,'x','y'):'Fit unavailable:',
               f.valid?'R^2 = '+(f.r2===null?'undefined (constant y)':f.r2.toFixed(4)):f.reason])
               lines.push({text:text,color:series.color});
            lines.push({text:''});
         }
         if(this.series.length===1)lines.push({text:'Match the other image to add its data.'});

         return lines;
   }
   setAnalysis(a){
      if(this.analysis!==a)this.selected=null;
      this.hover=null;
      this.analysis=a;
      this.series=ldmBeforeAfterSeries(a);
      this.points=this.series.flatMap(series=>series.measurement.points);
      this.bounds=ldmPlotBounds(this.points);
      this.legendLines=this.legend();
      this.legendWidth=Math.max(...this.legendLines.map(line=>this.font.width(line.text)));
      this.update();
   }
}

/** Applied values are reported separately from the other-image estimate.
 * A pending image has no applied settings until matching has completed.
 */
function ldmSettingsReport(a) {
   let ready=!!(a && a.referenceSettings),done=ready && !!(a.final && a.best);
   let rows=['l','rgb'].map(key=>{
      let name=key==='l'?'Luminance':'RGB',id=a?(key==='l'?a.sourceL:a.sourceRGB):'';
      let role=ready?(key===a.referenceKey?'reference':done?'optimized':'pending'):'';
      let settings=done?a.best[key].settings:ready && key===a.referenceKey?a.referenceSettings:null;
      let label=name+(id?': '+id:'')+(role?' ('+role+')':'');
      return {key,id,role,cells:[label,...['strength','halo','nonstellar'].map(k=>settings?settings[k].toFixed(6):'-')]};
   });
   if(!ready)return {rows:rows,lines:['Calculate the reference preview to show the applied BlurXTerminator settings.']};
   let other=a.referenceKey==='l'?'RGB':'Luminance';
   let estimate=other+' Sharpen Stars estimate: '+ldmEstimateText(a.estimate);
   let lines=[(done?'Result: '+(a.passed?'PASS':'REVIEW')+'    |    ':'')+
      'Automatic PSF: on    |    Correct Only: off    |    '+(done?'':'Reference ')+'BXT runs: '+a.bxtRuns];
   if(done){
      lines.push(estimate);
      if(a.sharpening){
         const s=a.sharpening;
         lines.push('Calibration halo '+s.startHalo.toFixed(6)+(s.retryHalo===null?'':'  |  Retried at '+s.retryHalo.toFixed(6))+
            '  |  Retained '+a.sharpeningSettings.halo.toFixed(6));
         lines.push('Sharpen Stars fixed at '+a.estimatedStars.toFixed(6)+' during halo matching. Stellar trials '+s.count+
            '  |  Additional halo trials '+a.haloRuns);
      }
      if(a.haloMetric)lines.push(ldmHaloText(a.haloMetric));
      const channels=[];
      for(const [i,m] of a.channelMetrics.entries())if(!m.pass){
         const reason=!m.enough?m.n+'/'+m.total+' fits ('+ldmRequiredWidths(m.total)+' required)':
            !m.sampled?'undersampled':'FWHM mismatch';
         channels.push(['Red','Green','Blue'][i]+' '+reason);
      }
      if(channels.length)lines.push('Channel review · '+channels.join('  |  '));
      if(a.referenceDarkCount>0)lines.push('Reference dark-ring flags: '+a.referenceDarkCount+'; inspect the reference preview.');
      lines.push('Stopped: '+a.optimization.reason.replace(/\.+$/,'')+'.');
   }
   else {
      let m=a.referenceMeasurement;
      lines.push('Reference FWHM: '+m.before.toFixed(3)+' -> '+m.after.toFixed(3)+' px ('+m.n+' paired stars).');
      lines.push(estimate);
   }
   return {rows:rows,lines:lines};
}

// Export only the measured snapshot. Preview state and current input pixels
// can change after the measurements have been taken.
function ldmMarkdownReport(a) {
   if(!a?.referenceOutput)throw Error('Calculate the reference preview first.');
   const done=!!a.outputs,im=a.referenceBefore,o=a.o,other=a.otherKey==='l'?'Luminance':'RGB';
   const number=(v,d=3)=>Number.isFinite(v)?v.toFixed(d):'—';
   const percent=(v,d=2)=>Number.isFinite(v)?number(100*v,d)+'%':'—';
   const result=pass=>pass?'PASS':'REVIEW';
   const lines=['# LRGB Deconvolution Match','',
      '**'+(done?result(a.passed):'Reference only')+'** · '+im.width+' × '+im.height+' registered pixels · '+a.bxtRuns+' BlurXTerminator run'+(a.bxtRuns===1?'':'s'),'',
      'Version '+LDM_VERSION+' · PixInsight build '+CoreApplication.versionBuild+' · Exported '+new Date().toISOString(),''];
   function table(headers,rows){
      const row=cells=>'| '+cells.join(' | ')+' |';
      lines.push(row(headers),row(headers.map(()=>'---')),...rows.map(row),'');
   }
   if(!done){
      const reason=a.haloReferenceCount<LDM_HALO_MIN_STARS?
         'Only '+a.haloReferenceCount+' reliable halo profiles were available. Matching requires at least '+LDM_HALO_MIN_STARS+'.':
         'The other image has no applied settings or final measurements.';
      lines.push(reason,'');
   }
   lines.push('## BlurXTerminator settings','');
   table(['Image','View','Role','Sharpen Stars','Adjust Star Halos','Sharpen Nonstellar'],
      ldmSettingsReport(a).rows.map(r=>[r.key==='l'?'Luminance':'RGB','`'+r.id+'`',r.role,...r.cells.slice(1)]));
   lines.push('Automatic PSF on · Correct Only off · Reference '+(o.reference==='auto'?'chosen automatically':'selected manually')+'.','',
      other+' halo limits '+number(o.haloMin,2)+' to '+number(o.haloMax,2)+'. '+
      (a.estimate.valid?'Initial Sharpen Stars estimate '+number(a.estimate.value,6)+
         (a.estimate.limited?' (limited to '+number(a.estimate.appliedValue,6)+')':'')+'.':a.estimate.reason),'');
   if(done){
      const s=a.sharpening;
      lines.push('Calibration started at halo '+number(s.startHalo,6)+
         (s.retryHalo===null?'':' and retried at '+number(s.retryHalo,6))+
         '. Halo matching started at '+number(a.sharpeningSettings.halo,6)+' with Sharpen Stars fixed at '+number(a.estimatedStars,6)+'.','',
         'Stellar trials '+s.count+' · Additional halo trials '+a.haloRuns+'. '+a.optimization.reason.replace(/\.+$/,'')+'.','');
   }
   lines.push('## Measured star widths','',
      'FWHM is in registered pixels. RGB Y is the extracted linear RGB luminance. The fit predicts y from x.','');
   table(['x / y','Stars','Median x','Median y','Slope','Intercept','R²'],ldmBeforeAfterSeries(a).map(series=>{
      const m=series.measurement,f=m.fit;
      return [series.key==='final'?'Final L / RGB Y':(series.key==='l'?'L':'RGB Y')+' before / after',
         m.n+' / '+m.selected,number(m.before),number(m.after),number(f.slope,4),number(f.intercept,4),number(f.r2,4)];
   }));
   if(done){
      lines.push('## Final FWHM checks','',
         'Each row compares L with the indicated component. Mismatch is the absolute difference divided by the mean width.','');
      table(['Component','Stars','Median L (px)','Median component (px)','Median mismatch','P90','Result'],
         [a.final,...a.channelMetrics].map((m,i)=>{
            const failed=[];
            if(!m.enough)failed.push(ldmRequiredWidths(m.total)+' fits required');
            if(!m.sampled)failed.push('undersampled');
            if(m.median>LDM_MEDIAN_MISMATCH || m.p90>LDM_TAIL_MISMATCH)failed.push('width mismatch');
            if(m.regions.some(r=>r.n>=5 && r.error>LDM_TAIL_MISMATCH))failed.push('regional mismatch');
            return [['RGB Y','Red','Green','Blue'][i],m.n+' / '+m.total,number(m.l),number(m.rgb),
               percent(m.median),percent(m.p90),result(m.pass)+(failed.length?' · '+failed.join(', '):'')];
         }));
      const h=a.haloMetric;
      lines.push('The median limit is '+percent(LDM_MEDIAN_MISMATCH,0)+'. The 90th percentile (P90) and supported regional medians must stay within '+percent(LDM_TAIL_MISMATCH,0)+'.','',
         '## Final halo checks','');
      table(['Profiles','Median mismatch','P90','Wing flux ratio','Reference dark rings','Other dark rings','Result'],
         [[h.n+' / '+h.total,percent(h.median),percent(h.p90),number(h.wingRatio),a.referenceDarkCount,h.dark,result(h.pass && !a.referenceDarkCount)]]);
      lines.push('Wing flux ratio compares the optimized image with the reference. Halo limits are '+percent(LDM_HALO_MEDIAN,0)+
         ' for the median and '+percent(LDM_HALO_TAIL,0)+' for P90, with no detected dark rings.','');
   }
   lines.push('## Individual stars','',
      'Star numbers match the FWHM plot. Positions and widths are in pixels. A dash marks an unavailable measurement.','');
   const tiles=ldmPSFTiles(im.width,im.height);
   const headers=done?['L before','L after','RGB Y before','RGB Y after','FWHM mismatch','Halo mismatch']:['Reference before','Reference after'];
   if(!done && a.referenceDarkCount>0)headers.push('Halo flag');
   table(['Star','Position (x, y)',...headers],a.stars.map((s,i)=>{
      const t=tiles[s.tile],row=[i+1,number(t.x0+s.x,1)+', '+number(t.y0+s.y,1)];
      const flag=a.referenceDarkFlags?.[i]?'Reference dark ring':'';
      if(!done){
         row.push(number(a.referenceBeforeFits[i].f),number(a.referenceFits[i].f));
         if(a.referenceDarkCount>0)row.push(flag || '—');
         return row;
      }
      const {width,halo}=ldmStarMismatch(a,i);
      return [...row,number(a.initialL[i].f),number(a.finalL[i]?.f),number(a.initialRGB[i].f),number(a.finalRGB[i]?.f),
         percent(width),flag || percent(halo?.median,1)+(halo?.dark?' (dark ring)':'')];
   }));
   return lines.join('\n');
}
function ldmSetParameters(options) {
   Parameters.clear();
   for(const [key,value] of Object.entries(options))Parameters.set(key,value);
}
function ldmLibraryProcess(options) {
   // Serialize the same settings as the New Instance triangle. Avoid capturing
   // unrelated launch arguments and restore them even if serialization fails.
   const previous=(new Script).parameters;
   try {
      ldmSetParameters(options);
      const xml=(new Script).toSource('XPSM 1.0').trim();
      if(!/^<instance\b[^>]*\bclass="Script"/.test(xml))throw Error('PixInsight could not save the script instance.');
      return xml.replace(/^(<instance\b[^>]*?)\s+id="[^"]*"/,'$1');
   } finally {
      Parameters.clear();
      for(const [key,value] of previous)Parameters.set(key,value);
   }
}
function ldmLibraryAvailable(build=CoreApplication.versionBuild) {return build>=1727;}
function ldmLibraryData(a,path,display) {
   if(!ldmLibraryAvailable())throw Error('Saving a library requires PixInsight 1.9.6 build 1727 or later.');
   const report=ByteArray.stringToUTF8(ldmMarkdownReport(a));
   const hash=(new CryptographicHash(CryptographicHash.SHA256)).hash(report).toHex();
   const process=ldmLibraryProcess({...a.o,l:a.sourceL,rgb:a.sourceRGB,
      referenceDisplay:display.referenceDisplay,autoDisplay:display.autoDisplay,normalizeDisplay:display.normalizeDisplay});
   const name=File.extractName(path).replace(/[^A-Za-z0-9_]+/g,'_').slice(0,56);
   const id=/^[A-Za-z_]/.test(name)?name:'LRGB_'+name;
   const title=a.outputs?'Match_report':'Reference_report';
   const state=a.outputs?(a.passed?'PASS':'REVIEW'):'Reference only';
   // XPSM 1.1 uses absolute byte offsets. Allow for the digits in the offset
   // itself and keep a zero-filled gap before the embedded Markdown file.
   const header=offset=>ByteArray.stringToUTF8([
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<xpsm version="1.1" xmlns="http://www.pixinsight.com/xpsm">',
      '<library id="'+id+'" xpos="160" ypos="160" workspace="Workspace01" treeView="true" bullet="star-blue">',
      '<description>LRGB Deconvolution Match '+LDM_VERSION+' · '+state+
         '. Open the original linear images and run Setup globally to start a new calculation.</description>',
      '<item id="Setup" type="process" xpos="24" ypos="24">'+process+'</item>',
      '<item id="'+title+'" type="document" xpos="224" ypos="24">',
      '<document name="'+title+'.md"><file path="'+title+'.md" location="attachment:'+offset+':'+
         report.length+'" checksum="sha256:'+hash+'"/></document>',
      '</item></library></xpsm>',''].join('\n'));
   const offset=Math.ceil((header(0).length+16)/64)*64;
   const bytes=header(offset);
   bytes.add(0,offset-bytes.length);
   bytes.add(report);
   return bytes;
}
function ldmWriteReport(a,path,display=a.o) {
   const ext=File.extractExtension(path).toLowerCase();
   if(ext==='.xpsm'){
      TGFileProtection.writeFile(path,ldmLibraryData(a,path,display),'LRGB match library');
      return 'library';
   }
   if(ext!=='.md')throw Error('Choose a report filename ending in .md'+(ldmLibraryAvailable()?' or .xpsm.':'.'));
   TGFileProtection.writeTextFile(path,ldmMarkdownReport(a),'LRGB match report');
   return 'report';
}

// Both sides use one ImageView and one coordinate system. In split mode the
// first frame stays in the viewer. Only the clip changes on a drag or blink.
class LDMSplitView {
   constructor(view,button,pause) {
      this.view=view; this.button=button; this.vp=view.scrollbox.viewport;
      this.unit=this.vp.logicalPixelsToPhysical(1);
      this.grip=this.vp.logicalPixelsToPhysical(7);
      this.resizeCursor=new Cursor(StdCursor.HorizontalSize);
      this.position=.5; this.base=null; this.overlay=null; this.reduced=null;
      this.drag=null; this.savedCursor=null;
      this.marker=null;
      view.onCustomPaint=g=>{this.paint(g);if(this.marker)this.paintMarker(g);};
      const show=view.onShow;
      view.onShow=()=>{if(show)show.call(view);if(this.marker)this.focusStar();};
      // Only intercept an unmodified left drag on the handle. Keep the
      // viewer's native zoom, pan, readout and keyboard handlers elsewhere.
      const vp=this.vp, press=vp.onMousePress, move=vp.onMouseMove,
         release=vp.onMouseRelease, leave=vp.onLeave, hide=vp.onHide;
      vp.onMousePress=(x,y,b,buttons,mods)=>{
         const r=this.bounds();
         if(b===MouseButton.Left && !mods && !view.scrolling && this.hit(r,x,y)){
            pause(); this.drag=x-r.x; this.hover(true);
         }else{
            this.hover(false); press.call(vp,x,y,b,buttons,mods);
         }
      };
      vp.onMouseMove=(x,y,buttons,mods)=>{
         if(this.drag!==null){this.slide(x);return;}
         this.hover(false); move.call(vp,x,y,buttons,mods);
         if(!buttons && !mods && this.hit(this.bounds(),x,y))this.hover(true);
      };
      vp.onMouseRelease=(x,y,b,buttons,mods)=>{
         if(b===MouseButton.Left && this.drag!==null){
            this.slide(x); this.drag=null; this.hover(this.hit(this.bounds(),x,y));
         }else release.call(vp,x,y,b,buttons,mods);
      };
      vp.onLeave=()=>{this.hover(false);if(leave)leave.call(vp);};
      vp.onHide=()=>{pause();this.cancelDrag();this.freeReduction();if(hide)hide.call(vp);};
   }
   hover(active) {
      if(active && !this.savedCursor){this.savedCursor=this.vp.cursor;this.vp.cursor=this.resizeCursor;}
      if(!active && this.savedCursor){this.vp.cursor=this.savedCursor;this.savedCursor=null;}
   }
   cancelDrag(){this.drag=null;this.hover(false);}
   freeReduction(){if(this.reduced)this.reduced.clear();this.reduced=null;}
   reset(){
      this.cancelDrag();this.freeReduction();this.base=this.overlay=null;
      this.position=.5;this.button.checked=false;this.marker=null;
   }
   canFocusStar(){
      return !!this.marker && this.view.isValid && typeof this.view.zoomToRect==='function';
   }
   focusStar(){
      if(!this.canFocusStar())return;
      const {x,y,rect}=this.marker,r=Math.max(16,rect.width,rect.height);
      this.view.zoomToRect(x-r,y-r,x+r,y+r);
   }
   paintMarker(g){
      const {rect,rings}=this.marker,v=this.view,u=this.unit;
      if(!v.isValid || !v.imageToViewport)return;
      const p=v.imageToViewport(rect.x0,rect.y0),q=v.imageToViewport(rect.x1,rect.y1);
      const split=this.bounds();
      g.pushState();
      try{
         g.resetTransformation();g.antialiasing=true;
         for(const pen of [new Pen(0xd0101820,3*u),new Pen(0xffffd66b,1.5*u)]){
            g.pen=pen;g.drawRect(p.x,p.y,q.x,q.y);
         }
         if(rings)for(const side of (split?[0,1]:[0])){
            const ring=rings[side===0?this.left:1-this.left],c=v.imageToViewport(ring.x,ring.y);
            if(split){
               g.clipRect=new Rect(side===0?0:split.x,0,side===0?split.x:this.vp.width,this.vp.height);
               g.clipping=true;
            }
            g.pen=new Pen(0xff66e5f5,1.5*u,PenStyle.Dash);
            g.drawCircle(c.x,c.y,ring.r*(q.x-p.x)/rect.width);
         }
      }finally{g.popState();}
   }
   show(frames,index,fit=false) {
      const split=this.button.checked, base=frames[split?0:index], overlay=split?frames[1]:null;
      if(this.overlay!==overlay){this.cancelDrag();this.freeReduction();}
      this.overlay=overlay;this.left=index;
      if(fit){this.view.setImage(base);this.view.zoomToFit();}
      else if(this.base!==base)this.view.regenerate(base);
      this.base=base;
      this.vp.update();
   }
   bounds() {
      if(!this.overlay || !this.view.isValid)return null;
      const p=this.view.viewportToImage(0,0), q=this.view.viewportToImage(this.vp.width,0);
      if(!(q.x>p.x))return null;
      const scale=this.vp.width/(q.x-p.x), ox=-p.x*scale, oy=-p.y*scale;
      const l=Math.max(0,ox),r=Math.min(this.vp.width,ox+scale*this.overlay.width);
      const t=Math.max(0,oy),b=Math.min(this.vp.height,oy+scale*this.overlay.height);
      if(r<=l || b<=t)return null;
      const pad=Math.min(this.grip,(r-l)/4);
      const x=Math.round(ldmClamp(l+this.position*(r-l),l+pad,r-pad));
      return {l,r,t,b,x,ox,oy,scale};
   }
   hit(r,x,y){return r && y>=r.t && y<=r.b && Math.abs(x-r.x)<=this.grip;}
   slide(x){
      const r=this.bounds();
      if(!r)return;
      this.position=ldmClamp((x-this.drag-r.l)/(r.r-r.l),0,1);
      this.vp.update();
   }
   paint(g){
      const r=this.bounds(); if(!r)return;
      const {x,t,b,scale,ox,oy}=r, image=this.overlay;
      // Use ImageView's integer reduction for both frames, including images
      // whose dimensions are not an exact multiple of the reduction factor.
      const zoom=Math.round(1/scale);
      if(this.reduced && (scale>=1 || this.reduction!==zoom))this.freeReduction();
      if(scale<1 && !this.reduced){
         const im=image.toImage();
         try{this.reduced=im.render(-zoom,false,true);this.reduction=zoom;}
         finally{im.free();}
      }
      g.pushState();
      try{
         g.resetTransformation();
         g.clipRect=new Rect(this.left===0?x:0,0,this.left===0?this.vp.width:x,this.vp.height);
         g.clipping=true;
         g.translateTransformation(ox,oy);
         if(this.reduced)g.drawBitmap(0,0,this.reduced);
         else g.drawScaledBitmap(0,0,Math.round(image.width*scale),Math.round(image.height*scale),image);
      }finally{g.popState();}
      g.pushState();
      try{
         g.resetTransformation();g.antialiasing=true;
         // Keep the drag handle clear of the star at the center of the preview.
         const y=Math.round(t+(b-t)*(this.marker ? 0.12 : 0.5)),u=this.unit;
         for(const pen of [new Pen(0xda101820,3*u),new Pen(0xfffafafa,u)]){
            g.pen=pen;g.drawLine(x,t,x,b);
            if(b-t>2*this.grip)for(const d of [-1,1]){
               g.drawLine(x+d*this.grip,y,x+d*3*u,y-4*u);
               g.drawLine(x+d*this.grip,y,x+d*3*u,y+4*u);
            }
         }
      }finally{g.popState();}
   }
}

// A stage indicator stays meaningful when the optimizer converges early.
// Equal segment widths convey the order of work, not elapsed time.
class LDMProgress extends Control {
   constructor(parent){
      super(parent);
      this.stages=['stars','reference','sharpen','halo','checks'];
      this.labels=['Stars','Reference','Calibration','Halos','Checks'];
      this.setFixedHeight(this.font.lineSpacing+this.logicalPixelsToPhysical(8));
      this.toolTip='Blue marks the current stage. Trial limits are upper bounds. Reused settings do not add a BlurXTerminator run. Use Abort in the Process Console to cancel.';
      this.onPaint=()=>{
         const g=new Graphics(this),gap=this.logicalPixelsToPhysical(3);
         try{
            g.font=this.font;
            const y=Math.round((this.height+this.font.ascent-this.font.descent)/2);
            for(let i=0;i<this.count;++i){
               const x=Math.round(i*(this.width+gap)/this.count),end=Math.round((i+1)*(this.width+gap)/this.count)-gap;
               const current=i===this.index,done=i<this.index;
               g.fillRect(x,0,end,this.height,new Brush(current?0xff15659f:done?0xffc2e2da:0xffe6ebf0));
               g.pen=new Pen(current?0xffffffff:done?0xff134e43:0xff455668);
               let text=(done?'✓':String(i+1))+'  '+this.labels[i];
               if(this.font.width(text)>end-x-2*gap)text=this.labels[i];
               g.drawText(Math.round((x+end-this.font.width(text))/2),y,text);
            }
         }finally{g.end();}
      };
      this.finish();
   }
   showStage(stage){
      this.index=this.stages.indexOf(stage);
      this.count=this.referenceOnly?2:this.stages.length;
      this.show();this.update();
   }
   finish(){this.hide();this.index=-1;this.count=0;}
}

class LDMDialog extends Dialog {
   constructor(o) {
      super(); this.windowTitle='LRGB Deconvolution Match '+LDM_VERSION;
      this.analysis=null;this.frames=null;this.referenceFrames=null;this.running=false;
      this.blinking=false;this.frame=0;this.referenceFrame=1;
      this.timer=new Timer(0.75,false,this);
      this.timer.onTimeout=()=>{
         if(!this.blinking || this.running) return;
         try { this.advancePreview(); this.timer.start(); }
         catch(e) { this.stopBlink(); this.status.text='Blink stopped: '+(e.message || String(e)); }
      };
      this.intro=new Label(this); this.intro.wordWrapping=true;
      this.intro.text='Prepare registered linear Luminance and RGB images for LRGB composition, including data from different telescope setups and original pixel scales. '+
         'Deconvolve the reference, then match the other image. Create new linear images or apply the results to the inputs.';
      const labelWidth=this.font.width('Minimum Adjust Star Halos:')+8*this.displayPixelRatio;
      const fieldWidth=this.font.width('0.000')+24*this.displayPixelRatio;
      let group=(parent,title)=>{
         let g=new GroupBox(parent);g.title=title;
         g.sizer=new VerticalSizer;g.sizer.margin=10;g.sizer.spacing=8;return g;
      };
      let number=(g,label,value,lo,hi,digits)=>{
         let n=ldmNumber(g,label,value,lo,hi,digits);
         n.label.setFixedWidth(labelWidth);n.edit.setFixedWidth(fieldWidth);
         n.setFixedWidth(labelWidth+fieldWidth+Math.round(10*this.displayPixelRatio));
         g.sizer.add(n);return n;
      };
      this.imagesGroup=new Control(this);
      this.imagesGroup.sizer=new VerticalSizer;this.imagesGroup.sizer.margin=6;this.imagesGroup.sizer.spacing=8;
      this.imagesBar=new SectionBar(this,'Images');this.imagesBar.setSection(this.imagesGroup);
      this.deconvolutionSection=new Control(this);
      this.deconvolutionSection.sizer=new VerticalSizer;this.deconvolutionSection.sizer.spacing=8;
      this.deconvolutionBar=new SectionBar(this,'Deconvolution settings');this.deconvolutionBar.setSection(this.deconvolutionSection);
      this.referenceGroup=group(this.deconvolutionSection,'Reference deconvolution');
      this.otherGroup=group(this.deconvolutionSection,'Other image: halo optimization');
      this.sharedGroup=group(this.deconvolutionSection,'Shared deconvolution');
      this.lList=new ViewList(this.imagesGroup); this.lList.getMainViews(); this.lList.currentView=new View;
      this.rgbList=new ViewList(this.imagesGroup); this.rgbList.getMainViews(); this.rgbList.currentView=new View;
      if(o.l && ldmExists(View.viewById(o.l)))this.lList.currentView=View.viewById(o.l);
      if(o.rgb && ldmExists(View.viewById(o.rgb)))this.rgbList.currentView=View.viewById(o.rgb);
      this.reference=new ComboBox(this.imagesGroup);
      this.reference.addItem('Auto: smaller measured stellar FWHM');this.reference.addItem('Luminance is the sharper reference');this.reference.addItem('RGB is the sharper reference');
      this.reference.currentItem=['auto','l','rgb'].indexOf(o.reference);
      this.reference.toolTip='Auto compares baseline star FWHM on the common registered pixel grid. Select L or RGB explicitly when instrument information or image content makes that a better reference.';
      this.imagesGroup.sizer.add(ldmRow(this.imagesGroup,'Luminance:',this.lList));
      this.imagesGroup.sizer.add(ldmRow(this.imagesGroup,'RGB:',this.rgbList));
      this.imagesGroup.sizer.add(ldmRow(this.imagesGroup,'Sharper reference:',this.reference));
      this.referenceStars=number(this.referenceGroup,'Sharpen Stars:',o.referenceStars,0,LDM_MAX_STARS,2);
      this.referenceHalo=number(this.referenceGroup,'Adjust Star Halos:',o.referenceHalo,LDM_MIN_HALO,LDM_MAX_HALO,2);
      this.referenceGroup.sizer.addStretch();
      this.referenceStars.toolTip='Default Sharpen Stars is 0.50. Your chosen value is applied once to the reference and remains fixed during matching.';
      this.referenceHalo.toolTip='Default Adjust Star Halos is 0.00. Your chosen value is applied once to the reference and remains fixed during matching.';
      this.nonstellar=number(this.sharedGroup,'Sharpen Nonstellar:',o.nonstellar,0,1,2);
      this.nonstellar.toolTip='Your chosen value is fixed for both images. Automatic PSF stays enabled. Sharpen Stars is refined from measured trials, then held fixed while matching halos.';
      this.otherGroup.toolTip='Calibration starts at the reference halo setting within these limits. If too few star widths or halo profiles can be measured, the script tries another allowed halo at the same sharpening. Sharpen Stars stays fixed during the subsequent halo search. The report shows the starting and retained settings.';
      this.haloMin=number(this.otherGroup,'Minimum Adjust Star Halos:',o.haloMin,LDM_MIN_HALO,LDM_MAX_HALO,2);
      this.haloMax=number(this.otherGroup,'Maximum Adjust Star Halos:',o.haloMax,LDM_MIN_HALO,LDM_MAX_HALO,2);
      this.haloMin.toolTip=this.haloMax.toolTip=this.otherGroup.toolTip+'\n\nDefault bounds -0.50 to +0.50 allow the full supported Adjust Star Halos range on the other image. Equal bounds hold its halo setting fixed. The reference uses its own settings.';


      this.tabs=new TabBox(this);this.referencePage=new Control(this.tabs);this.previewPage=new Control(this.tabs);this.scatterPage=new Control(this.tabs);
      this.referenceViewer=new ImageView(this.referencePage);this.referenceViewer.setScaledMinSize(525,263);
      this.referenceViewer.statusMessage.wordWrapping=true;
      this.referenceViewer.scrollbox.setScaledMinSize(80,60);
      this.referenceDisplay=new CheckBox(this.referencePage);this.referenceDisplay.text='Display STF';this.referenceDisplay.checked=o.referenceDisplay;
      this.referenceDisplay.toolTip='Apply the same display transfer, derived from the original reference, to both before/after buffers. No brightness normalization and no change to output pixels.';
      let referenceTools=new HorizontalSizer;referenceTools.spacing=8;
      referenceTools.add(this.referenceDisplay);referenceTools.addStretch();
      this.referencePlayback=this.addPlayback(this.referencePage,referenceTools,this.referenceViewer);
      this.referencePage.sizer=new VerticalSizer;this.referencePage.sizer.margin=6;this.referencePage.sizer.spacing=6;
      this.referencePage.sizer.add(this.referenceViewer,100);this.referencePage.sizer.add(referenceTools);
      this.viewer=new ImageView(this.previewPage);this.viewer.setScaledMinSize(525,263);
      this.viewer.statusMessage.wordWrapping=true;
      this.viewer.scrollbox.setScaledMinSize(80,60);
      this.previewHints(false);
      this.autoDisplay=new CheckBox(this.previewPage); this.autoDisplay.text='Display STF'; this.autoDisplay.checked=o.autoDisplay;
      this.normalizeDisplay=new CheckBox(this.previewPage); this.normalizeDisplay.text='Align preview brightness'; this.normalizeDisplay.checked=o.normalizeDisplay;
      this.normalizeDisplay.toolTip='Use a positive affine scale on the L display buffer only, matching median fitted star amplitude and background to RGB Y. Output samples are untouched.';
      let display=new HorizontalSizer; display.spacing=8;
      display.add(this.autoDisplay); display.add(this.normalizeDisplay); display.addStretch();
      this.matchedPlayback=this.addPlayback(this.previewPage,display,this.viewer);
      this.previewPage.sizer=new VerticalSizer; this.previewPage.sizer.margin=6;this.previewPage.sizer.spacing=6;
      this.previewPage.sizer.add(this.viewer,100);this.previewPage.sizer.add(display);
      // The full plot and legend scroll without setting the minimum size of
      // every tab. Keep their readable canvas independent of the dialog size.
      this.scatterScroll=new ScrollBox(this.scatterPage);this.scatterScroll.autoScroll=false;
      this.scatterScroll.horizontalScrollBarVisible=this.scatterScroll.verticalScrollBarVisible=false;
      this.scatterScroll.setScaledMinSize(80,60);
      this.scatterContent=new Control(this.scatterScroll.viewport);
      this.scatter=new LDMScatter(this.scatterContent);
      this.scatter.onInspect=(key,p)=>this.inspectStar(key,p);
      this.matchSummary=new Label(this.scatterContent);this.matchSummary.wordWrapping=true;
      this.matchSummary.minHeight=3*this.font.height;
      this.rSquaredNote=new Label(this.scatterContent);this.rSquaredNote.useRichText=true;this.rSquaredNote.wordWrapping=true;
      this.rSquaredNote.text='<b>R<sup>2</sup> (coefficient of determination)</b> is the fraction of the variation in y explained by its fitted line. '+
         '1 means a perfect straight-line fit; 0 means no variation explained. A high R<sup>2</sup> does not establish equal star widths or a good LRGB match. '+
         'It is undefined when all y widths are equal.';
      this.rSquaredNote.minHeight=4*this.font.height;
      this.scatterContent.sizer=new VerticalSizer;this.scatterContent.sizer.margin=6;this.scatterContent.sizer.spacing=6;
      this.scatterContent.sizer.add(this.scatter,100);this.scatterContent.sizer.add(this.matchSummary);this.scatterContent.sizer.add(this.rSquaredNote);
      this.scatterPage.sizer=new VerticalSizer;this.scatterPage.sizer.add(this.scatterScroll,100);
      this.scatterScroll.viewport.onResize=()=>this.layoutScatter();
      this.scatterContent.onResize=()=>this.layoutScatter();
      this.scatterScroll.onHorizontalScrollPosUpdated=()=>this.positionScatter();
      this.scatterScroll.onVerticalScrollPosUpdated=()=>this.positionScatter();


      this.tabs.addPage(this.referencePage,'Reference before/after');
      this.tabs.addPage(this.previewPage,'Matched L / RGB');this.tabs.addPage(this.scatterPage,'FWHM comparison');
      this.starBar=new Control(this);
      this.starLabel=new Label(this.starBar);this.starLabel.wordWrapping=true;
      this.starLabel.toolTip='The yellow box marks the PSF fitting region. A dashed cyan circle marks the measured halo aperture in Matched L / RGB. RGB Y means extracted RGB luminance. Mismatches compare the two final images.';
      this.centerStar=ldmTool(this.starBar,':/toolbar/view-zoom.png','Center the selected star again.',()=>this.focusStar());
      this.clearStar=ldmTool(this.starBar,':/icons/close.png','Clear the selection and fit the previews to the window.',()=>this.clearInspection());
      this.starBar.sizer=new HorizontalSizer;this.starBar.sizer.spacing=6;
      this.starBar.sizer.add(this.starLabel,100);this.starBar.sizer.add(this.centerStar);this.starBar.sizer.add(this.clearStar);
      this.starBar.hide();
      this.reportGroup=new Control(this);
      this.reportGroup.sizer=new VerticalSizer;this.reportGroup.sizer.margin=6;this.reportGroup.sizer.spacing=8;
      this.reportBar=new SectionBar(this,'BlurXTerminator report');this.reportBar.setSection(this.reportGroup);
      this.reportTable=new TreeBox(this.reportGroup);this.reportTable.numberOfColumns=4;
      this.reportTable.headerVisible=true;this.reportTable.rootDecoration=false;this.reportTable.alternateRowColor=true;
      this.reportTable.setScaledFixedHeight(78);
      let headers=['Image / role','Sharpen Stars','Adjust Star Halos','Sharpen Nonstellar'];
      for(let i=0;i<headers.length;++i)this.reportTable.setHeaderText(i,headers[i]);
      this.reportTable.onResize=()=>{
         let widths=headers.slice(1).map(t=>this.reportTable.font.width(t)+24*this.displayPixelRatio);
         for(let i=1;i<4;++i)this.reportTable.setColumnWidth(i,widths[i-1]);
         this.reportTable.setColumnWidth(0,Math.max(120*this.displayPixelRatio,this.reportTable.width-widths.reduce((a,b)=>a+b,0)-8*this.displayPixelRatio));
      };
      this.reportNote=new Label(this.reportGroup);this.reportNote.wordWrapping=true;
      this.reportNote.minHeight=4*this.font.height;
      this.reportNote.toolTip='Halo mismatch compares flux-normalized outer profiles in fixed pixel apertures. Wing flux ratio is other / reference. '+
         'Halo limits: median 10%, P90 25%, no detected dark rings. FWHM limits remain 5% / 10%. A halo match alone cannot establish a full match.';
      this.reportGroup.sizer.add(this.reportTable);this.reportGroup.sizer.add(this.reportNote);
      this.progress=new LDMProgress(this);
      this.status=new Label(this);this.status.wordWrapping=true;this.status.text='Use the magnifier to deconvolve the reference or the gears to run the match.';
      this.status.minHeight=2*this.font.height;
      this.instance=ldmTool(this,':/process-interface/new-instance.png','Drag to save the current settings as a process icon.');
      this.instance.onMousePress=()=>{ldmSetParameters(this.options());this.newInstance();};
      this.referenceCalculate=ldmTool(this,':/toolbar/view-zoom.png','Deconvolve the reference and inspect its before/after preview. Available once per reference result.',()=>this.calculateReference());
      this.preview=ldmTool(this,':/icons/gears.png','Match the other image to the prepared reference. If none is prepared, calculate both stages. Click again after completion to recalculate from the selected source images.',()=>this.calculate());
      this.reset=ldmTool(this,':/process-interface/reset.png','Reset numerical and display settings, and release preview copies.',()=>this.resetSettings());
      this.saveReport=ldmTool(this,':/icons/save.png','Save the reference or full match report as Markdown (.md).'+
         (ldmLibraryAvailable()?' Choose a PixInsight library (.xpsm) to include the script setup with the report.':''),()=>this.exportReport());
      this.create=ldmTool(this,':/toolbar/image-new.png','Create linear deconvolved images in two new windows. Both inputs are preserved.',()=>this.publish());
      this.applyInputs=ldmTool(this,':/process-interface/execute.png','Apply reviewed results to both input images. Replaces their pixels with one Undo step per image.',()=>this.applyToInputs());
      this.close=ldmTool(this,':/process-interface/cancel.png','Close and release temporary preview images.',()=>this.cancel());
      this.help=ldmTool(this,':/process-interface/browse-documentation.png','Open the PIDoc user guide.',ldmShowDocumentation);
      let actions=new HorizontalSizer;actions.spacing=8;
      actions.add(this.instance);actions.add(this.referenceCalculate);actions.add(this.preview);actions.add(this.reset);
      actions.add(this.saveReport);actions.addStretch();
      actions.add(this.create);actions.add(this.applyInputs);actions.add(this.close);actions.add(this.help);
      let deconvolutionRow=new HorizontalSizer;deconvolutionRow.spacing=10;
      deconvolutionRow.add(this.referenceGroup,50);deconvolutionRow.add(this.otherGroup,50);
      this.deconvolutionSection.sizer.add(deconvolutionRow);this.deconvolutionSection.sizer.add(this.sharedGroup);
      this.sizer=new VerticalSizer;this.sizer.margin=10;this.sizer.spacing=8;
      this.sizer.add(this.intro);this.sizer.add(this.imagesBar);this.sizer.add(this.imagesGroup);
      this.sizer.add(this.deconvolutionBar);this.sizer.add(this.deconvolutionSection);
      this.sizer.add(this.tabs,100);this.sizer.add(this.starBar);this.sizer.add(this.reportBar);this.sizer.add(this.reportGroup);
      this.sizer.add(this.progress);this.sizer.add(this.status);this.sizer.add(actions);
      this.numeric=[this.referenceStars,this.referenceHalo,this.nonstellar,this.haloMin,this.haloMax];
      for(let n of this.numeric)n.onValueUpdated=()=>this.invalidate();
      this.lList.onViewSelected=this.rgbList.onViewSelected=this.reference.onItemSelected=()=>this.invalidate();
      for(let c of [this.autoDisplay,this.normalizeDisplay])c.onCheck=()=>{if(this.analysis)this.refreshDisplay();};
      this.referenceDisplay.onCheck=()=>{
         if(!this.running && this.analysis && this.analysis.referenceOutput){
            this.stopBlink();this.busy(true);
            try{this.makeReferenceFrames();}catch(e){this.status.text='Reference preview error: '+(e.message || String(e));}
            finally{this.busy(false);}
         }
      };
      this.tabs.onPageSelected=()=>{this.stopBlink();this.layoutScatter();this.scheduleLayout();};
      // Selecting a page through currentPageIndex does not emit onPageSelected.
      for(const page of [this.referencePage,this.previewPage,this.scatterPage])
         page.onShow=()=>this.updateButtons();
      this.wrappedLabels=[this.intro,this.reportNote,this.status,this.starLabel,this.matchSummary,this.rSquaredNote,
         this.referenceViewer.statusMessage,this.viewer.statusMessage];
      // Reflow after the native resize event has finished. Resizing a contained
      // dialog inside that event can leave its outer frame at the previous size.
      this.layoutTimer=new Timer(0.025,false,this);
      this.layoutTimer.onTimeout=()=>this.layoutText();
      for(let label of this.wrappedLabels)label.onResize=()=>this.scheduleLayout();
      for(let viewer of [this.referenceViewer,this.viewer]){
         viewer.sizer.setStretchFactor(viewer.scroll_Sizer,100);
         viewer.coords_Control.minHeight=viewer.font.lineSpacing+8*viewer.displayPixelRatio;
      }
      for(let bar of [this.imagesBar,this.deconvolutionBar,this.reportBar])bar.toggleSection=()=>{
         if(this.running)return;
         let width=this.width,height=this.height;
         bar.section.visible=!bar.section.visible;bar.updateIcon();
         this.ensureLayoutUpdated();this.resize(Math.max(width,this.smartMinWidth),Math.max(height,this.smartMinHeight));
      };
      this.onShow=()=>{this.layoutText();this.layoutScatter();};
      this.onResize=()=>this.scheduleLayout();
      this.onClose=()=>{if(this.running)return false;this.stopBlink();return true;};
      this.updateMeasurements();this.updateButtons();this.ensureLayoutUpdated();this.adjustToContents();
      // Preferred startup dimensions are not permanent minimum dimensions.
      // Thereafter the native layout enforces only the space needed by controls.
      this.compactSizingReady=true;
      this.referenceViewer.setMinSize(0,0);this.viewer.setMinSize(0,0);
      this.setVariableSize();this.layoutText();this.ensureLayoutUpdated();
      let scale=this.displayPixelRatio,canvas=this.referenceViewer.scrollbox;
      this.resize(Math.max(this.smartMinWidth,this.width+Math.round(525*scale)-canvas.width),
         Math.max(this.smartMinHeight,this.height+Math.round(263*scale)-canvas.height));
      this.ensureLayoutUpdated();
      // Keep input contents at their initial width, with extra room on their
      // right. Section bars, previews and report follow the dialog width.
      let settingsWidth=Math.max(this.imagesGroup.width,this.deconvolutionSection.width);
      for(let control of [this.imagesGroup,this.deconvolutionSection]){
         control.setFixedWidth(settingsWidth);this.sizer.setAlignment(control,Alignment.Left);
      }
      this.ensureLayoutUpdated();
   }
   scheduleLayout(){if(this.layoutTimer && !this.layingOutText)this.layoutTimer.start();}
   layoutText(){
      if(!this.wrappedLabels || this.layingOutText)return;this.layingOutText=true;
      try{
         for(let label of this.wrappedLabels)if(label.width>0)ldmFitLabel(label);
         for(let viewer of [this.referenceViewer,this.viewer]){
            let s=viewer.displayPixelRatio;
            viewer.toolBar_Control.minHeight=8*s+Math.max(24*s,viewer.statusMessage.minHeight);
            viewer.minHeight=Math.max(this.compactSizingReady?0:263*s,
               viewer.toolBar_Control.minHeight+68*s+viewer.coords_Control.minHeight);
         }
         // Wrapping can increase the required height during a corner drag.
         // Apply that new minimum before the bottom action row can be clipped.
         this.ensureLayoutUpdated();
         let pages=[this.referencePage,this.previewPage,this.scatterPage],page=pages[this.tabs.currentPageIndex];
         if(page.width>0 && page.height>0){
            this.tabs.minWidth=Math.max(...pages.map(p=>p.smartMinWidth))+this.tabs.width-page.width;
            this.tabs.minHeight=Math.max(...pages.map(p=>p.smartMinHeight))+this.tabs.height-page.height;
            this.ensureLayoutUpdated();
         }
         if(this.compactSizingReady)
            this.resize(Math.max(this.width,this.smartMinWidth),Math.max(this.height,this.smartMinHeight));
         // Reflow changes the plot content's minimum height even when the
         // viewport does not resize. Refresh ranges and clamp scroll positions.
         this.layoutScatter();
      }finally{this.layingOutText=false;}
   }
   positionScatter(){this.scatterContent.move(-this.scatterScroll.horizontalScrollPosition,-this.scatterScroll.verticalScrollPosition);}
   inspectStar(key,point){
      const a=this.analysis;
      if(this.running || !a || !this.referenceFrames || (key!==a.referenceKey && !this.frames))return;
      this.stopBlink();
      const star=ldmInspectedStar(a,key,point),reference=key===a.referenceKey;
      this.scatter.selected=star.index;this.scatter.highlight(null);this.scatter.update();
      this.referencePlayback.comparison.marker={...star,rings:null};
      this.matchedPlayback.comparison.marker=star;
      this.starLabel.text=star.text;this.starBar.show();
      this.tabs.currentPageIndex=reference?0:1;
      if(reference)this.showReferenceFrame(this.referencePlayback.split.checked?0:1);
      else this.showFrame(key==='rgb'?1:0);
      this.focusStar();this.updateButtons();
   }
   activeStarPreview(){
      if(this.running || this.scatter.selected===null)return null;
      const page=this.tabs.currentPageIndex;
      return page===0?this.referencePlayback.comparison:page===1?this.matchedPlayback.comparison:null;
   }
   focusStar(){
      this.activeStarPreview()?.focusStar();
   }
   clearInspection(){
      if(this.scatter.selected===null)return;
      this.scatter.selected=null;this.scatter.update();this.starBar.hide();
      this.layoutText();
      for(const {comparison} of [this.referencePlayback,this.matchedPlayback]){
         comparison.marker=null;comparison.view.zoomToFit();comparison.vp.update();
      }
      this.updateButtons();
   }
   layoutScatter(){
      if(!this.scatterContent?.sizer || this.layingOutScatter)return;this.layingOutScatter=true;
      try{
         let scroll=this.scatterScroll,view=scroll.viewport;this.scatterContent.ensureLayoutUpdated();
         let minWidth=this.scatterContent.smartMinWidth,minHeight=this.scatterContent.smartMinHeight;
         for(let pass=0;pass<2;++pass){scroll.horizontalScrollBarVisible=minWidth>view.width;scroll.verticalScrollBarVisible=minHeight>view.height;}
         let width=Math.max(view.width,minWidth),height=Math.max(view.height,minHeight);
         scroll.pageWidth=view.width;scroll.pageHeight=view.height;scroll.lineWidth=scroll.lineHeight=3*this.font.height;
         scroll.setHorizontalScrollRange(0,Math.max(0,width-view.width));scroll.setVerticalScrollRange(0,Math.max(0,height-view.height));
         this.scatterContent.resize(width,height);this.positionScatter();
      }finally{this.layingOutScatter=false;}
   }
   options() {
      let o=ldmDefaults();o.l=ldmExists(this.lList.currentView)?this.lList.currentView.id:'';
      o.rgb=ldmExists(this.rgbList.currentView)?this.rgbList.currentView.id:'';
      for(let k of ['referenceStars','referenceHalo','nonstellar','haloMin','haloMax'])o[k]=this[k].value;
      for(let k of ['autoDisplay','normalizeDisplay','referenceDisplay'])o[k]=this[k].checked;
      o.reference=['auto','l','rgb'][this.reference.currentItem];return o;
   }
   addPlayback(parent,row,viewer) {
      const reference=viewer===this.referenceViewer;
      const split=ldmTool(parent,CoreApplication.versionBuild>=1727?':/real-time-preview/split-view.png':':/icons/window-split.png',
         'Split view. '+(reference?'Compare before BXT on the left with after BXT on the right.':'Compare L on the left with extracted RGB luminance on the right.')+
         ' Drag the divider to move it. Play or Step swaps sides. Turn off to show the left frame.',()=>{
         if(!split.enabled)return;
         this.stopBlink();
         if(reference)this.showReferenceFrame(split.checked?0:this.referenceFrame);
         else this.showFrame(split.checked?0:this.frame);
      });
      split.checkable=true;
      const comparison=new LDMSplitView(viewer,split,()=>{if(this.blinking)this.stopBlink();});
      const play=ldmTool(parent,':/icons/play.png','Blink every 0.75 seconds. In Split view, swap sides. Click again to stop.',()=>{
         if(!play.enabled)return;
         if(this.blinking){this.stopBlink();return;}
         this.blinking=true;this.timer.start();this.updateButtons();
      });
      const step=ldmTool(parent,':/icons/step-forward.png','Pause blinking and switch frames or swap sides in Split view.',()=>{
         if(step.enabled){this.stopBlink();this.advancePreview();}
      });
      row.add(split);row.add(play);row.add(step);
      return {split,comparison,play,step};
   }
   updateButtons() {
      this.preview.enabled=!this.running && ldmExists(this.lList.currentView) && ldmExists(this.rgbList.currentView);
      this.referenceCalculate.enabled=this.preview.enabled && !this.analysis?.referenceOutput;
      this.saveReport.enabled=!this.running && !!this.analysis?.referenceOutput;
      let page=this.tabs.currentPageIndex;
      this.centerStar.enabled=!!this.activeStarPreview()?.canFocusStar();
      this.clearStar.enabled=!this.running;
      for(const [i,p] of [this.referencePlayback,this.matchedPlayback].entries())
         p.split.enabled=p.play.enabled=p.step.enabled=!this.running && page===i && !!(i===0?this.referenceFrames:this.frames);
      this.create.enabled=!this.running && !!(this.analysis && this.analysis.outputs);
      this.applyInputs.enabled=this.create.enabled && !this.analysis.appliedToInputs;
      this.referencePlayback.play.icon=this.scaledResource(this.blinking && page===0?':/icons/media-stop.png':':/icons/play.png');
      this.matchedPlayback.play.icon=this.scaledResource(this.blinking && page===1?':/icons/media-stop.png':':/icons/play.png');
   }
   stopBlink() {this.timer.stop();this.blinking=false;this.updateButtons();}
   advancePreview() {
      if(this.tabs.currentPageIndex===0 && this.referenceFrames)this.showReferenceFrame(1-this.referenceFrame);
      else if(this.tabs.currentPageIndex===1 && this.frames)this.showFrame(1-this.frame);
   }
   showReferenceFrame(index,fit=false) {
      if(!this.referenceFrames)return;
      this.referencePlayback.comparison.show(this.referenceFrames,index,fit);this.referenceFrame=index;
      let a=this.analysis,name=a.referenceKey==='l'?a.sourceL:a.sourceRGB+' (extracted luminance)';
      const label=['BEFORE BXT','AFTER initial BXT'];
      const sides=this.referencePlayback.split.checked?'Left · '+label[index]+' | Right · '+label[1-index]:label[index];
      this.referenceViewer.setStatusMessage(name+' | '+sides+
         (this.referenceDisplay.checked?' | shared display STF':' | linear display'));
      this.layoutText();
   }
   clearReferenceFrames() {
      this.stopBlink();this.referencePlayback.comparison.reset();this.referenceViewer.clear();
      if(this.referenceFrames)for(let b of this.referenceFrames)b.clear();
      this.referenceFrames=null;this.updateButtons();
   }
   makeReferenceFrames() {
      this.stopBlink();
      const old=this.referenceFrames;
      this.referenceFrames=ldmReferenceFrames(this.analysis,this.referenceDisplay.checked);
      try{this.showReferenceFrame(old?this.referenceFrame:1,!old);}
      finally{if(old)for(let b of old)b.clear();}
      this.updateMeasurements();
   }
   showFrame(index,fit=false) {
      if(!this.frames)return;
      this.matchedPlayback.comparison.show(this.frames,index,fit);this.frame=index;
      const ref=this.analysis.referenceKey==='l'?0:1, label=['L','RGB luminance'];
      const sides=this.matchedPlayback.split.checked?
         'Left · '+label[index]+' | Right · '+label[1-index]+' | Reference · '+label[ref]:
         (index===0?'Deconvolved L':'Extracted luminance of deconvolved RGB')+(index===ref?' [fixed reference]':' [other image]');
      this.viewer.setStatusMessage(sides+
         (this.autoDisplay.checked?' | shared display STF':' | linear display')+(this.normalizeDisplay.checked?' | preview brightness aligned':''));
      this.layoutText();
   }
   clearFrames() {
      this.stopBlink();this.matchedPlayback.comparison.reset();this.viewer.clear();
      if(this.frames)for(let b of this.frames)b.clear();this.frames=null;this.updateButtons();
   }
   invalidate() {
      if(this.running)return;
      this.clearInspection();
      this.clearFrames();this.clearReferenceFrames();if(this.analysis)this.analysis.dispose();this.analysis=null;
      this.updateMeasurements();
      this.previewHints(false);
      this.status.text='Ready to calculate.';this.updateButtons();this.scheduleLayout();
   }
   previewHints(processing) {
      if(!this.referenceFrames)this.referenceViewer.setStatusMessage(processing?
         'Preparing the reference preview...':'Select both images, then use the bottom magnifier to deconvolve the reference.');
      if(!this.frames)this.viewer.setStatusMessage(processing && !this.progress.referenceOnly?
         'Preparing the matched previews...':'Use the gears button to calculate the matched previews.');
   }
   busy(value) {
      this.running=value;
      if(!value){this.progress.finish();this.previewHints(false);}
      for(let c of [...this.numeric,this.lList,this.rgbList,this.reference,this.imagesBar,this.deconvolutionBar,this.reportBar,this.tabs,this.instance,this.reset,this.close,this.help])c.enabled=!value;
      this.updateButtons();
      this.scheduleLayout();
   }
   updateProgress(text,stage){
      if(this.progress.index<0)this.previewHints(true);
      this.progress.showStage(stage);
      this.status.text=text;this.layoutText();
      ldmAbort();
   }
   prepareReference(){
      this.analysis=new LDMAnalysis(this.lList.currentView,this.rgbList.currentView,this.options(),
         (text,stage)=>this.updateProgress(text,stage),true);
      try{
         this.updateProgress('Preparing the reference preview · 1 BXT run completed','reference');
         this.makeReferenceFrames();
      }catch(e){
         this.clearReferenceFrames();this.analysis.dispose();this.analysis=null;this.updateMeasurements();throw e;
      }
   }
   calculateReference() {
      if(!this.referenceCalculate.enabled || this.analysis?.referenceOutput)return;
      this.invalidate();this.progress.referenceOnly=true;this.busy(true);console.show();
      let abort=console.abortEnabled;console.abortEnabled=true;
      try{
         this.prepareReference();this.tabs.currentPageIndex=0;
         this.showReferenceSettings();
         this.status.text='Inspect the reference preview and FWHM comparison, then use the gears to match the other image.';
      }catch(e){this.progress.finish();this.status.text='Error: '+(e.message || String(e));new MessageBox(this.status.text,'Reference preview',StdIcon.Error,StdButton.Ok).execute();}
      finally{console.abortEnabled=abort;this.busy(false);}
   }
   updateReport(){
      let report=ldmSettingsReport(this.analysis);this.reportTable.clear();
      for(let row of report.rows){
         let node=new TreeBoxNode(this.reportTable);
         for(let i=0;i<row.cells.length;++i){node.setText(i,row.cells[i]);node.setToolTip(i,row.cells[i]);}
      }
      this.reportNote.text=report.lines.join('\n');
      this.layoutText();
   }
   showReferenceSettings(){this.updateReport();}
   calculate() {
      if(this.running)return;
      this.clearInspection();
      this.stopBlink();if(!this.analysis || this.analysis.outputs)this.invalidate();
      this.progress.referenceOnly=false;this.busy(true);console.show();
      let abort=console.abortEnabled;console.abortEnabled=true;
      try {
         if(!this.analysis)this.prepareReference();
         this.showReferenceSettings();this.analysis.match();
         this.updateProgress('Preparing matched previews · '+this.analysis.bxtRuns+' BXT runs completed','checks');
         this.updateMeasurements();
         this.updateReport();
         this.makeFrames();this.tabs.currentPageIndex=1;this.status.text=this.analysis.passed?'Measured criteria passed. Inspect the blink preview, then create new images or apply the results to the inputs.':
            'Review required: halo or FWHM criteria were not met. See the report, FWHM comparison and Process Console.';
      } catch(e) {
         this.progress.finish();
         if(this.analysis && (!this.analysis.referenceOutput || (this.analysis.outputs && !this.frames))){
            this.clearFrames();this.clearReferenceFrames();
            if(this.analysis.outputs)this.analysis.dispose();
            this.analysis=null;this.updateMeasurements();
         }
         this.status.text='Error: '+(e.message || String(e));
         new MessageBox(this.status.text,'LRGB Deconvolution Match',StdIcon.Error,StdButton.Ok).execute();
      } finally {console.abortEnabled=abort;this.busy(false);}
   }
   updateMeasurements() {
      let a=this.analysis;this.scatter.setAnalysis(a);this.updateReport();this.scheduleLayout();
      if(!a || !a.final){
         this.matchSummary.text=a?'Match the other image to add its measurements and the final comparison.':'Calculate the reference preview to measure star widths.';
         return;
      }
      let m=a.final;
      this.matchSummary.text='Final L / RGB luminance: '+m.n+' / '+m.total+' paired stars; median mismatch '+
         (100*m.median).toFixed(2)+'%; 90th percentile '+(100*m.p90).toFixed(2)+'%.\n'+
         (a.passed?'PASS: halo profiles, dark-ring and FWHM/channel checks met.':
            'REVIEW: halo or FWHM/channel checks not all met. See the report and Process Console.');
   }
   makeFrames() {
      this.stopBlink();
      const old=this.frames;
      this.frames=ldmFrames(this.analysis,this.options());
      try{this.showFrame(old?this.frame:0,!old);}
      finally{if(old)for(let b of old)b.clear();}
   }
   refreshDisplay() {
      if(this.running || !this.analysis || !this.analysis.outputs)return;this.stopBlink();this.busy(true);
      try {this.makeFrames();}catch(e){this.status.text='Preview error: '+(e.message || String(e));}
      finally{this.busy(false);}
   }
   reportFileDialog() {
      const file=new SaveFileDialog;
      file.caption=ldmLibraryAvailable()?'Save LRGB report or library':'Save LRGB Deconvolution Match report';
      const formats=[['Markdown report','.md']];
      if(ldmLibraryAvailable())formats.push(['PixInsight library with setup and report','.xpsm']);
      file.filters=formats;
      file.selectedFileExtension='.md';file.overwritePrompt=true;
      return file;
   }
   exportReport() {
      if(this.running || !this.analysis?.referenceOutput)return;
      this.stopBlink();
      try{
         const file=this.reportFileDialog();
         if(!file.execute())return;
         this.busy(true);
         let kind;
         try{kind=ldmWriteReport(this.analysis,file.filePath,{autoDisplay:this.autoDisplay.checked,
            normalizeDisplay:this.normalizeDisplay.checked,referenceDisplay:this.referenceDisplay.checked});}
         finally{this.busy(false);}
         this.status.text='Saved '+(this.analysis.outputs?'match':'reference')+' '+kind+' to '+file.filePath;
      }catch(e){
         new MessageBox(e.message || String(e),'Save LRGB report',StdIcon.Error,StdButton.Ok).execute();
      }
      this.scheduleLayout();
   }
   publish() {
      if(this.running || !this.analysis || !this.analysis.outputs)return;
      this.stopBlink();this.busy(true);
      try {
         let names=this.analysis.publish();
         this.status.text='Created '+names.join(' and ')+'. Both are linear. '+(this.analysis.passed?'':'Review the halo report and FWHM comparison before combining.');
      }catch(e){this.status.text='Create failed: '+(e.message || String(e));}
      finally{this.busy(false);}
   }
   applyToInputs() {
      if(this.running || !this.analysis || !this.analysis.outputs || this.analysis.appliedToInputs)return;
      this.stopBlink();this.busy(true);
      try {
         let names=this.analysis.applyToInputs();
         this.status.text='Applied to '+names.join(' and ')+'. Undo is available in each image; no files were saved. '+
            (this.analysis.passed?'':'Review the halo report and FWHM comparison before combining.');
      }catch(e){this.status.text='Apply failed: '+(e.message || String(e));}
      finally{this.busy(false);}
   }
   resetSettings() {
      this.invalidate();let o=ldmDefaults();
      for(let k of ['referenceStars','referenceHalo','nonstellar','haloMin','haloMax'])this[k].setValue(o[k]);
      for(let k of ['autoDisplay','normalizeDisplay','referenceDisplay'])this[k].checked=o[k];this.reference.currentItem=0;
      this.lList.currentView=new View;this.rgbList.currentView=new View;
      this.updateButtons();this.ensureLayoutUpdated();
   }
   dispose() {this.layoutTimer.stop();this.clearFrames();this.clearReferenceFrames();if(this.analysis)this.analysis.dispose();this.analysis=null;}
}

function ldmMain() {
   CoreApplication.ensureMinimumVersion(1,9,5);
   if(Parameters.isViewTarget)throw new Error('Run this script globally; it needs both L and RGB main images.');
   let o;
   try {o=ldmDefaults();}
   catch(e) {
      new MessageBox((e.message || String(e))+'\n\nNo images have been changed.',
         'LRGB Deconvolution Match - BlurXTerminator',StdIcon.Warning,StdButton.Ok).execute();
      return;
   }
   for(let k of Object.keys(o))if(Parameters.has(k))
      o[k]=typeof o[k]==='boolean'?Parameters.getBoolean(k):typeof o[k]==='number'?Parameters.getReal(k):Parameters.getString(k);
   let dialog=new LDMDialog(o);try{dialog.execute();}finally{dialog.dispose();}
}
#ifndef LDM_LIBRARY
ldmMain();
#endif
