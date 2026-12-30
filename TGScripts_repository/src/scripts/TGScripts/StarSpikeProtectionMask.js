#engine v8

/* Star Spike Protection Mask 1.16.8
 * Curvelet assist and Local contrast require PixInsight 1.9.6 build 1727.
 * TG Scripts menu package. Runtime target: PixInsight with V8.
 * Pipeline: source snapshot -> connected cores -> measured spikes -> mask -> blur.
 * Works on actual image samples, not the ScreenTransferFunction display.
 * Outputs a Float32 protection mask or a median-filled image. Applying removal
 * to the source is an explicit, undoable operation.
 */
#ifndef SPM_LIBRARY
#feature-id StarSpikeProtectionMask : TG Scripts > StarSpikeProtectionMask
#feature-info Creates soft protection masks for bright stars and diffraction spikes.
#endif
#include <pjsr/controls/ImageView.js>

var SPM_SCRIPT_FILE = #__FILE__;
var SPM_VERSION = "1.16.8";

/** Locate the help page in the deployment tree or a portable script folder. */
function SPMDocumentationPath() {
   var dir=File.extractDrive(SPM_SCRIPT_FILE)+File.extractDirectory(SPM_SCRIPT_FILE);
   var help="/doc/scripts/StarSpikeProtectionMask/StarSpikeProtectionMask.html";
   var deployed=File.fullPath(dir+"/../../.."+help);
   return File.exists(deployed)?deployed:dir+help;
}

/** Open the bundled PIDoc page in PixInsight's own modal documentation browser. */
function SPMShowDocumentation() {
   var path=SPMDocumentationPath();
   if(File.exists(path))Dialog.openBrowser(path,"Star Spike Protection Mask — TG Scripts");
   else if(!Dialog.browseScriptDocumentation("StarSpikeProtectionMask"))
      new MessageBox("Documentation was not found. Keep the supplied doc folder beside StarSpikeProtectionMask.js.",
         "Star Spike Protection Mask",StdIcon.Warning,StdButton.Ok).execute();
}

/** Render actual samples to a display bitmap without modifying image selections.
 * Used for the mask and for source comparisons with STF switched off.
 * @param {Image} image Source or completed mask image.
 * @returns {Bitmap} Independent full-resolution 8-bit display representation.
 */
function SPMPreviewBitmap(image) {
   image.pushSelections();
   try {image.resetSelections();return image.render();}
   finally {image.popSelections();}
}

/** Apply the black-protects mask in sample space.
 * White keeps the original, black substitutes the full-image channel median,
 * and gray interpolates. Alpha channels are preserved. Work in bounded strips. */
function SPMFillMaskedSamples(image,mask,medians,checkAbort) {
   const w=image.width,h=image.height,rows=Math.min(h,Math.max(1,Math.floor(262144/w)));
   const weights=new Float32Array(w*rows),samples=new Float64Array(w*rows);
   for(let y=0;y<h;y+=rows) {
      if(checkAbort)checkAbort();
      const bottom=Math.min(h,y+rows),rect=new Rect(0,y,w,bottom),n=w*(bottom-y);
      mask.getSamples(weights,rect,0);
      let first=0;
      while(first<n && weights[first]>=1)++first;
      if(first===n)continue;
      for(let c=0;c<medians.length;++c) {
         image.getSamples(samples,rect,c);
         const median=medians[c];
         for(let i=first;i<n;++i)if(weights[i]<1)
            samples[i]=weights[i]*samples[i]+(1-weights[i])*median;
         image.setSamples(samples,rect,c);
      }
   }
}

function SPMChannelMedians(image) {
   const rect=new Rect(0,0,image.width,image.height);
   return Array.from({length:image.numberOfNominalChannels},(_,c)=>image.median(rect,c,c));
}

/** Median-fill an independent, source-format image or commit one undoable
 * pixel edit. The generated protection mask defines the complete footprint.
 * Restore the view's selections and any attached mask on success or failure. */
function SPMRemoveSpikes(source,mask,inPlace) {
   const im=source.image,sourceWindow=source.window;
   if(im.width!==mask.width || im.height!==mask.height || mask.numberOfChannels!==1)
      throw new Error("The protection mask does not match the source image.");
   let win=sourceWindow;
   if(!inPlace) {
      const base=source.id+"_spikes_removed";
      let id=base,n=1;
      while(!ImageWindow.windowById(id).isNull)id=base+"_"+n++;
      win=new ImageWindow(im.width,im.height,im.numberOfChannels,im.bitsPerSample,im.isReal,im.isColor,id);
   }
   const target=win.mainView,maskEnabled=win.maskEnabled;
   // A native commit or cancellation may replace the view's Image object,
   // so its selection stack alone cannot restore the user's original selections.
   const selections=inPlace?{
      selectedRect:im.selectedRect,selectedPoint:im.selectedPoint,
      selectedChannel:im.firstSelectedChannel,lastSelectedChannel:im.lastSelectedChannel,
      rangeClipLow:im.rangeClipLow,rangeClipHigh:im.rangeClipHigh,
      lowRangeClippingEnabled:im.lowRangeClippingEnabled,highRangeClippingEnabled:im.highRangeClippingEnabled
   }:null;
   let processing=false;
   try {
      if(inPlace && maskEnabled)win.maskEnabled=false;
      target.beginProcess(inPlace?UndoFlag.PixelData:UndoFlag.NoSwapFile);processing=true;
      const image=target.image;
      image.resetSelections();
      if(!inPlace)image.assign(im,new Rect(0,0,im.width,im.height),0,im.numberOfChannels-1);
      SPMFillMaskedSamples(image,mask,SPMChannelMedians(image),SPMCheckAbort);
      SPMCheckAbort();
      target.endProcess();processing=false;
      if(!inPlace) {
         win.rgbWorkingSpace=sourceWindow.rgbWorkingSpace;
         win.keywords=sourceWindow.keywords;
         win.setResolution(sourceWindow.horizontalResolution,sourceWindow.verticalResolution,sourceWindow.metricResolution);
         for(const id of source.properties) {
            const attributes=source.propertyAttributes(id);
            if((attributes&PropertyAttribute.Storable) && !(attributes&PropertyAttribute.Reserved) && !id.startsWith("AstrometricSolution:"))
               target.setPropertyValue(id,source.propertyValue(id),source.propertyType(id),attributes);
         }
         if(sourceWindow.hasAstrometricSolution)win.copyAstrometricSolution(sourceWindow);
         target.stf=source.stf;
      }
      return win;
   } catch(error) {
      try {if(processing)target.cancelProcess();}
      finally {if(!inPlace)win.forceClose();}
      throw error;
   } finally {
      if(inPlace) {
         if(maskEnabled)win.maskEnabled=true;
         Object.assign(target.image,selections);
      }
   }
}

/** Cache the mask and one pair of source-derived frames for the current
 * display settings. Blink, pan and divider movement reuse these bitmaps.
 * The removal uses the finished mask and the original channel medians. */
class SPMPreviewFrames {
   constructor(view,mask) {
      const source=view.image;
      source.pushSelections();
      try {source.resetSelections();this.source=new Image(source);}
      finally {source.popSelections();}
      this.mask=new Image(mask);
      this.maskBitmap=SPMPreviewBitmap(mask);
      const neutral=[.5,0,1,0,1],stf=view.stf;
      this.stretch=stf.some(row=>row.some((v,i)=>v!==neutral[i]))?stf:null;
      this.medians=null;
      this.cache={};
   }
   bitmap(kind,useSTF,localContrast=false) {
      if(kind==="mask")return this.maskBitmap;
      if(this.cache.stf!==useSTF || this.cache.contrast!==localContrast)
         this.cache={stf:useSTF,contrast:localContrast};
      if(this.cache[kind])return this.cache[kind];
      if(kind==="source" && !useSTF && !localContrast)
         return this.cache.source=SPMPreviewBitmap(this.source);
      const display=new Image;
      try {
         const src=this.source,rect=new Rect(0,0,src.width,src.height);
         display.assign(src,rect,0,src.numberOfChannels-1);
         if(kind==="removed") {
            if(!this.medians)
               this.medians=SPMChannelMedians(src);
            SPMFillMaskedSamples(display,this.mask,this.medians);
         }
         if(useSTF) {
            if(!this.stretch)this.stretch=src.computeAutoStretch();
            display.applyDisplayFunction(this.stretch);
         }
         // Work in display space, after any stretch and before 8-bit rendering.
         // Favor extended bright detail, suppress pixel noise and protect cores.
         // Only this temporary copy is filtered, never the source or mask.
         if(localContrast) {
            display.lastSelectedChannel=display.numberOfNominalChannels-1;
            display.localLaplacianFilter({amount:1,minScale:8,maxScale:128,
               edgeThreshold:.32,brightStructures:.7,midtonesProtection:.25,
               highlightProtection:true,noiseThreshold:1.5});
            display.resetSelections();
         }
         return this.cache[kind]=display.render();
      } finally {display.free();}
   }
   free() {
      this.source.free();this.mask.free();this.maskBitmap=null;this.cache={};
   }
}

/** User settings. Lengths/areas are in original-image pixels; intensities are
 * normalized actual samples, not STF display values. Core area is a brightness
 * proxy for saturated stars, never a calibrated magnitude. Process instances
 * persist these values; a fresh menu launch uses the defaults below.
 * @constructor
 */
function SPMOptions() {
   this.minArea = 100;
   this.coreThreshold = 0.60;
   this.adaptThresholds = true;
   this.minArms = 2;
   this.spikeContrast = 0.025;
   this.curveletAssist = false;
   this.autoAngle = true;
   this.angleDegrees = 0;
   this.maxLength = 600;
   this.coreRadiusPercent = 100;
   this.growRadius = 0;
   this.blurSigma = 0;
   this.saveAsXisf = true;
   this.sourceSTF = false;
   this.localContrast = false;
   this.blinkInterval = .75;
   this.compareRemoval = false;
   this.splitView = false;
   this.splitPosition = .5;
   this.sourceId = "";
}

/** Explicit instance schema: exclude caches, native views and pixel data.
 * Typed getters preserve booleans and numerical precision across icon saves.
 * Missing keys retain defaults, allowing older instances to load new options.
 */
var SPM_PARAMETER_TYPES = {
   minArea:"number",coreThreshold:"number",adaptThresholds:"boolean",
   minArms:"number",spikeContrast:"number",curveletAssist:"boolean",autoAngle:"boolean",angleDegrees:"number",
   maxLength:"number",
   coreRadiusPercent:"number",growRadius:"number",blurSigma:"number",saveAsXisf:"boolean",
   sourceSTF:"boolean",localContrast:"boolean",blinkInterval:"number",compareRemoval:"boolean",
   splitView:"boolean",splitPosition:"number",sourceId:"string"
};
SPMOptions.prototype.exportParameters=function() {
   SPMValidate(this);
   Parameters.clear();
   Parameters.set("spmSchemaVersion",11);
   for(var key in SPM_PARAMETER_TYPES)Parameters.set(key,this[key]);
};
SPMOptions.prototype.importParameters=function() {
   if(Parameters.has("spmSchemaVersion")&&Parameters.getInteger("spmSchemaVersion")>11)
      throw new Error("This instance requires a newer version of Star Spike Protection Mask.");
   for(var key in SPM_PARAMETER_TYPES)if(Parameters.has(key)) {
      var type=SPM_PARAMETER_TYPES[key];
      this[key]=type=="boolean"?Parameters.getBoolean(key):
         type=="string"?Parameters.getString(key):Parameters.getReal(key);
   }
   // Schema 1 stored separate enable flags. Collapse disabled options to zero,
   // preserving enabled strengths. Missing flags keep
   // defaults. Obsolete peak, padding, feather and halo-floor keys are ignored;
   // version 1.5 always measures luminance profiles, including for older icons.
   if(!Parameters.has("spmSchemaVersion")||Parameters.getInteger("spmSchemaVersion")<2) {
      if(Parameters.has("requireSpikes")&&!Parameters.getBoolean("requireSpikes"))this.minArms=0;
      if(Parameters.has("blurWholeMask"))
         this.blurSigma=Parameters.getBoolean("blurWholeMask")?
            (Parameters.has("blurSigma")?Parameters.getReal("blurSigma"):2):0;
   }
   // Existing icons store cutoffs in absolute sample units.
   if(Parameters.has("coreThreshold")&&!Parameters.has("adaptThresholds"))this.adaptThresholds=false;
   SPMValidate(this);
};

/** Resolve an instance's saved main view without silently choosing a different
 * image when the saved source is closed. A view-target invocation overrides it.
 */
function SPMResolveSource(o,targetView) {
   if(targetView&&!targetView.isNull) {
      if(!targetView.isMainView)throw new Error("Apply this instance to a main image, not a preview.");
      return targetView;
   }
   if(o.sourceId.length) {
      var saved=View.viewById(o.sourceId);
      return saved&&!saved.isNull&&saved.isMainView?saved:null;
   }
   return ImageWindow.activeWindow.isNull?null:ImageWindow.activeWindow.mainView;
}

/** Pump native UI events and honor the Process Console Abort request. */
function SPMCheckAbort() {
   CoreApplication.processEvents();
   if ( console.abortRequested ) throw new Error("Mask creation cancelled.");
}
function SPMHasCurvelets() {
   return typeof Image.curveletBandNoise==="function";
}
function SPMHasLocalContrast() {
   const probe=new Image;
   try {return typeof probe.localLaplacianFilter==="function";}
   finally {probe.free();}
}
/** Interpolated quantile of a small sample list. Sorts v in place; empty => 0. */
function SPMQuantile(v, q) {
   if (!v.length) return 0;
   v.sort(function(a,b){return a-b;});
   var p=(v.length-1)*q, i=Math.floor(p), t=p-i;
   return v[i]*(1-t)+v[Math.min(i+1,v.length-1)]*t;
}
/** Cubic smoothstep complement: 1 inside, 0 beyond width; zero width is hard. */
function SPMFade(d, width) {
   if (d<=0) return 1;
   if (width<=0 || d>=width) return 0;
   var t=d/width;
   return 1-t*t*(3-2*t);
}
/** Reject invalid settings before allocating image-sized buffers. */
function SPMValidate(o) {
   function range(k,lo,hi) {
      if (!isFinite(o[k]) || o[k]<lo || o[k]>hi)
         throw new Error("Invalid setting: "+k);
   }
   range('minArea',1,10000); range('coreThreshold',0.0001,0.9999);
   range('minArms',0,4);
   range('spikeContrast',0.0001,.3); range('angleDegrees',0,90);
   range('maxLength',30,3000); range('growRadius',0,12);
   range('blurSigma',0,25); range('coreRadiusPercent',10,200);
   range('blinkInterval',.1,10); range('splitPosition',0,1);
   ['minArea','minArms','maxLength','growRadius'].forEach(function(k){
      if(Math.floor(o[k])!=o[k])throw new Error("Expected an integer setting: "+k);
   });
}

/** Snapshot native CIE Y luminance using the source RGB working space.
 * A grayscale source is copied directly. Explicit full-image rectangles and
 * saved selections ignore any ROI and leave the source and its STF untouched.
 * Native temporary luminance storage is released even on extraction failure.
 */
function SPMEngine(view, options) {
   SPMValidate(options);this.o=options;
   var im=view.image;
   if(im.isComplex)throw new Error("Complex images are not supported.");
   this.width=im.width;this.height=im.height;this.sourceId=view.id;
   this.a=new Float32Array(this.width*this.height);
   var rect=new Rect(0,0,this.width,this.height),luminance=null;
   im.pushSelections();
   try {
      im.resetSelections();
      if(im.isColor) {
         luminance=new Image;im.getLuminance(luminance,rect);
         luminance.getSamples(this.a,rect,0);
      } else im.getSamples(this.a,rect,0);
      for(var i=0;i<this.a.length;++i) {
         if(!isFinite(this.a[i]))throw new Error("Source contains non-finite luminance samples.");
         this.a[i]=Math.max(0,Math.min(1,this.a[i]));
      }
   } finally {if(luminance)luminance.free();im.popSelections();}
   SPMCheckAbort();this.candidates=[];this.stars=[];this.angle=0;
   this.useCurvelets=options.curveletAssist && SPMHasCurvelets();
   if(options.curveletAssist && !this.useCurvelets)
      console.warningln("Curvelet assist requires PixInsight 1.9.6 build 1727. Using standard spike detection.");
   this.calibrateCutoffs();
}
/** Estimate the sky and bright-star scale without applying a stretch to the
 * image. Stratified samples bound the cost even on a full luminance master.
 * The noise floor prevents a blank or nearly uniform field from setting both
 * cutoffs to zero. A bright field can still use the full input range. */
SPMEngine.prototype.calibrateCutoffs=function() {
   var o=this.o;
   this.coreLevel=o.coreThreshold;
   this.armFloor=o.spikeContrast;
   if(o.adaptThresholds) {
      var stride=Math.max(1,Math.floor(Math.sqrt(this.a.length/200000)));
      var samples=[];
      for(var y=0;y<this.height;y+=stride)
         for(var x=Math.floor(y/stride)%stride;x<this.width;x+=stride)
            samples.push(this.a[y*this.width+x]);
      var sky=SPMQuantile(samples,.5);
      this.adaptiveSky=sky;
      var bright=samples[Math.floor(.999*samples.length)];
      var noise=(samples[Math.floor(.75*samples.length)]-samples[Math.floor(.25*samples.length)])/1.349;
      var scale=Math.max(bright-sky,12*noise,0.0001);
      this.coreLevel=Math.min(1,sky+Math.max(5*noise,o.coreThreshold*scale));
      // The brightest cores set the core threshold. A few high peaks can be
      // much brighter than the diffraction pattern. Use both bright-tail
      // levels for the arms, with the measured sky noise as the lower bound.
      const shoulder=Math.max(samples[Math.floor(.995*samples.length)]-sky,12*noise,.0001);
      this.armFloor=Math.max(noise,.5*o.spikeContrast*Math.sqrt(scale*shoulder),1e-6);
   }
   console.writeln("Core cutoff: "+this.coreLevel.toFixed(6)+"; spike contrast: "+this.armFloor.toFixed(6));
};
/** Smooth luminance-to-protection response, with zero at the noise threshold.
 * Strong signal receives full protection; faint wings fade with their signal.
 */
function SPMResponse(signal,low,high) {
   var t=Math.max(0,Math.min(1,(signal-low)/Math.max(1e-8,high-low)));
   return t*t*(3-2*t);
}
/** Bilinear subpixel sampling. Out-of-frame samples return NaN, not black. */
SPMEngine.prototype.sample=function(x,y) {
   var w=this.width,h=this.height;
   if (x<0 || y<0 || x>w-1 || y>h-1) return NaN;
   var ix=Math.floor(x), iy=Math.floor(y), fx=x-ix, fy=y-iy;
   var jx=Math.min(ix+1,w-1), jy=Math.min(iy+1,h-1), a=this.a;
   return (a[iy*w+ix]*(1-fx)+a[iy*w+jx]*fx)*(1-fy)
        +(a[jy*w+ix]*(1-fx)+a[jy*w+jx]*fx)*fy;
};
/** Smooth with separable [1,2,1]/4, then label 8-connected bright components.
 * Accumulate weighted centers, unsmoothed peaks, areas and edge flags. A growing
 * integer queue bounds flood-fill overhead. Reject extended nonstellar regions.
 * @returns {Array} Candidate records, ordered by decreasing bright-core area.
 */
SPMEngine.prototype.findCores=function() {
   console.writeln("Detecting bright star cores...");
   var w=this.width,h=this.height,n=w*h,o=this.o,a=this.a;
   // Small separable smoothing suppresses individual hot pixels. The cutoff
   // area is the number of pixels above coreThreshold after this smoothing.
   var temp=new Float32Array(n), s=new Float32Array(n);
   for (var y=0;y<h;++y) {
      var row=y*w;
      for (var x=0;x<w;++x)
         temp[row+x]=.25*a[row+Math.max(0,x-1)]+.5*a[row+x]+.25*a[row+Math.min(w-1,x+1)];
      if ((y&255)==0) SPMCheckAbort();
   }
   var flags=new Uint8Array(n);
   for (var y=0;y<h;++y) {
      var row=y*w,prev=Math.max(0,y-1)*w,next=Math.min(h-1,y+1)*w;
      for (var x=0;x<w;++x) {
         var p=row+x;
         s[p]=.25*temp[prev+x]+.5*temp[p]+.25*temp[next+x];
         flags[p]=s[p]>=this.coreLevel ? 1 : 0;
      }
      if ((y&255)==0) SPMCheckAbort();
   }
   temp=null;
   var queue=new Int32Array(4096), found=[];
   for (var p=0;p<n;++p) {
      if ((p&1048575)==0) SPMCheckAbort();
      if (!flags[p]) continue;
      var level=flags[p],head=0,tail=1;queue[0]=p;flags[p]=0;
      var area=0,sx=0,sy=0,sxx=0,syy=0,sxy=0,weight=0,peak=0,smoothedPeak=0,x0=w,y0=h,x1=0,y1=0;
      while (head<tail) {
         var k=queue[head++],yy=Math.floor(k/w),xx=k-yy*w,v=s[k];
         ++area;sx+=xx*v;sy+=yy*v;weight+=v;peak=Math.max(peak,a[k]);
         smoothedPeak=Math.max(smoothedPeak,v);
         sxx+=xx*xx*v;syy+=yy*yy*v;sxy+=xx*yy*v;
         x0=Math.min(x0,xx);x1=Math.max(x1,xx);y0=Math.min(y0,yy);y1=Math.max(y1,yy);
         for (var dy=-1;dy<=1;++dy) for (var dx=-1;dx<=1;++dx) {
            if ((!dx&&!dy)||xx+dx<0||xx+dx>=w||yy+dy<0||yy+dy>=h) continue;
            var q=k+dy*w+dx;
            if (flags[q]!==level) continue;
            flags[q]=0;
            if (tail==queue.length) {
               var grown=new Int32Array(Math.min(n,queue.length*2));
               for(var qi=0;qi<tail;++qi)grown[qi]=queue[qi];queue=grown;
            }
            queue[tail++]=q;
         }
         if ((head&65535)==0) SPMCheckAbort();
      }
      if (area>=o.minArea) {
         var cx=sx/weight,cy=sy/weight;
         var vx=sxx/weight-cx*cx,vy=syy/weight-cy*cy,cov=sxy/weight-cx*cy;
         var spread=Math.sqrt((vx-vy)*(vx-vy)+4*cov*cov);
         var edge=x0==0||y0==0||x1==w-1||y1==h-1;
         var radius=Math.sqrt(area/Math.PI);
         var thinExtent=Math.max(x1-x0,y1-y0)>4*radius;
         // Elongated galaxy nuclei can mimic a pair of collinear arms.
         // Keep clipped stars and honor explicit core-only selection.
         var elongated=o.adaptThresholds&&o.minArms>0&&!edge&&
                       (vx+vy+spread>3*(vx+vy-spread) || thinExtent);
         var oversized=area>100000 || x1-x0>=Math.max(512,w*.15) || y1-y0>=Math.max(512,h*.15);
         if(elongated || oversized) {
            // In a sparse field, a bright core and its dimmer arms can all
            // exceed the sky-based cutoff. Re-segment just this component at
            // the requested fraction of its resolved peak. Other stars keep
            // their original sensitivity. Each component gets one retry.
            if(level===1 && o.adaptThresholds) {
               var localCutoff=this.adaptiveSky+o.coreThreshold*(smoothedPeak-this.adaptiveSky);
               if(localCutoff>this.coreLevel) {
                  for(var j=0;j<tail;++j)if(s[queue[j]]>=localCutoff)flags[queue[j]]=2;
                  --p; // The original seed was the earliest pixel of this component.
               }
            }
            continue;
         }
         if(edge && thinExtent) {
            // A bright inward arm can pull the centroid far from the clipped
            // core. Start the edge fit on the brighter part of that component.
            var halfPeak=(this.coreLevel+smoothedPeak)/2,bx=0,by=0,total=0;
            for(var j=0;j<tail;++j) {
               var q=queue[j],excess=s[q]-halfPeak;
               if(excess>0){bx+=(q%w)*excess;by+=Math.floor(q/w)*excess;total+=excess;}
            }
            if(total>0){cx=bx/total;cy=by/total;}
         }
         found.push({x:cx,y:cy,area:area,peak:peak,radius:radius,edge:edge});
      }
   }
   this.candidates=found.sort(function(a,b){return b.area-a.area;});
   console.writeln(found.length+" cores meet the area and intensity cutoffs.");
   return found;
};
/** Compare the central ridge with flanks on the same circle around the star.
 * Equal radii prevent a round stellar halo from looking like four spikes. */
SPMEngine.prototype.strip=function(star,angle,r) {
   var cs=Math.cos(angle),sn=Math.sin(angle),line=[],side=[];
   var bx=star.x+r*cs,by=star.y+r*sn;
   for (var t=-1;t<=1;++t) {
      var v=this.sample(bx-t*sn,by+t*cs);if(isFinite(v))line.push(v);
   }
   if (line.length<2) return null;
   for (var offset=6;offset<=14;offset+=4) {
      var t=Math.min(offset,r*.55),along=Math.sqrt(r*r-t*t);
      for(var sign=-1;sign<=1;sign+=2) {
         var v=this.sample(star.x+along*cs-sign*t*sn,star.y+along*sn+sign*t*cs);
         if(isFinite(v))side.push(v);
      }
   }
   if (!side.length) return null;
   var signal=0;for(var k=0;k<line.length;++k)signal+=line[k];signal/=line.length;
   return {value:signal,excess:signal-SPMQuantile(side,.5)};
};
/** Robust sum of positive contrast on four orthogonal rays outside the core. */
SPMEngine.prototype.angleScore=function(star,angle) {
   var start=Math.max(18,star.radius*1.8),score=0;
   for (var arm=0;arm<4;++arm) {
      var values=[];
      for (var r=start;r<start+54;r+=3) {
         var p=this.strip(star,angle+arm*Math.PI/2,r);
         if (p) values.push(p.excess);
      }
      if(values.length>=5)score+=Math.max(0,SPMQuantile(values,.5));
   }
   return score;
};
/** Find a shared orientation from up to ten large, non-clipped candidates.
 * Search [0,90) at 2-degree steps, then refine at 0.25 degrees. Both orthogonal
 * axes represent the same diffraction pattern. Manual mode bypasses this search.
 */
SPMEngine.prototype.findAngle=function() {
   if (!this.o.autoAngle) return this.angle=this.o.angleDegrees*Math.PI/180;
   var stars=this.candidates.filter(function(s){return !s.edge;}).slice(0,10);
   if(!stars.length)stars=this.candidates.slice(0,10);
   var best=0,bestScore=-1;
   for(var deg=0;deg<90;deg+=2) {
      var score=0;
      for(var k=0;k<stars.length;++k)score+=this.angleScore(stars[k],deg*Math.PI/180);
      if(score>bestScore){bestScore=score;best=deg;}
      SPMCheckAbort();
   }
   var center=best;
   for(var deg=center-2;deg<=center+2;deg+=.25) {
      var score=0;
      for(var k=0;k<stars.length;++k)score+=this.angleScore(stars[k],deg*Math.PI/180);
      if(score>bestScore){bestScore=score;best=deg;}
   }
   this.angle=((best%90)+90)%90*Math.PI/180;
   console.writeln("Measured spike-axis angle: "+(this.angle*180/Math.PI).toFixed(2)+" degrees (image coordinates).");
   return this.angle;
};
/** Correct a clipped core's biased centroid by fitting the visible spike rays.
 * Coarse/fine coordinate descent can place the physical center outside the frame.
 * Updates star.x/star.y in place; no object coordinates are manually hard-coded.
 */
SPMEngine.prototype.refineEdge=function(star) {
   if(!star.edge)return;
   // A core clipped by a frame boundary has a biased centroid. Fit the visible
   // spike ridges around it, allowing the physical center to be just off-frame.
   var span=Math.min(45,star.radius),angle=this.angle;
   for(var iteration=0;iteration<2;++iteration)for(var axis=0;axis<2;++axis) {
      var initial=axis==0?star.x:star.y,best=initial,bscore=-1;
      var step=iteration==0?2:.5,range=iteration==0?span:3;
      for(var d=-range;d<=range;d+=step) {
         if(axis==0)star.x=initial+d;else star.y=initial+d;
         var score=this.angleScore(star,angle);
         if(score>bscore){bscore=score;best=initial+d;}
      }
      if(axis==0)star.x=best;else star.y=best;
   }
};
/** Confirm the acquired arm has a narrow transverse peak. A galaxy's smooth
 * bulge or a gradient can outshine distant sky without forming a ridge. Compare
 * the line with each near flank separately and with both far flanks. Keeping
 * all five samples at equal radius cancels even a steep circular stellar halo.
 * A fixed offset per trial tolerates subpixel centering errors without letting
 * the line bend toward nearby stars. This test only establishes the arm; its
 * faint outer extent is measured independently. */
SPMEngine.prototype.hasSpikeRidge=function(star,angle,start,end) {
   const cs=Math.cos(angle),sn=Math.sin(angle);
   const engine=this;
   function onCircle(r,t) {
      const u=Math.sqrt(r*r-t*t);
      return engine.sample(star.x+u*cs-t*sn,star.y+u*sn+t*cs);
   }
   const last=Math.min(end,start+72),window=Math.min(12,last-start+1);
   if(window<5)return false;
   let measurable=false;
   for(const offset of [0,-1,1]) {
      const left=[],right=[],broad=[];
      for(let r=start;r<=last;++r) {
         const near=Math.min(4.5,r*.25),line=onCircle(r,offset);
         left.push(line-onCircle(r,offset-near));
         right.push(line-onCircle(r,offset+near));
         broad.push(line-(onCircle(r,offset-2*near)+onCircle(r,offset+2*near))/2);
         const n=left.length;
         if(n<window || ((n-window)%3!==0 && r!==last))continue;
         const l=[],h=[],b=[];
         for(let j=n-window;j<n;++j)if(isFinite(left[j])&&isFinite(right[j])&&isFinite(broad[j])) {
            l.push(left[j]);h.push(right[j]);b.push(broad[j]);
         }
         if(l.length<Math.max(5,Math.ceil(.75*window)))continue;
         measurable=true;
         const narrow=Math.min(SPMQuantile(l,.5),SPMQuantile(h,.5));
         // A wide, smooth maximum changes roughly four times as much at twice
         // the distance. A narrow spike has already lost most of its contrast
         // at the near flanks. Use the weaker side to reject one-sided slopes.
         if(narrow>=Math.max(.5*this.armFloor,.4*Math.max(0,SPMQuantile(b,.5))+.2*this.armFloor))return true;
      }
   }
   // A clipped core may have an arm running along the frame boundary, with
   // one entire flank off-image. Retain its original directional measurement.
   return star.edge && !measurable;
};

/** Refine the angle, test directional evidence, measure arm lengths and halo.
 * Five of seven samples must support acquisition; tracking allows a short gap.
 * Each arm is independent: no opposite-arm extrapolation or tip padding.
 * Adds angle, lengths[4], evidence[4], arms, truncated, drawSpikes and maskRadius.
 * @returns {Boolean} Whether the core satisfies the requested spike criterion.
 */
SPMEngine.prototype.measureStar=function(star) {
   var o=this.o,start=Math.ceil(Math.max(7,star.radius*1.1));
   this.refineEdge(star);
   var angle=this.angle,bs=this.angleScore(star,angle);
   if(o.autoAngle)for(var deg=-2;deg<=2;deg+=.4) {
      var ang=this.angle+deg*Math.PI/180,score=this.angleScore(star,ang);
      if(score>bs){bs=score;angle=ang;}
   }
   star.angle=angle;star.lengths=[];star.evidence=[];star.arms=0;star.truncated=false;
   for(var arm=0;arm<4;++arm) {
      // Seed on five supported samples in seven. Once acquired, follow weaker
      // continuous signal and allow short gaps. No pixels are filled across a
      // gap unless the transverse measurement finds signal there.
      var recent=[],end=0,strongest=0,firstStrip=start;
      var armAngle=angle+arm*Math.PI/2,cs=Math.cos(armAngle),sn=Math.sin(armAngle);
      var seedRange=Math.max(30,Math.ceil(star.radius));
      for(var r=start;r<=o.maxLength;++r) {
         var p=this.strip(star,armAngle,r);
         if(!p) {
            if(!star.edge || recent.length)break;
            // A fitted center can be off-frame. Search until the first usable
            // strip, unless its three-pixel ridge is already pointing away.
            var x=star.x+r*cs,y=star.y+r*sn;
            if((x < -1 && cs<=0)||(x>this.width && cs>=0)||
               (y < -1 && sn<=0)||(y>this.height && sn>=0))break;
            continue;
         }
         if(!recent.length)firstStrip=r;
         recent.push(p.excess);
         if(recent.length>7)recent.shift();
         if(recent.length===7) {
            var sorted=recent.slice().sort(function(a,b){return a-b;});
            var threshold=end?this.armFloor*.65:this.armFloor;
            if(sorted[2]>=threshold) {
               strongest=Math.max(strongest,sorted[2]);
               for(var j=6;j>=0;--j)if(recent[j]>=threshold){end=r-6+j;break;}
            }
         }
         if(end?r-end>=18:r-firstStrip>=seedRange)break;
      }
      if(end>0 && !this.hasSpikeRidge(star,armAngle,firstStrip,end)){end=0;strongest=0;}
      star.evidence.push(strongest);star.lengths.push(end);
      if(end>0)++star.arms;
   }
   if(star.arms<o.minArms)return false;
   star.drawSpikes=star.arms>0;
   // Robust circular halo extent, rejecting neighboring stars through medians.
   var radial=[],maxHalo=Math.min(300,Math.max(100,Math.ceil(star.radius*4)));
   for(var r=1;r<=maxHalo;++r) {
      var vals=[];
      for(var j=0;j<80;++j) {
         var t=j*Math.PI/40,v=this.sample(star.x+r*Math.cos(t),star.y+r*Math.sin(t));
         if(isFinite(v))vals.push(v);
      }
      radial.push(vals.length?SPMQuantile(vals,.5):NaN);
   }
   var outer=radial.slice(Math.floor(maxHalo*.8)).filter(function(v){return isFinite(v);});
   star.background=SPMQuantile(outer,.5);
   star.coreProfile=[this.sample(star.x,star.y)].concat(radial);
   var deviations=outer.map(function(v){return Math.abs(v-star.background);});
   star.floor=Math.max(this.armFloor,Math.min(o.spikeContrast,.025*(star.peak-star.background)),3*1.4826*SPMQuantile(deviations,.5));
   // The radial median excludes narrow spikes and neighboring point sources.
   // It bounds the core footprint; actual local luminance supplies its shape.
   star.maskRadius=maxHalo;
   for(var r=Math.max(1,Math.floor(star.radius));r<maxHalo-2;++r)
      if(radial[r]-star.background<star.floor && radial[r+1]-star.background<star.floor) {
         star.maskRadius=r+1;break;
      }
   this.measureProfiles(star);
   // Tip tracing can shorten an arm at a gap or extend it into faint light.
   // Apply the one-pixel warning tolerance to all four final lengths.
   star.truncated=star.lengths.some(length=>length>0 && length>=o.maxLength-1);
   return true;
};
/** Limit the measured light to a straight arm. A transverse slice alone
 * cannot distinguish a connected field star from a widening of the spike.
 * Estimate a single slope from many slices, then bound the width using
 * both sides of the line and the typical width away from each slice. */
function SPMConstrainArm(data,length,width,coreRadius) {
   if(length<=0)return;
   const stride=2*width+1;
   const left=new Int16Array(length+1),right=new Int16Array(length+1);
   const slopes=[];
   const fitStart=Math.max(8,Math.ceil(coreRadius));
   for(let r=0;r<=length;++r) {
      const row=r*stride;
      let lo=width+1,hi=-width-1;
      for(let t=-width;t<=width;++t)if(data[row+width+t]>=.15) {
         lo=Math.min(lo,t);hi=t;
      }
      left[r]=lo;right[r]=hi;
      if(r>=fitStart && hi>=lo && lo>-width && hi<width)
         slopes.push((lo+hi)/(2*r));
   }
   // The model passes through the measured star center. A local round
   // source cannot pull one section of it sideways.
   const slope=slopes.length>=5?SPMQuantile(slopes,.5):0;
   const halfWidths=new Float32Array(length+1);
   for(let r=0;r<=length;++r) {
      const axis=slope*r;
      halfWidths[r]=Math.min(axis-left[r],right[r]-axis);
   }
   const neighborhood=Math.max(16,2*width);
   for(let r=0;r<=length;++r) {
      const axis=slope*r;
      const reference=[];
      for(let j=Math.max(0,r-neighborhood);j<=Math.min(length,r+neighborhood);j+=2)
         if(Math.abs(j-r)>=neighborhood/3 && halfWidths[j]>=0)
            reference.push(halfWidths[j]);
      // Keep subpixel edges and slow width changes. For a source centered
      // on the axis, longitudinal support limits even a symmetric bulge.
      let radius=Math.max(0,halfWidths[r])+1;
      if(reference.length>=3)radius=Math.min(radius,SPMQuantile(reference,.5)+1);
      for(let t=-width;t<=width;++t) {
         const feather=Math.max(0,Math.min(1,radius+.5-Math.abs(t-axis)));
         data[r*stride+width+t]*=feather;
      }
   }
}

/** Fit the straight axis of an established arm using its measured bright part.
 * Block medians keep a single field star from steering the fit. Allow a small
 * intercept because a bright core's photocenter can be offset from the ridge. */
function SPMTipAxis(data,width,start,end) {
   const stride=2*width+1,blocks=[];
   for(let first=start;first+11<=end;first+=12) {
      const centers=[];
      for(let r=first;r<first+12;++r) {
         const row=r*stride+width;
         let lo=-width,hi=width;
         while(lo<=hi && data[row+lo]<.4)++lo;
         while(hi>=lo && data[row+hi]<.4)--hi;
         if(lo<=hi && lo>-width && hi<width)centers.push((lo+hi)/2);
      }
      if(centers.length>=6)blocks.push({r:first+5.5,t:SPMQuantile(centers,.5)});
   }
   if(blocks.length<3)return null;
   const slopes=[];
   for(let i=0;i<blocks.length;++i)for(let j=i+1;j<blocks.length;++j) {
      const distance=blocks[j].r-blocks[i].r;
      if(distance>=(end-start)/4)slopes.push((blocks[j].t-blocks[i].t)/distance);
   }
   if(!slopes.length)return null;
   const fit=SPMQuantile(slopes,.5);
   const offset=Math.max(-2.5,Math.min(2.5,SPMQuantile(blocks.map(b=>b.t-fit*b.r),.5)));
   return {offset:offset,slope:SPMQuantile(blocks.map(b=>(b.t-offset)/b.r),.5)};
}

/** Refine the tip direction on the outer ridge. A subpixel error in the
 * bright inner fit can miss a long, thin extension many pixels farther out.
 * Compare straight lines through the same measured ridge point, allowing a
 * small centroid uncertainty. Cap each block's vote to reject field stars. */
SPMEngine.prototype.refineTipAxis=function(star,cs,sn,axis,length) {
   const pivot=.6*length,atPivot=axis.offset+axis.slope*pivot;
   const trials=[axis],scores=[0];
   // The bright inner width fit can be biased by a star on one side.
   // Also test rays through the core without forcing that fitted pivot.
   for(let deg=-1;deg<=1;deg+=.25) {
      trials.push({offset:0,slope:Math.tan(deg*Math.PI/180)});scores.push(0);
   }
   for(let offset=-2.5;offset<=2.5;offset+=.5) {
      trials.push({offset:offset,slope:(atPivot-offset)/pivot});scores.push(0);
   }
   const end=Math.min(this.o.maxLength,length+Math.min(110,.6*length));
   for(let first=Math.ceil(.45*length);first+7<=end;first+=8) {
      let flankDifference=0;
      const contrasts=trials.map((line,i)=>{
         let sum=0;
         for(let r=first;r<first+8;++r) {
            const t=line.offset+r*line.slope;
            const x=star.x+r*cs-t*sn,y=star.y+r*sn+t*cs;
            const ridge=(this.sample(x-sn,y+cs)+2*this.sample(x,y)+this.sample(x+sn,y-cs))/4;
            const left=this.sample(x-5*sn,y+5*cs),right=this.sample(x+5*sn,y-5*cs);
            sum+=ridge-(left+right)/2;
            if(i===0)flankDifference+=Math.abs(left-right)/8;
         }
         return sum/8;
      });
      if(!contrasts.every(isFinite))continue;
      const middle=SPMQuantile(contrasts.slice(),.5),scale=Math.max(this.armFloor,Math.abs(middle));
      // A bright field star on one side can pull the fitted axis toward it
      // for the entire remaining length. Give clean sections the vote.
      if(flankDifference>3*scale)continue;
      for(let i=0;i<trials.length;++i)scores[i]+=Math.max(-.4,Math.min(.4,(contrasts[i]-middle)/scale));
   }
   return trials[scores.indexOf(Math.max.apply(null,scores))];
};

const SPM_TIP_SKY_OFFSETS=[-15,-10,-6,6,10,15];
const SPM_TIP_BLOCK=8; // number of longitudinal samples in a tip section group

/** Opposite strips have the same mean on a linear sky. When a star
 * distorts those means, estimate the gradient from the darker flank.
 * The strip order is significant here, before any median sorts it. */
function SPMTipSky(sky,floor) {
   const pairs=[0,1,2].map(i=>(sky[i]+sky[5-i])/2);
   const contaminated=Math.max(...pairs)-Math.min(...pairs)>2*floor;
   const span=SPM_TIP_SKY_OFFSETS[5]-SPM_TIP_SKY_OFFSETS[3];
   const left=(sky[2]-sky[0])/span,right=(sky[5]-sky[3])/span;
   const side=sky[0]+sky[1]+sky[2]<sky[3]+sky[4]+sky[5]?0:3;
   const slope=contaminated?(side===0?left:right):(left+right)/2;
   return {contaminated,side,slope};
}

/** Compare the ridge with six parallel sky strips. Each group averages eight
 * longitudinal samples. Their median rejects compact sources, and the scatter
 * of the sky strips accounts for locally correlated noise. Measure the width
 * on both sides of the fitted line to exclude off-axis stars. */
SPMEngine.prototype.tipSection=function(star,cs,sn,axis,r,span) {
   const t=axis.offset+r*axis.slope;
   if(!isFinite(this.sample(star.x+r*cs-t*sn,star.y+r*sn+t*cs)))return null;
   const cuts=[],deviations=[];
   const start=Math.min(r-span/2,this.o.maxLength-23);
   for(let first=start;first<start+span;first+=SPM_TIP_BLOCK) {
      const sums=new Float64Array(15);
      let count=0;
      for(let j=first;j<first+SPM_TIP_BLOCK;++j) {
         if(j<0 || j>this.o.maxLength)continue;
         const center=axis.offset+j*axis.slope;
         const bx=star.x+j*cs-center*sn,by=star.y+j*sn+center*cs;
         // A complete set of sky strips keeps edge truncation from biasing the result.
         if(!isFinite(this.sample(bx-15*sn,by+15*cs)) ||
            !isFinite(this.sample(bx+15*sn,by-15*cs)))continue;
         for(let t=-4;t<=4;++t)sums[t+4]+=this.sample(bx-t*sn,by+t*cs);
         for(let k=0;k<6;++k)sums[9+k]+=this.sample(bx-SPM_TIP_SKY_OFFSETS[k]*sn,by+SPM_TIP_SKY_OFFSETS[k]*cs);
         ++count;
      }
      if(count<6)continue;
      let sky=Array.from(sums.slice(9),v=>v/count);
      // If a field star covers one flank, keep the three samples on the
      // other side only when they agree after projection onto the axis.
      const {contaminated,side,slope}=SPMTipSky(sky,this.armFloor);
      if(contaminated) {
         const clean=sky.slice(side,side+3).map((v,i)=>v-slope*SPM_TIP_SKY_OFFSETS[side+i]);
         if(Math.max(...clean)-Math.min(...clean)<this.armFloor)sky=clean;
      }
      const background=SPMQuantile(sky,.5);
      for(const v of sky)deviations.push(Math.abs(v-background));
      cuts.push(Array.from(sums.slice(0,9),v=>v/count-background));
   }
   if(cuts.length<3)return null;
   const floor=Math.max(.25*this.armFloor,3*1.4826*SPMQuantile(deviations,.5)/Math.sqrt(cuts.length));
   const center=cut=>(cut[3]+2*cut[4]+cut[5])/4;
   const signal=SPMQuantile(cuts.map(center),.5);
   const prominence=SPMQuantile(cuts.map(c=>center(c)-(c[0]+c[8])/2),.5);
   if(signal<.65*floor || prominence<.35*floor)return null;
   if(r===this.o.maxLength && center(cuts[cuts.length-1])<.35*floor)return null;
   const weights=[SPMResponse(signal,.4*floor,2.4*floor)];
   for(let t=1;t<=3;++t) {
      const faintSide=Math.min(SPMQuantile(cuts.map(c=>c[4-t]),.5),SPMQuantile(cuts.map(c=>c[4+t]),.5));
      weights.push(Math.min(weights[t-1],SPMResponse(faintSide,.55*floor,2.4*floor)));
   }
   weights.push(0);
   return {weights:weights,confirmed:signal>=floor && prominence>=.65*floor};
};

/** Remove the transverse sky slope before testing continuity. Only the
 * original two-sided contrast can establish an endpoint. */
SPMEngine.prototype.tipSample=function(star,cs,sn,axis,r) {
   const t=axis.offset+r*axis.slope,x=star.x+r*cs-t*sn,y=star.y+r*sn+t*cs;
   const ridge=(this.sample(x-sn,y+cs)+2*this.sample(x,y)+this.sample(x+sn,y-cs))/4;
   const sky=SPM_TIP_SKY_OFFSETS.map(d=>this.sample(x-d*sn,y+d*cs));
   if(!isFinite(ridge) || !sky.every(isFinite))return null;
   const {contaminated,slope}=SPMTipSky(sky,this.armFloor);
   const level=sky.map((v,i)=>v-slope*SPM_TIP_SKY_OFFSETS[i]).sort((a,b)=>a-b);
   return {contrast:ridge-SPMQuantile(sky,.5),support:ridge-(level[0]+level[1])/2,contaminated};
};

/** Require local support in the unfiltered image before consulting a wider
 * window. A bright inner arm can still dominate that window after the ridge
 * has ended. A compact peak on the line can also dominate a short average. */
SPMEngine.prototype.hasTipSignal=function(star,cs,sn,axis,r) {
   const values=[];
   for(let j=r-4;j<=Math.min(r+11,this.o.maxLength);++j) {
      const sample=this.tipSample(star,cs,sn,axis,j);
      if(sample)values.push(sample.contrast);
   }
   if(values.length<8)return false;
   const median=SPMQuantile(values,.5);
   // The quantile sorts in place. Ignore a single hot pixel when testing
   // whether a compact peak dominates the surrounding faint ridge.
   const peak=values[values.length-2];
   return median>=.3*this.armFloor && peak<=Math.max(6*this.armFloor,4*median);
};

/** Filter one small region around a marginal tip. Keep the original pixel
 * grid and leave a margin around the strip to avoid filtering its boundary.
 * Nearby sections share this tile. The native image is never a user view. */
SPMEngine.prototype.curveletTile=function(star,cs,sn,axis,r) {
   const reach=48,ahead=r+reach/2,t=axis.offset+ahead*axis.slope;
   const w=Math.min(192,this.width),h=Math.min(192,this.height);
   const x0=Math.max(0,Math.min(this.width-w,Math.round(star.x+ahead*cs-t*sn-w/2)));
   const y0=Math.max(0,Math.min(this.height-h,Math.round(star.y+ahead*sn+t*cs-h/2)));
   const samples=new Float32Array(w*h),rect=new Rect(0,0,w,h);
   for(let y=0;y<h;++y) {
      const first=(y0+y)*this.width+x0;
      samples.set(this.a.subarray(first,first+w),y*w);
   }
   SPMCheckAbort();
   const image=new Image(w,h);
   try {
      image.setSamples(samples,rect,0);
      // Suppress noise at the three finest scales, preserving the residual.
      image.curveletFilter([[2.35],[2.35],[2.35],[0,1,1]],0,16);
      image.getSamples(samples,rect,0);
   } finally {image.free();}
   SPMCheckAbort();
   // Reuse the normal strip sampler with tile-local coordinates and the
   // source's calibrated contrast floor. No second detector pass is needed.
   const tile=Object.create(SPMEngine.prototype);
   tile.width=w;tile.height=h;tile.a=samples;
   tile.armFloor=this.armFloor;tile.o=this.o;
   tile.origin={x:star.x-x0,y:star.y-y0};
   tile.last=r+reach;
   return tile;
};

/** Walk the original ridge once, before promoting marginal sections. Wide
 * windows can contain both the inner arm and a detached star. Stop at a
 * full interval of sky so neither can lend support across that gap. */
SPMEngine.prototype.boundTipSections=function(star,cs,sn,axis,length,sections) {
   const recent=[],support=[],floor=.25*this.armFloor;
   const block=SPM_TIP_BLOCK;
   let r=Math.max(0,length-6),end=length,lastBright=length;
   for(let i=0;i<sections.length;++i) {
      const section=sections[i];
      if(section.r<=length){section.end=section.r;continue;}
      for(;r<=section.r;++r) {
         const sample=this.tipSample(star,cs,sn,axis,r);
         const contrast=sample?sample.contrast:0;
         recent.push(contrast);
         if(recent.length>7)recent.shift();
         if(r<=length)continue;
         // Even the darker sky estimate must show light through the gap.
         // Cap each vote so a hot pixel or a star's wing cannot carry a block.
         support.push(sample?Math.max(0,Math.min(floor,sample.support)):0);
         if(support.length>block)support.shift();
         if(support.length===block && support.reduce((a,b)=>a+b,0)<block*.5*floor) {
            sections.length=i;
            return;
         }
         // Noise can lift the optimistic estimate. Before accepting a sudden
         // bright peak, check the preceding block outside the peak's own
         // wings for a ridge measured against both sides of the sky.
         if(contrast>=4*this.armFloor) {
            if(r-lastBright>2*block && this.tipGap(star,cs,sn,axis,r-2*block)) {
               while(sections.length && sections[sections.length-1].r>r-block)sections.pop();
               return;
            }
            lastBright=r;
         }
         if(contrast>=.5*floor && recent.length===7 && SPMQuantile(recent.slice(),.5)>=floor)end=r;
      }
      section.end=end;
   }
};

/** A signed average distinguishes noise from sustained faint light. Use
 * the cleaner sky estimate only where a star distorts the opposite pairs.
 * Require a full block so missing samples at a frame edge are not sky. */
SPMEngine.prototype.tipGap=function(star,cs,sn,axis,first) {
   let sum=0;
   for(let j=first;j<first+SPM_TIP_BLOCK;++j) {
      const sample=this.tipSample(star,cs,sn,axis,j);
      if(!sample)return false;
      const signal=sample.contaminated?sample.support:sample.contrast;
      sum+=Math.max(-this.armFloor,Math.min(this.armFloor,signal));
   }
   return sum<SPM_TIP_BLOCK*.125*this.armFloor;
};

/** Augment the outer part of an independently acquired arm. Interpolate the
 * narrow measured cross-sections, with zero weight at unsupported sections.
 * Adjacent windows overlap. Advance a window width before declaring a long
 * arm lost; one nearby star can obscure several consecutive measurements. */
SPMEngine.prototype.traceTip=function(star,arm,data,width,cs,sn) {
   const length=star.lengths[arm],fitStart=Math.ceil(Math.max(12,star.radius*1.6));
   if(length<fitStart+48)return {data:data,width:width};
   const innerAxis=SPMTipAxis(data,width,fitStart,length);
   if(!innerAxis)return {data:data,width:width};
   const start=Math.max(fitStart,Math.floor(length*.55)),step=10,sections=[];
   // Two long windows give an outer fit enough baseline to distinguish small
   // slopes. On shorter arms keep the brighter inner fit and the shorter window.
   const longArm=length>=144,span=longArm?72:40;
   const axis=longArm?this.refineTipAxis(star,cs,sn,innerAxis,length):innerAxis;
   // The initial seven-sample acquisition can carry a bright end onto
   // noise and then pick up a second star. Check sharp drops in the outer
   // window before trusting that length as the start of the faint search.
   let brightRun=0;
   for(let r=Math.max(start,length-span);r<=Math.min(length+1,this.o.maxLength-SPM_TIP_BLOCK+1);++r) {
      const sample=this.tipSample(star,cs,sn,axis,r);
      if(brightRun>=SPM_TIP_BLOCK && sample && sample.contrast<this.armFloor &&
         this.tipGap(star,cs,sn,axis,r)) {
         star.lengths[arm]=r-1;
         return {data:data,width:width};
      }
      brightRun=sample && sample.contrast>=4*this.armFloor?brightRun+1:0;
   }
   let misses=0;
   for(let r=start;r<=this.o.maxLength;r=Math.min(this.o.maxLength,r+step)) {
      const cut=this.tipSection(star,cs,sn,axis,r,span);
      sections.push({r:r,cut:cut});
      if(cut && cut.confirmed)misses=0;else ++misses;
      if((r>=length && misses*step >= (longArm?span:2*step)) || r===this.o.maxLength)break;
      if((sections.length&15)===0)SPMCheckAbort();
   }
   while(sections.length && !sections[sections.length-1].cut)sections.pop();
   this.boundTipSections(star,cs,sn,axis,length,sections);
   // Only revisit marginal sections in the original search. A filtered hit
   // must never restart the search and connect a detached star across a gap.
   if(this.useCurvelets && Math.min(this.width,this.height)>=32) {
      let tile=null;
      for(let i=0;i<sections.length;++i) {
         const {r,cut}=sections[i];
         if(r<length || !cut || cut.confirmed || !this.hasTipSignal(star,cs,sn,axis,r))continue;
         if(!tile || r>tile.last)tile=this.curveletTile(star,cs,sn,axis,r);
         const support=tile.tipSection(tile.origin,cs,sn,axis,r,32);
         if(support && support.confirmed)cut.confirmed=true;
      }
   }
   let last=sections.length-1;
   while(last>=1 && !sections[last].cut?.confirmed)--last;
   if(last<1)return {data:data,width:width};
   const tip=sections[last].end;
   const newLength=Math.max(length,tip);
   const newWidth=Math.max(width,Math.ceil(Math.max(Math.abs(axis.offset+axis.slope*start),
                                                     Math.abs(axis.offset+axis.slope*tip)))+4);
   const stride=2*newWidth+1,oldStride=2*width+1;
   let out=data;
   if(newLength>length || newWidth>width) {
      out=new Float32Array((newLength+1)*stride);
      if(newWidth===width)out.set(data);
      else for(let r=0;r<=length;++r)out.set(data.subarray(r*oldStride,(r+1)*oldStride),r*stride+newWidth-width);
   }
   const zero=[0,0,0,0,0];
   for(let i=0;i<=last;++i) {
      const cut=sections[i].cut;
      // A marginal cross-section contributes only between two confirmations.
      const bracketed=i>0 && i<last && sections[i-1].cut && sections[i-1].cut.confirmed &&
                                       sections[i+1].cut && sections[i+1].cut.confirmed;
      sections[i].weights=cut && (cut.confirmed || bracketed)?cut.weights:zero;
   }
   for(let i=1;i<=last;++i) {
      const a=sections[i-1],b=sections[i],left=a.weights,right=b.weights;
      for(let r=a.r;r<=Math.min(b.r,tip);++r) {
         const axisT=axis.offset+axis.slope*r,f=(r-a.r)/(b.r-a.r);
         const fade=Math.min(1,(r-start)/step,tip===this.o.maxLength?1:(tip-r)/step);
         for(let t=Math.ceil(axisT-4);t<=Math.floor(axisT+4);++t) {
            const d=Math.abs(t-axisT),k=Math.min(3,Math.floor(d)),g=d-k;
            const v=(1-g)*((1-f)*left[k]+f*right[k])+g*((1-f)*left[k+1]+f*right[k+1]);
            const index=r*stride+newWidth+t;
            out[index]=Math.max(out[index],fade*v);
         }
      }
   }
   star.lengths[arm]=newLength;
   return {data:out,width:newWidth};
};

/** Measure signed transverse luminance profiles at every pixel along each arm.
 * Seven along-axis samples reject isolated noise. Outer strips estimate local
 * background and MAD noise; only the component touching the central ridge is
 * retained, excluding detached neighbors. No minimum geometric width is drawn.
 * The finite width cap is a search bound, not an output width.
 */
SPMEngine.prototype.measureProfiles=function(star) {
   var width=Math.min(32,Math.max(12,Math.ceil(star.radius))),stride=2*width+1;
   star.profileWidth=width;star.profiles=[];
   for(var arm=0;arm<4;++arm) {
      var length=Math.floor(star.lengths[arm]),data=new Float32Array((length+1)*stride);
      var angle=star.angle+arm*Math.PI/2,cs=Math.cos(angle),sn=Math.sin(angle);
      for(var r=0;length>0&&r<=length;++r) {
         var bx=star.x+r*cs,by=star.y+r*sn,side=[];
         for(var sign=-1;sign<=1;sign+=2)for(var t=width+3;t<=width+9;t+=2) {
            var v=this.sample(bx-sign*t*sn,by+sign*t*cs);if(isFinite(v))side.push(v);
         }
         if(side.length<3)continue;
         // Remove the smooth stellar halo as well as local sky, so the spike
         // component cannot repaint a wide core when Core radius is reduced.
         var radial=star.coreProfile[Math.min(r,star.coreProfile.length-1)];
         var background=Math.max(SPMQuantile(side,.25),isFinite(radial)?radial:star.background);
         var center=SPMQuantile(side.slice(),.5);
         var deviations=[];
         for(var j=0;j<side.length;++j)deviations.push(Math.abs(side[j]-center));
         var mad=SPMQuantile(deviations,.5);
         var floor=Math.max(.65*this.armFloor,1.4826*mad),cut=[],peak=-1,ridge=0;
         for(var t=-width;t<=width;++t) {
            var local=[];
            // Seven longitudinal samples improve sensitivity to a narrow
            // faint line. The median suppresses isolated pixels and noise.
            for(var dr=-3;dr<=3;++dr) {
               var v=this.sample(bx+dr*cs-t*sn,by+dr*sn+t*cs);
               if(isFinite(v))local.push(v);
            }
            var signal=local.length>=4?Math.max(0,SPMQuantile(local,.5)-background):0;
            cut.push(signal);
            if(Math.abs(t)<=2&&signal>peak){peak=signal;ridge=t+width;}
         }
         if(peak<=floor)continue;
         var left=ridge,right=ridge;
         while(left>0&&cut[left-1]>floor)--left;
         while(right<stride-1&&cut[right+1]>floor)++right;
         for(var j=left;j<=right;++j)data[r*stride+j]=SPMResponse(cut[j],floor,2*floor);
         if((r&127)==0)SPMCheckAbort();
      }
      // Where a bright halo hides the ridge, carry only the measured inner
      // cross-section toward the centre, gated by actual stellar light. A
      // shorter Core radius still controls the rest of the central profile.
      var innerLimit=Math.min(length,Math.ceil(star.radius*2+8));
      var anchor=0;
      for(var r=1;r<=innerLimit;++r) {
         var row=r*stride+width;
         if(Math.max(data[row-1],data[row],data[row+1])>=.5){anchor=r;break;}
      }
      if(anchor>1) {
         for(var r=0;r<anchor;++r)for(var t=-width;t<=width;++t) {
            var index=r*stride+t+width,anchorValue=data[anchor*stride+t+width];
            if(anchorValue<=data[index])continue;
            var luminance=this.sample(star.x+r*cs-t*sn,star.y+r*sn+t*cs);
            if(isFinite(luminance))data[index]=Math.max(data[index],anchorValue*
               SPMResponse(luminance-star.background,this.armFloor,2*this.armFloor));
         }
      }
      // Restore short dropouts only between supported samples on the same
      // transverse track. Never extrapolate a tip or a missing opposite arm.
      for(var col=0;col<stride;++col) {
         var last=-1;
         for(var r=0;r<=length;++r) {
            var weight=data[r*stride+col];
            if(weight<.25)continue;
            if(last>=0&&r-last<=7) {
               var lower=Math.min(weight,data[last*stride+col]);
               for(var j=last+1;j<r;++j)data[j*stride+col]=Math.max(data[j*stride+col],lower);
            }
            last=r;
         }
      }
      SPMConstrainArm(data,length,width,star.radius);
      const profile=this.traceTip(star,arm,data,width,cs,sn);
      star.profileWidth=Math.max(star.profileWidth,profile.width);
      star.profiles.push(profile);
   }
};
/** Bilinear lookup of measured protection in an arm's local coordinates. */
function SPMArmValue(star,arm,along,across) {
   var profile=star.profiles[arm],w=profile.width,stride=2*w+1,length=Math.floor(star.lengths[arm]);
   if(length<=0||along<0||along>length||Math.abs(across)>w)return 0;
   var x=across+w,y=along,ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;
   var jx=Math.min(ix+1,2*w),jy=Math.min(iy+1,length),a=profile.data;
   return (a[iy*stride+ix]*(1-fx)+a[iy*stride+jx]*fx)*(1-fy)+
      (a[jy*stride+ix]*(1-fx)+a[jy*stride+jx]*fx)*fy;
}
/** A round star superposed on a stronger star's spike can borrow both halves
 * of that line and pass the arm-count test. Require evidence on the other
 * axis before adding its own core. The stronger arm still covers the overlap.
 * Candidates are processed in descending bright-core area. */
function SPMBorrowsSpike(star,owners) {
   if(!star.arms)return false;
   for(const owner of owners) {
      const dx=star.x-owner.x,dy=star.y-owner.y;
      const cs=Math.cos(owner.angle),sn=Math.sin(owner.angle);
      const u=dx*cs+dy*sn,v=dy*cs-dx*sn;
      const horizontal=Math.abs(u)>=Math.abs(v);
      const arm=horizontal?(u>=0?0:2):(v>=0?1:3);
      const along=horizontal?Math.abs(u):Math.abs(v);
      const across=horizontal?(u>=0?v:-v):(v>=0?-u:u);
      if(along>owner.lengths[arm] || Math.abs(across)>owner.profileWidth+1)continue;
      // Allow subpixel registration error, but require actual protection
      // on the parent's arm at the suspect location.
      if(Math.max(SPMArmValue(owner,arm,along,across-1),SPMArmValue(owner,arm,along,across),
                  SPMArmValue(owner,arm,along,across+1))<.15)continue;
      const ownerAngle=owner.angle+arm*Math.PI/2;
      const independent=star.lengths.some((length,k)=>
         length>0 && Math.abs(Math.sin(star.angle+k*Math.PI/2-ownerAngle))>.5);
      if(!independent)return true;
   }
   return false;
}
/** Populate candidates and selected stars; report counts and length-limit hits. */
SPMEngine.prototype.analyze=function() {
   this.findCores();this.stars=[];
   if(!this.candidates.length)return this.stars;
   this.findAngle();
   console.writeln("Measuring diffraction spikes...");
   for(var i=0;i<this.candidates.length;++i) {
      const candidate=this.candidates[i];
      if(this.measureStar(candidate) && (this.o.minArms===0 || !SPMBorrowsSpike(candidate,this.stars)))
         this.stars.push(candidate);
      // PixInsight's console is not a terminal: a carriage return does not
      // reliably replace a progress line. Emit complete, newline-ended updates.
      var measured=i+1;
      if(measured%25==0||measured==this.candidates.length)
         console.writeln("Measured "+measured+" / "+this.candidates.length);
      if((i%25)==0)SPMCheckAbort();
   }
   console.writeln("Selected "+this.stars.length+" stars.");
   var capped=this.stars.filter(function(s){return s.truncated;}).length;
   if(capped)console.warningln(capped+" stars have spikes reaching the length limit. Consider increasing Maximum spike length.");
   return this.stars;
};
/** Expand black protection by an exact integer-radius digital disk.
 * This is grayscale dilation of the protection weights (1-mask), equivalently
 * grayscale erosion/minimum filtering of the black-protects mask itself.
 * One full-strength pass preserves gray weights; it does not threshold, rescale,
 * change the selected stars, or alter image dimensions. Zero is an exact bypass.
 * Runs after the core/spike union and before optional Gaussian smoothing.
 */
function SPMGrowMask(win,radius) {
   if(radius===0)return;
   if(!isFinite(radius)||Math.floor(radius)!==radius||radius<0||radius>12)
      throw new Error("Growth radius must be an integer from 0 to 12 pixels.");
   SPMCheckAbort();
   var size=2*radius+1,disk=[];
   for(var y=-radius;y<=radius;++y)for(var x=-radius;x<=radius;++x)
      disk.push(x*x+y*y<=radius*radius?1:0);
   var grow=new MorphologicalTransformation;
   grow.operator=MorphologicalTransformation.Erosion;
   grow.interlacingDistance=1;grow.lowThreshold=0;grow.highThreshold=0;
   grow.numberOfIterations=1;grow.amount=1;grow.selectionPoint=.5;
   grow.structureName="Star protection growth disk";
   grow.structureSize=size;grow.structureWayTable=[[disk]];
   console.writeln("Growing protected area by "+radius+" px...");
   if(!grow.executeOn(win.mainView))throw new Error("Mask growth did not complete.");
   SPMCheckAbort();
}

/** Union luminance-shaped cores and measured spike profiles into protection.
 * Take 1-selection so black protects. Apply optional native Gaussian Convolution
 * only after all stars are combined. Do not stretch/normalize the finished mask.
 * @returns {ImageWindow} New hidden Float32 grayscale mask, owned by the caller.
 * On failure the partial output is closed. The source is never written to.
 */
SPMEngine.prototype.render=function() {
   if(!this.stars.length)throw new Error("No stars meet these limits. Lower the minimum core area, core threshold, or spike contrast.");
   console.writeln("Building protection mask...");
   var w=this.width,h=this.height,o=this.o,mask=new Float32Array(w*h);
   for(var k=0;k<this.stars.length;++k) {
      var s=this.stars[k];
      // Radius scales only core sampling coordinates; arm measurements retain
      // their original geometry. Natural luminance falloff supplies soft edges.
      var scale=o.coreRadiusPercent/100,coreRadius=s.maskRadius*scale;
      var extent=Math.ceil(Math.max(coreRadius,Math.max.apply(null,s.lengths))+s.profileWidth+2);
      var x0=Math.max(0,Math.floor(s.x)-extent),x1=Math.min(w-1,Math.ceil(s.x)+extent);
      var y0=Math.max(0,Math.floor(s.y)-extent),y1=Math.min(h-1,Math.ceil(s.y)+extent);
      var cs=Math.cos(s.angle),sn=Math.sin(s.angle);
      // Reserve full core protection for the bright central profile; do not
      // saturate the broad faint halo to black as a geometric disk would.
      var coreHigh=Math.max(2*s.floor,.8*Math.max(0,s.peak-s.background));
      for(var y=y0;y<=y1;++y) {
         var dy=y-s.y;
         for(var x=x0;x<=x1;++x) {
            var dx=x-s.x,dist=Math.sqrt(dx*dx+dy*dy),v=0;
            if(dist<=coreRadius) {
               var signal=this.sample(s.x+dx/scale,s.y+dy/scale)-s.background;
               if(isFinite(signal))v=SPMResponse(signal,s.floor,coreHigh)*SPMFade(dist-coreRadius+scale,scale);
            }
            var u=dx*cs+dy*sn,t=-dx*sn+dy*cs;
            if(s.drawSpikes) {
               v=Math.max(v,SPMArmValue(s,u>=0?0:2,Math.abs(u),u>=0?t:-t));
               v=Math.max(v,SPMArmValue(s,t>=0?1:3,Math.abs(t),t>=0?-u:u));
            }
            var p=y*w+x;if(v>mask[p])mask[p]=v;
         }
         if((y&127)==0)SPMCheckAbort();
      }
      if((k%25)==0)SPMCheckAbort();
   }
   for(var p=0;p<mask.length;++p)mask[p]=1-mask[p];
   var id=this.sourceId+"_spike_protection",suffix=1;
   while(!ImageWindow.windowById(id).isNull)id=this.sourceId+"_spike_protection_"+(suffix++);
   var win=new ImageWindow(w,h,1,32,true,false,id);
   try {
      win.mainView.beginProcess(UndoFlag.NoSwapFile);
      try{win.mainView.image.setSamples(mask,new Rect(0,0,w,h),0);}
      finally{win.mainView.endProcess();}
      SPMGrowMask(win,o.growRadius);
      // Blur the completed grayscale mask, including the grown cores and spikes.
      // Native Convolution handles image boundaries and preserves mask polarity.
      if(o.blurSigma>0) {
         console.writeln("Blurring entire mask: Gaussian sigma = "+o.blurSigma+" px...");
         SPMCheckAbort();
         var blur=new Convolution;
         blur.mode=Convolution.Parametric;
         blur.sigma=o.blurSigma;blur.shape=2;blur.aspectRatio=1;blur.rotationAngle=0;
         blur.filterSource="";blur.rescaleHighPass=false;blur.viewId="";
         if(!blur.executeOn(win.mainView))throw new Error("Whole-mask blur did not complete.");
         // Native convolution may overshoot [0,1] by floating-point roundoff.
         // Clamp (never rescale) so the preview and saved XISF agree exactly.
         win.mainView.beginProcess(UndoFlag.NoSwapFile);
         try{win.mainView.image.truncate(0,1);}finally{win.mainView.endProcess();}
         SPMCheckAbort();
      }
      win.keywords=[new FITSKeyword("COMMENT","","StarSpikeProtectionMask "+SPM_VERSION+": black protects; use without mask inversion."),
         new FITSKeyword("COMMENT","","Source: "+this.sourceId+"; selected stars: "+this.stars.length),
         new FITSKeyword("COMMENT","","Core area >= "+o.minArea+" px; core level "+this.coreLevel.toFixed(6)),
         new FITSKeyword("COMMENT","","Spike contrast "+this.armFloor.toFixed(6)+"; adaptive "+o.adaptThresholds),
         new FITSKeyword("COMMENT","","Curvelet assist: "+(this.useCurvelets?"on":"off")),
         new FITSKeyword("COMMENT","","Luminance core radius: "+o.coreRadiusPercent+"% of measured halo radius"),
         new FITSKeyword("COMMENT","","Protected-area growth radius: "+o.growRadius+" px (disk)"),
         new FITSKeyword("COMMENT","","Whole-mask Gaussian blur: "+(o.blurSigma>0?"sigma "+o.blurSigma+" px":"off"))];
   }catch(e){win.forceClose();throw e;}
   return win;
};

/** Keep the source in ImageView and paint the comparison on the same pixel
 * grid. The divider tracks a fraction of the visible image, excluding margins
 * and scrollbars. Only a left drag on its handle overrides normal navigation.
 */
function SPMInstallSplit(page,o) {
   const view=page.viewer, vp=view.scrollbox.viewport;
   const unit=vp.logicalPixelsToPhysical(1), hit=vp.logicalPixelsToPhysical(7);
   const resize=new Cursor(StdCursor.HorizontalSize);
   let drag=null, cursor=null, reduced=null;
   function layout() {
      if (!page.split.checked || !page.overlay || !view.isValid) return null;
      const bitmap=page.overlay;
      const origin=view.imageToViewport(0,0), end=view.imageToViewport(bitmap.width,bitmap.height);
      const left=Math.max(0,origin.x), right=Math.min(vp.width,end.x);
      const top=Math.max(0,origin.y), bottom=Math.min(vp.height,end.y);
      if (right<=left || bottom<=top) return null;
      const margin=Math.min(hit,(right-left)/4);
      const x=Math.round(Math.max(left+margin,Math.min(right-margin,left+o.splitPosition*(right-left))));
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
   // Report the visible pixel for ImageView's adaptive cursor contrast.
   view.onCursorBackground=(x,y)=>{
      const s=layout();
      if (!s || x<0 || y<0 || x>=s.bitmap.width || y>=s.bitmap.height) return null;
      const right=view.imageToViewport(x,y).x>=s.x;
      return right===(page.frame==="source") ? s.bitmap.pixel(Math.floor(x),Math.floor(y)) : null;
   };
   view.onCustomPaint=g=>{
      const s=layout();
      if (!s) return;
      const {bitmap,origin,x,top,bottom,scale}=s;
      g.pushState();
      try {
         g.resetTransformation();
         g.clipRect=page.frame==="source" ? new Rect(x,0,vp.width,vp.height) : new Rect(0,0,x,vp.height);
         // ImageView already painted the source across the whole viewport.
         // Restore its canvas on the comparison side so translucent pixels
         // composite against the same background as a single-frame preview.
         g.fillRect(0,0,vp.width,vp.height,new Brush(view.viewportCanvasColor));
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
      o.splitPosition=Math.max(0,Math.min(1,(x-drag-s.left)/(s.right-s.left)));
      vp.update();
   }
   vp.onMousePress=function(x,y,button,buttons,mods) {
      const s=layout();
      if (button===MouseButton.Left && !mods && !view.scrolling && over(s,x,y)) {
         page.stop();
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

/** One viewport and timer compare the source with either mask or removal. */
class SPMComparisonPage extends Control {
 constructor(owner,o) {
   super(owner.tabs);
   this.comparison=o.compareRemoval?"removed":"mask";
   // In Split view, frame names the left side. The source stays in ImageView
   // when the sides swap, so blinking only changes the overlay's clip region.
   this.frame=o.splitView?"source":this.comparison;
   this.viewer=new ImageView(this);
   this.viewer.setScaledMinSize(660,370);
   this.stf=new CheckBox(this.viewer);
   this.stf.text="Display STF";
   this.stf.toolTip="Use the source view's screen stretch, or AutoSTF for a neutral source STF.";
   this.stf.checked=o.sourceSTF;
   this.viewer.appendTopControl(this.stf);
   this.hasLocalContrast=SPMHasLocalContrast();
   this.contrast=new CheckBox(this.viewer);
   this.contrast.text="Local contrast";
   this.contrast.checked=this.hasLocalContrast && o.localContrast;
   this.contrast.toolTip=this.hasLocalContrast?
      "Enhance faint detail in the source and spike-removed previews. For linear images, turn on Display STF. Detection, masks and outputs stay unchanged.":
      "Local contrast requires PixInsight 1.9.6 build 1727 or later.";
   this.viewer.appendTopControl(this.contrast);
   this.split=new ToolButton(this);
   this.split.setScaledFixedSize(24,24);
   this.split.icon=this.scaledResource(CoreApplication.versionBuild>=1727?
      ":/real-time-preview/split-view.png":":/icons/window-split.png");
   this.split.checkable=true;this.split.checked=o.splitView;
   this.split.toolTip="Split view. Drag the divider to compare the source with the mask or spike-removed image. Play or Step swaps sides. Turn off to show the left image alone.";
   this.clearSplit=SPMInstallSplit(this,o);
   this.interval=new NumericEdit(this);
   this.interval.label.text="Interval (s)";
   this.interval.setRange(.1,10);this.interval.setPrecision(2);this.interval.setValue(o.blinkInterval);
   this.interval.edit.setScaledFixedWidth(64);
   this.interval.toolTip="Time per frame, from 0.10 to 10.00 seconds.";
   const label=new Label(this);label.text="Compare source with";
   this.compare=new ComboBox(this);
   this.compare.addItem("Protection mask");this.compare.addItem("Spike-removed image");
   this.compare.currentItem=o.compareRemoval?1:0;
   const playIcon=this.scaledResource(":/icons/play.png"),stopIcon=this.scaledResource(":/icons/media-stop.png");
   this.play=new ToolButton(this);this.play.setScaledFixedSize(24,24);
   this.step=new ToolButton(this);this.step.setScaledFixedSize(24,24);
   this.step.icon=this.scaledResource(":/icons/step-forward.png");
   this.step.toolTip="Pause and show the other frame. In Split view, swap sides.";
   const maskStatus="Black protects · White allows edits";
   this.timer=new Timer(o.blinkInterval,true,this);
   this.stop=()=>{
      this.timer.stop();this.play.icon=playIcon;this.play.toolTip="Start blinking. In Split view, swap sides at each interval.";
   };
   this.showFrame=kind=>{
      if(!owner.frames)return false;
      try {
         const split=this.split.checked,contrast=this.contrast.checked;
         const base=owner.frames.bitmap(split?"source":kind,o.sourceSTF,contrast);
         const overlay=split?owner.frames.bitmap(this.comparison,o.sourceSTF,contrast):null;
         if(overlay!==this.overlay)this.clearSplit();
         this.overlay=overlay;
         this.frame=kind;this.displayedSTF=o.sourceSTF;this.displayedContrast=contrast;
         if(!this.viewer.isValid){this.viewer.setImage(base);this.viewer.zoomToFit();}
         else if(base!==this.baseBitmap)this.viewer.regenerate(base);
         else this.viewer.forceRedraw();
         this.baseBitmap=base;
         // Keep both side labels visible at the minimum dialog width.
         if(split) {
            const comparison=this.comparison==="mask"?"Mask":"Spike removal";
            const left=kind==="source"?"Source":comparison;
            const right=kind==="source"?comparison:"Source";
            this.viewer.setStatusMessage("Left · "+left+"  |  Right · "+right);
         } else this.viewer.setStatusMessage(kind==="mask"?maskStatus:
            (kind==="source"?"Source image":"Spike-removed image")+(o.sourceSTF?" — STF on":" — STF off"));
         return true;
      } catch(err) {
         this.stop();this.viewer.setStatusMessage("Cannot display the preview: "+String(err));return false;
      }
   };
   const advance=()=>this.showFrame(this.frame==="source"?this.comparison:"source");
   this.step.onClick=()=>{this.stop();advance();};
   this.play.onClick=()=>{
      if(this.timer.isRunning){this.stop();return;}
      if(advance()){this.play.icon=stopIcon;this.play.toolTip="Stop blinking and hold this frame.";this.timer.start();}
   };
   this.timer.onTimeout=()=>{if(this.timer.isRunning)advance();};
   this.interval.onValueUpdated=v=>{
      o.blinkInterval=v;
      const playing=this.timer.isRunning;
      this.timer.stop();this.timer.interval=v;if(playing)this.timer.start();
   };
   this.stf.onCheck=v=>{o.sourceSTF=v;this.refresh();};
   this.contrast.onCheck=v=>{
      o.localContrast=v;
      if(!this.split.checked && this.frame==="mask" && owner.frames) {
         // The mask must keep its exact values. Defer filtering to the next
         // source frame and explain why the current frame did not change.
         this.viewer.setStatusMessage(v?"Step to see the enhanced source":maskStatus);
      } else this.refresh();
   };
   this.split.onClick=()=>{
      this.stop();
      o.splitView=this.split.checked;
      this.showFrame(o.splitView?"source":this.frame);
   };
   this.compare.onItemSelected=index=>{
      o.compareRemoval=index===1;this.comparison=o.compareRemoval?"removed":"mask";
      const kind=this.split.checked && this.frame==="source"?"source":this.comparison;
      if(!owner.frames){this.frame=kind;return;}
      if(this.showFrame(kind) && this.timer.isRunning)this.timer.start();
   };
   this.refresh=()=>{
      if(!owner.frames)return;
      const showsImage=this.split.checked || this.frame!=="mask";
      const changed=this.displayedSTF!==o.sourceSTF || this.displayedContrast!==this.contrast.checked;
      if(!this.viewer.isValid || (showsImage && changed))this.showFrame(this.frame);
   };
   this.onHide=()=>{this.stop();this.clearSplit();};
   const row=new HorizontalSizer;row.spacing=8;
   row.add(label,0,Alignment.Center);row.add(this.compare,0,Alignment.Center);
   row.addStretch();
   for(const c of [this.split,this.interval,this.play,this.step])row.add(c,0,Alignment.Center);
   this.sizer=new VerticalSizer;this.sizer.margin=6;this.sizer.spacing=6;
   this.sizer.add(this.viewer,100);this.sizer.add(row);
   this.clear();
 }
 setReady(ready) {
   this.play.enabled=ready;this.step.enabled=ready;this.stf.enabled=ready;this.split.enabled=ready;
   this.contrast.enabled=ready && this.hasLocalContrast;
 }
 clear() {
   this.stop();this.clearSplit();this.overlay=this.baseBitmap=null;
   this.frame=this.split.checked?"source":this.comparison;this.viewer.clear();this.setReady(false);
   this.viewer.setStatusMessage("No preview available.");
 }
}

/** Modal settings/preview controller. Native ImageView provides pan/zoom/1:1.
 * Preview uses the exact render path, including blur, then an 8-bit display copy.
 * Settings changes discard cached bitmaps. Create always rereads the source so
 * edits after a previous preview cannot be silently ignored. Rendering a preview
 * never attaches a mask or leaves temporary image windows in the workspace.
 */
class SPMDialog extends Dialog {
 constructor(o) {
   super();
   var self=this;
   // V8 controls can emit value-change events while the dialog is being built.
   // Install the real invalidation handler only after the preview exists.
   this.invalidate=function(){};
   this.windowTitle="Star Spike Protection Mask "+SPM_VERSION;
   this.userResizable=true;
   this.userMaximizable=true;
   this.tabs=new TabBox(this);
   this.parameters=new Control(this.tabs);
   // Native titled GroupBoxes follow BBStarReduction's layout convention:
   // a six-pixel inner margin and four-pixel spacing, on one settings page.
   this.selectionGroup=new GroupBox(this.parameters);this.selectionGroup.title="Star selection";
   this.spikesGroup=new GroupBox(this.parameters);this.spikesGroup.title="Spike detection";
   this.maskGroup=new GroupBox(this.parameters);this.maskGroup.title="Mask settings";
   this.help=new Label(this);this.help.useRichText=true;this.help.wordWrapping=true;
   this.help.text="<b>Protect bright stars and their diffraction spikes.</b><br>"+
      "Select a luminance or stars image. The output has black protected regions on white, with soft edges. " +
      "Preview the mask or the spike-removed image. Spike removal uses the median of each source channel.";
   this.views=new ViewList(this.parameters);this.views.getMainViews();
   var initialView=SPMResolveSource(o,null);
   if(initialView)this.views.currentView=initialView;
   this.numericControls={};
   function numeric(label,key,lo,hi,precision,tip,parent) {
      var c=new NumericControl(parent||self.parameters);c.label.text=label;c.label.setFixedWidth(220);
      c.real=precision!=0;
      c.setRange(lo,hi);c.slider.setRange(0,1000);c.setPrecision(precision);c.setValue(o[key]);
      c.toolTip=tip;c.onValueUpdated=function(v){o[key]=v;self.invalidate();};
      self.numericControls[key]=c;return c;
   }
   this.area=numeric("Minimum bright-core area (px)",'minArea',1,10000,0,
      "Main lower cutoff. Number of connected bright pixels above the core threshold, after slight smoothing. Raise this to protect only larger/brighter stars; lower it to include smaller stars. Not a stellar magnitude.",this.selectionGroup);
   this.adaptive=new CheckBox(this.selectionGroup);
   this.adaptive.text="Adapt thresholds to image brightness";
   this.adaptive.toolTip="Scale the core and spike cutoffs to the measured sky, noise and bright stars. Useful on linear images. Switch off for absolute luminance cutoffs.";
   this.adaptive.checked=o.adaptThresholds;
   this.adaptive.onCheck=function(v){o.adaptThresholds=v;self.invalidate();};
   this.core=numeric("Core luminance threshold",'coreThreshold',.0001,.9999,4,
      "With adaptive thresholds this is a fraction of the bright-star signal above sky. Otherwise it is absolute normalized luminance. Lower it to admit fainter cores.",this.selectionGroup);
   this.arms=numeric("Required spike arms (0 = any)",'minArms',0,4,0,
      "Zero includes all qualifying bright stars. Two includes many clipped or asymmetric stars; three or four is stricter. Stars without detected arms receive only core protection.",this.selectionGroup);
   this.contrast=numeric("Minimum luminance contrast",'spikeContrast',.0001,.3,4,
      "Contrast needed to start a spike. On an established arm, light averaged along its straight ridge can reveal a faint tip. Adaptive thresholds use the bright-star signal and background noise.",this.spikesGroup);
   this.curvelet=new CheckBox(this.spikesGroup);
   this.curvelet.text="Curvelet assist";
   this.curvelet.enabled=SPMHasCurvelets();
   this.curvelet.checked=this.curvelet.enabled && o.curveletAssist;
   this.curvelet.toolTip=this.curvelet.enabled?
      "Check faint extensions of measured spikes with a directional filter. Mask widths and endpoints come from the original luminance. Adds processing time.":
      "Curvelet assist requires PixInsight 1.9.6 build 1727 or later.";
   this.curvelet.onCheck=function(v){o.curveletAssist=v;self.invalidate();};
   this.auto=new CheckBox(this.spikesGroup);this.auto.text="Measure spike angle automatically";this.auto.checked=o.autoAngle;
   this.auto.onCheck=function(v){o.autoAngle=v;self.angle.enabled=!v;self.invalidate();};
   this.angle=numeric("Spike-axis angle (degrees)",'angleDegrees',0,90,2,
      "One of the two perpendicular spike axes, clockwise from the image's horizontal axis. Only used when automatic measurement is off.",this.spikesGroup);this.angle.enabled=!o.autoAngle;
   this.length=numeric("Maximum spike length (px)",'maxLength',30,3000,0,"Upper search limit for each independently measured spike. No extra tip margin or opposite-arm extension is added. This is a search cap, not a growth control.",this.spikesGroup);
   this.coreRadius=numeric("Core radius (%)",'coreRadiusPercent',10,200,1,
      "Scales the luminance-shaped core profile. 100% uses its measured extent; try 60% for tighter cores. Does not change star selection or spike geometry. Optional blur is applied afterward.",this.maskGroup);
   this.grow=numeric("Grow protected area (px)",'growRadius',0,12,0,
      "Expand all protected cores and spikes by this many pixels using a circular morphological filter. Zero leaves the measured mask unchanged. Try 2 or 3. Growth runs before whole-mask blur and does not select additional stars.",this.maskGroup);
   this.blurSigma=numeric("Whole-mask blur sigma (0 = off)",'blurSigma',0,25,1,
      "Gaussian standard deviation in pixels. Zero disables blur; try 2.0 to smooth the whole mask. Profiles already have natural soft edges; extra blur can reduce protection of narrow spikes.",this.maskGroup);
   this.save=new CheckBox(this.maskGroup);this.save.text="Offer to save the mask as XISF";this.save.checked=o.saveAsXisf;
   this.save.onCheck=function(v){o.saveAsXisf=v;};
   this.status=new Label(this);this.status.wordWrapping=true;
   this.status.text="Open Preview to inspect core size and count selected stars.";
   if(o.sourceId.length&&!initialView)this.status.text="Saved source '"+o.sourceId+"' is not open. Select a source image.";
   this.sourceView=null;this.frames=null;
   this.previewPage=new SPMComparisonPage(this,o);
   this.clearPreview=function() {
      this.previewPage.clear();
      if(this.frames){this.frames.free();this.frames=null;}
   };
   this.invalidate=function(){this.clearPreview();this.status.text="Settings changed. Open Preview or create a mask.";};
   /** Restore processing and save defaults from the same source as a fresh
    * launch. Preserve the selected image and the options object captured by
    * control callbacks. Return to Settings without starting a calculation.
    */
   this.resetDefaults=function() {
      var defaults=new SPMOptions;
      for(var key in SPM_PARAMETER_TYPES)if(key!="sourceId")o[key]=defaults[key];
      for(var key in self.numericControls)self.numericControls[key].setValue(o[key]);
      self.adaptive.checked=o.adaptThresholds;
      self.curvelet.checked=o.curveletAssist;
      self.auto.checked=o.autoAngle;self.angle.enabled=!o.autoAngle;
      self.save.checked=o.saveAsXisf;
      self.sourceView=null;self.invalidate();
      const page=self.previewPage;
      page.interval.setValue(o.blinkInterval);page.timer.interval=o.blinkInterval;
      page.stf.checked=o.sourceSTF;page.contrast.checked=o.localContrast;page.split.checked=o.splitView;
      page.compare.currentItem=0;page.compare.onItemSelected(0);
      self.tabs.currentPageIndex=0;
      self.status.text="Default parameters restored. Open Preview or create a mask.";
   };
   this.views.onViewSelected=function(){self.invalidate();};
   this.runAnalysis=function() {
      var view=self.views.currentView;
      if(!view||view.isNull)throw new Error("Open and select a source image first.");
      var e=new SPMEngine(view,o);e.analyze();self.sourceView=view;
      self.status.text=e.stars.length+" stars selected from "+e.candidates.length+" qualifying cores. "+
         (e.stars.length?"Create mask, or adjust settings and update the preview.":"Lower the cutoffs to include more stars.");
      return e;
   };
   // Same native resources used by TGScriptSkeleton. Tooltips name actions;
   // no bitmap assets or external UI library are required by this package.
   this.newInstanceButton=new ToolButton(this);
   this.newInstanceButton.icon=this.scaledResource(":/process-interface/new-instance.png");
   this.newInstanceButton.setScaledFixedSize(24,24);this.newInstanceButton.toolTip="New instance: drag the triangle to the workspace to save all current settings.";
   this.previewButton=new ToolButton(this);
   this.previewButton.icon=this.scaledResource(":/toolbar/view-zoom.png");
   this.previewButton.setScaledFixedSize(24,24);this.previewButton.toolTip="Recalculate the preview from the current source and mask settings.";
   this.resetButton=new ToolButton(this);
   this.resetButton.icon=this.scaledResource(":/process-interface/reset.png");
   this.resetButton.setScaledFixedSize(24,24);
   this.resetButton.toolTip="Reset parameters to defaults. Keep the selected source image and clear the preview.";
   this.resetButton.onClick=function(){self.resetDefaults();};
   this.helpButton=new ToolButton(this);
   this.helpButton.icon=this.scaledResource(":/process-interface/browse-documentation.png");
   this.helpButton.setScaledFixedSize(24,24);this.helpButton.toolTip="Help: open the Star Spike Protection Mask documentation.";
   this.helpButton.onClick=function(){self.previewPage.stop();SPMShowDocumentation();};
   this.create=new ToolButton(this);
   this.create.icon=this.scaledResource(":/process-interface/execute.png");
   this.create.setScaledFixedSize(24,24);this.create.toolTip="Create mask: open the full-resolution result and optionally save XISF.";
   this.newImageButton=new ToolButton(this);
   this.newImageButton.icon=this.scaledResource(":/icons/picture-add.png");
   this.newImageButton.setScaledFixedSize(24,24);
   this.newImageButton.toolTip="Create a new spike-removed image in a separate window.";
   this.applyToSourceButton=new ToolButton(this);
   this.applyToSourceButton.icon=this.scaledResource(":/icons/picture-edit.png");
   this.applyToSourceButton.setScaledFixedSize(24,24);
   this.applyToSourceButton.toolTip="Apply spike removal to the selected source. Undo restores the original pixels in one step.";
   this.closeButton=new ToolButton(this);
   this.closeButton.icon=this.scaledResource(":/process-interface/cancel.png");
   this.closeButton.setScaledFixedSize(24,24);this.closeButton.toolTip="Close: dismiss the script.";
   this.closeButton.onClick=function(){self.clearPreview();self.cancel();};
   this.exportInstance=function() {
      var view=self.views.currentView;
      o.sourceId=!view||view.isNull?"":view.id;o.saveAsXisf=self.save.checked;
      o.exportParameters();
   };
   this.newInstanceButton.onMousePress=function() {
      self.newInstanceButton.hasFocus=true;
      try{self.exportInstance();self.newInstance();}
      catch(err){self.status.text=String(err);console.warningln(String(err));}
   };
   // Keep UI controls disabled while measuring, while allowing console Abort.
   let processing=false;
   this.busy=function(b){
      processing=b;
      if(b)self.previewPage.stop();
      for(const control of [self.parameters,self.previewPage,self.newImageButton,self.applyToSourceButton,
         self.newInstanceButton,self.previewButton,self.resetButton,self.helpButton,self.create,self.closeButton])
         control.enabled=!b;
   };
   /** Compute the same full-resolution mask as Create, then display an 8-bit
    * snapshot. No preview window survives this call, including on error/abort.
    * Both the Preview tab and the magnifier use this calculation.
    */
   this.updatePreview=function() {
      self.clearPreview();
      var temporary=null;
      try {
         var e=self.runAnalysis();temporary=e.render();
         self.frames=new SPMPreviewFrames(self.sourceView,temporary.mainView.image);
         self.previewPage.setReady(true);
         if(self.tabs.currentPageIndex===0)self.tabs.currentPageIndex=1;
         self.ensureLayoutUpdated();
         self.previewPage.refresh();
         self.status.text=(e.stars.length===1?"1 star":e.stars.length+" stars")+
            " selected. Compare the preview with the source, create the mask, or run spike removal.";
      }catch(err){self.clearPreview();throw err;}
      finally{if(temporary)temporary.forceClose();}
   };
   const calculatePreview=()=>{
      // Analysis processes UI events. A tab change during a preview or an
      // output operation must not start another analysis.
      if(processing)return;
      const view=self.views.currentView;
      if(!view || view.isNull) {
         self.status.text="Select an open source image in Settings.";
         return;
      }
      self.busy(true);console.show();console.abortEnabled=true;
      self.status.text="Calculating preview...";
      try{self.updatePreview();}catch(err){self.status.text=String(err);console.warningln(String(err));}
      finally{console.abortEnabled=false;self.busy(false);}
   };
   this.previewButton.onClick=calculatePreview;
   this.previewPage.onShow=()=>{
      if(self.frames)self.previewPage.refresh();
      else calculatePreview();
   };
   this.executeOutput=function(action){
      self.busy(true);console.show();console.abortEnabled=true;
      let mask=null;
      try {
         // All outputs reread the source and use a newly rendered full-precision mask.
         self.clearPreview();
         const view=self.views.currentView;
         if(!view || view.isNull)throw new Error("Select an open source image.");
         const history=view.historyIndex;
         var e=self.runAnalysis();
         if(!e.stars.length)throw new Error("No stars selected. Lower a cutoff or require fewer spike arms.");
         mask=e.render();
         if(view.isNull || view.historyIndex!==history)throw new Error("The source changed during calculation. Run the action again.");
         if(action==="mask"){self.outputWindow=mask;mask=null;}
         else self.outputWindow=SPMRemoveSpikes(view,mask.mainView.image,action==="apply");
         self.outputAction=action;self.ok();
      }catch(err){self.status.text=String(err);console.warningln(String(err));}
      finally{if(mask)mask.forceClose();console.abortEnabled=false;self.busy(false);}
   };
   this.create.onClick=function(){self.executeOutput("mask");};
   this.newImageButton.onClick=function(){self.executeOutput("new");};
   this.applyToSourceButton.onClick=function(){self.executeOutput("apply");};
   this.selectionGroup.sizer=new VerticalSizer;
   this.spikesGroup.sizer=new VerticalSizer;
   this.maskGroup.sizer=new VerticalSizer;
   [this.selectionGroup,this.spikesGroup,this.maskGroup].forEach(function(group){
      group.sizer.margin=6;group.sizer.spacing=4;
   });
   [this.adaptive,this.area,this.core,this.arms].forEach(function(c){self.selectionGroup.sizer.add(c);});
   [this.contrast,this.curvelet,this.auto,this.angle,this.length].forEach(function(c){self.spikesGroup.sizer.add(c);});
   [this.coreRadius,this.grow,this.blurSigma,this.save].forEach(function(c){self.maskGroup.sizer.add(c);});
   this.parameters.sizer=new VerticalSizer;
   this.parameters.sizer.margin=6;this.parameters.sizer.spacing=6;
   [this.views,this.selectionGroup,this.spikesGroup,this.maskGroup].forEach(function(c){self.parameters.sizer.add(c);});
   this.parameters.sizer.addStretch();
   this.tabs.addPage(this.parameters,"Settings");this.tabs.addPage(this.previewPage,"Preview");
   var buttons=new HorizontalSizer;buttons.spacing=8;buttons.add(this.newInstanceButton);buttons.add(this.previewButton);buttons.addStretch();
   buttons.add(this.newImageButton);buttons.add(this.applyToSourceButton);buttons.addSpacing(8);
   buttons.add(this.create);buttons.add(this.closeButton);buttons.add(this.resetButton);buttons.add(this.helpButton);
   this.sizer=new VerticalSizer;this.sizer.margin=12;this.sizer.spacing=10;
   // PixInsight supplies the title-bar plus only in contained window mode.
   let header=this.help;
   if(!CoreApplication.isContainedMode) {
      this.expandButton=new ToolButton(this);
      this.expandButton.setScaledFixedSize(24,24);
      this.expandButton.icon=this.scaledResource(":/icons/add.png");
      this.expandButton.toolTip="Maximize the window";
      this.expandButton.onClick=()=>this.toggleSize();
      header=new HorizontalSizer;header.spacing=8;
      header.add(this.help,100);header.add(this.expandButton,0,Alignment.Top);
   }
   this.sizer.add(header);this.sizer.add(this.tabs,100);this.sizer.add(this.status);this.sizer.add(buttons);
   this.setScaledMinWidth(700);this.adjustToContents();
 }
 /** Fit the standard window to its current screen, including the frame. */
 toggleSize() {
   if(this.previousSize) {
      const r=this.previousSize;
      this.resize(r.width,r.height);this.move(r.position);
      this.previousSize=null;
   } else {
      const screen=this.availableScreenRect,frame=this.frameRect;
      this.previousSize={width:this.width,height:this.height,position:this.position};
      this.move(screen.x0,screen.y0);
      this.resize(screen.width-frame.width+this.width,screen.height-frame.height+this.height);
   }
   this.expandButton.icon=this.scaledResource(this.previousSize?":/icons/remove.png":":/icons/add.png");
   this.expandButton.toolTip=this.previousSize?"Restore the previous window size":"Maximize the window";
 }
}

/** Run the dialog and reveal its result. Only Create Mask offers an XISF
 * save dialog. Cancelling Save leaves the mask open for inspection.
 */
function SPMMain() {
   var o=new SPMOptions;o.importParameters();
   // Dragging an icon onto an image runs immediately on that main view. Do not
   // open a save dialog during view-target execution; leave its result open.
   if(Parameters.isViewTarget) {
      if(!Parameters.targetView||Parameters.targetView.isNull)
         throw new Error("The instance target image is no longer available.");
      var target=SPMResolveSource(o,Parameters.targetView);
      if(!target)throw new Error("The instance target image is no longer available.");
      var previousAbort=console.abortEnabled;
      console.show();console.abortEnabled=true;
      try {
         var engine=new SPMEngine(target,o);engine.analyze();
         var output=engine.render();output.show();output.zoomToFit();
         console.writeln("Mask ready: "+output.mainView.id+". Black protects. Leave Invert Mask OFF.");
      }finally{console.abortEnabled=previousAbort;}
      return;
   }
   var dialog=new SPMDialog(o);
   var accepted=false;
   try{accepted=dialog.execute();}finally{dialog.clearPreview();}
   if(!accepted||!dialog.outputWindow)return;
   var win=dialog.outputWindow;win.show();
   if(dialog.outputAction==="apply"){console.writeln("Spike removal applied to "+win.mainView.id+". Use Undo to restore the source.");return;}
   win.zoomToFit();
   if(dialog.outputAction==="new"){console.writeln("Spike-removed image ready: "+win.mainView.id+".");return;}
   console.writeln("Mask ready: "+win.mainView.id+". Black protects. Leave Invert Mask OFF.");
   if(dialog.save.checked) {
      var save=new SaveFileDialog;save.caption="Save star-spike protection mask";
      save.filters=[["XISF image","*.xisf"]];save.selectedFileExtension=".xisf";save.overwritePrompt=true;
      var path=dialog.sourceView.window.filePath;
      save.initialPath=(path.length?File.extractDrive(path)+File.extractDirectory(path)+"/":"")+win.mainView.id+".xisf";
      if(save.execute()) {
         var target=save.fileName;
         if(!/\.xisf$/i.test(target))target+=".xisf";
         if(path.length && File.fullPath(target).replace(/\\/g,'/').toLowerCase()==File.fullPath(path).replace(/\\/g,'/').toLowerCase())
            throw new Error("Choose a different filename from the source image. The mask is open and can be saved with File > Save As.");
         if(!win.saveAs(target,false,true,true,true))
            new MessageBox("The file was not saved. The mask remains open; use File > Save As.","Star Spike Protection Mask",StdIcon.Warning,StdButton.Ok).execute();
      }
   }
}
#ifndef SPM_LIBRARY
try{SPMMain();}catch(e){new MessageBox(String(e),"Star Spike Protection Mask",StdIcon.Error,StdButton.Ok).execute();}
#endif
