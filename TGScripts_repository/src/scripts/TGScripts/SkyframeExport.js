#engine v8
#ifndef SKYFRAME_LIBRARY
#feature-id SkyframeExport : TG Scripts > Skyframe Export
#feature-info Save size-limited sRGB JPEGs for AstroBin with optional annotations and matching plate-solved views.
#endif
#define TITLE "Skyframe Export"
#define VERSION "1.0.8"
#define SETTINGS_MODULE "SkyframeExport"
#include <pjsr/astrometry/AstrometricMetadata.js>
#include <../src/scripts/BlindSolver/BlindSolverEngine.js>
// Use PixInsight's installed AnnotateImage engine. These internal components
// are covered by the script signature. Revalidate them on PixInsight updates.
#define ANNOT_SETTINGS_MODULE "SkyframeExportAnnotation"
#include <pjsr/astrometry/AstronomicalCatalogs.js>
#include <pjsr/astrometry/ObjectNameIndex.js>
#include <pjsr/astrometry/UtilityControls.js>
#include <pjsr/astrometry/Entity.js>
#include <pjsr/utility/ScriptErrors.js>
#include <../src/scripts/AnnotateImage/GraphicProperties.js>
#include <../src/scripts/AnnotateImage/Layer.js>
#include <../src/scripts/AnnotateImage/AnnotationEngine.js>
#undef ANNOT_SETTINGS_MODULE
#undef SETTINGS_MODULE
#undef TITLE
#undef VERSION

#include "lib/TGFileProtection.js"
#define SPM_LIBRARY
#include "StarSpikeProtectionMask.js"
#undef SPM_LIBRARY

/* Skyframe Export 1.0.8 | Copyright (c) 2026 Thorsten Glebe
 * SPDX-License-Identifier: MIT
 * This product is based on software from the PixInsight project, developed by
 * Pleiades Astrophoto and its contributors (https://pixinsight.com/).
 */
const SF_TITLE = 'Skyframe Export', SF_VERSION = '1.0.8', SF_FILE = #__FILE__;
const SF_SRGB = 'sRGB IEC61966-2.1';
const SF_READY = 'sRGB  ·  JPEG quality 100  ·  Choose whether to open matching views in Save JPEG.';
const SF_RAD = Math.PI / 180;
const SF_ASPECTS = ['Custom', 'Original', '1:1', '3:2', '4:3', '5:4', '16:9', '2:1', '2:3', '3:4', '4:5', '9:16', '1:2'];

function sfRequire(ok, message) { if (!ok) throw Error(message); }
function sfClamp(x, lo, hi) { return Math.min(hi, Math.max(lo, x)); }
function sfAngle(a) { return a > 180 ? a - 360 : a < -180 ? a + 360 : a; }
function sfRotate(x, y, angle) {
   const c = Math.cos(angle * SF_RAD), s = Math.sin(angle * SF_RAD);
   return {x:c*x - s*y, y:s*x + c*y};
}

// Work in image coordinates, y increasing down. Reflect first, then rotate
// clockwise. Sample the local sky basis through the native solution so that
// distortion, RA wrap and either parity are handled in the same coordinates.
function sfNorth(win, x, y) {
   if (!win.hasAstrometricSolution) return null;
   try {
      const c = win.imageToCelestial(x, y);
      if (!c || Math.abs(c.y) >= 89.999999) return null;
      const d = Math.min(0.001, (90 - Math.abs(c.y)) / 100);
      // Symmetric differences cancel small round-trip residuals in splines.
      const step = d / Math.cos(c.y*SF_RAD);
      const n = win.celestialToImage(c.x, c.y+d), s = win.celestialToImage(c.x, c.y-d);
      const e = win.celestialToImage((c.x+step)%360, c.y), w = win.celestialToImage((c.x-step+360)%360, c.y);
      if (!n || !s || !e || !w) return null;
      const nx = n.x-s.x, ny = n.y-s.y, det = nx*(e.y-w.y) - ny*(e.x-w.x);
      if (!Number.isFinite(det) || Math.abs(det) < 1e-14) return null;
      const mirror = det > 0;
      const angle = Math.atan2(mirror ? nx : -nx, -ny)/SF_RAD;
      const right = Math.round(angle/90)*90;
      return {angle:Math.abs(angle-right)<1e-6 ? right : angle, mirror,
              east:Math.atan2(e.x-w.x,w.y-e.y)/SF_RAD};
   } catch (e) { return null; }
}

// Use the Star Spike Protection Mask engine only for measurements. A round
// stellar halo or a single line must not set the image orientation.
function sfSpikeAxis(view, progress) {
   const opts = new SPMOptions;
   opts.minArea = 12;
   opts.minArms = 3;
   opts.maxLength = 180;
   const engine = new SPMEngine(view,opts);
   progress('Finding bright stars…');
   engine.findCores();
   engine.candidates = engine.candidates.filter(s=>!s.edge).slice(0,16);
   if (!engine.candidates.length) return null;
   progress('Measuring the diffraction pattern…');
   engine.findAngle();
   const angles = [];
   for (const star of engine.candidates) {
      progress('Checking spike directions…');
      if (!engine.measureStar(star)) continue;
      const minLength = Math.max(22,star.radius*1.6);
      if (star.lengths.filter(len=>len>=minLength).length < 3) continue;
      const score = engine.angleScore(star,star.angle);
      const flank = Math.max(engine.angleScore(star,star.angle-.25),engine.angleScore(star,star.angle+.25));
      if (score < Math.max(3*engine.armFloor,2*flank)) continue;
      angles.push(star.angle/SF_RAD);
   }
   if (!angles.length) return null;
   // measureStar refines each angle around the same unwrapped axis.
   const axis = SPMQuantile(angles,.5);
   return {angle:axis-90*Math.round(axis/90), stars:angles.length};
}
const SF_TARGETS = ['Nearest 45°','0° horizontal','45° diagonal','90° vertical'];
function sfSnapSpike(f, displayed, target) {
   // A traced line is undirected. Use the shortest correction modulo 180°.
   const goal = target ? (target-1)*45 : Math.round(displayed/45)*45;
   const delta = goal-displayed-180*Math.round((goal-displayed)/180);
   f.angle = sfAngle(f.angle+delta);
   sfFit(f,f.w,f.h);
   return delta;
}

// The frame center is always stored in the unmirrored source. The half
// extents of the inverse-rotated frame give exact bounds in both source axes.
function sfAxes(angle) {
   if (angle%90 === 0)
      return angle%180 === 0 ? {c:1,s:0} : {c:0,s:1};
   return {c:Math.abs(Math.cos(angle*SF_RAD)), s:Math.abs(Math.sin(angle*SF_RAD))};
}
function sfFit(f, w, h, x=f.x, y=f.y) {
   const {c,s} = sfAxes(f.angle);
   const k = Math.min(1, f.W/(c*w+s*h), f.H/(s*w+c*h));
   f.w = Math.max(1, Math.floor(k*w+1e-7));
   f.h = Math.max(1, Math.floor(k*h+1e-7));
   // A dimension rounding to zero must still leave room for one pixel.
   if (f.w===1 && f.h>1)
      f.h = Math.min(f.h,Math.floor(1e-7+Math.min((f.W-c)/(s||1e-30),(f.H-s)/(c||1e-30))));
   if (f.h===1 && f.w>1)
      f.w = Math.min(f.w,Math.floor(1e-7+Math.min((f.W-s)/(c||1e-30),(f.H-c)/(s||1e-30))));
   const a = (c*f.w+s*f.h)/2, b = (s*f.w+c*f.h)/2;
   sfRequire(2*a <= f.W+1e-6 && 2*b <= f.H+1e-6, 'The aspect ratio is too extreme for this image.');
   if (Math.min(c,s) < 1e-10) {
      x = Math.round(x-a)+a;
      y = Math.round(y-b)+b;
   }
   f.x = sfClamp(x, a, f.W-a);
   f.y = sfClamp(y, b, f.H-b);
}
// Solve both rotated edge constraints for one side with the other fixed.
// At multiples of 90 degrees a parallel edge imposes no limit on that side.
function sfSideLimit(f, other, width) {
   const {c,s} = sfAxes(f.angle);
   const along = width ? f.W : f.H, across = width ? f.H : f.W;
   return Math.max(1,Math.floor(1e-7+Math.min(
      c<1e-14 ? Infinity : (along-s*other)/c,
      s<1e-14 ? Infinity : (across-c*other)/s)));
}
function sfSize(f, w, h, driveWidth) {
   if (f.ratio) {
      if (driveWidth) h = Math.max(1, Math.round(w/f.ratio));
      else w = Math.max(1, Math.round(h*f.ratio));
   } else if (driveWidth) w = Math.min(w,sfSideLimit(f,h,true));
   else h = Math.min(h,sfSideLimit(f,w,false));
   sfFit(f, Math.max(1,w), Math.max(1,h));
}
function sfMaximizeSide(f,width) {
   const current = width ? f.w : f.h;
   let size = sfSideLimit(f,width ? f.h : f.w,width);
   if (f.ratio) {
      // Use the same whole-pixel rounding as editing the selected field.
      // Each larger size needs at least as much space on both source axes.
      const {c,s} = sfAxes(f.angle);
      let high = sfSideLimit(f,1,width);
      size = current;
      while (size<high) {
         const n = Math.ceil((size+high)/2);
         const w = width ? n : Math.max(1,Math.round(n*f.ratio));
         const h = width ? Math.max(1,Math.round(n/f.ratio)) : n;
         if (c*w+s*h<=f.W+1e-7 && s*w+c*h<=f.H+1e-7) size = n;
         else high = n-1;
      }
   }
   if (size>current) sfSize(f,width ? size : f.w,width ? f.h : size,width);
}
function sfMaximize(f) {
   const {c,s} = sfAxes(f.angle);
   const ratio = f.ratio || (c >= s ? f.W/f.H : f.H/f.W);
   const h = Math.min(f.W/(c*ratio+s), f.H/(s*ratio+c));
   sfFit(f,h*ratio,h,f.W/2,f.H/2);
}
function sfFrame(win) {
   const W = win.mainView.image.width, H = win.mainView.image.height;
   const sky = sfNorth(win, W/2, H/2);
   const f = {W,H,x:W/2,y:H/2,angle:sky ? sky.angle : 0,mirror:sky ? sky.mirror : false,
              ratio:0,aspect:0};
   sfMaximize(f);
   return f;
}
function sfOffset(f, dx, dy) {
   const p = sfRotate(dx,dy,-f.angle);
   return {x:f.x+(f.mirror ? -p.x : p.x), y:f.y+p.y};
}
function sfStem(object, year) {
   const name = object.replace(/^[.\s]+|[.\s]+$/g,'').replace(/[\s\x00-\x1f<>:"/\\|?*]+/g,'_');
   sfRequire(name && /[^_ ]/.test(name), 'Enter an object name.');
   sfRequire(/^[1-9]\d{3}$/.test(String(year)), 'Enter a four-digit year.');
   return name+'_'+year+'_astrobin';
}
function sfNames(win,useObservationYear=false) {
   const v = win.mainView;
   function property(id) {
      return v.hasProperty(id) ? String(v.propertyValue(id)).trim() : '';
   }
   function keyword(key) {
      const k = win.keywords.find(k => k.name === key);
      return k ? k.value.replace(/^'|'$/g,'').trim() : '';
   }
   const yearPattern = /\b[12]\d{3}\b/;
   const date = useObservationYear && (property('Observation:Time:Start').match(yearPattern) || keyword('DATE-OBS').match(yearPattern));
   return {object:property('Observation:Object:Name') || keyword('OBJECT') || (win.filePath ? File.extractName(win.filePath) : ''),
           year:date ? +date[0] : new Date().getFullYear()};
}

function sfClose(w) { if (w && !w.isNull) w.forceClose(); }
function sfAllPixels(image, action) {
   image.pushSelections();
   try { image.resetSelections(); return action(image); }
   finally { image.popSelections(); }
}
function sfCopy(win) {
   const i = win.mainView.image;
   const tmp = new ImageWindow(i.width,i.height,i.numberOfChannels,i.bitsPerSample,i.isReal,i.isColor);
   try {
      const v = tmp.mainView;
      v.beginProcess(UndoFlag.NoSwapFile);
      try {
         sfAllPixels(i, pixels => v.image.assign(pixels));
         tmp.keywords = win.keywords;
         tmp.rgbWorkingSpace = win.rgbWorkingSpace;
      } finally { v.endProcess(); }
      return tmp;
   } catch (e) { sfClose(tmp); throw e; }
}
function sfSolveCopy(source) {
   sfRequire(typeof BlindAstrometricSolver !== 'undefined' && BlindSolverEngine.configuredIndexFilePath(),
      'No plate solution. Solve the source with ImageSolver or configure the local astrometric index in Gaia preferences for BlindSolver.');
   const ref = sfCopy(source);
   try {
      console.show();
      console.writeln('Solving a private copy for framing…');
      const engine = new BlindSolverEngine(new BlindSolverConfiguration('SkyframeExport'));
      engine.noHistoryState = true;
      engine.solveWindow(ref);
      sfRequire(ref.hasAstrometricSolution, 'BlindSolver did not return a plate solution.');
      return ref;
   } catch (e) { sfClose(ref); throw e; }
}

// Pixel centers in the astrometry API are half-integers. Resample maps
// sample index j to j * inputSize/outputSize. DynamicCrop also works in
// sample indices, so adjust its pivot by the rotated half-pixel.
function sfMap(f, width, height, x, y) {
   return sfOffset(f, (x-.5)*f.w/width + .5-f.w/2, (y-.5)*f.h/height + .5-f.h/2);
}
function sfProcess(p, win, label) {
   sfRequire(p.executeOn(win.mainView,false), label+' failed. See the Process Console.');
}
function sfFastRotation(win, mode) {
   const p = new FastRotation;
   p.mode = mode;
   p.noGUIMessages = true;
   sfProcess(p,win,'FastRotation');
}
function sfCrop(win, f) {
   if (f.angle%90 === 0) {
      // sfFit aligns the pre-rotation rectangle to source pixel boundaries.
      // DynamicCrop's half-pixel pivot is inappropriate for exact turns.
      const swap = f.angle%180 !== 0;
      const w = swap ? f.h : f.w, h = swap ? f.w : f.h;
      const left = Math.round(f.x-w/2), top = Math.round(f.y-h/2);
      sfRequire(left>=0 && top>=0 && left+w<=f.W && top+h<=f.H, 'Crop exceeds the source image.');
      if (w !== f.W || h !== f.H) {
         const p = new Crop;
         p.mode = Crop.AbsolutePixels;
         p.leftMargin = -left;
         p.topMargin = -top;
         p.rightMargin = left+w-f.W;
         p.bottomMargin = top+h-f.H;
         p.noGUIMessages = true;
         sfProcess(p,win,'Crop');
      }
      if (f.mirror) sfFastRotation(win,FastRotation.HorizontalMirror);
      if (swap) sfFastRotation(win,f.angle>0 ? FastRotation.Rotate90CW : FastRotation.Rotate90CCW);
      else if (f.angle !== 0) sfFastRotation(win,FastRotation.Rotate180);
   } else {
      if (f.mirror) sfFastRotation(win,FastRotation.HorizontalMirror);
      const p = new DynamicCrop, pivot = sfRotate(.5,.5,-f.angle);
      p.centerX = ((f.mirror ? f.W-f.x : f.x) + pivot.x-.5)/f.W;
      p.centerY = (f.y + pivot.y-.5)/f.H;
      p.width = f.w/f.W;
      p.height = f.h/f.H;
      p.angle = f.angle*SF_RAD;
      p.noGUIMessages = true;
      sfProcess(p,win,'Crop and rotation');
   }
   sfRequire(win.mainView.image.width === f.w && win.mainView.image.height === f.h,
      'Unexpected crop dimensions. No files published.');
}
function sfResize(win, width, height) {
   const p = new Resample;
   p.mode = Resample.AbsolutePixels;
   p.absoluteMode = Resample.ForceWidthAndHeight;
   p.xSize = width;
   p.ySize = height;
   p.noGUIMessages = true;
   sfProcess(p,win,'Resampling');
   sfRequire(win.mainView.image.width === width && win.mainView.image.height === height, 'Unexpected resampled dimensions.');
}

// Keep a native transformed solution if available. For a distortion model,
// sample the actual source sky, express those positions in its projection
// and let PixInsight regenerate the standard spline solution on the new grid.
function sfRebuild(ref, win, f) {
   const m = new AstrometricMetadata('SkyframeExport');
   m.ExtractMetadata(ref);
   const v = win.mainView, W = v.image.width, H = v.image.height;
   const map = (x,y) => sfMap(f,W,H,x,y);
   const p = map(0,0), a = map(1,0), b = map(0,1), mid = map(W/2,H/2);
   const center = ref.imageToCelestial(mid.x,mid.y);
   sfRequire(center && m.projection && m.ref_I_G_linear, 'Cannot read the reference plate solution.');
   const scale = (f.w/W+f.h/H)/2;
   m.width = W; m.height = H; m.ra = center.x; m.dec = center.y;
   m.resolution *= scale;
   if (m.xpixsz > 0) m.xpixsz *= scale;
   m.ref_I_G_linear = m.ref_I_G_linear.mul(new Matrix(a.x-p.x,b.x-p.x,p.x,a.y-p.y,b.y-p.y,p.y,0,0,1));
   if (m.controlPoints) {
      const pI = [], pG = [];
      const n = 24;
      for (let j=0; j<=n; ++j)
         for (let i=0; i<=n; ++i) {
            const x = W*i/n, y = H*j/n, src = map(x,y);
            const eq = ref.imageToCelestial(src.x,src.y);
            const g = eq && m.projection.Direct(eq);
            sfRequire(g, 'Cannot map the whole frame through the reference solution.');
            pI.push(new Point(x,y)); pG.push(g);
         }
      m.controlPoints = {pI,pG};
      m.ref_I_G = new ReferSpline(pI,pG,undefined,undefined,2,0,false);
      m.ref_G_I = new ReferSpline(pG,pI,undefined,undefined,2,0,false);
   } else {
      m.ref_I_G = m.ref_I_G_linear;
      m.ref_G_I = m.ref_I_G.inverse();
   }
   v.beginProcess(UndoFlag.NoSwapFile);
   try {
      m.SaveKeywords(win,false);
      m.SaveProperties(win,SF_TITLE+' '+SF_VERSION);
      win.regenerateAstrometricSolution();
   } finally { v.endProcess(); }
}
function sfVerify(ref, win, f) {
   sfRequire(win.hasAstrometricSolution, 'The exported image has no valid plate solution.');
   const W = win.mainView.image.width, H = win.mainView.image.height;
   let worst = 0;
   // Check a separate grid including near-corner pixel centers. Compare
   // celestial directions, avoiding a discontinuity across zero hours RA.
   for (let i=0; i<=8; ++i)
      for (let j=0; j<=8; ++j) {
         const x = .5+(W-1)*i/8, y = .5+(H-1)*j/8;
         const p = sfMap(f,W,H,x,y);
         const a = ref.imageToCelestial(p.x,p.y), b = win.imageToCelestial(x,y);
         sfRequire(a && b, 'Incomplete plate coverage. Choose a smaller frame.');
         const dra = sfAngle(a.x-b.x)*Math.cos(a.y*SF_RAD);
         worst = Math.max(worst,Math.hypot(dra,a.y-b.y)/win.resolutionAt(x,y));
      }
   sfRequire(worst < .5, 'Plate verification failed ('+worst.toFixed(3)+' px). No files published.');
   return worst;
}

function sfVacant(path) {
   TGFileProtection.assertOutsideInstallation(path, SF_TITLE);
   sfRequire(!new FileInfo(path).exists, 'Already exists. Change the object, year or folder.\n'+path);
}
function sfRemove(path) {
   if (path && File.exists(path)) TGFileProtection.removeFile(path,SF_TITLE);
}
function sfOutputPaths(folder, object, year, saveAnnotated=false) {
   sfRequire(folder.trim() && File.isAbsolutePath(folder.trim()), 'Choose a full output folder path.');
   const dir = TGFileProtection.assertOutsideInstallation(folder.trim(), 'JPEG folder');
   sfRequire(File.directoryExists(dir), 'Choose an existing folder.');
   const stem = sfStem(object,year);
   const base = dir.replace(/\/$/,'')+'/'+stem;
   const jpg = base+'.jpg', annotatedJpg = saveAnnotated ? base+'_annotated.jpg' : null;
   // PixInsight appends a unique suffix if a view already uses this identifier.
   const viewId = stem.replace(/[^A-Za-z0-9_]/g,'_').replace(/^(?=[0-9])/,'_');
   return {dir,jpg,annotatedJpg,viewId};
}

// Tie an overwrite decision to the contents seen before the prompt. File
// times alone can miss edits of the same size within a single second.
function sfOutputStamp(path,sourcePath) {
   TGFileProtection.assertOutsideInstallation(path,SF_TITLE);
   const info = new FileInfo(path);
   if (!info.exists) return null;
   sfRequire(info.isFile && !info.isSymbolicLink && info.isWritable,
      'Choose a different destination. This path is not a writable regular file.\n'+path);
   sfRequire(!sourcePath || !File.exists(sourcePath) || !File.sameFile(path,sourcePath),
      'The output would replace the source image. Change the object, year or folder.\n'+path);
   const file = new File;
   file.openForReading(path);
   let hash = 0n;
   try {
      for (let left=info.size; left>0; ) {
         const count = Math.min(left,1048576);
         const bytes = file.read(DataType.ByteArray,count);
         try { hash = bytes.hash64(hash); }
         finally { bytes.clear(); }
         left -= count;
      }
   } finally { file.close(); }
   return info.size+'-'+info.lastModified.getTime()+'-'+hash.toString(16);
}
function sfConfirmOverwrite(paths) {
   const message = (paths.length===1 ? 'Replace this existing JPEG?' : 'Replace both existing JPEGs?')+
      '\n\n'+paths.join('\n\n')+'\n\nChoose No to keep the files and return to Skyframe Export.';
   return new MessageBox(message,SF_TITLE,StdIcon.Warning,StdButton.Yes,StdButton.No,StdButton.NoButton,1,1).execute()===StdButton.Yes;
}
function sfPlanOverwrite(out,sourcePath,confirmOverwrite) {
   const existing = [];
   for (const path of [out.jpg,out.annotatedJpg]) if (path) {
      const stamp = sfOutputStamp(path,sourcePath);
      if (stamp!==null) existing.push({path,stamp});
   }
   if (existing.length) {
      sfRequire(typeof confirmOverwrite==='function','Already exists. Confirmation required.\n'+existing[0].path);
      if (confirmOverwrite(existing.map(item=>item.path))!==true) return null;
   }
   return existing;
}

function sfSameProfile(a,b) {
   if (a.length !== b.length) return false;
   // Ignore only the embedded-profile flag when comparing to a local profile.
   for (let i=0; i<a.length; ++i)
      if ((a[i]^b[i]) & (i===44 || i===47 ? 254 : 255)) return false;
   return true;
}
// AssignICCProfile looks up the installed profile by its description. Read
// the ICC v2 description or v4 localized text, then verify the actual bytes.
function sfProfileName(b) {
   const u32 = i => b[i]*16777216+b[i+1]*65536+b[i+2]*256+b[i+3];
   if (b.length<132) return '';
   for (let n=0, p=132; n<u32(128) && p+12<=b.length; ++n,p+=12) {
      if (u32(p)!==0x64657363) continue; // 'desc' tag
      const tag = u32(p+4), end = tag+u32(p+8);
      if (end>b.length || tag+12>end) break;
      let text = '';
      if (u32(tag)===0x64657363) {
         const start = tag+12, length = u32(tag+8);
         if (start+length>end || length>1024) break;
         for (let i=start; i<start+length && b[i]; ++i) text+=String.fromCharCode(b[i]);
      } else if (u32(tag)===0x6d6c7563 && tag+28<=end && u32(tag+12)===12) { // 'mluc'
         for (let k=0, r=tag+16; k<u32(tag+8) && r+12<=end; ++k,r+=12) {
            const start = tag+u32(r+8), length = u32(r+4);
            if (start+length>end || length>2048 || length%2) continue;
            const english = b[r]===101 && b[r+1]===110;
            if (text && !english) continue;
            text = '';
            for (let i=start; i<start+length; i+=2) text+=String.fromCharCode(256*b[i]+b[i+1]);
            if (english) break;
         }
      }
      return text.trim();
   }
   return '';
}

function sfAssignProfile(win,profile) {
   if (!profile.length || sfSameProfile(win.iccProfile,profile)) return true;
   const assign = new AssignICCProfile;
   assign.mode = AssignICCProfile.AssignDefaultProfile;
   if (assign.executeOn(win.mainView,false) && sfSameProfile(win.iccProfile,profile)) return true;
   const name = sfProfileName(profile);
   if (!name) return false;
   assign.mode = AssignICCProfile.AssignNewProfile;
   assign.targetProfile = name;
   return assign.executeOn(win.mainView,false) && sfSameProfile(win.iccProfile,profile);
}

function sfConvert(source,win) {
   const icc = new ICCProfileTransformation;
   icc.toDefaultProfile = false;
   icc.targetProfile = SF_SRGB;
   icc.useBlackPointCompensation = true;
   const profile = source.iccProfile;
   if (sfAssignProfile(win,profile)) {
      sfProcess(icc,win,'ICCProfileTransformation to '+SF_SRGB);
      return;
   }
   // An embedded-only profile may still be available in the existing source
   // file. Use a private, read-only copy as the conversion target, replacing
   // its samples with the live ones. Only the new unsaved window is retained.
   const message = 'Cannot reproduce the input ICC profile. Install the matching profile or convert a copy to sRGB first.';
   sfRequire(source.filePath && File.exists(source.filePath),message);
   const copies = ImageWindow.open(source.filePath,'','',true);
   try {
      const i = source.mainView.image;
      const copy = copies.find(w=>w.isACopy && sfSameProfile(w.iccProfile,profile) &&
         w.mainView.image.isColor===i.isColor && w.mainView.image.isReal===i.isReal &&
         w.mainView.image.bitsPerSample===i.bitsPerSample);
      sfRequire(copy,message);
      const replace = (target,pixels) => {
         target.beginProcess(UndoFlag.NoSwapFile);
         try { sfAllPixels(pixels,im=>target.image.assign(im)); }
         finally { target.endProcess(); }
      };
      replace(copy.mainView,i);
      sfProcess(icc,copy,'ICCProfileTransformation to '+SF_SRGB);
      replace(win.mainView,copy.mainView.image);
      sfRequire(sfAssignProfile(win,copy.iccProfile),'Cannot assign the converted sRGB profile.');
   } finally { for (const w of copies) sfClose(w); }
}

function sfCopyMetadata(source,ref,win) {
   const v = source.mainView;
   for (const id of v.properties) {
      const attrs = v.propertyAttributes(id);
      if ((attrs & PropertyAttribute.Storable) && !(attrs & PropertyAttribute.Reserved) &&
          !id.startsWith('AstrometricSolution:'))
         win.mainView.setPropertyValue(id,v.propertyValue(id),v.propertyType(id),attrs);
   }
   // A geometric process can invalidate a spline solution. Rebuild it on
   // the accepted pixel grid from the original solved reference in that case.
   if (ref.hasAstrometricSolution) win.copyAstrometricSolution(ref);
}
function sfCopyResolution(source,win) {
   // An undoable edit lets PixInsight warn before discarding an unsaved
   // result without swapping the pixel data.
   win.mainView.beginProcess(UndoFlag.Resolution);
   try { win.setResolution(source.horizontalResolution,source.verticalResolution,source.metricResolution); }
   finally { win.mainView.endProcess(); }
}
function sfWorkingView(source,ref) {
   const win = sfCopy(source);
   try {
      sfConvert(source,win);
      sfCopyMetadata(source,ref,win);
      return win;
   } catch (e) { sfClose(win); throw e; }
}

// A layer ID in a process icon can only select one of these local layers.
// Each render gets fresh native objects, so loading a catalog and removing
// duplicates never changes the settings or another preview.
const SF_LAYERS = {
   grid: {name:'Coordinate grid', make:()=>new GridLayer, enabled:true},
   borders: {name:'Constellation borders', make:()=>new ConstBordersLayer},
   figures: {name:'Constellation lines', make:()=>new ConstLinesLayer},
   ecliptic: {name:'Ecliptic', make:()=>new EclipticLayer},
   galactic: {name:'Galactic equator', make:()=>new GalacticEquatorLayer},
   stars: {name:'Named stars', catalog:NamedStarsCatalog, color:0xffffd700, size:14, enabled:true},
   messier: {name:'Messier', catalog:MessierCatalog, color:0xff8080ff, enabled:true},
   ngc: {name:'NGC/IC', catalog:NGCICCatalog, color:0xffff8080, enabled:true},
   caldwell: {name:'Caldwell', catalog:CaldwellCatalog, color:0xff6ee7c0},
   collinder: {name:'Collinder', catalog:CollinderCatalog, color:0xff80dfff},
   snr: {name:'Supernova remnants', catalog:SNRCatalog, color:0xffffa366},
   wise: {name:'WISE H II regions', catalog:WISEHIICatalog, color:0xffff94ca},
   mandel: {name:'Mandel-Wilson', catalog:MandelWilsonCatalog, color:0xffccafff}
};
const SF_CONSTELLATION_LABELS = ['Full names','IAU abbreviations (UMa)','Uppercase abbreviations (UMA)'];
// Give the native placement optimizer the extent of the catalog object.
// The semi-major axis encloses the marker at any rotation or parity.
class SkyframeCatalogLayer extends CatalogLayer {
   Draw(g,metadata,bounds,win,engine,entities) {
      this.pixelsPerDegree = metadata.scalingFactor/metadata.resolution;
      this.smallMarker = engine.smallSizeThreshold;
      this.drawingShadow = engine.shadowPass;
      super.Draw(g,metadata,bounds,win,engine,entities);
      // Apply manual positions after optimization, before the engine draws
      // leader lines, text and shadows. Only record labels that survived.
      if (!engine.shadowPass && entities && Array.isArray(engine.deferredPlacements))
         engine.deferredPlacements.push(live=>{
            for (const e of live)
               if (e.layer===this && e.skyKey) this.placeLabel(e,engine);
         });
   }
   createLabelEntities(entities,marker,object,field,store,align,font,size,center,scale) {
      if (!field) return;
      let radius = object.diameter*this.pixelsPerDegree/2;
      if (radius>0 && radius<this.smallMarker)
         radius += 1.5*this.smallMarker*Math.log10(this.smallMarker/radius);
      const ellipse = Number.isFinite(radius) && radius>5;
      if (ellipse && this.outside)
         size = Math.max(size,radius+(3+this.gprops.lineWidth/2)*scale);
      const first = entities.length;
      super.createLabelEntities(entities,marker,object,field,store,align,font,size,center,scale);
      for (let i=first;i<entities.length;++i) {
         const label = entities[i];
         if (ellipse && this.outside) label.objectRadius = radius;
         // Shadows repeat the same records in a separate entity array.
         // Count each candidate only in the main placement pass.
         if (this.drawingShadow) continue;
         const key = [this.catalogId,object.posRD.x.toFixed(7),object.posRD.y.toFixed(7),field,align,i-first].join('|');
         const nameKey = key+'|'+(object.name || label.text);
         // Named stars can share both the designation and coordinates.
         // Use the catalog numbers even when a different field is shown.
         label.skyKey = this.catalogId==='stars' ? [nameKey,object.HD,object.HIP].join('|') : nameKey;
         const {moves,legacy} = this.placement;
         if (moves.size) {
            // Older instances used coordinates, then coordinates and name.
            // Only apply an old offset if a single record can claim it.
            for (const old of [key,nameKey])
               if (old!==label.skyKey && moves.has(old)) {
                  label.legacyKey = old;
                  legacy.set(old,legacy.has(old) ? null : label.skyKey);
               }
         }
      }
   }
   placeLabel(e,engine) {
      const {width:w,height:h,moves,labels,legacy} = this.placement;
      const m = moves.get(e.skyKey) || (legacy.get(e.legacyKey)===e.skyKey && moves.get(e.legacyKey));
      const c = e.center;
      if (m) {
         const dx = e.rect.x1-e.rect.x0, dy = e.rect.y1-e.rect.y0;
         const x = sfClamp(c.x+m.dx*w-dx/2,0,Math.max(0,w-dx));
         const y = sfClamp(c.y+m.dy*h-dy/2,0,Math.max(0,h-dy));
         e.rect = {x0:x,y0:y,x1:x+dx,y1:y+dy};
         e.leader = engine.leaderLines && typeof LeaderLines!=='undefined' ?
            LeaderLines.Segment(c,e.objectRadius ?? e.dist,e.rect,2*engine.graphicsScale,3*engine.graphicsScale) : null;
      }
      if (labels) {
         const r = e.rect;
         labels.push({key:e.skyKey,legacyKey:e.legacyKey,text:e.text,moved:!!m,cx:c.x/w,cy:c.y/h,
                      x0:r.x0/w,y0:r.y0/h,x1:r.x1/w,y1:r.y1/h});
      }
   }
}
function sfNewLayer(id) {
   const spec = SF_LAYERS[id];
   return spec.catalog ? new SkyframeCatalogLayer(new spec.catalog) : spec.make();
}
function sfCanAbbreviate(layer) {
   return typeof layer.abbreviatedNames==='boolean';
}
function sfAnnotationSettings(saved) {
   const bool = (v,d) => typeof v==='boolean' ? v : d;
   const integer = (v,lo,hi,d) => Number.isInteger(v) && v>=lo && v<=hi ? v : d;
   const layers = [], remaining = new Set(Object.keys(SF_LAYERS));
   const add = (id,s) => {
      if (!remaining.delete(id)) return;
      const spec = SF_LAYERS[id], layer = sfNewLayer(id), g = layer.gprops;
      const nameStyle = id==='figures' && sfCanAbbreviate(layer) ?
         integer(s.nameStyle,0,SF_CONSTELLATION_LABELS.length-1,0) : 0;
      layers.push({
         id, enabled:bool(s.enabled,!!spec.enabled),
         showMarkers:bool(s.showMarkers,true), showLabels:id!=='borders' && bool(s.showLabels,true),
         lineColor:integer(s.lineColor,0,0xffffffff,spec.color ?? g.lineColor),
         labelColor:integer(s.labelColor,0,0xffffffff,spec.color ?? g.labelColor),
         lineWidth:integer(s.lineWidth,1,20,g.lineWidth),
         labelSize:integer(s.labelSize,1,400,spec.catalog ? (spec.size || 16) : g.labelSize),
         labelBold:bool(s.labelBold,false), labelItalic:bool(s.labelItalic,false),
         density:integer(s.density,1,20,layer.density || 4),
         nameStyle:id==='figures' ? nameStyle : undefined,
         field:layer.catalog && layer.catalog.fields.includes(s.field) ? s.field : ''
      });
   };
   if (Array.isArray(saved?.layers))
      for (const s of saved.layers) if (s) add(s.id,s);
   for (const id of remaining) add(id,{});
   const moves = Array.isArray(saved?.moves) ? saved.moves.filter(m=>typeof m?.key==='string' &&
      Number.isFinite(m.dx) && Number.isFinite(m.dy) && Math.abs(m.dx)<=1 && Math.abs(m.dy)<=1)
      .map(({key,dx,dy})=>({key,dx,dy})) : [];
   return {layers,moves,autoScale:bool(saved?.autoScale,true),dropShadow:bool(saved?.dropShadow,true),
           leaderLines:bool(saved?.leaderLines,true),outside:bool(saved?.outside,true)};
}
function sfVisibleLayer(s) {
   return s.enabled && ((s.showMarkers && (s.lineColor>>>24)) || (s.showLabels && (s.labelColor>>>24)));
}
function sfConfigureAnnotation(engine,settings,width,height,labels=null) {
   const placement = {width,height,labels,moves:new Map(settings.moves.map(m=>[m.key,m])),legacy:new Map};
   engine.layers = settings.layers.filter(sfVisibleLayer).map(s => {
      const layer = sfNewLayer(s.id);
      if (layer.catalog) {
         layer.outside = settings.outside;
         layer.catalogId = s.id;
         layer.placement = placement;
      }
      for (const key of ['showMarkers','showLabels','lineColor','labelColor','lineWidth','labelSize','labelBold','labelItalic'])
         layer.gprops[key] = s[key];
      // Transparent text must not reserve space, capture drags or draw
      // leader lines for saved offsets. Keep the user's layer settings.
      if (layer.catalog && !(s.labelColor>>>24)) layer.gprops.showLabels = false;
      if (layer instanceof GridLayerBase) layer.density = s.density;
      if (s.id==='figures' && s.showLabels && s.nameStyle && sfCanAbbreviate(layer)) {
         layer.abbreviatedNames = true;
         layer.gprops.labelUppercase = s.nameStyle===2;
      }
      if (layer.catalog && s.field) {
         layer.gprops.labelFields = Array(8).fill(null);
         layer.gprops.labelFields[4] = s.field;
      }
      return layer;
   });
   sfRequire(engine.layers.length,'Enable at least one visible annotation layer.');
   engine.applySTF = false;
   engine.textScale = settings.autoScale ? sfClamp(Math.min(width,height)/950,1,3) : 1;
   engine.graphicsScale = Math.max(1,engine.textScale/1.5);
   if (!settings.autoScale) engine.labelReductionFactor = 1;
   engine.dropShadow = settings.dropShadow;
   engine.shadowOffset = Math.round(engine.graphicsScale);
   engine.leaderLines = settings.leaderLines;
}
function sfAnnotatedCopy(clean,ref,f,status,settings,labels=null) {
   status('Rendering a separate view with AnnotateImage…');
   const win = sfCopy(clean);
   let raster = null;
   try {
      sfRequire(sfAssignProfile(win,clean.iccProfile),'Cannot copy the sRGB profile for annotation.');
      sfCopyMetadata(clean,clean,win);

      // Render only an overlay, even from a process icon on a target view.
      const engine = new AnnotationEngine;
      sfConfigureAnnotation(engine,settings,win.mainView.image.width,win.mainView.image.height,labels);
      engine.window = win;
      engine.metadata = new AstrometricMetadata;
      engine.metadata.ExtractMetadata(win);
      engine.observationTime = engine.metadata.observationTime;
      engine.topocentric = engine.metadata.topocentric;
      raster = engine.RenderRaster();
      if (engine.layerErrors.length)
         throw Error('AnnotateImage could not load all layers.\n'+engine.layerErrors.join('\n'));
      const view = win.mainView;
      sfRequire(raster.bmp.width===view.image.width && raster.bmp.height===view.image.height,
         'Unexpected AnnotateImage overlay dimensions.');
      status('Applying annotations and verifying the plate solution…');
      view.beginProcess(UndoFlag.NoSwapFile);
      try {
         // With an alpha channel, blend() can replace the field with the
         // transparent overlay. Composite on RGB and restore the clean alpha.
         const source = clean.mainView.image;
         if (source.numberOfAlphaChannels) view.image.deleteAlphaChannels();
         // As in AnnotateImage, render colored labels on grayscale fields.
         if (!view.image.isColor) view.image.colorSpace = ColorSpace.RGB;
         const shadow = engine.ShadowImage(raster);
         if (shadow) {
            try {
               for (let c=0;c<3;++c) {
                  view.image.selectedChannel = c;
                  view.image.apply(shadow,ImageOp.Mul);
               }
            } finally { view.image.resetSelections(); shadow.free(); }
         }
         view.image.blend(raster.bmp);
         if (source.numberOfAlphaChannels) {
            view.image.createAlphaChannels(source.numberOfAlphaChannels);
            view.image.apply(source,ImageOp.Mov,new Point(0,0),3,new Rect(0,0,source.width,source.height),
               source.numberOfNominalChannels,source.numberOfChannels-1);
            view.image.resetSelections();
         }
      }
      finally { view.endProcess(); }
      sfCopyResolution(clean,win);
      sfVerify(ref,win,f);
      return win;
   } catch (e) { sfClose(win); throw e; }
   finally { AnnotationEngine.FreeRaster(raster); }
}

function sfJPEG(win, profile, path) {
   sfVacant(path);
   const file = new FileFormatInstance(new FileFormat('.jpg',false,true));
   sfRequire(file.create(path,'quality 100'), 'Cannot create the JPEG.');
   try {
      file.iccProfile = profile;
      const image = win.mainView.image;
      sfRequire(sfAllPixels(image, pixels => {
         pixels.lastSelectedChannel = pixels.numberOfNominalChannels-1;
         if (pixels.isColor) return file.writeImage(pixels);
         // ICCProfileTransformation keeps a grayscale view single-channel.
         // Expand the converted samples only for the 8-bit sRGB JPEG.
         const rgb = new Image(pixels.width,pixels.height,3,ColorSpace.RGB,8,PixelSampleType.Integer);
         try {
            for (let c=0; c<3; ++c) {
               rgb.selectedChannel = c;
               rgb.apply(pixels,ImageOp.Mov);
            }
            rgb.resetSelections();
            return file.writeImage(rgb);
         } finally { rgb.free(); }
      }), 'JPEG encoding failed.');
   } finally { file.close(); }
   const size = new FileInfo(path).size;
   sfRequire(size > 0,'Empty JPEG file.');
   return size;
}
function sfLimit(mb) {
   sfRequire(Number.isFinite(mb) && mb >= .01 && mb <= 1000, 'JPEG limit must be between 0.01 and 1000 MB.');
   return Math.round(mb*1000000);
}
function sfRemoveTrial(trial) {
   if (!trial || !trial.jpg) return;
   try { sfRemove(trial.jpg); }
   catch (e) { console.warningln('Temporary JPEG remains at '+trial.jpg+'  '+String(e)); }
}

function sfSizedView(source,width,height) {
   const image = source.mainView.image;
   if (image.width===width && image.height===height) return source;
   const win = sfCopy(source);
   try {
      sfRequire(sfAssignProfile(win,source.iccProfile),'Cannot copy the sRGB profile for resizing.');
      sfCopyMetadata(source,source,win);
      sfResize(win,width,height);
      return win;
   } catch (e) { sfClose(win); throw e; }
}

function sfEncodeTrial(win,dir,pass,status,label) {
   const {width,height} = win.mainView.image, profile = win.iccProfile;
   sfRequire(profile.length,'The sRGB output profile is missing.');
   status('Encoding '+label+'  ·  '+width+' × '+height+'  ·  pass '+pass);
   const jpg = File.uniqueFileName(dir,20,'.skyframe-','.jpg');
   sfVacant(jpg);
   try {
      const bytes = sfJPEG(win,profile,jpg);
      console.writeln(label+' '+width+' × '+height+'  '+bytes+' bytes');
      return {width,height,bytes,pass,jpg,profile,jtime:new FileInfo(jpg).lastModified.getTime()};
   } catch (e) { sfRemoveTrial({jpg}); throw e; }
}

// Keep the full-precision views that fed the accepted JPEG encodings.
// Every retry starts at the same input pixels, with one pair of integer
// dimensions and the larger byte count driving the next reduction.
function sfFitJPEGs(source,dir,limit,status,overlay=null,originalClean=null) {
   const image = source.mainView.image, W = image.width, H = image.height;
   if (overlay)
      sfRequire(overlay.mainView.image.width===W && overlay.mainView.image.height===H,
         'The two views have different dimensions.');
   let longSide = Math.min(65500,Math.max(W,H));
   for (let pass=1; ; ++pass) {
      const scale = longSide/Math.max(W,H);
      const width = Math.max(1,Math.round(W*scale)), height = Math.max(1,Math.round(H*scale));
      let win = null, annotated = null, clean = null, extra = null, accepted = false;
      try {
         win = sfSizedView(source,width,height);
         clean = originalClean && win===source ? originalClean : sfEncodeTrial(win,dir,pass,status,'JPEG');
         if (overlay) {
            annotated = sfSizedView(overlay,width,height);
            extra = sfEncodeTrial(annotated,dir,pass,status,'annotated JPEG');
         }
         const largest = Math.max(clean.bytes,extra ? extra.bytes : 0);
         if (largest < limit) {
            accepted = true;
            return {win,annotated,clean,extra};
         }
         sfRequire(longSide>1,'The JPEG limit is too small for the image and ICC profile.');
         longSide = Math.max(1,Math.floor(longSide*Math.min(.98,.985*Math.sqrt(limit/largest))));
      } finally {
         if (!accepted) {
            if (win!==source) sfClose(win);
            if (annotated!==overlay) sfClose(annotated);
            if (clean!==originalClean) sfRemoveTrial(clean);
            sfRemoveTrial(extra);
         }
      }
   }
}
function sfCheckTrial(trial,limit) {
   TGFileProtection.assertOutsideInstallation(trial.jpg,SF_TITLE);
   const file = new FileInfo(trial.jpg);
   sfRequire(file.isFile && !file.isSymbolicLink && file.size===trial.bytes && file.size<limit &&
      file.lastModified.getTime()===trial.jtime,'A temporary JPEG changed. Please preview again.');
   // Check the encoded image and embedded profile before publishing either file.
   const reader = new FileFormatInstance(new FileFormat('.jpg',true,false));
   try {
      const d = reader.open(trial.jpg,'verbosity 0');
      sfRequire(d && d.length===1 && d[0].width===trial.width && d[0].height===trial.height,
         'JPEG dimensions do not match the preview. Please preview again.');
      sfRequire(d[0].numberOfChannels===3 && d[0].colorSpace===ColorSpace.RGB &&
         sfSameProfile(reader.iccProfile,trial.profile), 'The JPEG must contain RGB pixels and the matching sRGB profile.');
   } finally { reader.close(); }
}

function sfBitmap(win,rect=null,reduction=1) {
   const bitmap = sfAllPixels(win.mainView.image, i => {
      if (rect) {
         i.selectedRect = rect;
         return i.render(reduction>1 ? -reduction : 1,false);
      }
      const z = Math.max(1,Math.ceil(Math.max(i.width,i.height)/3200));
      return i.render(z===1 ? 1 : -z,false);
   });
   win.applyColorTransformation(bitmap);
   return bitmap;
}
function sfEnsureCleanBitmap(pair) {
   if (!pair.cleanBitmap)
      pair.cleanBitmap = sfBitmap(pair.win,new Rect(0,0,pair.width,pair.height));
}
function sfCheckView(win,file,ref,f) {
   sfRequire(win && !win.isNull && !win.filePath,'A prepared view is no longer available. Preview again.');
   const image = win.mainView.image;
   sfRequire(image.width===file.width && image.height===file.height && win.iccProfile.length,
      'The unsaved view dimensions or profile do not match the JPEG.');
   return sfVerify(ref,win,f);
}

// The tag can temporarily exclude the annotated view. Keep at most one
// matching private copy for this preview, never a second export selection.
function sfDropInactive(pair) {
   if (!pair.inactive) return;
   pair.inactive.bitmap.clear();
   sfClose(pair.inactive.win);
   pair.inactive = null;
}

// Use the first clean result as the input for every change of annotation
// settings. Keep the last valid preview intact until its replacement passes.
function sfSetAnnotation(pair,enabled,ref,f,status,preview,settings,saveAnnotated=false,refit=false) {
   const config = enabled ? (settings || sfAnnotationSettings()) : null;
   const key = enabled ? JSON.stringify(config) : '';
   const changed = pair.annotationKey!==key;
   const wantFile = enabled && saveAnnotated;
   if (!refit && !changed && !!pair.annotatedFile===!!wantFile && (!preview || pair.bitmap)) return;
   const base = pair.baseWin;
   if (preview && !enabled && pair.annotated && pair.win===base && pair.bitmapAnnotated) {
      const clean = pair.cleanBitmap || sfBitmap(base,new Rect(0,0,pair.width,pair.height));
      pair.inactive = {key:pair.annotationKey,win:pair.annotated,bitmap:pair.bitmap,labels:pair.labels};
      sfRemoveTrial(pair.annotatedFile);
      Object.assign(pair,{annotated:null,annotatedFile:null,annotationKey:'',labels:null,bitmap:clean,cleanBitmap:null,bitmapAnnotated:false});
      return;
   }
   const cached = pair.inactive;
   if (preview && enabled && !wantFile && cached && cached.key===key && !cached.win.isNull && !cached.win.visible) {
      sfCheckView(cached.win,pair,ref,f);
      Object.assign(pair,{annotated:cached.win,annotationKey:key,labels:cached.labels,bitmap:cached.bitmap,cleanBitmap:pair.bitmap,bitmapAnnotated:true,inactive:null});
      return;
   }
   sfDropInactive(pair);
   const redraw = enabled && (changed || pair.win!==base);
   const labels = preview && enabled ? (redraw ? [] : pair.labels) : null;
   const overlay = !enabled ? null : redraw ? sfAnnotatedCopy(base,ref,f,status,config,labels) : pair.annotated;
   let next = {win:base,annotated:overlay,clean:pair.originalClean,extra:null};
   try {
      if (wantFile) {
         next = sfFitJPEGs(base,pair.dir,pair.limit,status,overlay,pair.originalClean);
         status('Both JPEGs fit  ·  '+next.clean.width+' × '+next.clean.height+' px');
      }
      const {win,annotated,clean,extra} = next;
      if (win!==base) {
         status('Verifying both plate solutions at the final JPEG dimensions…');
         sfCopyResolution(base,win);
         if (!win.hasAstrometricSolution) sfRebuild(ref,win,f);
         sfCopyResolution(base,annotated);
         // The same resampling geometry applies to both sets of pixels.
         annotated.copyAstrometricSolution(win);
      }
      const error = sfCheckView(win,clean,ref,f);
      if (annotated) sfCheckView(annotated,extra || clean,ref,f);
      const image = win.mainView.image;
      const pixelBytes = image.numberOfSamples*image.bitsPerSample/8;
      const sky = preview ? sfNorth(win,clean.width/2,clean.height/2) : null;
      if (preview && (!pair.bitmap || win!==pair.win || annotated!==pair.annotated)) {
         // Keep one display bitmap per current view. An annotation-only
         // change leaves the clean pixels intact unless both views resized.
         const oldClean = pair.bitmapAnnotated ? pair.cleanBitmap : pair.bitmap;
         const reuse = win===pair.win ? oldClean : null;
         const bitmap = (!annotated && reuse) || sfBitmap(annotated || win,new Rect(0,0,clean.width,clean.height));
         if (pair.bitmapAnnotated) pair.bitmap.clear();
         if (oldClean && !reuse) oldClean.clear();
         pair.cleanBitmap = annotated ? reuse : null;
         pair.bitmap = bitmap;
         // The preview survives the transfer of both windows to the workspace.
         pair.bitmapAnnotated = !!annotated;
      }
      if (pair.win!==base) sfClose(pair.win);
      if (pair.annotated!==annotated) sfClose(pair.annotated);
      if (overlay!==annotated && overlay!==pair.annotated) sfClose(overlay);
      if (pair.jpg!==pair.originalClean.jpg) sfRemoveTrial(pair);
      sfRemoveTrial(pair.annotatedFile);
      Object.assign(pair,clean,{win,annotated,annotatedFile:extra,annotationKey:key,labels,error,pixelBytes,sky});
   } catch (e) {
      if (next.win!==base) sfClose(next.win);
      if (next.annotated!==overlay) sfClose(next.annotated);
      if (overlay!==pair.annotated) sfClose(overlay);
      if (next.clean!==pair.originalClean) sfRemoveTrial(next.clean);
      sfRemoveTrial(next.extra);
      throw e;
   }
}

// The preview owns all private windows and trials until export transfers
// the selected results. JPEG-only exports leave the windows here for cleanup.
function sfDiscard(pair) {
   if (!pair) return;
   sfDropInactive(pair);
   pair.labels = null;
   if (pair.bitmap) pair.bitmap.clear();
   if (pair.cleanBitmap) pair.cleanBitmap.clear();
   sfClose(pair.annotated);
   if (pair.baseWin!==pair.win) sfClose(pair.baseWin);
   sfClose(pair.win);
   sfRemoveTrial(pair.annotatedFile);
   if (pair.originalClean && pair.originalClean.jpg!==pair.jpg) sfRemoveTrial(pair.originalClean);
   sfRemoveTrial(pair);
}
function sfPreviewKey(f,limit) {
   return JSON.stringify([f.W,f.H,f.x,f.y,f.w,f.h,f.mirror,f.angle,limit]);
}
function sfPrepare(source,ref,f,limit,status,dir,preview,annotate=false,settings,saveAnnotated=false,previous=null) {
   TGFileProtection.assertOutsideInstallation(dir,'Working folder');
   const pair = {dir,limit,key:sfPreviewKey(f,limit)};
   try {
      // Even the first JPEG may have been resized to the 65,500 px cap.
      // Only a full-size crop can safely feed the resize loop again.
      const reuse = previous && previous.key===sfPreviewKey(f,previous.limit) &&
         previous.originalClean.width===f.w && previous.originalClean.height===f.h &&
         previous.originalClean.pass===1 && previous.originalClean.bytes>=limit;
      let first;
      if (reuse)
         first = sfFitJPEGs(previous.baseWin,dir,limit,status,null,previous.originalClean);
      else {
         status('Preparing a private view and converting to sRGB…');
         const crop = pair.win = sfWorkingView(source,ref);
         status('Framing the image…');
         sfCrop(crop,f);
         first = sfFitJPEGs(crop,dir,limit,status);
         if (first.win!==crop) sfClose(crop);
      }
      pair.originalClean = first.clean;
      pair.win = pair.baseWin = first.win;
      Object.assign(pair,pair.originalClean);
      sfCopyResolution(source,pair.win);
      status('Verifying the plate solution…');
      if (!pair.win.hasAstrometricSolution) sfRebuild(ref,pair.win,f);
      if (annotate) sfCheckView(pair.win,pair,ref,f);
      sfSetAnnotation(pair,annotate,ref,f,status,preview,settings,saveAnnotated);
      return pair;
   } catch (e) { sfDiscard(pair); throw e; }
}
function sfPublish(pair,out,existing=[],sourcePath='') {
   sfRequire(!!pair.annotatedFile===!!out.annotatedJpg,'The requested JPEGs changed. Please preview again.');
   if (pair.annotatedFile)
      sfRequire(pair.width===pair.annotatedFile.width && pair.height===pair.annotatedFile.height,
         'The two JPEGs must have identical dimensions.');
   sfCheckTrial(pair,pair.limit);
   if (pair.annotatedFile) sfCheckTrial(pair.annotatedFile,pair.limit);
   const outputs = [{path:out.jpg,trial:pair}];
   if (out.annotatedJpg) outputs.push({path:out.annotatedJpg,trial:pair.annotatedFile});
   for (const {path} of outputs)
      if (!existing.some(item=>item.path===path)) sfVacant(path);

   // Keep the previous files in the destination folder until the entire
   // requested set is in place. moveFile always refuses occupied targets.
   const backups = [], published = [];
   try {
      for (const {path,stamp} of existing) {
         const backup = File.uniqueFileName(out.dir,20,'.skyframe-backup-','.jpg');
         sfVacant(backup);
         sfRequire(sfOutputStamp(path,sourcePath)===stamp,
            'The file changed after confirmation. Please export again.\n'+path);
         File.moveFile(backup,path);
         backups.push({path,backup,stamp});
      }
      for (const item of outputs) {
         sfVacant(item.path);
         File.moveFile(item.path,item.trial.jpg);
         published.push(item);
      }
   } catch (e) {
      const failures = [];
      for (const {path,trial} of published.reverse())
         try {
            sfCheckTrial({...trial,jpg:path},pair.limit);
            sfVacant(trial.jpg);
            File.moveFile(trial.jpg,path);
         } catch (rollback) { failures.push('Check the new JPEG at '+path+'\n'+rollback); }
      for (const {path,backup} of backups.reverse())
         try {
            sfVacant(path);
            TGFileProtection.assertOutsideInstallation(backup,SF_TITLE);
            File.moveFile(path,backup);
         } catch (rollback) { failures.push('Previous file for '+path+' remains at '+backup+'\n'+rollback); }
      if (failures.length) throw Error(String(e)+'\n\n'+failures.join('\n\n'));
      throw e;
   }
   for (const {backup,stamp} of backups)
      try {
         sfRequire(sfOutputStamp(backup,sourcePath)===stamp,'The backup changed.');
         sfRemove(backup);
      } catch (e) {
         console.warningln('Previous JPEG retained at '+backup+'  '+String(e));
      }
}
function sfExport(source,ref,f,options,status,preview=null,confirmOverwrite=null) {
   const limit = sfLimit(options.mb);
   const openViews = options.openViews!==false;
   const saveAnnotated = options.annotate && options.saveAnnotated;
   const out = sfOutputPaths(options.folder,options.object,options.year,saveAnnotated);
   const existing = sfPlanOverwrite(out,source.filePath,confirmOverwrite);
   if (existing===null) return null;
   const pair = preview || sfPrepare(source,ref,f,limit,status,out.dir,false);
   try {
      sfRequire(pair.key===sfPreviewKey(f,limit),'The frame or JPEG limit changed. Preview again.');
      const cleanOnly = !openViews && !saveAnnotated;
      if (!cleanOnly)
         sfSetAnnotation(pair,options.annotate,ref,f,status,false,options.annotation,saveAnnotated);
      // The canvas can repaint while the completion dialog is open. Publish
      // the original clean trial without changing the displayed pair's size.
      const files = cleanOnly ? {...pair.originalClean,win:pair.baseWin,limit} : pair;
      status(saveAnnotated ? 'Saving both JPEGs…' : 'Saving the clean JPEG…');
      const {win,annotated,width,height,bytes,pass} = files;
      const error = sfCheckView(win,files,ref,f);
      if (annotated) sfCheckView(annotated,files,ref,f);
      const image = win.mainView.image;
      const pixelBytes = image.numberOfSamples*image.bitsPerSample/8;
      if (openViews) {
         win.mainView.id = out.viewId;
         if (annotated) annotated.mainView.id = win.mainView.id+'_annotated';
         win.show();
         if (annotated) annotated.show();
         (annotated || win).bringToFront();
      }
      sfPublish(files,out,existing,source.filePath);
      const annotatedFile = files.annotatedFile ? {...files.annotatedFile,jpg:out.annotatedJpg} : null;
      // Detach only published files. The preview still owns unused trials.
      if (pair.originalClean.jpg===files.jpg) pair.originalClean = null;
      if (pair.jpg===files.jpg) pair.jpg = null;
      if (annotatedFile) pair.annotatedFile = null;
      const result = {...out,annotatedFile,width,height,bytes,pixelBytes,pass,error};
      if (!openViews) return {...result,viewId:null,win:null,annotated:null};
      // Only visible results belong to the user.
      if (pair.baseWin===win) pair.baseWin = null;
      pair.win = pair.annotated = null;
      return {...result,viewId:win.mainView.id,win,annotated};
   } finally {
      if (!preview) sfDiscard(pair);
   }
}

function sfRow(...items) {
   const row = new HorizontalSizer;
   row.spacing = 6;
   for (const item of items)
      if (item === null) row.addStretch();
      else if (Array.isArray(item)) row.add(item[0],item[1]);
      else row.add(item);
   return row;
}
function sfLabel(parent,text) {
   const c = new Label(parent);
   c.text = text;
   return c;
}
function sfSpikeIcon(parent) {
   const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16">'+
      '<path d="M7.8 1.2 9.3 7 15.7 8.6 9.3 10.1 7.8 16 6.3 10.1 0 8.6 6.3 7Z" fill="#0758ae"/>'+
      '<circle cx="7.8" cy="8.6" r="1.25" fill="#e0faff"/>'+
      '<path d="M8.8 1.2Q13.4 1.3 14.6 5" stroke="#424a52" stroke-width="1.55" fill="none" stroke-linecap="round"/>'+
      '<path d="M15.9 2.45 15.55 6.7 11.55 5.3Z" fill="#424a52"/></svg>';
   const bytes = ByteArray.stringToUTF8(svg);
   if (typeof SVGRenderOption!=='undefined' && typeof SVGRenderOption.LogicalPixels==='number')
      return Bitmap.fromSVGData(bytes,16,16,1,SVGRenderOption.Default|SVGRenderOption.LogicalPixels,parent);
   const size = parent.logicalPixelsToPhysical(16);
   return Bitmap.fromSVGData(bytes,size,size);
}
function sfIcon(parent,id,tip,action,toggle=false) {
   const b = new ToolButton(parent);
   b.icon = typeof id==='string' ? parent.scaledResource(':/'+id+'.png') : id;
   b.setScaledFixedSize(26,26);
   b.toolTip = tip;
   b.checkable = toggle;
   if (action) b.onClick = action;
   return b;
}
function sfInstanceButton(parent,tip,store) {
   const button = sfIcon(parent,'process-interface/new-instance',tip);
   button.onMousePress = (x,y,mouseButton) => {
      if (mouseButton!==MouseButton.Left || !button.enabled) return;
      button.hasFocus = true;
      button.pushed = false;
      try { store(); parent.newInstance(); }
      catch (e) { new MessageBox(e.message || String(e),SF_TITLE,StdIcon.Error,StdButton.Ok).execute(); }
   };
   return button;
}
function sfNumber(parent,lo,hi,digits,tip) {
   const c = new NumericEdit(parent);
   c.label.hide();
   c.setReal(digits>0); c.setRange(lo,hi);
   c.setPrecision(digits); c.enableFixedPrecision(true);
   c.autoEditWidth = false;
   c.edit.setScaledFixedWidth(100);
   c.setScaledFixedWidth(100);
   c.edit.toolTip = tip;
   return c;
}
class SkyframeSettingsDialog extends Dialog {
   constructor(options) {
      super();
      this.windowTitle = SF_TITLE+'  ·  Settings';
      this.sizer = new VerticalSizer;
      this.sizer.scaledMargin = 12; this.sizer.scaledSpacing = 10;
      const out = new GroupBox(this);
      out.title = 'Export';
      this.yearSource = new ComboBox(out);
      this.yearSource.addItem('Current year');
      this.yearSource.addItem('Observation year');
      this.yearSource.currentItem = options.useObservationYear ? 1 : 0;
      this.yearSource.toolTip = 'Choose the default year for output names. If no observation year is available, the current year is used.';
      this.limit = sfNumber(out,.01,1000,2,'Strict upper limit for each JPEG in decimal megabytes. All views and JPEGs share the same pixel dimensions.');
      this.limit.setValue(options.mb);
      out.sizer = sfRow(sfLabel(out,'Default year'),this.yearSource,null,sfLabel(out,'JPEG limit'),this.limit,sfLabel(out,'MB per file'));
      out.sizer.scaledMargin = 10;
      out.sizer.scaledSpacing = 8;
      this.sizer.add(out);
      this.apply = sfIcon(this,'process-interface/execute','Apply settings and update the preview if needed.',()=>{
         if (!this.tree || this.validateLayers()) this.ok();
      });
      this.dismiss = sfIcon(this,'process-interface/cancel','Discard these changes.',()=>this.cancel());
      this.note = sfLabel(this,'Use the blue tag in the output preview to enable annotations.');
      if (options.annotate) {
         this.addAnnotations(options.annotation);
         this.sizer.add(sfRow(this.reset,this.note,null,this.apply,this.dismiss));
         this.populate();
      } else
         this.sizer.add(sfRow(this.note,null,this.apply,this.dismiss));
      this.adjustToContents();
   }
   addAnnotations(settings) {
      this.settings = sfAnnotationSettings(settings);
      this.loading = false;
      const box = (title,checkable=false) => {
         const b = new GroupBox(this);
         b.title = title;
         b.titleCheckBox = checkable;
         b.sizer = new VerticalSizer;
         b.sizer.scaledMargin = 10;
         b.sizer.scaledSpacing = 7;
         return b;
      };
      const check = (parent,text,tip='') => {
         const c = new CheckBox(parent);
         c.text = text; c.toolTip = tip;
         return c;
      };
      const spin = (parent,hi,tip) => {
         const c = new SpinBox(parent);
         c.minValue = 1; c.maxValue = hi;
         c.setScaledFixedWidth(66); c.toolTip = tip;
         return c;
      };
      const row = (parent,text,...controls) => {
         const label = sfLabel(parent,text);
         label.setFixedWidth(this.font.width('Line width')+this.logicalPixelsToPhysical(18));
         parent.sizer.add(sfRow(label,...controls));
      };
      const tree = this.tree = new TreeBox(this);
      tree.numberOfColumns = 3;
      tree.headerVisible = true;
      tree.rootDecoration = false;
      tree.alternateRowColor = true;
      tree.multipleSelection = false;
      tree.setHeaderText(0,'Layer or catalog');
      tree.setHeaderText(1,'Lines');
      tree.setHeaderText(2,'Labels');
      tree.setScaledMinSize(344,310);
      tree.toolTip = 'Check layers to include them. Select a row to edit it. Higher catalogs take priority for duplicate objects.';
      tree.onCurrentNodeUpdated = node => { if (!this.loading && node) this.selectLayer(node); };
      tree.onNodeUpdated = () => { if (!this.loading) this.validateLayers(); };
      this.up = sfIcon(this,'icons/arrow-up','Move the selected layer up. Earlier catalogs take priority for duplicate objects.',()=>this.moveLayer(-1));
      this.down = sfIcon(this,'icons/arrow-down','Move the selected layer down. Later markers draw over earlier ones.',()=>this.moveLayer(1));
      this.count = sfLabel(this,'');
      const left = new VerticalSizer;
      left.scaledSpacing = 6;
      left.add(tree,100);
      left.add(sfRow(this.up,this.down,null,this.count));

      const marks = this.marks = box('Lines and markers',true);
      this.lineColor = new TransparentColorControl(marks,0xffffffff,'Line and marker color');
      row(marks,'Color',[this.lineColor,100]);
      this.widthSpin = spin(marks,20,'Base line width in pixels.');
      this.densityLabel = sfLabel(marks,'Density');
      this.density = spin(marks,20,'Higher values increase the density of grid markings.');
      row(marks,'Line width',this.widthSpin,sfLabel(marks,'px'),null,this.densityLabel,this.density);

      const labels = this.labels = box('Labels',true);
      this.labelColor = new TransparentColorControl(labels,0xffffffff,'Label color');
      row(labels,'Color',[this.labelColor,100]);
      this.sizeSpin = spin(labels,400,'Base label size in pixels. Disable automatic scaling for a fixed size.');
      this.bold = check(labels,'Bold');
      this.italic = check(labels,'Italic');
      row(labels,'Font size',this.sizeSpin,sfLabel(labels,'px'),null,this.bold,this.italic);
      this.field = new ComboBox(labels);
      row(labels,'Content',[this.field,100]);

      const general = box('All layers');
      this.autoScale = check(general,'Scale text and lines with image size','Increase sizes for larger final frames. Turn off to use the displayed pixel values.');
      this.dropShadow = check(general,'Drop shadow','Improve contrast on bright backgrounds.');
      this.leaderLines = check(general,'Leader lines','Connect displaced labels to their objects in crowded areas.');
      this.outside = check(general,'Place catalog labels outside ellipses','Allow room for the full major axis of each object when placing its labels.');
      general.sizer.add(this.autoScale);
      general.sizer.add(this.outside);
      general.sizer.add(sfRow(this.dropShadow,null,this.leaderLines,null));
      for (const key of ['autoScale','dropShadow','leaderLines','outside'])
         this[key].onCheck = b => { if (!this.loading) this.settings[key] = b; };
      marks.onCheck = b => this.change('showMarkers',b);
      labels.onCheck = b => this.change('showLabels',b);
      this.lineColor.onColorChanged = rgba => this.change('lineColor',rgba>>>0);
      this.labelColor.onColorChanged = rgba => this.change('labelColor',rgba>>>0);
      this.widthSpin.onValueUpdated = n => this.change('lineWidth',n);
      this.sizeSpin.onValueUpdated = n => this.change('labelSize',n);
      this.density.onValueUpdated = n => this.change('density',n);
      this.bold.onCheck = b => this.change('labelBold',b);
      this.italic.onCheck = b => this.change('labelItalic',b);
      this.field.onItemSelected = n => {
         if (this.loading || n<0) return;
         if (this.active.layer.id==='figures') this.change('nameStyle',n);
         else this.change('field',n>0 ? this.field.itemText(n) : '');
      };
      const right = new VerticalSizer;
      right.scaledSpacing = 8;
      right.add(marks); right.add(labels); right.add(general); right.addStretch();
      this.reset = sfIcon(this,'process-interface/reset','Restore all annotation defaults in this dialog.',()=>{
         this.settings = sfAnnotationSettings(); this.populate();
      });
      this.sizer.add(sfLabel(this,'Check layers to include them. Select a row to edit its appearance.'));
      const body = sfRow([left,100],right);
      body.scaledSpacing = 12;
      this.sizer.add(body,100);
   }
   populate(index=0) {
      this.loading = true;
      this.tree.clear();
      for (const s of this.settings.layers) {
         const node = new TreeBoxNode(this.tree);
         node.layer = s;
         node.checkable = true; node.checked = s.enabled;
         node.setText(0,SF_LAYERS[s.id].name);
         node.setToolTip(0,sfNewLayer(s.id).layerDescription);
         this.refreshRow(node);
      }
      for (let i=0;i<3;++i) this.tree.adjustColumnWidthToContents(i);
      for (const key of ['autoScale','dropShadow','leaderLines','outside']) this[key].checked = this.settings[key];
      const node = this.tree.child(index);
      this.tree.currentNode = node;
      this.loading = false;
      this.selectLayer(node);
      this.validateLayers();
   }
   refreshRow(node) {
      const s = node.layer;
      const swatch = (column,shown,color) => {
         const size = this.logicalPixelsToPhysical(13), b = new Bitmap(size,size);
         b.fill(shown ? color : 0);
         if (shown) {
            const g = new Graphics(b);
            try { g.strokeRect(0,0,size-1,size-1,new Pen(0xff747474)); }
            finally { g.end(); }
         }
         node.setIcon(column,b);
         node.setToolTip(column,shown ? '#'+color.toString(16).padStart(8,'0').toUpperCase()+' (ARGB)' : 'Hidden');
      };
      swatch(1,s.showMarkers,s.lineColor);
      swatch(2,s.showLabels,s.labelColor);
      node.setText(2,s.showLabels ? s.labelSize+' px' : '');
   }
   selectLayer(node) {
      this.loading = true;
      try {
         const s = node.layer, name = SF_LAYERS[s.id].name, layer = sfNewLayer(s.id);
         this.active = node;
         this.up.enabled = s!==this.settings.layers[0];
         this.down.enabled = s!==this.settings.layers[this.settings.layers.length-1];
         this.marks.title = name+(layer.catalog ? '  ·  Markers' : '  ·  Lines');
         this.marks.checked = s.showMarkers;
         this.labels.enabled = s.id!=='borders'; this.labels.checked = s.showLabels;
         for (const key of ['lineColor','labelColor']) {
            const c = this[key];
            c.color = c.color_ComboBox.currentColor = s[key];
            c.transparency_SpinBox.value = Color.alpha(s[key]);
         }
         this.widthSpin.value = s.lineWidth;
         this.density.visible = this.densityLabel.visible = layer instanceof GridLayerBase;
         this.density.value = s.density;
         this.sizeSpin.value = s.labelSize;
         this.bold.checked = s.labelBold; this.italic.checked = s.labelItalic;
         this.field.clear();
         if (s.id==='figures') {
            for (const style of SF_CONSTELLATION_LABELS) this.field.addItem(style);
            this.field.enabled = sfCanAbbreviate(layer);
            this.field.currentItem = s.nameStyle;
            this.field.toolTip = this.field.enabled ? 'Show full constellation names or official three-letter IAU abbreviations.' :
               'Abbreviations require PixInsight 1.9.6 build 1727 or later.';
         } else {
            this.field.addItem(layer.catalog ? 'Default labels' : s.id==='borders' ? 'No labels' : 'Coordinates');
            this.field.enabled = !!layer.catalog;
            this.field.toolTip = layer.catalog ? 'Use the default labels or select one catalog field. Some objects have no value for a given field.' : '';
            if (layer.catalog)
               for (const field of layer.catalog.fields) this.field.addItem(field);
            this.field.currentItem = s.field ? layer.catalog.fields.indexOf(s.field)+1 : 0;
         }
      } finally { this.loading = false; }
   }
   change(key,value) {
      if (this.loading) return;
      this.active.layer[key] = value;
      this.refreshRow(this.active);
      this.validateLayers();
   }
   moveLayer(step) {
      this.validateLayers();
      const list = this.settings.layers, from = list.indexOf(this.active.layer), to = from+step;
      if (from<0 || to<0 || to>=list.length) return;
      list.splice(to,0,list.splice(from,1)[0]);
      this.populate(to);
   }
   validateLayers() {
      for (let i=0;i<this.tree.numberOfChildren;++i) {
         const node = this.tree.child(i);
         node.layer.enabled = node.checked;
      }
      const n = this.settings.layers.filter(sfVisibleLayer).length;
      this.count.text = n+' visible';
      this.apply.enabled = n>0;
      this.note.text = n ? 'Opacity ranges from 0 (transparent) to 255 (opaque).' : 'Enable at least one layer with visible lines or labels.';
      return n>0;
   }
}

function sfFolder(source) {
   return source.filePath ? File.extractDrive(source.filePath)+File.extractDirectory(source.filePath) : '';
}

// Keep the destination and file choices local until Save.
class SkyframeSaveDialog extends Dialog {
   constructor(owner) {
      super();
      const options = owner.options();
      this.windowTitle = SF_TITLE+'  ·  Save JPEG';
      const stem = sfStem(options.object,options.year);
      this.folder = new Edit(this);
      this.folder.setScaledMinWidth(400);
      this.folder.text = options.folder;
      this.folder.toolTip = 'Choose an existing folder outside the PixInsight installation. On Windows, mountvol.exe /L checks the output volume.';
      this.browse = sfIcon(this,'icons/folder-open','Choose the JPEG folder.',()=>{
         const d = new GetDirectoryDialog;
         d.caption = 'Choose JPEG folder';
         d.initialPath = this.folder.text;
         if (d.execute()) this.folder.text = d.directoryPath;
      });
      const filename = suffix => {
         const name = new Edit(this);
         name.readOnly = true;
         name.text = name.toolTip = stem+suffix;
         name.cursorPosition = 0;
         return name;
      };
      this.filename = filename('.jpg');
      this.annotatedName = filename('_annotated.jpg');
      this.saveAnnotated = new CheckBox(this);
      this.saveAnnotated.text = 'Save annotated JPEG';
      this.saveAnnotated.toolTip = 'Both JPEGs share the same dimensions. If either reaches the limit, both views and JPEGs are resized together.';
      this.saveAnnotated.checked = options.annotate && options.saveAnnotated;
      this.saveAnnotated.visible = options.annotate;
      this.annotatedName.visible = this.saveAnnotated.checked;
      this.saveAnnotated.onCheck = enabled => {
         this.annotatedName.visible = enabled;
         this.adjustToContents();
      };
      this.openViews = new CheckBox(this);
      this.openViews.text = 'Open matching views in PixInsight';
      this.openViews.checked = options.openViews!==false;
      this.openViews.toolTip = 'Clear to save only the selected JPEGs. No new views will remain open.';
      this.instance = sfInstanceButton(this,
         'New Instance. Drag to the workspace to keep this folder, JPEG selection and view choice without exporting.',
         ()=>owner.storeInstance(this.choices()));
      this.save = sfIcon(this,'process-interface/execute','Save the selected JPEGs and open matching views if requested.',()=>{
         if (!File.isAbsolutePath(this.folder.text.trim()) || !File.directoryExists(this.folder.text.trim())) {
            new MessageBox('Choose an existing JPEG folder with a full path.',SF_TITLE,StdIcon.Error,StdButton.Ok).execute();
            this.folder.hasFocus = true;
            return;
         }
         this.ok();
      });
      this.dismiss = sfIcon(this,'process-interface/cancel','Return without changing the save settings.',()=>this.cancel());
      this.sizer = new VerticalSizer;
      this.sizer.scaledMargin = 12;
      this.sizer.scaledSpacing = 6;
      this.sizer.add(sfLabel(this,'JPEG folder'));
      this.sizer.add(sfRow([this.folder,100],this.browse));
      this.sizer.addScaledSpacing(4);
      this.sizer.add(sfLabel(this,'Clean JPEG'));
      this.sizer.add(this.filename);
      this.sizer.add(this.saveAnnotated);
      this.sizer.add(this.annotatedName);
      this.sizer.addScaledSpacing(4);
      this.sizer.add(this.openViews);
      this.sizer.addScaledSpacing(4);
      this.sizer.add(sfRow(this.instance,sfLabel(this,'Limit per JPEG  ·  '+options.mb.toFixed(2)+' MB'),null,this.save,this.dismiss));
      this.adjustToContents();
   }
   choices() {
      return {folder:this.folder.text.trim(),saveAnnotated:this.saveAnnotated.checked,openViews:this.openViews.checked};
   }
}

function sfHelp() {
   const dir = File.extractDrive(SF_FILE)+File.extractDirectory(SF_FILE);
   const page = '/doc/scripts/SkyframeExport/SkyframeExport.html';
   for (const root of [dir,dir+'/../../..']) {
      const file = File.fullPath(root+page);
      if (File.exists(file)) { Dialog.openBrowser(file,SF_TITLE); return; }
   }
   if (!Dialog.browseScriptDocumentation('SkyframeExport'))
      throw Error('Cannot find SkyframeExport.html. Keep the compiled help with the script.');
}
function sfLayout(f,W,H,margin,focus=null) {
   const {c,s} = sfAxes(f.angle);
   const fit = Math.min(100,(W-2*margin)/(c*f.W+s*f.H), (H-2*margin)/(s*f.W+c*f.H));
   const scale = focus ? focus.scale : fit;
   const x = focus ? focus.x : f.W/2, y = focus ? focus.y : f.H/2;
   const p = sfRotate((f.x-x)*(f.mirror ? -1 : 1),f.y-y,f.angle);
   const cx = W/2+scale*p.x, cy = H/2+scale*p.y;
   return {fit,scale,cx,cy,
           x0:cx-scale*f.w/2, y0:cy-scale*f.h/2, x1:cx+scale*f.w/2, y1:cy+scale*f.h/2};
}
function sfHit(r,x,y,gap) {
   const near = x>=r.x0-gap && x<=r.x1+gap && y>=r.y0-gap && y<=r.y1+gap;
   const dx = Math.min(gap,(r.x1-r.x0)/3), dy = Math.min(gap,(r.y1-r.y0)/3);
   const u = Math.abs(x-r.x0)<dx ? -1 : Math.abs(x-r.x1)<dx ? 1 : 0;
   const v = Math.abs(y-r.y0)<dy ? -1 : Math.abs(y-r.y1)<dy ? 1 : 0;
   if (near && (u || v)) return {u,v,mode:'size',cursor:u && v ?
      (u===v ? StdCursor.BackwardDiagonalSize : StdCursor.ForwardDiagonalSize) :
      u ? StdCursor.HorizontalSize : StdCursor.VerticalSize};
   if (x>=r.x0 && x<=r.x1 && y>=r.y0 && y<=r.y1) return {mode:'move',cursor:StdCursor.OpenHand};
   return {mode:'rotate',cursor:StdCursor.Cross};
}
function sfDrag(d,x,y) {
   const start = d.start, f = {...start}, r = d.layout;
   const dx = (x-d.x)/r.scale, dy = (y-d.y)/r.scale;
   if (d.mode === 'move') {
      const p = sfOffset(start,dx,dy);
      sfFit(f,f.w,f.h,p.x,p.y);
   } else if (d.mode === 'rotate') {
      const delta = Math.atan2(y-r.cy,x-r.cx)-Math.atan2(d.y-r.cy,d.x-r.cx);
      f.angle = sfAngle(sfAngle(start.angle+delta/SF_RAD));
      sfFit(f,start.w,start.h);
   } else {
      const w = Math.max(1,Math.round(start.w+d.u*dx)), h = Math.max(1,Math.round(start.h+d.v*dy));
      if (f.ratio) sfSize(f,w,h,d.u && (!d.v || Math.abs(dx)>=Math.abs(dy)*f.ratio));
      else if (d.u && d.v) sfFit(f,w,h);
      else sfSize(f,w,h,d.u);
      const p = sfOffset(start,d.u*(f.w-start.w)/2,d.v*(f.h-start.h)/2);
      sfFit(f,f.w,f.h,p.x,p.y);
   }
   return f;
}

// Framing and tracing share a viewport in source coordinates, independent
// of the crop. Both use its rotation and parity. Output pixels are already
// oriented, so they use the same navigation with an identity transform.
function sfInspectPoint(v,dx,dy) {
   const p = sfRotate(dx/v.scale,dy/v.scale,-v.angle);
   return {x:v.x+(v.mirror ? -p.x : p.x),y:v.y+p.y};
}

class SkyframeCanvas extends Control {
   constructor(parent) {
      super(parent);
      this.setScaledMinSize(320,270);
      this.mouseTracking = true;
      this.clean = false; this.grid = true;
      this.drag = null;
      this.bitmap = null;
      this.output = null;
      this.showComparison = false;
      this.labelDrag = null;
      this.split = this.dragDivider = false;
      this.divider = .5;
      this.tracing = false;
      this.line = null;
      this.focusPoint = this.pan = this.tile = null;
      this.onPaint = () => {
         const g = new Graphics(this);
         try { this.paintFrame(g); } finally { g.end(); }
      };
      this.onResize = () => { this.line = this.pan = this.drag = this.labelDrag = null; this.dragDivider = false; this.update(); };
      this.onMousePress = (x,y,button,buttons,modifiers) => {
         if (!this.frame) return;
         const panKey = modifiers & (KeyModifier.Shift | KeyModifier.SpaceBar);
         if (button===MouseButton.Middle || button===MouseButton.Right || (button===MouseButton.Left && panKey)) {
            this.startPan(x,y,button);
            return true;
         }
         if (this.tracing || this.output) {
            if (button===MouseButton.Left && this.overDivider(x,y)) {
               this.dragDivider = true;
               this.cursor = new Cursor(StdCursor.HorizontalSize);
               return true;
            }
            if (button===MouseButton.Left) {
               const label = this.labelAt(x,y);
               if (label) {
                  if (modifiers & KeyModifier.Control) {
                     if (label.moved) this.moveLabel(label,null);
                  } else {
                     this.labelDrag = {label,x,y,view:this.inspection()};
                     this.cursor = new Cursor(StdCursor.ClosedHand);
                  }
                  return true;
               }
            }
            if (button===MouseButton.Left && this.output) this.startPan(x,y,button);
            else if (button===MouseButton.Left && this.onImage(x,y))
               this.line = {x,y,endX:x,endY:y};
            return true;
         }
         if (button!==MouseButton.Left) return;
         const layout = this.layoutForFrame();
         this.drag = {...sfHit(layout,x,y,8*this.displayPixelRatio),x,y,layout,start:{...this.frame}};
      };
      this.onMouseMove = (x,y,buttons) => {
         if (!this.frame) return;
         if (this.pan) {
            const d = this.pan;
            this.positionView(d.view,sfInspectPoint(d.view,d.x-x,d.y-y),d.view.scale);
            return true;
         }
         if (this.tracing || this.output) {
            if (this.labelDrag) {
               if (buttons & MouseButton.Left) this.dragLabel(x,y);
               else { this.labelDrag = null; this.update(); }
            } else if (this.dragDivider) {
               const r = this.splitBounds();
               this.divider = sfClamp((x-r.left)/Math.max(1,r.right-r.left),.02,.98);
               this.update();
            } else if (this.line) {
               this.line.endX = x; this.line.endY = y; this.update();
               this.traceReadout(x-this.line.x,y-this.line.y,this.inspection().scale);
            } else if (this.output) {
               const cursor = this.overDivider(x,y) ? StdCursor.HorizontalSize :
                  this.labelAt(x,y) ? StdCursor.PointingHand : StdCursor.OpenHand;
               if (cursor!==this.lastCursor) { this.cursor = new Cursor(cursor); this.lastCursor = cursor; }
            }
            return true;
         }
         if (this.drag && (buttons & MouseButton.Left)) {
            this.changed(sfDrag(this.drag,x,y));
            return;
         }
         this.drag = null;
         const cur = sfHit(this.layoutForFrame(),x,y,8*this.displayPixelRatio).cursor;
         if (cur !== this.lastCursor) { this.cursor = new Cursor(cur); this.lastCursor = cur; }
      };
      this.onMouseRelease = (x,y,button) => {
         this.drag = null;
         this.lastCursor = null;
         if (this.labelDrag && button===MouseButton.Left) {
            const d = this.labelDrag;
            this.dragLabel(x,y);
            this.labelDrag = null;
            this.cursor = new Cursor(StdCursor.OpenHand);
            this.update();
            if (d.target) this.moveLabel(d.label,d.target);
            return true;
         }
         if (this.dragDivider && button===MouseButton.Left) {
            this.dragDivider = false;
            return true;
         }
         if (this.pan && this.pan.button===button) {
            this.pan = null;
            this.cursor = new Cursor(this.output ? StdCursor.OpenHand : this.tracing ? StdCursor.Cross :
               sfHit(this.layoutForFrame(),x,y,8*this.displayPixelRatio).cursor);
            return true;
         }
         if (!this.line || button!==MouseButton.Left) return;
         const dx = x-this.line.x, dy = y-this.line.y;
         this.line = null; this.update();
         if (this.onImage(x,y) && Math.hypot(dx,dy)>=12*this.displayPixelRatio)
            this.traced(Math.atan2(dy,dx)/SF_RAD);
         else this.traceReadout(0,0,1);
         return true;
      };
      this.onMouseDoubleClick = (x,y) => {
         if (!this.frame) return;
         if (this.overDivider(x,y)) {
            this.dragDivider = false; this.divider = .5; this.update();
            return true;
         }
         if (this.output || this.tracing) {
            if (this.focusPoint) this.resetZoom();
            else this.zoomAt(1,x,y,true);
            return true;
         }
         const r = this.layoutForFrame(), f = {...this.frame};
         const p = sfOffset(f,(x-r.cx)/r.scale,(y-r.cy)/r.scale);
         sfFit(f,f.w,f.h,p.x,p.y);
         this.changed(f);
      };
      this.onMouseWheel = (x,y,dy,buttons,modifiers) => {
         if (!this.frame || !dy) return;
         if (this.drag || this.line || this.pan || this.dragDivider || this.labelDrag) return true;
         if (!this.output && !this.tracing && (modifiers & KeyModifier.Control)) {
            const f = {...this.frame}, k = dy>0 ? .95 : 1/.95;
            const w = Math.max(1,Math.round(f.w*k)), h = Math.max(1,Math.round(f.h*k));
            sfFit(f,w,f.ratio ? Math.max(1,Math.round(w/f.ratio)) : h);
            this.changed(f);
         } else this.stepZoom(dy,x,y);
         return true;
      };
   }
   startPan(x,y,button) {
      this.line = this.drag = this.labelDrag = null;
      this.dragDivider = false;
      this.pan = {x,y,button,view:this.inspection()};
      this.cursor = new Cursor(StdCursor.ClosedHand);
   }
   get comparison() { return this.output && this.output.cleanBitmap; }
   labelAt(x,y) {
      const labels = this.output?.labels;
      if (!labels?.length || (this.split ? x<this.splitBounds().x : this.showComparison)) return null;
      const v = this.inspection();
      const p = sfInspectPoint(v,x-this.width/2,y-this.height/2);
      const pad = 3*this.displayPixelRatio/v.scale;
      let closest = null, distance = Infinity;
      for (const l of labels) {
         const dx = Math.max(0,l.x0*v.w-p.x,p.x-l.x1*v.w);
         const dy = Math.max(0,l.y0*v.h-p.y,p.y-l.y1*v.h);
         if (dx<=pad && dy<=pad && dx+dy<distance) {
            closest = l; distance = dx+dy;
            if (!distance) break;
         }
      }
      return closest;
   }
   dragLabel(x,y) {
      const d = this.labelDrag, v = d.view, l = d.label;
      const rx = (l.x1-l.x0)/2, ry = (l.y1-l.y0)/2;
      d.target = Math.hypot(x-d.x,y-d.y)<3*this.displayPixelRatio ? null : {
         x:sfClamp(l.x0+rx+(x-d.x)/(v.w*v.scale),rx,1-rx),
         y:sfClamp(l.y0+ry+(y-d.y)/(v.h*v.scale),ry,1-ry)
      };
      this.update();
   }
   paintLabelDrag(g) {
      const {view:v,label:l,target:t} = this.labelDrag;
      const X = x=>this.width/2+(x*v.w-v.x)*v.scale, Y = y=>this.height/2+(y*v.h-v.y)*v.scale;
      const x = X(t.x), y = Y(t.y), dp = this.displayPixelRatio;
      const rx = (l.x1-l.x0)*v.w*v.scale/2, ry = (l.y1-l.y0)*v.h*v.scale/2;
      g.pen = new Pen(0xff83edff,dp);
      g.drawLine(X(l.cx),Y(l.cy),x,y);
      g.fillRect(x-rx,y-ry,x+rx,y+ry,new Brush(0xda13242a));
      g.strokeRect(x-rx,y-ry,x+rx,y+ry);
      g.font = this.font;
      g.drawText(x-this.font.width(l.text)/2,y+this.font.ascent/2,l.text);
   }
   clearComparison() {
      this.labelDrag = null;
      this.showComparison = false;
      this.split = this.dragDivider = false;
   }
   inspection() {
      const p = this.output, f = this.frame, point = this.focusPoint;
      const w = p ? p.width : f.W, h = p ? p.height : f.H;
      const fit = p ? Math.min(100,this.width/w,this.height/h) : this.layoutForFrame().fit;
      return {w,h,fit,scale:point ? point.scale : fit,x:point ? point.x : w/2,y:point ? point.y : h/2,
              angle:p ? 0 : f.angle,mirror:!p && f.mirror};
   }
   resetZoom(point=null) {
      this.focusPoint = point;
      this.pan = this.line = this.drag = this.labelDrag = null;
      this.dragDivider = false;
      if (this.tile && !this.output && !point) {
         this.tile.bitmap.clear();
         this.tile = null;
      }
      this.lastCursor = null;
      this.cursor = new Cursor(this.tracing ? StdCursor.Cross : this.output ? StdCursor.OpenHand : StdCursor.Arrow);
      this.zoomChanged(point ? point.scale : 0);
      this.update();
   }
   positionView(v,p,scale) {
      this.focusPoint = {x:sfClamp(p.x,0,v.w),y:sfClamp(p.y,0,v.h),scale};
      this.zoomChanged(scale);
      this.update();
   }
   zoomAt(scale,x,y,center=false) {
      const v = this.inspection();
      this.pan = this.line = null;
      if (x===undefined) {
         // From Fit, the toolbar zooms to the crop even if it is off center.
         this.positionView(v,!this.focusPoint && !this.output && !this.tracing ? this.frame : v,scale);
      } else {
         const k = center ? 1 : 1-v.scale/scale;
         this.positionView(v,sfInspectPoint(v,k*(x-this.width/2),k*(y-this.height/2)),scale);
      }
   }
   stepZoom(direction,x,y) {
      const v = this.inspection(), level = Math.log2(v.scale);
      const next = direction>0 ? Math.floor(level)+1 : Math.ceil(level)-1;
      const scale = Math.min(100,Math.pow(2,next));
      if (direction<0 && v.fit<=1 && scale<=v.fit) this.resetZoom();
      else if (direction<0 && v.fit>1 && scale<1) this.zoomAt(1,x,y);
      else if (direction<0 || scale>v.scale) this.zoomAt(scale,x,y);
   }
   onImage(x,y) {
      const v = this.inspection(), p = sfInspectPoint(v,x-this.width/2,y-this.height/2);
      return p.x>=0 && p.x<v.w && p.y>=0 && p.y<v.h;
   }
   layoutForFrame() {
      return sfLayout(this.frame,this.width,this.height,16*this.displayPixelRatio,this.focusPoint);
   }
   splitBounds() {
      // Anchor the divider to the visible portion, even for narrow crops.
      const v = this.inspection();
      const left = Math.max(0,this.width/2-v.x*v.scale);
      const right = Math.min(this.width,this.width/2+(v.w-v.x)*v.scale);
      const top = Math.max(0,this.height/2-v.y*v.scale);
      const bottom = Math.min(this.height,this.height/2+(v.h-v.y)*v.scale);
      return {left,right,top,bottom,x:Math.round(left+this.divider*(right-left))};
   }
   overDivider(x,y) {
      if (!this.split) return false;
      const r = this.splitBounds();
      return y>=r.top && y<=r.bottom && Math.abs(x-r.x)<=8*this.displayPixelRatio;
   }
   paintSplit(g,v) {
      const r = this.splitBounds(), dp = this.displayPixelRatio;
      const pair = this.output;
      const clean = pair.cleanBitmap, marked = pair.bitmap;
      const draw = (bmp,left,right) => {
         g.pushState();
         try {
            g.clipRect = new Rect(left,0,right,this.height);
            g.clipping = true;
            g.smoothInterpolation = v.scale<1;
            g.translateTransformation(this.width/2,this.height/2);
            g.scaleTransformation(v.scale,v.scale);
            g.translateTransformation(-v.x,-v.y);
            g.drawBitmap(0,0,bmp);
         } finally { g.popState(); }
      };
      draw(clean,0,r.x);
      draw(marked,r.x,this.width);
      const y = Math.round((r.top+r.bottom)/2);
      g.antialiasing = true;
      for (const pen of [new Pen(0xd0101721,3*dp),new Pen(0xfffafafa,dp)]) {
         g.pen = pen;
         g.drawLine(r.x,r.top,r.x,r.bottom);
         if (r.bottom-r.top>16*dp)
            for (const side of [-1,1]) for (const dy of [-1,1])
               g.drawLine(r.x+side*7*dp,y,r.x+side*3*dp,y+dy*4*dp);
      }
   }
   paintInspection(g) {
      const v = this.inspection();
      if (this.split) return this.paintSplit(g,v);
      let bmp = this.output ? (this.showComparison ? this.comparison : this.output.bitmap) : this.bitmap;
      let x = 0, y = 0, w = v.w, h = v.h;
      // The framing bitmap can be reduced. Fetch the visible source region
      // again at the required resolution, with a margin for short pans.
      if (!this.output && bmp.width<v.w && v.scale>bmp.width/v.w) {
         const {c,s} = sfAxes(v.angle), z = Math.max(1,Math.floor(1/v.scale));
         const dx = (c*this.width+s*this.height)/(2*v.scale);
         const dy = (s*this.width+c*this.height)/(2*v.scale);
         const a = Math.max(0,Math.floor(v.x-dx)), b = Math.max(0,Math.floor(v.y-dy));
         const u = Math.min(v.w,Math.ceil(v.x+dx)), t = Math.min(v.h,Math.ceil(v.y+dy));
         const old = this.tile, pad = 128*z;
         if (!old || old.z!==z || a<old.x0 || b<old.y0 || u>old.x1 || t>old.y1) {
            const x0 = Math.max(0,a-pad), y0 = Math.max(0,b-pad);
            const x1 = Math.min(v.w,u+pad), y1 = Math.min(v.h,t+pad);
            const bitmap = sfBitmap(this.source,new Rect(x0,y0,x1,y1),z);
            if (old) old.bitmap.clear();
            this.tile = {x0,y0,x1,y1,z,bitmap};
         }
         bmp = this.tile.bitmap;
         x = this.tile.x0; y = this.tile.y0;
         w = this.tile.x1-x; h = this.tile.y1-y;
      }
      g.pushState();
      g.smoothInterpolation = v.scale<1;
      g.translateTransformation(this.width/2,this.height/2);
      g.rotateTransformation(-v.angle*SF_RAD);
      g.scaleTransformation((v.mirror ? -1 : 1)*v.scale,v.scale);
      g.translateTransformation(x-v.x,y-v.y);
      g.scaleTransformation(w/bmp.width,h/bmp.height);
      g.drawBitmap(0,0,bmp);
      g.popState();
      if (this.line) {
         const l = this.line;
         g.pen = new Pen(0xffffcc61,this.displayPixelRatio);
         g.drawLine(l.x,l.y,l.endX,l.endY);
         const r = 3*this.displayPixelRatio;
         for (const [px,py] of [[l.x,l.y],[l.endX,l.endY]])
            g.drawEllipse(px-r,py-r,px+r,py+r);
      }
   }
   paintFrame(g) {
      const W = this.width, H = this.height, dp = this.displayPixelRatio;
      const bg = new Brush(0xff141619);
      g.fillRect(0,0,W,H,bg);
      if (!this.frame) return;
      this.paintInspection(g);
      if (this.output || this.tracing) {
         if (this.labelDrag?.target) this.paintLabelDrag(g);
         return;
      }
      const r = this.layoutForFrame();
      const {x0,y0,x1,y1} = r;
      // At high zoom any edge, or the whole crop, may be off screen.
      const left = sfClamp(x0,0,W), right = sfClamp(x1,0,W);
      const top = sfClamp(y0,0,H), bottom = sfClamp(y1,0,H);
      const shade = new Brush(0x9c080b10);
      if (top>0) g.fillRect(0,0,W,top,shade);
      if (bottom<H) g.fillRect(0,bottom,W,H,shade);
      if (bottom>top && left>0) g.fillRect(0,top,left,bottom,shade);
      if (bottom>top && right<W) g.fillRect(right,top,W,bottom,shade);
      if (this.grid && right>left && bottom>top) {
         g.pen = new Pen(0x70ffffff,dp);
         for (const t of [1/3,2/3]) {
            const x = x0+(x1-x0)*t, y = y0+(y1-y0)*t;
            if (x>=0 && x<=W) g.drawLine(x,top,x,bottom);
            if (y>=0 && y<=H) g.drawLine(left,y,right,y);
         }
      }
      g.pen = new Pen(0xff7be5ec,1.3*dp);
      if (bottom>top) for (const x of [x0,x1]) if (x>=0 && x<=W) g.drawLine(x,top,x,bottom);
      if (right>left) for (const y of [y0,y1]) if (y>=0 && y<=H) g.drawLine(left,y,right,y);
      const size = 3.5*dp, box = new Brush(0xffd5fcff), edge = new Pen(0xff15333b,dp);
      for (const x of [x0,r.cx,x1]) for (const y of [y0,r.cy,y1]) {
         if ((x===r.cx && y===r.cy) || x < -size || y < -size || x>W+size || y>H+size) continue;
         g.fillRect(x-size,y-size,x+size,y+size,box);
         g.strokeRect(x-size,y-size,x+size,y+size,edge);
      }
   }
}

function sfDegrees(angle) {
   return Math.abs(angle).toFixed(2)+'°'+(Math.abs(angle)<.005 ? '' : angle>0 ? ' CW' : ' CCW');
}
function sfDetails(p,f) {
   const w = p.width, h = p.height;
   let a=w, b=h;
   while (b) { const r=a%b; a=b; b=r; }
   const shape = w===h ? 'Square' : w>h ? 'Landscape' : 'Portrait';
   const scale = 100*Math.max(w,h)/Math.max(f.w,f.h);
   const north = p.sky && (p.sky.mirror ? p.sky.angle : -p.sky.angle);
   // Decimal MB with byte precision never rounds a JPEG up to the limit.
   const size = bytes => (bytes/1000000).toFixed(6).replace(/0{1,3}$/,'')+' MB';
   const rows = [
      ['Width',w+' px','Shared width of all views and JPEGs.'],
      ['Height',h+' px','Shared height of all views and JPEGs.'], ['Orientation',shape],
      ['Aspect ratio',(w/a)+':'+(h/a)+'  ('+(w/h).toFixed(4)+')'],
      ['Rotation',sfDegrees(f.angle)+(f.mirror ? ' after flip' : '')],
      ['North',!p.sky ? 'Indeterminate' : Math.abs(north)<.005 ? 'Up' : sfDegrees(north),'Measured from the top of the output at its center.'],
      ['East',!p.sky ? 'Indeterminate' : Math.abs(Math.abs(p.sky.east)-90)<.005 ?
         (p.sky.east<0 ? 'Left' : 'Right') : sfDegrees(p.sky.east),'Measured from the top of the output at its center.'],
      ['Crop',f.w+' × '+f.h+' px'],
      ['Scale',scale===100 ? '100% (unchanged)' : scale.toFixed(2)+'% of crop','Final long side as a percentage of the cropped long side.'],
      ['View pixels',size(p.pixelBytes),p.pixelBytes+' uncompressed pixel bytes in the clean view.'],
      [p.annotatedFile ? 'Clean JPEG' : 'JPEG',size(p.bytes),p.bytes+' bytes in the clean JPEG.']
   ];
   const aFile = p.annotatedFile;
   if (aFile) rows.push(['Annotated JPEG',size(aFile.bytes),aFile.bytes+' bytes in the annotated JPEG.']);
   if (p.annotated) rows.push(['Plate solutions','Both verified','Checked 81 sky positions on each final view.']);
   return rows;
}

// A dialog child, independent of the canvas and of all export bitmaps.
class SkyframeActivity extends Control {
   constructor(dialog) {
      super(dialog);
      this.setScaledFixedSize(56,56);
      this.hide();
      this.timer = new Timer(.1,true,this);
      this.timer.onTimeout = () => {
         if (!this.started || Date.now()-this.started<1000) return;
         const area = dialog.canvas.visible ? dialog.canvas : dialog.solveHint;
         const yOffset = area===dialog.solveHint ? this.height : 0;
         this.move(Math.round(area.position.x+(area.width-this.width)/2),
                   Math.round(area.position.y+(area.height-this.height)/2)-yOffset);
         if (!this.visible) this.show();
         this.update();
      };
      this.onPaint = () => {
         const g = new Graphics(this);
         try {
            const r = this.width/2, step = Math.floor((Date.now()-this.started)/100);
            g.antialiasing = true;
            g.fillCircle(r,r,r-1,new Brush(0xca121c29));
            for (let i=0;i<12;++i) {
               const a = (step+i)*Math.PI/6;
               g.fillCircle(r+r*.63*Math.cos(a),r+r*.63*Math.sin(a),r*.12,
                  new Brush(((46+19*i)<<24)|0x8ddcff));
            }
         } finally { g.end(); }
      };
   }
   start() {
      this.started = Date.now();
      this.timer.start();
   }
   stop() {
      this.started = 0;
      this.timer.stop();
      this.hide();
   }
}

class SkyframeDialog extends Dialog {
   constructor(source,saved=null) {
      super();
      this.windowTitle = SF_TITLE+'  '+SF_VERSION;
      this.userResizable = this.userMaximizable = true;
      this.source = this.ref = this.frameState = null;
      this.running = this.stopping = false;
      this.sourceList = new ViewList(this);
      this.sourceList.getMainViews();
      // Measure once, before any private working images exist. Reserve room
      // for the icon and arrow, and keep the header within the screen.
      const font = this.sourceList.font;
      let widest = font.width(source.mainView.id);
      for (const window of ImageWindow.openWindows)
         widest = Math.max(widest,font.width(window.mainView.id));
      this.sourceList.setFixedWidth(sfClamp(widest+this.logicalPixelsToPhysical(66),
         this.logicalPixelsToPhysical(76),this.availableScreenRect.width-this.logicalPixelsToPhysical(460)));
      this.showSourceName(source.mainView);
      this.sourceList.onViewSelected = view => this.selectSource(view);
      this.pending = null;
      this.solveButton = sfIcon(this,'icons/find','Solve the selected image on a private copy with BlindSolver.',()=>{
         const p = this.pending;
         if (p && !p.view.isNull && this.sourceList.currentView.id===p.view.id)
            this.selectSource(p.view,p.saved,true);
      });
      this.solveButton.hide();
      this.canvas = new SkyframeCanvas(this);
      this.canvas.changed = next => { this.frameState = next; this.sync(); };
      this.canvas.moveLabel = (label,target) => {
         if (this.running || this.pending || !this.preview?.labels?.includes(label)) return;
         const moves = this.annotationSettings.moves.filter(m=>m.key!==label.key && m.key!==label.legacyKey);
         if (target) moves.push({key:label.key,dx:target.x-label.cx,dy:target.y-label.cy});
         this.toggleAnnotation(true,{...this.annotationSettings,moves});
      };
      // Only the preview canvas handles Space. Edits and other controls
      // retain their native keyboard behavior when they have focus.
      let spaceDown = false;
      this.canvas.onKeyPress = (key,modifiers) => {
         if (!this.preview?.annotated || this.pending || this.running || key!==KeyCode.Space || (modifiers & ~KeyModifier.SpaceBar))
            return false;
         if (!spaceDown) {
            spaceDown = true;
            this.switchPreview();
         }
         return true;
      };
      this.canvas.onKeyRelease = key => {
         if (key!==KeyCode.Space) return false;
         const handled = spaceDown;
         spaceDown = false;
         return handled;
      };
      this.canvas.onLoseFocus = () => { spaceDown = false; };
      const labelWidth = this.font.width('JPEG limit')+this.logicalPixelsToPhysical(18);
      const group = title => {
         const box = new GroupBox(this);
         box.title = title;
         box.sizer = new VerticalSizer;
         box.sizer.margin = 9; box.sizer.spacing = 6;
         return box;
      };
      const field = (parent,text,c,...tail) => {
         const label = sfLabel(parent,text);
         label.setFixedWidth(labelWidth);
         parent.sizer.add(c instanceof NumericEdit ? sfRow(label,c,...tail,null) : sfRow(label,[c,100],...tail));
         return c;
      };
      const frame = this.frameBox = group('Framing');
      this.north = sfIcon(frame,'icons/arrow-up','North up, east left at the crop center. Correct mirror parity automatically.',()=>{
         const o = this.frameState;
         const sky = sfNorth(this.ref,o.x,o.y);
         if (!sky) { this.status.text = 'Cannot find north at this point.'; return; }
         o.angle = sky.angle; o.mirror = sky.mirror;
         sfFit(o,o.w,o.h); this.sync();
      });
      this.original = sfIcon(frame,'icons/undo','Restore the original orientation and fit the frame.',()=>{
         const o = this.frameState;
         o.angle = 0; o.mirror = false; sfMaximize(o); this.sync();
      });
      this.fit = sfIcon(frame,'icons/select-all','Center and fit the largest frame at this angle and selected ratio.',()=>{
         sfMaximize(this.frameState); this.sync();
      });
      this.angle = field(frame,'Angle (°)',sfNumber(frame,-180,180,4,'Clockwise rotation in degrees after reflection.'),
         this.north,this.original);
      this.angle.onValueUpdated = a => this.rotate(a);
      this.slider = new HorizontalSlider(frame);
      this.slider.setRange(0,3600);
      this.slider.onValueUpdated = value => this.rotate((value-1800)/10);
      frame.sizer.add(this.slider);
      this.spikeAxis = null;
      this.preferredTarget = 0;
      this.alignButton = sfIcon(frame,sfSpikeIcon(frame),'Align the measured spikes to the selected direction.',()=>{
         if (!this.spikeAxis) return;
         const f = this.frameState;
         this.alignSpike(f.angle+(f.mirror ? -1 : 1)*this.spikeAxis.angle);
      });
      this.traceButton = sfIcon(frame,'icons/brush','Trace a specific detected spike by dragging along it. Click again to cancel.',()=>{
         this.setTrace(this.traceButton.checked);
      },true);
      this.canvas.traced = angle => this.alignSpike(angle);
      this.spikeTarget = field(frame,'Spikes',new ComboBox(frame),this.alignButton,this.traceButton);
      this.spikeTarget.setScaledMinWidth(122);
      this.spikeTarget.addItem('Unavailable');
      this.spikeTarget.enabled = this.alignButton.enabled = this.traceButton.enabled = false;
      this.parity = new CheckBox(frame);
      this.parity.text = 'Mirror horizontally';
      this.parity.toolTip = 'Reflect the source before applying the clockwise rotation.';
      this.parity.onCheck = b => { this.frameState.mirror = b; this.sync(); };
      frame.sizer.add(this.parity);
      const maximize = width => {
         sfMaximizeSide(this.frameState,width);
         this.sync();
      };
      this.widthButton = sfIcon(frame,'print-dialog/expand-horz',
         'Maximize width at this angle. Height stays fixed unless the aspect ratio is locked.',()=>maximize(true));
      this.heightButton = sfIcon(frame,'print-dialog/expand-vert',
         'Maximize height at this angle. Width stays fixed unless the aspect ratio is locked.',()=>maximize(false));
      this.widthField = field(frame,'Width (px)',sfNumber(frame,1,2,0,'Crop width in source pixels before the JPEG size check.'),this.widthButton);
      this.heightField = field(frame,'Height (px)',sfNumber(frame,1,2,0,'Crop height in source pixels before the JPEG size check.'),this.heightButton);
      this.widthField.onValueUpdated = w => {
         if (!this.syncing) { const o = this.frameState; sfSize(o,w,o.h,true); this.sync(); }
      };
      this.heightField.onValueUpdated = h => {
         if (!this.syncing) { const o = this.frameState; sfSize(o,o.w,h,false); this.sync(); }
      };
      this.aspect = field(frame,'Aspect',new ComboBox(frame),this.fit);
      for (const name of SF_ASPECTS) this.aspect.addItem(name);
      this.aspect.onItemSelected = i => {
         const o = this.frameState;
         o.aspect = i;
         if (!i) o.ratio = 0;
         else {
            const parts = SF_ASPECTS[i].split(':').map(Number);
            o.ratio = i===1 ? o.W/o.H : parts[0]/parts[1];
            const w = Math.min(o.w,o.h*o.ratio);
            sfFit(o,Math.max(1,Math.round(w)),Math.max(1,Math.round(w/o.ratio)));
         }
         this.sync();
      };
      this.lock = new CheckBox(frame);
      this.lock.text = 'Lock aspect ratio';
      this.lock.toolTip = 'Keep the chosen ratio when editing either dimension or dragging a handle.';
      this.lock.onCheck = b => {
         const o = this.frameState;
         o.ratio = b ? o.w/o.h : 0;
         if (!b) o.aspect = 0;
         this.sync();
      };
      frame.sizer.add(this.lock);
      this.cx = field(frame,'Center X',sfNumber(frame,0,1,1,'Horizontal position on the original image, in pixels from the left edge.'));
      this.cy = field(frame,'Center Y',sfNumber(frame,0,1,1,'Vertical position on the original image, in pixels from the top edge.'));
      const move = (x,y) => {
         if (this.syncing) return;
         const o = this.frameState;
         sfFit(o,o.w,o.h,x,y); this.sync();
      };
      this.cx.onValueUpdated = x => move(x,this.frameState.y);
      this.cy.onValueUpdated = y => move(this.frameState.x,y);
      this.centerSky = sfLabel(frame,'');
      frame.sizer.add(this.centerSky);

      const out = this.outputBox = group('Output names');
      this.object = field(out,'Object',new Edit(out));
      this.object.toolTip = 'Object name for the view and JPEG. Enter it if the image has no object metadata or filename.';
      this.year = field(out,'Year',sfNumber(out,1000,9999,0,'Edit the year for this export. Use the bottom gear to choose the default year.'));
      this.useObservationYear = false;
      this.limitMB = 25;
      this.folderOverride = this.instanceFolder = '';
      this.saveAnnotated = false;
      this.openViews = true;
      this.annotationSettings = sfAnnotationSettings();
      this.details = group('Final output   ·   View + JPEG');
      this.details.sizer.spacing = 6;
      this.detailRows = [];
      for (let k=0;k<13;++k) {
         const title = sfLabel(this.details,''), value = sfLabel(this.details,'');
         title.setFixedWidth(Math.max(labelWidth,this.font.width('Annotated JPEG')+this.logicalPixelsToPhysical(3)));
         value.setScaledMinWidth(158);
         this.details.sizer.add(sfRow(title,[value,100]));
         this.detailRows.push({title,value});
      }
      this.details.hide();
      const left = new VerticalSizer;
      left.spacing = 8; left.add(frame); left.add(this.details); left.add(out); left.addStretch();

      this.summary = sfLabel(this,'');
      this.gridButton = sfIcon(this,'icons/grid','Toggle the rule-of-thirds grid.',()=>{
         this.canvas.grid = this.gridButton.checked; this.canvas.update();
      },true);
      this.gridButton.checked = true;
      const splitIcon = CoreApplication.versionBuild>=1727 ? 'real-time-preview/split-view' : 'icons/window-split';
      this.splitButton = sfIcon(this,splitIcon,'Compare clean and annotated images with a movable divider.',()=>this.switchPreview(true),true);
      this.splitButton.enabled = false;
      this.settingsButton = sfIcon(this,'icons/gear','Export and annotation settings.',()=>this.configure());
      this.tagButton = sfIcon(this,'icons/tag-blue','Create an annotated view.',()=>this.toggleAnnotation(this.tagButton.checked),true);
      this.showCrop = sfIcon(this,'icons/picture','Preview the views and measure the selected JPEGs in the system temporary folder. On Windows, mountvol.exe /L checks the volume. Click again to edit.',()=>{
         if (this.showCrop.checked) this.previewOutput();
         else { this.clearPreview(); this.sync(); }
      },true);
      const top = sfRow(sfLabel(this,'Source image'),this.sourceList,this.solveButton,this.summary,null);
      top.spacing = 10;
      // Contained mode already supplies the workspace maximize (+) button.
      if (!CoreApplication.isContainedMode) {
         this.expand = sfIcon(this,'icons/add','Fill the available screen or restore the previous size.',()=>this.toggleSize());
         top.add(this.expand);
      }
      this.hint = sfLabel(this,'');
      this.hint.wordWrapping = true;
      this.hint.minHeight = Math.round(2.2*this.font.height);
      this.traceHint = 'Scroll to zoom. Shift-drag or right-drag to pan. Left-drag along a spike. Click the brush to cancel.';
      this.canvas.traceReadout = (dx,dy,scale) => {
         this.hint.text = dx || dy ? 'Trace  ·  '+(Math.hypot(dx,dy)/scale).toFixed(1)+' source px  ·  '+
            sfDegrees(Math.atan2(dy,dx)/SF_RAD)+' from horizontal' : this.traceHint;
      };
      this.zoomLabel = sfLabel(this,'Fit');
      this.zoomLabel.setFixedWidth(this.font.width('10000%')+this.logicalPixelsToPhysical(6));
      this.zoomOut = sfIcon(this,'icons/zoom-out','Zoom out.',()=>this.canvas.stepZoom(-1));
      this.zoomIn = sfIcon(this,'icons/zoom-in','Zoom in up to 100:1. Scroll over a star to zoom around it.',()=>this.canvas.stepZoom(1));
      this.zoomOne = sfIcon(this,'icons/zoom-1-1','Display one image pixel per screen pixel.',()=>this.canvas.zoomAt(1));
      this.zoomFit = sfIcon(this,'toolbar/view-zoom-fit','Fit the full image and center it.',()=>this.canvas.resetZoom());
      this.zoomTools = [this.zoomLabel,this.zoomOut,this.zoomIn,this.zoomOne,this.zoomFit];
      for (const c of this.zoomTools) c.hide();
      this.canvas.zoomChanged = scale => {
         this.zoomLabel.text = !scale ? 'Fit' : (100*scale).toFixed(scale<.25 ? 1 : 0)+'%';
         if (this.preview && !this.running) this.canvas.hasFocus = true;
      };
      const right = new VerticalSizer;
      this.solveHint = sfLabel(this,'');
      this.solveHint.textAlignment = TextAlignment.Center;
      this.solveHint.wordWrapping = true;
      this.solveHint.hide();
      right.spacing = 6; right.add(this.canvas,100); right.add(this.solveHint,100); right.add(this.hint);
      const body = sfRow(left,[right,100]); body.spacing = 10;
      this.instance = sfInstanceButton(this,
         'New Instance. Drag to the workspace to save framing and export settings.',()=>this.storeInstance());
      this.reset = sfIcon(this,'process-interface/reset','Reset framing, output names, JPEG folder and JPEG limit.',()=>this.defaults());
      this.help = sfIcon(this,'process-interface/browse-documentation','Open the Skyframe Export PiDoc guide.',()=>{
         try { sfHelp(); } catch (e) { this.report(e); }
      });
      this.run = sfIcon(this,'process-interface/execute','Save… Choose the JPEG folder, files and whether to open matching views.',()=>this.saveDialog());
      this.dismiss = sfIcon(this,'process-interface/cancel','Cancel and close.',()=>{
         if (this.running) { this.stopping = true; this.status.text = 'Stopping after this operation…'; }
         else this.cancel();
      });
      this.status = sfLabel(this,'');
      this.status.wordWrapping = true;
      this.status.minHeight = Math.round(2.3*this.font.height);
      this.sizer = new VerticalSizer;
      this.sizer.margin = 10; this.sizer.spacing = 8;
      this.sizer.add(top); this.sizer.add(body,100);
      this.sizer.add(sfRow(this.instance,this.reset,[this.status,100],...this.zoomTools,this.gridButton,this.splitButton,this.settingsButton,this.tagButton,this.showCrop,
         this.run,this.dismiss,this.help));
      this.activity = new SkyframeActivity(this);
      this.onClose = () => {
         if (!this.running) { this.clearPreview(); return true; }
         this.stopping = true;
         return false;
      };
      this.onShow = () => {
         if (this.initialized) return;
         this.initialized = true;
         this.selectSource(source.mainView,saved);
      };
      this.busy(false);
      this.adjustToContents();
      const bounds = this.availableScreenRect;
      this.resize(Math.min(bounds.width-48,this.logicalPixelsToPhysical(1120)),
                  Math.min(bounds.height-80,this.logicalPixelsToPhysical(740)));
   }
   showSourceName(view) {
      const list = this.sourceList;
      list.currentView = view;
      list.toolTip = view.id+'\nSelect an open main image. Switching images resets the framing, object and year.';
   }
   releaseSource() {
      this.clearPreview();
      this.canvas.tracing = false;
      this.canvas.resetZoom();
      this.canvas.source = null;
      this.canvas.frame = null;
      if (this.canvas.bitmap) this.canvas.bitmap.clear();
      this.canvas.bitmap = null;
      // Only a private BlindSolver reference belongs to this dialog.
      if (this.ref !== this.source) sfClose(this.ref);
      this.source = this.ref = this.frameState = null;
   }
   selectSource(view,saved=null,solve=false) {
      if (this.running) return;
      if (!view || view.isNull) {
         if (this.pending) this.sourceList.currentView = this.pending.view;
         else if (this.source) this.sourceList.currentView = this.source.mainView;
         return;
      }
      if (this.source && view.id===this.source.mainView.id) {
         if (this.pending) {
            this.status.text = this.pending.status;
            this.pending = null;
            this.showSourceName(view);
            this.busy(false);
         }
         return;
      }
      const source = view.window, i = view.image;
      let ref = null;
      this.stopping = false;
      this.busy(true);
      try {
         // Prepare the replacement before discarding a valid frame or preview.
         sfRequire(view.isMainView && !i.isComplex && i.width>1 && i.height>1 &&
            (i.colorSpace===ColorSpace.RGB || !i.isColor), 'Use a grayscale or RGB main image.');
         const solved = source.hasAstrometricSolution;
         // Selecting an unsolved view never starts BlindSolver. Keep any
         // previous frame and preview available if the user switches back.
         if (!solved && !solve) {
            if (!this.pending || this.pending.view.id!==view.id)
               this.pending = {view,saved,status:this.pending ? this.pending.status : this.status.text};
            this.showSourceName(view);
            this.status.text = 'Framing, preview and export require a plate solution.';
            return;
         }
         this.progress(solved ? 'Reading the plate solution…' : 'Solving a private copy…');
         ref = solved ? source : sfSolveCopy(source);
         const frame = sfFrame(ref), names = sfNames(source,this.useObservationYear);
         this.progress('Preparing the source image…');
         const bitmap = sfBitmap(source);
         if (this.spikeAxis) this.preferredTarget = this.spikeTarget.currentItem;
         this.releaseSource();
         this.pending = null;
         this.source = source; this.ref = ref; ref = null;
         this.annotationSettings.moves = [];
         this.sourceList.excludedView = this.ref===source ? new View : this.ref.mainView;
         this.showSourceName(view);
         this.canvas.source = source;
         this.canvas.bitmap = bitmap;
         this.frameState = frame;
         this.spikeAxis = null;
         this.spikeTarget.clear(); this.spikeTarget.addItem('Checking…');
         this.spikeTarget.enabled = this.alignButton.enabled = this.traceButton.enabled = false;
         this.syncing = true;
         try {
            const max = Math.ceil(Math.hypot(frame.W,frame.H));
            this.widthField.setRange(1,max); this.heightField.setRange(1,max);
            this.cx.setRange(0,frame.W); this.cy.setRange(0,frame.H);
         } finally { this.syncing = false; }
         this.object.text = names.object; this.year.setValue(names.year);
         this.setTrace(false);
         this.status.text = SF_READY;
         if (saved) this.restoreInstance(saved);
         this.checkSpikes();
      } catch (e) {
         if (this.source) {
            this.pending = null;
            this.showSourceName(this.source.mainView);
         } else if (this.pending) this.showSourceName(this.pending.view);
         else {
            this.summary.text = 'No usable source';
            this.spikeTarget.clear(); this.spikeTarget.addItem('Unavailable');
            this.hint.text = 'Choose another main image in the Source image list.';
         }
         this.status.text = this.stopping ? 'Source selection canceled.' : e.message || String(e);
         if (!this.stopping && this.source) this.report(e);
      } finally {
         if (ref && ref!==source) sfClose(ref);
         this.busy(false);
      }
   }
   checkSpikes() {
      const previous = this.status.text;
      try {
         this.progress('Checking for diffraction spikes…');
         this.spikeAxis = sfSpikeAxis(this.source.mainView,message=>this.progress(message));
         this.progress(previous);
      } catch (e) {
         this.spikeAxis = null;
         this.status.text = 'Spike check unavailable. Standard framing is still available.';
         console.warningln('Spike measurement stopped. '+String(e));
      }
      const found = !!this.spikeAxis;
      this.spikeTarget.clear();
      if (found) {
         for (const target of SF_TARGETS) this.spikeTarget.addItem(target);
         this.spikeTarget.currentItem = this.preferredTarget;
         this.spikeTarget.toolTip = 'Choose a direction, then click the star with the curved arrow to align automatically or use the brush to trace a spike.';
         this.alignButton.toolTip = 'Align spikes measured in '+this.spikeAxis.stars+' star(s). Source axis '+sfDegrees(this.spikeAxis.angle)+'.';
      } else {
         this.spikeTarget.addItem('None detected');
         this.spikeTarget.toolTip = this.alignButton.toolTip = 'No reliable diffraction spikes were measured in this image.';
      }
      this.spikeTarget.enabled = this.alignButton.enabled = this.traceButton.enabled = found;
   }
   setTrace(on) {
      on = on && !!this.spikeAxis;
      this.traceButton.checked = this.canvas.tracing = on;
      this.canvas.resetZoom(this.canvas.focusPoint);
      this.sync();
   }
   alignSpike(displayed) {
      if (!this.spikeAxis || this.running || this.preview) return;
      const delta = sfSnapSpike(this.frameState,displayed,this.spikeTarget.currentItem);
      this.setTrace(false);
      this.status.text = 'Spike alignment applied  ·  '+sfDegrees(delta)+' adjustment. Use the up arrow to restore north up.';
   }
   clearPreview() {
      const pair = this.preview;
      this.canvas.clearComparison();
      this.canvas.divider = .5;
      this.splitButton.checked = false;
      this.splitButton.enabled = false;
      this.canvas.focusStyle = FocusStyle.NoFocus;
      this.preview = this.canvas.output = null;
      this.showCrop.checked = this.canvas.clean = false;
      this.details.hide(); this.frameBox.show();
      if (pair) {
         this.canvas.resetZoom(this.frameFocus);
         this.frameFocus = null;
         sfDiscard(pair);
         this.status.text = SF_READY;
      }
   }
   progress(message) {
      this.status.text = message;
      CoreApplication.processEvents();
      if (this.stopping) throw Error('Operation canceled.');
   }
   previewStatus() {
      this.sourceList.remove(this.preview.win.mainView);
      if (this.preview.baseWin!==this.preview.win) this.sourceList.remove(this.preview.baseWin.mainView);
      if (this.preview.annotated) this.sourceList.remove(this.preview.annotated.mainView);
      const rows = sfDetails(this.preview,this.frameState);
      this.detailRows.forEach((row,i)=>{
         row.title.visible = row.value.visible = i<rows.length;
         if (i>=rows.length) return;
         const [name,value,tip] = rows[i];
         row.title.text = name; row.value.text = value;
         row.title.toolTip = row.value.toolTip = tip || value;
      });
      const extra = this.preview.annotatedFile;
      this.details.title = !this.openViews ? (extra ? 'Final output   ·   2 JPEGs' : 'Final output   ·   JPEG') :
         extra ? 'Final output   ·   2 views + 2 JPEGs' :
         this.preview.annotated ? 'Final output   ·   2 views + JPEG' : 'Final output   ·   View + JPEG';
      this.status.text = !this.openViews ? (extra ? 'JPEGs only  ·  Both files are below the limit.' : 'Clean JPEG only  ·  No views will open.') :
         extra ? 'Both views match both JPEGs. Each file is below the limit.' :
         this.preview.annotated ? 'Two unsaved views  ·  Only the clean JPEG will be saved.' :
         'Plate solution verified  ·  Only the JPEG will be saved.';
   }
   // Compare the two prepared views without touching the export settings.
   switchPreview(split=false) {
      const p = this.preview, c = this.canvas;
      if (this.running || this.pending || !p?.annotated || !this.tagButton.checked) return;
      if (!c.comparison && !this.prepareComparison()) return;
      c.labelDrag = null;
      c.dragDivider = false;
      c.split = split && !c.split;
      if (!split) c.showComparison = !c.showComparison;
      c.cursor = new Cursor(StdCursor.OpenHand);
      this.sync();
   }
   prepareComparison() {
      const p = this.preview;
      if (!p?.annotated) return false;
      try {
         sfEnsureCleanBitmap(p);
         return true;
      } catch (e) {
         this.report(e);
         this.sync();
         return false;
      }
   }
   toggleAnnotation(enabled,settings=this.annotationSettings,saveAnnotated=this.saveAnnotated,refit=false) {
      if (this.running || this.pending) return false;
      saveAnnotated = enabled && saveAnnotated;
      if (!this.preview) {
         this.annotationSettings = settings;
         this.saveAnnotated = saveAnnotated;
         this.sync();
         return true;
      }
      const keepSplit = enabled && this.canvas.split;
      const keepComparison = enabled && this.canvas.showComparison;
      this.stopping = false;
      this.busy(true);
      try {
         const {width,height} = this.preview;
         sfSetAnnotation(this.preview,enabled,this.ref,this.frameState,message=>this.progress(message),true,settings,saveAnnotated,refit);
         this.canvas.clearComparison();
         const point = this.canvas.focusPoint;
         if (point && (width!==this.preview.width || height!==this.preview.height)) {
            point.x *= this.preview.width/width;
            point.y *= this.preview.height/height;
         }
         this.annotationSettings = settings;
         this.saveAnnotated = saveAnnotated;
         this.previewStatus();
      } catch (e) {
         this.tagButton.checked = !!this.preview.annotated;
         this.saveAnnotated = !!this.preview.annotatedFile;
         this.status.text = this.stopping ? 'Annotation canceled.' : 'Could not change the annotation preview.';
         if (!this.stopping) this.report(e);
         return false;
      } finally { this.busy(false); }
      if ((keepSplit || keepComparison) && this.prepareComparison()) {
         this.canvas.split = keepSplit;
         this.canvas.showComparison = keepComparison;
         this.sync();
      }
      return true;
   }
   previewOutput(mb=this.limitMB,settings=this.annotationSettings) {
      if (this.running || this.pending || !this.source) return;
      const previous = this.preview;
      if (!previous) this.setTrace(false);
      this.stopping = false;
      this.busy(true);
      let next = null;
      try {
         const f = this.frameState;
         next = sfPrepare(this.source,this.ref,f,sfLimit(mb),
            message=>this.progress(message),File.systemTempDirectory,true,this.tagButton.checked,settings,this.saveAnnotated,previous);
         this.progress('Preparing the final preview…');
         // A replacement keeps the output inspection independent of the
         // framing viewport. Prepare both sides before releasing the old pair.
         const {focusPoint,split,showComparison,divider} = this.canvas;
         const point = previous && focusPoint ? {
            x:focusPoint.x/previous.width*next.width,
            y:focusPoint.y/previous.height*next.height,
            scale:focusPoint.scale
         } : null;
         const compare = previous && next.annotated;
         if (compare && (split || showComparison)) sfEnsureCleanBitmap(next);
         this.clearPreview();
         this.frameFocus = this.canvas.focusPoint;
         this.canvas.output = this.preview = next;
         if (compare) {
            this.canvas.split = split;
            this.canvas.showComparison = showComparison;
            this.canvas.divider = divider;
         }
         this.limitMB = mb;
         this.annotationSettings = settings;
         this.canvas.focusStyle = FocusStyle.Click | FocusStyle.Wheel | FocusStyle.Tab;
         this.showCrop.checked = this.canvas.clean = true;
         this.canvas.resetZoom(point);
         this.frameBox.hide(); this.details.show();
         this.previewStatus();
         return true;
      } catch (e) {
         if (next && next!==this.preview) sfDiscard(next);
         if (!previous || this.preview!==previous) this.clearPreview();
         this.status.text = this.stopping ? 'Preview canceled.' : 'The output preview could not be prepared.';
         if (!this.stopping) this.report(e);
         return false;
      } finally { this.busy(false); }
   }
   toggleSize() {
      if (this.previous) {
         const r = this.previous;
         this.resize(r.w,r.h); this.move(r.position); this.previous = null;
      } else {
         const r = this.availableScreenRect, f = this.frameRect;
         this.previous = {w:this.width,h:this.height,position:this.position};
         this.move(r.x0,r.y0); this.resize(r.width-f.width+this.width,r.height-f.height+this.height);
      }
      this.expand.icon = this.scaledResource(this.previous ? ':/icons/remove.png' : ':/icons/add.png');
   }
   // Follow a file-backed source. An unsaved view has no path, so keep
   // the directory captured by New Instance as a fallback.
   get defaultFolder() {
      return (this.source && sfFolder(this.source)) || this.instanceFolder;
   }
   get jpegFolder() { return this.folderOverride || this.defaultFolder; }
   set jpegFolder(path) { this.folderOverride = path===this.defaultFolder ? '' : path; }
   options() {
      return {object:this.object.text,year:this.year.value,mb:this.limitMB,folder:this.jpegFolder,
              useObservationYear:this.useObservationYear,annotate:this.tagButton.checked,annotation:this.annotationSettings,
              saveAnnotated:this.tagButton.checked && this.saveAnnotated,openViews:this.openViews};
   }
   configure() {
      if (this.running || this.pending || !this.source) return;
      const dialog = new SkyframeSettingsDialog(this.options());
      if (dialog.execute())
         this.applySettings(dialog.limit.value,dialog.yearSource.currentItem===1,dialog.settings);
      if (this.preview) this.canvas.hasFocus = true;
   }
   applySettings(mb,useObservationYear,settings=this.annotationSettings) {
      const p = this.preview, limit = sfLimit(mb);
      const changedLimit = p && limit!==p.limit;
      // Refit only the outputs affected by a new cap. A larger limit may
      // allow a previously reduced image to recover more source pixels.
      if (changedLimit && (p.originalClean.bytes>=limit || (limit>p.limit && p.originalClean.pass>1))) {
         if (!this.previewOutput(mb,settings)) return;
      } else {
         if (p) {
            const refit = changedLimit && p.annotatedFile &&
               (p.annotatedFile.bytes>=limit || (limit>p.limit && p.win!==p.baseWin));
            const oldLimit = p.limit;
            p.limit = limit;
            if (this.tagButton.checked && (refit || p.annotationKey!==JSON.stringify(settings)) &&
                !this.toggleAnnotation(true,settings,this.saveAnnotated,refit)) {
               p.limit = oldLimit;
               return;
            }
            p.key = sfPreviewKey(this.frameState,limit);
         }
         this.annotationSettings = settings;
         this.limitMB = mb;
      }
      if (useObservationYear!==this.useObservationYear) {
         this.useObservationYear = useObservationYear;
         this.year.setValue(sfNames(this.source,useObservationYear).year);
      }
      this.sync();
   }
   saveDialog() {
      if (this.running || this.pending || !this.source) return;
      let dialog;
      try { dialog = new SkyframeSaveDialog(this); }
      catch (e) { this.report(e); return; }
      if (!dialog.execute()) return;
      const {folder,saveAnnotated,openViews} = dialog.choices();
      const extra = this.tagButton.checked && saveAnnotated;
      if (!openViews && !extra && this.preview?.annotatedFile) {
         // Let sfExport select the original clean JPEG after overwrite
         // confirmation. Rebuilding the annotated preview here would render
         // an unused overlay and discard the current pair even on refusal.
         this.executeExport({...this.options(),folder,saveAnnotated:false,openViews:false});
         return;
      }
      if (extra!==this.saveAnnotated && !this.toggleAnnotation(this.tagButton.checked,this.annotationSettings,extra))
         return;
      if (this.jpegFolder!==folder) this.jpegFolder = folder;
      if (this.openViews!==openViews) {
         this.openViews = openViews;
         if (this.preview) this.previewStatus();
      }
      this.executeExport();
   }
   defaults() {
      this.clearPreview();
      this.canvas.resetZoom();
      this.setTrace(false);
      this.preferredTarget = 0;
      this.spikeTarget.currentItem = 0;
      this.useObservationYear = false;
      const o = sfNames(this.source);
      this.frameState = sfFrame(this.ref);
      this.object.text = o.object; this.year.setValue(o.year);
      this.limitMB = 25;
      this.tagButton.checked = false;
      this.saveAnnotated = false;
      this.openViews = true;
      this.annotationSettings = sfAnnotationSettings();
      this.folderOverride = this.instanceFolder = '';
      this.showCrop.checked = this.canvas.clean = false;
      this.gridButton.checked = this.canvas.grid = true;
      this.sync();
      this.status.text = SF_READY;
   }
   storeInstance(saveChoices=null) {
      // Capture the Save dialog's draft without applying it to the preview.
      const o = {...this.options(),...saveChoices};
      o.autoYear = o.year===sfNames(this.source,o.useObservationYear).year;
      o.autoFolder = !o.folder || (o.folder===this.defaultFolder && o.folder!==this.folderOverride);
      const state = {schema:1, frame:this.frameState, options:o, grid:this.canvas.grid,
                     spikeTarget:this.spikeAxis ? this.spikeTarget.currentItem : this.preferredTarget};
      Parameters.clear();
      Parameters.set('skyframe',ByteArray.stringToUTF8(JSON.stringify(state)).toBase64());
   }
   restoreInstance(s) {
      const o = s.options, f = s.frame;
      sfRequire(s.schema===1 && f && o && typeof o.object==='string' && typeof o.folder==='string' &&
         Number.isInteger(o.year) && o.year>=1000 && o.year<=9999 &&
         [f.W,f.H,f.x,f.y,f.w,f.h,f.angle,f.ratio].every(Number.isFinite) &&
         f.W>0 && f.H>0 && f.w>=1 && f.h>=1 && Math.abs(f.angle)<=180 && f.ratio>=0 &&
         typeof f.mirror==='boolean' && Number.isInteger(f.aspect) && SF_ASPECTS[f.aspect],
         'Invalid Skyframe Export instance.');
      sfLimit(o.mb);
      if (Number.isInteger(s.spikeTarget) && SF_TARGETS[s.spikeTarget]) {
         this.preferredTarget = s.spikeTarget;
         if (this.spikeAxis) this.spikeTarget.currentItem = s.spikeTarget;
      }
      this.limitMB = o.mb;
      this.object.text = o.object;
      this.useObservationYear = o.useObservationYear===true;
      this.year.setValue(o.autoYear===true ? sfNames(this.source,this.useObservationYear).year : o.year);
      this.tagButton.checked = o.annotate===true;
      this.saveAnnotated = this.tagButton.checked && o.saveAnnotated===true;
      this.openViews = o.openViews!==false;
      this.annotationSettings = sfAnnotationSettings(o.annotation);
      // Older icons only stored explicit overrides and left defaults empty.
      this.instanceFolder = o.autoFolder===true ? o.folder : '';
      this.folderOverride = o.autoFolder===true ? '' : o.folder;
      this.gridButton.checked = this.canvas.grid = !!s.grid;
      if (this.frameState.W===f.W && this.frameState.H===f.H) {
         this.frameState = {...f};
         sfFit(this.frameState,f.w,f.h);
         this.status.text = 'Instance restored. Check the target, framing and output names before exporting.';
      } else this.status.text = 'Image dimensions changed. Framing reset for this image. Check the output names.';
      this.sync();
   }
   rotate(angle) {
      if (this.syncing) return;
      const f = this.frameState;
      f.angle = angle;
      sfFit(f,this.rotationSize.w,this.rotationSize.h);
      this.sync(true);
   }
   sync(rotating=false) {
      if (this.pending) return;
      const f = this.frameState;
      if (!f) return;
      if (!rotating) this.rotationSize = {w:f.w,h:f.h};
      this.syncing = true;
      try {
         this.widthField.setValue(f.w); this.heightField.setValue(f.h);
         this.cx.setValue(f.x); this.cy.setValue(f.y);
         this.angle.setValue(f.angle); this.slider.value = Math.round(f.angle*10)+1800;
         this.parity.checked = f.mirror;
         this.lock.checked = f.ratio>0; this.aspect.currentItem = f.aspect;
         const inspecting = this.canvas.tracing || !!this.preview;
         const annotate = this.tagButton.checked;
         const compare = annotate && !!this.preview?.annotated;
         this.splitButton.enabled = compare && !this.running;
         this.splitButton.checked = compare && this.canvas.split;
         this.splitButton.toolTip = !compare ? 'Enable annotations with the blue tag in the output preview to compare both views.' :
            this.canvas.split ? 'Return to the previous single preview.' :
            'Split preview. Drag the divider to compare clean pixels on the left with annotations on the right.';
         this.tagButton.enabled = !!this.preview && !this.running;
         this.tagButton.toolTip = !this.preview ?
            'Open the output preview with the picture button to '+(annotate ? 'turn off' : 'turn on')+' the annotated view.' : annotate ?
            'Turn off the annotated view and its optional JPEG. Use Space in preview to compare without changing the export.' :
            'Create an annotated view alongside the clean view. Use the gear to configure the layers.';
         this.settingsButton.toolTip = 'Settings  ·  '+(this.useObservationYear ? 'Observation year' : 'Current year')+
            '  ·  JPEG limit '+this.limitMB.toFixed(2)+' MB per file.'+
            (annotate ? ' Configure annotation layers, catalogs, grid, colors and label sizes.' : ' Enable the blue tag in the output preview to configure annotations.');
         for (const c of this.zoomTools) c.visible = true;
         this.gridButton.enabled = !this.running && !inspecting;
         this.canvas.frame = f; this.canvas.update();
         const sky = sfNorth(this.ref,f.x,f.y);
         const eq = this.ref.imageToCelestial(f.x,f.y);
         this.centerSky.text = eq ? 'RA  '+eq.x.toFixed(5)+'°     Dec  '+eq.y.toFixed(5)+'°' : 'No coordinates at this point.';
         const aligned = sky && sky.mirror===f.mirror && Math.abs(sfAngle(sky.angle-f.angle))<.01;
         const id = this.source.mainView.id;
         this.summary.text = 'Crop  ·  '+f.w+' × '+f.h+' px'+
            (aligned ? '  ·  N ↑   E ←' : '  ·  '+f.angle.toFixed(2)+'°');
         this.summary.toolTip = id+'   '+f.W+' × '+f.H+' px   ·   Plate solution '+(this.ref===this.source ? 'from source' : 'from BlindSolver');
         if (this.preview) {
            const p = this.preview;
            const marked = p.bitmapAnnotated !== this.canvas.showComparison;
            const split = this.canvas.split;
            if (!this.running) this.canvas.hasFocus = true;
            this.summary.text = (split ? 'Clean  |  Annotated' : marked ? 'Annotated preview' : 'Clean preview')+
               '  ·  '+p.width+' × '+p.height+' px  ·  '+(p.width*p.height/1e6).toFixed(2)+' MP';
            this.summary.toolTip = compare ? 'Space and split change only the preview. Choose JPEGs and views in Save JPEG.' :
               'Clean output. Click the blue tag to add an annotated view.';
         }
         const draggable = this.preview?.labels?.length && (this.canvas.split || !this.canvas.showComparison);
         this.hint.text = this.canvas.split ? 'Drag the divider or double-click it to center. Shift-drag to pan. Space switches to a single image.' :
            this.preview ? 'Scroll to zoom. Drag or Shift-drag to pan. Double-click for 1:1 or fit.'+
               (compare ? ' Use split or Space to compare the views.' : ' Click the blue tag to add an annotated view.') :
            this.canvas.tracing ? this.traceHint :
            'Scroll to zoom. Shift-drag to pan. Drag inside to move the crop, outside to rotate. Resize with a handle or Ctrl+wheel. Double-click to center the crop.';
         if (draggable) this.hint.text += '\nDrag a catalog label to move it. Ctrl-click a moved label to restore its automatic position.';
      } finally { this.syncing = false; }
   }
   report(e) {
      this.activity.stop();
      new MessageBox(e.message || String(e),SF_TITLE,StdIcon.Error,StdButton.Ok).execute();
   }
   busy(on) {
      this.running = on;
      if (on) this.activity.start();
      else this.activity.stop();
      const waiting = !!this.pending;
      this.solveButton.visible = this.solveHint.visible = waiting;
      this.solveButton.enabled = waiting && !on;
      this.canvas.visible = this.hint.visible = this.outputBox.visible = !waiting;
      this.frameBox.visible = !waiting && !this.preview;
      this.details.visible = !waiting && !!this.preview;
      if (waiting) {
         this.summary.text = 'No plate solution';
         this.summary.toolTip = this.solveButton.toolTip;
         this.solveHint.text = on ? 'Preparing the selected image…' :
            'Choose another image from the Source image list.\n\n'+
            'To use this image, click the magnifying glass beside the selector.\n'+
            'BlindSolver will try to solve a private copy.';
         this.splitButton.checked = false;
         for (const c of this.zoomTools) c.hide();
      }
      this.sourceList.enabled = this.help.enabled = !on;
      if (this.expand) this.expand.enabled = !on;
      for (const c of [this.frameBox,this.outputBox,this.instance,this.reset,this.canvas,this.showCrop,
                       this.gridButton,this.settingsButton,this.run,...this.zoomTools])
         c.enabled = !on && !waiting && !!this.source;
      if (on || waiting) this.splitButton.enabled = false;
      this.tagButton.enabled = !on && !waiting && !!this.preview;
      this.dismiss.icon = this.scaledResource(on ? ':/icons/media-stop.png' : ':/process-interface/cancel.png');
      this.dismiss.toolTip = on ? 'Stop after the current operation.' : 'Cancel and close.';
      if (!on) this.sync();
   }
   executeExport(options=this.options()) {
      if (this.running || this.pending || !this.source) return;
      this.stopping = false;
      this.busy(true);
      try {
         const out = sfExport(this.source,this.ref,this.frameState,options,message=>this.progress(message),this.preview,paths=>{
            this.activity.stop();
            if (!sfConfirmOverwrite(paths)) return false;
            this.activity.start();
            return true;
         });
         this.activity.stop();
         if (!out) {
            this.status.text = 'Export canceled. Existing JPEGs were kept.';
            return;
         }
         const extra = out.annotatedFile;
         const report = (out.win ? 'Plate solution verified at 81 positions per view.' : 'JPEG export complete.')+'\n\n'+
            'Clean JPEG  ·  '+out.width+' × '+out.height+' px  ·  '+out.bytes+' bytes\n'+out.jpg+
            (extra ? '\n\nAnnotated JPEG  ·  '+extra.width+' × '+extra.height+' px  ·  '+extra.bytes+' bytes\n'+extra.jpg : '')+
            (!out.win ? '' : out.annotated ? '\n\nUnsaved views  ·  '+out.width+' × '+out.height+' px\n'+out.viewId+'\n'+out.annotated.mainView.id+
               '\nUse File > Save As on each view you want to keep.' :
               '\n\nUnsaved view\n'+out.viewId+'\nUse File > Save As to keep the view as XISF.');
         console.writeln('<raw>'+report+'</raw>');
         new MessageBox(report,SF_TITLE,StdIcon.Information,StdButton.Ok).execute();
         this.ok();
      } catch (e) {
         this.clearPreview();
         this.status.text = this.stopping ? 'Export canceled.' : 'Export failed. Check the settings and try again.';
         if (!this.stopping) this.report(e);
      } finally { this.busy(false); }
   }
}

function sfMain() {
   const source = Parameters.isViewTarget ? Parameters.targetView.window : ImageWindow.activeWindow;
   sfRequire(source && !source.isNull, 'Open a finished nonlinear image first.');
   sfRequire(!Parameters.isViewTarget || Parameters.targetView.isMainView,
      'Select the main image instead of a preview.');
   const saved = Parameters.has('skyframe') ?
      JSON.parse(ByteArray.fromBase64(Parameters.getString('skyframe')).utf8ToString()) : null;
   const dialog = new SkyframeDialog(source,saved);
   try { dialog.execute(); }
   finally { dialog.releaseSource(); }
}
#ifndef SKYFRAME_LIBRARY
try { sfMain(); }
catch (e) { new MessageBox(e.message || String(e),SF_TITLE,StdIcon.Error,StdButton.Ok).execute(); }
#endif
