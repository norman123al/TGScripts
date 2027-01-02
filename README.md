# TGScripts

**PixInsight tools for astronomical image processing, by Thorsten Glebe.**

A collection of tools for imaging-target planning, image processing, quality review, and PixInsight script development.

[Installation](#installation) · [Script overview](#script-overview) · [Script gallery](#script-gallery) · [Help and troubleshooting](#help-and-troubleshooting) · [Credits and license](#credits-and-license)

## Installation

Install through PixInsight's update system to receive the scripts and their bundled documentation.

1. Open **Resources → Updates → Manage Repositories**.
2. Add this repository URL:

   ```text
   https://norman123al.github.io/TGScripts/TGScripts_repository/
   ```

3. Select **Resources → Updates → Check for Updates** and install the available TGScripts update. Restart PixInsight if prompted to complete installation.
4. Open a script from **Script → TG Scripts**.

To run a script manually, download or clone this repository. Keep the script with its bundled helpers and the `lib` folder. In PixInsight, choose **Script → Execute Script File** and open the script from `TGScripts_repository/src/scripts/TGScripts/`.

<details>
<summary>Show installation screenshots</summary>

**Manage repositories**

![PixInsight Resources menu with Manage Repositories selected](TGScripts_docu/images/PI_resources_repo.png)

**Check for updates**

![PixInsight Resources menu with Check for Updates selected](TGScripts_docu/images/PI_resources_update.png)

</details>

### Requirements

- **PixInsight** 1.9.5 or later with the V8 scripting engine. **Astro Bucket List** and **Stellar Color Match** require **PixInsight 1.9.6 build 1727 or later**. **Subframe Quality Review** requires **PixInsight 1.9.6 build 1723 or later** and ImageAnalysis.
- **LRGB Deconvolution Match:** requires an installed, licensed **BlurXTerminator** with its AI model.
- **LRGB Stretch Balance** uses the native **MultiscaleAdaptiveStretch** and **LRGBCombination** processes. Start with registered, linear L and RGB images of the same dimensions.
- **Skyframe Export** requires PixInsight 1.9.6 build 1725 or later. Open a plate-solved image or configure Gaia's local astrometric index for BlindSolver.
- **BBStarReduction:** [StarXTerminator](https://www.rc-astro.com/resources/StarXTerminator/) for automatic star removal, or an existing matching starless image.

The current updater package requires PixInsight 1.9.6 build 1727 or later. Check the script requirements above when running the repository source.

### Renamed scripts

| Current menu name | Previous name |
| --- | --- |
| TG Corner Mosaic | AberrationSpotterTG |
| TG Dust Contrast | DarkStructureEnhanceTG |
| TG Field Mosaic | AberrationInspectorTG |
| TG Hue Range Mask | ColorMaskTG |
| TG PSF Comparison | DeconvolutionPreviewTG |

Recreate saved process icons that reference an old script filename from the corresponding renamed script. Some screenshots show the previous script names.

## Script overview

| Script | Task | Version | What it does | Created | Last&nbsp;update |
| --- | --- | --- | --- | --- | --- |
| [Astro Bucket List](#astro-bucket-list) | Plan imaging targets | 1.9.0 | Organizes Stellarium lists, plans exposures and exports illustrated observing reports and PixInsight libraries. | [2026&#8209;10&#8209;30](https://github.com/norman123al/TGScripts/commit/ac3781876fa96941a297cba3a6ce63de98e6bc5b) | 2027&#8209;01&#8209;02 |
| [BBStarReduction](#bbstarreduction) | Reduce stars | 1.3.0 | Applies Bill Blanshan's three methods using automatic or existing starless data, with comparison previews. | [2022&#8209;10&#8209;30](https://github.com/norman123al/TGScripts/commit/6a2a8dca02ac5e46ab0665a56e0a507daf32e691) | 2026&#8209;10&#8209;30 |
| [CSTG](#cstg) | Isolate emission | 2.2.0 | Subtracts the broadband continuum contribution from a narrowband image. | [2022&#8209;11&#8209;01](https://github.com/norman123al/TGScripts/commit/4de5a296ce6e23bc33b00e0cc9774e812ae2cce3) | 2026&#8209;10&#8209;30 |
| [EmissionLineIntegrationTG](#emissionlineintegrationtg) | Combine narrowband and RGB | 2.2.1 | Adds continuum-subtracted narrowband emission to RGB channels. | [2022&#8209;11&#8209;14](https://github.com/norman123al/TGScripts/commit/57edb6dd6c2208694921e7cbcc07066b0c3725bb) | 2026&#8209;10&#8209;30 |
| [Linear Master Blend](#linear-master-blend) | Blend linear masters | 1.20.1 | Normalizes and integrates two linear masters using measured quality and adjustable sharpness preference. | [2026&#8209;10&#8209;11](https://github.com/norman123al/TGScripts/commit/ef4ec1a71eeec239043d9063dd1842ef24c656d0) | 2026&#8209;10&#8209;19 |
| [LocalSupportMask](#localsupportmask) | Support deconvolution | 2.2.0 | Generates a local support mask for deconvolution deringing. | [2022&#8209;10&#8209;30](https://github.com/norman123al/TGScripts/commit/15ac1faff9c5c04d006ed4c4f3175070591d5601) | 2026&#8209;10&#8209;30 |
| [LRGB Deconvolution Match](#lrgb-deconvolution-match) | Match L and RGB sharpness | 1.20.1 | Inspect matched stars and save the setup and report together in a PixInsight library. | [2026&#8209;10&#8209;11](https://github.com/norman123al/TGScripts/commit/37ca868715c52376264f5172f0aeb61efea61b54) | 2026&#8209;12&#8209;29 |
| [LRGB Stretch Balance](#lrgb-stretch-balance) | Match L and RGB stretches | 0.9.2 | Apply the protected LRGB combination or stretch L and RGB separately for later combination. | [2026&#8209;12&#8209;21](https://github.com/norman123al/TGScripts/commit/81aefd2a63030a607c5c15ed2888c401ba005eb5) | 2026&#8209;12&#8209;31 |
| [ROI Linear Fit](#roi-linear-fit) | Match intensity scales | 1.1.6 | Measures a fit in a selected region and applies it to the full target image. | [2026&#8209;10&#8209;03](https://github.com/norman123al/TGScripts/commit/0a4570e0a6e52bd24713ed06cf22824a8c1c2e47) | 2026&#8209;10&#8209;04 |
| [Skyframe Export](#skyframe-export) | Prepare images for AstroBin | 1.0.8 | Saves a clean JPEG and an optional annotated JPEG. You can open matching plate-solved views. All outputs have identical dimensions. | [2026&#8209;12&#8209;22](https://github.com/norman123al/TGScripts/commit/4401ccba97852380e4504e25088162a1f2ccfc86) | 2027&#8209;01&#8209;01 |
| [Star Spike Protection Mask](#star-spike-protection-mask) | Mask or replace bright stars | 1.24.0 | Protect, isolate or remove stars and spikes. Replace bright stars using a registered grayscale or RGB reference. | [2026&#8209;09&#8209;28](https://github.com/norman123al/TGScripts/commit/b8f753e4ce89eb5116abbac0a78ab4f9d06f2720) | 2026&#8209;12&#8209;31 |
| [Stellar Color Match](#stellar-color-match) | Recombine stars and starless RGB | 1.0.5 | Adjusts star brightness and matches saturation after Screen. Optionally enhances starless color, contrast and sharpness. | [2026&#8209;12&#8209;21](https://github.com/norman123al/TGScripts/commit/7a2f5370271fbabd5a19a98b366deedaedf21669) | 2027&#8209;01&#8209;01 |
| [Subframe Quality Review](#subframe-quality-review) | Review WBPP subframes | 1.8.1 | Ranks WBPP lights, tests rejection limits, recovers rejected lights, masks trails and compares master images by SNR. | [2026&#8209;10&#8209;19](https://github.com/norman123al/TGScripts/commit/ce129e4396cb686966a42091f0a219083952212e) | 2027&#8209;01&#8209;02 |
| [TG Corner Mosaic](#tg-corner-mosaic) | Compare corners | 2.3.0 | Combines the four corners and, optionally, the center in one inspection image. | [2022&#8209;10&#8209;31](https://github.com/norman123al/TGScripts/commit/bf568f219d1a8084760628f255ddcae63f49bab1) | 2026&#8209;11&#8209;10 |
| [TG Dust Contrast](#tg-dust-contrast) | Enhance dark detail | 2.5.0 | Enhances dark structures in stretched images, with a parameter comparison grid. | [2022&#8209;11&#8209;01](https://github.com/norman123al/TGScripts/commit/fdd5ac4a28655fba7c0256c29aa0e446477089b7) | 2026&#8209;11&#8209;10 |
| [TG Field Mosaic](#tg-field-mosaic) | Inspect image quality | 2.3.0 | Builds a configurable grid of image crops for comparing stars across the field. | [2022&#8209;10&#8209;31](https://github.com/norman123al/TGScripts/commit/ba35350e2be7d9a3267fd6564a1eefdd42dc3b2b) | 2026&#8209;11&#8209;10 |
| [TG Hue Range Mask](#tg-hue-range-mask) | Select colors | 2.3.0 | Creates masks from hue, intensity, and saturation ranges. | [2022&#8209;10&#8209;31](https://github.com/norman123al/TGScripts/commit/8169107d3de286564000afed6379cad229f1b306) | 2026&#8209;11&#8209;10 |
| [TG PSF Comparison](#tg-psf-comparison) | Tune deconvolution | 2.4.0 | Compares synthetic PSF settings on a preview and applies deconvolution to the full image. | [2022&#8209;11&#8209;01](https://github.com/norman123al/TGScripts/commit/3b810eef3ad4475a04ad073cd6eb23aa2eff51da) | 2026&#8209;11&#8209;10 |
| [TGScriptSkeleton](#tgscriptskeleton) | Develop scripts | 1.6 | Provides a reusable dialog, image preview, and process-instance framework. | [2022&#8209;10&#8209;30](https://github.com/norman123al/TGScripts/commit/ad7114b28359d81308bc4d877991f32fa86b2562) | 2026&#8209;10&#8209;19 |

Select a script name to jump to its gallery entry. Versions come from the script source. **Created** links to the first commit that added the main JavaScript file, including under an earlier name. **Last update** shows the most recent commit that changed that file.

## Script gallery

Expand an example to see the interface, or open the guide for instructions. Some screenshots show earlier releases.

### Astro Bucket List

**Version:** 1.9.0 · **Last update:** 2027-01-02

Plan an imaging night and use your images to keep your target lists up to date.

- **Manage targets.** Import, merge and export Stellarium lists. Check for duplicates, update targets from local catalogs or SIMBAD, and track imaging dates and filters.
- **Explore the sky.** Plot target sizes and orientations, local Gaia stars and nebula outlines. Edit labels or let Finder charts shorten crowded constellation names. Inspect DSS previews and export SVG or PDF charts.
- **Review images.** Plate-solve with local Gaia data and site profiles. Bring out faint structures with optional local contrast, measure sizes and position angles, inspect nebula contours and apply image dates to targets.
- **Choose a target.** Rank targets by usable time using site profiles, custom horizons and Moon limits. Plan large lists in parallel, inspect transit and airmass, and export selected targets as soon as they appear. Save the full ranking as Markdown, HTML, CSV or PDF.
- **Take a report to the telescope.** Save a single offline HTML file with charts, a target index, dark mode and exposure checklists. Preview reports in PixInsight build 1729 or later.
- **Export an observing library.** Group reports, charts and process cubes by target in one .xpsm file.
- **Keep a target’s files together.** Export a process cube with embedded images or links to a saved master, final image and observing report.
- **Schedule exposures.** Set broadband or narrowband filter ratios and twilight priorities. Review filter blocks, waits and estimated meridian flips in the schedule or on the **Altitude + filters** timeline.

[Source](TGScripts_repository/src/scripts/TGScripts/AstroBucketList.js) · [Guide](TGScripts_repository/doc/scripts/AstroBucketList/AstroBucketList.html) · [PiDoc source](TGScripts_docu/pidoc/AstroBucketList.pidoc)

<details>
<summary>View Astro Bucket List interfaces</summary>

Screenshots show **0.47.0**, captured from the running script on **2026-11-20**.

**Target management — lists, filters, and imaging records**

![Astro Bucket List target table with list management, saved views, search, filters, multi-level sorting, and imaging records](TGScripts_repository/doc/scripts/AstroBucketList/images/AstroBucketList_main_screen.jpg)

**Object details — catalog lookup and imaging records**

![Astro Bucket List object editor with catalog lookup, list membership, coordinates, target band, filters, notes, and imaging status](TGScripts_repository/doc/scripts/AstroBucketList/images/AstroBucketList_object_details.jpg)

**Interactive finder chart — target surroundings and close-up**

![Astro Bucket List finder chart with a target close-up, Gaia stars, nebula outlines, constellation boundaries, Milky Way shading, and catalog-object selection](TGScripts_repository/doc/scripts/AstroBucketList/images/AstroBucketList_finder_chart.jpg)

**Constellation overview — filtered targets**

![Astro Bucket List finder chart with numbered targets and a matching target key](TGScripts_repository/doc/scripts/AstroBucketList/images/AstroBucketList_filtered_chart.jpg)

**Chart configuration — presets, styles, and catalog layers**

![Astro Bucket List finder-chart configuration with saved presets, sky coverage, close-up size, projection, chart style, annotations, catalog layers, and nebula outlines](TGScripts_repository/doc/scripts/AstroBucketList/images/AstroBucketList_chart_configuration.jpg)

**DSS survey — target preview**

![Astro Bucket List DSS2 Red survey preview with adjustable field size and a target crosshair](TGScripts_repository/doc/scripts/AstroBucketList/images/AstroBucketList_dss_survey.jpg)

DSS2 Red survey cutout, digitized and served by STScI/MAST. Copyright © 1993–2003 California Institute of Technology. Astro Bucket List adds the crosshair overlay. The survey cutout is licensed under CC BY-NC-SA 4.0. [Source image](https://archive.stsci.edu/cgi-bin/dss_search?v=poss2ukstu_red&r=65.48783333&d=19.53516667&e=J2000&h=5&w=5&f=gif&c=none) · [MAST data-use policy](https://archive.stsci.edu/publishing/data-use) · [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)

**Observing night — ranked targets and usable windows**

![Astro Bucket List observing-night planner with ranked targets, usable observing intervals, and target, Sun, Moon, and horizon curves](TGScripts_repository/doc/scripts/AstroBucketList/images/AstroBucketList_observing_night.jpg)

**Observing configuration — sites, horizons, and Moon limits**

![Astro Bucket List observing configuration with saved sites, minimum usable time, altitude and darkness limits, broadband and narrowband Moon limits, and an imported custom horizon](TGScripts_repository/doc/scripts/AstroBucketList/images/AstroBucketList_observing_configuration.jpg)

</details>

### BBStarReduction

**Version:** 1.3.0 · **Last update:** 2026-10-30

Reduces stars in **stretched images** using Bill Blanshan’s Transfer, Halo, and Star methods. Supports StarXTerminator or an existing starless image, comparison grids, and output to a new image or the original.

[Source](TGScripts_repository/src/scripts/TGScripts/BBStarReduction.js) · [Guide](TGScripts_repository/doc/scripts/BBStarReduction/BBStarReduction.html)

<details>
<summary>View BBStarReduction interface</summary>

![BBStarReduction 1.3.0 dialog with existing starless image option, reduction methods, comparison preview, and output controls](TGScripts_repository/doc/scripts/BBStarReduction/images/BBStarReduction_main_screen.jpg)

</details>

### CSTG

**Version:** 2.2.0 · **Last update:** 2026-10-30

Isolates **narrowband emission through continuum subtraction** using a matching broadband image or RGB channel. Includes automatic subtraction-factor estimation, optional star masking, noise reduction, and diagnostic plots.

[Source](TGScripts_repository/src/scripts/TGScripts/CSTG.js) · [Guide](TGScripts_repository/doc/scripts/CSTG/CSTG.html)

<details>
<summary>View CSTG interface</summary>

![CSTG 2.2.0 dialog with narrowband, broadband and mask inputs, continuum estimate, noise reduction, and diagnostic plot](TGScripts_repository/doc/scripts/CSTG/images/CSTG_main_screen.jpg)

</details>

### EmissionLineIntegrationTG

**Version:** 2.2.1 · **Last update:** 2026-10-30

Adds **continuum-subtracted narrowband emission to RGB images**, with independent amplification for each channel. Includes before/after previews, optional star masking, and separate emission-image output.

[Source](TGScripts_repository/src/scripts/TGScripts/EmissionLineIntegrationTG.js) · [Guide](TGScripts_repository/doc/scripts/EmissionLineIntegrationTG/EmissionLineIntegrationTG.html)

<details>
<summary>View EmissionLineIntegrationTG interface</summary>

![EmissionLineIntegrationTG 2.2.1 dialog with RGB and narrowband inputs, amplification, optional mask, and output controls](TGScripts_repository/doc/scripts/EmissionLineIntegrationTG/images/EmissionLineIntegrationTG_main_screen.jpg)

</details>

### Linear Master Blend

**Version:** 1.20.1 · **Last update:** 2026-10-19

Combines **two aligned linear masters** using automatic brightness and background matching, measured quality weights, and an adjustable sharpness preference. Provides blink previews and measurement comparisons before creating a new integrated image.

[Source](TGScripts_repository/src/scripts/TGScripts/LinearMasterBlend.js) · [Guide](TGScripts_repository/doc/scripts/LinearMasterBlend/LinearMasterBlend.html)

<details>
<summary>View Linear Master Blend interface</summary>

**Output preview**

![Linear Master Blend 1.20.0 with L_clone and RGB_registered_L selected, Sharpness preference, output preview, zoom, and blink controls](TGScripts_repository/doc/scripts/LinearMasterBlend/images/LinearMasterBlend_main_screen.jpg)

**Measurements**

![Linear Master Blend 1.20.0 Measurements tab with stellar-flux fit and a table comparing the masters and output](TGScripts_repository/doc/scripts/LinearMasterBlend/images/LinearMasterBlend_measurements.jpg)

</details>

### LocalSupportMask

**Version:** 2.2.0 · **Last update:** 2026-10-30

Generates **stellar support masks for deconvolution deringing** from linear grayscale or RGB images. Offers adjustable strength, scale, growth, and smoothing, with intermediate and mask-overlay previews.

[Source](TGScripts_repository/src/scripts/TGScripts/LocalSupportMask.js) · [Guide](TGScripts_repository/doc/scripts/LocalSupportMask/LocalSupportMask.html)

<details>
<summary>View LocalSupportMask interface</summary>

![LocalSupportMask 2.2.0 dialog with target selection, mask parameters, and separate preview-image controls](TGScripts_repository/doc/scripts/LocalSupportMask/images/LocalSupportMask_main_screen.jpg)

</details>

### LRGB Deconvolution Match

**Version:** 1.20.1 · **Last update:** 2026-12-29

Matches **stellar sharpness and halos in registered linear L and RGB images**, including data from different telescope setups, using BlurXTerminator. Calibration starts at the reference halo within the selected limits and retries at another halo if too few stars can be measured. Each RGB trial uses one luminance extraction for both star widths and halo profiles. The final FWHM comparison reuses the PSF measurements from the reference and the selected trial. Red, green and blue are checked separately. Follow the active stage, trial count and overall BlurXTerminator run number, even with the report collapsed. Drag the split divider or blink between the original and deconvolved reference, then compare the final Luminance and extracted RGB luminance. Hover over a point in the FWHM plot to read its widths. Right-click to cycle through overlapping points and left-click to inspect the selected star. The preview and report identify individual stars with a reference dark ring. The plot highlights the same star across all available series. Save a Markdown report after the reference preview or a full match to keep the applied settings, checks and individual star measurements. On PixInsight 1.9.6 build 1727 or later, choose a PixInsight library (.xpsm) to keep the report and a reusable script instance in one file. Create new result images or apply the reviewed results to both inputs with Undo.

[Source](TGScripts_repository/src/scripts/TGScripts/LRGBDeconvolutionMatch.js) · [Guide](TGScripts_repository/doc/scripts/LRGBDeconvolutionMatch/LRGBDeconvolutionMatch.html)

<details>
<summary>View LRGB Deconvolution Match interface</summary>

**Reference before/after on M74**

![LRGB Deconvolution Match showing M74 before and after reference deconvolution with a draggable divider](TGScripts_repository/doc/scripts/LRGBDeconvolutionMatch/images/LRGBDeconvolutionMatch_main_screen.jpg)

</details>

### LRGB Stretch Balance

**Version:** 0.9.2 · **Last update:** 2026-12-31

Combine registered, linear luminance and RGB images after calibration, denoising and deconvolution. For bin 1 luminance and bin 2 color, register RGB to the luminance grid first.

- **Check the sky.** Inspect the automatic sky reference or choose a PixInsight preview on either image. The default background limit is 0.100.
- **Match the stretches.** Start with automatic MultiscaleAdaptiveStretch settings or adjust L and RGB separately. LRGBCombination uses its default processing settings.
- **Update the preview.** Click the magnifying glass for the first preview. With **Auto preview** enabled, the preview updates 0.6 seconds after the last processing edit. Clear the checkbox to update manually. For the same input pair, returning from **Measurements** keeps your zoom, pan and split divider.
- **Inspect the color.** Blink the two LRGB views or drag the **Split view** divider across a bright star to compare them at the same zoom. Select **Protection difference** to see how much each pixel changed or **Protection by limit** to see which saturation limits it exceeded.
- **Choose the output.** Click the green check mark to open the **Output** dialog. **Replace RGB with LRGB** writes **Protected LRGB** to RGB and leaves L linear. **Stretch L and RGB only** applies MAS to both originals for later combination. Confirm with the green check mark or use the red X to return to the preview without changing either image.
- **Compare local contrast.** On PixInsight 1.9.6 build 1727 or later, enable **Local contrast on L** to enhance detail after MAS. Use **Without local contrast** in Split view to compare the same stretches and saturation limits. The option is off by default and affects only the combined result.
- **Save an instance.** Drag the blue **New Instance** triangle onto the PixInsight desktop. The script checks settings and image dimensions before saving or loading an icon. You can save a sky rectangle with just L or RGB and keep it when you select a matching second image.
- **Save a library.** On PixInsight 1.9.6 build 1727 or later, click **Save library** to store the current setup, an optional second setup, links to saved images and processing notes in an `.xpsm` file. Open both images before running a setup. Each linked file must match one unmodified open image for automatic selection. **Reuse on other images** omits image IDs, file paths and sky coordinates.

[Source](TGScripts_repository/src/scripts/TGScripts/LRGBStretchBalance.js) · [Guide](TGScripts_repository/doc/scripts/LRGBStretchBalance/LRGBStretchBalance.html) · [PiDoc source](TGScripts_docu/pidoc/LRGBStretchBalance/LRGBStretchBalance.pidoc)

### ROI Linear Fit

**Version:** 1.1.6 · **Last update:** 2026-10-04

Matches a target’s **intensity scale to a reference** using a selected region of interest, then applies the fit to the full image. Supports RGB channels, preview-based region selection, scatter plots, and Undo.

[Source](TGScripts_repository/src/scripts/TGScripts/ROILinearFit.js) · [Guide](TGScripts_repository/doc/scripts/ROILinearFit/ROILinearFit.html)

<details>
<summary>View ROI Linear Fit interface</summary>

![ROI Linear Fit dialog with source and target selection, ROI coordinates, rejection limits, and plot settings](TGScripts_repository/doc/scripts/ROILinearFit/images/ROILinearFit_main_screen.jpg)

</details>

### Skyframe Export

**Version:** 1.0.8 · **Last update:** 2027-01-01

Select a finished nonlinear image from the Source image list. The selector defaults to the active image. Its width is set once to fit the widest open main view name. If the selected image lacks a plate solution, choose a different image or click the magnifying glass beside the selector to run BlindSolver on a private copy. Skyframe Export uses its plate solution to orient north up and east left. Drag the frame, rotate it, set exact dimensions or lock an aspect ratio. At multiples of 90°, framing preserves the edge pixels without interpolation. The arrows beside Width and Height maximize either dimension at the current angle. With the aspect ratio locked, both dimensions grow together. If the script detects diffraction spikes, click the star with the curved arrow to align them automatically or the brush to trace one. Choose the closest multiple of 45° or select 0°, 45° or 90°. The spike controls stay disabled when the image has no reliable pattern.

Use the picture button to see the final dimensions, aspect ratio, sky orientation, scale, uncompressed pixel data size and measured JPEG size. In framing, spike tracing and output preview, scroll over a detail to zoom up to 100:1. Hold **Shift** and drag to pan without changing the crop. In framing, use **Ctrl+wheel** to resize the crop and double-click to center it on a detail. Returning from output preview restores the framing zoom and position. Right-drag and middle-drag also pan. Left-drag to trace a spike or pan the output preview. For operations longer than a second, an animated ring appears over the work area. The stop button requests cancellation at the next processing boundary.

The script transforms a copy to sRGB and measures the quality-100 JPEG. For grayscale sources, the clean view stays grayscale and the JPEG uses three equal RGB channels with the embedded sRGB profile. It resizes the clean crop as needed to stay below your JPEG limit, which defaults to 25 MB. It verifies the plate solution at 81 positions, saves the JPEG in the source folder or another folder you choose, and can open the matching image as an unsaved PixInsight view. Spaces in the object name become underscores. The script suggests a name from image metadata or the filename. If neither provides a name, enter one in **Object**.

Edit **Object** and **Year** in the main window. The single gear on the bottom toolbar opens **Export** settings for the JPEG limit and default year. **Current year** is the default. **Observation year** reads the image metadata and falls back to the current year when unavailable.

Open the output preview with the picture button, then click the **blue tag** to add an annotated view. The tag is disabled while framing or tracing spikes. Returning to framing preserves your export choice. Open the gear to configure the coordinate grid, constellation layers, reference lines and eight local catalogs. Set marker and label colors, opacity, line widths and font sizes for each layer. On build 1727 or later, select **Constellation lines** and choose full names, IAU abbreviations (UMa) or uppercase abbreviations (UMA) under **Content**. Older AnnotateImage engines use full names even when a saved instance requests abbreviations. Save New Instance icons in a PixInsight Library to reuse different settings.

Skyframe Export uses the PixInsight AnnotateImage engine on a separate copy. Catalog labels sit outside object ellipses by default. You can move catalog labels independently, even for stars that share a name and coordinates but have different HD numbers. Fully transparent names leave the background available for panning. In the annotated preview, drag a catalog label to reposition it or **Ctrl-click** it to restore automatic placement. Hold **Shift** and drag to pan over a label. Press **Space** to switch between previews. The split button stays visible beside the gear and becomes available when the annotated preview is ready. Click it to compare clean pixels on the left with annotations on the right. Drag the divider or double-click it to center it. Both comparisons preserve your zoom, pan and export settings. Changing the JPEG limit keeps the same detail centered and preserves the comparison mode and divider. Turning the blue tag off returns to the clean view, hides the annotation controls and clears the second JPEG choice. Use **File > Save As** for each view you want to keep.

Click the green check mark to open **Save JPEG**. Choose a folder and review the filenames. A New Instance keeps the source folder as a fallback for unsaved views. A custom folder stored in the instance takes priority. If you requested an annotated view, select **Save annotated JPEG** to add the file ending in `_annotated.jpg`. Clear **Open matching views in PixInsight** to export only the JPEGs. Leave it checked to open the corresponding unsaved views as well. To reuse these choices, drag the blue **New Instance** triangle from **Save JPEG** to the workspace. The green check mark exports your selection. The red X discards edits in the dialog and leaves any new instance intact.

The limit applies to each JPEG separately. If either JPEG reaches the limit, Skyframe Export resizes both views and both JPEGs together. It verifies the plate solution at 81 positions on each final view and checks that all four outputs have identical dimensions. If a selected JPEG exists, review the listed paths and choose **Yes** to replace it. The default **No** keeps the files and returns you to the main window.

[Source](TGScripts_repository/src/scripts/TGScripts/SkyframeExport.js) · [Guide](TGScripts_repository/doc/scripts/SkyframeExport/SkyframeExport.html) · [PiDoc source](TGScripts_docu/pidoc/SkyframeExport/SkyframeExport.pidoc)

### Star Spike Protection Mask

**Version:** 1.24.0 · **Last update:** 2026-12-31

Creates **soft protection masks for bright stars and diffraction spikes** from linear or stretched RGB, grayscale or stars-only images. Adaptive thresholds and measured spike directions help follow faint and clipped arms. If bright spikes make a round core appear too wide, the detector checks for signal on both perpendicular axes before accepting it. In PixInsight 1.9.6 build 1727 or later, **Curvelet assist** is on by default to check for faint extensions along measured spikes. Click **Compare masks** to blink between the grayscale masks with assist off and on, or use Split view to see both. **Highlight differences** marks stronger protection in blue and weaker protection in orange on the assisted mask. These preview controls leave the checkbox and output unchanged. The detector accounts for sky gradients across a spike so the mask stops at a gap before a separate star. On a stars-only layer, set **Halo radius** to 100% to include the measured glow around each spiked star. The script samples between the arms and reduces masking over brighter neighbors. In tight crops it can sample sky closer to the star. For a star centered outside the frame, halo measurement starts at the first visible ring. **Halo fade** defaults to 80% and softens only the glow, keeping spike edges sharp. Lower it for stronger removal. Halo masking defaults to off. The settings and preview share one window. **Auto preview** refreshes 0.6 seconds after the last edit or slider release while keeping your zoom and position. Turn it off to refresh manually with the magnifier. Drag the **Split view** divider to compare the source with the protection mask, the spike-removed image or **Bright stars only**. Play and Step swap the two sides. On build 1727 or later, **Local contrast** makes faint spike tips easier to see in the image previews without changing detection, the mask or output pixels. In single-image mode the green checkmark opens a choice of four results. Create a mask, extract the selected stars, halos and spikes onto black, or remove them in a new image or directly on the source with Undo. The extracted layer uses the inverse mask and preserves the source alignment for unscreening. New images open in PixInsight. Use **File > Save As** if you want to save a result.

**Replace bright stars** uses a second registered image to replace the selected stars and their diffraction spikes. Both images can be grayscale or RGB, including two luminance exposures from different telescopes. The source and reference selectors share a width based on the widest open image name. Define the source mask first, then switch on replacement to select the reference. The script uses grayscale images directly and extracts equal-weight CIE L* from hidden copies of RGB images. Only replacement requires **StarXTerminator**. The reference mask uses its own settings and spike profiles, limited to stars matched to the source selection. Switching between masks reuses cached extractions and previews. Click **Preview replaced stars** to compare the result with the original source luminance. For a grayscale source, create a new image or make an undoable edit. An RGB source always produces a new grayscale L* image. The reference stays unchanged. Saved instances remember both sets of mask settings.

[Source](TGScripts_repository/src/scripts/TGScripts/StarSpikeProtectionMask.js) · [Guide](TGScripts_repository/doc/scripts/StarSpikeProtectionMask/StarSpikeProtectionMask.html)

<details>
<summary>View Star Spike Protection Mask interface</summary>

Screenshot shows **1.7.2**, before adaptive detection and spike-removal controls were added.

![Star Spike Protection Mask 1.7.2 settings with star selection, spike detection, growth, and blur controls](TGScripts_repository/doc/scripts/StarSpikeProtectionMask/images/StarSpikeProtectionMask_main_screen.jpg)

</details>

### Stellar Color Match

**Version:** 1.0.5 · **Last update:** 2027-01-01

Recombine a stretched starless RGB image and its aligned stars layer with Screen. Select **Starless** and **Stars** yourself. A warning under the inputs and in **Output** flags matching peaks when the starless image may already contain the selected stars. Check the match count in **Statistics** before adding the stars again. Use the blue triangle to remember views or drag the **Portable preset** books icon into a PixInsight library to reuse settings without image names. Start with **Automatic** to measure bright structure across the image. Choose **Reference → Background** to find a dark, even patch without creating a PixInsight preview. Turn off **Screen stars** to inspect the yellow rectangle.

- **Adjust the starless image.** On **Starless detail**, apply LocalHistogramEqualization, edge-aware LocalContrastTransformation, second-generation multiscale sharpening and UnsharpMask to luminance only. **Optimize** on the **Starless color** tab controls saturation separately. **Max gain ×** sets the ceiling from 1.00 to 3.00 and defaults to 1.45. When only the P90 goal or ceiling changes and the calculated gain stays the same, Auto preview reuses the completed result and updates the statistics. Without a mask, **Optimize** offers **Off** and **Full image**. All detail filters use the full image when enabled. Selecting a grayscale mask defaults both **Optimize** and **Apply to** to **Starless image with mask**. You can override each independently. For the first compatible mask, a portable preset preserves its saved choices and any edits you made after loading it. The mask remains unchanged. Once the Screen preview is ready, switch **Screen stars** off to inspect the starless image and back on to see the composite. Both views reuse the completed result while inputs and settings are unchanged, even in manual mode.
- **Limit color noise in the starless image.** Turn on **Noise-adaptive saturation** under **Max gain ×** to reduce the extra boost where color is weak relative to local noise. The maximum remains the ceiling. Check **Extra saturation boost retained** and **Peak local gain** in **Statistics**. This option is off by default.
- **Reduce a background color cast.** Select a mask with black sky and a brighter foreground, then enable **Desaturate background** on **Starless color**. The default amount is 40%. The script automatically lowers the protection threshold to limit the relative drop in mean saturation across nonzero mask pixels to 0.5%. Set **Max loss** to zero to protect every nonzero mask pixel. Choose **Before desaturation** below the preview and use **Play**, **Step** or **Split view** to compare it with **Optimized starless**. This isolates the background correction while keeping detail and saturation optimization identical. Choose **Background difference** to amplify subtle changes from desaturation alone. Check the measured effect in **Statistics**.
- **Inspect a pixel.** Color previews show normalized display RGB values beside X and Y. On both difference maps the image and swatch stay stretched for visibility. **ΔR**, **ΔG** and **ΔB** show signed changes in the actual normalized samples, and **ΔS** shows the HSV saturation change in percentage points. **Starless difference** compares the processed starless image with the original. **Background difference** isolates the change from background desaturation alone. The readout follows the current blink frame and the visible side of the split.
- **Match the stars.** Turn on **Screen stars** to open the **Stars** tab for brightness, saturation and SCNR. Turning it off hides the tab and keeps its settings. Set **MTF** below 0.50 to brighten stars or above 0.50 to dim them before SCNR and saturation matching. At 0.50 brightness stays unchanged. **Target ×** scales the measured P90 of the optimized starless image or the reference median when **Optimize** is off. With optimization on and **Target ×** at 1.00 or higher, automatic gain preserves or increases the cleaned star colors. The script adjusts saturation only in the stars layer and measures stellar P90 saturation after Screen.
- **Review the result.** **Auto preview** gives you three seconds to adjust a newly enabled filter on **Starless detail**. Each parameter edit or slider release starts a fresh two-second delay. Entering another numeric field pauses the pending update until you press Enter or leave the field. A valid change resumes a pending preview even after a missed slider release. The stretch check also considers compact highlights when a small galaxy occupies very little of the frame. With **Screen stars** off, selecting a mask prepares the optimized starless image for comparison with the original. Both previews run at full resolution and reuse unchanged processing steps. The script checks the current input pixels before reusing a Screen preview and before either output action. Refresh also updates the duplicate-star warning after edits made without an Undo record. Click **Split view** just left of **Interval (s)**. Drag the divider to compare the images or use **Play** and **Step** to swap sides. Turn off Split view to blink full frames. The script validates saved parameters before loading a preset. Saving **New Instance** while waiting for a mask retains the pending choices. A wrong-sized mask leaves those choices pending. The first compatible mask restores them and enables **Desaturate background** even when other adjustments do not use the mask. After a complete Screen preview, click the green check mark to open **Output**. Create a new composite or replace the starless pixels in one undoable step. You can also keep the adjusted stars and optimized starless layers. Confirm with the green check mark in Output or cancel to return to the preview.

[Source](TGScripts_repository/src/scripts/TGScripts/StellarColorMatch.js) · [Guide](TGScripts_repository/doc/scripts/StellarColorMatch/StellarColorMatch.html) · [PiDoc source](TGScripts_docu/pidoc/StellarColorMatch/StellarColorMatch.pidoc)

### Subframe Quality Review

**Version:** 1.8.1 · **Last update:** 2027-01-02

Review a completed WeightedBatchPreprocessing (WBPP) run and compare how frame selection affects the master. Import a WBPP 2.x through 3.4.x setup from a loaded icon or a saved `.xpsm` file, including nested libraries, or scan the output folder. The **WBPP report** explains exclusions, including lights rejected before registration.

- **Recover rejected lights.** Blink against the best retained subframe and mask edge obstructions if needed. **Add to Review** measures the light immediately. Once the group is measured, the light gets an estimated score (≈) without affecting ranks or rejection recommendations.
- **Rank subframes.** Compare four rankings (R1–R4) and explore correlations in sharpness, star shape, guiding and sky quality. Track sky brightness and transparency. Site coordinates from image headers or saved profiles support cloud extinction estimates and local Gaia sky calibration.
- **Inspect the field and corners.** Blink subframes, rejected originals and reviewed masters, or drag the **Split view** divider to compare both images at the same zoom. Automatic stretching and brightness alignment ignore black borders and masked areas on all three Blink tabs. Rotate regions or compare 2 × 2 corner mosaics. Adaptive corner measurements and trail flags help reveal defects. Use difference views on aligned pairs. On **Rejected originals**, choose **Prepare recovery** for pixel differences. On build 1727 or later, **Local contrast** reveals faint detail in Normal and Split views. Display adjustments leave measurements and integration unchanged.
- **Test rejection limits.** Compare trial stacks to find how many frames meet your SNR and minimum count limits. Measure SNR across the field or in a region drawn on the full-resolution master. On build 1727 or later, an optional multiscale mask excludes faint stars from the surrounding sky for Object SNR estimates and master comparisons. Move rejected originals and undo individual moves.
- **Repair trails.** Preview detected trails and their extensions, then mask them individually or all at once. **Auto width** adds 30% to satellite trail masks to cover faint edges after stacking. Separate masks follow aircraft flashes of different widths. Draw missed trails by hand. On build 1725 or later, Ridgelet analysis can flag faint trails missed by ImageAnalysis. On build 1727 or later, **Curvelet assist** searches for additional faint streaks in the trail editor. You can mark endpoints at different zoom levels. Keep the raw light untouched, save a masked copy or overwrite the original with a backup. Undoing a rejection leaves an exported copy active. Set the copy aside with Undo before editing the mask.
- **Compare masters.** After WBPP import, integrate retained lights and approved recoveries with the saved ImageIntegration settings. Blink each version against the original and compare object SNR in the same region.
- **Save a session report.** Export all groups or the current group as Markdown or a self-contained HTML page. Include review decisions, kept exposure, quality measurements, rejection recommendations and measured master SNR comparisons.
- **Compare side by side.** On PixInsight build 1729 or later, keep the SNR table, rejection recommendation, plot information and session report open while reviewing frames. Choose a master from the table to blink it, or refresh the report after changing decisions.

[Source](TGScripts_repository/src/scripts/TGScripts/SubframeQualityReview.js) · [User guide](TGScripts_repository/doc/scripts/SubframeQualityReview/SubframeQualityReview.html)

#### Interface examples

These screenshots show **0.59.9** reviewing NGC 7814 with **33 red-filter exposures of 180 seconds**. The current version has revised configuration controls.

<details>
<summary>Review and measurements</summary>

The Review table shows ranks, rejection marks and main issues. Select a subframe and click the **Reject lower scores** icon in the bottom toolbar to mark every lower-scoring light in its group. R4 averages the available normalized ranks and includes R2 only when corner scoring is enabled.

![Subframe Quality Review table with R1–R4 columns, Score, REVIEW flags, issues and selected-image measurements](TGScripts_repository/doc/scripts/SubframeQualityReview/images/SubframeQualityReview_main_screen.jpg)

</details>

<details>
<summary>Blink frame / reference</summary>

The center preview shows NGC 7814 at 1:1 with the best-scoring subframe as the blink reference.

![Blink tab showing the center of NGC 7814 with display STF and preview brightness alignment](TGScripts_repository/doc/scripts/SubframeQualityReview/images/SubframeQualityReview_blink_preview.jpg)

Blink the four corners together against the matching corners of the reference. The upper row shows top left and top right.

![Four-corner mosaic in the blink preview with the best subframe as reference](TGScripts_repository/doc/scripts/SubframeQualityReview/images/SubframeQualityReview_corner_mosaic.jpg)

</details>

<details>
<summary>Quality indicators</summary>

Score in value order highlights the selected subframe and shows the mean of the kept subframes.

![Score plot with a highlighted subframe and mean of 0.982](TGScripts_repository/doc/scripts/SubframeQualityReview/images/SubframeQualityReview_quality_indicators.jpg)

Field FWHM compares star size in pixels and marks the filter master.

![Field FWHM chart with the master value and Good, Medium and Bad bands](TGScripts_repository/doc/scripts/SubframeQualityReview/images/SubframeQualityReview_fwhm_indicators.jpg)

The grading dialog converts aperture, seeing, altitude and wavelength into FWHM limits in pixels.

![FWHM grading settings for a 160 mm telescope, red filter and 1.40 arcsecond zenith seeing](TGScripts_repository/doc/scripts/SubframeQualityReview/images/SubframeQualityReview_fwhm_grading.jpg)

Eccentricity bands help distinguish round stars from elongated ones.

![Field eccentricity plotted against the Good, Medium and Bad thresholds](TGScripts_repository/doc/scripts/SubframeQualityReview/images/SubframeQualityReview_eccentricity.jpg)

Mean guide error is shown in arcseconds against the camera-dependent guiding limits.

![Guide average plot with observed subframes and the good-guiding threshold](TGScripts_repository/doc/scripts/SubframeQualityReview/images/SubframeQualityReview_guiding_indicators.jpg)

The red-filter sky brightness is calibrated relative to green. This acquisition-order view shows the SQM 18.90 reference, Bortle 7 grading and autofocus events.

![Red-filter sky brightness over the session with a timed SQM reference and autofocus markers](TGScripts_repository/doc/scripts/SubframeQualityReview/images/SubframeQualityReview_sky_background.jpg)

</details>

<details>
<summary>Correlation plot</summary>

Score and PSF signal weight show a strong positive correlation in this group (Pearson r = +0.7306).

![Correlation plot of Score and PSF signal weight for the red-filter subframes](TGScripts_repository/doc/scripts/SubframeQualityReview/images/SubframeQualityReview_correlation_plot.jpg)

</details>

<details>
<summary>WBPP setup, rejection recommendations and reviewed masters</summary>

Import checks the output folder and enabled-light count for the selected WBPP setup.

![WBPP import dialog showing a saved setup with 51 enabled lights](TGScripts_repository/doc/scripts/SubframeQualityReview/images/SubframeQualityReview_wbpp_import.jpg)

Expanded input and evaluation sections show the folder and log settings, observing conditions, score modes, weights and guiding policy.

![Expanded WBPP inputs, telescope aperture, seeing, timed SQM reading, manual score weights and guiding settings](TGScripts_repository/doc/scripts/SubframeQualityReview/images/SubframeQualityReview_setup.jpg)

The green line marks 29 retained frames. This trial keeps 95.5% of the best tested object SNR, above the 95% limit, and proposes rejecting four frames.

![Rejection recommendation with object ROI, SNR and Score curves, and a table of tested counts](TGScripts_repository/doc/scripts/SubframeQualityReview/images/SubframeQualityReview_rejection_recommendation.jpg)

In **Blink masters**, draw a region on the original master and use **Compare SNR** to see how trail masks and recovered lights affect each version.

For a WBPP rerun, **Move rejected originals** can return a recovered raw copy. It masks only the obstruction, preserving valid sensor pixels at registration gaps. Repaired FITS files keep whole-number gain values in integer form for WBPP grouping.

</details>

### TG Corner Mosaic

**Version:** 2.3.0 · **Last update:** 2026-11-10

Combines the **four image corners and an optional center crop** into one inspection image. Adjustable crop sizes, spacing, and background brightness make field comparisons easier.

[Source](TGScripts_repository/src/scripts/TGScripts/TGCornerMosaic.js) · [Guide](TGScripts_repository/doc/scripts/TGCornerMosaic/TGCornerMosaic.html)

<details>
<summary>View TG Corner Mosaic interface</summary>

![TGCornerMosaic 2.2.0 dialog with image selection, corner and center panels, spacing, and output dimensions](TGScripts_repository/doc/scripts/TGCornerMosaic/images/TGCornerMosaic_main_screen.jpg)

</details>

### TG Dust Contrast

**Version:** 2.5.0 · **Last update:** 2026-11-10

Enhances **dust lanes and other dark structures in stretched images** using a generated mask. Provides adjustable strength and scale, comparison grids, and optional mask output.

[Source](TGScripts_repository/src/scripts/TGScripts/TGDustContrast.js) · [Guide](TGScripts_repository/doc/scripts/TGDustContrast/TGDustContrast.html)

<details>
<summary>View TG Dust Contrast interface</summary>

![TGDustContrast 2.4.0 dialog with stretched-image selection, structure mask, enhancement, comparison preview, and output controls](TGScripts_repository/doc/scripts/TGDustContrast/images/TGDustContrast_main_screen.jpg)

</details>

### TG Field Mosaic

**Version:** 2.3.0 · **Last update:** 2026-11-10

Builds a **grid of image crops** to compare star shapes across the field and reveal optical aberrations. Offers adjustable panel size, spacing, and background brightness.

[Source](TGScripts_repository/src/scripts/TGScripts/TGFieldMosaic.js) · [Guide](TGScripts_repository/doc/scripts/TGFieldMosaic/TGFieldMosaic.html)

<details>
<summary>View TG Field Mosaic interface</summary>

![TGFieldMosaic 2.2.0 dialog with image selection, mosaic layout, appearance, and output dimensions](TGScripts_repository/doc/scripts/TGFieldMosaic/images/TGFieldMosaic_main_screen.jpg)

</details>

### TG Hue Range Mask

**Version:** 2.3.0 · **Last update:** 2026-11-10

Creates **color-selective grayscale masks** from RGB images. Combines hue presets or custom ranges with intensity and saturation limits, adjustable weighting, strength, and smoothing.

[Source](TGScripts_repository/src/scripts/TGScripts/TGHueRangeMask.js) · [Guide](TGScripts_repository/doc/scripts/TGHueRangeMask/TGHueRangeMask.html)

<details>
<summary>View TG Hue Range Mask interface</summary>

![TGHueRangeMask 2.2.0 dialog with RGB selection, hue presets, intensity and saturation limits, and mask output controls](TGScripts_repository/doc/scripts/TGHueRangeMask/images/TGHueRangeMask_main_screen.jpg)

</details>

### TG PSF Comparison

**Version:** 2.4.0 · **Last update:** 2026-11-10

Helps tune **deconvolution for linear images** by comparing synthetic PSF settings in a preview grid. Includes deringing and local support-mask controls, then applies the chosen settings to the full image.

[Source](TGScripts_repository/src/scripts/TGScripts/TGPSFComparison.js) · [Guide](TGScripts_repository/doc/scripts/TGPSFComparison/TGPSFComparison.html)

<details>
<summary>View TG PSF Comparison interface</summary>

![TGPSFComparison 2.3.0 dialog with target and preview selection, PSF ranges, deringing, support mask, and full-image output](TGScripts_repository/doc/scripts/TGPSFComparison/images/TGPSFComparison_main_screen.jpg)

</details>

### TGScriptSkeleton

**Version:** 1.6 · **Last update:** 2026-10-19

Provides a **starting point for PixInsight script development** with image selection, zoomable previews, display stretching, image statistics, reusable process icons, and standard dialog controls.

[Source](TGScripts_repository/src/scripts/TGScripts/TGScriptSkeleton.js) · [Guide](TGScripts_repository/doc/scripts/TGScriptSkeleton/TGScriptSkeleton.html)

<details>
<summary>View TGScriptSkeleton interface</summary>

![TGScriptSkeleton dialog with image preview, statistics, and properties panels](TGScripts_repository/doc/scripts/TGScriptSkeleton/images/TGScriptSkeleton_main_screen.png)

</details>

## Help and troubleshooting

### Documentation and reusable settings

Use a script's documentation or information button for parameter explanations and examples, where provided. The compiled guides are stored in [TGScripts_repository/doc/scripts](TGScripts_repository/doc/scripts), including the [EmissionLineIntegrationTG guide](TGScripts_repository/doc/scripts/EmissionLineIntegrationTG/EmissionLineIntegrationTG.html).

Scripts with a **New Instance** triangle can store their settings in a PixInsight process icon. Save your process icons or project to reuse these settings in later sessions. Consult the individual guide before applying an instance to an image, since execution behavior varies by script.

### StarXTerminator in BBStarReduction

If automatic star removal fails, check the PixInsight Process Console and confirm that StarXTerminator is installed, licensed, and configured with its AI model. The automatic mode requires a target of at least **512 × 512 pixels**. Alternatively, enable **Use an existing starless image** and select a matching starless view.

### Reporting a problem

Please [open an issue](https://github.com/norman123al/TGScripts/issues) with the script name and version, your PixInsight version and operating system, steps to reproduce the problem, and the relevant console error. Include whether the input is grayscale or RGB, linear or stretched, and a main image or preview.

## Repository layout

| Location | Contents |
| --- | --- |
| [TGScripts_repository/src/scripts/TGScripts](TGScripts_repository/src/scripts/TGScripts) | The 18 menu scripts, with script-specific helpers and data. |
| [TGScripts_repository/src/scripts/TGScripts/lib](TGScripts_repository/src/scripts/TGScripts/lib) | Shared helpers and libraries used by the scripts. |
| [TGScripts_docu/pidoc](TGScripts_docu/pidoc) | PiDoc sources and their input images for the script guides. |
| [TGScripts_repository/doc/scripts](TGScripts_repository/doc/scripts) | Compiled PixInsight documentation, with guide and gallery images in each script's images folder. |
| [TGScripts_docu/images](TGScripts_docu/images) | Installation screenshots for the README. |
| [TGScripts_repository/updates.xri](TGScripts_repository/updates.xri) | PixInsight update manifest. |
| [TGScripts_docu](TGScripts_docu) | Documentation sources and generated documentation assets. |

Build update packages from the src/scripts and doc/scripts subtrees of TGScripts_repository. TGScripts_docu contains documentation authoring and website assets. The installed guides use the PiDoc styles and utilities supplied by PixInsight.

The files in `lib/` support the menu scripts and are not standalone tools.

## Credits and license

Maintained by **Thorsten Glebe**. This collection includes original tools and adaptations of scripts by **Mike Schuster, David Serrano, Rick Stevenson, Hartmut V. Bornemann, Carlos Sonnenstein, Oriol Lehmkuhl, and Juan M. Gómez**. BBStarReduction implements star reduction methods by **Bill Blanshan**. Individual source files retain their original attribution and copyright notices.

The repository includes the [GNU General Public License v3.0](LICENSE). Astro Bucket List, Linear Master Blend and LRGB Deconvolution Match have their own MIT licenses: [Astro Bucket List license](TGScripts_repository/src/scripts/TGScripts/AstroBucketList-LICENSE.txt), [Linear Master Blend license](TGScripts_repository/src/scripts/TGScripts/LinearMasterBlend-LICENSE.txt) and [LRGB Deconvolution Match license](TGScripts_repository/src/scripts/TGScripts/LRGBDeconvolutionMatch-LICENSE.txt). See individual source headers for applicable notices and terms. The software is provided without warranty.

Visit Thorsten's [astrophotography gallery on AstroBin](https://www.astrobin.com/users/norman123al/).
