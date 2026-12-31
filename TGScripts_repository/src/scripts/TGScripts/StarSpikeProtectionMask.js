#engine v8

/* Star Spike Protection Mask 1.24.0
 * Curvelet assist and Local contrast require PixInsight 1.9.6 build 1727.
 * TG Scripts menu package. Runtime target: PixInsight with V8.
 * Pipeline: source -> connected cores -> measured spikes -> optional halos -> mask -> growth -> blur.
 * Works on actual image samples, not the ScreenTransferFunction display.
 * Outputs a Float32 protection mask, a median-filled image or selected stars
 * on black. Applying removal to the source is an explicit, undoable operation.
 * Replacement uses independent source and reference masks. Either image
 * can be grayscale or RGB. Color inputs contribute their CIE L* only.
 */
#ifndef SPM_LIBRARY
#feature-id StarSpikeProtectionMask : TG Scripts > StarSpikeProtectionMask
#feature-info Protect, isolate, remove or replace bright stars and their diffraction spikes.
#endif
#include <pjsr/controls/ImageView.js>

var SPM_SCRIPT_FILE = #__FILE__;
var SPM_VERSION = "1.24.0";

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

/** Apply the finished mask M to nominal channels in bounded strips.
 * Removal keeps M of the source and fills the balance with the channel median.
 * Isolation keeps 1-M of the source on black, the neutral background for
 * screen blending. Do not normalize the extracted layer or touch alpha.
 */
function SPMApplyMaskSamples(image,mask,kind,medians,checkAbort) {
   const isolate=kind==="stars";
   if(!isolate && kind!=="removed")throw new Error("Unknown image output.");
   const w=image.width,h=image.height,rows=Math.min(h,Math.max(1,Math.floor(262144/w)));
   const weights=new Float32Array(w*rows),samples=new Float64Array(w*rows);
   for(let y=0;y<h;y+=rows) {
      if(checkAbort)checkAbort();
      const bottom=Math.min(h,y+rows),rect=new Rect(0,y,w,bottom),n=w*(bottom-y);
      mask.getSamples(weights,rect,0);
      let first=0;
      if(isolate)while(first<n && weights[first]===0)++first;
      else while(first<n && weights[first]>=1)++first;
      if(first===n)continue;
      for(let c=0;c<image.numberOfNominalChannels;++c) {
         image.getSamples(samples,rect,c);
         if(isolate) {
            for(let i=first;i<n;++i)samples[i]*=1-weights[i];
         } else {
            const median=medians[c];
            for(let i=first;i<n;++i)if(weights[i]<1)
               samples[i]=weights[i]*samples[i]+(1-weights[i])*median;
         }
         image.setSamples(samples,rect,c);
      }
   }
}

function SPMChannelMedians(image) {
   const rect=new Rect(0,0,image.width,image.height);
   return Array.from({length:image.numberOfNominalChannels},(_,c)=>image.median(rect,c,c));
}

/** Generate a source-format image. Only removal can edit the source.
 * Restore the view's selections and any attached mask on success or failure. */
function SPMMaskedOutput(source,mask,kind,inPlace=false) {
   if(inPlace && kind!=="removed")throw new Error("Bright stars require a new image.");
   const im=source.image;
   if(im.width!==mask.width || im.height!==mask.height || mask.numberOfChannels!==1)
      throw new Error("The protection mask does not match the source image.");
   return SPMWriteOutput(source,kind==="stars"?"_bright_stars":"_spikes_removed",inPlace,image=>{
      SPMApplyMaskSamples(image,mask,kind,kind==="removed"?SPMChannelMedians(image):null,SPMCheckAbort);
   });
}

/** Make an aligned copy with its metadata, or do one undoable pixel edit.
 * All producers share the same selection, mask and rollback handling. */
function SPMWriteOutput(source,suffix,inPlace,processPixels,lightness=null) {
   // A replacement on an RGB source starts from its extracted L*. Keep
   // spatial metadata from the source, but never copy its color STF or edit it.
   if(lightness && inPlace)throw new Error("An extracted L* image requires a new window.");
   const im=lightness||source.image,sourceWindow=source.window;
   let win=sourceWindow;
   if(!inPlace) {
      const base=source.id+suffix;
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
      processPixels(image);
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
         if(!lightness)target.stf=source.stf;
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

/** Preserve the removal entry point for callers that include this script. */
function SPMRemoveSpikes(source,mask,inPlace) {
   return SPMMaskedOutput(source,mask,"removed",inPlace);
}

/** Validate registration geometry before allocating any copies. Coincident
 * stars and comparable nonlinear stretches are prerequisites supplied by the user. */
function SPMCheckPair(source,reference) {
   for(const view of [source,reference])
      if(!view || view.isNull || !view.isMainView || view.image.isComplex)
         throw new Error("Select two stretched grayscale or RGB main images.");
   if(source.id===reference.id)
      throw new Error("Select a reference image different from the source.");
   if(source.image.width!==reference.image.width || source.image.height!==reference.image.height)
      throw new Error("Source and reference must be registered and have identical dimensions.");
}

/** Extract CIE L* directly into a hidden grayscale window. ChannelExtraction
 * shows its output before returning, so hiding that output afterward would
 * still briefly activate it. Use the same RGB working space, sample format
 * and astrometric solution on the private working images. */
function SPMHiddenLightness(copy,id) {
   const source=copy.mainView;
   const ws=new RGBWorkingSpace;
   ws.channels=ws.channels.map(row=>[1,row[1],row[2]]);
   ws.applyGlobalRGBWS=false;
   if(!ws.executeOn(source,false))throw new Error("RGBWorkingSpace failed on the RGB copy.");
   const im=source.image;
   const light=new ImageWindow(im.width,im.height,1,im.bitsPerSample,im.isReal,false,id);
   try {
      const target=light.mainView;
      target.beginProcess(UndoFlag.NoSwapFile);
      try {source.image.getLightness(target.image,new Rect(0,0,im.width,im.height));}
      finally {target.endProcess();}
      if(copy.hasAstrometricSolution)light.copyAstrometricSolution(copy);
      return light;
   } catch(err) {
      light.forceClose();
      throw err;
   }
}

/** Reserve private identifiers, including the stars output generated by
 * StarXTerminator. With a hidden input, the stars window stays hidden too. */
function SPMExtractStars(view,keepReference=false) {
   const im=view.image,color=im.isColor;
   let id="SPM_work",n=1;
   while(["","_L","_stars","_L_stars"].some(s=>!ImageWindow.windowById(id+s).isNull))
      id="SPM_work_"+n++;
   const targetId=color?id+"_L":id,starsId=targetId+"_stars";
   let copy=null,light=null,separating=false,luminance=null;
   try {
      copy=new ImageWindow(im.width,im.height,im.numberOfNominalChannels,im.bitsPerSample,im.isReal,color,id);
      const target=copy.mainView;
      target.beginProcess(UndoFlag.NoSwapFile);
      try {target.image.assign(im,new Rect(0,0,im.width,im.height),0,im.numberOfNominalChannels-1);}
      finally {target.endProcess();}
      if(view.window.hasAstrometricSolution)copy.copyAstrometricSolution(view.window);
      if(color) {
         light=SPMHiddenLightness(copy,targetId);
         copy.forceClose();copy=null;
      }
      // Snapshot the full nominal channel before StarXTerminator changes
      // it. The copy constructor retains the native integer or float format.
      const input=(light||copy).mainView;
      if(color || keepReference)luminance=new Image(input.image);
      SPMCheckAbort();
      const xt=new StarXTerminator;
      xt.output_stars=true;xt.unscreen=true;
      separating=true;
      if(!xt.executeOn(input,false))
         throw new Error("StarXTerminator failed on "+view.id+". Check the model, license and Process Console.");
      const generated=ImageWindow.windowById(starsId);
      if(generated.isNull)throw new Error("StarXTerminator did not create the expected stars image.");
      const stars=generated.mainView.image;
      if(stars.isColor || stars.width!==im.width || stars.height!==im.height)
         throw new Error("Unexpected StarXTerminator output geometry.");
      return {stars:new Image(stars),luminance};
   } catch(err) {
      if(luminance)luminance.free();
      throw err;
   } finally {
      if(separating) {
         const w=ImageWindow.windowById(starsId);
         if(!w.isNull)w.forceClose();
      }
      if(light && !light.isNull)light.forceClose();
      if(copy && !copy.isNull)copy.forceClose();
   }
}

/** Keep the unscreened layers separate from the masks. For compatibility
 * with saved instances and callers the l/rgb fields denote source/reference
 * roles throughout, independent of the actual channel counts. A grayscale
 * source already has a full-resolution copy in the preview frames. */
class SPMPreparedPair {
   constructor(l,progress) {
      if(typeof StarXTerminator==="undefined")
         throw new Error("Bright star replacement requires RC-Astro StarXTerminator. The single-image tools remain available.");
      this.l=l;this.lHistory=l.historyIndex;
      progress(l.image.isColor?"Extracting source L* and separating stars…":"Separating stars on a copy of the source…");
      const extraction=SPMExtractStars(l);
      this.lStars=extraction.stars;
      this.lSource=extraction.luminance;
   }
   matchesL(l) {
      return this.lStars && l && !l.isNull && !this.l.isNull &&
         l.id===this.l.id && l.historyIndex===this.lHistory;
   }
   matchesRGB(rgb) {
      return this.rgbStars && rgb && !rgb.isNull && !this.rgb.isNull &&
         rgb.id===this.rgb.id && rgb.historyIndex===this.rgbHistory;
   }
   freeRGB() {
      if(this.rgbStars)this.rgbStars.free();
      if(this.rgbSource)this.rgbSource.free();
      this.rgbStars=this.rgbSource=null;
   }
   loadRGB(rgb,progress) {
      if(this.matchesRGB(rgb))return;
      this.freeRGB();
      this.rgb=rgb;this.rgbHistory=rgb.historyIndex;
      progress(rgb.image.isColor?"Extracting reference L* and separating stars…":"Separating stars on a copy of the reference…");
      const extraction=SPMExtractStars(rgb,true);
      this.rgbStars=extraction.stars;
      this.rgbSource=extraction.luminance;
   }
   check(l,rgb) {
      if(!this.matchesL(l) || !this.matchesRGB(rgb))
         throw new Error("An input changed. Refresh the preview with the magnifier.");
   }
   free() {
      if(this.lStars)this.lStars.free();
      if(this.lSource)this.lSource.free();
      this.lStars=this.lSource=null;
      this.freeRGB();
   }
}


/** Independent masks allow the two sets of spike axes to differ.
 * Fuse isolation and the two PixelMath steps in bounded strips so two extra
 * full-size bright-star images are unnecessary. Leave unselected pixels
 * (including out-of-range data) and all alpha channels bit-for-bit alone. */
function SPMReplaceStars(image,lMask,rgbMask,pair,checkAbort) {
   const w=image.width,h=image.height;
   if(image.isColor || [lMask,rgbMask,pair.lStars,pair.rgbStars].some(im=>!im || im.width!==w || im.height!==h || im.isColor))
      throw new Error("The L image, star layers and both masks must have matching grayscale geometry.");
   const rows=Math.min(h,Math.max(1,Math.floor(262144/w)));
   const lWeights=new Float32Array(w*rows),rgbWeights=new Float32Array(w*rows);
   const samples=new Float64Array(w*rows);
   const from=new Float64Array(w*rows),to=new Float64Array(w*rows);
   for(let y=0;y<h;y+=rows) {
      if(checkAbort)checkAbort();
      const bottom=Math.min(h,y+rows),rect=new Rect(0,y,w,bottom),n=w*(bottom-y);
      lMask.getSamples(lWeights,rect,0);
      rgbMask.getSamples(rgbWeights,rect,0);
      let i=0;
      while(i<n && lWeights[i]>=1 && rgbWeights[i]>=1)++i;
      if(i===n)continue;
      image.getSamples(samples,rect,0);
      pair.lStars.getSamples(from,rect,0);
      pair.rgbStars.getSamples(to,rect,0);
      for(;i<n;++i) {
         const a=(1-lWeights[i])*from[i],b=(1-rgbWeights[i])*to[i];
         if(a===0 && b===0)continue;
         // Unscreen: 1 - (1-L)/(1-a). At a fully saturated star the
         // underlying sky is unknowable. Use black so the reference sets that pixel.
         const sky=a>=1?0:Math.min(1,Math.max(0,(samples[i]-a)/(1-a)));
         // Screen: 1 - (1-sky)*(1-b). Truncate, never rescale the image.
         const value=sky+(1-sky)*b;
         if(!Number.isFinite(value))throw new Error("Non-finite sample in star replacement.");
         samples[i]=Math.min(1,Math.max(0,value));
      }
      image.setSamples(samples,rect,0);
   }
}


/** Keep one set of preview data per luminance image for this dialog.
 * The frame owns both masks and the original source. The extraction pair
 * owns the reference, any extracted source L* and both unscreened layers.
 * Changing the visible side only selects a cache, without allocating images. */
class SPMPreviewFrames {
   constructor(view,mask,count=0,lStars=[]) {
      const source=view.image;
      this.sourceId=view.id;
      this.history=view.historyIndex;
      this.pair=null;
      this.rgbMask=null;
      source.pushSelections();
      try {source.resetSelections();this.source=new Image(source);}
      finally {source.popSelections();}
      const neutral=[.5,0,1,0,1],stf=view.stf;
      this.lDisplay={cache:{},stretch:stf.some(row=>row.some((v,i)=>v!==neutral[i]))?stf:null};
      // The original RGB preview and its grayscale L* comparison must
      // never share a source bitmap or display stretch.
      this.resultDisplay=source.isColor?{cache:{}}:this.lDisplay;
      this.rgbDisplay={cache:{}};
      this.selectSource(false);
      this.setLMask(mask,count,lStars);
   }
   setLMask(mask,count,lStars) {
      // Only source core positions and sizes constrain the reference.
      // Changes to the halo, growth, blur or rendered radius can reuse it.
      const centers=SPMSpikeCenters(lStars);
      if(this.rgbMask && (this.lCenters.length!==centers.length ||
         centers.some((s,i)=>s.x!==this.lCenters[i].x || s.y!==this.lCenters[i].y ||
                             s.radius!==this.lCenters[i].radius)))
         this.invalidateMask(true);
      this.lCenters=centers;
      this.mask=new Image(mask);
      this.maskBitmap=SPMPreviewBitmap(mask);
      this.count=count;
   }
   attachRGB(pair,mask,count) {
      this.rgbMask=new Image(mask);
      this.rgbCount=count;
      this.pair=pair;
   }
   /** Invalidate the affected mask and its products. The final blend
    * depends on both masks, but a source bitmap and median depend on neither. */
   invalidateMask(rgb) {
      const display=rgb?this.rgbDisplay:this.lDisplay;
      delete display.effect;
      delete display.cache.stars;
      delete display.cache.removed;
      delete this.resultDisplay.cache.result;
      if(rgb) {
         if(this.rgbMask)this.rgbMask.free();
         this.rgbMask=this.rgbMaskBitmap=null;
         this.rgbCount=0;
      } else {
         if(this.mask)this.mask.free();
         this.mask=this.maskBitmap=null;
         this.count=0;
      }
   }
   detachRGB() {
      this.selectSource(false);
      this.invalidateMask(true);
      this.rgbDisplay={cache:{}};
      this.pair=null;
   }
   selectSource(rgb,result=false) {
      this.rgbActive=rgb;
      this.display=rgb?this.rgbDisplay:result?this.resultDisplay:this.lDisplay;
   }
   get displaySource() {
      if(this.rgbActive)return this.pair.rgbSource;
      if(this.display!==this.lDisplay)return this.pair.lSource;
      return this.source;
   }
   get displayMask(){return this.rgbActive?this.rgbMask:this.mask;}
   get cache(){return this.display.cache;}
   get medians(){return this.display.medians;}
   /** Compare two finished Float32 masks, including growth, blur and RGB
    * exclusions. Use the same input and change just one option. The second
    * render exists only on request. Reuse both frames until this mask changes. */
   curveletEffect(settings,rgb) {
      const side=rgb?this.rgbDisplay:this.lDisplay;
      if(side.effect)return side.effect;
      const alternate=SPMCopyMaskOptions(settings);
      alternate.curveletAssist=!settings.curveletAssist;
      const input=rgb?this.pair.rgbStars:this.source;
      const id=rgb?this.pair.rgb.id+"_stars":this.sourceId;
      console.writeln("Comparing masks. Measuring "+id+" with Curvelet assist "+(alternate.curveletAssist?"on.":"off."));
      const engine=new SPMEngine({id:id,image:input},alternate,rgb?this.lCenters:null);
      engine.analyze();
      const other=engine.stars.length?engine.render():null;
      try {
         const current=rgb?this.rgbMask:this.mask;
         const second=other?other.mainView.image:null;
         const off=settings.curveletAssist?second:current;
         const on=settings.curveletAssist?current:second;
         const cached=this.maskPreview(rgb);
         return side.effect=SPMCompareCurveletMasks(off,on,current,cached);
      } finally {if(other)other.forceClose();}
   }
   maskPreview(rgb) {
      if(!rgb)return this.maskBitmap;
      if(!this.rgbMaskBitmap)this.rgbMaskBitmap=SPMPreviewBitmap(this.rgbMask);
      return this.rgbMaskBitmap;
   }
   bitmap(kind,useSTF,localContrast=false) {
      if(kind==="mask")return this.maskPreview(this.rgbActive);
      if(this.cache.stf!==useSTF || this.cache.contrast!==localContrast)
         this.display.cache={stf:useSTF,contrast:localContrast};
      if(this.cache[kind])return this.cache[kind];
      if(kind==="source" && !useSTF && !localContrast)
         return this.cache.source=SPMPreviewBitmap(this.displaySource);
      // Blend at output precision so the result preview matches both
      // integer sources and high-precision floating-point lightness.
      const display=kind==="result"?new Image(this.displaySource):new Image;
      try {
         const src=this.displaySource,rect=new Rect(0,0,src.width,src.height);
         // Standard isolation uses the original image. The reference mask
         // isolates unscreened stars from the extracted layer.
         const input=kind==="stars" && this.rgbActive?this.pair.rgbStars:src;
         if(kind!=="result")display.assign(input,rect,0,input.numberOfChannels-1);
         if(kind==="result")SPMReplaceStars(display,this.mask,this.rgbMask,this.pair);
         else if(kind==="removed" || kind==="stars") {
            // A large RGB preview needs just one processed comparison at a time.
            delete this.cache[kind==="stars"?"removed":"stars"];
            if(kind==="removed" && !this.medians)this.display.medians=SPMChannelMedians(src);
            SPMApplyMaskSamples(display,this.displayMask,kind,this.medians);
         }
         if(useSTF) {
            if(!this.display.stretch)this.display.stretch=src.computeAutoStretch();
            display.applyDisplayFunction(this.display.stretch);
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
      this.detachRGB();this.invalidateMask(false);
      this.source.free();
      this.lCenters=this.source=this.lDisplay=this.rgbDisplay=this.resultDisplay=this.display=null;
   }
}

/** Retain the two true grayscale previews and the coordinates of changes.
 * Off minus on is the increase in protection since black protects. Paint
 * colors only on a separate assisted frame, built on first request.
 * No selections in one pass means a completely white mask for that pass. */
function SPMCompareCurveletMasks(off,on,current,cached) {
   const w=current.width,h=current.height,rows=Math.min(h,Math.max(1,Math.floor(262144/w)));
   const frame=mask=>{
      if(mask===current && cached)return cached;
      if(mask)return SPMPreviewBitmap(mask);
      const white=new Bitmap(w,h);white.fill(0xffffffff);return white;
   };
   const a=new Float32Array(w*rows),b=new Float32Array(w*rows);
   if(!off)a.fill(1);
   if(!on)b.fill(1);
   const more=[],less=[];
   for(let y=0;y<h;y+=rows) {
      SPMCheckAbort();
      const bottom=Math.min(h,y+rows),rect=new Rect(0,y,w,bottom);
      if(off)off.getSamples(a,rect,0);
      if(on)on.getSamples(b,rect,0);
      for(let i=0,n=w*(bottom-y);i<n;++i) {
         const delta=a[i]-b[i];
         if(Math.abs(delta)>=1/255)(delta>0?more:less).push(y*w+i);
      }
   }
   return {
      off:frame(off),on:frame(on),more:more.length,less:less.length,
      get highlighted() {
         if(!this.more && !this.less)return this.on;
         if(!this.overlay) {
            const bitmap=new Bitmap(this.on);
            for(const i of more)bitmap.setPixel(i%w,Math.floor(i/w),0xff006aff);
            for(const i of less)bitmap.setPixel(i%w,Math.floor(i/w),0xffe25800);
            this.overlay=bitmap;
         }
         return this.overlay;
      }
   };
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
   this.curveletAssist = SPMHasCurvelets();
   this.autoAngle = true;
   this.angleDegrees = 0;
   this.maxLength = 600;
   this.coreRadiusPercent = 100;
   this.haloRadiusPercent = 0;
   this.haloFadePercent = 80;
   this.growRadius = 0;
   this.blurSigma = 0;
   this.autoPreview = true;
   this.sourceSTF = false;
   this.localContrast = false;
   this.blinkInterval = .75;
   this.previewComparison = "mask";
   this.splitView = false;
   this.splitPosition = .5;
   this.sourceId = "";
   this.replaceStars = false;
   this.lId = "";
   this.rgbId = "";
   this.rgbSettings = null; // Saved reference settings, including legacy RGB instances.
}

/** Explicit instance schema: exclude caches, native views and pixel data.
 * Typed getters preserve booleans and numerical precision across icon saves.
 * Missing keys retain defaults, allowing older instances to load new options.
 */
const SPM_MASK_TYPES = {
   minArea:"number",coreThreshold:"number",adaptThresholds:"boolean",
   minArms:"number",spikeContrast:"number",curveletAssist:"boolean",autoAngle:"boolean",angleDegrees:"number",
   maxLength:"number",
   coreRadiusPercent:"number",haloRadiusPercent:"number",haloFadePercent:"number",
   growRadius:"number",blurSigma:"number"
};
var SPM_PARAMETER_TYPES = {
   ...SPM_MASK_TYPES,
   autoPreview:"boolean",sourceSTF:"boolean",localContrast:"boolean",blinkInterval:"number",previewComparison:"string",
   splitView:"boolean",splitPosition:"number",sourceId:"string",
   replaceStars:"boolean",lId:"string",rgbId:"string"
};
// Both stages use the same controls. Only detection and mask parameters
// and the selected comparison are independent. Viewer settings are shared.
function SPMCopyMaskOptions(from) {
   const settings=new SPMOptions;
   for(const key in SPM_MASK_TYPES)settings[key]=from[key];
   settings.previewComparison=from.previewComparison;
   return settings;
}
SPMOptions.prototype.exportParameters=function() {
   SPMValidate(this);
   Parameters.clear();
   Parameters.set("spmSchemaVersion",17);
   for(var key in SPM_PARAMETER_TYPES)Parameters.set(key,this[key]);
   if(this.rgbSettings) {
      for(const k in SPM_MASK_TYPES)Parameters.set("rgb_"+k,this.rgbSettings[k]);
      Parameters.set("rgbComparison",this.rgbSettings.previewComparison);
   }
};
SPMOptions.prototype.importParameters=function() {
   if(Parameters.has("spmSchemaVersion")&&Parameters.getInteger("spmSchemaVersion")>17)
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
   // Preserve the full-strength halo of icons saved before fade was adjustable.
   if(this.haloRadiusPercent>0 && !Parameters.has("haloFadePercent"))this.haloFadePercent=0;
   if(!Parameters.has("previewComparison") && Parameters.has("compareRemoval"))
      this.previewComparison=Parameters.getBoolean("compareRemoval")?"removed":"mask";
   if(this.replaceStars || Parameters.has("rgbComparison")) {
      const rgb=this.rgbSettings=SPMCopyMaskOptions(this);
      for(const k in SPM_MASK_TYPES)if(Parameters.has("rgb_"+k))
         rgb[k]=SPM_MASK_TYPES[k]==="boolean"?Parameters.getBoolean("rgb_"+k):Parameters.getReal("rgb_"+k);
      if(Parameters.has("rgbComparison"))rgb.previewComparison=Parameters.getString("rgbComparison");
      else if(Parameters.has("replacementComparison")) {
         // Older instances used a single menu for both images and the result.
         const key=Parameters.getString("replacementComparison");
         rgb.previewComparison=key.endsWith("Removed")?"removed":key.endsWith("Bright")?"stars":"mask";
      }
   }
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
/** Keep saved comparison names independent of the order of the menu items. */
const SPM_COMPARISONS=[
   {kind:"mask",label:"Protection mask",short:"Mask"},
   {kind:"removed",label:"Spike-removed image",short:"Spike removal"},
   {kind:"stars",label:"Bright stars only",short:"Bright stars"}
];
/** Reject invalid settings before allocating image-sized buffers. */
function SPMValidate(o) {
   if(o.rgbSettings)SPMValidate(o.rgbSettings);
   if(!SPM_COMPARISONS.some(item=>item.kind===o.previewComparison))
      throw new Error("Invalid preview comparison.");
   function range(k,lo,hi) {
      if (!isFinite(o[k]) || o[k]<lo || o[k]>hi)
         throw new Error("Invalid setting: "+k);
   }
   range('minArea',1,10000); range('coreThreshold',0.0001,0.9999);
   range('minArms',0,4);
   range('spikeContrast',0.0001,.3); range('angleDegrees',0,90);
   range('maxLength',30,3000); range('growRadius',0,12);
   range('blurSigma',0,25); range('coreRadiusPercent',10,200); range('haloRadiusPercent',0,200);
   range('haloFadePercent',0,100);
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
function SPMEngine(view, options, lCenters=null) {
   this.lCenters=lCenters; // Only the RGB L* replacement mask has a reference.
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
         const asymmetric=vx+vy+spread>3*(vx+vy-spread);
         var elongated=o.adaptThresholds&&o.minArms>0&&!edge&&(asymmetric || thinExtent);
         var oversized=area>100000 || x1-x0>=Math.max(512,w*.15) || y1-y0>=Math.max(512,h*.15);
         // Even at the local cutoff a bright cross can extend well outside
         // a round core. Only reconsider a second-pass rejection due solely
         // to its span. Require measured ridges on both axes below.
         const checkCross=level===2 && elongated && !asymmetric && !oversized;
         if(!checkCross && (elongated || oversized)) {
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
         found.push({x:cx,y:cy,area:area,peak:peak,radius:radius,edge:edge,checkCross:checkCross});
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
SPMEngine.prototype.angleScore=function(star,angle,armScores=null) {
   var start=Math.max(18,star.radius*1.8),score=0;
   for (var arm=0;arm<4;++arm) {
      var values=[];
      for (var r=start;r<start+54;r+=3) {
         var p=this.strip(star,angle+arm*Math.PI/2,r);
         if (p) values.push(p.excess);
      }
      const contrast=values.length>=5?Math.max(0,SPMQuantile(values,.5)):0;
      if(armScores)armScores.push(contrast);
      score+=contrast;
   }
   return score;
};
/** A best score alone can be a noise maximum on a round star. Check
 * the median contrast and the ridge shape on the same ray. A provisional
 * cross must support both axes on one star, not just two opposite rays. */
SPMEngine.prototype.supportsAngle=function(star,angle) {
   const scores=[],start=Math.max(18,star.radius*1.8);
   this.angleScore(star,angle,scores);
   let axes=0;
   for(let arm=0;arm<4;++arm) {
      if(scores[arm]<this.armFloor)continue;
      if(!this.hasSpikeRidge(star,angle+arm*Math.PI/2,start,start+51))continue;
      axes|=1<<(arm%2);
      if(!star.checkCross || axes===3)return true;
   }
   return false;
};
/** Search [0,90) at 2-degree steps and refine at 0.25 degrees. */
SPMEngine.prototype.searchAngle=function(stars) {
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
   return ((best%90)+90)%90*Math.PI/180;
};
/** Preserve a supported orientation from ordinary stars. Only search the
 * provisional crosses separately when ordinary stars lack a usable ridge.
 * Final arm lengths still have to pass the two-axis check in measureStar. */
SPMEngine.prototype.findAngle=function() {
   if(!this.o.autoAngle)return this.angle=this.o.angleDegrees*Math.PI/180;
   const ordinary=this.candidates.filter(s=>!s.checkCross);
   const crosses=this.candidates.filter(s=>s.checkCross).slice(0,10);
   let stars=ordinary.filter(s=>!s.edge).slice(0,10);
   if(!stars.length)stars=ordinary.slice(0,10);
   this.angle=this.searchAngle(stars.length?stars:crosses);
   if(stars.length && crosses.length && !stars.some(s=>this.supportsAngle(s,this.angle))) {
      const fallback=this.searchAngle(crosses);
      if(crosses.some(s=>this.supportsAngle(s,fallback)))this.angle=fallback;
   }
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
   // A pair of opposite arms alone can be a bright linear feature.
   // Check the final lengths so a rejected tip cannot supply the second axis.
   if(star.checkCross && !((star.lengths[0] || star.lengths[2]) &&
                           (star.lengths[1] || star.lengths[3])))return false;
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
/** Store only the fitted centers and unscaled radii, never the large
 * profiles or a thresholded mask. A core-only L detection has no spikes. */
function SPMSpikeCenters(stars) {
   return stars.filter(s=>s.lengths.some(length=>length>0))
               .map(s=>({x:s.x,y:s.y,radius:s.radius}));
}

/** Match registered cores before drawing any RGB halos, spikes or growth.
 * A modest centroid offset is normal across different point spread functions.
 * Limit it to 60% of the smaller measured radius, with 2 and 5 px bounds.
 * Index L in cells as wide as the largest tolerance. Only nine cells can
 * contain a match. Keep the nearest RGB detection per L star and preserve
 * the original RGB order, angles, profiles and photometry. */
function SPMMatchRGBStars(stars,centers) {
   const limit=5,grid=new Map;
   for(const c of centers) {
      const key=Math.floor(c.x/limit)+","+Math.floor(c.y/limit);
      if(!grid.has(key))grid.set(key,[]);
      grid.get(key).push(c);
   }
   const matches=new Map;
   for(const star of stars) {
      const x=Math.floor(star.x/limit),y=Math.floor(star.y/limit);
      let nearest=null,best=Infinity;
      for(let j=y-1;j<=y+1;++j)for(let i=x-1;i<=x+1;++i) {
         const cell=grid.get(i+","+j);
         if(!cell)continue;
         for(const c of cell) {
            const dx=star.x-c.x,dy=star.y-c.y,d2=dx*dx+dy*dy;
            const tolerance=Math.min(limit,Math.max(2,.6*Math.min(c.radius,star.radius)));
            if(d2<=tolerance*tolerance && d2<best){nearest=c;best=d2;}
         }
      }
      if(nearest && (!matches.has(nearest) || best<matches.get(nearest).distance))
         matches.set(nearest,{star,distance:best});
   }
   const selected=new Set;
   for(const match of matches.values())selected.add(match.star);
   return stars.filter(s=>selected.has(s));
}

/** A rejected RGB star can still lie under the spike or halo of a real
 * match. Restore white over its core after growth and blur, tapering back
 * to the measured mask over one more radius. Never cut into a matched core.
 * Work only on small neighborhoods, with no second full-size mask. */
function SPMExcludeRGBNeighbors(win,rejected,matched) {
   const view=win.mainView;
   view.beginProcess(UndoFlag.NoSwapFile);
   try {
      const im=view.image;
      for(let k=0;k<rejected.length;++k) {
         if((k&63)===0)SPMCheckAbort();
         const s=rejected[k];
         let outer=2*s.radius;
         // An edge fit can put the whole core outside the frame. Check
         // intersection before Rect normalizes inverted coordinates.
         if(s.x+outer<0 || s.y+outer<0 || s.x-outer>=im.width || s.y-outer>=im.height)continue;
         const box=new Rect(Math.max(0,Math.floor(s.x-outer)),Math.max(0,Math.floor(s.y-outer)),
                            Math.min(im.width,Math.ceil(s.x+outer+1)),Math.min(im.height,Math.ceil(s.y+outer+1)));
         if(box.width<=0 || box.height<=0 || im.minimum(box,0,0)>=1)continue;
         for(const owner of matched) {
            const dx=owner.x-s.x,dy=owner.y-s.y;
            if(Math.abs(dx)<outer+owner.radius && Math.abs(dy)<outer+owner.radius)
               outer=Math.min(outer,Math.sqrt(dx*dx+dy*dy)-owner.radius);
         }
         if(outer<=0)continue;
         const pixels=new Float32Array(box.width*box.height),inner=outer/2;
         im.getSamples(pixels,box,0);
         let changed=false,i=0;
         for(let y=box.y0;y<box.y1;++y)for(let x=box.x0;x<box.x1;++x,++i) {
            if(pixels[i]>=1)continue;
            const dx=x-s.x,dy=y-s.y,white=SPMFade(Math.sqrt(dx*dx+dy*dy)-inner,inner);
            if(white>pixels[i]){pixels[i]=white;changed=true;}
         }
         if(changed)im.setSamples(pixels,box,0);
      }
   } finally {view.endProcess();}
}

/** Populate candidates and selected stars; report counts and length-limit hits. */
SPMEngine.prototype.analyze=function() {
   this.findCores();this.stars=[];this.unmatched=[];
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
   if(this.lCenters!==null) {
      const detected=this.stars;
      this.stars=SPMMatchRGBStars(this.stars,this.lCenters);
      const selected=new Set(this.stars);
      // Other bright cores can lie beneath a real arm even when they
      // fail the RGB arm count. Exclude their centers there as well.
      this.unmatched=this.candidates.filter(s=>!selected.has(s));
      console.writeln("Matched "+this.stars.length+" of "+detected.length+" reference detections to spiked stars in the source.");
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

const SPM_MIN_HALO_RAYS=12;

/** Estimate a local sky plane from the outer ends of the halo sampling rays.
 * The median along each ray suppresses single stars. Reject bright outliers
 * between fits so a crowded sector cannot tilt the plane toward a companion.
 * Coordinates are offsets from the fitted star, including for clipped stars.
 */
function SPMHaloSky(points) {
   let sky;
   for(let pass=0;pass<3;++pass) {
      const n=points.length;
      if(n<SPM_MIN_HALO_RAYS)return null;
      let x=0,y=0,z=0;
      for(const p of points){x+=p.x;y+=p.y;z+=p.z;}
      x/=n;y/=n;z/=n;
      let xx=0,yy=0,xy=0,xz=0,yz=0;
      for(const p of points) {
         const u=p.x-x,v=p.y-y;
         xx+=u*u;yy+=v*v;xy+=u*v;xz+=u*(p.z-z);yz+=v*(p.z-z);
      }
      const det=xx*yy-xy*xy;
      if(det<=1e-6*xx*yy)return null;
      const gx=(xz*yy-yz*xy)/det,gy=(yz*xx-xz*xy)/det;
      const level=SPMQuantile(points.map(p=>p.z-gx*p.x-gy*p.y),.5);
      sky={level,gx,gy};
      const residual=p=>Math.abs(p.z-level-gx*p.x-gy*p.y);
      const limit=Math.max(1e-8,4.5*SPMQuantile(points.map(residual),.5));
      points=points.filter(p=>residual(p)<=limit);
      if(points.length===n)break;
   }
   return sky;
}

/** Each sky sample represents a complete radial strip. Keeping all nine
 * samples places its median at the same nominal distance on every ray. */
SPMEngine.prototype.haloSkySamples=function(star,rays,bins) {
   const outer=[];
   for(const {dx,dy} of rays) {
      const tail=[];
      for(let j=0;j<=8;++j) {
         const r=(1.6+.05*j)*bins;
         const value=this.sample(star.x+r*dx,star.y+r*dy);
         if(!isFinite(value))break;
         tail.push(value);
      }
      if(tail.length===9)outer.push({x:1.8*bins*dx,y:1.8*bins*dy,z:SPMQuantile(tail,.5)});
   }
   return outer;
};

/** Measure only the diffuse light shared by many directions around a star.
 * Sample every two pixels, keeping clear of both spike axes. A separate sky
 * estimate well outside the bright core lets us follow wings below the spike
 * contrast threshold. This step never participates in star or arm selection.
 */
SPMEngine.prototype.measureHalo=function(star) {
   const reach=Math.max(96,16*star.radius,.8*Math.max.apply(null,star.lengths));
   const shortSide=Math.min(this.width,this.height);
   let bins=Math.floor(Math.min(600,.65*shortSide,reach)/2);
   if(bins<10)return null;
   const rays=[];
   for(let i=0;i<64;++i) {
      // Sixty degrees per quadrant, leaving 15 degrees on either side.
      const angle=star.angle+(Math.floor(i/16)*90+15+(i%16+.5)*60/16)*Math.PI/180;
      rays.push({dx:Math.cos(angle),dy:Math.sin(angle)});
   }
   let outer=this.haloSkySamples(star,rays,bins);
   // The outermost sample is 2*bins pixels away. If too few complete
   // strips fit, retry once at half the shorter image span. Keep the
   // longer reach for off-center stars and never relax the fit checks.
   const insetBins=Math.floor((shortSide-1)/4);
   if(outer.length<SPM_MIN_HALO_RAYS && insetBins>=10 && insetBins<bins) {
      bins=insetBins;
      outer=this.haloSkySamples(star,rays,bins);
   }
   const sky=SPMHaloSky(outer);
   if(!sky)return null;
   const profile=[],spread=[],noise=[],scatter=[];
   let first=0;
   for(let i=1;i<=bins;++i) {
      const ring=[];
      for(const ray of rays) {
         const x=2*i*ray.dx,y=2*i*ray.dy;
         const value=this.sample(star.x+x,star.y+y);
         if(isFinite(value))ring.push(value-sky.level-sky.gx*x-sky.gy*y);
      }
      // A fitted center can lie outside the image. Until a ring reaches
      // the frame there is no evidence for or against a halo.
      if(!ring.length) {
         profile[i]=spread[i]=0;
         continue;
      }
      if(!first)first=i;
      const level=SPMQuantile(ring,.5);
      profile[i]=level;
      spread[i]=1.4826*SPMQuantile(ring.map(v=>Math.abs(v-level)),.5);
      if(i>=.8*bins){noise.push(spread[i]);scatter.push(Math.abs(level));}
   }
   if(!first || !noise.length)return null;
   // Once in frame, three consecutive misses end the scan. A detached
   // source beyond a genuine gap cannot restart the radial profile.
   const sigma=SPMQuantile(noise,.5);
   const threshold=Math.max(1e-7,1e-5*(star.peak-sky.level),.2*sigma,4*SPMQuantile(scatter,.5));
   let last=0,gap=0;
   for(let i=first;i<=bins;++i) {
      if(profile[i]>threshold){last=i;gap=0;}
      else if(++gap===3)break;
   }
   if(last<2)return null;
   // A visible edge pixel can sit between the first sampled radius and
   // the preceding off-frame ring. Avoid interpolating toward a false zero.
   profile.fill(profile[first],1,first);
   spread.fill(spread[first],1,first);
   profile[0]=star.peak-sky.level;spread[0]=0;
   const radius=2*last*this.o.haloRadiusPercent/100;
   const feather=Math.max(2,.12*radius);
   // Move the start of the transition inward through the measured halo.
   // Keep the bright core and the outer boundary fixed at every fade setting.
   const inset=Math.max(0,radius-Math.max(2,star.radius))*this.o.haloFadePercent/100;
   return {sky,profile,spread,sigma,radius,feather,extent:radius+feather,
           fadeStart:radius-inset,fadeWidth:feather+inset};
};

/** Fade the halo radially before combining it with the arms. A compact source much
 * brighter than the local annulus should lose only the estimated halo light
 * when the mask is used for median fill. Interpolate the profile at the true
 * distance even when the user scales the footprint.
 */
function SPMHaloValue(h,dx,dy,r,value,core) {
   if(r<=2)return 1;
   const fade=SPMFade(r-h.fadeStart,h.fadeWidth);
   const pos=Math.min(.5*r,h.profile.length-1),i=Math.floor(pos),f=pos-i;
   const j=Math.min(i+1,h.profile.length-1);
   const model=Math.max(0,h.profile[i]*(1-f)+h.profile[j]*f);
   const width=h.spread[i]*(1-f)+h.spread[j]*f;
   const signal=value-h.sky.level-dx*h.sky.gx-dy*h.sky.gy;
   const margin=Math.max(.35*model,4*width,4*h.sigma,1e-7);
   // Ease through the wings of a companion. A hard threshold here clips
   // small stars to bright dots on a dark background.
   let protection=1;
   if(signal>model+.5*margin) {
      const fraction=model/signal;
      protection=fraction+(1-fraction)*SPMFade(signal-model-.5*margin,2*margin);
   }
   // A bright companion can also light up the original core profile. Cap
   // that contribution until the outer rim, even when the fade starts early.
   // Otherwise increasing the fade could darken a neighboring star.
   const edge=SPMFade(r-h.radius,h.feather);
   return fade*protection+(edge-fade)*Math.min(core,protection)+(1-edge)*core;
}

/** Union luminance-shaped cores, optional halos and measured spike profiles.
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
      const halo=o.haloRadiusPercent>0 && s.drawSpikes ? this.measureHalo(s) : null;
      var extent=Math.ceil(Math.max(halo?halo.extent:0,coreRadius,Math.max.apply(null,s.lengths))+s.profileWidth+2);
      var x0=Math.max(0,Math.floor(s.x)-extent),x1=Math.min(w-1,Math.ceil(s.x)+extent);
      var y0=Math.max(0,Math.floor(s.y)-extent),y1=Math.min(h-1,Math.ceil(s.y)+extent);
      var cs=Math.cos(s.angle),sn=Math.sin(s.angle);
      // Keep the original luminance response independent of halo measurement.
      var coreHigh=Math.max(2*s.floor,.8*Math.max(0,s.peak-s.background));
      for(var y=y0;y<=y1;++y) {
         var dy=y-s.y;
         for(var x=x0;x<=x1;++x) {
            var dx=x-s.x,dist=Math.sqrt(dx*dx+dy*dy),v=0;
            if(dist<=coreRadius) {
               var signal=this.sample(s.x+dx/scale,s.y+dy/scale)-s.background;
               if(isFinite(signal))v=SPMResponse(signal,s.floor,coreHigh)*SPMFade(dist-coreRadius+scale,scale);
            }
            if(halo && dist<halo.extent)
               v=SPMHaloValue(halo,dx,dy,dist,this.a[y*w+x],v);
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
         // Clamp without rescaling so the preview matches the output mask.
         win.mainView.beginProcess(UndoFlag.NoSwapFile);
         try{win.mainView.image.truncate(0,1);}finally{win.mainView.endProcess();}
         SPMCheckAbort();
      }
      if(this.unmatched && this.unmatched.length)
         SPMExcludeRGBNeighbors(win,this.unmatched,this.stars);
      win.keywords=[new FITSKeyword("COMMENT","","StarSpikeProtectionMask "+SPM_VERSION+": black protects; use without mask inversion."),
         new FITSKeyword("COMMENT","","Source: "+this.sourceId+"; selected stars: "+this.stars.length),
         new FITSKeyword("COMMENT","","Core area >= "+o.minArea+" px; core level "+this.coreLevel.toFixed(6)),
         new FITSKeyword("COMMENT","","Spike contrast "+this.armFloor.toFixed(6)+"; adaptive "+o.adaptThresholds),
         new FITSKeyword("COMMENT","","Curvelet assist: "+(this.useCurvelets?"on":"off")),
         new FITSKeyword("COMMENT","","Core radius: "+o.coreRadiusPercent+"% of measured core profile"),
         new FITSKeyword("COMMENT","","Star halo radius: "+(o.haloRadiusPercent>0?o.haloRadiusPercent+"% of measured extent":"off")),
         new FITSKeyword("COMMENT","","Halo fade: "+(o.haloRadiusPercent>0?o.haloFadePercent+"%":"inactive")),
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

/** One viewport and timer handle normal comparisons and temporary diagnostics. */
class SPMPreviewPanel extends Control {
 constructor(owner,o) {
   super(owner);
   this.comparison=o.previewComparison;
   // "source" denotes the reference frame, which is the unassisted mask
   // while comparing Curvelet masks. In Split view, frame names the left
   // side. The reference stays in ImageView
   // when the sides swap, so blinking only changes the overlay's clip region.
   this.frame=o.splitView?"source":this.comparison;
   this.viewer=new ImageView(this);
   // Leave the toolbar room for its labels even when the comparison
   // selector is hidden by the effect or replacement preview.
   this.viewer.setScaledMinSize(540,295);
   this.viewer.scrollbox.setScaledMinSize(100,80);
   this.viewer.statusMessage.wordWrapping=true;
   this.viewer.statusMessage.minWidth=this.font.width("Spike removal  |  Source")+Math.ceil(8*this.displayPixelRatio);
   // Only fit on the first frame of a new source.
   this.viewer.onShow=()=>this.viewer.scrollbox.viewport.update();
   this.savedView=null;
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
      "Enhance faint detail in the source, spike-removed and bright-star previews. For linear images, turn on Display STF. Detection, masks and outputs stay unchanged.":
      "Local contrast requires PixInsight 1.9.6 build 1727 or later.";
   this.viewer.appendTopControl(this.contrast);
   this.split=new ToolButton(this);
   this.split.setScaledFixedSize(24,24);
   this.split.icon=this.scaledResource(CoreApplication.versionBuild>=1727?
      ":/real-time-preview/split-view.png":":/icons/window-split.png");
   this.split.checkable=true;this.split.checked=o.splitView;
   const splitTip="Split view. Drag the divider to compare the source with the selected result. Play or Step swaps sides. Turn off to show the left image alone.";
   this.clearSplit=SPMInstallSplit(this,o);
   this.interval=new NumericEdit(this);
   this.interval.label.text="Interval (s)";
   this.interval.setRange(.1,10);this.interval.setPrecision(2);this.interval.setValue(o.blinkInterval);
   this.interval.edit.setScaledFixedWidth(64);
   this.interval.toolTip="Time per frame, from 0.10 to 10.00 seconds.";
   const label=new Label(this);label.text="Compare source with";
   this.compare=new ComboBox(this);
   for(const item of SPM_COMPARISONS)this.compare.addItem(item.label);
   this.compare.setFixedWidth(Math.max(...SPM_COMPARISONS.map(item=>this.compare.font.width(item.label)))+
                              Math.ceil(40*this.displayPixelRatio));
   this.compare.toolTip="Choose a comparison for the current source.";
   // The settings column owns the button. The preview controls its action
   // and availability so it always reflects the currently displayed image.
   this.resultButton=new PushButton(owner.parameters);
   const previewText="Preview replaced stars",backText="Back to reference mask";
   // Keep the native button border. A style-sheet border makes the
   // PixInsight default-button indicator stipple the entire colored face.
   this.resultButton.styleSheet=
      "QPushButton { background-color: #1668a9; color: white; font-weight: bold; }"+
      "QPushButton:focus { background-color: #14568d; }"+
      "QPushButton:hover { background-color: #1976bc; }"+
      "QPushButton:pressed { background-color: #104c7b; }"+
      "QPushButton:disabled { background-color: #c9cdd2; color: #555b61; }";
   const buttonFont=this.resultButton.font,scale=this.displayPixelRatio;
   buttonFont.bold=true;
   const resultWidth=Math.ceil(Math.max(buttonFont.width(previewText),buttonFont.width(backText))+32*scale);
   const resultHeight=Math.ceil(Math.max(32*scale,buttonFont.height+12*scale));
   this.resultButton.onClick=()=>owner.toggleResult(!this.showingResult);
   // This is a temporary view, never an output or saved comparison.
   this.effectButton=new PushButton(owner.spikesGroup);
   this.effectButton.text="Compare masks";
   this.effectButton.defaultButton=false;
   this.effectButton.toolTip="Blink the masks with Curvelet assist off and on, or compare them side by side in Split view. This leaves the checkbox unchanged.";
   this.effectButton.onClick=()=>owner.toggleEffect();
   this.highlight=new CheckBox(this);
   this.highlight.text="Highlight differences";
   this.highlight.checked=false;
   this.highlight.toolTip="Color differences on the Assist on mask. Blue means more protection and orange means less. The Assist off mask stays grayscale.";
   this.effectStatus=()=>{
      const pair=owner.frames.display.effect;
      if(!pair.more && !pair.less)return "No visible effect. Protection changed by less than 1/255 at every pixel.";
      const color=this.highlight.checked;
      return "Curvelet assist   ·   "+(color?"Blue: more":"More")+" protection ("+pair.more+" px)   ·   "+
         (color?"Orange: less":"Less")+" protection ("+pair.less+" px)";
   };
   this.highlight.onCheck=checked=>{
      if(this.comparison!=="effect" || !owner.frames)return;
      // When paused, show the frame carrying the colors immediately.
      const showOn=checked && !this.timer.isRunning && !this.split.checked;
      this.showFrame(showOn?"effect":this.frame);
      owner.status.text=this.effectStatus();
   };
   this.configureComparisons=(paired=false,result=false,effect=false)=>{
      const settings=paired?o.rgbSettings:o;
      const comparison=result?"result":effect?"effect":settings.previewComparison;
      // Preserve the visible side across ordinary mask recalculations.
      if(this.paired===paired && this.showingResult===result && this.comparison===comparison)return;
      this.paired=paired;
      this.showingResult=paired&&result;
      this.resultButton.visible=paired;
      this.resultButton.text=this.showingResult?backText:previewText;
      this.resultButton.defaultButton=false;
      this.resultButton.setFixedSize(resultWidth,resultHeight);
      this.resultButton.toolTip=this.showingResult?"Return to the reference mask previews.":
         "Blink the replacement result against the original source luminance.";
      this.effectButton.text=effect?"Back to preview":"Compare masks";
      this.highlight.visible=effect;
      this.compare.visible=!this.showingResult && !effect;
      label.visible=!effect;
      label.text=this.showingResult?"Original and replaced stars":paired?"Compare reference with":"Compare source with";
      this.split.toolTip=effect?"Split view. Drag to compare the two masks. Play or Step swaps sides.":splitTip;
      const index=SPM_COMPARISONS.findIndex(item=>item.kind===settings.previewComparison);
      this.compare.currentItem=index;
      this.comparison=comparison;
      this.frame=o.splitView?"source":this.comparison;
   };
   this.configureComparisons(o.replaceStars);
   const playIcon=this.scaledResource(":/icons/play.png"),stopIcon=this.scaledResource(":/icons/media-stop.png");
   this.play=new ToolButton(this);this.play.setScaledFixedSize(24,24);
   this.step=new ToolButton(this);this.step.setScaledFixedSize(24,24);
   this.step.icon=this.scaledResource(":/icons/step-forward.png");
   this.step.toolTip="Pause and show the other frame. In Split view, swap sides.";
   const maskStatus="Mask · Black protects";
   this.timer=new Timer(o.blinkInterval,true,this);
   this.stop=()=>{
      this.timer.stop();this.play.icon=playIcon;this.play.toolTip="Start blinking. In Split view, swap sides at each interval.";
   };
   this.showFrame=kind=>{
      if(!owner.frames || !owner.frames.mask || (this.paired&&!owner.frames.rgbMask))return false;
      try {
         const split=this.split.checked,contrast=this.contrast.checked;
         owner.frames.selectSource(this.paired && !this.showingResult,this.showingResult);
         // Keep both masks in the same display space. Source STF and
         // Local contrast apply only to ordinary image comparisons.
         const pair=this.comparison==="effect"?owner.frames.display.effect:null;
         const bitmap=frame=>{
            if(!pair)return owner.frames.bitmap(frame,o.sourceSTF,contrast);
            if(frame==="source")return pair.off;
            return this.highlight.checked?pair.highlighted:pair.on;
         };
         const base=bitmap(split?"source":kind);
         const overlay=split?bitmap(this.comparison):null;
         if(overlay!==this.overlay)this.clearSplit();
         this.overlay=overlay;
         this.frame=kind;this.displayedSTF=o.sourceSTF;this.displayedContrast=contrast;
         const saved=this.savedView;
         const sameSource=saved && saved.id===owner.frames.sourceId &&
                          saved.width===base.width && saved.height===base.height;
         if(!this.viewer.isValid || (saved && !sameSource)) {
            this.viewer.setImage(base);
            if(sameSource) {
               this.viewer.regenerate(null,saved.zoom);
               const box=this.viewer.scrollbox;
               box.horizontalScrollPosition=saved.x;
               box.verticalScrollPosition=saved.y;
            } else this.viewer.zoomToFit();
         }
         else if(base!==this.baseBitmap)this.viewer.regenerate(base);
         else this.viewer.forceRedraw();
         this.savedView=null;
         this.baseBitmap=base;
         // Keep both side labels visible at the minimum dialog width.
         const reference=pair?"Assist off":this.showingResult?"Original":this.paired?"Reference":"Source";
         const comparison=pair?"Assist on":this.showingResult?"Replaced":SPM_COMPARISONS[this.compare.currentItem].short;
         const current=kind==="source"?reference:comparison;
         if(split)this.viewer.setStatusMessage(current+"  |  "+(kind==="source"?comparison:reference));
         else this.viewer.setStatusMessage(pair?current:kind==="mask"?maskStatus:
            current+(o.sourceSTF?" · STF on":" · STF off"));
         return true;
      } catch(err) {
         this.stop();this.viewer.setStatusMessage("Cannot display the preview: "+String(err));return false;
      }
   };
   const advance=()=>this.showFrame(this.frame==="source"?this.comparison:"source");
   this.step.onClick=()=>{this.stop();advance();};
   this.startBlink=()=>{
      this.play.icon=stopIcon;this.play.toolTip="Stop blinking and hold this frame.";this.timer.start();
   };
   this.play.onClick=()=>{
      if(this.timer.isRunning){this.stop();return;}
      if(advance())this.startBlink();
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
         this.viewer.setStatusMessage(v?"Step to see contrast":maskStatus);
      } else this.refresh();
   };
   this.split.onClick=()=>{
      this.stop();
      o.splitView=this.split.checked;
      this.showFrame(o.splitView?"source":this.frame);
   };
   this.compare.onItemSelected=index=>{
      if(index<0 || this.showingResult || this.comparison==="effect")return;
      const settings=this.paired?o.rgbSettings:o;
      this.comparison=settings.previewComparison=SPM_COMPARISONS[index].kind;
      const kind=this.split.checked && this.frame==="source"?"source":this.comparison;
      if(!owner.frames || !owner.frames.mask || (this.paired&&!owner.frames.rgbMask)){this.frame=kind;return;}
      if(this.showFrame(kind) && this.timer.isRunning)this.timer.start();
   };
   this.refresh=()=>{
      if(!owner.frames)return;
      const showsImage=this.comparison!=="effect" && (this.split.checked || this.frame!=="mask");
      const changed=this.displayedSTF!==o.sourceSTF || this.displayedContrast!==this.contrast.checked;
      if(!this.baseBitmap || !this.viewer.isValid || (showsImage && changed))this.showFrame(this.frame);
   };
   this.onHide=()=>{this.stop();this.clearSplit();};
   const row=new HorizontalSizer;row.spacing=8;
   row.add(label,0,Alignment.Center);row.add(this.compare,0,Alignment.Center);
   row.add(this.highlight,0,Alignment.Center);
   row.addStretch();
   for(const c of [this.split,this.interval,this.play,this.step])row.add(c,0,Alignment.Center);
   this.sizer=new VerticalSizer;this.sizer.spacing=8;
   this.sizer.add(this.viewer,100);this.sizer.add(row);
   this.clear();
 }
 setReady(ready) {
   this.effectButton.enabled=ready && !this.showingResult && SPMHasCurvelets();
   this.resultButton.enabled=ready && this.paired;
   this.resultButton.defaultButton=false;
   this.play.enabled=ready;this.step.enabled=ready;this.split.enabled=ready;
   this.stf.enabled=ready && this.comparison!=="effect";
   this.contrast.enabled=ready && this.comparison!=="effect" && this.hasLocalContrast;
 }
 clear(frames,keepDisplay=false) {
   // Remember only the transform before freeing the pixels. Several settings
   // can change before the new mask is ready, so ignore subsequent clears.
   if(frames && this.viewer.isValid) {
      const box=this.viewer.scrollbox;
      const scale=this.viewer.imageToViewport(1,0).x-this.viewer.imageToViewport(0,0).x;
      this.savedView={id:frames.sourceId,width:frames.source.width,height:frames.source.height,
         zoom:scale>=1?Math.round(scale):-Math.round(1/scale),
         x:box.horizontalScrollPosition,y:box.verticalScrollPosition};
   }
   if(this.comparison==="effect")this.configureComparisons(this.paired);
   this.stop();this.setReady(false);this.baseBitmap=null;
   // ImageView owns the displayed copy. Keep the viewport and any split
   // overlay steady while settings change, without retaining full image data.
   if(keepDisplay && this.viewer.isValid) {
      this.viewer.setStatusMessage("Preview out of date");
      return;
   }
   this.clearSplit();this.overlay=null;
   this.frame=this.split.checked?"source":this.comparison;this.viewer.clear();
   this.viewer.setStatusMessage("No preview available.");
 }
}

/** Choose an action before starting an expensive render. A preview or a saved
 * comparison can preselect a new image, never an edit to the source. */
class SPMOutputDialog extends Dialog {
 constructor(sourceId,comparison,referenceId=null,colorSource=false) {
   super();
   this.windowTitle="Star Spike Protection Mask — Output";
   const source=new Label(this);
   source.useRichText=true;
   source.text=referenceId?"Source  <b>"+sourceId+"</b><br/>Reference  <b>"+referenceId+"</b>":"Source image  <b>"+sourceId+"</b>";
   const group=new GroupBox(this);group.title="Choose a result";
   group.sizer=new VerticalSizer;group.sizer.margin=8;group.sizer.spacing=6;
   this.options={};
   const add=(action,label,tip)=>{
      const radio=new RadioButton(group);
      radio.text=label;radio.toolTip=tip;
      this.options[action]=radio;group.sizer.add(radio);
   };
   if(referenceId) {
      add("new",colorSource?"Create a new grayscale L* image with replaced stars":"Create a new image with replaced stars",
          "Keep both source and reference unchanged.");
      if(!colorSource)
         add("apply","Replace stars in the source image","Only the grayscale source is edited. Use PixInsight Undo to restore it.");
      this.options.new.checked=true;
   } else {
      add("mask","Create a protection mask","Open a grayscale mask. Black protects the selected stars.");
      add("new","Create a spike-removed image","Replace the selected stars and spikes with the channel medians in a new image.");
      add("stars","Create an image with bright stars only","Keep the selected stars, spikes and enabled halos on black in a new image.");
      add("apply","Apply spike removal to the source","Edit the source image. PixInsight Undo restores its previous pixels.");
      this.options[comparison==="removed"?"new":comparison].checked=true;
   }
   const confirm=new PushButton(this),cancel=new PushButton(this);
   confirm.icon=this.scaledResource(":/process-interface/execute.png");
   confirm.toolTip="Run the selected action.";confirm.defaultButton=true;
   cancel.icon=this.scaledResource(":/process-interface/cancel.png");
   cancel.toolTip="Return to settings without processing the image.";cancel.escapeButton=true;
   confirm.onClick=()=>this.ok();cancel.onClick=()=>this.cancel();
   const row=new HorizontalSizer;row.spacing=6;row.addStretch();
   for(const button of [confirm,cancel]){button.setScaledFixedSize(34,26);row.add(button);}
   this.sizer=new VerticalSizer;this.sizer.margin=12;this.sizer.spacing=10;
   this.sizer.add(source);this.sizer.add(group);this.sizer.add(row);
   this.setScaledMinWidth(360);this.adjustToContents();this.setFixedSize();
 }
 get action() {
   return Object.keys(this.options).find(key=>this.options[key].checked);
 }
}

/** A resolution-independent switch matching the one in Stellar Color Match. */
function SPMSwitchIcon(control,on) {
   const bytes=ByteArray.stringToUTF8('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 34 18">'+
      '<rect width="34" height="18" rx="9" fill="'+(on?'#1872b7':'#74787c')+'"/>'+
      '<circle cx="'+(on?25:9)+'" cy="9" r="7" fill="white"/></svg>');
   try {return Bitmap.fromSVGData(bytes,34,18,1,SVGRenderOption.Default|SVGRenderOption.LogicalPixels,control);}
   finally {bytes.clear();}
}

/** Rebuild the reference list when the source changes. Never select the
 * source itself, or silently substitute another view for a saved reference. */
function SPMSetReference(list,source,id) {
   const valid=[];
   list.excludedView=source||new View;
   list.getMainViews();
   for(const win of ImageWindow.windows) {
      const v=win.mainView;
      if(source && !source.isNull && source.id===v.id)continue;
      if(v.image.isComplex)list.remove(v);
      else valid.push(v);
   }
   const match=id?valid.find(v=>v.id===id):(valid.length===1?valid[0]:null);
   list.currentView=match||new View;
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
   const scale=this.displayPixelRatio;
   this.parameters=new Control(this);
   // Native titled GroupBoxes follow BBStarReduction's layout convention:
   // a six-pixel inner margin and four-pixel spacing in the settings column.
   this.selectionGroup=new GroupBox(this.parameters);this.selectionGroup.title="Star selection";
   this.spikesGroup=new GroupBox(this.parameters);this.spikesGroup.title="Spike detection";
   this.maskGroup=new GroupBox(this.parameters);this.maskGroup.title="Mask settings";
   const sourceLabel=new Label(this.parameters);
   sourceLabel.text="Source image";
   this.views=new ViewList(this.parameters);this.views.getMainViews();
   // Keep the original target when the reference selector is visible.
   if(o.replaceStars && o.lId)o.sourceId=o.lId;
   var initialView=SPMResolveSource(o,null);
   this.views.currentView=initialView||new View;
   if(o.replaceStars && (!initialView || initialView.image.isComplex))
      o.replaceStars=false;
   if(o.replaceStars && !o.rgbSettings)o.rgbSettings=SPMCopyMaskOptions(o);
   const maskOptions=()=>o.replaceStars?o.rgbSettings:o;
   this.replaceStars=new ToolButton(this.parameters);
   this.replaceStars.setScaledFixedSize(40,24);this.replaceStars.checkable=true;
   this.replaceStars.checked=o.replaceStars;
   const icons=[SPMSwitchIcon(this.replaceStars,false),SPMSwitchIcon(this.replaceStars,true)];
   this.replaceStars.iconWidth=icons[0].width;this.replaceStars.iconHeight=icons[0].height;
   const modeLabel=new Label(this.parameters);
   modeLabel.text="Replace bright stars";
   modeLabel.toolTip=this.replaceStars.toolTip="Define the source mask first. Switch on to choose a registered reference and adjust its mask. Either image can be grayscale or RGB. RGB contributes L* only.";
   modeLabel.onMousePress=(x,y,b)=>{
      if(b===MouseButton.Left && this.replaceStars.enabled) {
         this.replaceStars.checked=!this.replaceStars.checked;this.replaceStars.onClick();
      }
   };
   this.rgbViews=new ViewList(this.parameters);
   SPMSetReference(this.rgbViews,initialView,o.rgbId);
   const activeSource=()=>self.views.currentView;
   this.pair=null;
   this.releasePair=()=>{
      if(this.pair)this.pair.free();
      this.pair=null;
   };
   this.requirePair=()=>{
      if(!o.replaceStars || !this.pair)throw new Error("Select the source and reference images and refresh the preview.");
      this.pair.check(this.views.currentView,this.rgbViews.currentView);
      return this.pair;
   };
   this.numericControls={};
   function numeric(label,key,lo,hi,precision,tip,parent) {
      var c=new NumericControl(parent||self.parameters);c.label.text=label;c.autoEditWidth=false;
      c.real=precision!=0;
      c.setRange(lo,hi);c.slider.setRange(0,1000);c.setPrecision(precision);c.setValue(maskOptions()[key]);
      c.edit.setScaledFixedWidth(60);c.slider.setScaledMinWidth(72);
      c.toolTip=tip;
      c.onValueUpdated=function(v){
         if(v===maskOptions()[key])return;
         maskOptions()[key]=v;
         if(key==="haloRadiusPercent")self.haloFade.enabled=v>0;
         self.invalidate();
      };
      self.numericControls[key]=c;return c;
   }
   this.area=numeric("Minimum bright-core area (px)",'minArea',1,10000,0,
      "Main lower cutoff. Number of connected bright pixels above the core threshold, after slight smoothing. Raise this to protect only larger/brighter stars; lower it to include smaller stars. Not a stellar magnitude.",this.selectionGroup);
   this.adaptive=new CheckBox(this.selectionGroup);
   this.adaptive.text="Adapt thresholds to image brightness";
   this.adaptive.toolTip="Scale the core and spike cutoffs to the measured sky, noise and bright stars. Useful on linear images. Switch off for absolute luminance cutoffs.";
   this.adaptive.checked=maskOptions().adaptThresholds;
   this.adaptive.onCheck=function(v){maskOptions().adaptThresholds=v;self.invalidate();};
   this.core=numeric("Core luminance threshold",'coreThreshold',.0001,.9999,4,
      "With adaptive thresholds this is a fraction of the bright-star signal above sky. Otherwise it is absolute normalized luminance. Lower it to admit fainter cores.",this.selectionGroup);
   this.arms=numeric("Required spike arms (0 = any)",'minArms',0,4,0,
      "Zero includes all qualifying bright stars. Two includes many clipped or asymmetric stars; three or four is stricter. Stars without detected arms receive only core protection.",this.selectionGroup);
   this.contrast=numeric("Minimum luminance contrast",'spikeContrast',.0001,.3,4,
      "Contrast needed to start a spike. On an established arm, light averaged along its straight ridge can reveal a faint tip. Adaptive thresholds use the bright-star signal and background noise.",this.spikesGroup);
   this.curvelet=new CheckBox(this.spikesGroup);
   this.curvelet.text="Curvelet assist";
   this.curvelet.enabled=SPMHasCurvelets();
   this.curvelet.checked=this.curvelet.enabled && maskOptions().curveletAssist;
   this.curvelet.toolTip=this.curvelet.enabled?
      "Check faint extensions of measured spikes with a directional filter. The original luminance sets the width and endpoint. Use Compare masks to blink between assist off and on.":
      "Curvelet assist requires PixInsight 1.9.6 build 1727 or later.";
   this.curvelet.onCheck=function(v){maskOptions().curveletAssist=v;self.invalidate();};
   this.auto=new CheckBox(this.spikesGroup);this.auto.text="Measure spike angle automatically";this.auto.checked=maskOptions().autoAngle;
   this.auto.onCheck=function(v){maskOptions().autoAngle=v;self.angle.enabled=!v;self.invalidate();};
   this.angle=numeric("Spike-axis angle (degrees)",'angleDegrees',0,90,2,
      "One of the two perpendicular spike axes, clockwise from the image's horizontal axis. Only used when automatic measurement is off.",this.spikesGroup);this.angle.enabled=!maskOptions().autoAngle;
   this.length=numeric("Maximum spike length (px)",'maxLength',30,3000,0,"Upper search limit for each independently measured spike. No extra tip margin or opposite-arm extension is added. This is a search cap, not a growth control.",this.spikesGroup);
   this.coreRadius=numeric("Core radius (%)",'coreRadiusPercent',10,200,1,
      "Scales the luminance-shaped core profile. 100% uses its measured extent; try 60% for tighter cores. Does not change star selection or spike geometry. Optional blur is applied afterward.",this.maskGroup);
   this.haloRadius=numeric("Halo radius (%, 0 = off)",'haloRadiusPercent',0,200,1,
      "Include the faint halo of each selected star with spikes. Start at 100% on a stars-only image. The script measures the halo separately from the core and tapers its outer edge. Check nearby stars and sky in the removal preview. Zero disables halo masking.",this.maskGroup);
   this.haloFade=numeric("Halo fade (%)",'haloFadePercent',0,100,1,
      "Fade only the halo toward its outer edge. At 100% the fade starts at the bright core. At 0% the halo stays fully protected up to its radius, with a soft outer rim. Lower this value if removal leaves a glow. Spike profiles and whole-mask blur are independent.",this.maskGroup);
   this.haloFade.enabled=maskOptions().haloRadiusPercent>0;
   this.grow=numeric("Grow protected area (px)",'growRadius',0,12,0,
      "Expand all protected cores and spikes by this many pixels using a circular morphological filter. Zero leaves the measured mask unchanged. Try 2 or 3. Growth runs before whole-mask blur and does not select additional stars.",this.maskGroup);
   this.blurSigma=numeric("Whole-mask blur sigma (0 = off)",'blurSigma',0,25,1,
      "Gaussian standard deviation in pixels. Zero disables blur; try 2.0 to smooth the whole mask. Profiles already have natural soft edges; extra blur can reduce protection of narrow spikes.",this.maskGroup);
   this.autoPreview=new CheckBox(this);this.autoPreview.text="Auto preview";
   this.autoPreview.checked=o.autoPreview;
   this.autoPreview.toolTip="Update 0.6 seconds after the last edit or slider release. Turn off to refresh manually with the magnifier.";
   this.status=new Label(this);this.status.wordWrapping=true;
   this.status.text="Select a source image to preview the mask.";
   if(o.sourceId.length&&!initialView)this.status.text="Saved source '"+o.sourceId+"' is not open. Select a source image.";
   this.sourceView=null;this.frames=null;
   this.previewPage=new SPMPreviewPanel(this,o);
   let processing=false,sliderHeld=false;
   this.refreshTimer=new Timer(.6,false,this);
   this.clearPreview=function(keepDisplay=false) {
      this.refreshTimer.stop();
      this.previewPage.clear(this.frames,keepDisplay);
      if(this.frames){this.frames.free();this.frames=null;}
   };
   const ready=()=>!!(self.frames && self.frames.mask && (!o.replaceStars || self.frames.rgbMask));
   const matchesL=view=>self.frames && view && !view.isNull &&
      self.frames.sourceId===view.id && self.frames.history===view.historyIndex &&
      (!self.pair || self.pair.matchesL(view));
   // Before replacement is first used, keep the low-memory single-image path.
   // Thereafter preserve both extractions and the other side's mask.
   const invalidateMask=(keepDisplay=true)=>{
      if(!o.replaceStars && !self.pair){self.clearPreview(keepDisplay);return;}
      self.refreshTimer.stop();
      self.previewPage.clear(self.frames,keepDisplay && !self.previewPage.showingResult);
      if(self.frames)self.frames.invalidateMask(o.replaceStars);
      self.previewPage.configureComparisons(o.replaceStars);
      if(o.replaceStars)self.create.enabled=false;
   };
   // Debounce full-resolution analysis. The timer never captures a source
   // or settings snapshot, so only the most recent selection is processed.
   const schedulePreview=()=>{
      self.refreshTimer.stop();
      if(processing || !self.visible || ready())return;
      const view=activeSource();
      if(!view||view.isNull) {
         self.status.text="Select an open source image.";
         return;
      }
      if(o.replaceStars && self.rgbViews.currentView.isNull) {
         self.status.text="Select a registered reference. Switch off replacement to return to the source.";
         return;
      }
      if(o.autoPreview) {
         self.status.text="Waiting for preview update…";
         if(!sliderHeld)self.refreshTimer.start();
      } else self.status.text="Click the magnifier to refresh the preview.";
   };
   // A render disables the controls. If that happens mid-drag the native
   // slider can miss the release and follow the pointer on subsequent hovers.
   // Keep the numeric readout live, but defer even a previously queued render.
   const endSlide=()=>{
      if(!sliderHeld)return;
      sliderHeld=false;
      schedulePreview();
   };
   for(const c of Object.values(this.numericControls)) {
      c.slider.onMousePress=(x,y,button)=>{
         if(button===MouseButton.Left){sliderHeld=true;self.refreshTimer.stop();}
         return false;
      };
      c.slider.onMouseRelease=(x,y,button)=>{
         if(button===MouseButton.Left)endSlide();
         return false;
      };
      c.slider.onMouseMove=(x,y,buttons)=>{
         if(buttons & MouseButton.Left)return false;
         // Recover if the pointer lost capture outside the dialog. Consume
         // the passive move before the native control can change its value.
         endSlide();
         return true;
      };
   }
   this.invalidate=function(){
      if(processing)return;
      invalidateMask();schedulePreview();
   };
   this.autoPreview.onCheck=enabled=>{o.autoPreview=enabled;schedulePreview();};
   // Restore only the active set of mask values when swapping stages.
   const syncMaskControls=()=>{
      const settings=maskOptions();
      for(const key in self.numericControls)self.numericControls[key].setValue(settings[key]);
      self.haloFade.enabled=settings.haloRadiusPercent>0;
      self.adaptive.checked=settings.adaptThresholds;
      // The settings panel is temporarily disabled during an L/RGB switch.
      self.curvelet.checked=SPMHasCurvelets() && settings.curveletAssist;
      self.auto.checked=settings.autoAngle;self.angle.enabled=!settings.autoAngle;
   };
   this.resetDefaults=function() {
      const defaults=new SPMOptions;
      const settings=maskOptions();
      for(const key in SPM_MASK_TYPES)settings[key]=defaults[key];
      settings.previewComparison=defaults.previewComparison;
      for(const key of ["autoPreview","sourceSTF","localContrast","splitView","splitPosition","blinkInterval"])
         o[key]=defaults[key];
      syncMaskControls();
      self.autoPreview.checked=o.autoPreview;
      invalidateMask(false);
      const page=self.previewPage;
      page.interval.setValue(o.blinkInterval);page.timer.interval=o.blinkInterval;
      page.stf.checked=o.sourceSTF;page.contrast.checked=o.localContrast;page.split.checked=o.splitView;
      page.configureComparisons(o.replaceStars);
      schedulePreview();
   };
   // An instance can open with a missing source and valid reference settings.
   // Resolving that empty selector keeps the preset. A switch between two
   // actual sources starts a new pair. Neither case can reuse image data.
   let selectedSourceId=initialView?initialView.id:"";
   this.views.onViewSelected=function(){
      if(processing || o.replaceStars)return;
      const selected=activeSource();
      const ref=self.rgbViews.currentView;
      let referenceId=ref.isNull?o.rgbId:ref.id;
      if(selected && !selected.isNull) {
         if(selectedSourceId && selectedSourceId!==selected.id) {
            o.rgbSettings=null;
            if(referenceId===selected.id)referenceId="";
         }
         selectedSourceId=selected.id;
      }
      SPMSetReference(self.rgbViews,selected,referenceId);
      updateSourceTip();
      self.clearPreview();self.releasePair();
      // ImageView.clear() leaves the previous scroll ranges in place. Free
      // the space taken by those bars before fitting a different source.
      const box=self.previewPage.viewer.scrollbox;
      box.maxHorizontalScrollPosition=0;
      box.maxVerticalScrollPosition=0;
      schedulePreview();
   };
   this.runAnalysis=function() {
      const view=activeSource();
      if(!view||view.isNull)throw new Error("Open and select a source image first.");
      // The first mask always comes from the original view, also on refresh.
      var e=new SPMEngine(view,o);
      e.analyze();self.sourceView=view;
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
   this.resetButton.toolTip="Reset the current mask and shared preview settings. Keep the other mask settings and the selected images.";
   this.resetButton.onClick=function(){self.resetDefaults();};
   this.helpButton=new ToolButton(this);
   this.helpButton.icon=this.scaledResource(":/process-interface/browse-documentation.png");
   this.helpButton.setScaledFixedSize(24,24);this.helpButton.toolTip="Help: open the Star Spike Protection Mask documentation.";
   this.helpButton.onClick=function(){
      self.previewPage.stop();self.refreshTimer.stop();
      try{SPMShowDocumentation();}finally{schedulePreview();}
   };
   this.create=new ToolButton(this);
   this.create.icon=this.scaledResource(":/process-interface/execute.png");
   this.create.setScaledFixedSize(24,24);
   this.create.toolTip="Choose an output. Create a mask, isolate the bright stars, or remove them in a new image or on the source.";
   this.closeButton=new ToolButton(this);
   this.closeButton.icon=this.scaledResource(":/process-interface/cancel.png");
   this.closeButton.setScaledFixedSize(24,24);this.closeButton.toolTip="Close: dismiss the script.";
   this.closeButton.onClick=function(){self.clearPreview();self.releasePair();self.cancel();};
   this.exportInstance=function() {
      var view=activeSource();
      o.sourceId=!view||view.isNull?"":view.id;
      const rgb=self.rgbViews.currentView;
      o.lId=o.replaceStars?o.sourceId:"";
      o.rgbId=o.rgbSettings && rgb && !rgb.isNull?rgb.id:"";
      o.exportParameters();
   };
   this.newInstanceButton.onMousePress=function() {
      self.newInstanceButton.hasFocus=true;
      try{self.exportInstance();self.newInstance();}
      catch(err){self.status.text=String(err);console.warningln(String(err));}
   };
   // Keep UI controls disabled while measuring, while allowing console Abort.
   this.busy=function(b){
      processing=b;
      if(b){self.refreshTimer.stop();self.previewPage.stop();}
      for(const control of [self.parameters,self.previewPage,self.autoPreview,
         self.newInstanceButton,self.previewButton,self.resetButton,self.helpButton,self.create,self.closeButton])
         control.enabled=!b;
      if(!b && o.replaceStars)self.create.enabled=ready();
   };
   const progress=msg=>{self.status.text=msg;console.writeln(msg);SPMCheckAbort();};
   // L stays frozen during RGB work. The two engines use independent
   // options, automatic thresholds, measured spike angles and spatial weights.
   const addRGBMask=()=>{
      const l=self.views.currentView,rgb=self.rgbViews.currentView;
      if(!rgb || rgb.isNull) {
         self.status.text="Source mask ready. Select a different registered, stretched image as the reference.";
         return;
      }
      SPMCheckPair(l,rgb);
      if(self.pair && !self.pair.matchesRGB(rgb))self.frames.detachRGB();
      if(!self.pair)self.pair=new SPMPreparedPair(l,progress);
      self.pair.loadRGB(rgb,progress);
      self.requirePair();
      progress("Matching reference stars to the source selection…");
      const engine=new SPMEngine({id:rgb.id+"_stars",image:self.pair.rgbStars},o.rgbSettings,self.frames.lCenters);
      engine.analyze();
      if(!engine.stars.length)
         throw new Error("No reference stars match spiked stars in the source. Check registration and the two masks.");
      const temporary=engine.render();
      try {
         self.frames.attachRGB(self.requirePair(),temporary.mainView.image,engine.stars.length);
      } finally {temporary.forceClose();}
      showCounts();
   };
   const showCounts=()=>{
      self.status.text="Matched "+self.frames.rgbCount+" of "+self.frames.count+" selected source stars. "+
         (self.frames.count===self.frames.rgbCount?"":"Check unmatched stars. ")+
         "Use Play or Step to check the reference mask.";
   };
   const showPreview=()=>{
      const page=self.previewPage;
      page.configureComparisons(o.replaceStars);
      page.setReady(ready());
      self.ensureLayoutUpdated();
      if(ready())page.refresh();
   };
   /** A manual refresh measures the active mask. A changed L source
    * invalidates the pair. An L settings edit preserves the RGB data. */
   this.updatePreview=function() {
      const view=activeSource();
      if(!matchesL(view)) {
         self.clearPreview(true);self.releasePair();
      } else invalidateMask();
      if(!self.frames || !self.frames.mask) {
         const history=view.historyIndex;
         const e=self.runAnalysis(),temporary=e.render();
         try {
            if(view.isNull || view.historyIndex!==history)throw new Error("Source changed. Refresh the preview.");
            if(self.frames)self.frames.setLMask(temporary.mainView.image,e.stars.length,e.stars);
            else self.frames=new SPMPreviewFrames(view,temporary.mainView.image,e.stars.length,e.stars);
         } finally {temporary.forceClose();}
      }
      if(o.replaceStars) {
         if(!self.frames.count)throw new Error("No source stars selected. Switch off replacement to adjust the source mask.");
         addRGBMask();
      } else self.status.text=(self.frames.count===1?"1 star":self.frames.count+" stars")+
         " selected. Create a mask, isolate the bright stars or remove them.";
      showPreview();
   };
   const calculatePreview=(automatic=false)=>{
      if(processing)return;
      self.refreshTimer.stop();
      const view=activeSource();
      if(!view || view.isNull) {
         self.clearPreview();self.status.text=o.replaceStars?"Switch off replacement to choose the source.":"Select an open source image.";
         self.busy(false);return;
      }
      const previousAbort=console.abortEnabled;
      self.busy(true);if(!automatic)console.show();console.abortEnabled=true;
      self.status.text="Calculating preview...";
      try{self.updatePreview();}catch(err){
         if(!ready())self.previewPage.clear(self.frames);
         self.status.text=String(err);console.warningln(String(err));
      }
      finally{console.abortEnabled=previousAbort;self.busy(false);}
   };
   this.previewButton.onClick=()=>calculatePreview();
   this.refreshTimer.onTimeout=()=>{
      if(!sliderHeld && self.visible && !ready() && (o.autoPreview || (o.replaceStars && !self.pair)))
         calculatePreview(true);
   };
   this.onShow=()=>{
      // A replacement icon can launch directly with both identifiers saved.
      if(o.replaceStars && !self.frames)self.refreshTimer.start();
      else schedulePreview();
   };
   this.onHide=()=>{sliderHeld=false;self.refreshTimer.stop();self.previewPage.stop();};
   this.onClose=()=>{if(processing)return false;self.clearPreview();self.releasePair();return true;};
   // The preview and output consume exactly the same two masks and layers.
   const setResultPreview=show=>{
      const pair=self.requirePair(),page=self.previewPage;
      if(!ready() || self.frames.pair!==pair)throw new Error("Refresh the reference mask first.");
      page.stop();
      page.configureComparisons(true,show);
      page.setReady(true);
      if(!page.showFrame(show?"result":page.frame))
         throw new Error("Unable to display the comparison.");
      self.ensureLayoutUpdated();
      if(show)self.status.text="Comparing "+pair.l.id+(pair.lSource?" L*":"")+" with the replacement. Use Play or Step to blink.";
      else showCounts();
      return pair;
   };
   // Compare on demand, even with assist unchecked. Neither mask settings
   // nor the reference for the replacement preview are changed by this view.
   this.toggleEffect=()=>{
      const page=self.previewPage,rgb=o.replaceStars;
      if(processing || !ready() || page.showingResult || !SPMHasCurvelets())return;
      const show=page.comparison!=="effect",previousAbort=console.abortEnabled;
      self.busy(true);
      try {
         if(show) {
            if(!matchesL(activeSource()))throw new Error("Source changed. Refresh the preview.");
            if(rgb)self.requirePair();
            self.normalStatus=self.status.text;
            console.abortEnabled=true;
            self.status.text="Comparing masks with Curvelet assist on and off…";
            SPMCheckAbort();
            self.frames.curveletEffect(maskOptions(),rgb);
         }
         page.configureComparisons(rgb,false,show);
         page.setReady(true);
         self.ensureLayoutUpdated();
         if(!page.showFrame(page.frame))throw new Error("Unable to display the comparison.");
         self.status.text=show?page.effectStatus():self.normalStatus;
         if(show && !page.split.checked)page.startBlink();
      } catch(err) {
         if(page.comparison==="effect") {
            page.configureComparisons(rgb);
            page.setReady(true);
            page.showFrame(page.frame);
         }
         self.status.text=String(err);console.warningln(String(err));
      } finally {console.abortEnabled=previousAbort;self.busy(false);}
   };
   this.toggleResult=show=>{
      if(processing)return;
      self.busy(true);
      try {setResultPreview(show);}
      catch(err) {
         invalidateMask(false);
         self.status.text=String(err);console.warningln(String(err));
      } finally {self.busy(false);}
   };
   this.replaceOutput=action=>{
      if(action!=="new" && action!=="apply")throw new Error("Choose a replacement output.");
      const pair=self.requirePair();
      if(!ready() || self.frames.pair!==pair)throw new Error("Refresh the replacement preview first.");
      if(pair.l.image.isColor && (action==="apply" || !pair.lSource))
         throw new Error("An RGB source requires a new grayscale L* image.");
      self.outputWindow=SPMWriteOutput(pair.l,pair.lSource?"_L_replaced_stars":"_replaced_stars",action==="apply",image=>{
         SPMReplaceStars(image,self.frames.mask,self.frames.rgbMask,pair,SPMCheckAbort);
      },pair.lSource);
      self.outputAction=action;
      self.ok();
   };
   this.executeOutput=function(action){
      self.busy(true);console.show();console.abortEnabled=true;
      let mask=null;
      try {
         if(o.replaceStars){self.replaceOutput(action);return;}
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
         else if(action==="stars")self.outputWindow=SPMMaskedOutput(view,mask.mainView.image,"stars");
         else self.outputWindow=SPMRemoveSpikes(view,mask.mainView.image,action==="apply");
         self.outputAction=action;self.ok();
      }catch(err){self.status.text=String(err);console.warningln(String(err));}
      finally{if(mask)mask.forceClose();console.abortEnabled=false;self.busy(false);}
   };
   this.create.onClick=function(){
      if(processing)return;
      if(o.replaceStars) {
         self.busy(true);
         let choice;
         try {
            const pair=setResultPreview(true);
            choice=new SPMOutputDialog(pair.l.id,"result",pair.rgb.id,pair.l.image.isColor);
         } catch(err){self.status.text=String(err);console.warningln(String(err));return;}
         finally{self.busy(false);}
         if(choice.execute() && choice.action)self.executeOutput(choice.action);
         return;
      }
      const view=self.views.currentView;
      if(!view||view.isNull){self.status.text="Select an open source image.";return;}
      const pending=self.refreshTimer.isRunning;
      self.refreshTimer.stop();self.previewPage.stop();
      const choice=new SPMOutputDialog(view.id,o.previewComparison);
      if(choice.execute() && choice.action)self.executeOutput(choice.action);
      else if(pending)schedulePreview();
   };
   this.selectionGroup.sizer=new VerticalSizer;
   this.spikesGroup.sizer=new VerticalSizer;
   this.maskGroup.sizer=new VerticalSizer;
   [this.selectionGroup,this.spikesGroup,this.maskGroup].forEach(function(group){
      group.sizer.margin=6;group.sizer.spacing=4;
   });
   [this.adaptive,this.area,this.core,this.arms].forEach(function(c){self.selectionGroup.sizer.add(c);});
   const assistRow=new HorizontalSizer;assistRow.spacing=6;
   assistRow.add(this.curvelet,0,Alignment.Center);
   assistRow.add(this.previewPage.effectButton);
   assistRow.addStretch();
   [this.contrast,assistRow,this.auto,this.angle,this.length].forEach(function(c){self.spikesGroup.sizer.add(c);});
   [this.coreRadius,this.haloRadius,this.haloFade,this.grow,this.blurSigma].forEach(function(c){self.maskGroup.sizer.add(c);});
   // Keep the numeric fields aligned for the current font and display scale.
   const fields=Object.values(this.numericControls);
   const labelWidth=Math.max(...fields.map(c=>c.label.font.width(c.label.text)))+Math.ceil(6*scale);
   for(const c of fields)c.label.setFixedWidth(labelWidth);
   // Both stages use the same column. Measure main view identifiers in
   // pixels once, before extraction can create temporary image windows.
   const baseWidth=labelWidth+Math.round(210*scale);
   const bounds=this.availableScreenRect;
   const labelSpace=Math.max(sourceLabel.font.width("Source image"),sourceLabel.font.width("Reference image"));
   sourceLabel.setFixedWidth(labelSpace);
   const nameWidth=ImageWindow.windows.reduce((w,win)=>Math.max(w,this.views.font.width(win.mainView.id)),0);
   // Leave room for the image icon, arrow and native insets. Grow the
   // panel for long names while reserving space for the minimum preview.
   const wanted=nameWidth?nameWidth+Math.ceil(66*scale):
      this.views.font.width("<No View Available>")+Math.ceil(38*scale);
   const rowSpace=labelSpace+Math.ceil(8*scale);
   const limit=bounds.width-40-this.previewPage.smartMinWidth-Math.ceil(32*scale);
   const panelWidth=Math.max(baseWidth,Math.min(limit,rowSpace+wanted));
   this.parameters.setFixedWidth(panelWidth);
   for(const list of [this.views,this.rgbViews])list.setFixedWidth(Math.min(wanted,panelWidth-rowSpace));
   const sourceRow=new HorizontalSizer;sourceRow.spacing=6;
   sourceRow.add(sourceLabel);sourceRow.add(this.views);sourceRow.add(this.rgbViews);sourceRow.addStretch();
   const updateSourceTip=()=>{
      const list=o.replaceStars?self.rgbViews:self.views;
      const view=list.currentView;
      list.toolTip=(view&&!view.isNull?view.id+"\n":"")+(o.replaceStars?
         "Select a registered grayscale or RGB reference. Its pixels stay unchanged.":
         "Select a grayscale, RGB or stars-only image.");
   };
   const modeRow=new HorizontalSizer;modeRow.spacing=6;
   modeRow.add(this.replaceStars);modeRow.add(modeLabel,0,Alignment.Center);
   modeRow.addStretch();
   this.rgbViews.onViewSelected=()=>{
      if(processing || !o.replaceStars)return;
      updateSourceTip();
      if(self.pair && self.pair.matchesRGB(self.rgbViews.currentView) && ready())return;
      invalidateMask(false);
      if(self.frames)self.frames.detachRGB();
      if(self.pair)self.pair.freeRGB();
      calculatePreview(true);
   };
   const standardTip=this.create.toolTip;
   const showMode=()=>{
      self.replaceStars.icon=icons[o.replaceStars?1:0];
      sourceLabel.text=o.replaceStars?"Reference image":"Source image";
      self.views.visible=!o.replaceStars;
      self.rgbViews.visible=o.replaceStars;
      updateSourceTip();
      self.create.toolTip=o.replaceStars?"Preview replacement and choose the output. RGB sources always create a new grayscale L* image.":standardTip;
      self.previewPage.configureComparisons(o.replaceStars);
      syncMaskControls();
      self.busy(false);
   };
   this.replaceStars.onClick=()=>{
      if(processing)return;
      const view=activeSource();
      if(self.replaceStars.checked) {
         if(!view || view.isNull || view.image.isComplex) {
            self.replaceStars.checked=false;
            self.status.text="Select a stretched grayscale or RGB source first.";
            return;
         }
         if(!ready() || !matchesL(view))calculatePreview(true);
         if(!self.frames || !self.frames.count) {
            self.replaceStars.checked=false;
            if(self.frames)self.status.text="Select bright stars on the source before enabling replacement.";
            return;
         }
         self.busy(true);
         if(!o.rgbSettings)o.rgbSettings=SPMCopyMaskOptions(o);
         o.replaceStars=true;
         const reuse=ready() && self.frames.pair===self.pair && self.pair &&
            self.pair.matchesRGB(self.rgbViews.currentView);
         self.previewPage.clear(self.frames,!!reuse);
         showMode();
         if(reuse) {showCounts();showPreview();}
         else calculatePreview(true);
      } else {
         self.busy(true);
         self.previewPage.clear(self.frames,true);
         o.replaceStars=false;
         showMode();
         if(!matchesL(view)) {
            self.clearPreview();self.releasePair();
            schedulePreview();
         } else if(ready()) {
            showPreview();
            self.status.text="Source mask ready. Adjust the settings or choose an output.";
         } else schedulePreview();
      }
   };
   showMode();
   this.parameters.sizer=new VerticalSizer;
   this.parameters.sizer.spacing=6;
   this.parameters.sizer.add(modeRow);
   this.parameters.sizer.add(sourceRow);
   [this.selectionGroup,this.spikesGroup,this.maskGroup].forEach(function(c){self.parameters.sizer.add(c);});
   this.parameters.sizer.addSpacing(10);
   this.parameters.sizer.add(this.previewPage.resultButton,0,Alignment.Center);
   this.parameters.sizer.addStretch();
   const body=new HorizontalSizer;body.spacing=12;
   body.add(this.parameters);body.add(this.previewPage,100);
   var buttons=new HorizontalSizer;buttons.spacing=8;
   buttons.add(this.newInstanceButton);buttons.add(this.previewButton);buttons.add(this.resetButton);
   buttons.addStretch();buttons.add(this.autoPreview,0,Alignment.Center);buttons.addSpacing(8);
   buttons.add(this.create);buttons.add(this.closeButton);buttons.add(this.helpButton);
   this.sizer=new VerticalSizer;this.sizer.margin=10;this.sizer.spacing=8;
   // PixInsight supplies the title-bar plus only in contained window mode.
   if(!CoreApplication.isContainedMode) {
      this.expandButton=new ToolButton(this);
      this.expandButton.setScaledFixedSize(24,24);
      this.expandButton.icon=this.scaledResource(":/icons/add.png");
      this.expandButton.toolTip="Maximize the window";
      this.expandButton.onClick=()=>this.toggleSize();
      this.previewPage.viewer.appendTopControl(this.expandButton);
   }
   this.sizer.add(body,100);this.sizer.add(this.status);this.sizer.add(buttons);
   this.adjustToContents();
   this.resize(Math.max(this.smartMinWidth,Math.min(bounds.width-40,Math.round(1140*scale)+panelWidth-baseWidth)),
               Math.max(this.smartMinHeight,Math.min(bounds.height-70,Math.round(730*scale))));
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

/** Leave each result open in PixInsight. The user decides whether to save it. */
function SPMMain() {
   var o=new SPMOptions;o.importParameters();
   // Dragging an icon onto an image creates a mask for that main view immediately.
   if(Parameters.isViewTarget && o.replaceStars) {
      const target=SPMResolveSource(o,Parameters.targetView);
      if(!target || target.image.isComplex)throw new Error("Apply the replacement instance to a grayscale or RGB main image.");
      o.lId=target.id;
   } else if(Parameters.isViewTarget) {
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
   try{accepted=dialog.execute();}finally{dialog.clearPreview();dialog.releasePair();}
   if(!accepted||!dialog.outputWindow)return;
   var win=dialog.outputWindow;win.show();
   if(o.replaceStars) {
      if(dialog.outputAction==="apply")console.writeln("Bright stars replaced in "+win.mainView.id+". Use Undo to restore the source.");
      else {win.zoomToFit();console.writeln("Image with replaced stars ready: "+win.mainView.id+".");}
      return;
   }
   if(dialog.outputAction==="apply"){console.writeln("Spike removal applied to "+win.mainView.id+". Use Undo to restore the source.");return;}
   win.zoomToFit();
   if(dialog.outputAction==="stars"){console.writeln("Bright stars ready: "+win.mainView.id+".");return;}
   if(dialog.outputAction==="new"){console.writeln("Spike-removed image ready: "+win.mainView.id+".");return;}
   console.writeln("Mask ready: "+win.mainView.id+". Black protects. Leave Invert Mask OFF.");
}
#ifndef SPM_LIBRARY
try{SPMMain();}catch(e){new MessageBox(String(e),"Star Spike Protection Mask",StdIcon.Error,StdButton.Ok).execute();}
#endif
