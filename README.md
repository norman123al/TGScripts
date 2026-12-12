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

To try a newly added script before the next updater release, download or clone this repository and use **Script → Execute Script File** to open its JavaScript file from `TGScripts_repository/src/scripts/TGScripts/`.

<details>
<summary>Show installation screenshots</summary>

**Manage repositories**

![PixInsight Resources menu with Manage Repositories selected](TGScripts_docu/images/PI_resources_repo.png)

**Check for updates**

![PixInsight Resources menu with Check for Updates selected](TGScripts_docu/images/PI_resources_update.png)

</details>

### Requirements

- **PixInsight** 1.9.5 or later with the V8 scripting engine. **Astro Bucket List** and **Subframe Quality Review** require **PixInsight 1.9.6 build 1723 or later**. Subframe Quality Review also requires ImageAnalysis.
- **LRGB Deconvolution Match:** requires an installed, licensed **BlurXTerminator** with its AI model.
- **BBStarReduction:** [StarXTerminator](https://www.rc-astro.com/resources/StarXTerminator/) for automatic star removal, or an existing matching starless image.

The packaged updater release may lag behind the repository source. For manual execution, keep each script with its bundled helpers and the `lib` folder. The updater package requires PixInsight 1.9.6 build 1723 or later.

### Renamed scripts

| Previous name | Current menu name |
| --- | --- |
| AberrationInspectorTG | TG Field Mosaic |
| AberrationSpotterTG | TG Corner Mosaic |
| ColorMaskTG | TG Hue Range Mask |
| DarkStructureEnhanceTG | TG Dust Contrast |
| DeconvolutionPreviewTG | TG PSF Comparison |

Recreate saved process icons that reference an old script filename from the corresponding renamed script. Some screenshots show the previous script names.

## Script overview

| Task | Script | Version | What it does | Last&nbsp;update |
| --- | --- | --- | --- | --- |
| Inspect image quality | [TG Field Mosaic](#tg-field-mosaic) | 2.3.0 | Builds a configurable grid of image crops for comparing stars across the field. | 2026&#8209;11&#8209;10 |
| Compare corners | [TG Corner Mosaic](#tg-corner-mosaic) | 2.3.0 | Combines the four corners and, optionally, the center in one inspection image. | 2026&#8209;11&#8209;10 |
| Plan imaging targets | [Astro Bucket List](#astro-bucket-list) | 0.54.2 | Manages Stellarium targets and imaging records, displays finder charts and DSS previews, and schedules observing windows and filter sequences. | 2026&#8209;12&#8209;12 |
| Reduce stars | [BBStarReduction](#bbstarreduction) | 1.3.0 | Applies Bill Blanshan's three methods using automatic or existing starless data, with comparison previews. | 2026&#8209;10&#8209;30 |
| Select colors | [TG Hue Range Mask](#tg-hue-range-mask) | 2.3.0 | Creates masks from hue, intensity, and saturation ranges. | 2026&#8209;11&#8209;10 |
| Isolate emission | [CSTG](#cstg) | 2.2.0 | Subtracts the broadband continuum contribution from a narrowband image. | 2026&#8209;10&#8209;30 |
| Enhance dark detail | [TG Dust Contrast](#tg-dust-contrast) | 2.5.0 | Enhances dark structures in stretched images, with a parameter comparison grid. | 2026&#8209;11&#8209;10 |
| Tune deconvolution | [TG PSF Comparison](#tg-psf-comparison) | 2.4.0 | Compares synthetic PSF settings on a preview and applies deconvolution to the full image. | 2026&#8209;11&#8209;10 |
| Combine narrowband and RGB | [EmissionLineIntegrationTG](#emissionlineintegrationtg) | 2.2.1 | Adds continuum-subtracted narrowband emission to RGB channels. | 2026&#8209;10&#8209;30 |
| Blend linear masters | [Linear Master Blend](#linear-master-blend) | 1.20.1 | Normalizes and integrates two linear masters using measured quality and adjustable sharpness preference. | 2026&#8209;10&#8209;19 |
| Support deconvolution | [LocalSupportMask](#localsupportmask) | 2.2.0 | Generates a local support mask for deconvolution deringing. | 2026&#8209;10&#8209;30 |
| Match L and RGB sharpness | [LRGB Deconvolution Match](#lrgb-deconvolution-match) | 1.15.1 | Matches L/RGB stellar sharpness and halos with BlurXTerminator, blink previews, and output to new images or the inputs with Undo. | 2026&#8209;11&#8209;29 |
| Match intensity scales | [ROI Linear Fit](#roi-linear-fit) | 1.1.6 | Measures a fit in a selected region and applies it to the full target image. | 2026&#8209;10&#8209;04 |
| Protect or remove diffraction spikes | [Star Spike Protection Mask](#star-spike-protection-mask) | 1.13.1 | Builds adaptive masks for stars and spikes and optionally replaces masked cores and spikes with median-filled pixels. | 2026&#8209;11&#8209;30 |
| Review WBPP subframes | [Subframe Quality Review](#subframe-quality-review) | 0.84.0 | Ranks WBPP lights, tests SNR-limited rejection, masks trails and border obstructions, and compares reviewed masters by blink and object SNR. | 2026&#8209;12&#8209;12 |
| Develop scripts | [TGScriptSkeleton](#tgscriptskeleton) | 1.6 | Provides a reusable dialog, image preview, and process-instance framework. | 2026&#8209;10&#8209;19 |

Versions follow the declarations in the repository source.

Dates use **YYYY-MM-DD** and reflect the latest Git commit touching each script’s main JavaScript file; documentation and shared-library changes are excluded.

## Script gallery

Short descriptions below cover each script’s purpose and main features; follow the guide links for usage and parameter details. Expand an entry to view its interface. Some screenshots show earlier releases; the Astro Bucket List gallery shows version **0.47.0**.

### TG Field Mosaic

**Version:** 2.3.0 · **Last update:** 2026-11-10

Builds a **grid of image crops** to compare star shapes across the field and reveal optical aberrations. Offers adjustable panel size, spacing, and background brightness.

[Source](TGScripts_repository/src/scripts/TGScripts/TGFieldMosaic.js) · [Guide](TGScripts_repository/doc/scripts/TGFieldMosaic/TGFieldMosaic.html)

<details>
<summary>View TG Field Mosaic interface</summary>

![TGFieldMosaic 2.2.0 dialog with image selection, mosaic layout, appearance, and output dimensions](TGScripts_repository/doc/scripts/TGFieldMosaic/images/TGFieldMosaic_main_screen.jpg)

</details>

### TG Corner Mosaic

**Version:** 2.3.0 · **Last update:** 2026-11-10

Combines the **four image corners and an optional center crop** into one inspection image. Adjustable crop sizes, spacing, and background brightness make field comparisons easier.

[Source](TGScripts_repository/src/scripts/TGScripts/TGCornerMosaic.js) · [Guide](TGScripts_repository/doc/scripts/TGCornerMosaic/TGCornerMosaic.html)

<details>
<summary>View TG Corner Mosaic interface</summary>

![TGCornerMosaic 2.2.0 dialog with image selection, corner and center panels, spacing, and output dimensions](TGScripts_repository/doc/scripts/TGCornerMosaic/images/TGCornerMosaic_main_screen.jpg)

</details>

### Astro Bucket List

**Version:** 0.54.2 · **Last update:** 2026-12-12

Organize imaging targets, explore the sky, and plan **when and what to image**.

- **Target management:** import, merge, and export Stellarium lists; record imaging dates, filters, and notes; look up objects in local catalogs or SIMBAD; find targets with filters, multi-level sorting, and saved views.
- **Sky exploration** — Explore local Gaia DR4 stars, nebula outlines and DSS images. Mark sky positions with custom labels and export finder charts to SVG or PDF.
- **Image review** — Plate-solve with local Gaia data, see targets on linear or stretched images, display the footprint and record imaging dates.
- **Night planning:** rank observing windows using saved sites, custom horizons, altitude, darkness and Moon limits; export target plans as CSV/PDF.
- **Imaging sequences:** schedule broadband or narrowband filter rounds with custom ratios, time limits, time reserved for imaging operations and twilight priority. View the schedule as a table or an **Altitude + filters** timeline.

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

### TG Hue Range Mask

**Version:** 2.3.0 · **Last update:** 2026-11-10

Creates **color-selective grayscale masks** from RGB images. Combines hue presets or custom ranges with intensity and saturation limits, adjustable weighting, strength, and smoothing.

[Source](TGScripts_repository/src/scripts/TGScripts/TGHueRangeMask.js) · [Guide](TGScripts_repository/doc/scripts/TGHueRangeMask/TGHueRangeMask.html)

<details>
<summary>View TG Hue Range Mask interface</summary>

![TGHueRangeMask 2.2.0 dialog with RGB selection, hue presets, intensity and saturation limits, and mask output controls](TGScripts_repository/doc/scripts/TGHueRangeMask/images/TGHueRangeMask_main_screen.jpg)

</details>

### CSTG

**Version:** 2.2.0 · **Last update:** 2026-10-30

Isolates **narrowband emission through continuum subtraction** using a matching broadband image or RGB channel. Includes automatic subtraction-factor estimation, optional star masking, noise reduction, and diagnostic plots.

[Source](TGScripts_repository/src/scripts/TGScripts/CSTG.js) · [Guide](TGScripts_repository/doc/scripts/CSTG/CSTG.html)

<details>
<summary>View CSTG interface</summary>

![CSTG 2.2.0 dialog with narrowband, broadband and mask inputs, continuum estimate, noise reduction, and diagnostic plot](TGScripts_repository/doc/scripts/CSTG/images/CSTG_main_screen.jpg)

</details>

### TG Dust Contrast

**Version:** 2.5.0 · **Last update:** 2026-11-10

Enhances **dust lanes and other dark structures in stretched images** using a generated mask. Provides adjustable strength and scale, comparison grids, and optional mask output.

[Source](TGScripts_repository/src/scripts/TGScripts/TGDustContrast.js) · [Guide](TGScripts_repository/doc/scripts/TGDustContrast/TGDustContrast.html)

<details>
<summary>View TG Dust Contrast interface</summary>

![TGDustContrast 2.4.0 dialog with stretched-image selection, structure mask, enhancement, comparison preview, and output controls](TGScripts_repository/doc/scripts/TGDustContrast/images/TGDustContrast_main_screen.jpg)

</details>

### TG PSF Comparison

**Version:** 2.4.0 · **Last update:** 2026-11-10

Helps tune **deconvolution for linear images** by comparing synthetic PSF settings in a preview grid. Includes deringing and local support-mask controls, then applies the chosen settings to the full image.

[Source](TGScripts_repository/src/scripts/TGScripts/TGPSFComparison.js) · [Guide](TGScripts_repository/doc/scripts/TGPSFComparison/TGPSFComparison.html)

<details>
<summary>View TG PSF Comparison interface</summary>

![TGPSFComparison 2.3.0 dialog with target and preview selection, PSF ranges, deringing, support mask, and full-image output](TGScripts_repository/doc/scripts/TGPSFComparison/images/TGPSFComparison_main_screen.jpg)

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

**Version:** 1.15.1 · **Last update:** 2026-11-29

Matches **stellar sharpness and halos in registered linear L and RGB images**, including data from different telescope setups, using BlurXTerminator. Offers automatic sharpening estimates, halo optimization, blink comparisons, FWHM plots and a match-quality report. Create new result images or apply the reviewed results to both inputs with Undo.

[Source](TGScripts_repository/src/scripts/TGScripts/LRGBDeconvolutionMatch.js) · [Guide](TGScripts_repository/doc/scripts/LRGBDeconvolutionMatch/LRGBDeconvolutionMatch.html)

<details>
<summary>View LRGB Deconvolution Match interface</summary>

Screenshots show **1.13.0**, before the current dialog layout.

**Reference before/after**

![LRGB Deconvolution Match 1.13.0 with L_clone and RGB_registered_clone selected, reference preview, halo optimization controls, and BlurXTerminator report](TGScripts_repository/doc/scripts/LRGBDeconvolutionMatch/images/LRGBDeconvolutionMatch_main_screen.jpg)

**Matched L / RGB**

![LRGB Deconvolution Match 1.13.0 matched luminance and RGB luminance blink preview with the final settings and halo report](TGScripts_repository/doc/scripts/LRGBDeconvolutionMatch/images/LRGBDeconvolutionMatch_matched_preview.jpg)

**FWHM comparison**

![LRGB Deconvolution Match 1.13.0 FWHM comparison with before-and-after and final-image measurements, fitted lines, and match assessment](TGScripts_repository/doc/scripts/LRGBDeconvolutionMatch/images/LRGBDeconvolutionMatch_fwhm_comparison.jpg)

</details>

### ROI Linear Fit

**Version:** 1.1.6 · **Last update:** 2026-10-04

Matches a target’s **intensity scale to a reference** using a selected region of interest, then applies the fit to the full image. Supports RGB channels, preview-based region selection, scatter plots, and Undo.

[Source](TGScripts_repository/src/scripts/TGScripts/ROILinearFit.js) · [Guide](TGScripts_repository/doc/scripts/ROILinearFit/ROILinearFit.html)

<details>
<summary>View ROI Linear Fit interface</summary>

![ROI Linear Fit dialog with source and target selection, ROI coordinates, rejection limits, and plot settings](TGScripts_repository/doc/scripts/ROILinearFit/images/ROILinearFit_main_screen.jpg)

</details>

### Star Spike Protection Mask

**Version:** 1.13.1 · **Last update:** 2026-11-30

Creates **soft protection masks for bright stars and diffraction spikes** from linear or stretched RGB, grayscale or stars-only images. Adaptive thresholds and measured spike directions help follow faint and clipped arms. Includes mask growth, blur, blink previews and XISF export. Optional removal fills masked cores and spikes toward the image median, in a new image or on the source with Undo.

[Source](TGScripts_repository/src/scripts/TGScripts/StarSpikeProtectionMask.js) · [Guide](TGScripts_repository/doc/scripts/StarSpikeProtectionMask/StarSpikeProtectionMask.html)

<details>
<summary>View Star Spike Protection Mask interface</summary>

Screenshot shows **1.7.2**, before adaptive detection and spike-removal controls were added.

![Star Spike Protection Mask 1.7.2 settings with star selection, spike detection, growth, and blur controls](TGScripts_repository/doc/scripts/StarSpikeProtectionMask/images/StarSpikeProtectionMask_main_screen.jpg)

</details>

### Subframe Quality Review

**Version:** 0.84.0 · **Last update:** 2026-12-12

Choose which light frames to keep after a WeightedBatchPreprocessing (WBPP) run. The **WBPP report** lists automatic exclusions and their reasons, including lights dropped before registration.

- **Rank subframes** by sharpness, star shape, sky quality and guiding. Compare four rankings (R1–R4) and explore correlations between measurements.
- **Inspect field and corners** with adaptive measurements, blink comparisons and adjustable 2 × 2 corner mosaics. Optional preview gradient removal and trail flags help reveal defects.
- **Assess sky conditions** with sky brightness, transparency and cloud-extinction indicators. Use recorded site coordinates or saved observing-site profiles.
- **Test how many frames to keep** with trial stacks, an SNR target, a minimum count and a drawn object ROI. Apply rejection recommendations and move or restore rejected originals.
- **Recover border-obstructed lights** before measurement. Blink raw or aligned lights against the WBPP master or the highest-ranked retained subframe. Approve a mask or undo preparation for an individual light. Recovered KPIs appear in magenta and stay out of group statistics and rankings.
- **Repair trails and compare masters:** mask detected or manually traced trails in separate copies. After WBPP import, integrate retained lights with PixInsight's ImageIntegration using the saved WBPP settings. Blink reviewed masters against the original and compare their object SNR in a sortable version table.

[Source](TGScripts_repository/src/scripts/TGScripts/SubframeQualityReview.js) · [User guide](TGScripts_repository/doc/scripts/SubframeQualityReview/SubframeQualityReview.html)

#### Interface examples

The screenshots below show the earlier **0.59.9** interface reviewing NGC 7814; the current version has revised configuration controls. The selected red-filter group contains **33 exposures of 180 seconds**.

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

Select a retained light with at least one detection in the Trails column to enable the brush. Preview automatic trail removal with an estimated width for each band, or draw a band manually, then confirm to save a separate repaired XISF. Blink compares it with the original. The other retained exposures supply those pixels during integration. After WBPP import, **Integrate retained lights** (∑) writes a new master in the WBPP master folder using the saved ImageIntegration settings. Enabled recipe inputs are selected by default. Retained lights absent from the recipe can be added explicitly. To compare rejection decisions or trail repairs, open **Blink masters** and choose a version by its frame counts and creation time. Draw an object ROI to see the change in SNR. Open **Compare SNR** to sort reviewed versions and double-click one to blink it. Each original WBPP master shares its ROI with **Recommend rejection**.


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

Use a script's documentation or information button for parameter explanations and examples, where provided. The compiled guides are stored in [TGScripts_repository/doc/scripts](TGScripts_repository/doc/scripts), including the new [EmissionLineIntegrationTG guide](TGScripts_repository/doc/scripts/EmissionLineIntegrationTG/EmissionLineIntegrationTG.html).

Scripts with a **New Instance** triangle can store their settings in a PixInsight process icon. Save your process icons or project to reuse these settings in later sessions. Consult the individual guide before applying an instance to an image, since execution behavior varies by script.

### StarXTerminator in BBStarReduction

If automatic star removal fails, check the PixInsight Process Console and confirm that StarXTerminator is installed, licensed, and configured with its AI model. The automatic mode requires a target of at least **512 × 512 pixels**. Alternatively, enable **Use an existing starless image** and select a matching starless view.

### Reporting a problem

Please [open an issue](https://github.com/norman123al/TGScripts/issues) with the script name and version, your PixInsight version and operating system, steps to reproduce the problem, and the relevant console error. Include whether the input is grayscale or RGB, linear or stretched, and a main image or preview.

## Repository layout

| Location | Contents |
| --- | --- |
| [TGScripts_repository/src/scripts/TGScripts](TGScripts_repository/src/scripts/TGScripts) | The 16 menu scripts, with script-specific helpers and data. |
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
