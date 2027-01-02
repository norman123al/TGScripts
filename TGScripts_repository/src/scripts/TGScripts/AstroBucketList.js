#engine v8
#include "lib/TGFileProtection.js"
#ifndef ABL_LIBRARY
#feature-id AstroBucketList : TG Scripts > Astro Bucket List
#feature-info Maintain astronomical imaging bucket lists with saved views, exchange Stellarium SOL files, look up local catalog and SIMBAD objects, create and edit finder chart labels, save chart presets, export SVG/PDF charts, view DSS images, inspect solved images with interactive overlays, plan observing windows with local ephemerides, saved sites and custom horizons, export illustrated Markdown reports, PixInsight document icons and observing libraries, and retain imaging status.
CoreApplication.ensureMinimumVersion( 1, 9, 6, 0, 1727 );
#endif

/* Astro Bucket List 1.9.0 — PixInsight 1.9.6 build 1727+, PJSR V8.
 * Copyright (c) 2026 Thorsten Glebe. Program code: SPDX-License-Identifier: MIT
 * SIMBAD-derived type data: ODbL-1.0; see AstroBucketList-DataNotices.txt.
 * Collection files are written only by explicit Save / Export actions.
 */
// BEGIN ABL_PORTABLE
// Constellation tables and the portable list model live here so the
// portable model has no generated or separate runtime copy. Tests read this
// section directly; native filesystem operations use the shared guard above.
// Astro Bucket List 1.9.0. IAU boundaries: Roman (1987), CDS VI/42, via Astropy.
// https://github.com/astropy/astropy/tree/main/astropy/coordinates/data
var ABL_CONSTELLATIONS = {
  "And": "Andromeda",
  "Ant": "Antlia",
  "Aps": "Apus",
  "Aql": "Aquila",
  "Aqr": "Aquarius",
  "Ara": "Ara",
  "Ari": "Aries",
  "Aur": "Auriga",
  "Boo": "Bo\u00f6tes",
  "CMa": "Canis Major",
  "CMi": "Canis Minor",
  "CVn": "Canes Venatici",
  "Cae": "Caelum",
  "Cam": "Camelopardalis",
  "Cap": "Capricornus",
  "Car": "Carina",
  "Cas": "Cassiopeia",
  "Cen": "Centaurus",
  "Cep": "Cepheus",
  "Cet": "Cetus",
  "Cha": "Chamaeleon",
  "Cir": "Circinus",
  "Cnc": "Cancer",
  "Col": "Columba",
  "Com": "Coma Berenices",
  "CrA": "Corona Australis",
  "CrB": "Corona Borealis",
  "Crt": "Crater",
  "Cru": "Crux",
  "Crv": "Corvus",
  "Cyg": "Cygnus",
  "Del": "Delphinus",
  "Dor": "Dorado",
  "Dra": "Draco",
  "Equ": "Equuleus",
  "Eri": "Eridanus",
  "For": "Fornax",
  "Gem": "Gemini",
  "Gru": "Grus",
  "Her": "Hercules",
  "Hor": "Horologium",
  "Hya": "Hydra",
  "Hyi": "Hydrus",
  "Ind": "Indus",
  "LMi": "Leo Minor",
  "Lac": "Lacerta",
  "Leo": "Leo",
  "Lep": "Lepus",
  "Lib": "Libra",
  "Lup": "Lupus",
  "Lyn": "Lynx",
  "Lyr": "Lyra",
  "Men": "Mensa",
  "Mic": "Microscopium",
  "Mon": "Monoceros",
  "Mus": "Musca",
  "Nor": "Norma",
  "Oct": "Octans",
  "Oph": "Ophiuchus",
  "Ori": "Orion",
  "Pav": "Pavo",
  "Peg": "Pegasus",
  "Per": "Perseus",
  "Phe": "Phoenix",
  "Pic": "Pictor",
  "PsA": "Piscis Austrinus",
  "Psc": "Pisces",
  "Pup": "Puppis",
  "Pyx": "Pyxis",
  "Ret": "Reticulum",
  "Scl": "Sculptor",
  "Sco": "Scorpius",
  "Sct": "Scutum",
  "Ser": "Serpens",
  "Sex": "Sextans",
  "Sge": "Sagitta",
  "Sgr": "Sagittarius",
  "Tau": "Taurus",
  "Tel": "Telescopium",
  "TrA": "Triangulum Australe",
  "Tri": "Triangulum",
  "Tuc": "Tucana",
  "UMa": "Ursa Major",
  "UMi": "Ursa Minor",
  "Vel": "Vela",
  "Vir": "Virgo",
  "Vol": "Volans",
  "Vul": "Vulpecula"
};
var ABL_DEFAULT_MONTHS = {
  "And": 10,
  "Aql": 8,
  "Aqr": 9,
  "Ari": 11,
  "Aur": 12,
  "Boo": 5,
  "CMa": 1,
  "CMi": 1,
  "CVn": 4,
  "Cam": 11,
  "Cap": 8,
  "Cas": 10,
  "Cep": 9,
  "Cet": 10,
  "Cnc": 2,
  "Col": 12,
  "Com": 4,
  "CrB": 5,
  "Crt": 3,
  "Crv": 4,
  "Cyg": 8,
  "Del": 8,
  "Dra": 5,
  "Equ": 8,
  "Eri": 11,
  "For": 11,
  "Gem": 1,
  "Her": 6,
  "Hya": 2,
  "LMi": 3,
  "Lac": 9,
  "Leo": 3,
  "Lep": 12,
  "Lib": 5,
  "Lyn": 2,
  "Lyr": 7,
  "Mon": 1,
  "Oph": 6,
  "Ori": 12,
  "Peg": 9,
  "Per": 11,
  "PsA": 9,
  "Psc": 10,
  "Pup": 1,
  "Scl": 10,
  "Sco": 6,
  "Sct": 7,
  "SerCap": 5,
  "SerCau": 7,
  "Sex": 3,
  "Sge": 8,
  "Sgr": 7,
  "Tau": 11,
  "Tri": 11,
  "UMa": 3,
  "UMi": 5,
  "Vir": 4,
  "Vul": 8
};
var ABL_BOUNDARIES = [
   [0,24,88,"UMi"],
   [8,14.5,86.5,"UMi"],
   [21,23,86.1667,"UMi"],
   [18,21,86,"UMi"],
   [0,8,85,"Cep"],
   [9.1667,10.6667,82,"Cam"],
   [0,5,80,"Cep"],
   [10.6667,14.5,80,"Cam"],
   [17.5,18,80,"UMi"],
   [20.1667,21,80,"Dra"],
   [0,3.5083,77,"Cep"],
   [11.5,13.5833,77,"Cam"],
   [16.5333,17.5,75,"UMi"],
   [20.1667,20.6667,75,"Cep"],
   [7.9667,9.1667,73.5,"Cam"],
   [9.1667,11.3333,73.5,"Dra"],
   [13,16.5333,70,"UMi"],
   [3.1,3.4167,68,"Cas"],
   [20.4167,20.6667,67,"Dra"],
   [11.3333,12,66.5,"Dra"],
   [0,0.3333,66,"Cep"],
   [14,15.6667,66,"UMi"],
   [23.5833,24,66,"Cep"],
   [12,13.5,64,"Dra"],
   [13.5,14.4167,63,"Dra"],
   [23.1667,23.5833,63,"Cep"],
   [6.1,7,62,"Cam"],
   [20,20.4167,61.5,"Dra"],
   [20.5367,20.6,60.9167,"Cep"],
   [7,7.9667,60,"Cam"],
   [7.9667,8.4167,60,"UMa"],
   [19.7667,20,59.5,"Dra"],
   [20,20.5367,59.5,"Cep"],
   [22.8667,23.1667,59.0833,"Cep"],
   [0,2.4333,58.5,"Cas"],
   [19.4167,19.7667,58,"Dra"],
   [1.7,1.9083,57.5,"Cas"],
   [2.4333,3.1,57,"Cas"],
   [3.1,3.1667,57,"Cam"],
   [22.3167,22.8667,56.25,"Cep"],
   [5,6.1,56,"Cam"],
   [14.0333,14.4167,55.5,"UMa"],
   [14.4167,19.4167,55.5,"Dra"],
   [3.1667,3.3333,55,"Cam"],
   [22.1333,22.3167,55,"Cep"],
   [20.6,21.9667,54.8333,"Cep"],
   [0,1.7,54,"Cas"],
   [6.1,6.5,54,"Lyn"],
   [12.0833,13.5,53,"UMa"],
   [15.25,15.75,53,"Dra"],
   [21.9667,22.1333,52.75,"Cep"],
   [3.3333,5,52.5,"Cam"],
   [22.8667,23.3333,52.5,"Cas"],
   [15.75,17,51.5,"Dra"],
   [2.0417,2.5167,50.5,"Per"],
   [17,18.2333,50.5,"Dra"],
   [0,1.3667,50,"Cas"],
   [1.3667,1.6667,50,"Per"],
   [6.5,6.8,50,"Lyn"],
   [23.3333,24,50,"Cas"],
   [13.5,14.0333,48.5,"UMa"],
   [0,1.1167,48,"Cas"],
   [23.5833,24,48,"Cas"],
   [18.175,18.2333,47.5,"Her"],
   [18.2333,19.0833,47.5,"Dra"],
   [19.0833,19.1667,47.5,"Cyg"],
   [1.6667,2.0417,47,"Per"],
   [8.4167,9.1667,47,"UMa"],
   [0.1667,0.8667,46,"Cas"],
   [12,12.0833,45,"UMa"],
   [6.8,7.3667,44.5,"Lyn"],
   [21.9083,21.9667,44,"Cyg"],
   [21.875,21.9083,43.75,"Cyg"],
   [19.1667,19.4,43.5,"Cyg"],
   [9.1667,10.1667,42,"UMa"],
   [10.1667,10.7833,40,"UMa"],
   [15.4333,15.75,40,"Boo"],
   [15.75,16.3333,40,"Her"],
   [9.25,9.5833,39.75,"Lyn"],
   [0,2.5167,36.75,"And"],
   [2.5167,2.5667,36.75,"Per"],
   [19.3583,19.4,36.5,"Lyr"],
   [4.5,4.6917,36,"Per"],
   [21.7333,21.875,36,"Cyg"],
   [21.875,22,36,"Lac"],
   [6.5333,7.3667,35.5,"Aur"],
   [7.3667,7.75,35.5,"Lyn"],
   [0,2,35,"And"],
   [22,22.8167,35,"Lac"],
   [22.8167,22.8667,34.5,"Lac"],
   [22.8667,23.5,34.5,"And"],
   [2.5667,2.7167,34,"Per"],
   [10.7833,11,34,"UMa"],
   [12,12.3333,34,"CVn"],
   [7.75,9.25,33.5,"Lyn"],
   [9.25,9.8833,33.5,"LMi"],
   [0.7167,1.4083,33,"And"],
   [15.1833,15.4333,33,"Boo"],
   [23.5,23.75,32.0833,"And"],
   [12.3333,13.25,32,"CVn"],
   [23.75,24,31.3333,"And"],
   [13.9583,14.0333,30.75,"CVn"],
   [2.4167,2.7167,30.6667,"Tri"],
   [2.7167,4.5,30.6667,"Per"],
   [4.5,4.75,30,"Aur"],
   [18.175,19.3583,30,"Lyr"],
   [11,12,29,"UMa"],
   [19.6667,20.9167,29,"Cyg"],
   [4.75,5.8833,28.5,"Aur"],
   [9.8833,10.5,28.5,"LMi"],
   [13.25,13.9583,28.5,"CVn"],
   [0,0.0667,28,"And"],
   [1.4083,1.6667,28,"Tri"],
   [5.8833,6.5333,28,"Aur"],
   [7.8833,8,28,"Gem"],
   [20.9167,21.7333,28,"Cyg"],
   [19.2583,19.6667,27.5,"Cyg"],
   [1.9167,2.4167,27.25,"Tri"],
   [16.1667,16.3333,27,"CrB"],
   [15.0833,15.1833,26,"Boo"],
   [15.1833,16.1667,26,"CrB"],
   [18.3667,18.8667,26,"Lyr"],
   [10.75,11,25.5,"LMi"],
   [18.8667,19.2583,25.5,"Lyr"],
   [1.6667,1.9167,25,"Tri"],
   [0.7167,0.85,23.75,"Psc"],
   [10.5,10.75,23.5,"LMi"],
   [21.25,21.4167,23.5,"Vul"],
   [5.7,5.8833,22.8333,"Tau"],
   [0.0667,0.1417,22,"And"],
   [15.9167,16.0333,22,"Ser"],
   [5.8833,6.2167,21.5,"Gem"],
   [19.8333,20.25,21.25,"Vul"],
   [18.8667,19.25,21.0833,"Vul"],
   [0.1417,0.85,21,"And"],
   [20.25,20.5667,20.5,"Vul"],
   [7.8083,7.8833,20,"Gem"],
   [20.5667,21.25,19.5,"Vul"],
   [19.25,19.8333,19.1667,"Vul"],
   [3.2833,3.3667,19,"Ari"],
   [18.8667,19,18.5,"Sge"],
   [5.7,5.7667,18,"Ori"],
   [6.2167,6.3083,17.5,"Gem"],
   [19,19.8333,16.1667,"Sge"],
   [4.9667,5.3333,16,"Tau"],
   [15.9167,16.0833,16,"Her"],
   [19.8333,20.25,15.75,"Sge"],
   [4.6167,4.9667,15.5,"Tau"],
   [5.3333,5.6,15.5,"Tau"],
   [12.8333,13.5,15,"Com"],
   [17.25,18.25,14.3333,"Her"],
   [11.8667,12.8333,14,"Com"],
   [7.5,7.8083,13.5,"Gem"],
   [16.75,17.25,12.8333,"Her"],
   [0,0.1417,12.5,"Peg"],
   [5.6,5.7667,12.5,"Tau"],
   [7,7.5,12.5,"Gem"],
   [21.1167,21.3333,12.5,"Peg"],
   [6.3083,6.9333,12,"Gem"],
   [18.25,18.8667,12,"Her"],
   [20.875,21.05,11.8333,"Del"],
   [21.05,21.1167,11.8333,"Peg"],
   [11.5167,11.8667,11,"Leo"],
   [6.2417,6.3083,10,"Ori"],
   [6.9333,7,10,"Gem"],
   [7.8083,7.925,10,"Cnc"],
   [23.8333,24,10,"Peg"],
   [1.6667,3.2833,9.9167,"Ari"],
   [20.1417,20.3,8.5,"Del"],
   [13.5,15.0833,8,"Boo"],
   [22.75,23.8333,7.5,"Peg"],
   [7.925,9.25,7,"Cnc"],
   [9.25,10.75,7,"Leo"],
   [18.25,18.6622,6.25,"Oph"],
   [18.6622,18.8667,6.25,"Aql"],
   [20.8333,20.875,6,"Del"],
   [7,7.0167,5.5,"CMi"],
   [18.25,18.425,4.5,"Ser"],
   [16.0833,16.75,4,"Her"],
   [18.25,18.425,3,"Oph"],
   [21.4667,21.6667,2.75,"Peg"],
   [0,2,2,"Psc"],
   [18.5833,18.8667,2,"Ser"],
   [20.3,20.8333,2,"Del"],
   [20.8333,21.3333,2,"Equ"],
   [21.3333,21.4667,2,"Peg"],
   [22,22.75,2,"Peg"],
   [21.6667,22,1.75,"Peg"],
   [7.0167,7.2,1.5,"CMi"],
   [3.5833,4.6167,0,"Tau"],
   [4.6167,4.6667,0,"Ori"],
   [7.2,8.0833,0,"CMi"],
   [14.6667,15.0833,0,"Vir"],
   [17.8333,18.25,0,"Oph"],
   [2.65,3.2833,-1.75,"Cet"],
   [3.2833,3.5833,-1.75,"Tau"],
   [15.0833,16.2667,-3.25,"Ser"],
   [4.6667,5.0833,-4,"Ori"],
   [5.8333,6.2417,-4,"Ori"],
   [17.8333,17.9667,-4,"Ser"],
   [18.25,18.5833,-4,"Ser"],
   [18.5833,18.8667,-4,"Aql"],
   [22.75,23.8333,-4,"Psc"],
   [10.75,11.5167,-6,"Leo"],
   [11.5167,11.8333,-6,"Vir"],
   [0,0.3333,-7,"Psc"],
   [23.8333,24,-7,"Psc"],
   [14.25,14.6667,-8,"Vir"],
   [15.9167,16.2667,-8,"Oph"],
   [20,20.5333,-9,"Aql"],
   [21.3333,21.8667,-9,"Aqr"],
   [17.1667,17.9667,-10,"Oph"],
   [5.8333,8.0833,-11,"Mon"],
   [4.9167,5.0833,-11,"Eri"],
   [5.0833,5.8333,-11,"Ori"],
   [8.0833,8.3667,-11,"Hya"],
   [9.5833,10.75,-11,"Sex"],
   [11.8333,12.8333,-11,"Vir"],
   [17.5833,17.6667,-11.6667,"Oph"],
   [18.8667,20,-12.0333,"Aql"],
   [4.8333,4.9167,-14.5,"Eri"],
   [20.5333,21.3333,-15,"Aqr"],
   [17.1667,18.25,-16,"Ser"],
   [18.25,18.8667,-16,"Sct"],
   [8.3667,8.5833,-17,"Hya"],
   [16.2667,16.375,-18.25,"Oph"],
   [8.5833,9.0833,-19,"Hya"],
   [10.75,10.8333,-19,"Crt"],
   [16.2667,16.375,-19.25,"Sco"],
   [15.6667,15.9167,-20,"Lib"],
   [12.5833,12.8333,-22,"Crv"],
   [12.8333,14.25,-22,"Vir"],
   [9.0833,9.75,-24,"Hya"],
   [1.6667,2.65,-24.3833,"Cet"],
   [2.65,3.75,-24.3833,"Eri"],
   [10.8333,11.8333,-24.5,"Crt"],
   [11.8333,12.5833,-24.5,"Crv"],
   [14.25,14.9167,-24.5,"Lib"],
   [16.2667,16.75,-24.5833,"Oph"],
   [0,1.6667,-25.5,"Cet"],
   [21.3333,21.8667,-25.5,"Cap"],
   [21.8667,23.8333,-25.5,"Aqr"],
   [23.8333,24,-25.5,"Cet"],
   [9.75,10.25,-26.5,"Hya"],
   [4.7,4.8333,-27.25,"Eri"],
   [4.8333,6.1167,-27.25,"Lep"],
   [20,21.3333,-28,"Cap"],
   [10.25,10.5833,-29.1667,"Hya"],
   [12.5833,14.9167,-29.5,"Hya"],
   [14.9167,15.6667,-29.5,"Lib"],
   [15.6667,16,-29.5,"Sco"],
   [4.5833,4.7,-30,"Eri"],
   [16.75,17.6,-30,"Oph"],
   [17.6,17.8333,-30,"Sgr"],
   [10.5833,10.8333,-31.1667,"Hya"],
   [6.1167,7.3667,-33,"CMa"],
   [12.25,12.5833,-33,"Hya"],
   [10.8333,12.25,-35,"Hya"],
   [3.5,3.75,-36,"For"],
   [8.3667,9.3667,-36.75,"Pyx"],
   [4.2667,4.5833,-37,"Eri"],
   [17.8333,19.1667,-37,"Sgr"],
   [21.3333,23,-37,"PsA"],
   [23,23.3333,-37,"Scl"],
   [3,3.5,-39.5833,"For"],
   [9.3667,11,-39.75,"Ant"],
   [0,1.6667,-40,"Scl"],
   [1.6667,3,-40,"For"],
   [3.8667,4.2667,-40,"Eri"],
   [23.3333,24,-40,"Scl"],
   [14.1667,14.9167,-42,"Cen"],
   [15.6667,16,-42,"Lup"],
   [16,16.4208,-42,"Sco"],
   [4.8333,5,-43,"Cae"],
   [5,6.5833,-43,"Col"],
   [8,8.3667,-43,"Pup"],
   [3.4167,3.8667,-44,"Eri"],
   [16.4208,17.8333,-45.5,"Sco"],
   [17.8333,19.1667,-45.5,"CrA"],
   [19.1667,20.3333,-45.5,"Sgr"],
   [20.3333,21.3333,-45.5,"Mic"],
   [3,3.4167,-46,"Eri"],
   [4.5,4.8333,-46.5,"Cae"],
   [15.3333,15.6667,-48,"Lup"],
   [0,2.3333,-48.1667,"Phe"],
   [2.6667,3,-49,"Eri"],
   [4.0833,4.2667,-49,"Hor"],
   [4.2667,4.5,-49,"Cae"],
   [21.3333,22,-50,"Gru"],
   [6,8,-50.75,"Pup"],
   [8,8.1667,-50.75,"Vel"],
   [2.4167,2.6667,-51,"Eri"],
   [3.8333,4.0833,-51,"Hor"],
   [0,1.8333,-51.5,"Phe"],
   [6,6.1667,-52.5,"Car"],
   [8.1667,8.45,-53,"Vel"],
   [3.5,3.8333,-53.1667,"Hor"],
   [3.8333,4,-53.1667,"Dor"],
   [0,1.5833,-53.5,"Phe"],
   [2.1667,2.4167,-54,"Eri"],
   [4.5,5,-54,"Pic"],
   [15.05,15.3333,-54,"Lup"],
   [8.45,8.8333,-54.5,"Vel"],
   [6.1667,6.5,-55,"Car"],
   [11.8333,12.8333,-55,"Cen"],
   [14.1667,15.05,-55,"Lup"],
   [15.05,15.3333,-55,"Nor"],
   [4,4.3333,-56.5,"Dor"],
   [8.8333,11,-56.5,"Vel"],
   [11,11.25,-56.5,"Cen"],
   [17.5,18,-57,"Ara"],
   [18,20.3333,-57,"Tel"],
   [22,23.3333,-57,"Gru"],
   [3.2,3.5,-57.5,"Hor"],
   [5,5.5,-57.5,"Pic"],
   [6.5,6.8333,-58,"Car"],
   [0,1.3333,-58.5,"Phe"],
   [1.3333,2.1667,-58.5,"Eri"],
   [23.3333,24,-58.5,"Phe"],
   [4.3333,4.5833,-59,"Dor"],
   [15.3333,16.4208,-60,"Nor"],
   [20.3333,21.3333,-60,"Ind"],
   [5.5,6,-61,"Pic"],
   [15.1667,15.3333,-61,"Cir"],
   [16.4208,16.5833,-61,"Ara"],
   [14.9167,15.1667,-63.5833,"Cir"],
   [16.5833,16.75,-63.5833,"Ara"],
   [6,6.8333,-64,"Pic"],
   [6.8333,9.0333,-64,"Car"],
   [11.25,11.8333,-64,"Cen"],
   [11.8333,12.8333,-64,"Cru"],
   [12.8333,14.5333,-64,"Cen"],
   [13.5,13.6667,-65,"Cir"],
   [16.75,16.8333,-65,"Ara"],
   [2.1667,3.2,-67.5,"Hor"],
   [3.2,4.5833,-67.5,"Ret"],
   [14.75,14.9167,-67.5,"Cir"],
   [16.8333,17.5,-67.5,"Ara"],
   [17.5,18,-67.5,"Pav"],
   [22,23.3333,-67.5,"Tuc"],
   [4.5833,6.5833,-70,"Dor"],
   [13.6667,14.75,-70,"Cir"],
   [14.75,17,-70,"TrA"],
   [0,1.3333,-75,"Tuc"],
   [3.5,4.5833,-75,"Hyi"],
   [6.5833,9.0333,-75,"Vol"],
   [9.0333,11.25,-75,"Car"],
   [11.25,13.6667,-75,"Mus"],
   [18,21.3333,-75,"Pav"],
   [21.3333,23.3333,-75,"Ind"],
   [23.3333,24,-75,"Tuc"],
   [0.75,1.3333,-76,"Tuc"],
   [0,3.5,-82.5,"Hyi"],
   [7.6667,13.6667,-82.5,"Cha"],
   [13.6667,18,-82.5,"Aps"],
   [3.5,7.6667,-85,"Men"],
   [0,24,-90,"Oct"]
];

/* Astro Bucket List 1.9.0 — portable data model and astronomy functions.
 * Copyright (c) 2026 Thorsten Glebe. SPDX-License-Identifier: MIT
 * This section has no GUI or filesystem dependencies; shared by PJSR V8 and tests.
 */
var ABL = (function () {
   'use strict';
   const VERSION = '1.9.0', EXT = '_astroBucketList';
   const MONTHS = ['Unassigned','January','February','March','April','May','June',
      'July','August','September','October','November','December'];
   const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
   const plain = x => x !== null && typeof x === 'object' && !Array.isArray(x);
   const copy = x => JSON.parse(JSON.stringify(x));
   const text = x => x === undefined || x === null ? '' : String(x);
   const uuid = () => '{xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx}'.replace(/[xy]/g,c=>{
      let r=Math.floor(Math.random()*16);return (c==='x'?r:(r&3)|8).toString(16);});
   const today = () => {let d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
   const stamp = () => new Date().toISOString().slice(0,19).replace('T',' ');
   const compactId = s => text(s).trim().replace(/\s+marker$/i,'').replace(/\s+/g,'').toUpperCase();
   const norm = s => compactId(s)
      .replace(/^SH2-/,'SH2-').replace(/^(PN|SNR)G0+(?=\d)/,'$1G').replace(/([+-])0+(?=\d)/g,'$1');
   const html = s => text(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

   // Return decimal degrees, or null for missing/invalid input. Numeric input
   // is degrees; sexagesimal RA without a degree suffix is hours. Stored SOL
   // fields may retain their original strings; geometry uses position().
   function coordinate(value,ra) {
      if(typeof value==='number') {
         if(!Number.isFinite(value)||(!ra&&Math.abs(value)>90))return null;
         return ra?(value%360+360)%360:value;
      }
      let s=text(value).trim().replace(/−/g,'-');
      if(!s)return null;
      if(!ra&&/h/i.test(s))return null;
      if(/^[+-]?\d+(?:\.\d*)?$/.test(s))return coordinate(Number(s),ra);
      s=s.replace(/[°º]/g,'d').replace(/[′’']/g,'m').replace(/[″”"]/g,'s');
      const hours=ra&&!/d/i.test(s),limit=ra?(hours?24:360):90;
      let m=s.match(/^([+-]?)(\d+(?:\.\d*)?)(?:[hd:]|\s+)\s*(\d+(?:\.\d*)?)(?:[m:]|\s+)\s*(\d+(?:\.\d*)?)s?$/i);
      if(!m)return null;
      let a=Number(m[2]),b=Number(m[3]),c=Number(m[4]);
      if(b>=60||c>=60||a>limit||a===limit&&(b!==0||c!==0)||hours&&m[1]==='-')return null;
      let n=(a+b/60+c/3600)*(m[1]==='-'?-1:1)*(hours?15:1);
      return coordinate(n,ra);
   }
   function formatRA(n,precision=2) {
      if(!Number.isFinite(n))return '';
      let scale=Math.pow(10,precision),t=Math.round(((n%360+360)%360)*240*scale)%(86400*scale);
      let h=Math.floor(t/(3600*scale)),m=Math.floor(t%(3600*scale)/(60*scale)),s=t%(60*scale)/scale;
      return String(h).padStart(2,'0')+'h'+String(m).padStart(2,'0')+'m'+s.toFixed(precision).padStart(precision?precision+3:2,'0')+'s';
   }
   function formatDec(n,precision=1) {
      if(!Number.isFinite(n)||Math.abs(n)>90)return '';
      let scale=Math.pow(10,precision),t=Math.round(Math.abs(n)*3600*scale),d=Math.floor(t/(3600*scale)),m=Math.floor(t%(3600*scale)/(60*scale)),s=t%(60*scale)/scale;
      return (n<0?'-':'+')+String(d).padStart(2,'0')+'d'+String(m).padStart(2,'0')+'m'+s.toFixed(precision).padStart(precision?precision+3:2,'0')+'s';
   }
   function position(o) {return {ra:coordinate(o.ra,true),dec:coordinate(o.dec,false)};}
   function precess1875(ra,dec) {
      // IAU 1976 mean-equatorial precession J2000 -> B1875, for Roman's table.
      const t=(2405889.258550475-2451545)/36525,rad=Math.PI/180,as=rad/3600;
      const zeta=(2306.2181*t+.30188*t*t+.017998*t*t*t)*as;
      const z=(2306.2181*t+1.09468*t*t+.018203*t*t*t)*as;
      const theta=(2004.3109*t-.42665*t*t-.041833*t*t*t)*as;
      const a=ra*rad+zeta,d=dec*rad;
      const A=Math.cos(d)*Math.sin(a),B=Math.cos(theta)*Math.cos(d)*Math.cos(a)-Math.sin(theta)*Math.sin(d);
      const C=Math.sin(theta)*Math.cos(d)*Math.cos(a)+Math.cos(theta)*Math.sin(d);
      return {ra:((Math.atan2(A,B)+z)/rad+360)%360,dec:Math.asin(Math.max(-1,Math.min(1,C)))/rad};
   }
   // Roman's boundaries are expressed at B1875, so precess before the lookup.
   // Planning months are a separate user mapping, not a visibility calculation.
   function constellation(ra,dec) {
      if(!Number.isFinite(ra)||!Number.isFinite(dec)||Math.abs(dec)>90)return '';
      let p=precess1875(ra,dec),h=p.ra/15;
      for(let b of ABL_BOUNDARIES)if(h>=b[0]&&h<b[1]&&p.dec>=b[2])return b[3];
      return '';
   }
   function normalizeConstellation(s) {
      s=text(s).trim();
      // Preserve imported names written with earlier catalog spellings.
      if(/^Chamaleon$/i.test(s))return 'Cha';
      if(/^Pisces Austrinus$/i.test(s))return 'PsA';
      // Recognize decomposed accents, plain ASCII and the formerly misencoded
      // label explicitly: host string extensions can differ from ECMAScript
      // Unicode normalization. Displays always use the canonical name above.
      if(/^bo(?:o\u0308?|\u00c3\u00b6)tes$/i.test(s))return 'Boo';
      return Object.keys(ABL_CONSTELLATIONS).find(k=>k.toLowerCase()===s.toLowerCase()||ABL_CONSTELLATIONS[k].toLowerCase()===s.toLowerCase())||'';
   }
   function monthKey(code,ra) {return code==='Ser'?(Number.isFinite(ra)&&ra>=255?'SerCau':'SerCap'):code;}
   function meta(o) {if(!plain(o[EXT]))o[EXT]={};return o[EXT];}
   // Collection metadata owns the object inventory and planning-month map.
   // Object metadata uses the same extension key on each individual target.
   function config(doc) {
      if(!plain(doc[EXT]))doc[EXT]={};
      let c=doc[EXT];c.schemaVersion=2;
      if(!plain(c.constellationMonths))c.constellationMonths=copy(ABL_DEFAULT_MONTHS);
      if(!own(c,'objects'))c.objects=[];
      if(typeof c.unlistedListId!=='string'||!c.unlistedListId)c.unlistedListId=uuid();
      return c;
   }
   // Return one reference per membership, plus one with listId='' for each
   // ungrouped target. Callers needing unique targets should use records().
   function refs(doc) {
      let result=[],listed=new Set;
      for(let id of Object.keys(doc.observingLists))for(let object of doc.observingLists[id].objects){result.push({listId:id,object});listed.add(meta(object).objectId);}
      for(let object of doc[EXT]?.objects||[])if(!listed.has(meta(object).objectId))result.push({listId:'',object});
      return result;
   }
   // Stellarium uses designation as both a label and a lookup key. Preserve
   // our catalog identity separately when the user chooses a different label.
   function catalogIdentifier(o) {
      return text(meta(o).catalogIdentifier||o.designation).trim().replace(/\s+marker$/i,'');
   }
   function setStellariumLabel(o,identifier,label) {
      let m=meta(o);identifier=text(identifier).trim().replace(/\s+marker$/i,'');label=text(label).trim()||identifier;
      o.designation=label;
      if(identifier&&norm(identifier)!==norm(label))m.catalogIdentifier=identifier;else delete m.catalogIdentifier;
      let marker=/marker/i.test(label);
      o.type=marker?'CustomObject':m.catalogClass||(o.type&&o.type!=='CustomObject'?o.type:'Nebula');o.isVisibleMarker=marker;
      return o;
   }
   function identifiers(o,normalize=norm) {
      let m=meta(o),ids=[catalogIdentifier(o),m.catalogMainId].concat(Array.isArray(m.aliases)?m.aliases:[]);
      return ids.filter(x=>typeof x==='string'&&x.trim()).map(normalize);
   }
   // Accept this commonly doubled G in a planetary nebula designation for
   // lookup and review only. Never rewrite a label or broaden same() on load.
   function simbadName(q) {return q.replace(/^PNG\s+G(?=\d{3}\.\d[+-]\d{2}\.\d$)/i,'PN G');}
   function same(a,b) {
      let am=meta(a),bm=meta(b);
      if(am.objectId&&bm.objectId&&am.objectId===bm.objectId)return true;
      let aa=identifiers(a),bb=identifiers(b);
      const primaryA=norm(catalogIdentifier(a)),primaryB=norm(catalogIdentifier(b));
      if(primaryA&&primaryA===primaryB)return true;
      // Arp, HCG and other group identifiers can be shared by distinct members.
      // Require one primary identifier, not just two intersecting alias lists.
      if((primaryA&&bb.indexOf(primaryA)>=0)||(primaryB&&aa.indexOf(primaryB)>=0)){
         let p=position(a),q=position(b);
         if(p.ra===null||p.dec===null||q.ra===null||q.dec===null)return true;
         let dr=Math.abs((p.ra-q.ra+540)%360-180)*Math.cos(p.dec*Math.PI/180);
         if(Math.hypot(dr,p.dec-q.dec)<1/60)return true;
      }
      // Catalogs can assign the same nominal center to distinct dark clouds.
      // Coordinates alone must not merge two differently named targets.
      if(aa.length||bb.length)return false;
      if(a.type==='CustomObject'||b.type==='CustomObject'||(a.type==='Star')!==(b.type==='Star'))return false;
      let p=position(a),q=position(b);
      if(p.ra===null||p.dec===null||q.ra===null||q.dec===null)return false;
      let dr=Math.abs((p.ra-q.ra+540)%360-180)*Math.cos(p.dec*Math.PI/180);
      return Math.hypot(dr,p.dec-q.dec)<1/3600;
   }
   // A check only reads the normalized inventory. Each logical object appears
   // once, irrespective of how many lists refer to it. Keep weak evidence
   // separate from the identifiers used by Add, Edit and import.
   function checkConsistency(doc,blocked=new Map) {
      const groups=['Identifiers','Data issues','Shared aliases','Nearby positions','Shared names'];
      const findings=groups.map(()=>[]),seen=new Set,entries=new Map,limit=500;
      const key=s=>norm(simbadName(text(s).trim()));
      // Use readable catalog spellings in the explanation, never the compact
      // normalized lookup key (which can omit significant-looking zeroes).
      const spelling=(a,k)=>{
         const m=meta(a.o);
         const value=[catalogIdentifier(a.o),m.catalogMainId].concat(m.aliases||[]).find(s=>key(s)===k);
         return simbadName(text(value||k).trim());
      };
      const radians=Math.PI/180,unit=p=>{
         if(!Number.isFinite(p.ra)||!Number.isFinite(p.dec)||Math.abs(p.dec)>90)return null;
         const a=p.ra*radians,d=p.dec*radians;
         return [Math.cos(d)*Math.cos(a),Math.cos(d)*Math.sin(a),Math.sin(d)];
      };
      const distance=(p,q)=>p&&q?2*Math.asin(Math.min(1,Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])/2))*3600/radians:null;
      let limited=false;
      function add(group,a,b,title,reason,listId='',sep=b?distance(a.xyz,b.xyz):null) {
         const pair=b?JSON.stringify([a.id,b.id].sort()):JSON.stringify([a.id,title,listId]);
         if(seen.has(pair))return;
         if(findings[group].length>=limit){limited=true;return;}
         seen.add(pair);
         findings[group].push({group:groups[group],first:a.id,second:b?.id||'',title,reason,sep,listId,key:pair});
      }
      for(const o of config(doc).objects){
         const m=meta(o),id=m.objectId,primary=key(catalogIdentifier(o)),main=key(m.catalogMainId);
         const xyz=unit(position(o)),a={id,o,primary,main,xyz,lists:[],name:norm(m.displayName||o.name||o.nameI18n)};
         entries.set(id,a);
         if(!primary)add(1,a,null,'Missing identifier','Enter an identifier or a name for this position.');
         if(!xyz)add(1,a,null,'Missing position','Enter valid J2000 coordinates or use Look up.');
         else if(m.catalogPosition){
            const sep=distance(xyz,unit(m.catalogPosition));
            if(sep>=60)add(1,a,null,'Position differs','Saved and catalog positions differ by at least 1′. A manually chosen center may be intentional.','',sep);
         }
         if(!validDate(text(m.imagedOn)))add(1,a,null,'Invalid imaging date','Correct the date in Edit object.');
         if(m.angularSize!=null&&!validSize(m.angularSize))add(1,a,null,'Invalid size','Correct the apparent size in Edit object.');
         if(m.manualPositionAngleDeg!=null&&!validPositionAngle(m.manualPositionAngleDeg))add(1,a,null,'Invalid position angle','Enter an angle from 0° up to, but excluding, 180°.');
      }
      for(const [listId,list] of Object.entries(doc.observingLists)){
         const members=new Set;
         for(const o of list.objects){
            const a=entries.get(meta(o).objectId);
            if(members.has(a.id))add(1,a,null,'Repeated membership','Listed more than once in '+list.name+'.',listId);
            else{members.add(a.id);a.lists.push(list.name);}
         }
      }
      // Rejected catalog updates cannot be recovered from the saved metadata.
      // Recheck the proposed identifiers against the current collection.
      for(const [id,proposal] of blocked){
         const a=entries.get(id);if(!a)continue;
         for(const match of proposal.matches){
            const b=entries.get(match.id);
            if(b&&same(proposal.object,b.o))add(0,a,b,'Blocked update','Update catalogs matched '+spelling(b,match.identifier)+' on the second entry. The update was not applied.');
         }
      }
      // Bound the number of results per category so a generic name or a dense
      // field cannot use up the entire review or create a quadratic table.
      function compare(keys,group,visit) {
         const index=new Map;
         for(const a of entries.values())for(const k of new Set(keys(a))){
            if(!k)continue;
            if(!index.has(k))index.set(k,[]);
            const bucket=index.get(k);
            for(const b of bucket){
               if(findings[group].length>=limit){limited=true;return;}
               visit(b,a,k);
            }
            bucket.push(a);
         }
      }
      compare(a=>[a.primary,a.main],0,(a,b,k)=>{
         const sep=distance(a.xyz,b.xyz),conflict=sep!==null&&sep>=60;
         add(0,a,b,conflict?'Identifier conflict':'Matching identifier','Shared catalog identifier '+spelling(a,k)+(conflict?' with positions at least 1′ apart. Check the identification.':'.'));
      });
      // A primary identifier appearing in another entry's aliases is stronger
      // evidence than an alias common to two members of a galaxy group.
      const aliases=a=>Array.isArray(meta(a.o).aliases)?meta(a.o).aliases.map(key):[];
      const primary=new Map;
      for(const a of entries.values())if(a.primary)primary.set(a.primary,a);
      for(const a of entries.values())for(const k of aliases(a)){
         const b=primary.get(k);
         if(b&&b!==a)add(0,a,b,'Identifier in aliases','The first entry lists '+spelling(b,k)+' as an alias. Check the positions.');
      }
      compare(a=>aliases(a).concat(a.main),2,(a,b,k)=>add(2,a,b,'Shared alias','Both entries refer to '+spelling(a,k)+'. Group members can share an alias.'));
      // Index the unit sphere in cells one arcminute wide. Nearby objects are
      // in adjacent cells even at the poles or across the 0 h RA boundary.
      const cells=new Map,step=radians/60;
      positions: for(const a of entries.values())if(a.xyz){
         const [x,y,z]=a.xyz.map(v=>Math.floor(v/step));
         for(let i=x-1;i<=x+1;++i)for(let j=y-1;j<=y+1;++j)for(let k=z-1;k<=z+1;++k)
            for(const b of cells.get(i+','+j+','+k)||[]){
               if(findings[3].length>=limit){limited=true;break positions;}
               if(distance(a.xyz,b.xyz)<60)add(3,b,a,'Nearby positions','Centers are less than 1′ apart. Distinct objects can share the same center.');
            }
         const cell=[x,y,z].join(',');
         if(!cells.has(cell))cells.set(cell,[]);
         cells.get(cell).push(a);
      }
      compare(a=>[a.name],4,(a,b)=>add(4,a,b,'Shared name','The same display name can describe more than one object.'));
      return {groups,entries,issues:findings.flat(),limited,limit};
   }
   // Narrow identity comparisons to plausible matches. same() still decides
   // whether a shared catalog name denotes one object or different group members.
   function objectMatchIndex() {
      const buckets=new Map;
      function keys(o) {
         const ids=identifiers(o),keys=ids.map(id=>'id:'+id);
         if(!ids.length)keys.push('unnamed'); // same() can match these by position alone.
         if(meta(o).objectId)keys.push('uuid:'+meta(o).objectId);
         return keys;
      }
      return {
         add(o,entry) {
            for(const key of keys(o)){
               if(!buckets.has(key))buckets.set(key,new Set);
               buckets.get(key).add(entry);
            }
         },
         candidates(o) {
            const found=new Set;
            for(const key of keys(o))for(const entry of buckets.get(key)||[])found.add(entry);
            return found;
         }
      };
   }
   function linkObjects(doc) {
      const inventory=config(doc),registry=[],canonical=new Map,index=objectMatchIndex();
      // Rebuild shared in-memory objects after parsing or JSON copying. Visit
      // the inventory first so its values take priority over list copies.
      // List-only imports also populate the inventory here. List memberships
      // then reference the canonical objects; JSON serialization duplicates
      // their data because Stellarium requires inline objects in each list.
      for(let o of inventory.objects.concat(Object.values(doc.observingLists).flatMap(l=>l.objects))){
         // Multiple aliases can match. Keep the earliest inventory entry,
         // independently of the order in which the index finds candidates.
         let first=registry.length;
         for(const i of index.candidates(o))if(i<first&&same(registry[i],o))first=i;
         if(first===registry.length){
            let m=meta(o);if(typeof m.objectId!=='string'||!m.objectId)m.objectId=uuid();
            registry.push(o);index.add(o,first);
         }else{
            const match=registry[first];
            if(match!==o&&JSON.stringify(match)!==JSON.stringify(o)){
               Object.assign(match,mergeObjectData(match,o));
               index.add(match,first); // Later copies can use aliases learned by this merge.
            }
         }
         canonical.set(o,registry[first]);
      }
      inventory.objects=registry;
      for(let list of Object.values(doc.observingLists))list.objects=list.objects.map(o=>canonical.get(o));
   }
   function newDocument() {let d={defaultListOlud:'',observingLists:{},shortName:'Observing list for Stellarium',version:'2.1'};config(d);return d;}
   // Validate an independent copy without reconciling object metadata. Single-
   // list imports must choose their scope before copies from other lists can
   // contribute values. File I/O also enforces the serialized-text size limit.
   function validateDocument(raw) {
      if(!plain(raw)||!plain(raw.observingLists))throw Error('This file does not contain Stellarium observingLists.');
      let doc=copy(raw),ids=Object.keys(doc.observingLists);
      if(ids.length>1001)throw Error('This file contains too many lists (limit 1,000 logical lists).');
      const inventory=config(doc);
      if(!Array.isArray(inventory.objects)||inventory.objects.length>100000)throw Error('Invalid collection object inventory (limit 100,000 objects).');
      const validateEntry=(o,label)=>{
         if(!plain(o))throw Error('An invalid object occurs in '+label+'.');
         if(!text(o.designation).trim()&&!text(o.name).trim()&&position(o).ra===null)throw Error('An object has neither a name nor coordinates in '+label+'.');
         let m=meta(o);m.imaged=m.imaged===true;m.imagedOn=text(m.imagedOn);
      };
      for(let o of inventory.objects)validateEntry(o,'the collection');
      for(let id of ids){let list=doc.observingLists[id];
         if(!plain(list)||!Array.isArray(list.objects))throw Error('Invalid object array in list '+id+'.');
         if(list.objects.length>100000)throw Error('A list exceeds the 100,000-object limit.');
         if(typeof list.name!=='string')list.name='Imported list';
         for(let o of list.objects)validateEntry(o,list.name);
         // Absorb the marked export view into the inventory, then remove the
         // view. Its marker, rather than its name, distinguishes it from a
         // user-created list named "Objects without a list".
         if(list[EXT]?.collectionView===true){for(let o of list.objects)inventory.objects.push(o);delete doc.observingLists[id];if(doc.defaultListOlud===id)doc.defaultListOlud='';}
      }
      if(Object.keys(doc.observingLists).length>1000)throw Error('This file contains too many lists (limit 1,000).');
      if(typeof doc.shortName!=='string')doc.shortName='Observing list for Stellarium';
      if(typeof doc.version!=='string')doc.version='2.1';
      return doc;
   }
   // Opening or merging a full collection still restores its shared inventory.
   function normalizeDocument(raw) {
      let doc=validateDocument(raw);
      linkObjects(doc);if(config(doc).objects.length>100000)throw Error('The collection exceeds the 100,000-object limit.');return doc;
   }
   function parseDocument(s) {return normalizeDocument(JSON.parse(text(s).replace(/^\uFEFF/,'')));}
   function parseListImport(s) {return validateDocument(JSON.parse(text(s).replace(/^\uFEFF/,'')));}
   function addList(doc,name) {
      name=text(name).trim();if(!name)throw Error('Enter a list name.');
      let id=uuid();doc.observingLists[id]={name,description:'','creation date':stamp(),'last edit':stamp(),objects:[],sorting:''};return id;
   }
   // Capture every member in the inventory before removing its grouping,
   // including when the caller supplies an ordinary list-only SOL document.
   function deleteList(doc,id){
      if(!own(doc.observingLists,id))return false;
      linkObjects(doc);delete doc.observingLists[id];
      if(doc.defaultListOlud===id)doc.defaultListOlud='';return true;
   }
   // Removing the final membership still leaves the target in the inventory.
   function removeFromList(doc,listId,id){
      let list=doc.observingLists[listId];if(!list)return false;
      linkObjects(doc);let count=list.objects.length;
      list.objects=list.objects.filter(o=>meta(o).objectId!==id);
      if(count===list.objects.length)return false;list['last edit']=stamp();return true;
   }
   // Delete the target from both the inventory and every list membership.
   // Unlike membership removal, this discards object data. The UI must obtain
   // confirmation before calling this operation on the live collection.
   function deleteObject(doc,id){
      linkObjects(doc);let inventory=config(doc),count=inventory.objects.length;
      inventory.objects=inventory.objects.filter(o=>meta(o).objectId!==id);
      if(count===inventory.objects.length)return false;
      for(let list of Object.values(doc.observingLists)){let before=list.objects.length;list.objects=list.objects.filter(o=>meta(o).objectId!==id);if(before!==list.objects.length)list['last edit']=stamp();}
      return true;
   }
   // Work on a copy so validation, new-list creation and removals are atomic.
   // Memberships share stable target IDs; retain complete object metadata.
   function transferObjects(doc,ids,options={}) {
      let mode=options.mode,sourceId=options.sourceId||'',wanted=Array.from(new Set(ids));
      if(!['add','move'].includes(mode))throw Error('Choose Add or Move.');
      if(!wanted.length)throw Error('Select one or more rows first.');
      let next=copy(doc);linkObjects(next);let lists=next.observingLists;
      if(sourceId&&!own(lists,sourceId))throw Error('The source list is no longer available.');
      if(mode==='move'&&!sourceId)throw Error('Select a named source list before moving objects.');
      let pool=sourceId?lists[sourceId].objects:refs(next).map(r=>r.object);
      let selected=wanted.map(id=>pool.find(o=>meta(o).objectId===id));
      if(selected.some(o=>!o))throw Error('Some selected objects are no longer in the source list.');
      let destinationId=options.destinationId||'',created=own(options,'newListName');
      if(created){
         if(destinationId)throw Error('Choose an existing destination or create a new list.');
         let name=text(options.newListName).trim();if(!name)throw Error('Enter a new list name.');
         if(Object.keys(lists).some(id=>text(lists[id].name).trim().toLowerCase()===name.toLowerCase()))throw Error('A list with this name already exists. Select it as the destination.');
         if(Object.keys(lists).length>=1000)throw Error('The collection already contains the maximum of 1,000 lists.');
         destinationId=addList(next,name);
      }else if(!destinationId||!own(lists,destinationId))throw Error('Choose a destination list.');
      if(destinationId===sourceId)throw Error('Choose a destination different from the source list.');
      let destination=lists[destinationId],added=0,alreadyPresent=0;
      for(let o of selected){
         if(destination.objects.some(existing=>same(existing,o))){++alreadyPresent;continue;}
         if(destination.objects.length>=100000)throw Error('The destination exceeds the 100,000-object limit.');
         destination.objects.push(o);++added;
      }
      let moved=mode==='move'?wanted.length:0;
      if(moved){let selectedIds=new Set(wanted);lists[sourceId].objects=lists[sourceId].objects.filter(o=>!selectedIds.has(meta(o).objectId));lists[sourceId]['last edit']=stamp();}
      if(added)destination['last edit']=stamp();
      return {doc:next,destinationId,added,alreadyPresent,moved,created,changed:created||added>0||moved>0};
   }
   // Keep current scalar values, fill missing values, and union
   // extension arrays. Define properties explicitly so imported prototype-like
   // keys remain data rather than changing the prototype of a destination.
   function mergeMissing(current,incoming) {
      const absent=v=>v===undefined||v===null||typeof v==='string'&&!v.trim();
      if(absent(current))return incoming===undefined?current:copy(incoming);
      if(plain(current)&&plain(incoming)){
         let result=copy(current);
         for(let key of Object.keys(incoming)){
            let value=own(result,key)?mergeMissing(result[key],incoming[key]):copy(incoming[key]);
            Object.defineProperty(result,key,{value,enumerable:true,writable:true,configurable:true});
         }
         return result;
      }
      if(Array.isArray(current)&&Array.isArray(incoming)){
         let result=copy(current),seen=new Set(result.map(v=>JSON.stringify(v)));
         for(let value of incoming)if(!seen.has(JSON.stringify(value))){seen.add(JSON.stringify(value));result.push(copy(value));}
         return result;
      }
      return copy(current);
   }
   function mergeText(current,incoming,filters=false) {
      let original=text(current).trim(),parts=original.split(filters?/[;\r\n]+/:/\r?\n/),seen=new Set;
      const key=s=>s.trim().replace(/\s+/g,' ').toLowerCase();
      for(let part of parts)if(key(part))seen.add(key(part));
      let added=[];
      for(let part of text(incoming).split(filters?/[;\r\n]+/:/\r?\n/))if(key(part)&&!seen.has(key(part))){seen.add(key(part));added.push(part.trim());}
      return original+(original&&added.length?(filters?'; ':'\n'):'')+added.join(filters?'; ':'\n');
   }
   // Reconcile the shared object, not just the member of the destination list.
   // Text and aliases accumulate; coordinates, type, dates and explicit manual
   // choices retain the current value when both copies provide one.
   function mergeObjectData(current,incoming) {
      let a=copy(current),b=copy(incoming);consolidateObjectInformation(a);consolidateObjectInformation(b);
      // Resolve the PA on each original record. An explicit blank is a
      // decision, while a size without an angle leaves the PA open.
      const ac=catalogSize(a),bc=catalogSize(b),pa=positionAngle(a,ac);
      const angle=pa.manual||pa.degrees!==null?pa:positionAngle(b,bc);
      const catalogPA=catalogAngle(a,ac)||catalogAngle(b,bc);
      let am=meta(a),bm=meta(b),result=mergeMissing(a,b),m=meta(result);
      if(text(a.designation).trim()&&(own(am,'catalogIdentifier')||own(bm,'catalogIdentifier')))m.catalogIdentifier=catalogIdentifier(a);
      m.objectId=am.objectId||bm.objectId||uuid();
      for(let [field,isRA] of [['ra',true],['dec',false]])if(coordinate(a[field],isRA)===null&&coordinate(b[field],isRA)!==null)result[field]=copy(b[field]);
      const unspecified=v=>!text(v).trim()||/^(?:unknown|unspecified|custom\s*object|catalog object\s*\(\?\))$/i.test(text(v).trim());
      if(unspecified(a.objtype)&&!unspecified(b.objtype))result.objtype=b.objtype;
      let name=text(am.displayName||a.name||a.nameI18n||bm.displayName||b.name||b.nameI18n).trim();
      if(name){result.name=a.name||name;result.nameI18n=a.nameI18n||name;if(own(am,'displayName')||own(bm,'displayName'))m.displayName=name;}
      if(own(am,'notes')||own(bm,'notes'))m.notes=mergeText(cleanNotes(am.notes),cleanNotes(bm.notes));
      if(own(am,'filters')||own(bm,'filters'))m.filters=mergeText(am.filters,bm.filters,true);
      setCatalogInformation(result,mergeObjectInformation(a,b));
      let aliases=[],seen=new Set;
      for(let id of [].concat(am.aliases||[],bm.aliases||[],catalogIdentifier(a),catalogIdentifier(b),am.catalogMainId||[],bm.catalogMainId||[])){
         if(typeof id==='string'&&norm(id)&&norm(id)!==norm(catalogIdentifier(result))&&!seen.has(norm(id))){seen.add(norm(id));aliases.push(id.trim());}
      }
      if(aliases.length||own(am,'aliases')||own(bm,'aliases'))m.aliases=aliases;
      m.imaged=am.imaged===true||bm.imaged===true;
      m.imagedOn=m.imaged?(am.imaged&&text(am.imagedOn).trim()?am.imagedOn:bm.imaged?text(bm.imagedOn):''):'';
      // Sizes and classifications are atomic values: never combine a major
      // axis from one measurement with an incompatible minor axis from another.
      if(own(am,'angularSize'))m.angularSize=copy(am.angularSize);
      else if(validSize(ac))delete m.angularSize;
      if(validSize(ac))m.catalogAngularSize=ac;
      else if(validSize(bc))m.catalogAngularSize=bc;
      // Move embedded manual angles to the independent override so imported
      // dimensions cannot mask a retained catalog angle on reopening.
      if(plain(m.angularSize))delete m.angularSize.positionAngleDeg;
      setCatalogAngle(result,catalogPA);
      if(angle.manual)m.manualPositionAngleDeg=angle.degrees;
      else delete m.manualPositionAngleDeg;
      if(angle.manual&&angle.source==='User measurement')
         m.manualPositionAngleSource='User measurement';
      else delete m.manualPositionAngleSource;
      if(plain(am.targetBand)&&am.targetBand.mode==='manual')m.targetBand=copy(am.targetBand);
      else if(plain(bm.targetBand)&&bm.targetBand.mode==='manual')m.targetBand=copy(bm.targetBand);
      else if(own(am,'targetBand')||own(bm,'targetBand')){m.targetBand={mode:'auto'};m.targetBand.value=targetBand(result).value;}
      return result;
   }
   // A reviewed merge affects precisely the two chosen IDs. Prepare the new
   // object and all memberships before replacing any references. In particular,
   // do not let an alias bridge silently absorb a third entry on the next save.
   function mergeReviewed(doc,keepId,otherId) {
      const inventory=config(doc),objects=inventory.objects,id=o=>meta(o).objectId;
      const keep=objects.find(o=>id(o)===keepId),other=objects.find(o=>id(o)===otherId);
      if(!keep||!other||keep===other)throw Error('Select two different objects in the current collection.');
      const merged=mergeObjectData(keep,other);
      // Never create a center by mixing RA and Dec from different entries.
      const p=position(keep);
      if(p.ra===null||p.dec===null){merged.ra=other.ra;merged.dec=other.dec;}
      validateObject(copy(merged)); // Validate without rounding stored coordinates.
      const center=position(merged);merged.constellation=constellation(center.ra,center.dec);
      const third=objects.find(o=>o!==keep&&o!==other&&same(o,merged));
      if(third)throw Error('The merged identifiers also match '+catalogIdentifier(third)+'. Review that entry first.');
      const updates=[];
      for(const list of Object.values(doc.observingLists)){
         let found=false,rows=[];
         for(const o of list.objects){
            if(id(o)!==keepId&&id(o)!==otherId)rows.push(o);
            else if(!found){rows.push(merged);found=true;}
         }
         if(found)updates.push({list,rows});
      }
      inventory.objects=objects.filter(o=>o!==other).map(o=>o===keep?merged:o);
      for(const {list,rows} of updates){list.objects=rows;list['last edit']=stamp();}
      return merged;
   }
   function removeRepeatedMembership(doc,listId,id) {
      const list=doc.observingLists[listId];
      let found=false;
      const rows=list.objects.filter(o=>{
         if(meta(o).objectId!==id)return true;
         if(found)return false;
         found=true;return true;
      });
      if(rows.length===list.objects.length)return false;
      list.objects=rows;list['last edit']=stamp();return true;
   }
   // Build a copy only after every file validates. A registry indexed by
   // catalog identifiers avoids scanning every object for every membership.
   // Redirects reconcile alias bridges without leaving two canonical objects.
   function importDocuments(doc,raws) {
      const incoming=raws.map(x=>typeof x==='string'?parseDocument(x):normalizeDocument(x));
      let next=normalizeDocument(doc),registry=[],index=objectMatchIndex(),listMembers=new Map,addedLists=0,merged=new Set;
      const root=entry=>{while(entry.parent)entry=entry.parent;return entry;};
      function register(object,existing){
         let candidates=new Set(Array.from(index.candidates(object),root));
         let matches=Array.from(candidates).filter(entry=>same(entry.object,object)).sort((a,b)=>a.order-b.order),entry=matches[0];
         if(!entry){entry={object:mergeObjectData(object,{}),existing,previousLists:new Set,ids:new Set,order:registry.length};registry.push(entry);}
         else{
            for(let other of matches.slice(1)){
               entry.object=mergeObjectData(entry.object,other.object);other.parent=entry;entry.existing=entry.existing||other.existing;
               for(let id of other.ids)entry.ids.add(id);for(let id of other.previousLists)entry.previousLists.add(id);
            }
            entry.object=mergeObjectData(entry.object,object);
            if(!existing&&entry.existing)merged.add(entry);
         }
         entry.ids.add(meta(object).objectId);index.add(entry.object,entry);return entry;
      }
      for(let object of config(next).objects)register(object,true);
      for(let id of Object.keys(next.observingLists)){
         let members=[];for(let object of next.observingLists[id].objects){let entry=register(object,true);entry.previousLists.add(id);members.push(entry);}
         listMembers.set(id,members);
      }
      for(let source of incoming){
         for(let key of Object.keys(source))if(key!=='observingLists'){
            let incomingValue=source[key];if(key===EXT){incomingValue=copy(incomingValue);delete incomingValue.objects;delete incomingValue.unlistedListId;}
            let value=own(next,key)?mergeMissing(next[key],incomingValue):copy(incomingValue);
            Object.defineProperty(next,key,{value,enumerable:true,writable:true,configurable:true});
         }
         for(let object of config(source).objects)register(object,false);
         for(let id of Object.keys(source.observingLists)){
            let list=source.observingLists[id];
            if(!own(next.observingLists,id)){
               let fresh=copy(list);fresh.objects=[];
               Object.defineProperty(next.observingLists,id,{value:fresh,enumerable:true,writable:true,configurable:true});listMembers.set(id,[]);++addedLists;
            }else{
               let old=next.observingLists[id],mergedList=mergeMissing(old,Object.assign({},list,{objects:[]}));
               mergedList.description=mergeText(old.description,list.description);next.observingLists[id]=mergedList;
            }
            for(let object of list.objects)listMembers.get(id).push(register(object,false));
         }
      }
      if(Object.keys(next.observingLists).length>1000)throw Error('The merged collection would exceed 1,000 lists.');
      let duplicatesRemoved=0,addedMemberships=0;
      for(let [id,members] of listMembers){
         let seen=new Set,objects=[];
         for(let entry of members){entry=root(entry);if(seen.has(entry)){++duplicatesRemoved;continue;}seen.add(entry);objects.push(entry.object);if(!entry.previousLists.has(id))++addedMemberships;}
         if(objects.length>100000)throw Error('A merged list would exceed 100,000 objects.');
         next.observingLists[id].objects=objects;next.observingLists[id]['last edit']=stamp();
      }
      let roots=registry.filter(entry=>!entry.parent),idMap=Object.create(null);
      if(roots.length>100000)throw Error('The merged collection would exceed 100,000 objects.');
      config(next).objects=roots.map(entry=>entry.object);
      for(let entry of registry)for(let id of entry.ids)idMap[id]=meta(root(entry).object).objectId;
      cleanDocumentNotes(next);
      return {doc:next,addedLists,addedObjects:roots.filter(entry=>!entry.existing).length,addedMemberships,
         mergedObjects:new Set(Array.from(merged).map(root)).size,duplicatesRemoved,idMap};
   }

   // Reconcile only entries within one selected source scope. Inline list data
   // must not inherit fields from another list or the source inventory. For an
   // ungrouped import, compare identities to exclude listed inventory objects
   // without first merging those objects' metadata with the other lists.
   function importListObjects(doc,listId) {
      let objects;
      if(listId!==undefined)objects=doc.observingLists[listId].objects;
      else{
         let listed=Object.values(doc.observingLists).flatMap(l=>l.objects);
         objects=config(doc).objects.filter(o=>!listed.some(other=>same(o,other)));
      }
      let isolated=newDocument();config(isolated).objects=objects;
      return config(normalizeDocument(isolated)).objects;
   }
   // Count each list independently: preparing the selector must not merge data
   // across lists. Keep IDs distinct even when two lists share a display name.
   function importListChoices(doc) {
      let choices=Object.keys(doc.observingLists).map(id=>({sourceListId:id,name:doc.observingLists[id].name,count:importListObjects(doc,id).length}));
      let unlisted=importListObjects(doc);
      if(unlisted.length)choices.push({sourceUnlisted:true,name:'Objects without a list',count:unlisted.length});
      return choices;
   }
   // Validate the destination without creating a list or changing collection
   // data. The dialog and model share this validation so rejected names remain
   // editable and programmatic imports enforce the same requirements.
   function importListDestination(doc,options={}) {
      let created=own(options,'newListName'),id=options.destinationId||'',name='';
      if(created){
         if(id)throw Error('Choose an existing destination or create a new list.');
         name=text(options.newListName).trim();if(!name)throw Error('Enter a new list name.');
         if(Object.values(doc.observingLists).some(l=>text(l.name).trim().toLowerCase()===name.toLowerCase()))throw Error('A list with this name already exists. Select it as the destination or enter a different name.');
         if(Object.keys(doc.observingLists).length>=1000)throw Error('The collection already contains the maximum of 1,000 lists.');
      }else{
         if(!id||!own(doc.observingLists,id))throw Error('Choose a destination list.');
         name=doc.observingLists[id].name;
      }
      return {id,name,created};
   }
   // Import only the chosen source membership into one destination. Build a
   // minimal import document so other source lists, unselected inventory and
   // source collection settings cannot enter the current collection. Delegate
   // object reconciliation to the same merge used by ordinary list imports.
   function importObjectsAsList(doc,raw,options={}) {
      let source=typeof raw==='string'?parseListImport(raw):validateDocument(raw),choices=importListChoices(source),choice;
      if(options.sourceUnlisted===true&&own(options,'sourceListId'))throw Error('Choose one list from the import file.');
      if(options.sourceUnlisted===true)choice=choices.find(c=>c.sourceUnlisted);
      else if(own(options,'sourceListId'))choice=choices.find(c=>own(c,'sourceListId')&&c.sourceListId===options.sourceListId);
      else if(choices.length===1)choice=choices[0];
      if(!choice)throw Error(choices.length?'Choose a list from the import file.':'This file contains no lists or objects to import.');
      let destination=importListDestination(doc,options),id=destination.id;
      if(destination.created)do{id=uuid();}while(own(doc.observingLists,id));
      let objects=importListObjects(source,choice.sourceUnlisted?undefined:choice.sourceListId);
      let prepared=newDocument();config(prepared).constellationMonths={};config(prepared).objects=objects.slice();
      Object.defineProperty(prepared.observingLists,id,{enumerable:true,writable:true,configurable:true,value:{name:destination.name,description:'','creation date':stamp(),'last edit':stamp(),objects:objects.slice(),sorting:''}});
      let result=importDocuments(doc,[prepared]),ids=Array.from(new Set(objects.map(o=>result.idMap[meta(o).objectId]||meta(o).objectId)));
      return Object.assign(result,{destinationId:id,destinationName:destination.name,sourceName:choice.name,objectIds:ids,importedCount:ids.length,destinationCount:records(result.doc,id).length});
   }

   // Build a separate SOL document. Omitted/null ids exports the collection;
   // an array selects named lists and must also restrict the saved inventory,
   // otherwise a partial export would include unrelated collection objects.
   function exportDocument(doc,ids) {
      let d=copy(doc);linkObjects(d);
      if(ids){
         for(let id of Object.keys(d.observingLists))if(ids.indexOf(id)<0)delete d.observingLists[id];
         if(!Object.keys(d.observingLists).length)throw Error('Select at least one list to export.');
         let wanted=new Set(Object.values(d.observingLists).flatMap(l=>l.objects.map(o=>meta(o).objectId)));
         config(d).objects=config(d).objects.filter(o=>wanted.has(meta(o).objectId));
      }
      if(!own(d.observingLists,d.defaultListOlud))d.defaultListOlud='';
      cleanDocumentNotes(d);consolidateDocumentInformation(d);
      // Persist a classification snapshot on the export copy. Automatic
      // values are recalculated from metadata; viewing never dirties a list.
      for(let r of refs(d)){let c=targetBand(r.object);meta(r.object).targetBand={mode:c.mode,value:c.value};}
      let unlisted=refs(d).filter(r=>!r.listId).map(r=>r.object);
      // Expose ungrouped targets to Stellarium through a marked observing list.
      // normalizeDocument() restores them as ungrouped objects when reopened.
      // An empty collection still needs one observing list for SOL export.
      if(!ids&&(unlisted.length||!Object.keys(d.observingLists).length)){
         let id=config(d).unlistedListId;while(own(d.observingLists,id))id=uuid();config(d).unlistedListId=id;
         d.observingLists[id]={name:'Objects without a list',description:'Collection objects without a logical list membership.',objects:unlisted,sorting:'',[EXT]:{collectionView:true}};
         if(!d.defaultListOlud)d.defaultListOlud=id;
      }
      return d;
   }
   // Export the supplied IDs once each in a new Stellarium list, including
   // ungrouped targets. The UI resolves checks versus highlighted rows before
   // calling this function; neither selection state is persisted here.
   function exportObjects(doc,ids) {
      let d=copy(doc);linkObjects(d);let wanted=new Set(ids),seen=new Set,objects=[];
      for(let r of refs(d)){let id=meta(r.object).objectId;if(wanted.has(id)&&!seen.has(id)){seen.add(id);objects.push(r.object);}}
      if(!objects.length)throw Error('Check at least one object to export.');
      d.observingLists={};config(d).objects=objects;let id=addList(d,'Selected objects');d.observingLists[id].objects=objects;d.defaultListOlud=id;return exportDocument(d);
   }
   // Apply an object-metadata patch, including notes or imaging state, through
   // the collection references. Ungrouped targets are updated too; timestamps
   // change only on lists that contain the target.
   function setState(doc,id,patch) {
      let count=0;
      for(let r of refs(doc))if(id instanceof Set?id.has(meta(r.object).objectId):meta(r.object).objectId===id){
         for(let k of Object.keys(patch))meta(r.object)[k]=k==='notes'?cleanNotes(patch[k]):copy(patch[k]);
         r.listId&& (doc.observingLists[r.listId]['last edit']=stamp());++count;
      }
      return count;
   }
   // Keep the matching entry and its memberships with the validation error.
   // The UI can explain an alias match and navigate to it without adding,
   // merging, or overwriting any object data.
   function duplicateMatches(doc,object) {
      let matches=[];
      for(let r of refs(doc))if(same(r.object,object)){
         let id=meta(r.object).objectId,match=matches.find(m=>id?m.id===id:m.object===r.object);
         if(!match){
            let incoming=identifiers(object),stored=identifiers(r.object);
            match={id,object:r.object,listIds:[],listNames:[],identifier:stored.find(v=>incoming.includes(v))||''};matches.push(match);
         }
         if(r.listId&&!match.listIds.includes(r.listId)){match.listIds.push(r.listId);match.listNames.push(text(doc.observingLists[r.listId].name));}
      }
      return matches;
   }
   function validateNewObject(doc,listId,object) {
      let matches=duplicateMatches(doc,object);
      if(matches.length){
         let names=Array.from(new Set(matches.reduce((a,m)=>a.concat(m.listNames),[])));
         let entries=matches.map(m=>objectHeading(catalogIdentifier(m.object),meta(m.object).displayName||m.object.name));
         let error=Error('This object is already in the collection'+(names.length?', in '+names.join(', '):', without a list membership')+'. Existing entry: '+entries.join('; ')+'.');
         error.code='ABL_DUPLICATE_OBJECT';error.matches=matches;throw error;
      }
      if(listId&&!doc.observingLists[listId])throw Error('The selected list is no longer available.');
   }
   function addObject(doc,listId,object) {
      validateNewObject(doc,listId,object);let l=doc.observingLists[listId];
      let o=copy(object);consolidateObjectInformation(o);if(!meta(o).objectId)meta(o).objectId=uuid();
      if(own(meta(o),'notes'))meta(o).notes=cleanNotes(meta(o).notes);
      if(config(doc).objects.length>=100000)throw Error('The collection already contains 100,000 objects.');
      config(doc).objects.push(o);if(l){l.objects.push(o);l['last edit']=stamp();}return o;
   }
   function replaceObject(doc,id,replacement,listIds) {
      let others=refs(doc).filter(r=>meta(r.object).objectId!==id);
      if(others.some(r=>same(r.object,replacement))){
         const e=Error('That identifier belongs to another object. Edit the existing object instead.');
         e.code='ABL_DUPLICATE_OBJECT';throw e;
      }
      // Validate the complete membership change before replacing metadata.
      // Omitted listIds retains memberships for callers that edit data only.
      let memberships=listIds===undefined?null:new Set(listIds),target;
      if(memberships){
         target=refs(doc).find(r=>meta(r.object).objectId===id)?.object;
         if(!target)throw Error('The object is no longer in the collection.');
         for(let listId of memberships){let list=doc.observingLists[listId];
            if(!list)throw Error('A selected list is no longer available.');
            if(list.objects.length>=100000&&!list.objects.some(o=>meta(o).objectId===id))throw Error('A selected list exceeds the 100,000-object limit.');}
      }
      replacement=copy(replacement);consolidateObjectInformation(replacement);
      for(let r of refs(doc))if(meta(r.object).objectId===id){let old=r.object;
         delete old.description;delete meta(old).description;
         for(let k of Object.keys(replacement))old[k]=copy(replacement[k]);
         if(own(meta(old),'notes'))meta(old).notes=cleanNotes(meta(old).notes);
         meta(old).objectId=id;if(r.listId)doc.observingLists[r.listId]['last edit']=stamp();}
      if(memberships){
         // Keep the inventory reference even when the final membership is
         // unchecked. Newly selected lists share that same edited object.
         let inventory=config(doc).objects;if(!inventory.some(o=>meta(o).objectId===id))inventory.push(target);
         for(let listId of Object.keys(doc.observingLists)){let list=doc.observingLists[listId],present=list.objects.some(o=>meta(o).objectId===id);
            if(memberships.has(listId)&&!present){list.objects.push(target);list['last edit']=stamp();}
            else if(!memberships.has(listId)&&present){list.objects=list.objects.filter(o=>meta(o).objectId!==id);list['last edit']=stamp();}
         }
      }
   }
   // objtype is the astronomical classification. Stellarium's type field is
   // a selection category: "Nebula" also covers galaxies and star clusters,
   // and "CustomObject" says only that the entry is a coordinate marker.
   function objectType(o) {
      let manual=plain(o[EXT])?text(o[EXT].manualObjectType).trim():'';
      if(manual)return manual;
      let label=text(o.objtype).trim();
      // Decode cached SIMBAD fallback labels as well as raw catalog codes.
      // This lets saved entries benefit from newly recognized types offline.
      let info=catalogTypeInfo(label);if(info)return info.label;
      label=label.replace(/^Catalog object\s*\(([^()]+)\)$/i,'$1').trim();
      if(label&&!/^(?:custom\s*object|coordinate marker|unknown|unspecified)$/i.test(label))
         return own(TYPES,label)?TYPES[label]:label.charAt(0).toUpperCase()+label.slice(1);
      let category=text((plain(o[EXT])?o[EXT].catalogClass:'')||o.type).trim();
      if(category==='Nebula')return 'Deep-sky object';
      if(!category||category==='CustomObject')return 'Unspecified';
      return category.replace(/([a-z])([A-Z])/g,'$1 $2');
   }
   // Suggestions are a convenience, not a closed classification scheme.
   // Include saved custom labels so they can be reused for another target.
   function objectTypeChoices(doc) {
      let values=['Unspecified','Deep-sky object','Emission nebula','Integrated flux nebula (IFN)','Asterism'].concat(Object.values(TYPES),records(doc).map(r=>r.objectType)),seen=new Set;
      return values.filter(value=>{let key=value.toLowerCase();if(seen.has(key))return false;seen.add(key);return true;}).sort((a,b)=>a.localeCompare(b));
   }
   // Re-evaluation is explicit: viewing an object never replaces a manual type.
   // Match physical classifications, not filter names or catalog-number prefixes.
   // Paths express compatible refinements; unrelated/sibling types need review.
   function reevaluateObjectType(o) {
      const definitions=[
         ['Deep-sky object','',/deep[ -]sky object/i],['Nebula','nebula',/\bnebula(?:e)?\b|\bnebel\b/i],
         ['Planetary nebula','nebula/planetary',/\bplanetary nebula(?:e)?\b|\bplanetarisch\w* nebel\b/i],
         ['Emission nebula','nebula/emission',/\bemission[ -]nebula(?:e)?\b|\bemissionsnebel\b/i],
         ['H II region','nebula/emission/hii',/\bH\s*II[ -]regions?\b|\bionized hydrogen region\b/i],
         ['Reflection nebula','nebula/reflection',/\breflection[ -]nebula(?:e)?\b|\breflexionsnebel\b/i],
         ['Dark nebula','nebula/dark',/\bdark[ -]nebula(?:e)?\b|\bdunkelnebel\b/i],
         ['Integrated flux nebula (IFN)','nebula/ifn',/\bintegrated[ -]flux[ -]nebula(?:e)?\b|\bIFN\b/i],
         ['Molecular cloud','nebula/molecular',/\bmolecular[ -]cloud\b|\bmolek[üu]lwolke\b/i],
         ['Supernova remnant','nebula/snr',/\bsupernova[ -]remnants?\b|\bSNR\b|\bsupernova[üu]berrest\b/i],
         ['Star cluster','cluster',/\b(?:star|stellar)[ -]cluster\b|\bsternhaufen\b/i],
         ['Open cluster','cluster/open',/\bopen(?: star)?[ -]cluster\b|\boffen\w* sternhaufen\b/i],
         ['Globular cluster','cluster/globular',/\bglobular(?: star)?[ -]cluster\b|\bkugelsternhaufen\b/i],
         ['Galaxy','galaxy',/\bgalax(?:y|ies)\b|\bgalaxie\b/i],
         ['Spiral galaxy','galaxy/spiral',/\bspiral[ -]galaxy\b|\bspiralgalaxie\b/i],
         ['Barred spiral galaxy','galaxy/spiral/barred',/\bbarred[ -]spiral[ -]galaxy\b|\bbalkenspiralgalaxie\b/i],
         ['Elliptical galaxy','galaxy/elliptical',/\belliptical[ -]galaxy\b/i],
         ['Lenticular galaxy','galaxy/lenticular',/\blenticular[ -]galaxy\b/i],
         ['Irregular galaxy','galaxy/irregular',/\birregular[ -]galaxy\b/i],
         ['Galaxy group','galaxy-system/group',/\b(?:galaxy group|group of galaxies)\b/i],
         ['Galaxy cluster','galaxy-system/cluster',/\b(?:galaxy cluster|cluster of galaxies)\b/i],
         ['Star','star',/\bstar\b|\bstern\b/i]
      ];
      const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
      for(let label of Object.values(TYPES))if(!definitions.some(d=>d[0]===label)){
         let base=definitions.find(d=>d[0].toLowerCase()===label.replace(/ candidate$/i,'').toLowerCase());
         let path=base?base[1]:/galaxy|galactic|blazar|quasar|BL Lac/i.test(label)?'galaxy/'+label.toLowerCase():/star/i.test(label)?'star/'+label.toLowerCase():label.toLowerCase();
         definitions.push([label,path,new RegExp('\\b'+escape(label)+'\\b','i')]);
      }
      let candidates=[];
      const add=(value,source,structured=false)=>{
         for(let line of text(value).split(/\r?\n|;|[.!](?:\s+|$)/)){
            line=line.trim();if(!line)continue;
            if(!structured&&/^(?:SIMBAD identifier|Morphology|Spectral type|Angular size|V magnitude)\s*:/i.test(line))continue;
            // A sentence about a neighbour, a rejected type, or equipment is
            // not evidence for the target's own physical classification.
            if(!structured&&/\b(?:not|without|no|nicht|kein\w*|nearby|next to|background|foreground|companion|field of view|guide star|rather than|instead of)\b/i.test(line))continue;
            let code=line.replace(/^(?:object type|type|classification)\s*:\s*/i,'').replace(/^Catalog object\s*\(([^)]+)\)$/i,'$1');
            let info=catalogTypeInfo(code),recognized=info?info.label:line,exact=!!info,found=[];
            for(let definition of definitions){
               // A complete catalog label is unambiguous. Do not interpret
               // "star" inside a named class as competing classification.
               if(exact&&definition[0]!==recognized)continue;
               let match=exact?[recognized]:recognized.match(definition[2]);if(match)found.push({type:definition[0],path:definition[1],start:match.index||0,end:(match.index||0)+match[0].length});
            }
            // Do not also interpret "star" inside "star cluster" or "galaxy"
            // inside "galaxy cluster" as independent competing evidence.
            found=found.filter(a=>!found.some(b=>a!==b&&b.start<=a.start&&b.end>=a.end&&(b.end-b.start>a.end-a.start)));
            for(let candidate of found){
               let uncertain=/\b(?:candidate|possible|possibly|suspected|probable|perhaps)\b|\?/i.test(recognized)||(code.endsWith('?')&&code!=='?');
               if(uncertain&&!/candidate/i.test(candidate.type))candidate.type+=' candidate';
               candidates.push(Object.assign(candidate,{source,evidence:line,structured,uncertain,exact}));
            }
         }
      };
      add(o.objtype,'Catalog type',true);
      add(catalogInformation(o),'Catalog information');
      let m=plain(o[EXT])?o[EXT]:{};if(m.catalogSummary&&m.catalogSummary!==catalogInformation(o))add(m.catalogSummary,'Retrieved catalog information');
      add(m.notes,'Comments');
      // Generic classifications may be refined, but candidate status is not
      // upgraded to confirmed merely because a broader label also matches.
      let specific=candidates.filter(a=>!candidates.some(b=>a.path!==b.path&&(!a.path||b.path.startsWith(a.path+'/'))));
      let paths=Array.from(new Set(specific.map(c=>c.path)));
      if(!paths.length)return {type:'',reason:'No recognizable object type in the available information.',evidence:[]};
      if(paths.length>1)return {type:'',reason:'Conflicting types: '+Array.from(new Set(specific.map(c=>c.type))).join(', ')+'. Choose the type manually.',evidence:specific};
      specific.sort((a,b)=>Number(b.structured)-Number(a.structured)||Number(b.uncertain)-Number(a.uncertain));
      let chosen=specific[0];return {type:chosen.type,reason:chosen.source+': '+chosen.evidence,evidence:specific};
   }
   // Remove hollow-circle glyphs and generated month/constellation source
   // headings. Whole-line removal matches only that heading format; other
   // bracketed notes, degree symbols and remaining line breaks are preserved.
   function cleanNotes(notes) {
      return text(notes).replace(/^[ \t]*[○◯][ \t]*/gm,'').replace(/[○◯]/g,'')
         .replace(/^[ \t]*\[[^\]\r\n]+\/[^\]\r\n]+;[ \t]*source line[ \t]+\d+[ \t]*\][ \t]*(?:\r\n|\r|\n|$)/gmi,'');
   }
   function cleanDocumentNotes(doc) {
      let count=0;
      for(let r of refs(doc)){let m=meta(r.object);if(own(m,'notes')){
         let cleaned=cleanNotes(m.notes);if(cleaned!==m.notes){m.notes=cleaned;++count;}
      }}
      return count;
   }
   // The compact column uses the same persisted cleanup as the editor.
   function commentText(notes) {
      return cleanNotes(notes).replace(/\r\n|\r/g,'\n').trim();
   }
   // The editable information field combines imported descriptive prose with
   // catalog facts. Deduplicate whole lines only, preserving distinct facts.
   // Type labels and their prefixed forms share one key ("Galaxy"/"Type: Galaxy").
   function informationKey(line) {
      let value=text(line).trim().replace(/^(?:object type|type|classification)\s*:\s*/i,'');
      let info=catalogTypeInfo(value);if(info)value=info.label;
      return value.replace(/\s+/g,' ').replace(/\.$/,'').toLowerCase();
   }
   function informationText(...parts) {
      let lines=[],seen=new Set;
      for(let part of parts)for(let line of text(part).replace(/\r\n|\r/g,'\n').split('\n')){
         line=line.trim();if(!line)continue;
         // Replace only a whole generated type line, never a code embedded in
         // personal prose. The normalized key also deduplicates its long name.
         let generated=line.match(/^((?:object type|type|classification)\s*:\s*)?(Catalog object\s*\([^()]+\))$/i);
         if(generated){let info=catalogTypeInfo(generated[2]);if(info)line=(generated[1]||'')+info.label;}
         let key=informationKey(line);
         if(!seen.has(key)){seen.add(key);lines.push(line);}
      }
      return lines.join('\n');
   }
   function fetchedCatalogInformation(o) {
      let m=plain(o[EXT])?o[EXT]:{};return informationText(m.catalogSummary||o.objtype);
   }
   function catalogInformation(o) {
      let m=plain(o[EXT])?o[EXT]:{};
      return informationText(own(m,'catalogInformation')?m.catalogInformation:fetchedCatalogInformation(o),m.description,o.description);
   }
   function consolidateObjectInformation(o) {
      let m=meta(o),before=JSON.stringify(o),hadOverride=own(m,'catalogInformation'),value=catalogInformation(o);
      if(own(m,'catalogSummary'))m.catalogSummary=informationText(m.catalogSummary);
      delete m.description;delete o.description;
      if(hadOverride||value!==fetchedCatalogInformation(o))m.catalogInformation=value;
      return JSON.stringify(o)!==before;
   }
   function consolidateDocumentInformation(doc) {
      let count=0;for(let r of refs(doc))if(consolidateObjectInformation(r.object))++count;return count;
   }
   function setCatalogInformation(o,value) {
      let m=meta(o),wasBlank=own(m,'catalogInformation')&&m.catalogInformation==='';
      value=informationText(value);delete m.description;delete o.description;
      if(value===fetchedCatalogInformation(o)&&!(wasBlank&&value===''))delete m.catalogInformation;
      else m.catalogInformation=value;
   }
   // On import, current structured catalog facts win conflicts while distinct
   // descriptive lines accumulate. An explicitly cleared field remains empty.
   function mergeObjectInformation(current,incoming) {
      let am=meta(current);if(own(am,'catalogInformation')&&am.catalogInformation==='')return '';
      let first=catalogInformation(current),known=new Set,lines=first?first.split('\n'):[];
      const hasType=o=>!!text(o.objtype).trim()&&!/^(?:unknown|unspecified|custom\s*object|catalog object\s*\(\?\))$/i.test(text(o.objtype).trim());
      // A missing type may be filled by the import; do not retain its old
      // placeholder as a competing description of the newly classified object.
      if(!hasType(current)&&hasType(incoming))lines=lines.filter(line=>informationKey(line)!==informationKey(current.objtype));
      const field=line=>{let m=line.match(/^(SIMBAD identifier|Morphology|Spectral type|Angular size(?: \(arcmin\))?|V magnitude)\s*:/i);return m?m[1].toLowerCase():'';};
      for(let line of lines)if(field(line))known.add(field(line));
      for(let line of catalogInformation(incoming).split('\n')){
         if(hasType(current)&&informationKey(line)===informationKey(incoming.objtype)&&informationKey(current.objtype)!==informationKey(incoming.objtype))continue;
         let key=field(line);if(key&&known.has(key))continue;if(key)known.add(key);lines.push(line);
      }
      return informationText(lines.join('\n'));
   }

   // Angular dimensions are always stored in arcminutes. Stellarium's fov
   // is a view setting, not an object measurement, and must never be used here.
   function validSize(size) {
      return plain(size)&&Number.isFinite(size.majorArcmin)&&size.majorArcmin>0&&size.majorArcmin<=10800&&
         (size.minorArcmin===null||size.minorArcmin===undefined||Number.isFinite(size.minorArcmin)&&size.minorArcmin>0&&size.minorArcmin<=size.majorArcmin);
   }
   function parseAngularSize(value,source='SIMBAD') {
      // SIMBAD ASCII: major minor position-angle, followed by band/quality/ref.
      // Tildes denote unavailable values, never zero-sized objects.
      let tokens=text(value).trim().split(/\s+/),major=Number(tokens[0]),minor=tokens[1]===undefined||tokens[1]==='~'?null:Number(tokens[1]);
      let size={majorArcmin:major,minorArcmin:minor,source};
      if(!validSize(size))return null;
      let angle=Number(tokens[2]);if(tokens[2]!=='~'&&Number.isFinite(angle)&&angle>=0&&angle<180)size.positionAngleDeg=angle;
      size.catalogValue=text(value).trim();return size;
   }
   function catalogSize(o) {
      let m=plain(o[EXT])?o[EXT]:{};
      if(own(m,'catalogAngularSize'))return validSize(m.catalogAngularSize)?copy(m.catalogAngularSize):null;
      // Existing SIMBAD summaries already identify their units explicitly.
      let line=text(m.catalogSummary).match(/^Angular size \(arcmin\):\s*(.+)$/m);
      if(!line)return null;
      const formatted=line[1].match(/^([\d.]+)(?:\s*×\s*([\d.]+))?(?:\s*·\s*PA\s*([\d.]+)°)?$/);
      return parseAngularSize(formatted?[formatted[1],formatted[2]||'~',formatted[3]||'~'].join(' '):line[1]);
   }
   // Angle and dimensions have independent overrides. In particular 0° means
   // north, while a deliberately blank manual angle suppresses the catalog PA.
   function validPositionAngle(v){return Number.isFinite(v)&&v>=0&&v<180;}
   function manualPositionAngle(value){
      const s=text(value).trim().replace(',','.'),n=Number(s);
      if(!s)return null;
      if(!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(s)||!validPositionAngle(n))
         throw Error('Enter a position angle from 0° up to, but excluding, 180°, or leave it blank if unknown.');
      return n;
   }
   // A position angle can come from a different catalog than the dimensions.
   // Store it separately only when the size record cannot supply that value
   // and source. Existing SOL files with just a size record need no migration.
   function catalogAngle(o,catalog=catalogSize(o)){
      const separate=o[EXT]?.catalogPositionAngle;
      if(validPositionAngle(separate?.degrees))return separate;
      if(!validPositionAngle(catalog?.positionAngleDeg))return null;
      const angle={degrees:catalog.positionAngleDeg,source:catalog.source||'Catalog'};
      if(catalog.bibcode)angle.bibcode=catalog.bibcode;
      return angle;
   }
   function setCatalogAngle(o,angle){
      const m=meta(o),size=catalogSize(o);
      if(!validPositionAngle(angle?.degrees)||size?.positionAngleDeg===angle.degrees&&
         (size.source||'Catalog')===angle.source&&size.bibcode===angle.bibcode)delete m.catalogPositionAngle;
      else m.catalogPositionAngle=copy(angle);
   }
   function positionAngle(o,catalog=catalogSize(o)){
      const m=o[EXT]||{},override=own(m,'manualPositionAngleDeg');
      // Imported dimensions can already include an angle. A subsequent manual
      // override can be stored even when no diameter has been measured yet.
      const manual=override||validPositionAngle(m.angularSize?.positionAngleDeg);
      const angle=catalogAngle(o,catalog);
      const value=override?m.manualPositionAngleDeg:manual?m.angularSize.positionAngleDeg:angle?.degrees;
      const measured=override&&validPositionAngle(value)&&m.manualPositionAngleSource==='User measurement';
      return {degrees:validPositionAngle(value)?value:null,manual,source:measured?'User measurement':manual?'Manual':angle?.source||'Catalog'};
   }
   function angularSize(o,catalog=catalogSize(o),angle=positionAngle(o,catalog)) {
      const m=o[EXT]||{},size=own(m,'angularSize')?(validSize(m.angularSize)?copy(m.angularSize):null):catalog;
      if(size){
         if(angle.degrees===null)delete size.positionAngleDeg;
         else size.positionAngleDeg=angle.degrees;
      }
      return size;
   }
   function sizeText(size) {
      if(!validSize(size))return 'Unknown';
      let f=n=>String(Number(n.toPrecision(6)))+'′';
      return f(size.majorArcmin)+(size.minorArcmin?' × '+f(size.minorArcmin):'');
   }
   function manualSize(major,minor) {
      major=text(major).trim();minor=text(minor).trim();
      if(!major&&!minor)return null;
      if(!major)throw Error('For a single diameter, enter the size in Major and leave Minor blank.');
      // Only manual input accepts either order. The position angle always
      // describes the longer axis and is independent of the entry order.
      const size={majorArcmin:Number(major),minorArcmin:minor?Number(minor):null,source:'Manual'};
      if(size.minorArcmin!==null&&size.minorArcmin>size.majorArcmin)
         [size.majorArcmin,size.minorArcmin]=[size.minorArcmin,size.majorArcmin];
      if(!validSize(size))throw Error('Enter positive diameters up to 10800 arcminutes. Minor is optional. Leave both fields blank for an unknown size.');
      return size;
   }
   function chartFraming(o,sky=false) {
      let size=angularSize(o),requested=size?1.5*size.majorArcmin:30;
      let field=Math.ceil(Math.max(sky?1:5,Math.min(sky?1800:120,requested))*100)/100;
      return {field,sky:size?Math.ceil(Math.max(.1,Math.min(120,4*field/60))*100)/100:30,
         size:sizeText(size),known:!!size,limited:requested>field};
   }
   // The finder starts with useful surrounding sky even for compact or
   // unmeasured targets. Sizes are stored in arcminutes; coverage is degrees.
   function defaultSkyCoverage(o) {
      let size=angularSize(o);
      return Math.ceil(Math.min(120,Math.max(45,size?size.majorArcmin/60:45))*100)/100;
   }
   function defaultInsetCoverage(o,sky) {
      let size=angularSize(o);
      return Math.max(.1,Math.round(Math.min(sky/2,size?size.majorArcmin/60*2.5:2)*100)/100);
   }
   // Stellarium/SkyChart outlines.dat: J2000 RA in hours, Dec in degrees,
   // then start/vertex/end. Preserve open contours and separate components;
   // never infer a boundary from a catalog's ellipse or an image texture.
   function parseOutlines(source) {
      if(typeof source!=='string'||source.length>16*1024*1024)throw Error('The contour file is empty or exceeds 16 MiB.');
      let outlines=[],active=null,vertices=0;
      source.replace(/^\uFEFF/,'').split(/\r?\n/).forEach((line,index)=>{
         line=line.trim();if(!line||line.startsWith('#'))return;
         let m=line.match(/^([+-]?[\d.]+)\s+([+-]?[\d.]+)\s+(start|vertex|end)(?:\s+(.*))?$/i);
         const fail=()=>{throw Error('Invalid contour data at line '+(index+1)+'. Choose a Stellarium/SkyChart outlines.dat file.');};
         if(!m)fail();let ra=Number(m[1]),dec=Number(m[2]),command=m[3].toLowerCase();
         if(!Number.isFinite(ra)||ra<0||ra>24||!Number.isFinite(dec)||dec< -90||dec>90)fail();
         if(command==='start'){if(active)fail();active={name:text(m[4]).trim(),points:[]};if(!active.name)fail();}
         if(!active)fail();
         // Unwrap adjacent vertices before projection to avoid a false line
         // across the entire sky when a contour crosses RA zero.
         let x=ra*15,previous=active.points[active.points.length-1];
         if(previous){while(x-previous.x>180)x-=360;while(x-previous.x< -180)x+=360;}
         active.points.push({x,y:dec});if(++vertices>250000)throw Error('The contour file exceeds 250000 vertices.');
         if(command==='end'){if(active.points.length<2)fail();outlines.push(active);active=null;}
      });
      if(active||!outlines.length)throw Error('The contour file has no complete outlines or ends inside a contour.');
      return outlines;
   }
   // Keys are saved in settings and chart presets. Order the alternatives by
   // Gaia generation first, then prefer synthetic visual magnitudes within it.
   const STAR_CATALOGS={auto:'Automatic',dr4bvr:'Gaia DR4 BVR',dr4:'Gaia DR4',dr4sp:'Gaia DR4/SP',
      dr3bvr:'Gaia DR3 BVR',dr3:'Gaia DR3',dr3sp:'Gaia DR3/SP',edr3:'Gaia EDR3',dr2:'Gaia DR2',bundled:'Bundled only'};
   // These preferences affect the drawing only. One normalization path also
   // upgrades older saved preferences and supplies complete cache keys.
   function chartAppearance(options={}) {
      return {projection:['auto','gnomonic','stereographic'].includes(options.projection)?options.projection:'auto',
         constellationLabels:['full','abbreviated'].includes(options.constellationLabels)?options.constellationLabels:'auto',
         showApparentSize:options.showApparentSize!==false,
         milkyWay:options.milkyWay!==false,
         milkyWayStrength:Number.isFinite(options.milkyWayStrength)&&options.milkyWayStrength>=5&&options.milkyWayStrength<=30?options.milkyWayStrength:10,
         starColors:options.starColors===true,starDensity:['sparse','normal','dense'].includes(options.starDensity)?options.starDensity:'normal',
         starCatalog:typeof options.starCatalog==='string'&&own(STAR_CATALOGS,options.starCatalog)?options.starCatalog:'auto',
         autoStarLimit:options.autoStarLimit!==false,
         starMagnitude:Number.isFinite(options.starMagnitude)&&options.starMagnitude>=0&&options.starMagnitude<=19.5?options.starMagnitude:12,
         starSize:Number.isFinite(options.starSize)&&options.starSize>=50&&options.starSize<=200?options.starSize:100};
   }
   // Normalize display-only options once for rendering and the session cache.
   function chartDetails(options={}) {
      return Object.assign(chartAppearance(options),{starNames:options.starNames===true,starMagnitudes:options.starMagnitudes===true,
         objectDetails:options.objectDetails===true,labelDensity:['sparse','normal','detailed'].includes(options.labelDensity)?options.labelDensity:'normal',
         contours:options.contours===true,contourPath:text(options.contourPath),outlineLevel:[0,1,2,3].includes(options.outlineLevel)?options.outlineLevel:2,inset:options.inset===true,
         insetDegrees:Number.isFinite(options.insetDegrees)?options.insetDegrees:2});
   }
   function chartObjectDetails(o) {
      let fields=[],type=text(o.Type).trim();if(type)fields.push(type);
      const size=o['ABL size'];
      if(size||Number.isFinite(o.diameter)&&o.diameter>0){
         const major=size?size.majorArcmin:o.diameter*60;
         const minor=size?size.minorArcmin:Number.isFinite(o.axisRatio)&&o.axisRatio>1?major/o.axisRatio:null;
         const number=v=>String(Number(v.toFixed(v<1?2:1)));
         fields.push(number(major)+(minor&&minor<major?' × '+number(minor):'')+'′');
      }
      if(Number.isFinite(o.magnitude)&&Math.abs(o.magnitude)<90)fields.push('mag '+o.magnitude.toFixed(1));
      return fields.join(' · ');
   }
   // Refresh only catalog-owned fields. Preserve identifier, list membership,
   // imaging state, filters, personal prose, and manual size/type overrides.
   function refreshCatalog(object,found) {
      let o=copy(object);consolidateObjectInformation(o);let m=meta(o),fresh=meta(found);
      const oldSize=catalogSize(o),oldAngle=catalogAngle(o,oldSize);
      let local=fresh.catalogProvider==='local',before=position(o),next=position(found),baseline=m.catalogPosition;
      let retarget=!!catalogIdentifier(o)&&!!catalogIdentifier(found)&&!same(o,found),replaceCatalog=!local||retarget;
      let automaticName=!own(m,'displayName')&&(!text(o.name)&&!text(o.nameI18n)||retarget&&norm(o.name)===norm(m.catalogMainId));
      // A coordinate is catalog-owned only while it still equals the saved
      // lookup value. Older collections lack that evidence: retain their
      // coordinates until the user explicitly chooses Use catalog coordinates.
      for(let axis of ['ra','dec'])if(next[axis]!==null&&(before[axis]===null||replaceCatalog&&baseline&&Number.isFinite(baseline[axis])&&Math.abs(before[axis]-baseline[axis])<1e-9))o[axis]=copy(found[axis]);
      let p=position(o);if(p.ra!==null&&p.dec!==null)o.constellation=constellation(p.ra,p.dec);
      if(retarget)o.objtype=found.objtype||'';
      else if(text(found.objtype).trim()&&(replaceCatalog||!text(o.objtype).trim()))o.objtype=found.objtype;
      for(let k of ['catalogMainId','catalogSummary','catalogSource','catalogRetrieved','catalogClass','positionFrame','catalogProvider'])
         if(own(fresh,k)&&(replaceCatalog||!m[k]))m[k]=copy(fresh[k]);
      m.aliases=Array.from(new Set((!retarget&&Array.isArray(m.aliases)?m.aliases:[]).concat(Array.isArray(fresh.aliases)?fresh.aliases:[])));
      if(next.ra!==null&&next.dec!==null&&(replaceCatalog||!m.catalogPosition))m.catalogPosition=next;
      const size=catalogSize(found);
      if(retarget||size&&(replaceCatalog||!oldSize))m.catalogAngularSize=size;
      // Refresh the angle independently, even if a local lookup retains the
      // existing dimensions. A missing result never erases a known angle for
      // the same target. Manual overrides remain in their own fields.
      setCatalogAngle(o,catalogAngle(found,size)||(retarget?null:oldAngle));
      if(fresh.localCatalogs)m.localCatalogs=copy(fresh.localCatalogs);
      // Blank display-name overrides are intentional. New objects without
      // any name can take the catalog name; existing names stay unchanged.
      if(automaticName){o.name=found.name;o.nameI18n=found.nameI18n;}
      return o;
   }
   // Suggestions are literal filter mentions, not exposure recommendations.
   // An explicit empty value suppresses suggestions after a user clears it.
   function filterInfo(o) {
      let m=plain(o[EXT])?o[EXT]:{};
      if(own(m,'filters'))return {text:text(m.filters).trim(),fromNotes:false};
      let s=commentText(m.notes),found=[],seen=new Set(),match;
      let pattern=/(^|[^a-z0-9])((?:(?:no|without|kein(?:en|e|er)?|ohne)\s+filter)|(?:(?:no|not|without|kein(?:en|e|er)?|ohne)\s+)?(?:(?:LRGB(?:HO)?|RGB|SHO|HOO|HSO|HOS|OHS|OSH|H(?:alpha|beta|α|β|a|b)|O\s*III|S\s*II))+(?:\(\?\)|\?)?)(?=$|[^a-z0-9])/gi;
      while((match=pattern.exec(s))!==null){let value=match[2].trim(),key=value.replace(/\s+/g,'').toLowerCase();
         if(!seen.has(key)){seen.add(key);found.push(value);}}
      return {text:found.join('; '),fromNotes:found.length>0};
   }
   const BAND_LABELS={broadband:'Broadband',narrowband:'Narrowband',unclassified:'Unclassified'};
   // Recognize positive filter mentions, including compact HaRGB / LRGBHO
   // mixtures. Do not interpret an explicitly negated filter as evidence.
   function bandFilters(value,explicit=false) {
      let s=text(value),narrow='',broad='',match;
      let pattern=/(^|[^a-z0-9])((?:(?:LRGBHO|LRGB|RGB|SHO|HOO|HSO|HOS|OHS|OSH|H[\s-]*(?:alpha|α|a)|O[\s-]*(?:III|3)|S[\s-]*(?:II|2)))+|narrow[\s-]*band|broad[\s-]*band|full[\s-]*spectrum|schmalband|breitband)(?=$|[^a-z0-9])/gi;
      while((match=pattern.exec(s))!==null){
         let prefix=s.slice(0,match.index+match[1].length);
         if(/\b(?:no|not|without|kein(?:e|en|er)?|ohne)(?:\s+(?:use|using|any|a|an))?\s*$/i.test(prefix))continue;
         let token=match[2],key=token.replace(/[\s-]/g,'').toUpperCase();
         if(/HA|HΑ|OIII|O3|SII|S2|SHO|HOO|HSO|HOS|OHS|OSH|LRGBHO|NARROWBAND|SCHMALBAND/.test(key))narrow=token;
         else broad=token;
      }
      // Individual L/R/G/B channel names are meaningful in the dedicated
      // Filters field. In prose, require a channel list or the word filter.
      if(!broad&&(explicit&&/^[LRGB\s,;/+&-]+$/i.test(s.trim())&&/[LRGB]/i.test(s)||/\b[LRGB](?:\s*[,/+&]\s*[LRGB]){2,}\b|\b[LRGB]\s+filters?\b/i.test(s)))broad='L/R/G/B';
      return {narrow,broad};
   }
   function targetBand(o) {
      let m=plain(o[EXT])?o[EXT]:{},saved=m.targetBand;
      if(plain(saved)&&saved.mode==='manual'&&['broadband','narrowband'].includes(saved.value))
         return {value:saved.value,label:BAND_LABELS[saved.value],mode:'manual',reason:'Manual classification'};
      let prose=[m.notes,catalogInformation(o),m.catalogSummary].map(text).join('\n');
      let filters=bandFilters(m.filters,true),mentions=bandFilters(prose),narrow=filters.narrow||mentions.narrow,broad=filters.broad||mentions.broad;
      const automatic=(value,reason)=>({value,label:BAND_LABELS[value],mode:'auto',reason});
      // Continuum targets remain broadband: emission-line filters are optional
      // additions. Use the object's type, not incidental mentions of nearby
      // galaxies in a nebula's notes. Explicit manual choices still win above.
      let type=objectType(o),galaxy=type.match(/\b(?:galax(?:y|ies)|galaxi\w*|(?:active\s+)?galactic\s+nucleus|AGN|LINER|Seyfert|blazar|quasar|BL Lac)\b/i);
      if(galaxy)return automatic('broadband','Galaxy type: '+galaxy[0]+'; narrowband filters are optional.');
      let cluster=type.match(/\b(?:(?:open|globular|star|stellar)(?:\s+star)?[\s-]*clusters?|cluster\s+of\s+stars|sternhaufen|kugelsternhaufen)\b/i);
      if(cluster)return automatic('broadband','Star cluster type: '+cluster[0]+'; narrowband filters are optional.');
      let cloud=type.match(/\b(?:(?:reflection|dark)[\s-]*nebula(?:e)?|integrated[\s-]*flux[\s-]*nebula(?:e)?|IFN|reflexionsnebel|reflektionsnebel|dunkelnebel)\b/i);
      if(cloud)return automatic('broadband','Broadband nebula type: '+cloud[0]+'; narrowband filters are optional.');
      // For other targets, filter evidence takes priority over metadata;
      // narrowband wins when both filter families are mentioned.
      if(narrow)return automatic('narrowband','Narrowband filter mention: '+narrow);
      if(broad)return automatic('broadband','Broadband filter mention: '+broad);
      let metadata=[type,o.name,o.nameI18n,m.displayName,prose].map(text).join('\n');
      let match=metadata.match(/\b(?:emission[\s-]*nebula(?:e)?|h[\s-]*ii(?:\s+regions?)?|planetary[\s-]*nebula(?:e)?|supernova[\s-]*remnants?|SNR|PNc?|emissionsnebel|planetarisch\w*\s+nebel|supernova[\s-]*(?:überrest\w*|ueberrest\w*))\b/i);
      if(match)return automatic('narrowband','Object metadata: '+match[0]);
      match=metadata.match(/\b(?:galax(?:y|ies)|galaxi\w*|(?:active\s+)?galactic\s+nucleus|AGN|LINER|Seyfert|reflection[\s-]*nebula(?:e)?|dark[\s-]*nebula(?:e)?|(?:open|globular|star|stellar)(?:\s+star)?[\s-]*clusters?|cluster\s+of\s+stars|integrated[\s-]*flux[\s-]*nebula(?:e)?|IFN|reflexionsnebel|reflektionsnebel|dunkelnebel|sternhaufen|kugelsternhaufen)\b/i);
      if(match)return automatic('broadband','Object metadata: '+match[0]);
      return automatic('unclassified','No recognized filter or sufficiently specific object type; choose a target band in Edit object.');
   }
   function setTargetBand(o,choice) {
      if(!['auto','broadband','narrowband'].includes(choice))throw Error('Choose Automatic, Broadband or Narrowband.');
      let m=meta(o);m.targetBand={mode:choice==='auto'?'auto':'manual',value:choice==='auto'?'unclassified':choice};
      m.targetBand.value=targetBand(o).value;
   }
   function objectHeading(designation,name) {
      let id=text(designation).trim().replace(/\s+marker$/i,''),label=text(name).trim();
      return id+(label&&norm(label)!==norm(id)?' — '+label:'');
   }
   function record(o,doc) {
      let m=meta(o),p=position(o),code=p.ra!==null&&p.dec!==null?constellation(p.ra,p.dec):normalizeConstellation(o.constellation);
      let key=monthKey(code,p.ra),month=Number(config(doc).constellationMonths[key])||0,filters=filterInfo(o),band=targetBand(o);
      const catalog=catalogSize(o),angle=positionAngle(o,catalog),size=angularSize(o,catalog,angle);
      return {object:o,id:m.objectId,designation:text(m.catalogIdentifier||o.designation||o.name||'Unnamed position'),name:text(m.displayName||o.name||o.nameI18n),
         objectType:objectType(o),size,sizeText:sizeText(size),positionAngleDeg:angle.degrees,positionAngleSource:angle.source,
         notes:cleanNotes(m.notes),comments:commentText(m.notes),filters:filters.text,filtersFromNotes:filters.fromNotes,catalogSummary:catalogInformation(o),
         band:band.value,bandLabel:band.label,bandMode:band.mode,bandReason:band.reason,
         ra:p.ra,dec:p.dec,code,key,constellation:code?(key==='SerCap'?'Serpens Caput':key==='SerCau'?'Serpens Cauda':ABL_CONSTELLATIONS[code]):'Unassigned constellation',
         month,monthName:MONTHS[month],imaged:m.imaged===true,imagedOn:text(m.imagedOn)};
   }
   function records(doc,listId) {
      let arr=listId?(doc.observingLists[listId]||{objects:[]}).objects:refs(doc).map(r=>r.object),seen=new Set();
      return arr.filter(o=>{let id=meta(o).objectId;if(seen.has(id))return false;seen.add(id);return true;}).map(o=>record(o,doc));
   }
   // Planning months are recurring calendar months. Use the local calendar,
   // wrapping December/January without including unassigned month zero.
   function adjacentMonths(date=new Date()) {
      let month=date.getMonth()+1;
      return [(month+10)%12+1,month,month%12+1];
   }
   // A word followed by a number can be a note ("Panel 2"). Use exact
   // mode only for a recognized catalog and a complete object number.
   function isCatalogNumber(key,records){
      const number=/^(\d*[A-Z]+(?:\d+[A-Z]+)*[+-]?)\d+(?:[.+/-]\d+)*[A-Z]?$/.exec(key);
      if(!number)return false;
      const prefix=number[1];
      // Keep common catalog lookups exact even in a list containing only
      // references to longer numbers in descriptions or comments.
      if(/^(?:NGC|IC|M|SH2-|PNG|SNRG)\d/.test(key))return true;
      // Recognize other catalogs by their saved identifiers, including
      // aliases. Require a digit after the prefix (RGB vs. RGB J...).
      const inCatalog=id=>id.startsWith(prefix)&&/\d/.test(id.charAt(prefix.length));
      return records.some(r=>inCatalog(norm(r.designation))||r.object&&identifiers(r.object).some(inCatalog));
   }
   function findMatcher(query,records){
      const q=text(query).trim().toLowerCase(),key=norm(q);
      if(!q)return null;
      const filterCode=/^(?:O3|S2)$/.test(key),series=/^(?:SH2|GAIAE?DR\d)$/.test(key);
      // A Galactic coordinate is incomplete until the latitude has a
      // fractional digit. Preserve the written longitude while typing
      // its digits: G2 must not pull in the alias G028.8+03.5.
      if(/^(?:SNRG|PNG)\d+(?:\.\d*)?(?:[+-]\d*\.?)?$/.test(key)){
         const longitudeOnly=/^(?:SNRG|PNG)\d+$/.test(key);
         const normalize=longitudeOnly?compactId:norm;
         // Normalize longitude independently. A typed leading zero
         // anchors the two-digit latitude, so +01 cannot match +17.
         const written=compactId(q),lat=written.search(/[+-]0/);
         const prefix=lat<0?normalize(q):norm(written.slice(0,lat))+written.slice(lat);
         const match=id=>{
            if(lat>=0)id=id.replace(/([+-])(?=\d(?:\.|$))/,sign=>sign+'0');
            return id.startsWith(prefix);
         };
         return r=>match(normalize(r.designation))||r.object&&identifiers(r.object,normalize).some(match);
      }
      if(!filterCode&&!series&&isCatalogNumber(key,records))
         return r=>norm(r.designation)===key||r.object&&identifiers(r.object).includes(key);
      // Keep filter codes searchable in text without finding S2 inside
      // PCCS2 aliases. A series such as Sh2 still matches Sh 2-311.
      const matchId=filterCode?id=>id===key:series?id=>id.startsWith(key):id=>id.includes(key);
      return r=>[r.name,r.objectType,r.bandLabel,r.filters,r.catalogSummary,r.notes,r.constellation,r.code]
         .some(value=>text(value).toLowerCase().includes(q))||matchId(norm(r.designation))||r.object&&identifiers(r.object).some(matchId);
   }
   function filter(records,options,date=new Date()) {
      const matches=findMatcher(options.search,records),months=options.month==='near-current'?adjacentMonths(date):null;
      return records.filter(r=>(options.month===undefined||options.month===-1||(months?months.includes(r.month):r.month===options.month))&&
         (!options.selectedIds||options.selectedIds.has(r.id))&&
         (options.constellation===undefined||options.constellation===null||r.key===options.constellation)&&(!options.objectType||r.objectType===options.objectType)&&
         (!options.band||r.band===options.band)&&
         (!options.status||options.status==='all'||options.status==='imaged'&&r.imaged||options.status==='not-imaged'&&!r.imaged)&&
         (!matches||matches(r)));
   }
   // Calendar sorting compares numeric planning months, not localized labels.
   // Unassigned months remain last in either direction.
   function sortedRecords(records,mode='constellation') {
      // Compare explicit criteria in priority order. Apply the stable textual
      // fallback only after all requested keys tie, never between criteria.
      let modes=Array.isArray(mode)?mode:[mode];
      function compare(a,b,mode){
         if(mode==='constellation')return a.constellation.localeCompare(b.constellation);
         if(['ra','ra-desc','dec','dec-desc'].includes(mode)){
            let field=mode.indexOf('ra')===0?'ra':'dec',va=Number.isFinite(a[field])?a[field]:null,vb=Number.isFinite(b[field])?b[field]:null;
            if(va===null&&vb!==null)return 1;if(va!==null&&vb===null)return -1;
            if(va!==null&&vb!==null){let order=(va-vb)*(mode.endsWith('-desc')?-1:1);if(order)return order;}
         }
         if(mode==='size'||mode==='size-desc'){
            let sa=validSize(a.size)?a.size.majorArcmin:null,sb=validSize(b.size)?b.size.majorArcmin:null;
            if(sa===null&&sb!==null)return 1;if(sa!==null&&sb===null)return -1;
            if(sa!==null&&sb!==null){let order=(sa-sb)*(mode==='size-desc'?-1:1);if(order)return order;}
         }
         if(mode==='month'||mode==='month-desc'){
            if(!a.month&&b.month)return 1;if(a.month&&!b.month)return -1;
            let order=(a.month-b.month)*(mode==='month-desc'?-1:1);if(order)return order;
         }
         return 0;
      }
      return records.slice().sort((a,b)=>{
         for(let criterion of modes){let order=compare(a,b,criterion);if(order)return order;}
         return a.constellation.localeCompare(b.constellation)||a.designation.localeCompare(b.designation,undefined,{numeric:true});
      });
   }
   function validDate(s) {
      if(!s)return true;if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;
      let d=new Date(s+'T12:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===s;
   }
   function validateObject(o,coordinatePrecision) {
      if(!text(o.designation).trim())throw Error('Enter a catalog identifier or a name for this position.');
      let p=position(o);if(p.ra===null||p.dec===null)throw Error('Enter valid J2000 RA and Dec, or use Look up.');
      if(!validDate(text(meta(o).imagedOn)))throw Error('Use a valid imaging date in YYYY-MM-DD format.');
      if(meta(o).angularSize!==undefined&&meta(o).angularSize!==null&&!validSize(meta(o).angularSize))throw Error('Invalid apparent object size.');
      if(meta(o).manualPositionAngleDeg!=null&&!validPositionAngle(meta(o).manualPositionAngleDeg))throw Error('Invalid position angle.');
      o.ra=formatRA(p.ra,coordinatePrecision);o.dec=formatDec(p.dec,coordinatePrecision);o.constellation=constellation(p.ra,p.dec);return o;
   }
   const TYPES={G:'Galaxy','G?':'Galaxy candidate',rG:'Radio galaxy',SBG:'Starburst galaxy',EmG:'Emission-line galaxy',H2G:'H II galaxy',LSB:'Low surface brightness galaxy',bCG:'Blue compact galaxy',AGN:'Active galactic nucleus','AG?':'Active galactic nucleus candidate',Bla:'Blazar',BLL:'BL Lac object',QSO:'Quasar',Sy1:'Seyfert 1 galaxy',Sy2:'Seyfert 2 galaxy',LIN:'LINER galaxy nucleus',SyG:'Seyfert galaxy',GiG:'Galaxy in a group',GiP:'Galaxy in a pair',GiC:'Galaxy in a cluster',
      ClG:'Galaxy cluster',GrG:'Galaxy group',IG:'Interacting galaxies',PN:'Planetary nebula',PNc:'Planetary nebula candidate',HII:'H II region',SNR:'Supernova remnant',
      RNe:'Reflection nebula',DNe:'Dark nebula',MoC:'Molecular cloud',ISM:'Interstellar matter',Neb:'Nebula',GlC:'Globular cluster',OpC:'Open cluster','Cl*':'Star cluster',
      '*':'Star','**':'Double or multiple star','C*':'Carbon star','WR*':'Wolf-Rayet star','V*':'Variable star','Em*':'Emission-line star','Be*':'Be star','s*r':'Red supergiant'};
   // SIMBAD otypedef data (ODbL-1.0), retrieved 2026-11-14 from the CDS Harvard
   // mirror: https://simbad.cfa.harvard.edu/simbad/sim-tap/ (SELECT * FROM otypedef).
   // Each row is [code, compact label, full description, classification path].
   // Attribution, license URI, citation and redistribution copy are supplied
   // in AstroBucketList-DataNotices.txt and AstroBucketList-SIMBAD-otypes.json.
   // Keep a local snapshot so saved abbreviations also resolve without a lookup.
   // New lookups request verbose descriptions and can display future types too.
   const SIMBAD_TYPE_DEFINITIONS=[
      ["*","Star","Star","*"],
      ["**","**","Double or Multiple Star","* > **"],
      ["**?","**_Candidate","Double or Multiple Star Candidate","* > **"],
      ["?","Unknown","Object of Unknown Nature",""],
      ["AB*","AGB*","Asymptotic Giant Branch Star","* > Ev* > AB*"],
      ["AB?","AGB*_Candidate","Asymptotic Giant Branch Star Candidate","* > Ev* > AB*"],
      ["AG?","AGN_Candidate","Active Galaxy Nucleus Candidate","G > AGN"],
      ["AGN","AGN","Active Galaxy Nucleus","G > AGN"],
      ["Ae*","Ae*","Herbig Ae/Be Star","* > Y*O > Ae*"],
      ["Ae?","Ae*_Candidate","Herbig Ae/Be Star Candidate","* > Y*O > Ae*"],
      ["As*","Association","Association of Stars","As*"],
      ["As?","Association_Candidate","Association of Stars Candidate","As*"],
      ["BD*","BrownD*","Brown Dwarf","* > LM* > BD*"],
      ["BD?","BrownD*_Candidate","Brown Dwarf Candidate","* > LM* > BD*"],
      ["BH","BlackHole","Black Hole","grv > BH"],
      ["BH?","BlackHole_Candidate","Black Hole Candidate","grv > BH"],
      ["BL?","BLLac_Candidate","BL Lac Candidate","G > AGN > QSO > Bla > BLL"],
      ["BLL","BLLac","BL Lac","G > AGN > QSO > Bla > BLL"],
      ["BS*","BlueStraggler","Blue Straggler","* > MS* > BS*"],
      ["BS?","BlueStraggler_Candidate","Blue Straggler Candidate","* > MS* > BS*"],
      ["BY*","BYDraV*","BY Dra Variable","* > ** > BY*"],
      ["BY?","BYDraV*_Candidate","BY Dra Variable Candidate","* > ** > BY*"],
      ["Be*","Be*","Be Star","* > MS* > Be*"],
      ["Be?","Be*_Candidate","Be Star Candidate","* > MS* > Be*"],
      ["BiC","BrightestCG","Brightest Galaxy in a Cluster (BCG)","G > GiC > BiC"],
      ["Bla","Blazar","Blazar","G > AGN > QSO > Bla"],
      ["Bz?","Blazar_Candidate","Blazar Candidate","G > AGN > QSO > Bla"],
      ["C*","C*","Carbon Star","* > Ev* > C*"],
      ["C*?","C*_Candidate","Carbon Star Candidate","* > Ev* > C*"],
      ["C?G","ClG_Candidate","Cluster of Galaxies Candidate","ClG"],
      ["CGG","Compact_Gr_G","Compact Group of Galaxies","GrG > CGG"],
      ["CGb","ComGlob","Cometary Globule / Pillar","ISM > Cld > CGb"],
      ["CV*","CataclyV*","Cataclysmic Binary","* > ** > CV*"],
      ["CV?","CataclyV*_Candidate","Cataclysmic Binary Candidate","* > ** > CV*"],
      ["Ce*","Cepheid","Cepheid Variable","* > Ev* > Ce*"],
      ["Ce?","Cepheid_Candidate","Cepheid Variable Candidate","* > Ev* > Ce*"],
      ["Cl*","Cluster*","Cluster of Stars","Cl*"],
      ["Cl?","Cluster*_Candidate","Cluster of Stars Candidate","Cl*"],
      ["ClG","ClG","Cluster of Galaxies","ClG"],
      ["Cld","Cloud","Cloud","ISM > Cld"],
      ["DNe","DarkNeb","Dark Cloud (nebula)","ISM > Cld > DNe"],
      ["EB*","EclBin","Eclipsing Binary","* > ** > EB*"],
      ["EB?","EclBin_Candidate","Eclipsing Binary Candidate","* > ** > EB*"],
      ["El*","EllipVar","Ellipsoidal Variable","* > ** > El*"],
      ["El?","EllipVar_Candidate","Ellipsoidal Variable Candidate","* > ** > El*"],
      ["Em*","EmLine*","Emission-line Star","* > Em*"],
      ["EmG","EmissionG","Emission-line galaxy","G > EmG"],
      ["EmO","EmObj","Emission Object","Opt > EmO"],
      ["Er*","Eruptive*","Eruptive Variable","* > V* > Er*"],
      ["Er?","Eruptive*_Candidate","Eruptive Variable Candidate","* > V* > Er*"],
      ["Ev*","Evolved*","Evolved Star","* > Ev*"],
      ["Ev?","Evolved*_Candidate","Evolved Star Candidate","* > Ev*"],
      ["FIR","FarIR","Far-IR source (λ >= 30 µm)","IR > FIR"],
      ["G","Galaxy","Galaxy","G"],
      ["G?","Galaxy_Candidate","Galaxy Candidate","G"],
      ["GNe","GalNeb","Nebula","ISM > Cld > GNe"],
      ["GWE","GravWaveEvent","Gravitational Wave Event","grv > GWE"],
      ["GiC","GtowardsCl","Galaxy towards a Cluster of Galaxies","G > GiC"],
      ["GiG","GtowardsGroup","Galaxy towards a Group of Galaxies","G > GiG"],
      ["GiP","GinPair","Galaxy in Pair of Galaxies","G > GiP"],
      ["Gl?","GlobCluster_Candidate","Globular Cluster Candidate","Cl* > GlC"],
      ["GlC","GlobCluster","Globular Cluster","Cl* > GlC"],
      ["Gr?","GroupG_Candidate","Group of Galaxies Candidate","GrG"],
      ["GrG","GroupG","Group of Galaxies","GrG"],
      ["H2G","HIIG","HII Galaxy","G > H2G"],
      ["HB*","HorBranch*","Horizontal Branch Star","* > Ev* > HB*"],
      ["HB?","HorBranch*_Candidate","Horizontal Branch Star Candidate","* > Ev* > HB*"],
      ["HH","HerbigHaroObj","Herbig-Haro Object","* > Y*O > out > HH"],
      ["HI","HI","HI (21cm) Source","Rad > HI"],
      ["HII","HIIReg","HII Region","ISM > HII"],
      ["HS*","HotSubdwarf","Hot Subdwarf","* > Ev* > HS*"],
      ["HS?","HotSubdwarf_Candidate","Hot Subdwarf Candidate","* > Ev* > HS*"],
      ["HV*","HighVel*","High Velocity Star","* > HV*"],
      ["HVC","HVCld","High-velocity Cloud","ISM > Cld > HVC"],
      ["HX?","HighMassXBin_Candidate","High Mass X-ray Binary Candidate","* > ** > XB* > HXB"],
      ["HXB","HighMassXBin","High Mass X-ray Binary","* > ** > XB* > HXB"],
      ["IG","InteractingG","Interacting Galaxies","IG"],
      ["IR","Infrared","Infra-Red Source","IR"],
      ["ISM","ISM","Interstellar Medium Object","ISM"],
      ["Ir*","IrregularV*","Irregular Variable","* > V* > Ir*"],
      ["LI?","LensedImage_Candidate","Gravitationally Lensed Image Candidate","grv > gLS > LeI"],
      ["LIN","LINER","LINER-type Active Galaxy Nucleus","G > AGN > LIN"],
      ["LM*","Low-Mass*","Low-mass Star","* > LM*"],
      ["LM?","Low-Mass*_Candidate","Low-mass Star Candidate","* > LM*"],
      ["LP*","LongPeriodV*","Long-Period Variable","* > Ev* > LP*"],
      ["LP?","LongPeriodV*_Candidate","Long-Period Variable Candidate","* > Ev* > LP*"],
      ["LS?","GravLensSystem_Candidate","Gravitational Lens System (lens+images) Candidate","grv > gLS"],
      ["LSB","LowSurfBrghtG","Low Surface Brightness Galaxy","G > LSB"],
      ["LX?","LowMassXBin_Candidate","Low Mass X-ray Binary Candidate","* > ** > XB* > LXB"],
      ["LXB","LowMassXBin","Low Mass X-ray Binary","* > ** > XB* > LXB"],
      ["Le?","GravLens_Candidate","Gravitational Lens Candidate","grv > gLS > gLe"],
      ["LeG","LensedG","Gravitationally Lensed Image of a Galaxy","grv > gLS > LeI > LeG"],
      ["LeI","LensedImage","Gravitationally Lensed Image","grv > gLS > LeI"],
      ["LeQ","LensedQ","Gravitationally Lensed Image of a Quasar","grv > gLS > LeI > LeQ"],
      ["Lev","LensingEv","(Micro)Lensing Event","grv > Lev"],
      ["MGr","MouvGroup","Moving Group","As* > MGr"],
      ["MIR","MidIR","Mid-IR Source (3 to 30 µm)","IR > MIR"],
      ["MS*","MainSequence*","Main Sequence Star","* > MS*"],
      ["MS?","MainSequence*_Candidate","Main Sequence Star Candidate","* > MS*"],
      ["Ma*","Massiv*","Massive Star","* > Ma*"],
      ["Ma?","Massiv*_Candidate","Massive Star Candidate","* > Ma*"],
      ["Mas","Maser","Maser","Rad > Mas"],
      ["Mi*","Mira","Mira Variable","* > Ev* > AB* > Mi*"],
      ["Mi?","Mira_Candidate","Mira Variable Candidate","* > Ev* > AB* > Mi*"],
      ["MoC","MolCld","Molecular Cloud","ISM > Cld > MoC"],
      ["N*","Neutron*","Neutron Star","* > Ma* > N*"],
      ["N*?","Neutron*_Candidate","Neutron Star Candidate","* > Ma* > N*"],
      ["NIR","NearIR","Near-IR Source (λ < 3 µm)","IR > NIR"],
      ["No*","Nova","Classical Nova","* > ** > CV* > No*"],
      ["No?","Nova_Candidate","Classical Nova Candidate","* > ** > CV* > No*"],
      ["OH*","OH/IR*","OH/IR Star","* > Ev* > OH*"],
      ["OH?","OH/IR*_Candidate","OH/IR Star Candidate","* > Ev* > OH*"],
      ["OpC","OpenCluster","Open Cluster","Cl* > OpC"],
      ["Opt","Optical","Optical Source","Opt"],
      ["Or*","OrionV*","Orion Variable","* > Y*O > Or*"],
      ["PCG","protoClG","Proto Cluster of Galaxies","PCG"],
      ["PCG?","protoClG_Candidate","Proto Cluster of Galaxies Candidate","PCG"],
      ["PM*","HighPM*","High Proper Motion Star","* > PM*"],
      ["PN","PlanetaryNeb","Planetary Nebula","* > Ev* > PN"],
      ["PN?","PlanetaryNeb_Candidate","Planetary Nebula Candidate","* > Ev* > PN"],
      ["PaG","PairG","Pair of Galaxies","PaG"],
      ["Pe*","ChemPec*","Chemically Peculiar Star","* > Pe*"],
      ["Pe?","ChemPec*_Candidate","Chemically Peculiar Star Candidate","* > Pe*"],
      ["Pl","Planet","Extra-solar Planet","* > Pl"],
      ["Pl?","Planet_Candidate","Extra-solar Planet Candidate","* > Pl"],
      ["PoC","PartofCloud","Part of Cloud","PoC"],
      ["PoG","PartofG","Part of a Galaxy","PoG"],
      ["Psr","Pulsar","Pulsar","* > Ma* > N* > Psr"],
      ["Pu*","PulsV*","Pulsating Variable","* > V* > Pu*"],
      ["Pu?","PulsV*_Candidate","Pulsating Variable Candidate","* > V* > Pu*"],
      ["Q?","QSO_Candidate","Quasar Candidate","G > AGN > QSO"],
      ["QSO","QSO","Quasar","G > AGN > QSO"],
      ["RB?","RGB*_Candidate","Red Giant Branch star Candidate","* > Ev* > RG*"],
      ["RC*","RCrBV*","R CrB Variable","* > Pe* > RC*"],
      ["RC?","RCrBV*_Candidate","R CrB Variable Candidate","* > Pe* > RC*"],
      ["RG*","RGB*","Red Giant Branch star","* > Ev* > RG*"],
      ["RNe","RefNeb","Reflection Nebula","ISM > Cld > GNe > RNe"],
      ["RR*","RRLyrae","RR Lyrae Variable","* > Ev* > HB* > RR*"],
      ["RR?","RRLyrae_Candidate","RR Lyrae Variable Candidate","* > Ev* > HB* > RR*"],
      ["RS*","RSCVnV*","RS CVn Variable","* > ** > RS*"],
      ["RS?","RSCVnV*_Candidate","RS CVn Variable Candidate","* > ** > RS*"],
      ["RV*","RVTauV*","RV Tauri Variable","* > Ev* > RV*"],
      ["RV?","RVTauV*_Candidate","RV Tauri Variable Candidate","* > Ev* > RV*"],
      ["Rad","Radio","Radio Source","Rad"],
      ["Ro*","RotV*","Rotating Variable","* > V* > Ro*"],
      ["Ro?","RotV*_Candidate","Rotating Variable Candidate","* > V* > Ro*"],
      ["S*","S*","S Star","* > Ev* > S*"],
      ["S*?","S*_Candidate","S Star Candidate","* > Ev* > S*"],
      ["SB*","SB*","Spectroscopic Binary","* > ** > SB*"],
      ["SB?","SB*_Candidate","Spectroscopic Binary Candidate","* > ** > SB*"],
      ["SBG","StarburstG","Starburst Galaxy","G > SBG"],
      ["SC?","SuperClG_Candidate","Supercluster of Galaxies Candidate","SCG"],
      ["SCG","SuperClG","Supercluster of Galaxies","SCG"],
      ["SFR","StarFormingReg","Star Forming Region","ISM > SFR"],
      ["SN*","Supernova","SuperNova","* > SN*"],
      ["SN?","Supernova_Candidate","SuperNova Candidate","* > SN*"],
      ["SNR","SNRemnant","SuperNova Remnant","ISM > SNR"],
      ["SR?","SNRemnant_Candidate","SuperNova Remnant Candidate","ISM > SNR"],
      ["SX*","SXPheV*","SX Phe Variable","* > MS* > BS* > SX*"],
      ["St*","Stream","Stellar Stream","As* > St*"],
      ["Sy*","Symbiotic*","Symbiotic Star","* > ** > Sy*"],
      ["Sy1","Seyfert1","Seyfert 1 Galaxy","G > AGN > SyG > Sy1"],
      ["Sy2","Seyfert2","Seyfert 2 Galaxy","G > AGN > SyG > Sy2"],
      ["Sy?","Symbiotic*_Candidate","Symbiotic Star Candidate","* > ** > Sy*"],
      ["SyG","Seyfert","Seyfert Galaxy","G > AGN > SyG"],
      ["TT*","TTauri*","T Tauri Star","* > Y*O > TT*"],
      ["TT?","TTauri*_Candidate","T Tauri Star Candidate","* > Y*O > TT*"],
      ["ULX","ULX","Ultra-luminous X-ray Source","X > ULX"],
      ["UV","UV","UV-emission Source","UV"],
      ["UX?","ULX_Candidate","Ultra-luminous X-ray Source Candidate","X > ULX"],
      ["V*","Variable*","Variable Star","* > V*"],
      ["V*?","Variable*_Candidate","Variable Star Candidate","* > V*"],
      ["WD*","WhiteDwarf","White Dwarf","* > Ev* > WD*"],
      ["WD?","WhiteDwarf_Candidate","White Dwarf Candidate","* > Ev* > WD*"],
      ["WR*","WolfRayet*","Wolf-Rayet","* > Ma* > sg* > s*b > WR*"],
      ["WR?","WolfRayet*_Candidate","Wolf-Rayet Candidate","* > Ma* > sg* > s*b > WR*"],
      ["WV*","Type2Cep","Type II Cepheid Variable","* > Ev* > WV*"],
      ["WV?","Type2Cep_Candidate","Type II Cepheid Variable Candidate","* > Ev* > WV*"],
      ["X","X","X-ray Source","X"],
      ["XB*","XrayBin","X-ray Binary","* > ** > XB*"],
      ["XB?","XrayBin_Candidate","X-ray Binary Candidate","* > ** > XB*"],
      ["Y*?","YSO_Candidate","Young Stellar Object Candidate","* > Y*O"],
      ["Y*O","YSO","Young Stellar Object","* > Y*O"],
      ["a2*","alf2CVnV*","alpha2 CVn Variable","* > Pe* > a2*"],
      ["a2?","alf2CVnV*_Candidate","alpha2 CVn Variable Candidate","* > Pe* > a2*"],
      ["bC*","bCepV*","beta Cep Variable","* > Ma* > bC*"],
      ["bC?","bCepV*_Candidate","beta Cep Variable Candidate","* > Ma* > bC*"],
      ["bCG","BlueCompactG","Blue Compact Galaxy","G > bCG"],
      ["blu","blue","Blue Object","Opt > blu"],
      ["bub","Bubble","Bubble","ISM > bub"],
      ["cC*","ClassicalCep","Classical Cepheid Variable","* > Ev* > Ce* > cC*"],
      ["cm","cmRad","Centimetric Radio Source","Rad > cm"],
      ["cor","denseCore","Dense Core","ISM > cor"],
      ["dS*","delSctV*","delta Sct Variable","* > MS* > dS*"],
      ["err","Inexistent","Not an Object (Error, Artefact, ...)","err"],
      ["ev","Transient","Transient Event","ev"],
      ["flt","Filament","Interstellar Filament","ISM > flt"],
      ["gB","gammaBurst","Gamma-ray Burst","gam > gB"],
      ["gD*","gammaDorV*","gamma Dor Variable","* > MS* > gD*"],
      ["gLS","GravLensSystem","Gravitational Lens System (lens+images)","grv > gLS"],
      ["gLe","GravLens","Gravitational Lens","grv > gLS > gLe"],
      ["gam","gamma","Gamma-ray Source","gam"],
      ["glb","Globule","Globule (low-mass dark cloud)","ISM > Cld > glb"],
      ["grv","Gravitation","Gravitational Source","grv"],
      ["mR","metricRad","Metric Radio Source","Rad > mR"],
      ["mm","mmRad","Millimetric Radio Source","Rad > mm"],
      ["mul","Blend","Composite Object, Blend","mul"],
      ["of?","Outflow_Candidate","Outflow Candidate","* > Y*O > out"],
      ["out","Outflow","Outflow","* > Y*O > out"],
      ["pA*","post-AGB*","Post-AGB Star","* > Ev* > pA*"],
      ["pA?","post-AGB*_Candidate","Post-AGB Star Candidate","* > Ev* > pA*"],
      ["rB","radioBurst","Radio Burst","Rad > rB"],
      ["rG","RadioG","Radio Galaxy","G > AGN > rG"],
      ["reg","Region","Region defined in the Sky","reg"],
      ["s*b","BlueSG","Blue Supergiant","* > Ma* > sg* > s*b"],
      ["s*r","RedSG","Red Supergiant","* > Ma* > sg* > s*r"],
      ["s*y","YellowSG","Yellow Supergiant","* > Ma* > sg* > s*y"],
      ["s?b","BlueSG_Candidate","Blue Supergiant Candidate","* > Ma* > sg* > s*b"],
      ["s?r","RedSG_Candidate","Red Supergiant Candidate","* > Ma* > sg* > s*r"],
      ["s?y","YellowSG_Candidate","Yellow Supergiant Candidate","* > Ma* > sg* > s*y"],
      ["sg*","Supergiant","Evolved Supergiant","* > Ma* > sg*"],
      ["sg?","Supergiant_Candidate","Evolved Supergiant Candidate","* > Ma* > sg*"],
      ["sh","HIshell","Interstellar Shell","ISM > sh"],
      ["smm","smmRad","Sub-Millimetric Source","Rad > smm"],
      ["var","Variable","Variable source",null],
      ["vid","Void","Underdense Region of the Universe","vid"]
   ];
   const TYPE_CODES=Object.create(null),TYPE_LABELS=Object.create(null);
   // Existing display labels remain stable when the catalog uses synonymous
   // wording. Codes are case-sensitive (rG is not the stellar type RG*).
   for(let [code,label] of Object.entries(TYPES))TYPE_CODES[code]={code,label,path:''};
   for(let [code,compact,description,path] of SIMBAD_TYPE_DEFINITIONS){
      if(!own(TYPES,code))TYPES[code]=Object.values(TYPES).find(label=>label.toLowerCase()===description.toLowerCase())||description;
      let info=TYPE_CODES[code]={code,label:TYPES[code],path};
      TYPE_LABELS[compact.toLowerCase()]=TYPE_LABELS[description.toLowerCase()]=info;
   }
   for(let info of Object.values(TYPE_CODES))TYPE_LABELS[info.label.toLowerCase()]=info;
   function catalogTypeInfo(value) {
      value=text(value).trim().replace(/^Catalog object\s*\(([^()]+)\)$/i,'$1').trim();
      return TYPE_CODES[value]||TYPE_LABELS[value.toLowerCase()]||null;
   }
   // Compare the physical object whose orientation is measured. A shared
   // designation can refer to both a nebula and its embedded star cluster.
   // Use catalog hierarchies for subtypes and allow unknown/custom labels.
   function angleType(value){
      const info=catalogTypeInfo(value),root=info?.path?.split(' > ')[0];
      const label=(info?.label||text(value)).trim().toLowerCase().replace(/ candidate$/,'');
      if(/^(?:planetary nebula|supernova remnant|dark nebula|reflection nebula)$/.test(label))return 'nebula/'+label;
      if(/^(?:h\s*ii region|emission nebula)$/.test(label))return 'nebula/emission';
      if(root==='ISM'||/^(?:nebula|integrated flux nebula \(ifn\)|hi shell)$/.test(label))return 'nebula';
      if(/^(?:open|globular)(?: star)? cluster$/.test(label))return 'cluster/'+label.split(' ')[0];
      if(root==='Cl*'||root==='As*'||/^(?:star cluster|stellar association)$/.test(label))return 'cluster';
      // Local NGC/IC labels describe the orientation of the whole system.
      if(['GrG','PaG','ClG','PCG','SCG','IG'].includes(root)||/^galaxy (?:pair|triplet|system)$/.test(label))return 'galaxy system';
      if(root==='G'||/\bgalaxy$/.test(label))return 'galaxy';
      if(root==='*'||/\bstar$/.test(label))return 'star';
      return '';
   }
   function compatibleAngleTypes(a,b){
      const left=angleType(a),right=angleType(b);
      return !left||!right||left===right||left.startsWith(right+'/')||right.startsWith(left+'/');
   }
   // TAP supplies decimal ICRS coordinates and separate size fields. Preserve
   // the measurement reference with the size, even if the summary is edited.
   function simbadObject(row,query,source) {
      const {ra,dec}=row;
      if(!Number.isFinite(ra)||ra<0||ra>=360||!Number.isFinite(dec)||Math.abs(dec)>90)
         throw Error('SIMBAD has no valid J2000 coordinates for '+query+'.');
      const clean=s=>text(s).trim().replace(/\s+/g,' ');
      const main=clean(row.main_id),type=clean(row.otype),description=clean(row.description);
      if(!main||!type)throw Error('Incomplete SIMBAD identification for '+query+'.');
      const info=catalogTypeInfo(type)||catalogTypeInfo(description),label=info?.label||description||type;
      const parts=[label,'SIMBAD identifier: '+main];
      if(row.morph_type)parts.push('Morphology: '+clean(row.morph_type));
      if(row.sp_type)parts.push('Spectral type: '+clean(row.sp_type));
      let size=null;
      if(row.galdim_majaxis!==null){
         size={majorArcmin:row.galdim_majaxis,minorArcmin:row.galdim_minaxis,source:'SIMBAD'};
         if(!validSize(size))throw Error('Invalid SIMBAD dimensions for '+query+'.');
         if(row.galdim_angle!==null&&row.galdim_angle>=0&&row.galdim_angle<180)size.positionAngleDeg=row.galdim_angle;
         if(row.galdim_bibcode)size.bibcode=clean(row.galdim_bibcode);
         parts.push('Angular size (arcmin): '+size.majorArcmin+(size.minorArcmin?' × '+size.minorArcmin:'')+
            (size.positionAngleDeg!==undefined?'  ·  PA '+size.positionAngleDeg+'°':''));
      }
      if(row.vmag!==null)parts.push('V magnitude: '+row.vmag);
      const aliases=Array.from(new Set([query,main,clean(row.resolved),...text(row.ids).split('|').map(clean)].filter(Boolean)));
      // Verbose types have no asterisk. Use the catalog hierarchy, excluding
      // nonstellar entries also placed in the stellar-evolution tree.
      let star=info&&info.path?/^\*(?: >|$)/.test(info.path)&&!['PN','PN?','Pl','Pl?','HH','out','of?'].includes(info.code):/\*|\*r/.test(type)&&type!=='Cl*';
      // Stellarium highlights stored coordinates using this exact label.
      // Named coordinate-marker selection is available as an explicit opt-in.
      let o={designation:query.replace(/\s+marker$/i,'').trim(),name:main,nameI18n:main,type:star?'Star':'Nebula',objtype:label,
         ra:formatRA(ra,4),dec:formatDec(dec,4),constellation:constellation(ra,dec),isVisibleMarker:false,fov:2};
      o[EXT]={objectId:uuid(),imaged:false,imagedOn:'',catalogMainId:main,aliases,
         catalogSummary:parts.join('\n'),catalogSource:source,catalogRetrieved:stamp(),catalogClass:star?'Star':'Nebula',positionFrame:'ICRS/J2000',catalogProvider:'simbad'};
      meta(o).catalogPosition=position(o);
      meta(o).catalogAngularSize=size;
      if(!size&&validPositionAngle(row.galdim_angle)){
         const angle={degrees:row.galdim_angle,source:'SIMBAD'};
         if(row.galdim_bibcode)angle.bibcode=clean(row.galdim_bibcode);
         setCatalogAngle(o,angle);
      }
      return o;
   }
   function lookupLocal(doc,query) {
      let n=norm(query);if(!n)return null;let matches=refs(doc).filter(r=>identifiers(r.object).indexOf(n)>=0);
      let exact=matches.find(r=>norm(catalogIdentifier(r.object))===n||norm(meta(r.object).catalogMainId)===n);
      if(exact)return copy(exact.object);
      let unique=new Set(matches.map(r=>meta(r.object).objectId));
      return unique.size===1?copy(matches[0].object):null;
   }
   function dssField(o,arcmin) {
      if(!Number.isFinite(arcmin)||arcmin<5||arcmin>120)throw Error('Finder chart width must be 5–120 arcminutes.');
      let size=angularSize(o);return size&&size.majorArcmin>120?120:arcmin;
   }
   function finderURL(o,arcmin) {
      let p=position(o);if(p.ra===null||p.dec===null)throw Error('This object needs J2000 coordinates before a finder chart can be loaded.');
      arcmin=dssField(o,arcmin);
      return 'https://archive.stsci.edu/cgi-bin/dss_search?v=poss2ukstu_red&r='+p.ra.toFixed(8)+'&d='+p.dec.toFixed(8)+'&e=J2000&h='+arcmin+'&w='+arcmin+'&f=gif&c=none';
   }
   return {VERSION,EXT,MONTHS,STAR_CATALOGS,own,plain,copy,text,uuid,today,stamp,norm,html,coordinate,formatRA,formatDec,position,constellation,normalizeConstellation,
      simbadName,checkConsistency,mergeReviewed,removeRepeatedMembership,validPositionAngle,manualPositionAngle,positionAngle,catalogAngle,setCatalogAngle,compatibleAngleTypes,
      monthKey,meta,config,refs,catalogIdentifier,setStellariumLabel,objectMatchIndex,same,newDocument,normalizeDocument,parseDocument,parseListImport,addList,deleteList,removeFromList,deleteObject,transferObjects,importDocuments,importListChoices,importListDestination,importObjectsAsList,exportDocument,exportObjects,setState,duplicateMatches,validateNewObject,addObject,replaceObject,
      objectType,objectTypeChoices,reevaluateObjectType,cleanNotes,cleanDocumentNotes,commentText,informationText,fetchedCatalogInformation,catalogInformation,consolidateObjectInformation,consolidateDocumentInformation,setCatalogInformation,filterInfo,BAND_LABELS,bandFilters,targetBand,setTargetBand,objectHeading,validSize,parseAngularSize,catalogSize,angularSize,sizeText,manualSize,chartFraming,defaultSkyCoverage,defaultInsetCoverage,parseOutlines,chartAppearance,chartDetails,chartObjectDetails,refreshCatalog,record,records,adjacentMonths,filter,sortedRecords,validDate,validateObject,simbadObject,lookupLocal,dssField,finderURL};
})();
// END ABL_PORTABLE

// Sky charts use the standard engines already installed by PixInsight.
/* Astro Bucket List 1.9.0 — Styled star maps using bundled PJSR engines.
 * Copyright (c) 2026 Thorsten Glebe. SPDX-License-Identifier: MIT
 * The included engines remain part of the user's PixInsight installation.
 */
#ifndef __ABL_CHARTS
#define __ABL_CHARTS
#define SETTINGS_MODULE "AstroBucketListCharts"
#define ANNOT_SETTINGS_MODULE "AstroBucketListChartsAnnotate"
#define VERSION "1.9.0"
#define TITLE "Astro Bucket List"
#include <pjsr/astrometry/AstrometricMetadata.js>
#include <pjsr/astrometry/AstronomicalCatalogs.js>
#include <pjsr/astrometry/ObjectNameIndex.js>
#include <pjsr/astrometry/ImageSolverEngine.js>
#include <pjsr/utility/ScriptErrors.js>
#include <pjsr/controls/SimpleColorDialog.js>
#include <pjsr/controls/ImageView.js>
#include <pjsr/astrometry/Entity.js>
// These src/scripts engines are internal components covered by this script's
// signature. Revalidate compatibility after PixInsight updates and re-sign
// AstroBucketList whenever any of these included components changes.
#include <../src/scripts/AnnotateImage/GraphicProperties.js>
#include <../src/scripts/AnnotateImage/Layer.js>
#include <../src/scripts/AnnotateImage/AnnotationEngine.js>
#define RELEASE_YEAR 2026
#include <../src/scripts/SkyChartGenerator/ChartGraphics.js>
#include <../src/scripts/SkyChartGenerator/ChartStarNames.js>
#include <../src/scripts/SkyChartGenerator/ChartEngine.js>
#include <../src/scripts/SkyChartGenerator/ChartLayers.js>
#include <../src/scripts/SkyChartGenerator/ChartLabels.js>
#include <pjsr/utility/FontEmbedding.js>
// On Windows, build 1723 writes names such as DejaVuSans-0-700 instead
// of PostScript names. Resolve only our known chart families by style and
// weight. Scope the adapter to this PDF helper, leaving PJSR untouched.
const PDFCompleteFonts=(function(FontEmbedding){
#include <../src/scripts/SkyChartGenerator/ChartPDFFonts.js>
   return PDFCompleteFonts;
})(class extends FontEmbedding {
   static find(name){
      const m=/^(DejaVu|Liberation)(Sans|Serif)-([012])-(400|700)$/.exec(name);
      return m?FontEmbedding.find(m[1]+' '+m[2],Number(m[4]),m[3]!=='0'):FontEmbedding.find(name);
   }
});
#undef RELEASE_YEAR
#undef VERSION
#undef TITLE

// Gaia's BestAvailable omits synthetic BVR and spectral catalogs. Probe the
// running instance in preference order without changing its database files.
// The native adapters provide the correct epochs, B/V/R or G/BP/RP fields
// and proper motions. Only create a catalog for the first available release.
function ablLocalChartCatalog(makeServer=()=>new Gaia,preferred='auto'){
   if(preferred==='bundled'||typeof Gaia==='undefined')return null;
   const sources={
      dr4bvr:[Gaia.DataRelease_4_BVR,GaiaDR4BVRXPSDCatalog],dr4:[Gaia.DataRelease_4,GaiaDR4XPSDCatalog],
      dr4sp:[Gaia.DataRelease_4_SP,GaiaDR4SPXPSDCatalog],dr3bvr:[Gaia.DataRelease_3_BVR,GaiaDR3BVRXPSDCatalog],
      dr3:[Gaia.DataRelease_3,GaiaDR3XPSDCatalog],dr3sp:[Gaia.DataRelease_3_SP,GaiaDR3SPXPSDCatalog],
      edr3:[Gaia.DataRelease_E3,GaiaEDR3XPSDCatalog],dr2:[Gaia.DataRelease_2,GaiaDR2XPSDCatalog]
   };
   for(const key of new Set([preferred,...Object.keys(ABL.STAR_CATALOGS)])){
      if(!ABL.own(sources,key))continue;
      const [release,CatalogType]=sources[key];
      if(release===undefined)continue;
      const server=makeServer();
      server.command='get-info';server.dataRelease=release;server.verbosity=0;server.generateTextOutput=false;
      try{
         if(!server.executeGlobal()||!server.isValid||server.outputDataRelease!==release)continue;
      }catch(e){
         if(console.abortRequested||/abort/i.test(String(e)))throw e;
         continue;
      }
      const catalog=new CatalogType;
      catalog.ablKey=key;
      catalog.ablBand=catalog.magnitudeFilter==='Vmag'?'V':'G';
      if(Number.isFinite(server.databaseMagnitudeHigh)&&server.databaseMagnitudeHigh>0)
         catalog.magMax=Math.min(catalog.magMax,server.databaseMagnitudeHigh);
      return catalog;
   }
   return null;
}

// Each map has its own limit. For manual limits, allow full depth to 1°
// and brighten the ceiling by six magnitudes per tenfold increase in width.
// This avoids all-sky Gaia queries at a depth intended for a close-up.
function ablChartStarLimit(details,degrees,local){
   let limit=details.starMagnitude;
   if(details.autoStarLimit)
      limit=Math.max(5.5,6.7-3*Math.log10(degrees/30))+({sparse:-1,normal:0,dense:1}[details.starDensity]);
   else if(local&&degrees>1)
      limit=Math.min(limit,Math.floor(10*(19.5-6*Math.log10(degrees)))/10);
   return Math.min(limit,local?.magMax??19.5);
}
function ablStarSourceText(chart,showFallback=true){
   const key=chart.starSource,preferred=chart.details.starCatalog;
   const fallback=showFallback&&preferred!=='auto'&&preferred!==key?ABL.STAR_CATALOGS[preferred]+' unavailable → ':'';
   const capped=showFallback&&!chart.details.autoStarLimit&&chart.starLimit<chart.details.starMagnitude;
   return fallback+(key==='bundled'?'Bundled stars':ABL.STAR_CATALOGS[key])+' · '+(chart.starBand||'mag')+' ≤ '+chart.starLimit.toFixed(1)
      +(capped?' (requested '+chart.details.starMagnitude.toFixed(1)+')':'');
}

// PixInsight 1.9.6 build 1727 supplies the official mixed-case forms. The
// B1875 boundary table already uses IAU codes on earlier builds.
function ablConstellationAbbreviation(code){
   return typeof ConstellationNames!=='undefined'&&typeof ConstellationNames.Abbreviations==='function'
      ?ConstellationNames.Abbreviations()[code.toUpperCase()]||code:code;
}

// Evaluate actual text rectangles, including the italic atlas font. First
// try to fit the full name at another point in this region. Only shorten a
// crowded name if its IAU form improves the fit. Keep a label even when no
// placement is completely free (e.g. a sliver of sky at the map edge).
function ablConstellationPlacement(region,font,mode,w,h,obstacles,clutter){
   const cx=region.x/region.n,cy=region.y/region.n;
   function place(text){
      const size=font.tightBoundingRect(text),rw=size.width,rh=size.height;
      let best=null;
      for(const p of region.points){
         const x0=Math.range(p.x-rw/2,16,w-rw-16),y0=Math.range(p.y-rh/2,16,h-rh-16);
         const rect={x0,y0,x1:x0+rw,y1:y0+rh},center={x:x0+rw/2,y:y0+rh/2};
         // A clipped edge shifts the label away from the sampled sky.
         let overlap=(Math.abs(center.x-p.x)+Math.abs(center.y-p.y))*rh;
         for(const q of obstacles){
            const dx=Math.min(rect.x1+6,q.x1)-Math.max(x0-6,q.x0);
            const dy=Math.min(rect.y1+5,q.y1)-Math.max(y0-5,q.y0);
            if(dx>0&&dy>0)overlap+=dx*dy;
         }
         // Prefer a label that stays on its side of the IAU border.
         // Treat stars and figure lines as a softer constraint so a
         // nearby faint star alone never forces an abbreviation.
         const spill=Number(!region.contains(x0,center.y))+Number(!region.contains(rect.x1,center.y));
         const cost=(center.x-cx)**2+(center.y-cy)**2+(clutter?clutter(rect)*w*h:0);
         if(!best||overlap<best.overlap||(overlap===best.overlap&&
            (spill<best.spill||(spill===best.spill&&cost<best.cost))))
            best={text,rect,center,overlap,spill,cost};
      }
      return best;
   }
   if(mode==='abbreviated')return place(ablConstellationAbbreviation(region.code));
   const full=place(ABL_CONSTELLATIONS[region.code]);
   if(mode!=='auto'||(full.overlap===0&&full.spill===0))return full;
   const short=place(ablConstellationAbbreviation(region.code));
   const better=short.overlap<full.overlap||(short.overlap===full.overlap&&short.spill<full.spill);
   return better?short:full;
}

// Sample visible portions of IAU regions, keeping Serpens Caput and Cauda
// separate. The asterism centroid can be outside a cropped chart.
class ABLConstellationLayer extends ConstLinesLayer {
   constructor(showNames,mode,targets){
      super();this.showNames=showNames;this.mode=mode;this.targets=targets;this.visibleNames=[];
   }
   Draw(g,metadata,bounds,imageWnd,engine,entities){
      let labels=this.gprops.showLabels;this.gprops.showLabels=false;
      try{super.Draw(g,metadata,bounds,imageWnd,engine,entities);}finally{this.gprops.showLabels=labels;}
      if(!labels||!this.showNames)return;
      const regions=new Map,w=metadata.scaledWidth,h=metadata.scaledHeight;
      const regionAt=(x,y)=>{
         const rd=metadata.Convert_I_RD(new Point(x,y));
         return rd?ABL.monthKey(ABL.constellation(rd.x,rd.y),rd.x):'';
      };
      for(let y=0;y<17;++y)for(let x=0;x<17;++x){
         const px=(x+.5)*w/17,py=(y+.5)*h/17,key=regionAt(px,py);
         if(!key)continue;
         const region=regions.get(key)||{code:key.slice(0,3),n:0,x:0,y:0,points:[],contains:(x,y)=>regionAt(x,y)===key};
         ++region.n;region.x+=px;region.y+=py;region.points.push({x:px,y:py});regions.set(key,region);
      }
      const font=this.newLabelFont(engine.graphicsScale*engine.textScale);
      // Give small regions first choice. Larger ones have more places to
      // move a full name away from a neighboring constellation.
      const visible=Array.from(regions.values()).filter(r=>r.n>=4).sort((a,b)=>a.n-b.n);
      const reserved=[];
      const reserve=(p,dx,dy)=>{if(p)reserved.push({x0:p.x-dx,x1:p.x+dx,y0:p.y-dy,y1:p.y+dy});};
      if(this.targets){
         for(const t of this.targets)if(ablChartTargetPosition(t))reserve(metadata.Convert_RD_I(new Point(t.ra,t.dec)),48,32);
      }else reserve({x:w/2,y:h/2},26,26);

      // In newer chart engines place the names after the ordinary labels
      // have settled. On older engines use the labeled catalog positions.
      const defer=!!entities&&Array.isArray(engine.deferredPlacements)&&!engine.shadowPass;
      if(entities)for(const r of visible){
         // Register one background entity per region before optimization.
         // Measure and place it just once, when the obstacles are known.
         const p=r.points[0];
         const label=new LabelEntity({x0:p.x,y0:p.y,x1:p.x+1,y1:p.y+1},p,0,ABL_CONSTELLATIONS[r.code],this);
         label.background=true;label.movable=false;label.deferredPlacement=defer;
         entities.push(label);r.entity=label;
      }
      const draw=(obstacles,clutter=null)=>{
         this.visibleNames=[];
         for(const r of visible){
            const {text,rect,center}=ablConstellationPlacement(r,font,this.mode,w,h,obstacles,clutter);
            this.visibleNames.push(text);obstacles.push(rect);
            if(r.entity){
               r.entity.rect=rect;r.entity.center=center;r.entity.text=text;
            }else{
               g.font=font;g.pen=this.newLabelPen();
               const origin=Entity.textOrigin(font,text,rect.x0,rect.y1);
               g.drawText(origin.x,origin.y,text);
            }
         }
      };
      if(defer)engine.deferredPlacements.push(live=>{
         for(const e of live)if(e instanceof LabelEntity||e.entityClass==='GridLabel')reserved.push(e.rect);
         const clutter=typeof ConstellationNames!=='undefined'&&typeof ConstellationNames.Clutter==='function'
            ?ConstellationNames.Clutter(live,engine.figureLines):null;
         draw(reserved,clutter);
      });
      else{
         for(const layer of engine.layers)if(layer.visible&&layer.labelObjects)
            for(const o of layer.labelObjects)reserve(metadata.Convert_RD_I(o.posRD),65,28);
         draw(reserved);
      }
   }
}
// Keep every marker while restricting labels to a spaced subset. The native
// chart layer draws each star once and lets label placement avoid its halo.
class ABLChartCatalogLayer extends ChartCatalogLayer {
   HasLabels(object){return (!this.labelObjects||this.labelObjects.has(object))&&super.HasLabels(object);}
}
// Use PixInsight's bundled boundary polylines and projection-aware clipping.
// Dashed strokes distinguish region borders from solid constellation asterisms.
// Our existing constellation layer supplies names, so borders add no labels.
class ABLConstellationBordersLayer extends ConstBordersLayer {
   constructor(color){super();this.visible=true;this.gprops.showLabels=false;this.gprops.lineColor=color;this.gprops.lineWidth=1.5;}
   newLinePen(scale){return new Pen(this.gprops.lineColor,this.gprops.lineWidth*scale,PenStyle.Dash);}
}
function ablChartLabels(layers,metadata,width,height,details={}){
   let candidates=[],occupied=new Set,count=0;
   for(let layer of layers){layer.labelObjects=new Set;if(!layer.gprops.showLabels)continue;for(let object of layer.objects||[])if(object){let p=metadata.Convert_RD_I(object.posRD),margin=details.objectDetails&&!layer.isStar?Math.min(200,width/4):65;if(p&&p.x>margin&&p.x<width-Math.max(150,margin)&&p.y>45&&p.y<height-65)candidates.push({layer,object,p});}}
   candidates.sort((a,b)=>(a.layer.isStar?1:0)-(b.layer.isStar?1:0)||(Number.isFinite(a.object.magnitude)?a.object.magnitude:14)-(Number.isFinite(b.object.magnitude)?b.object.magnitude:14)||(b.object.diameter||0)-(a.object.diameter||0));
   let density=details.labelDensity==='sparse'?.55:details.labelDensity==='detailed'?1.6:1,area=width*height/(1440*780),stars=0;
   let cellWidth=(details.objectDetails?280:160)/Math.sqrt(density),cellHeight=(details.objectDetails?100:64)/Math.sqrt(density);
   for(let entry of candidates){
      let cell=Math.floor(entry.p.x/cellWidth)+','+Math.floor(entry.p.y/cellHeight),star=entry.layer.isStar===true;
      if(!occupied.has(cell)&&(star?stars<Math.ceil(32*density*area):count<Math.ceil(72*density*area))){occupied.add(cell);entry.layer.labelObjects.add(entry.object);if(star)++stars;else ++count;}
   }
   return count;
}
// An empty path selects PixInsight's configured local outline databases.
// Explicit Stellarium files remain an optional override stored in preferences.
function ablDefaultContourPath(){return '';}
function ablContoursAvailable(state){return !!state&&['bundled','loaded'].includes(state.status);}
// An empty path uses bundled outlines; custom files are validated separately.
// Keep source availability outside collection data and validate on selection.
function ablContourFileState(path){
   if(!path){let available=typeof NebulaOutlines!=='undefined'&&NebulaOutlines.IsAvailable();return {path:'',status:available?'bundled':'unavailable',count:0,error:available?'':'PixInsight nebula outline databases are unavailable.'};}
   if(!File.exists(path))return {path,status:'missing',count:0,error:'The selected file no longer exists.'};
   try{return {path,status:'loaded',count:ABL.parseOutlines(File.readTextFile(path)).length,error:''};}
   catch(e){return {path,status:'invalid',count:0,error:String(e)};}
}
function ablBundledContours(metadata,level=2){
   let outlines=[];
   for(let [key,entries] of NebulaOutlines.Search(metadata)){
      if(!entries.length)continue;
      let shift=NebulaOutlines.PlaceShift(metadata,entries[0].ra,entries[0].dec);
      for(let ring of NebulaOutlines.Shift(NebulaOutlines.Select(entries,level),shift.dx,shift.dy)){
         let points=[];for(let p of ring){let x=p.x;if(points.length){let previous=points[points.length-1].x;while(x-previous>180)x-=360;while(x-previous< -180)x+=360;}points.push(new Point(x,p.y));}
         if(points.length>2){let first=points[0],last=points[points.length-1];if(first.x!==last.x||first.y!==last.y)points.push(new Point(first.x,first.y));outlines.push({name:key,points});}
      }
   }
   return outlines;
}
class ABLNebulaContoursLayer extends Layer {
   constructor(outlines,style){super('Nebula contours','Local catalog boundaries');this.outlines=outlines;this.visible=true;this.count=0;this.color=style.vintage?0xffa18557:0xff739584;}
   Draw(g,metadata){
      this.count=0;g.pen=new Pen(this.color,1.5);let w=metadata.scaledWidth,h=metadata.scaledHeight;
      for(let outline of this.outlines){
         let visible=false;
         for(let line of GridLayerBase.convertLines(metadata,outline.points)){
            // The graphics context clips to the sky rectangle. Count only
            // polylines whose projected bounds intersect this map.
            let bounds=line.reduce((b,p)=>({x0:Math.min(b.x0,p.x),y0:Math.min(b.y0,p.y),x1:Math.max(b.x1,p.x),y1:Math.max(b.y1,p.y)}),{x0:Infinity,y0:Infinity,x1:-Infinity,y1:-Infinity});
            if(bounds.x1<0||bounds.x0>w||bounds.y1<0||bounds.y0>h)continue;
            g.drawPolyline(line);visible=true;
         }
         if(visible)++this.count;
      }
   }
}
// Appearance affects drawing only. The styles share the same projection,
// catalog selection, magnitude limits, label spacing and angular scale.
function ablChartStyle(key){
   return key==='observing-atlas'?{
      key:'observing-atlas',name:'Observing Atlas',face:'DejaVu Sans',vintage:false,atlas:true,
      sky:0xffffffff,band:0xffffffff,ink:0xff20252b,secondary:0xff56616b,
      star:0xff111111,faintStar:0xff4c5054,grid:0xffdce1e6,gridLabel:0xff687785,
      asterism:0xff7390ae,constellation:0xff8c9eae,object:0xff42756b,objectLabel:0xff253b48,
      accent:0xff315d83,rule:0xffb9c6d1,border:0xffb19d9d
   }:key==='vintage-atlas'?{
      key:'vintage-atlas',name:'Vintage Atlas',face:'DejaVu Serif',vintage:true,
      sky:0xfff3e9d2,band:0xffe9dcc0,ink:0xff43382a,secondary:0xff705e47,
      star:0xff43382a,faintStar:0xff7b6850,grid:0xffc6b798,gridLabel:0xff887455,
      asterism:0xffa18b6c,constellation:0xff766044,object:0xff806243,objectLabel:0xff513b26,
      accent:0xff994a32,rule:0xffbba580,border:0xffa1805e
   }:{
      key:'modern-editorial',name:'Modern Editorial',face:'DejaVu Sans',vintage:false,
      sky:0xff000000,band:0xff141c26,ink:0xffedf3f7,secondary:0xffb5c4d2,
      star:0xffe4ebf1,faintStar:0xff92a3b3,grid:0xff29333e,gridLabel:0xff8a9bab,
      asterism:0xff60768a,constellation:0xffa8bacb,object:0xff89aebc,objectLabel:0xffe3edf5,
      accent:0xff8edbd1,rule:0xff3b4b5d,border:0xff6f829b
   };
}
// List the installed, fixed-sky local annotation catalogs with their purpose.
// Online VizieR and time-dependent solar-system catalogs are deliberately not
// queried by this offline J2000 finder. Availability is checked at runtime.
function ablChartCatalogs(){
   return [
      {key:'messier',label:'Messier',content:'Bright deep-sky objects',catalog:new MessierCatalog},
      {key:'ngc',label:'NGC/IC',content:'Galaxies, nebulae, clusters',catalog:new NGCICCatalog},
      {key:'caldwell',label:'Caldwell',content:'Deep-sky selection',catalog:typeof CaldwellCatalog!=='undefined'?new CaldwellCatalog:null},
      {key:'collinder',label:'Collinder',content:'Open clusters',catalog:typeof CollinderCatalog!=='undefined'?new CollinderCatalog:null},
      {key:'snr',label:'Green SNR',content:'Supernova remnants',catalog:typeof SNRCatalog!=='undefined'?new SNRCatalog:null},
      {key:'wise-hii',label:'WISE H II',content:'H II regions and candidates',catalog:typeof WISEHIICatalog!=='undefined'?new WISEHIICatalog:null},
      {key:'mandel-wilson',label:'Mandel–Wilson',content:'Integrated flux nebulae',catalog:typeof MandelWilsonCatalog!=='undefined'?new MandelWilsonCatalog:null}
   ].map(entry=>{entry.available=!!entry.catalog&&File.exists(entry.catalog.catalogPath);
      entry.hasMagnitude=!!entry.catalog&&entry.catalog.fields.includes('Magnitude');return entry;});
}
function ablExtraChartCatalogs(){return ablChartCatalogs().slice(2);}
function ablChartCatalogKeys(options){
   let selected=Array.isArray(options.extraCatalogs)?options.extraCatalogs:[];
   return ['caldwell','collinder','snr','wise-hii','mandel-wilson'].filter(key=>selected.includes(key));
}
function ablChartMagnitudeLimits(degrees){return {normal:Math.min(14,9-2*Math.log10(degrees/30)),faint:Math.min(16,11-2*Math.log10(degrees/30))};}
// Normalize per-catalog display settings for rendering and cache keys. When
// catalogs[key] is absent, derive defaults from ngc/faintNGC/extraCatalogs.
// Installed catalog capabilities determine which properties are effective.
function ablChartCatalogOptions(options={}){
   return ablChartCatalogs().map(entry=>{
      let raw=options.catalogs&&options.catalogs[entry.key],legacy=entry.key==='messier'||entry.key==='ngc'&&(options.ngc===true||options.faintNGC===true)||ablChartCatalogKeys(options).includes(entry.key);
      return {key:entry.key,enabled:entry.available&&(raw?raw.enabled===true:legacy),labels:!raw||raw.labels!==false,
         mode:entry.hasMagnitude&&raw&&['auto','manual','unlimited'].includes(raw.mode)?raw.mode:'auto',
         magnitude:entry.hasMagnitude&&raw&&raw.mode==='manual'&&Number.isFinite(raw.magnitude)?Math.max(-5,Math.min(25,raw.magnitude)):null,
         faint:!raw&&entry.key==='ngc'&&options.faintNGC===true};
   });
}
function ablCatalogMagnitude(entry,choice,degrees){
   if(!entry.hasMagnitude||choice.mode==='unlimited')return Catalog.NullMag;
   if(choice.mode==='manual'&&choice.magnitude!==null)return choice.magnitude;
   let limits=ablChartMagnitudeLimits(degrees);return choice.key==='messier'||choice.key==='ngc'&&!choice.faint?limits.normal:limits.faint;
}
// A table chart snapshots visible rows, never export checks or highlighted rows.
// Keep identity, coordinates and sizes in its cache key; numbering follows the
// table order, including rows without coordinates in the printed object key.
function ablTableChartTargets(records){
   return records.map(r=>({id:r.id,designation:r.designation,name:ABL.objectHeading(r.designation,r.name),ra:r.ra,dec:r.dec,
      size:r.size?ABL.copy(r.size):null,type:r.objectType,displayName:r.name,aliases:(ABL.meta(r.object).aliases||[]).slice()}));
}
function ablChartTargetPosition(t){return Number.isFinite(t.ra)&&t.ra>=0&&t.ra<360&&Number.isFinite(t.dec)&&Math.abs(t.dec)<=90;}
// The center of a visible nebula can differ from its catalog position.
// Only its outline moves. Keep chart markers and object coordinates intact.
function ablExtentCenter(t){
   const center=t.size?.measurementCenter;
   return center&&ablChartTargetPosition(center)?center:t;
}
function ablChartSizeText(size){
   return ABL.sizeText(size)+(ABL.validPositionAngle(size?.positionAngleDeg)?' · PA '+size.positionAngleDeg+'°':'');
}
function ablGroupChartFrame(group,preferences){
   // Fit the measured perimeter independently of the size of catalog objects
   // and of the normal minimum sky coverage for constellation charts.
   return group.outline?ablTableChartFrame(group.outline,.1,preferences.projection):
      ablTableChartFrame(group.targets,preferences.coverage,preferences.projection);
}
// Both projections use a tangent plane in radians. Keep the angular field,
// the fitting calculation and the center scale bar on the same geometry.
function ablChartProjection(coverage,choice='auto'){
   return choice==='gnomonic'||choice==='stereographic'?choice:coverage<=20?'gnomonic':'stereographic';
}
function ablChartPlaneWidth(degrees,projection){
   return projection==='stereographic'?4*Math.tan(degrees*Math.PI/720):2*Math.tan(degrees*Math.PI/360);
}
function ablMilkyWayAvailable(){
   try{return typeof MilkyWayLayer!=='undefined'&&typeof XESDServer!=='undefined'&&XESDServer.isAvailable('MilkyWay');}catch(e){return false;}
}
function ablTableChartFrame(targets,minimum=45,projection='auto'){
   const rad=Math.PI/180,width=1340,height=680,valid=targets.filter(ablChartTargetPosition);
   if(!valid.length)throw Error(targets.length?'The shown objects need coordinates. Use Edit object or Update catalogs.':'No objects match the active filters.');
   const vector=(ra,dec)=>[Math.cos(dec)*Math.cos(ra),Math.cos(dec)*Math.sin(ra),Math.sin(dec)];
   const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
   const unit=a=>{let n=Math.hypot(...a);if(n<1e-10)throw Error('These objects cannot fit in one finder chart. Narrow the filters.');return a.map(v=>v/n);};
   let centers=valid.map(t=>vector(t.ra*rad,t.dec*rad)),initial=unit(centers.reduce((a,v)=>a.map((x,i)=>x+v[i]),[0,0,0])),points=[];
   for(let t of valid){
      const origin=ablExtentCenter(t);
      if(origin!==t)points.push(vector(t.ra*rad,t.dec*rad));
      let ra=origin.ra*rad,dec=origin.dec*rad,c=vector(ra,dec),east=[-Math.sin(ra),Math.cos(ra),0],north=[-Math.sin(dec)*Math.cos(ra),-Math.sin(dec)*Math.sin(ra),Math.cos(dec)];points.push(c);
      // Enclose the full major diameter without inventing a position angle.
      let radius=t.size?t.size.majorArcmin/120*rad:0;
      if(radius)for(let i=0;i<32;++i){let a=i*Math.PI/16;points.push(c.map((v,j)=>v*Math.cos(radius)+(east[j]*Math.cos(a)+north[j]*Math.sin(a))*Math.sin(radius)));}
   }
   const fit=kind=>{
      let center=initial.slice(),ra,dec,east,north,bounds;
      for(let pass=0;pass<4;++pass){
         ra=Math.atan2(center[1],center[0]);dec=Math.asin(Math.max(-1,Math.min(1,center[2])));
         east=[-Math.sin(ra),Math.cos(ra),0];north=[-Math.sin(dec)*Math.cos(ra),-Math.sin(dec)*Math.sin(ra),Math.cos(dec)];
         bounds={x0:Infinity,x1:-Infinity,y0:Infinity,y1:-Infinity};
         for(let p of points){let z=dot(p,center);if(z<=.001)throw Error('These objects span too much sky for one finder chart. Narrow the filters.');
            let f=kind==='stereographic'?2/(1+z):1/z,x=dot(p,east)*f,y=dot(p,north)*f;
            bounds.x0=Math.min(bounds.x0,x);bounds.x1=Math.max(bounds.x1,x);bounds.y0=Math.min(bounds.y0,y);bounds.y1=Math.max(bounds.y1,y);}
         if(pass<3){let x=(bounds.x0+bounds.x1)/2,y=(bounds.y0+bounds.y1)/2,r=Math.hypot(x,y);
            if(r>1e-12){let a=kind==='stereographic'?2*Math.atan(r/2):Math.atan(r);center=unit(center.map((v,i)=>v*Math.cos(a)+(x*east[i]+y*north[i])*Math.sin(a)/r));}}
      }
      // Reserve marker space on both axes, including the shorter map height.
      let plane=Math.max(Math.abs(bounds.x0),Math.abs(bounds.x1))/(1-120/width);
      plane=Math.max(plane,Math.max(Math.abs(bounds.y0),Math.abs(bounds.y1))*width/(height-120));
      let angle=kind==='stereographic'?4*Math.atan(plane/2):2*Math.atan(plane);
      let coverage=Math.ceil(Math.max(minimum,angle/rad)*100)/100;
      if(coverage>170)throw Error('These objects need more than 170° coverage. Narrow the filters.');
      return {ra:(ra/rad+360)%360,dec:dec/rad,coverage,projection:kind,plotted:valid.length,missing:targets.length-valid.length};
   };
   let kind=ablChartProjection(minimum,projection),frame;
   try{frame=fit(kind);}catch(e){if(projection!=='auto'||kind!=='gnomonic')throw e;frame=fit('stereographic');}
   if(projection==='auto'&&frame.projection==='gnomonic'&&frame.coverage>20)frame=fit('stereographic');
   // Rounding near the automatic threshold must not switch the renderer back
   // to a different projection than the one used to fit the group.
   if(projection==='auto'&&frame.projection==='stereographic')frame.coverage=Math.max(20.01,frame.coverage);
   return frame;
}
// Project a target's angular diameters on the same sphere as the stars. A
// pixel ellipse at the chart center scale would be wrong away from the center,
// particularly in constellation charts. Position angle is north through east.
function ablTargetExtent(metadata,target){
   const size=target.size;
   if(!ablChartTargetPosition(target)||!ABL.validSize(size))return null;
   target=ablExtentCenter(target);
   const rad=Math.PI/180,major=size.majorArcmin*rad/120,minor=(size.minorArcmin||size.majorArcmin)*rad/120;
   const known=ABL.validPositionAngle(size.positionAngleDeg);
   const pa=known?size.positionAngleDeg*rad:Math.PI/2,cp=Math.cos(pa),sp=Math.sin(pa);
   const cd=Math.cos(target.dec*rad),sd=Math.sin(target.dec*rad),points=[];
   // Sample more densely for large, highly magnified targets. Always include
   // the four axis endpoints; keep even subpixel targets at their true scale.
   const count=4*Math.min(64,Math.max(6,Math.ceil(Math.sqrt(size.majorArcmin/(60*metadata.resolution)))));
   for(let i=0;i<count;++i){
      const t=2*Math.PI*i/count,u=major*Math.cos(t),v=minor*Math.sin(t);
      const east=u*sp+v*cp,north=u*cp-v*sp,d=Math.hypot(u,v);
      // Rotate the local tangent vector by its angular length. atan2 remains
      // well defined across RA zero and for an ellipse enclosing a pole.
      const s=d?Math.sin(d)/d:1,c=Math.cos(d);
      const x=cd*c-sd*north*s,y=east*s,z=sd*c+cd*north*s;
      const ra=(target.ra+Math.atan2(y,x)/rad+360)%360,dec=Math.atan2(z,Math.hypot(x,y))/rad;
      const p=metadata.Convert_RD_I(new Point(ra,dec));
      if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y))return null;
      points.push(p);
   }
   return {points,unknownAngle:minor<major&&!known};
}

// Draw explicit targets only. Catalog symbols and measured nebula contours
// stay independent. The engine clips this vector layer to each map frame.
class ABLTargetExtentLayer extends Layer {
   constructor(targets,style){
      super('Apparent size','Angular extent of the selected targets');
      this.targets=targets;this.color=style.accent;this.visible=true;this.count=0;this.unknownAngle=false;
   }
   Draw(g,metadata){
      this.count=0;this.unknownAngle=false;
      const tint=new Brush(((this.color&0xffffff)|0x2a000000)>>>0);
      for(const target of this.targets){
         const area=ablTargetExtent(metadata,target);if(!area)continue;
         const {points,unknownAngle}=area;
         g.fillPolygon(points,tint,FillRule.OddEven);
         g.pen=unknownAngle?new Pen(this.color,2,PenStyle.Dash):new Pen(this.color,2);
         g.drawPolyline(points.concat(points[0]));
         this.unknownAngle=this.unknownAngle||unknownAngle;++this.count;
      }
   }
}

// Explicit table targets are always marked, independently of catalog switches,
// magnitude cutoffs and label density. Number labels use leader lines where
// needed; the complete names appear in a separate key below the sky map.
function ablDrawTableTargets(recording,metadata,targets,style){
   let g=recording,labels=[],markers=[];const w=metadata.width,h=metadata.height;
   try{
      g.antialiasing=true;g.textAntialiasing=true;g.font=new Font(style.face,23,'px');g.font.bold=true;
      for(let i=0;i<targets.length;++i){let t=targets[i];if(!ablChartTargetPosition(t))continue;
         let p=metadata.Convert_RD_I(new Point(t.ra,t.dec));
         if(!p||p.x<0||p.y<0||p.x>w||p.y>h)throw Error('A table target fell outside the chart. Narrow the filters and try again.');
         markers.push({number:i+1,x:p.x,y:p.y});
      }
      for(let p of markers){
         let text=String(p.number),tw=g.font.width(text)+12,th=31,best=null,cost=Infinity;
         for(let radius of [30,50,75,105,140])for(let a=0;a<12;++a){let x=p.x+radius*Math.cos(a*Math.PI/6)-tw/2,y=p.y+radius*Math.sin(a*Math.PI/6)-th/2;
            if(x<5||y<5||x+tw>w-5||y+th>h-5)continue;
            let overlap=labels.filter(b=>x<b.x+b.w+4&&x+tw+4>b.x&&y<b.y+b.h+4&&y+th+4>b.y).length;
            let obscured=markers.filter(m=>m.x>x-8&&m.x<x+tw+8&&m.y>y-8&&m.y<y+th+8).length;
            let score=overlap*100000+obscured*10000+radius+a*.01;if(score<cost){cost=score;best={x,y,w:tw,h:th};}
         }
         if(!best)best={x:Math.max(5,Math.min(w-tw-5,p.x+14)),y:Math.max(5,Math.min(h-th-5,p.y+14)),w:tw,h:th};
         labels.push(best);g.pen=new Pen(style.accent,1);g.drawLine(p.x,p.y,best.x+tw/2,best.y+th/2);
         g.pen=new Pen(style.sky,5);g.strokeEllipse(p.x-8,p.y-8,p.x+8,p.y+8);
         g.pen=new Pen(style.accent,2.5);g.strokeEllipse(p.x-8,p.y-8,p.x+8,p.y+8);
         g.fillRect(best.x,best.y,best.x+tw,best.y+th,new Brush(style.accent));g.pen=new Pen(style.band);g.drawText(best.x+6,best.y+24,text);
      }
   }finally{g.end();}
   return markers;
}
function ablTableChartKey(targets,font,details,width){
   // Keep short entries aligned. Longer labels span adjacent columns and
   // only wrap when they exceed the entire printable width of the key.
   const columns=4,gap=24,columnWidth=(width+gap)/columns,cells=[],rowHeights=[];
   let column=0,row=0;
   for(let i=0;i<targets.length;++i){let t=targets[i],text=(i+1)+'. '+t.name;
      if(!ablChartTargetPosition(t))text+=' · coordinates missing';
      else if(details.objectDetails)text+=' · '+t.type+(t.size?' · '+ablChartSizeText(t.size):'');
      const measured=font.width(text),span=Math.min(columns,Math.ceil((measured+gap)/columnWidth));
      if(column+span>columns){++row;column=0;}
      const lines=[];
      if(measured<=width)lines.push(text);
      else{
         let line='';
         for(let c of text){
            if(line&&font.width(line+c)>width){
               const split=c===' '?line.length:line.lastIndexOf(' ');
               lines.push(split>0?line.slice(0,split):line);
               line=split>0?line.slice(split+1):'';
               if(c===' ')continue;
            }
            line+=c;
         }
         if(line)lines.push(line);
      }
      rowHeights[row]=Math.max(rowHeights[row]||0,lines.length*27+14);
      cells.push({column,row,lines});column+=span;
   }
   return {cells,rowHeights,height:60+rowHeights.reduce((a,b)=>a+b,0),columnWidth};
}
// A small adapter keeps the manager's catalog choices and label-density
// preferences while using PixInsight's vector symbols and label placement.
class ABLSkyChartEngine extends SkyChartEngine {
   constructor(details,style){super();this.ablDetails=details;this.ablStyle=style;this.ablOutlineData=[];this.ablLabelCount=0;this.ablOutlineCount=0;}
   LoadLayers(){
      super.LoadLayers();
      if(this.layerErrors.length)throw Error(this.layerErrors.join('\n'));
      let details=this.ablDetails,byName=new Map,used=new Set;
      this.ablOutlineCount=0;
      if(details.contours){
         let data=details.contourPath?this.ablOutlineData:ablBundledContours(this.metadata,details.outlineLevel);
         for(let outline of data){let key=NebulaOutlines.Key(outline.name);if(!byName.has(key))byName.set(key,[]);byName.get(key).push(outline);}
         this.ablOutlineData=data;
      }
      for(let layer of this.layers)if(layer.visible&&layer instanceof ABLChartCatalogLayer){
         layer.isStar=layer.isStarLayer;
         for(let o of layer.objects||[])if(o){
            if(layer.isStarLayer){
               let name=details.starNames&&layer.catalog instanceof NamedStarsCatalog?String(o['Common name']||o.name||''):'';
               if(name&&layer.catalog.translateGreekLetters)name=layer.catalog.translateGreekLetters(name);
               const band=layer.catalog.ablBand||'mag';
               o['ABL star label']=[name,details.starMagnitudes&&Number.isFinite(o.magnitude)?band+' '+o.magnitude.toFixed(1):''].filter(Boolean).join(' · ');
            }else{
               o['ABL type']=o.Type||ChartSymbols.TypeNames[o.chartType]||'';
               o['ABL size']=ablChartSize(o,layer.catalog.name);
               o['ABL details']=ABL.chartObjectDetails(Object.assign({},o,{Type:''}));
               // Native catalog markers use the actual outline when present.
               // Unlisted nebulae remain in the separate context layer below.
               for(let name of [o.name,o['NGC/IC']]){let key=NebulaOutlines.Key(name),outlines=byName.get(key);if(!outlines)continue;
                  o.outline=outlines.map(outline=>outline.points);used.add(key);break;
               }
            }
         }
      }
      if(details.contours){
         this.ablOutlineCount=Array.from(used).reduce((n,key)=>n+byName.get(key).length,0);
         this.ablContours=new ABLNebulaContoursLayer(this.ablOutlineData.filter(o=>!used.has(NebulaOutlines.Key(o.name))),this.ablStyle);
         this.layers.unshift(this.ablContours);
      }
   }
   RemoveDuplicates(){
      super.RemoveDuplicates();
      this.ablLabelCount=ablChartLabels(this.layers.filter(l=>l.visible&&l instanceof ABLChartCatalogLayer),this.metadata,this.frame.width,this.frame.height,this.ablDetails);
   }
}

// CatalogRecord can lose both the axis ratio and a zero PA when the
// angle is zero or absent. Recover only a unique ID and coordinate match
// in this same installed catalog. A blank PA stays unknown for dashed ellipses.
function ablChartSize(record,catalog){
   if(!Number.isFinite(record.diameter)||record.diameter<=0)return null;
   const major=record.diameter*60;
   const minor=Number.isFinite(record.axisRatio)&&record.axisRatio>1?major/record.axisRatio:null;
   const size={majorArcmin:major,minorArcmin:minor,source:'PixInsight local catalog: '+catalog};
   if(ABL.validPositionAngle(record.posAngle))size.positionAngleDeg=record.posAngle;
   else if(!minor&&record.name&&record.posRD){
      const file=ablSizeFile(catalog);
      if(file){
         const match={name:record.name,ra:record.posRD.x,dec:record.posRD.y,catalogs:[catalog]};
         const raw=ablLocalMeasurements(match,file).size;
         if(raw&&(raw.minorArcmin>0&&raw.minorArcmin<raw.majorArcmin||ABL.validPositionAngle(raw.positionAngleDeg)))return raw;
      }
   }
   return ABL.validSize(size)?size:null;
}
// Interaction metadata uses the same projection and frame as the drawing.
// Keep only catalog facts, never native catalog/engine references. Catalog
// symbols with centers outside the map and outline-only context are not picks.
function ablChartPick(record,catalog,isStar=false){
   let name=String(record.name||'').trim(),type=isStar?'Star':String(record.Type||record['ABL type']||'').trim();
   let aliases=[name,record['NGC/IC'],record['Common name']].filter(v=>typeof v==='string'&&v.trim()).map(v=>v.trim());
   const size=isStar?null:record['ABL size']??ablChartSize(record,catalog);
   // Gaia XPSD records intentionally omit source identifiers. A positional
   // caption identifies the symbol on screen but is never a fabricated ID.
   return {designation:name,name:String(record['Common name']||name||(isStar?'Star at '+ABL.formatRA(record.posRD.x)+' '+ABL.formatDec(record.posRD.y):'')),type,aliases,ra:record.posRD.x,dec:record.posRD.y,
      magnitude:Number.isFinite(record.magnitude)&&Math.abs(record.magnitude)<90?record.magnitude:null,size,catalog,objectId:''};
}
function ablChartPicks(engine,object,targets,centerPick=null){
   let hits=[],frame=engine.frame,metadata=engine.metadata;
   const add=(pick,p,priority)=>{
      if(p&&p.x>=0&&p.y>=0&&p.x<=metadata.width&&p.y<=metadata.height&&(pick.designation||pick.name))
         hits.push(Object.assign(pick,{x:p.x+frame.x0,y:p.y+frame.y0,priority}));
   };
   for(let star of engine.chartStars){
      const catalog=star.layer.catalog,pick=ablChartPick(star.record,catalog.name,true);
      if(catalog.ablBand)pick.magBand=catalog.ablBand;
      add(pick,star,0);
   }
   for(let layer of engine.layers)if(layer.visible&&layer instanceof ABLChartCatalogLayer&&!layer.isStarLayer&&layer.gprops.showMarkers){
      let records=layer.GetObjects();if(!records||layer.maxObjects>=0&&records.length>layer.maxObjects)continue;
      for(let o of records)if(o){
         // An outline with no projected segments is not visible in this map.
         if(o.outline&&!CatalogLayer.ProjectOutline(metadata,o.outline,o.outlineOpen===true).length)continue;
         add(ablChartPick(o,layer.catalog.name),metadata.Convert_RD_I(o.posRD),1);
      }
   }
   // Explicit table targets take precedence over coincident context markers.
   let explicit=targets||(centerPick?[]:[{id:ABL.meta(object).objectId,designation:ABL.catalogIdentifier(object),name:ABL.meta(object).displayName||object.name||object.nameI18n,
      ...ABL.position(object),size:ABL.angularSize(object),type:ABL.objectType(object),aliases:ABL.meta(object).aliases||[]}]);
   if(!targets&&centerPick)add(ABL.copy(centerPick),metadata.Convert_RD_I(new Point(centerPick.ra,centerPick.dec)),2);
   for(let t of explicit)if(ablChartTargetPosition(t)){
      let aliases=Array.from(new Set([t.designation||t.name].concat(t.aliases||[]))),keys=new Set(aliases.map(ABL.norm));
      let catalogHit=hits.find(h=>h.aliases.some(a=>keys.has(ABL.norm(a))));
      add({objectId:t.id||'',designation:t.designation||t.name,name:t.displayName||t.name||t.designation,type:t.type||'',
         size:t.size||null,ra:t.ra,dec:t.dec,magnitude:catalogHit?catalogHit.magnitude:null,aliases,
         catalog:catalogHit?catalogHit.catalog:'Collection target'},metadata.Convert_RD_I(new Point(t.ra,t.dec)),2);
   }
   return hits;
}
function ablOffsetChartPicks(hits,x,y){return hits.map(h=>Object.assign({},h,{x:h.x+x,y:h.y+y}));}
// A uniform grid bounds mouse-move work even in a dense local star field.
// Distance is measured on screen, with a fixed logical-pixel pick tolerance.
class ABLChartHitIndex {
   constructor(hits){
      this.cells=new Map;this.cellSize=32;this.x0=this.y0=Infinity;this.x1=this.y1=-Infinity;
      for(let h of hits||[]){let ix=Math.floor(h.x/this.cellSize),iy=Math.floor(h.y/this.cellSize),key=ix+','+iy;
         this.x0=Math.min(this.x0,ix);this.x1=Math.max(this.x1,ix);this.y0=Math.min(this.y0,iy);this.y1=Math.max(this.y1,iy);
         if(!this.cells.has(key))this.cells.set(key,[]);this.cells.get(key).push(h);
      }
   }
   hit(x,y,scale,tolerance=9,tie=2){
      if(!Number.isFinite(scale)||scale<=0||!Number.isFinite(x)||!Number.isFinite(y))return null;
      // Round trips through chart coordinates at fractional zoom can put
      // an exact boundary a few floating-point units beyond the hit radius.
      tolerance+=1e-7;tie+=1e-7;
      let radius=tolerance/scale,best=null,distance=Infinity;
      // A long printed object key can make Fit very small. Bound the search
      // to occupied map cells, not the enormous inverse screen-pixel radius.
      for(let ix=Math.max(this.x0,Math.floor((x-radius)/this.cellSize));ix<=Math.min(this.x1,Math.floor((x+radius)/this.cellSize));++ix)
         for(let iy=Math.max(this.y0,Math.floor((y-radius)/this.cellSize));iy<=Math.min(this.y1,Math.floor((y+radius)/this.cellSize));++iy)
            for(let h of this.cells.get(ix+','+iy)||[]){let d=Math.hypot(h.x-x,h.y-y)*scale;
               if(d>tolerance)continue;
               // Prefer the closest symbol; prefer an explicit target when
               // its center is within two logical pixels of the other hit.
               if(!best||d<distance-tie||Math.abs(d-distance)<=tie&&h.priority>best.priority){best=h;distance=d;}
            }
      return best;
   }
}
function ablChartPickObject(hit){
   let o=ablLocalRecord({name:hit.designation,names:hit.aliases||[],type:hit.type,ra:hit.ra,dec:hit.dec,
      magnitude:hit.magnitude,catalogs:[hit.catalog]},hit.designation);
   o.name=o.nameI18n=hit.name||hit.designation;
   if(!hit.designation){
      let m=ABL.meta(o);delete m.catalogMainId;m.aliases=[];
      m.catalogSummary=['Star','Local catalogs: '+hit.catalog,Number.isFinite(hit.magnitude)?'Catalog magnitude: '+hit.magnitude:'',
         'This local catalog record has no source identifier. Coordinates are J2000.'].filter(Boolean).join('\n');
   }
   if(ABL.validSize(hit.size))ABL.meta(o).catalogAngularSize=ABL.copy(hit.size);
   return o;
}
function ablChartPickMatches(doc,hit){
   if(hit.objectId){let r=ABL.refs(doc).find(r=>ABL.meta(r.object).objectId===hit.objectId);if(r)return [{id:hit.objectId,object:r.object}];}
   if(!hit.designation)return [];
   return ABL.duplicateMatches(doc,ablChartPickObject(hit));
}
function ablChartPickText(hit){
   if(!hit)return '';
   return [hit.designation?ABL.objectHeading(hit.designation,hit.name):hit.name,hit.type,'Size: '+ablChartSizeText(hit.size),
      Number.isFinite(hit.magnitude)?(hit.magBand||'mag')+' '+Number(hit.magnitude.toFixed(2)):'Magnitude unavailable'].filter(Boolean).join(' · ');
}

// Replaying a recording into another recording flattens its nested drawings.
// Keep the catalog label layers as separate slots in the final chart instead.
// Only these slots need repainting after a drag, without a new catalog query.
function ablDrawEditableMap(g,map,panel,x,y){
   const state=map.labelState,original=state.snapshot(Array.from(state.units.values()));
   let customSlot;
   for(let group of state.groups)group.slot.clear();
   g.pushState();
   try{
      g.translateTransformation(x,y);map.paint(g);
      g.translateTransformation(state.origin.x,state.origin.y);
      g.clipRect=new Rect(0,0,state.width,state.height);g.clipping=true;
      for(let group of state.groups){group.slot=g.nested();state.paintGroup(group);}
      customSlot=g.nested();
   }finally{g.popState();}
   // Retain only the star geometry needed by the engine's label outlines.
   if(state.stars)state.stars=state.stars.map(s=>({x:s.x,y:s.y,R:s.R??s.r}));
   return {panel,x:x+state.origin.x,y:y+state.origin.y,state,original,
      metadata:map.pageMetadata,customSlot,customLines:[]};
}

// The page solution includes the grid margins. Mouse hits and text rectangles
// are relative to the sky frame, independent of preview zoom and pan.
function ablLabelSkyPosition(frame,p){
   const {origin,width,height}=frame.state;
   if(p.x<0||p.y<0||p.x>width||p.y>height)return null;
   const rd=frame.metadata.Convert_I_RD(new Point(p.x+origin.x,p.y+origin.y));
   if(!rd||!Number.isFinite(rd.x)||!Number.isFinite(rd.y)||Math.abs(rd.y)>90)return null;
   return {ra:(rd.x%360+360)%360,dec:rd.y};
}
function ablLabelMapPoint(frame,item){
   const p=frame.metadata.Convert_RD_I(new Point(item.ra,item.dec));
   if(!p)return null;
   const {origin,width,height}=frame.state,x=p.x-origin.x,y=p.y-origin.y;
   // Round trips through the sky projection can move a point exactly on
   // the frame boundary a small fraction of a pixel outside the rectangle.
   const epsilon=1e-6;
   return x>=-epsilon&&x<=width+epsilon&&y>=-epsilon&&y<=height+epsilon?
      {x:Math.range(x,0,width),y:Math.range(y,0,height)}:null;
}

// Custom labels have their own final drawing layer. A label outside the
// projected field stays in the layout until its sky position is visible.
function ablCustomLabelLine(frame,item,style){
   const center=ablLabelMapPoint(frame,item);
   if(!center)return null;
   const {width,height}=frame.state;
   let pixels=20*item.scale,font=new Font(style.face,pixels,'px');
   let size=ChartLabels.TextSize(font,item.text);
   if(size.width>width-8){
      pixels=Math.max(1,Math.floor(pixels*(width-8)/size.width));
      font=new Font(style.face,pixels,'px');size=ChartLabels.TextSize(font,item.text);
   }
   // Keep the text inside the frame without changing the saved sky anchor.
   const w=size.width,h=size.height,side=center.x<width/2?1:-1;
   const dx=item.leader?(item.dx??side*(w/2+32)):0,dy=item.leader?(item.dy??-22):0;
   const x0=Math.range(center.x+dx-w/2,2,width-w-2),y0=Math.range(center.y+dy-h/2,2,height-h-2);
   const rect={x0,y0,x1:x0+w,y1:y0+h};
   return {custom:item,text:item.text,font,fontScale:item.scale,rect,center,
      color:item.color??style.accent,edited:item.scale!==1||item.dx!==null,
      leader:item.leader?LeaderLines.Segment(center,0,rect,2,4):null};
}
function ablDrawCustomLabels(frame,items,style){
   const g=frame.customSlot;
   g.clear();frame.customLines=[];
   if(!items?.length)return;
   g.antialiasing=true;g.textAntialiasing=true;
   for(let item of items){
      if(item.panel!==frame.panel)continue;
      const line=ablCustomLabelLine(frame,item,style);
      if(!line)continue;
      frame.customLines.push(line);
      const {leader,rect,font,text,color}=line;
      g.pen=new Pen(color,1.4);
      if(leader)g.drawLine(leader.x0,leader.y0,leader.x1,leader.y1);
      g.font=font;
      const origin=Entity.textOrigin(font,text,rect.x0,rect.y1);
      g.drawText(origin.x,origin.y,text);
   }
}

// Start from the automatically placed labels on each replay. Unavailable
// objects keep their stored edits for when their layer is enabled again.
function ablPaintLabelEdits(chart,edits){
   for(let frame of chart.labelFrames){
      const {panel,state,original}=frame;
      state.restore(original);
      for(let entry of edits[panel]){
         const unit=state.units.get(entry.key);
         if(!unit)continue;
         for(let line of unit.lines){
            const v=entry.deleted?null:entry.lines[line.editLine];
            if(v===undefined)continue;
            line.edited=true;
            if(v===null){line.deleted=true;continue;}
            const [ax,ay,dx,dy,k]=v,size=ChartLabels.TextSize(unit.group.style.font(k),line.text);
            line.fontScale=k;line.rect=ChartLabels.RectAt(line.center,ax,ay,dx,dy,size.width,size.height);
            // A different field or font can put an old offset past the edge.
            const r=line.rect;
            r.x0=Math.max(0,Math.min(state.width-size.width,r.x0));r.x1=r.x0+size.width;
            r.y0=Math.max(0,Math.min(state.height-size.height,r.y0));r.y1=r.y0+size.height;
            line.leaderAnchor=v.length===7?{x:v[5],y:v[6]}:null;
         }
         ChartLabels.UpdateLeader(unit.lines,state.graphicsScale);
      }
      for(let group of state.groups)state.paintGroup(group);
      ablDrawCustomLabels(frame,edits.custom,ablChartStyle(chart.style));
   }
}

function ablSaveChartBitmap(recording,path){
   TGFileProtection.assertOutsideInstallation(path,'Finder chart image');
   if(File.exists(path)||File.directoryExists(path))throw Error('The temporary chart path is already occupied.');
   let bitmap=new Bitmap(recording.width,recording.height);
   try{
      let graphics=new Graphics(bitmap);
      try{recording.paint(graphics);}finally{graphics.end();}
      bitmap.save(path);
      if(!File.exists(path))throw Error('Could not save the temporary Finder chart.');
      return bitmap;
   }catch(e){bitmap.clear();throw e;}
}

// The same recording supplies the embedded preview, the image and both vector
// formats. No temporary image window or rasterized star field is needed.
function ablSkyChart(object,fieldArcmin,skyDegrees,path,options={},local=ablLocalChartCatalog(undefined,options.starCatalog)){
   const mapOnly=options._mapOnly===true,position=ABL.position(object),width=mapOnly?600:1440,height=mapOnly?600:780,header=80;
   if(!mapOnly){TGFileProtection.assertOutsideInstallation(path,'Finder chart image');if(File.exists(path)||File.directoryExists(path))throw Error('The temporary chart path is already occupied.');}
   const targets=Array.isArray(options.tableTargets)?options.tableTargets:null;
   const details=ABL.chartDetails(targets?Object.assign({},options,{inset:false}):options),style=ablChartStyle(options.style);
   if(position.ra===null||position.dec===null)throw Error('This object needs valid coordinates first.');
   if(!Number.isFinite(fieldArcmin)||fieldArcmin<1||fieldArcmin>1800||!Number.isFinite(skyDegrees)||skyDegrees<.1||skyDegrees>(targets?170:120))throw Error('Choose valid survey and sky coverage.');
   if(details.inset&&(!Number.isFinite(details.insetDegrees)||details.insetDegrees<.1||details.insetDegrees>=skyDegrees))throw Error('Choose a close-up coverage of at least 0.1° and smaller than the overview.');
   let engine=new ABLSkyChartEngine(details,style);
   const projection=ablChartProjection(skyDegrees,details.projection);
   engine.centerRA=position.ra;engine.centerDec=position.dec;engine.projection=projection==='gnomonic'?Projection.Gnomonic:Projection.Stereographic;
   // Native fieldWidth measures the plane, not edge-to-edge sky coverage.
   engine.fieldWidth=ablChartPlaneWidth(skyDegrees,projection)*180/Math.PI;
   engine.pageFormat=SkyChartEngine.Custom;engine.pageWidth=width/SkyChartEngine.PX_PER_MM;engine.pageHeight=height/SkyChartEngine.PX_PER_MM;
   engine.pageMargin=2;engine.showLegend=false;engine.observationTime=2451545.0;engine.starColors=details.starColors;
   engine.backgroundColor=style.band;engine.mapBackgroundColor=style.sky;engine.frameColor=style.ink;engine.leaderLineColor=style.secondary;
   engine.starMinSize=2.5*details.starSize/100;engine.starMaxSize=18*details.starSize/100;engine.starHalos=true;engine.starHalo=1.8*details.starSize/100;engine.haloMapColor=true;engine.starOutlines=false;
   engine.autoStarLimit=false;engine.starLimitMagnitude=ablChartStarLimit(details,skyDegrees,local);
   // Per-catalog limits are authoritative, including No limit. Do not impose
   // a second, hidden magnitude cutoff through the engine's global default.
   engine.autoDSOLimit=false;engine.dsoLimitMagnitude=99;engine.dsoMinSize=7;engine.labelReductionFactor=.85;
   if(!style.atlas){engine.dsoLineColors=ChartSymbols.TypeNames.map(()=>style.object);engine.dsoFillColors=ChartSymbols.TypeNames.map(()=>((style.object&0xffffff)|0x18000000)>>>0);}
   let grid=new ChartGridLayer;grid.density=3;grid.gprops.lineColor=style.grid;grid.gprops.labelColor=style.gridLabel;grid.gprops.labelSize=16;grid.gprops.labelFace=style.face;
   let constellationLayer=new ABLConstellationLayer(skyDegrees>=5,details.constellationLabels,targets);
   constellationLayer.gprops.lineColor=style.asterism;constellationLayer.gprops.lineWidth=1.5;constellationLayer.gprops.labelColor=style.constellation;constellationLayer.gprops.labelFace=style.face;constellationLayer.gprops.labelSize=28;constellationLayer.gprops.labelItalic=style.vintage;
   let milkyWayAvailable=ablMilkyWayAvailable(),milkyWay=details.milkyWay&&milkyWayAvailable;
   engine.layers=[];
   if(milkyWay){let layer=new MilkyWayLayer;
      // Native fills preserve the catalog's isophotes. Style-aware tints are
      // deliberately subtle; each overlapping brightness level adds opacity.
      let tint=style.vintage?0x806846:style.atlas?0x6884a5:0x9aadc9;
      layer.gprops.lineColor=((Math.round(details.milkyWayStrength*2.55)<<24)|tint)>>>0;engine.layers.push(layer);}
   engine.layers.push(grid);const showBorders=options.borders!==false;if(showBorders)engine.layers.push(new ABLConstellationBordersLayer(style.border));engine.layers.push(constellationLayer);
   let entries=ablChartCatalogs(),choices=ablChartCatalogOptions(options),catalogLayers=[];
   for(let i=0;i<entries.length;++i){let entry=entries[i],choice=choices[i];if(!entry.available||!choice.enabled)continue;
      let layer=new ABLChartCatalogLayer(entry.catalog);layer.visible=true;layer.catalog.showOutlines=false;layer.catalog.magMax=ablCatalogMagnitude(entry,choice,skyDegrees);
      layer.gprops.showLabels=choice.labels;layer.gprops.labelFields=['','','','','Name','','',details.objectDetails?'ABL details':''];
      if(details.objectDetails)layer.gprops.labelFields[0]='ABL type';
      layer.gprops.labelFace=style.face;layer.gprops.labelSize=details.objectDetails?16:19;layer.gprops.labelColor=style.objectLabel;layer.gprops.lineWidth=1.4;
      catalogLayers.push(layer);engine.layers.push(layer);
   }
   const extents=details.showApparentSize?new ABLTargetExtentLayer(targets||[{...position,size:ABL.angularSize(object)}],style):null;
   if(extents)engine.layers.push(extents);
   let starLayers=[];
   for(let catalog of [new NamedStarsCatalog].concat(local?[local]:[])){
      let layer=new ABLChartCatalogLayer(catalog);layer.visible=true;layer.gprops.lineColor=style.star;layer.gprops.labelColor=style.secondary;layer.gprops.labelFace=style.face;layer.gprops.labelSize=17;
      layer.gprops.showLabels=details.starNames||details.starMagnitudes;layer.gprops.labelFields=['','','','','ABL star label','','',''];starLayers.push(layer);engine.layers.push(layer);
   }
   if(details.contours&&details.contourPath){if(!File.exists(details.contourPath))throw Error('The selected Stellarium outline file is unavailable. Choose another file or Use bundled in Configuration.');engine.ablOutlineData=options.outlineData||ABL.parseOutlines(File.readTextFile(details.contourPath));}
   // Close fields need room for arcminutes and seconds at both sides. Fit
   // the actual grid text before drawing so it cannot spill into the inset.
   // Group charts keep the geometry used to fit all numbered targets.
   if(!targets&&skyDegrees<=20){
      engine.UpdateGeometry();
      const gap=Math.max(engine.SideGridLabelsWidth(3)-engine.frame.x0,engine.SideGridLabelsWidth(1)-(engine.width-engine.frame.x1));
      if(gap>0)engine.pageMargin+=Math.ceil(gap+2)/SkyChartEngine.PX_PER_MM;
   }
   if(options.fieldOutline)engine.fieldOutline=options.fieldOutline;
   let map=engine.BuildChart(),targetMarkers=[],picks=ablChartPicks(engine,object,targets,options.centerPick);
   if(targets){map.pushState();try{map.translateTransformation(engine.frame.x0,engine.frame.y0);targetMarkers=ablDrawTableTargets(map,engine.metadata,targets,style);}finally{map.popState();}}
   let result={style:style.key,styleName:style.name,projection,projectionName:projection==='gnomonic'?'Gnomonic':'Stereographic',
      extentCount:extents?.count||0,milkyWay,milkyWayAvailable,starLimit:engine.chartStarLimit,starColors:engine.starColors,starSize:details.starSize,
      starSource:local?.ablKey??'bundled',starBand:local?.ablBand||'',
      coloredStars:engine.chartStars.filter(s=>Number.isFinite(s.record.chartBV)).length,borders:showBorders,catalog:local?'Local '+local.name+' and bundled stars':'Bundled named and bright stars',localGaia:!!local,
      stars:engine.chartStats.stars,objectCount:engine.chartStats.deepSky,labelCount:engine.ablLabelCount,starLabelCount:starLayers.reduce((n,l)=>n+(l.labelObjects?l.labelObjects.size:0),0),
      contourCount:(engine.ablContours?engine.ablContours.count:0)+engine.ablOutlineCount,contourSource:details.contourPath?'Stellarium file':'PixInsight local databases',details,targetMarkers,tableTargetCount:targets?targets.length:0,
      catalogs:catalogLayers.map(l=>l.catalog.name),catalogOptions:choices,constellations:constellationLayer.visibleNames,background:style.band};
   if(mapOnly)return Object.assign(result,{recording:map,picks});
   let inset=details.inset?ablSkyChart(object,fieldArcmin,details.insetDegrees,'',Object.assign({},options,{inset:false,_mapOnly:true}),local):null;
   let title=ABL.catalogIdentifier(object)||'Target',keyFont=new Font(style.face,20,'px'),key=targets?.length?ablTableChartKey(targets,keyFont,details,width-48):null;
   let legendFont=new Font(style.face,17,'px'),items=engine.SymbolLegendItems(),legendHeight=28,legend=engine.SymbolLegendLayout(items,legendFont,legendHeight);
   while(legend.width>width-48&&legendHeight<168){legendHeight+=28;legend=engine.SymbolLegendLayout(items,legendFont,legendHeight);}
   const footer=100+(items.length?legendHeight+16:0),recording=new ChartRecording(width+(inset?640:0),header+height+footer+(key?key.height:0)),g=recording;
   ChartFill.Rect(g,0,0,recording.width,recording.height,new Brush(style.band));
   const labelFrames=[ablDrawEditableMap(g,map,'main',0,header)];
   g.antialiasing=true;g.textAntialiasing=true;
   let cx=width/2,cy=header+height/2;
   if(!targets){g.pen=new Pen(style.sky,6);for(let pass=0;pass<2;++pass){if(pass)g.pen=new Pen(style.accent,2.5);g.drawLine(cx-23,cy,cx-9,cy);g.drawLine(cx+9,cy,cx+23,cy);g.drawLine(cx,cy-23,cx,cy-9);g.drawLine(cx,cy+9,cx,cy+23);}}
   g.pen=new Pen(style.vintage?style.rule:style.accent,style.vintage?1:3);g.drawLine(24,7,width-24,7);if(style.vintage)g.drawLine(24,11,width-24,11);
   g.pen=new Pen(style.ink);let titleFont=new Font(style.face,31,'px');titleFont.bold=!style.vintage;g.font=titleFont;
   let heading=title;while(heading.length>1&&g.font.width(heading)>850)heading=heading.slice(0,-1);if(heading!==title)heading+='…';g.drawText(24,40,heading);
   g.font=new Font(style.face,20,'px');g.pen=new Pen(style.secondary);g.drawText(24,65,options.fieldOutline?'Red outline = image footprint · Numbered targets: '+targetMarkers.length:targets?targets.length+' shown objects · '+targetMarkers.length+' plotted'+(targetMarkers.length<targets.length?' · '+(targets.length-targetMarkers.length)+' without coordinates':''):'Apparent size  '+ablChartSizeText(ABL.angularSize(object)));
   g.drawText(1000,34,'Field width  '+skyDegrees+'°');g.drawText(1000,64,'N ↑   E ←   ·   J2000 · '+result.projectionName);
   let y=header+height;g.pen=new Pen(style.rule);g.drawLine(24,y,width-24,y);g.font=new Font(style.face,20,'px');g.pen=new Pen(style.ink);
   g.drawText(24,y+32,'RA  '+ABL.formatRA(position.ra)+'     Dec  '+ABL.formatDec(position.dec));
   if(showBorders){g.pen=new Pen(style.border,1.5,PenStyle.Dash);g.drawLine(700,y+26,744,y+26);g.pen=new Pen(style.ink);g.font=new Font(style.face,17,'px');g.drawText(754,y+32,'Constellation borders');}
   g.font=new Font(style.face,18,'px');
   if(extents?.count){
      const marker=targets?'Numbered targets':'Crosshair = target',left=24+g.font.width(marker)+22;
      g.drawText(24,y+68,marker);
      ChartFill.Ellipse(g,left,y+54,left+26,y+68,new Brush(((style.accent&0xffffff)|0x2a000000)>>>0));
      g.pen=new Pen(style.accent,2);g.strokeEllipse(left,y+54,left+26,y+68);
      g.pen=new Pen(style.ink);g.drawText(left+36,y+68,'Apparent size'+(extents.unknownAngle?' · Dashed = angle unknown':''));
   }else g.drawText(24,y+68,options.fieldOutline?'Image review · Other symbols = catalog context':targets?'Numbered rings = table objects · Other symbols = catalog context':'Crosshair = target · Symbols show catalog object types');
   g.drawText(700,y+68,ablStarSourceText(result,false));
   let barDegrees=skyDegrees/5,barPixels=ablChartPlaneWidth(barDegrees,projection)/(engine.metadata.resolution*Math.PI/180),x=width-30-barPixels;
   g.drawLine(x,y+63,width-30,y+63);g.drawLine(x,y+57,x,y+69);g.drawLine(width-30,y+57,width-30,y+69);
   let scaleText=barDegrees>=1?Number(barDegrees.toPrecision(3))+'°':Number((barDegrees*60).toPrecision(3))+'′';g.drawText(x,y+43,scaleText+' at center');
   if(items.length)engine.DrawSymbolLegend(g,24,y+100,items,legend);
   if(key){let top=header+height+footer;g.pen=new Pen(style.rule);g.drawLine(24,top,width-24,top);g.font=keyFont;g.pen=new Pen(style.ink);g.drawText(24,top+32,options.fieldOutline?'Image review targets':'Objects in table order');let offsets=[top+64];for(let rh of key.rowHeights)offsets.push(offsets[offsets.length-1]+rh);for(let cell of key.cells)for(let j=0;j<cell.lines.length;++j)g.drawText(24+cell.column*key.columnWidth,offsets[cell.row]+j*27,cell.lines[j]);}
   if(inset){let x=width+20;g.pen=new Pen(style.rule);g.drawLine(width,0,width,recording.height);g.font=new Font(style.face,26,'px');g.pen=new Pen(style.ink);g.drawText(x,40,'Close-up · '+details.insetDegrees+'°');g.font=new Font(style.face,18,'px');g.pen=new Pen(style.secondary);g.drawText(x,66,'N ↑   E ←   ·   J2000   ·   target at center');
      labelFrames.push(ablDrawEditableMap(g,inset.recording,'inset',x,header));let cx=x+300,cy=header+300;g.pen=new Pen(style.accent,2);g.drawLine(cx-16,cy,cx-6,cy);g.drawLine(cx+6,cy,cx+16,cy);g.drawLine(cx,cy-16,cx,cy-6);g.drawLine(cx,cy+6,cx,cy+16);
      g.pen=new Pen(style.ink);g.font=new Font(style.face,20,'px');g.drawText(x,header+638,'Apparent size: '+ABL.sizeText(ABL.angularSize(object)));
      let label='Object type: '+ABL.objectType(object);while(label.length>1&&g.font.width(label)>590)label=label.slice(0,-1);if(label!=='Object type: '+ABL.objectType(object))label+='…';g.drawText(x,header+670,label);
      g.pen=new Pen(style.secondary);g.font=new Font(style.face,18,'px');g.drawText(x,header+707,'Same target · independently projected close-up');
      g.drawText(x,header+739,'Catalog objects: '+inset.objectCount+' · Star labels: '+inset.starLabelCount+' · '+(inset.starBand||'mag')+' ≤ '+inset.starLimit.toFixed(1));
      if(details.contours)g.drawText(x,header+771,'Local nebula contours: '+inset.contourCount);
   }
   // The engine's editable units are cyclic and scoped to this recording.
   Object.defineProperty(result,'labelFrames',{value:labelFrames});
   result.labelEdits=options.labelEdits||{main:[],inset:[]};
   if(result.labelEdits.main.length||result.labelEdits.inset.length||result.labelEdits.custom?.length)
      ablPaintLabelEdits(result,result.labelEdits);
   ablSaveChartBitmap(recording,path).clear();
   picks=ablOffsetChartPicks(picks,0,header);if(inset)picks.push(...ablOffsetChartPicks(inset.picks,width+20,header));
   const interactionBytes=JSON.stringify(picks).length*2+labelFrames.reduce((n,f)=>n+f.state.editableCount*1024+(f.state.stars?.length||0)*128,0);
   return Object.assign(result,{path,recording,title,picks,interactionBytes,inset:inset?{coverage:details.insetDegrees,projection:inset.projection,stars:inset.stars,starLimit:inset.starLimit,objectCount:inset.objectCount,starLabelCount:inset.starLabelCount,contourCount:inset.contourCount,extentCount:inset.extentCount}:null});
}

// Both PDF writers use the same local font policy. Rendering in Liberation
// is explicit, since switching families can change the appearance of text.
function ablPDFOptions(preferences){
   return {completeFonts:preferences.pdfCompleteFonts,liberation:preferences.pdfCompleteFonts&&preferences.pdfUseLiberation};
}
function ablPDFBytes(temporary,options){
   const bytes=File.readFile(temporary);
   // Inspect only the header and end marker, without copying a long report.
   const complete=data=>{
      if(data.length<10||String.fromCharCode(data[0],data[1],data[2],data[3],data[4])!=='%PDF-')return false;
      let tail='';
      for(let i=Math.max(0,data.length-32);i<data.length;++i)tail+=String.fromCharCode(data[i]);
      return /%%EOF\s*$/.test(tail);
   };
   if(!complete(bytes))throw Error('The PDF renderer did not produce a complete document.');
   if(!options.completeFonts)return bytes;
   // Let PixInsight verify editable embedding rights and glyph compatibility
   // for each face. An unsuccessful conversion must leave a printable PDF.
   try{
      const fonts=[],data=PDFCompleteFonts.embed(bytes.toUint8Array(),fonts);
      const count=fonts.filter(font=>font.path&&!font.error).length;
      if(!fonts.length)throw Error('No embeddable fonts detected.');
      if(count&&!complete(data))throw Error('Incomplete PDF after font embedding.');
      options.report='Complete fonts embedded '+count+'/'+fonts.length;
      if(count<fonts.length)options.report+=' · Remaining fonts kept as subsets'+(options.liberation?'':' · Try Liberation fonts');
      for(let font of fonts)if(font.error)console.warningln('Kept PDF subset for '+font.name+' — '+font.error);
      if(count)return new ByteArray(data);
   }catch(e){options.report='Kept font subsets · '+String(e.message||e);}
   return bytes;
}

// Replay only the PDF text in the alternative family. Keep the recorded
// baseline and advance so labels, leaders and keys stay aligned, even in a
// nested close-up. The preview, SVG and stored label positions are untouched.
function ablPDFChartGraphics(g){
   const drawText=(x,y,text)=>{
      const source=g.font;
      if(!/^DejaVu (Sans|Serif)$/.test(source.family))return g.drawText(x,y,text);
      const font=new Font(source);
      font.family=source.family.replace('DejaVu','Liberation');
      if(Array.from(text).some(ch=>!font.isCharDefined(ch)&&source.isCharDefined(ch)))return g.drawText(x,y,text);
      const width=font.width(text),original=source.width(text);
      g.pushState();
      try{
         g.font=font;
         g.translateTransformation(x,y);
         if(width>0&&original>0)g.scaleTransformation(original/width,1);
         g.drawText(0,0,text);
      }finally{g.popState();}
   };
   // ChartRecording also replays pen, font and transformation changes.
   // Forward those directly to the native Graphics instance.
   return new Proxy({},{
      get(_,key){
         if(key==='drawText')return drawText;
         const value=g[key];return typeof value==='function'?value.bind(g):value;
      },
      set(_,key,value){g[key]=value;return true;}
   });
}

// Export a complete vector drawing, not a bitmap embedded in a document.
// Documents are 297 mm wide and retain the preview's aspect ratio, including
// an inset or a long object key. Print dialogs can fit them to another page.
function ablExportChart(chart,path,options={}){
   if(!chart||!(chart.recording instanceof ChartRecording))throw Error('Load a Finder chart before exporting it.');
   path=TGFileProtection.assertOutsideInstallation(path,'Finder chart export');
   let extension=path.toLowerCase().match(/\.(svg|pdf)$/);if(!extension)throw Error('Choose a filename ending in .svg or .pdf.');
   const recording=chart.recording,title=chart.title||'Finder chart',widthMM=297,heightMM=widthMM*recording.height/recording.width;
   if(heightMM>2000)throw Error('The chart is too tall for a document. Narrow the table filters before exporting.');
   let temporary='',bytes;
   try{
      if(extension[1]==='svg'){
         // SVG resolution is integral. Set physical size at a fixed DPI and
         // keep chart coordinates in the viewBox, avoiding size-rounding drift.
         let svg=new SVG;svg.resolution=300;svg.size=new Rect(0,0,widthMM/25.4*300,heightMM/25.4*300);svg.viewBox=new Rect(0,0,recording.width,recording.height);
         svg.title=title;svg.description='Finder chart generated by Astro Bucket List '+ABL_VERSION+' with PixInsight chart libraries by Pleiades Astrophoto.';svg.textToPaths=true;
         let graphics=new Graphics(svg);try{recording.paint(graphics);}finally{graphics.end();}
         bytes=svg.outputData;if(!bytes.length)throw Error('The SVG renderer returned an empty document.');
      }else{
         temporary=File.uniqueFileName(File.systemTempDirectory,20,'AstroBucketList-export-','.pdf');TGFileProtection.assertOutsideInstallation(temporary,'Temporary chart export');
         if(File.exists(temporary)||File.directoryExists(temporary))throw Error('The temporary export path is already occupied.');
         // Limit the PDF object's lifetime to rendering. Read it only after
         // the graphics context has ended and finalized the document.
         let pdf=new PDF(temporary);pdf.pageSize=new Rect(0,0,Math.min(widthMM,heightMM),Math.max(widthMM,heightMM));pdf.landscape=widthMM>heightMM;pdf.margins=new Rect(0,0,0,0);pdf.resolution=300;pdf.title=title;pdf.creator='Astro Bucket List '+ABL_VERSION+' / PixInsight';
         let graphics=new Graphics(pdf);
         try{
            const scale=widthMM/25.4*300/recording.width;
            graphics.scaleTransformation(scale,scale);
            recording.paint(options.completeFonts&&options.liberation?ablPDFChartGraphics(graphics):graphics);
         }finally{graphics.end();}
         bytes=ablPDFBytes(temporary,options);
      }
      // The shared writer verifies staged bytes, preserves an existing file
      // during replacement and reports a recovery path if restoration fails.
      TGFileProtection.writeFile(path,bytes,'Finder chart export');
   }finally{if(temporary&&File.exists(temporary))try{TGFileProtection.removeFile(temporary,'Temporary chart export');}catch(e){console.warningln('Temporary chart export remains at '+temporary+': '+String(e));}}
   return path;
}
#endif

// Native dialogs, file operations, and application entry point.

const ABL_VERSION='1.9.0';
const ABL_FILE=#__FILE__;
const ABL_TITLE='Astro Bucket List';
const ABL_SIMBAD=[
   {name:'Harvard',url:'https://simbad.cfa.harvard.edu/simbad/sim-tap/sync'},
   {name:'Strasbourg',url:'https://simbad.cds.unistra.fr/simbad/sim-tap/sync'},
   {name:'IDIA',url:'https://simbad.idia.ac.za/simbad/sim-tap/sync'}
];
const ABL_TAP_LIMIT=32;

function ablError(e){(new MessageBox(ABL.html(e.message||e),ABL_TITLE,StdIcon.Error,StdButton.Ok)).execute();}
function ablNotice(s){(new MessageBox(ABL.html(s),ABL_TITLE,StdIcon.Information,StdButton.Ok)).execute();}
// Follow the TGScripts documentation layout for both an installed script and
// a repository checkout. The last candidate supports the standalone release.
function ablDocumentationPath(scriptFile=ABL_FILE,docDirectory=CoreApplication.docDirPath){
   let relative='/scripts/AstroBucketList/AstroBucketList.html',dir=scriptFile.replace(/\\/g,'/').replace(/\/[^/]+$/,'');
   let candidates=[docDirectory.replace(/[\\/]+$/,'')+relative,
      File.fullPath(dir+'/../../../doc'+relative),dir+'/doc'+relative,dir+'/AstroBucketList.html'];
   return candidates.find(path=>File.exists(path))||'';
}
function ablShowDocumentation(){
   let page=ablDocumentationPath();
   if(page)Dialog.openBrowser(page,ABL_TITLE+' — User Guide');
   else ablNotice('The Astro Bucket List user guide is missing. Check that the TGScripts installation includes its documentation.');
}
function ablButton(parent,label,handler,tip){let b=new PushButton(parent);b.text=label;b.onClick=handler;if(tip)b.toolTip=tip;return b;}
// Match the compact native controls and section spacing used by recent
// TGScripts dialogs. No global stylesheet or other script's settings change.
// PixInsight can scale the control and the artwork independently. In
// particular, the native icon box on Windows can stay at 16 desktop pixels
// even when the script interface is twice that size.
function ablSizeTool(button,resource){
   let icon=new Bitmap(button.scaledResource(resource));
   const span=Math.max(icon.width,icon.height),limit=button.logicalPixelsToResource(16);
   // Keep compact process-interface glyphs at their native size. Resolve
   // every change from the original resource, never from a resized icon.
   const logical=button.resourcePixelsToLogical(Math.min(span,limit));
   const size=button.logicalPixelsToPhysical(logical);
   // At intermediate scales (e.g. 125%) the closest resource can be
   // smaller than the control's icon box. Native ToolButtons only shrink
   // artwork. Prefer downsampling a larger core resource to enlarging it.
   if(span<size&&button.resourcePixelRatio<button.displayPixelRatio){
      const ratio=(Math.ceil(2*button.displayPixelRatio)/2).toFixed(1);
      const split=resource.lastIndexOf('/')+1;
      try{
         const larger=new Bitmap(resource.slice(0,split)+ratio+'/'+resource.slice(split));
         if(!larger.isNull&&Math.max(larger.width,larger.height)>=size)icon=larger.scaledTo(size);
      }catch(e){/* This resource has no larger variant. Keep the native icon. */}
   }
   button.iconWidth=button.iconHeight=size;
   button.icon=span>limit?icon.scaledTo(limit):icon;
   button.setScaledFixedSize(24,24);
}
function ablBindTool(button,resource){
   const dialog=button.window;
   (dialog.ablTools??=[]).push({button,resource});
   ablSizeTool(button,resource);
}
function ablTool(parent,resource,tip,handler){
   const b=new ToolButton(parent);
   ablBindTool(b,resource);b.toolTip=tip;b.onClick=handler;return b;
}
// Moving a dialog can change its resource density without changing its
// dimensions. Ignore ordinary moves and resizes, including layout callbacks
// from resizing a tool button.
function ablWatchDisplay(dialog,changed){
   let display=dialog.displayPixelRatio,resource=dialog.resourcePixelRatio;
   dialog.refreshDisplay=()=>{
      if(display===dialog.displayPixelRatio&&resource===dialog.resourcePixelRatio)return false;
      display=dialog.displayPixelRatio;resource=dialog.resourcePixelRatio;
      for(const {button,resource:path} of dialog.ablTools)ablSizeTool(button,path);
      if(changed)changed();
      return true;
   };
   dialog.onMove=()=>{dialog.refreshDisplay();};
}
function ablGroup(parent,title){let g=new GroupBox(parent);g.title=title;g.sizer=new VerticalSizer;g.sizer.margin=10;g.sizer.spacing=8;return g;}
// Compare normalized collection content with the open/last-saved baseline.
// JSON copying expands shared objects, so strip bookkeeping fields from both
// inventory entries and list copies. View state and local preferences are
// held outside this document and do not contribute to the dirty flag.
function ablCollectionSignature(doc){
   let copy=ABL.copy(doc);
   let objects=(copy[ABL.EXT]?.objects||[]).slice();
   for(let list of Object.values(copy.observingLists||{})){delete list['last edit'];for(let object of list.objects||[])objects.push(object);}
   for(let object of objects)if(object[ABL.EXT]){
         let meta=object[ABL.EXT];delete meta.catalogRetrieved;
         // Automatic classifications are export snapshots, not user edits.
         if(!meta.targetBand||meta.targetBand.mode!=='manual')meta.targetBand={mode:'auto'};
   }
   const stable=value=>Array.isArray(value)?value.map(stable):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(k=>[k,stable(value[k])])):value;
   return JSON.stringify(stable(copy));
}
// SectionBar normally calls Dialog.adjustToContents(), shrinking the window.
// These sections instead hand their freed space to the table or preview.
function ablStableSection(manager,bar,section){
   bar.setSection(section);
   bar.toggleSection=()=>{
      let width=manager.width,height=manager.height;manager.togglingSection=true;
      try{section.visible=!section.visible;bar.updateIcon();manager.ensureLayoutUpdated();}
      finally{manager.togglingSection=false;}
      manager.updateMinimumSize();manager.resize(Math.max(width,manager.minWidth),Math.max(height,manager.minHeight));
   };
}
function ablRow(parent,label,control){let l=new Label(parent);l.text=label;l.textAlignment=TextAlignment.Right|TextAlignment.VertCenter;l.setFixedWidth(parent.logicalPixelsToPhysical(150));let s=new HorizontalSizer;s.spacing=8;s.add(l);s.add(control,100);return s;}
// Shared preflight for Open, Save and Export. String.length measures UTF-16
// code units: the limit is 33,554,432 decoded text units, not UTF-8 file bytes
// or a memory budget. Validate the serialized text because shared inventory
// and list objects occur repeatedly in JSON. Return a normalized copy; this
// function does not modify the caller's live collection or any files. Single-
// list imports supply a structural parser that defers object reconciliation.
function ablParseCollectionText(s,parse=ABL.parseDocument){
   if(s.length>32*1024*1024)throw Error('This collection exceeds the 32 MB text-size limit for opening and saving. Export fewer objects or smaller lists.');
   return parse(s);
}
function ablRead(path){return ablParseCollectionText(File.readTextFile(path));}
function ablReadListImport(path){return ablParseCollectionText(File.readTextFile(path),ABL.parseListImport);}
// Save with stable filenames: iCloud can reverse a primary/backup rename chain.
// Validate before I/O, stage locally, retain recovery copies, then write and
// replace the backup and primary at their stable paths. Failures
// trigger best-effort restoration and retain available local recovery files.
function ablWrite(path,doc){
   TGFileProtection.assertOutsideInstallation(path,"Collection file");
   TGFileProtection.assertOutsideInstallation(path+".bak","Collection backup");
   // Include JSON escapes, indentation and the final newline in the same
   // validation used by ablRead(). Rejection occurs before any filesystem
   // change, so a size error cannot replace a readable collection or backup.
   const output=JSON.stringify(doc,null,2)+'\n';ablParseCollectionText(output);
   const directory=File.systemTempDirectory+'/AstroBucketList-save-'+ABL.uuid().slice(1,-1);
   const staged=directory+'/new.sol',previous=directory+'/previous.sol',olderBackup=directory+'/older-backup.bak',backup=path+'.bak';
   const equal=(a,b)=>a.length===b.length&&a.toBase64()===b.toBase64();
   const verify=(p,bytes)=>{if(!equal(File.readFile(p),bytes))throw Error('File verification failed: '+p);};
   const write=(p,bytes)=>{TGFileProtection.writeFile(p,bytes,'Collection save');verify(p,bytes);};
   let original=null,oldBackup=null,primaryTouched=false,backupTouched=false,complete=false;
   TGFileProtection.assertOutsideInstallation(directory,"Collection recovery directory");
   File.createDirectory(directory);
   try{
      TGFileProtection.writeTextFile(staged,output,"Staged collection");
      // Check the text-to-file round trip before using the staged bytes for
      // the primary. Byte comparisons below also preserve the original BOM
      // and line endings in backups without decoding and re-encoding them.
      if(File.readTextFile(staged)!==output)throw Error('The staged collection could not be verified.');
      const next=File.readFile(staged);
      if(File.exists(path)){
         original=File.readFile(path);write(previous,original);
         if(File.exists(backup)){oldBackup=File.readFile(backup);write(olderBackup,oldBackup);}
      }
      try{
         if(original!==null){
            // Detect changes since the original was read, including changes
            // during backup creation. This is a conflict check, not a file lock.
            verify(path,original);
            backupTouched=true;write(backup,original);
            verify(path,original);
         }
         primaryTouched=true;write(path,next);
         if(original!==null)verify(backup,original);
         complete=true;
      }catch(e){
         let failures=[],primaryRestored=true;
         if(primaryTouched)try{
            if(original!==null)write(path,original);else if(File.exists(path))TGFileProtection.removeFile(path,"Collection or preview file");
         }catch(restoreError){
            primaryRestored=false;failures.push('The primary could not be restored: '+String(restoreError));
         }
         // If primary rollback fails, leave the immediate predecessor in .bak.
         // Never replace that recovery copy with the older backup in this case.
         if(backupTouched&&primaryRestored)try{
            if(oldBackup!==null)write(backup,oldBackup);else if(File.exists(backup))TGFileProtection.removeFile(backup,"Collection backup");
         }catch(restoreError){failures.push('The older backup could not be restored: '+String(restoreError));}
         throw Error(String(e)+(failures.length?'\n'+failures.join('\n'):''));
      }
   }catch(e){
      throw Error('Could not save the collection: '+path+'\n'+String(e)+'\nLocal recovery files are retained in:\n'+directory);
   }finally{
      // Cleanup cannot turn a verified completed save into a reported failure.
      if(complete)try{for(let p of [staged,previous,olderBackup])if(File.exists(p))TGFileProtection.removeFile(p,"Collection recovery file");TGFileProtection.assertOutsideInstallation(directory,"Collection recovery directory");File.removeDirectory(directory);}
      catch(e){console.warningln('Collection saved. Local temporary files remain in '+directory+'. '+String(e));}
   }
}
// Transport authentication and response validation are separate from a
// publisher-provided digest. These live services do not supply such a digest.
// Never describe a locally computed cache hash as authentication of the source.
function ablTransfer(url,maxBytes,timeoutSeconds,contentType,keepGoing=null,post=null){
   const allowed=post?ABL_SIMBAD.some(server=>server.url===url):url.startsWith('https://archive.stsci.edu/cgi-bin/dss_search?');
   if(!allowed)
      throw Error('Unsupported download address. An HTTPS SIMBAD or DSS endpoint is required.');
   let data=new ByteArray,transfer=new NetworkTransfer,start=Date.now(),stopped='';
   transfer.setURL(url);transfer.setConnectionTimeout(10);transfer.setSSL(true,true,true,true);
   const headers=['User-Agent: '+CoreApplication.agentName+' AstroBucketList/'+ABL_VERSION,'Accept: '+contentType];
   if(post)headers.push('Content-Type: multipart/form-data; boundary='+post.boundary);
   transfer.setCustomHTTPHeaders(headers);
   transfer.onDownloadDataAvailable=function(chunk){
      if(data.length+chunk.length>maxBytes){stopped='The server response is too large.';return false;}
      data.add(chunk);return true;
   };
   transfer.onTransferProgress=function(){
      CoreApplication.processEvents();
      if(console.abortRequested||keepGoing&&!keepGoing()){stopped='Cancelled.';return false;}
      if(Date.now()-start>1000*timeoutSeconds){stopped='The request timed out.';return false;}
      return true;
   };
   const received=post?transfer.post(post.body):transfer.download();
   if(!received)throw Error(stopped||transfer.errorInformation||'Download failed.');
   if(transfer.responseCode!==200)throw Error('The server returned HTTP '+transfer.responseCode+'.');
   if(String(transfer.contentType).split(';')[0].trim().toLowerCase()!==contentType)
      throw Error('The server returned an unexpected content type.');
   if(!data.length)throw Error('The server returned an empty response.');
   return data;
}
// Send the names as data, never as ADQL. A left join returns the original
// name and row number even for unknown names and rewritten catalog aliases.
const ABL_TAP_QUERY='SELECT u.seq,u.target,i.id AS resolved,b.main_id,b.ra,b.dec,b.otype,t.description,'+
   'b.morph_type,b.sp_type,b.galdim_majaxis,b.galdim_minaxis,b.galdim_angle,b.galdim_bibcode,f.V AS vmag,a.ids '+
   'FROM TAP_UPLOAD.targets AS u LEFT JOIN ident AS i ON u.target=i.id LEFT JOIN basic AS b ON i.oidref=b.oid '+
   'LEFT JOIN otypedef AS t ON b.otype=t.otype LEFT JOIN allfluxes AS f ON f.oidref=b.oid LEFT JOIN ids AS a ON a.oidref=b.oid';
function ablTapRequest(names){
   if(!names.length||names.length>ABL_TAP_LIMIT)throw Error('Invalid SIMBAD request size.');
   const boundary='----AstroBucketList'+ABL.uuid().slice(1,-1);
   const fields={request:'doQuery',lang:'adql',format:'json',query:ABL_TAP_QUERY,upload:'targets,param:input'};
   const parts=[];
   for(const [key,value] of Object.entries(fields))
      parts.push('--'+boundary,'Content-Disposition: form-data; name="'+key+'"','',value);
   const rows=names.map((name,i)=>'<TR><TD>'+i+'</TD><TD>'+ABL.html(name)+'</TD></TR>');
   parts.push('--'+boundary,'Content-Disposition: form-data; name="input"; filename="targets.xml"',
      'Content-Type: application/x-votable+xml','','<?xml version="1.0" encoding="UTF-8"?>',
      '<VOTABLE xmlns="http://www.ivoa.net/xml/VOTable/v1.3" version="1.3"><RESOURCE><TABLE>',
      '<FIELD name="seq" datatype="int"/><FIELD name="target" datatype="char" arraysize="*"/>',
      '<DATA><TABLEDATA>'+rows.join('')+'</TABLEDATA></DATA></TABLE></RESOURCE></VOTABLE>','--'+boundary+'--','');
   return {boundary,body:parts.join('\r\n')};
}
function ablTapResponse(bytes,names){
   let json;
   try{json=JSON.parse(bytes.utf8ToString());}catch(e){throw Error('SIMBAD returned incomplete or invalid JSON.');}
   const units={ra:'deg',dec:'deg',galdim_majaxis:'arcmin',galdim_minaxis:'arcmin',galdim_angle:'deg'};
   const numeric=new Set(['seq','vmag',...Object.keys(units)]);
   const columns=new Set([...numeric,'target','resolved','main_id','otype','description','morph_type','sp_type','galdim_bibcode','ids']);
   if(!Array.isArray(json?.metadata)||!Array.isArray(json.data)||json.error||json.overflow||json.metadata.length!==columns.size)
      throw Error('Unexpected SIMBAD TAP response.');
   const keys=json.metadata.map(col=>{
      const key=String(col?.name).toLowerCase();
      if(!columns.delete(key)||units[key]&&col.unit!==units[key])throw Error('Unexpected SIMBAD columns or units.');
      return key;
   });
   // Validate the entire reply before any row is applied. Never use result
   // order, proximity or a guessed alias to assign a record to an object.
   const rows=names.map(()=>[]);
   for(const values of json.data){
      if(!Array.isArray(values)||values.length!==keys.length)throw Error('Incomplete SIMBAD row.');
      const row={};
      for(const [i,key] of keys.entries()){
         const v=values[i];
         if(v!==null&&(numeric.has(key)?!Number.isFinite(v):typeof v!=='string'||/[\x00-\x1f\ufffd]/.test(v)))
            throw Error('Invalid SIMBAD value for '+key+'.');
         row[key]=v;
      }
      if(!Number.isInteger(row.seq)||row.seq<0||row.seq>=names.length||row.target!==names[row.seq])
         throw Error('SIMBAD returned an unexpected identifier.');
      if(row.resolved===null&&keys.some(k=>k!=='target'&&k!=='seq'&&row[k]!==null))
         throw Error('Inconsistent SIMBAD identification.');
      rows[row.seq].push(row);
   }
   if(rows.some(group=>!group.length))throw Error('SIMBAD omitted one or more requested rows.');
   return rows;
}
// Cooldowns live for one update only. Explicit Look up starts fresh, and a
// valid no-match response never counts against the selected service.
function ablTapLookup(queries,preferred,paused,progress){
   // Some Stellarium entries repeat the G in a Galactic PN designation.
   // Standardize only the spelling sent to SIMBAD, never the saved label.
   const names=queries.map(ABL.simbadName);
   const post=ablTapRequest(names),failures=[];
   for(const index of new Set([preferred,0,2,1])){
      if(Date.now()<(paused.get(index)||0))continue;
      const server=ABL_SIMBAD[index],waiting=progress?()=>progress('SIMBAD — '+server.name):null;
      if(console.abortRequested||waiting&&!waiting())throw Error('Cancelled.');
      let groups;
      try{
         const reply=ablTransfer(server.url,2*1024*1024,30,'application/json',waiting,post);
         groups=ablTapResponse(reply,names);
      }catch(e){
         if(console.abortRequested||/Cancelled/.test(String(e)))throw Error('Cancelled.');
         paused.set(index,Date.now()+120000);
         failures.push(server.name+' — '+(e.message||String(e)));continue;
      }
      return groups.map((group,i)=>{
         if(group.length!==1)return {error:'Several SIMBAD entries match. Try a more specific identifier.'};
         if(group[0].resolved===null)return {missing:true};
         try{return {found:ABL.simbadObject(group[0],queries[i],server.url)};}
         catch(e){return {error:e.message||String(e)};}
      });
   }
   throw Error(failures.join(' / ')||'All SIMBAD servers are temporarily unavailable. Try again later.');
}
// Check GIF framing before writing or invoking the native image decoder.
// This detects truncation and bounds allocations; it is not a service checksum.
function ablValidateDSS(data){
   let p=0,images=0,word=()=>byte()+256*byte();
   const fail=()=>{throw Error('The DSS response is not a complete, supported GIF image.');};
   const need=n=>{if(p+n>data.length)fail();};
   const byte=()=>{need(1);return data[p++];};
   const skip=n=>{need(n);p+=n;};
   const blocks=()=>{for(let n;(n=byte())!==0;)skip(n);};
   let signature='';for(let i=0;i<6;++i)signature+=String.fromCharCode(byte());
   if(signature!=='GIF87a'&&signature!=='GIF89a')fail();
   let width=word(),height=word(),flags=byte();skip(2);
   if(!width||!height||width>16384||height>16384||width*height>64000000)fail();
   if(flags&128)skip(3*(1<<((flags&7)+1)));
   for(;;){
      let block=byte();
      if(block===0x3b){if(images!==1||p!==data.length)fail();return {width,height};}
      if(block===0x21){byte();blocks();continue;}
      if(block!==0x2c||++images>1)fail();
      let left=word(),top=word(),w=word(),h=word(),packed=byte();
      if(!w||!h||left+w>width||top+h>height)fail();
      if(packed&128)skip(3*(1<<((packed&7)+1)));
      let codeSize=byte();if(codeSize<2||codeSize>8)fail();blocks();
   }
}
function ablSHA256(data){return (new CryptographicHash(CryptographicHash.SHA256)).hash(data).toHex();}
function ablDSSImage(url,cache,files,keepGoing=null){
   const maxBytes=128*1024*1024;
   let previous=cache.get(url);
   if(previous){
      // Compare against the in-memory digest of the accepted download before
      // reusing an on-disk preview. Missing or altered files are re-downloaded.
      try{if(File.exists(previous.path)&&(new FileInfo(previous.path)).size===previous.bytes&&ablSHA256(File.readFile(previous.path))===previous.sha256)return previous.path;}catch(e){}
      cache.delete(url);
   }
   let data=ablTransfer(url,maxBytes,90,'image/gif',keepGoing),dimensions=ablValidateDSS(data),sha256=ablSHA256(data);
   let file=File.systemTempDirectory+'/AstroBucketList-'+ABL.uuid().slice(1,-1)+'.gif',check=null;
   files.push(file);
   try{
      TGFileProtection.writeFile(file,data,'DSS preview image');
      if((new FileInfo(file)).size!==data.length||ablSHA256(File.readFile(file))!==sha256)throw Error('DSS preview file verification failed.');
      check=new Bitmap(file);
      if(check.isNull||check.width!==dimensions.width||check.height!==dimensions.height)throw Error('The DSS image could not be decoded completely.');
      cache.set(url,{path:file,bytes:data.length,sha256});return file;
   }catch(e){
      if(File.exists(file))try{TGFileProtection.removeFile(file,'Rejected DSS preview');}catch(cleanupError){console.warningln('Rejected preview remains at '+file);}
      throw e;
   }finally{if(check)check.clear();}
}
function ablBusy(dialog,label,operation,showConsole=true){
   // A modal progress dialog manages its own controls so Stop remains usable.
   let wasEnabled=dialog?.enabled,abort=console.abortEnabled;
   if(dialog)dialog.enabled=false;
   try{
      console.abortEnabled=true;if(showConsole)console.show();console.writeln(label);CoreApplication.processEvents();
      return operation();
   }finally{if(dialog)dialog.enabled=wasEnabled;console.abortEnabled=abort;}
}
// The name index identifies the object, but only the underlying catalog has
// its dimensions. Index each installed CSV once, on demand, for batch updates.
function ablIndexLocalSizes(path){
   const lines=File.readLines(path,ReadTextOption.RemoveEmptyLines|ReadTextOption.TrimSpaces);
   const index=new Map;
   if(lines.length<2)return index;
   const fields=line=>LocalFileCatalog.splitFields(line,',');
   const headers=fields(lines[0]).map(s=>s.trim());
   const [id,ra,dec,diameter,ratio,angle]=['id','alpha','delta','diameter','axisRatio','posAngle'].map(key=>headers.indexOf(key));
   if(Math.min(id,ra,dec,diameter)<0)return index;
   for(let i=1;i<lines.length;++i){
      const row=fields(lines[i]),key=ABL.norm(row[id]);
      if(!key||!row[ra]?.trim()||!row[dec]?.trim()||!row[diameter]?.trim()&&!row[angle]?.trim())continue;
      const major=Number(row[diameter]),axisRatio=Number(row[ratio]);
      // CSV diameters are already in arcminutes. An absent ratio gives no
      // minor axis, even if the catalog has a position angle.
      const minor=Number.isFinite(axisRatio)&&axisRatio>=1?Math.min(major,Number((major/axisRatio).toPrecision(3))):null;
      const entry={ra:Number(row[ra]),dec:Number(row[dec]),major,minor,angle:row[angle]?.trim()?Number(row[angle]):null};
      if(!index.has(key))index.set(key,[]);
      index.get(key).push(entry);
   }
   return index;
}
// ExtendedSources returns shapes intersecting the search cone. The nearest
// object, an outline's bounding radius, or a point symbol is not a measurement.
function ablExtendedSizeRows(id,match){
   if(typeof XESDServer==='undefined'||!XESDServer.isAvailable(id))return [];
   const search=new ExtendedSources;
   search.command='search';search.database=id;search.centerRA=match.ra;search.centerDec=match.dec;
   search.radius=30/3600;search.sourceLimit=256;search.loadOutlines=false;search.verbosity=0;
   if(!search.executeGlobal())return [];
   const rows=[];
   for(const row of search.objects){
      const shape=row[ExtendedSources.objects_shape];
      if(shape!==XESDServer.Circle&&shape!==XESDServer.Ellipse)continue;
      // XESD stores semiaxes in degrees. Drop floating-point storage noise.
      const diameter=v=>Number((v*120).toPrecision(6));
      const ellipse=shape===XESDServer.Ellipse;
      rows.push({key:ABL.norm(row[ExtendedSources.objects_name]),ra:row[ExtendedSources.objects_ra],dec:row[ExtendedSources.objects_dec],
         major:diameter(row[ExtendedSources.objects_a]),minor:ellipse?diameter(row[ExtendedSources.objects_b]):null,
         angle:ellipse?row[ExtendedSources.objects_pa]:null});
   }
   return rows;
}
// Share one lazy CSV index between name lookups, Finder chart and Image review.
// Chart records have a known file even without a configured name index.
let ablSizeFiles=null,ablSizeSources=null;
function ablSizeFile(identifier){
   if(!ablSizeFiles){
      ablSizeFiles=new Map;
      for(const {available,catalog,label,key} of ablChartCatalogs())if(available&&catalog.fields.includes('Diameter')){
         const id=key==='collinder'?'Collinder':catalog.id;
         const source={id,path:catalog.catalogPath};
         for(const name of [id,catalog.name,label])ablSizeFiles.set(name,source);
      }
   }
   return ablSizeFiles.get(identifier);
}
function ablLocalMeasurements(match,file=null){
   if(!file&&!ablSizeSources){
      const sources=new Map;
      // ObjectNameSearch returns catalog titles, whereas ExtendedSources and
      // the local files use catalog identifiers. Resolve these per installation.
      for(const index of ObjectNameSearch.indexes())for(const {id,title} of index.header.catalogs){
         if(!sources.has(title))sources.set(title,ablSizeFile(id)||{id});
         else if(sources.get(title)?.id!==id)sources.set(title,null);
      }
      ablSizeSources=sources;
   }
   const names=new Set([match.name,...(match.names||[])].map(ABL.norm).filter(Boolean));
   let size=null,angle=null;
   for(const title of match.catalogs||[]){
      const source=file||ablSizeSources.get(title);
      if(!source)continue;
      try{
         let rows=[];
         if(source.path){
            if(!source.index)source.index=ablIndexLocalSizes(source.path);
            for(const name of names)rows.push(...(source.index.get(name)||[]));
         }else rows=ablExtendedSizeRows(source.id,match).filter(r=>names.has(r.key));
         // Use the same 30 arcsec tolerance as PixInsight's name index for
         // merged nonstellar records. Never infer identity from proximity alone.
         const exact=rows.filter(r=>Number.isFinite(r.ra)&&Number.isFinite(r.dec)&&
            ObjectNameSearch.separation(match.ra,match.dec,r.ra,r.dec)<=30);
         if(exact.length!==1)continue;
         const r=exact[0],measurement={majorArcmin:r.major,minorArcmin:r.minor,source:'PixInsight local catalog: '+title};
         if(ABL.validPositionAngle(r.angle)){
            measurement.positionAngleDeg=r.angle;
            if(!angle)angle={degrees:r.angle,source:measurement.source};
         }
         // Keep the first valid size. A later exact identification may still
         // supply a missing orientation, with its own catalog attribution.
         if(!size&&ABL.validSize(measurement))size=measurement;
         if(size&&angle)break;
      }catch(e){
         if(console.abortRequested)throw Error('Cancelled.');
         console.warningln('Unable to read apparent sizes from '+title+': '+String(e));
      }
   }
   return {size,angle};
}
// Name-index coordinates are ICRS at J2000. Catalog descriptions are not
// available in these indexes; retain SIMBAD as an explicit enrichment source.
function ablLocalRecord(match,query){
   if(!Number.isFinite(match.ra)||match.ra<0||match.ra>=360||!Number.isFinite(match.dec)||Math.abs(match.dec)>90)
      throw Error('The local catalog result has invalid J2000 coordinates.');
   let catalogs=Array.isArray(match.catalogs)?match.catalogs:[],names=Array.isArray(match.names)?match.names:[];
   let type=ABL.text(match.type).trim(),main=match.name||query;
   let star=/star|binary|pulsar|dwarf/i.test(type)&&!/cluster|nebula|galaxy/i.test(type),parts=[];
   if(type)parts.push(type);
   parts.push('Catalog identifier: '+main,'Local catalogs: '+catalogs.join(', '));
   if(Number.isFinite(match.magnitude))parts.push('Catalog magnitude: '+match.magnitude);
   let o={designation:query,name:main,nameI18n:main,type:star?'Star':'Nebula',objtype:type,
      ra:ABL.formatRA(match.ra,4),dec:ABL.formatDec(match.dec,4),constellation:ABL.constellation(match.ra,match.dec),isVisibleMarker:false,fov:2};
   o[ABL.EXT]={objectId:ABL.uuid(),imaged:false,imagedOn:'',catalogMainId:main,aliases:Array.from(new Set(names.concat([query,main]))),
      catalogSummary:parts.join('\n'),catalogSource:'PixInsight local catalogs: '+catalogs.join(', '),catalogRetrieved:ABL.stamp(),
      catalogClass:star?'Star':'Nebula',positionFrame:'ICRS/J2000',catalogProvider:'local',localCatalogs:catalogs.slice()};
   ABL.meta(o).catalogPosition=ABL.position(o);
   if(match.exact&&!star){
      // An unavailable size catalog must not discard a valid name match.
      try{
         const {size,angle}=ablLocalMeasurements(match);
         if(size)ABL.meta(o).catalogAngularSize=size;
         if(angle)ABL.setCatalogAngle(o,angle);
      }catch(e){
         if(console.abortRequested)throw Error('Cancelled.');
         console.warningln('Apparent size unavailable for '+main+': '+String(e));
      }
   }
   return o;
}
function ablLocalMatches(query){return ObjectNameSearch.search(query,false,100).filter(match=>match.exact);}
function ablLookupName(query){
   query=String(query).trim();
   if(!query)throw Error('Enter a catalog identifier first.');
   if(query.length>200)throw Error('The catalog identifier is too long.');
   if(/[\x00-\x1f\ufffd\ufffe\uffff]/.test(query))throw Error('Invalid character in catalog identifier.');
   return query;
}
function ablLocalCandidates(query,mode){
   if(mode==='simbad')return [];
   let matches=[];
   try{matches=ablLocalMatches(query);}catch(e){
      if(console.abortRequested)throw Error('Cancelled.');
      if(mode==='local')throw e;
      console.warningln('Local catalog search unavailable: '+String(e)+'. Trying SIMBAD.');
   }
   if(console.abortRequested)throw Error('Cancelled.');
   if(!matches.length&&mode==='local'){
      const error=Error('No local catalog match for '+query+'.');error.code='ABL_LOCAL_MISSING';throw error;
   }
   return matches;
}
function ablMatchSeparation(record,match){
   return [record.ra,record.dec,match.ra,match.dec].every(Number.isFinite)?
      ObjectNameSearch.separation(record.ra,record.dec,match.ra,match.dec):NaN;
}
function ablPlausibleAngle(record,type,position){
   if(!ABL.compatibleAngleTypes(record.objectType,type))return false;
   // Allow catalog centers to differ by one arcminute, or by the saved
   // semimajor axis for large objects. Missing coordinates give no evidence.
   const distance=ablMatchSeparation(record,position);
   return !Number.isFinite(distance)||distance<=Math.max(60,(record.size?.majorArcmin||0)*30);
}
function ablResolveLocal(matches,query,angleRecord=null){
   if(angleRecord){
      matches=matches.filter(m=>ablPlausibleAngle(angleRecord,m.type,m))
         .sort((a,b)=>ablMatchSeparation(angleRecord,a)-ablMatchSeparation(angleRecord,b));
      // Check identity before availability. A PA on only one of several
      // plausible components is no proof that it is the intended component.
      if(matches.length>1){
         matches=matches.map(m=>({...m,measured:ablLocalRecord(m,query)}));
         if(!matches.some(m=>ABL.catalogAngle(m.measured)))return null;
      }
   }
   if(matches.length>1){
      const error=Error('Several local catalog entries match '+query+'. Use Edit object to choose a match or select SIMBAD.');
      error.code='ABL_LOCAL_AMBIGUOUS';error.matches=matches;throw error;
   }
   return matches.length?ablLocalRecord(matches[0],query):null;
}
function ablLookup(doc,query,serverIndex=0,refresh=false,mode='auto',progress=null){
   query=ablLookupName(query);
   if(!refresh){const saved=ABL.lookupLocal(doc,query);if(saved)return saved;}
   const local=ablResolveLocal(ablLocalCandidates(query,mode),query);
   if(local)return local;
   const result=ablTapLookup([query],serverIndex,new Map,progress)[0];
   if(result.missing)throw Error('SIMBAD did not identify '+query+'. Check the catalog prefix and number.');
   if(result.error)throw Error(result.error);
   return result.found;
}
const ABL_LOOKUP_SOURCES=[
   {label:'Local catalogs, then SIMBAD',mode:'auto'},
   {label:'SIMBAD — Harvard',mode:'simbad',server:0},
   {label:'SIMBAD — Strasbourg',mode:'simbad',server:1},
   {label:'Local catalogs only',mode:'local'},
   {label:'SIMBAD — IDIA',mode:'simbad',server:2}
];
function ablLookupSelector(parent,choice){
   const control=new ComboBox(parent);
   for(const source of ABL_LOOKUP_SOURCES)control.addItem(source.label);
   control.currentItem=choice||0;
   control.toolTip='Choose Local catalogs only to work offline. A selected SIMBAD server is tried first. If it fails, the other mirrors are tried automatically.';
   return control;
}
function ablRefreshLookup(manager,query,choice,progress=null){
   const source=ABL_LOOKUP_SOURCES[choice];
   return manager.io.lookup(manager.doc,query,source.server||0,true,source.mode,progress);
}
// Present the same candidates in the editor and after a batch. Distance is
// measured from the stored position and is only a comparison aid. Extended
// objects can have different catalog centers, so never select by proximity.
function ablMatchRows(tree,matches,query,record=null){
   tree.clear();tree.headerVisible=true;tree.rootDecoration=false;tree.alternateRowColor=true;
   const headers=['Object','Type','Apparent size','RA (J2000)','Dec (J2000)'];
   if(record)headers.push('Separation');
   headers.push('PA','Catalogs');tree.numberOfColumns=headers.length;
   for(const [i,title] of headers.entries())tree.setHeaderText(i,title);
   const nodes=[];
   for(const match of matches){
      const n=new TreeBoxNode(tree);nodes.push(n);n.match=match;
      try{n.found=match.measured||ablLocalRecord(match,query);}
      catch(e){n.problem=e.message||String(e);}
      const size=n.found?ABL.catalogSize(n.found):null;
      const values=[match.name,match.type||'',ABL.sizeText(size),ABL.formatRA(match.ra),ABL.formatDec(match.dec)];
      if(record){
         const distance=ablMatchSeparation(record,match);
         values.push(!Number.isFinite(distance)?'—':distance<60?distance.toFixed(1)+'″':(distance/60).toFixed(2)+'′');
      }
      const angle=n.found?ABL.catalogAngle(n.found):null;
      values.push(angle?angle.degrees+'°':'—',(match.catalogs||[]).join(', '));
      for(const [i,value] of values.entries())n.setText(i,value);
      n.setToolTip(0,ABL.html((match.names||[]).join(', ')));
      if(size)n.setToolTip(2,ABL.html(size.source));
      n.setToolTip(headers.length-2,angle?'Position angle · '+ABL.html(angle.source):'Position angle unavailable');
   }
   for(let i=0;i<headers.length;++i)tree.adjustColumnWidthToContents(i);
   return nodes;
}
class ABLLocalMatchDialog extends Dialog { constructor(parent,matches,query){
   super(parent);this.windowTitle='Choose local catalog object';this.autoDefaultButton=false;
   this.info=new Label(this);this.info.wordWrapping=true;this.info.text='Several entries match '+ABL.html(query)+'. Choose the intended object. Cancel keeps the editor unchanged.';
   this.tree=new TreeBox(this);this.nodes=ablMatchRows(this.tree,matches,query);
   this.tree.setMinSize(this.logicalPixelsToPhysical(740),this.logicalPixelsToPhysical(150));
   this.useButton=ablButton(this,'Use selected',()=>{const n=this.tree.selectedNodes[0];if(n?.found){this.match=n.match;this.ok();}});this.useButton.enabled=false;
   this.tree.onNodeSelectionUpdated=()=>{this.useButton.enabled=!!this.tree.selectedNodes[0]?.found;};
   this.cancelButton=ablButton(this,'Cancel',()=>this.cancel());let buttons=new HorizontalSizer;buttons.addStretch();buttons.add(this.useButton);buttons.add(this.cancelButton);
   this.sizer=new VerticalSizer;this.sizer.margin=12;this.sizer.spacing=8;this.sizer.add(this.info);this.sizer.add(this.tree);this.sizer.add(buttons);this.adjustToContents();
}}
// Apply reviewed choices and unambiguous matches through the same path.
function ablApplyCatalogResult(doc,batch,record,found){
   const before=ABL.positionAngle(record.object);
   if(batch.anglesOnly){
      // Do not import aliases, replace dimensions or reformat other fields
      // when the user requested only missing angles. Include every membership.
      if(before.manual||before.degrees!==null){++batch.skipped;return;}
      const angle=found&&ABL.catalogAngle(found);
      if(!angle||!ablPlausibleAngle(record,ABL.objectType(found),ABL.position(found))){
         batch.noAngles.push(record.designation);++batch.withoutAngle;return;
      }
      for(const ref of batch.angleRefs.get(record.id)){
         ABL.setCatalogAngle(ref.object,angle);
         if(ref.listId)doc.observingLists[ref.listId]['last edit']=ABL.stamp();
      }
      ++batch.anglesAdded;++batch.updated;
      return;
   }
   const replacement=ABL.refreshCatalog(record.object,found);
   ABL.validateObject(replacement);
   try{ABL.replaceObject(doc,record.id,replacement);}
   catch(e){
      // An ambiguous search result belongs to Multiple matches. Only an
      // actual collision with another saved entry belongs in the check.
      if(e.code==='ABL_DUPLICATE_OBJECT'&&batch.blocked){
         const matches=ABL.duplicateMatches(doc,replacement).filter(m=>m.id!==record.id);
         batch.blocked.set(record.id,{object:replacement,matches:matches.map(({id,identifier})=>({id,identifier}))});
         e.message='Catalog identifiers match another entry. Open Check consistency to compare them.';
      }
      throw e;
   }
   batch.blocked?.delete(record.id);++batch.updated;
   const after=ABL.positionAngle(replacement);
   if(!after.manual&&after.degrees!==null&&before.degrees!==after.degrees){
      if(before.degrees===null)++batch.anglesAdded;else ++batch.anglesUpdated;
   }
   if(!record.size&&ABL.angularSize(replacement))++batch.sizesAdded;
   if(!ABL.catalogSize(replacement))++batch.withoutSize;
}
class ABLCatalogChoices extends Control { constructor(parent,doc,batch,onChange){
   super(parent);
   const pending=batch.pending;
   this.targets=new ComboBox(this);
   for(const {record,query} of pending)this.targets.addItem(ABL.objectHeading(query,record.name));
   this.current=new Label(this);this.current.wordWrapping=true;
   this.tree=new TreeBox(this);this.tree.setMinSize(this.logicalPixelsToPhysical(800),this.logicalPixelsToPhysical(125));
   this.tree.toolTip='Separation is the angular distance from the stored position. Catalogs may use different centers for an extended object.';
   this.useButton=ablButton(this,'Use selected',()=>this.advance(true),'Apply the selected catalog entry to this object and continue.');
   this.skipButton=ablButton(this,'Skip',()=>this.advance(false),'Leave this object unchanged and continue.');
   const row=new HorizontalSizer;row.spacing=8;row.add(this.targets,100);row.add(this.useButton);row.add(this.skipButton);
   this.sizer=new VerticalSizer;this.sizer.margin=8;this.sizer.spacing=8;this.sizer.add(row);this.sizer.add(this.current);this.sizer.add(this.tree,100);
   this.showTarget=()=>{
      const item=pending[this.targets.currentItem];
      this.useButton.enabled=false;
      if(!item){
         this.tree.clear();this.targets.enabled=this.skipButton.enabled=false;
         this.current.text='No more matches to review.';return;
      }
      const {record,query,matches}=item;
      const position=Number.isFinite(record.ra)&&Number.isFinite(record.dec)?
         ABL.formatRA(record.ra)+'  '+ABL.formatDec(record.dec):'No saved position';
      this.current.text=ABL.html(['In collection',record.objectType,position,record.size?'Size '+record.sizeText:'',
         record.positionAngleDeg==null?'':'PA '+record.positionAngleDeg+'°'].filter(Boolean).join('  ·  '));
      // Only fetch measurements for the displayed object.
      this.nodes=ablMatchRows(this.tree,matches,query,record);
   };
   this.targets.onItemSelected=()=>this.showTarget();
   this.tree.onNodeSelectionUpdated=()=>{
      const n=this.tree.selectedNodes[0],missing=batch.anglesOnly&&n?.found&&!ABL.catalogAngle(n.found);
      this.useButton.enabled=!!n?.found&&!missing;
      this.useButton.toolTip=n?.problem||(missing?'No position angle available. Choose another match or skip.':
         batch.anglesOnly?'Use only the selected position angle.':'Apply the selected catalog entry to this object and continue.');
   };
   this.advance=apply=>{
      const i=this.targets.currentItem,item=pending[i];
      if(!item)return;
      if(apply){
         const n=this.tree.selectedNodes[0];if(!n?.found||!item.matches.includes(n.match))return;
         try{ablApplyCatalogResult(doc,batch,item.record,n.found);}
         catch(e){this.current.text=ABL.html(e.message||String(e));return;}
         ++batch.reviewed;
      }else ++batch.skipped;
      pending.splice(i,1);this.targets.removeItem(i);
      if(pending.length)this.targets.currentItem=Math.min(i,pending.length-1);
      this.showTarget();onChange();
   };
   this.showTarget();
}}
// Keep the scope, live progress and results in one modal dialog. The table
// behind it cannot change the collection while the batch pumps GUI events.
class ABLCatalogUpdateDialog extends Dialog { constructor(manager){
   super(manager);this.windowTitle='Update catalogs';this.autoDefaultButton=false;
   const px=n=>this.logicalPixelsToPhysical(n);
   const selected=manager.selected(),all=ABL.records(manager.doc,manager.listId);
   const choices=[],scopeName=manager.listId?'this list':'the collection';
   this.setup=new Control(this);this.setup.sizer=new VerticalSizer;this.setup.sizer.spacing=8;
   this.scope=new ComboBox(this.setup);this.source=ablLookupSelector(this.setup,manager.lookupSource);
   if(selected){this.scope.addItem('Selected object: '+selected.designation);choices.push([selected]);}
   const angleScope=choices.length;
   this.scope.addItem('Objects with no position angle in '+scopeName);
   choices.push(all.filter(r=>r.positionAngleDeg===null&&!ABL.positionAngle(r.object).manual));
   this.scope.addItem('Objects with no apparent size in '+scopeName);choices.push(all.filter(r=>!r.size));
   this.scope.addItem('All objects in '+scopeName);choices.push(all);
   this.scope.currentItem=selected?0:angleScope+1;
   this.info=new Label(this);this.info.wordWrapping=true;
   const describeUpdate=()=>{
      const anglesOnly=this.scope.currentItem===angleScope,mode=ABL_LOOKUP_SOURCES[this.source.currentItem].mode;
      const lookup=mode==='local'?'All lookups stay offline.':mode==='simbad'?'Look up the identifiers directly in SIMBAD.':
         anglesOnly?'Try SIMBAD if no plausible local match has an angle.':'Try SIMBAD if the local name is missing.';
      this.info.text=(anglesOnly?'Fill missing position angles only. Manual blanks and other properties stay unchanged. ':
         'Refresh catalog data, including position angles. Manual edits are kept. ')+lookup;
   };
   this.scope.onItemSelected=describeUpdate;this.source.onItemSelected=describeUpdate;describeUpdate();
   this.setup.sizer.add(ablRow(this.setup,'Update:',this.scope));this.setup.sizer.add(ablRow(this.setup,'Lookup source:',this.source));
   this.meter=new Control(this);this.meter.setFixedHeight(px(9));this.fraction=0;
   this.meter.onPaint=()=>{
      const g=new Graphics(this.meter);
      try{
         g.fillRect(this.meter.boundsRect,new Brush(0xffc2c8ce));
         const end=Math.floor(this.meter.width*this.fraction);
         if(end>0)g.fillRect(0,0,end,this.meter.height,new Brush(0xff227bb7));
      }finally{g.end();}
   };
   this.activity=new Label(this);this.activity.wordWrapping=true;
   this.startButton=ablButton(this,'Update',()=>manager.safe(()=>this.run()));
   this.cancelButton=ablButton(this,'Cancel',()=>this.running?this.stop():this.cancel());
   this.stop=()=>{
      this.stopped=true;this.cancelButton.enabled=false;
      this.activity.text='Stopping… Completed updates will be kept.';
   };
   this.onClose=()=>{if(!this.running)return true;this.stop();return false;};
   this.onHide=()=>{if(this.running)this.stopped=true;};
   const buttons=new HorizontalSizer;buttons.spacing=6;buttons.addStretch();buttons.add(this.startButton);buttons.add(this.cancelButton);
   this.sizer=new VerticalSizer;this.sizer.margin=12;this.sizer.spacing=10;
   this.sizer.add(this.info);this.sizer.add(this.setup);this.sizer.add(this.meter);this.sizer.add(this.activity);
   this.details=new TabBox(this);this.hint=new Label(this);this.hint.wordWrapping=true;
   this.sizer.add(this.details,100);this.sizer.add(this.hint);this.sizer.add(buttons);
   this.meter.hide();this.activity.hide();this.details.hide();this.hint.hide();
   this.setMinWidth(px(590));this.adjustToContents();

   this.showCount=result=>{
      this.fraction=result.processed/result.total;this.meter.update();
      const remaining=result.total-result.processed;
      this.info.text=(result.cancelled?'Stopped  ·  ':'')+result.processed+' of '+result.total+' complete  ·  '+
         Math.floor(100*this.fraction)+'%  ·  '+(remaining?remaining+' remaining  ·  ':'')+result.updated+' updated';
   };
   this.progress=(result,query,phase)=>{
      if(this.stopped)return false;
      const now=Date.now(),changed=this.phase!==phase,newObject=this.currentQuery!==query;
      if(changed||newObject){this.since=now;this.phase=phase;this.currentQuery=query;}
      // Avoid repainting on every local hit or every network packet. Always
      // paint a change of source before waiting for a synchronous transfer.
      if(changed||(newObject&&phase.startsWith('SIMBAD'))||now-this.lastPaint>=80){
         this.lastPaint=now;this.showCount(result);
         const seconds=Math.floor((now-this.since)/1000);
         this.activity.text=ABL.html(query)+'  ·  '+phase+(seconds?'  ·  '+seconds+' s':'');
         CoreApplication.processEvents();
      }
      return !this.stopped&&!console.abortRequested;
   };
   this.run=()=>{
      if(this.running||this.batch)return;
      const targets=choices[this.scope.currentItem];
      if(!targets.length){this.info.text='No objects need this update. Choose a different scope or cancel.';return;}
      manager.lookupSource=this.source.currentItem;
      this.running=true;this.startButton.hide();this.setup.hide();this.cancelButton.text='Stop';
      this.meter.show();this.activity.show();this.activity.text='Starting…';this.adjustToContents();
      try{
         this.batch=manager.updateCatalogs(targets,manager.lookupSource,this.progress,this.scope.currentItem===angleScope);
         this.showResults(this.batch);
      }finally{
         this.running=false;this.cancelButton.text='Close';this.cancelButton.enabled=true;
         this.adjustToContents();
      }
   };
   this.showResults=result=>{
      const summarize=()=>{
         this.showCount(result);
         this.activity.text=[result.anglesOnly?'':result.sizesAdded+(result.sizesAdded===1?' missing size filled':' missing sizes filled'),
            result.anglesAdded||result.anglesOnly?result.anglesAdded+(result.anglesAdded===1?' position angle filled':' position angles filled'):'',
            result.anglesUpdated?result.anglesUpdated+(result.anglesUpdated===1?' position angle updated':' position angles updated'):'',
            result.withoutAngle?result.withoutAngle+' with no usable catalog angle':'',
            result.withoutSize?result.withoutSize+' updated without a catalog size':'',
            result.pending.length?result.pending.length+' to review':'',result.skipped?result.skipped+' skipped':'',
            result.unmatched?result.unmatched+' unmatched':'',result.errors.length?result.errors.length+' failed':''].filter(Boolean).join('  ·  ');
         this.hint.text=(result.pending.length?'Choose a match or skip this object. Close leaves unresolved objects unchanged. ':'')+
            (result.updated?'Save the collection to keep your updates.':result.pending.length?'':'No changes have been applied.');
      };
      if(result.pending.length){
         this.review=new ABLCatalogChoices(this.details,manager.doc,result,summarize);
         this.details.addPage(this.review,'Multiple matches');
      }
      const report=(title,lines)=>{
         if(!lines.length)return;
         const box=new TextBox(this.details);box.readOnly=true;box.font=this.font;box.setMinHeight(px(140));
         box.text=ABL.html(lines.join('\n'));this.details.addPage(box,title+' ('+lines.length+')');
      };
      report('No catalog angle',result.noAngles);
      report('No local match',result.missing);
      report('No SIMBAD match',result.simbadMissing);
      report('Lookup errors',result.errors);
      this.details.visible=this.details.numberOfPages>0;
      this.hint.show();summarize();
   };
}}
function ablDialogValue(parent,title,name,description){
   let d=new Dialog(parent);d.windowTitle=title;
   d.nameEdit=new Edit(d);d.nameEdit.text=name||'';d.nameEdit.setScaledMinWidth(360);
   d.descriptionEdit=new TextBox(d);d.descriptionEdit.text=ABL.html(description||'');d.descriptionEdit.setScaledMinHeight(110);
   let ok=ablButton(d,'OK',()=>d.ok()),cancel=ablButton(d,'Cancel',()=>d.cancel());ok.defaultButton=true;
   let buttons=new HorizontalSizer;buttons.addStretch();buttons.add(ok);buttons.add(cancel);
   d.sizer=new VerticalSizer;d.sizer.margin=12;d.sizer.spacing=8;d.sizer.add(ablRow(d,'List name:',d.nameEdit));d.sizer.add(ablRow(d,'Description:',d.descriptionEdit));d.sizer.add(buttons);
   return parent.executeDialog(d)?{name:d.nameEdit.text.trim(),description:d.descriptionEdit.text}:null;
}

// A duplicate is a navigation choice, not an instruction to discard the
// entered form. Going back retains every field; opening uses saved data only.
class ABLDuplicateDialog extends Dialog { constructor(parent,object,matches){
   super(parent);this.windowTitle='Object already in collection';this.matches=matches;
   this.info=new Label(this);this.info.wordWrapping=true;this.info.setFixedWidth(this.logicalPixelsToPhysical(570));
   this.info.text='The entered object matches an existing entry. It may be listed under another catalog identifier or hidden by the selected list or filters.';
   this.entries=new ComboBox(this);for(let match of matches)this.entries.addItem(ABL.objectHeading(ABL.catalogIdentifier(match.object),ABL.meta(match.object).displayName||match.object.name));
   this.entries.toolTip='Select the existing entry to inspect. Each object is shown once, even if it belongs to several lists.';
   this.details=new TextBox(this);this.details.readOnly=true;this.details.setMinHeight(this.logicalPixelsToPhysical(155));
   this.updateMatch=()=>{let match=matches[this.entries.currentItem],o=match.object,m=ABL.meta(o);
      this.details.text=ABL.html(['Entered: '+ABL.catalogIdentifier(object),
         'Existing entry: '+ABL.objectHeading(ABL.catalogIdentifier(o),m.displayName||o.name),
         m.catalogMainId?'Catalog identifier: '+m.catalogMainId:'',
         match.identifier?'Matching identifier / alias: '+match.identifier:'Matching saved object identifier.',
         'List'+(match.listNames.length===1?'':'s')+': '+(match.listNames.join('; ')||'None — collection only'),
         'J2000: '+o.ra+'  '+o.dec].filter(Boolean).join('\n'));
   };this.entries.onItemSelected=()=>this.updateMatch();this.updateMatch();
   this.hint=new Label(this);this.hint.wordWrapping=true;this.hint.setFixedWidth(this.logicalPixelsToPhysical(570));
   this.hint.text='Open existing object switches to All objects, clears search and filters, and opens its editor. Sorting and checked objects are retained. The new entry is not added and its entered values are not copied.';
   this.openButton=ablButton(this,'Open existing object',()=>{this.existingObjectId=matches[this.entries.currentItem].id;this.ok();});
   this.backButton=ablButton(this,'Back to new object',()=>this.cancel());this.backButton.defaultButton=true;
   let buttons=new HorizontalSizer;buttons.spacing=6;buttons.addStretch();buttons.add(this.openButton);buttons.add(this.backButton);
   this.sizer=new VerticalSizer;this.sizer.margin=12;this.sizer.spacing=8;this.sizer.add(this.info);this.sizer.add(this.entries);this.sizer.add(this.details);this.sizer.add(this.hint);this.sizer.add(buttons);this.adjustToContents();
}}

// This dialog works on the collection, independently of the active list,
// Table filters and checkboxes. Skipping is local to this review. A merge
// needs both a deliberate choice of keeper and a separate confirmation.
class ABLConsistencyDialog extends Dialog { constructor(manager){
   super(manager);this.windowTitle='Check consistency';this.autoDefaultButton=false;
   const px=n=>this.logicalPixelsToPhysical(n),skipped=new Set;
   const label=s=>{const l=new Label(this);l.text=s;return l;};
   const table=(headers,widths,height)=>{
      const t=new TreeBox(this);t.rootDecoration=false;t.headerVisible=true;t.alternateRowColor=true;
      t.numberOfColumns=headers.length;t.setMinSize(px(800),px(height));
      for(const [i,s] of headers.entries()){t.setHeaderText(i,s);t.setColumnWidth(i,px(widths[i]));}
      return t;
   };
   const row=(t,values)=>{
      const n=new TreeBoxNode(t);
      for(const [i,v] of values.entries()){
         const s=ABL.text(v);n.setText(i,s.replace(/\s+/g,' ').trim()||'—');
         if(s)n.setToolTip(i,ABL.html(s));
      }
      return n;
   };
   this.summary=label('');this.filter=new ComboBox(this);this.filter.setMinWidth(px(180));
   const top=new HorizontalSizer;top.spacing=8;top.add(this.summary,100);top.add(this.filter);
   this.tree=table(['Finding','First object','Second object','Separation'],[194,225,225,110],150);
   this.reason=label('');this.reason.wordWrapping=true;this.reason.setFixedHeight(px(36));
   this.details=table(['Field','First object','Second object'],[145,314,314],246);
   const edit=id=>manager.safe(()=>{if(id&&manager.editObject(id))this.scan();});
   this.firstButton=ablButton(this,'Edit first…',()=>edit(this.issue?.first));
   this.secondButton=ablButton(this,'Edit second…',()=>edit(this.issue?.second));
   this.keep=new ComboBox(this);this.keep.setFixedWidth(px(184));
   this.mergeButton=ablButton(this,'Merge…',()=>manager.safe(()=>this.merge()));
   this.repairButton=ablButton(this,'Remove repetition…',()=>manager.safe(()=>this.repair()));
   this.skipButton=ablButton(this,'Skip',()=>{if(this.issue){skipped.add(this.issue.key);this.populate();}},'Hide this finding until you close the check. The collection stays unchanged.');
   this.closeButton=ablButton(this,'Close',()=>this.ok());
   const actions=new HorizontalSizer;actions.spacing=6;
   actions.add(this.firstButton);actions.add(this.secondButton);actions.addSpacing(px(10));
   actions.add(this.keep);actions.add(this.mergeButton);actions.add(this.repairButton);actions.addStretch();
   actions.add(this.skipButton);actions.add(this.closeButton);
   this.sizer=new VerticalSizer;this.sizer.margin=12;this.sizer.spacing=6;
   this.sizer.add(top);this.sizer.add(this.tree,4);this.sizer.add(this.reason);this.sizer.add(this.details,6);this.sizer.add(actions);
   const name=a=>a?(ABL.catalogIdentifier(a.o)||a.o.name||'Unnamed position'):'';
   const coords=p=>Number.isFinite(p?.ra)&&Number.isFinite(p?.dec)?ABL.formatRA(p.ra)+'  '+ABL.formatDec(p.dec):'';
   const fields=a=>{
      if(!a)return [];
      const m=ABL.meta(a.o),r=ABL.record(a.o,manager.doc);
      return [name(a),r.name,r.objectType,coords(r),m.catalogMainId,coords(m.catalogPosition),
         Array.isArray(m.aliases)?m.aliases.join(', '):'',r.sizeText,r.positionAngleDeg===null?'':r.positionAngleDeg+'° · '+r.positionAngleSource,r.bandLabel,r.imaged?(r.imagedOn||'Yes'):'No',
         a.lists.join(', ')||'No list',r.filters,r.comments,r.catalogSummary];
   };
   this.showIssue=issue=>{
      this.issue=issue;this.details.clear();
      const a=this.scanResult.entries.get(issue?.first),b=this.scanResult.entries.get(issue?.second);
      this.firstButton.enabled=this.skipButton.enabled=!!a;this.secondButton.enabled=!!b;
      this.keep.clear();this.keep.addItem('Choose which to keep');
      if(b){this.keep.addItem('First · '+name(a));this.keep.addItem('Second · '+name(b));}
      this.keep.currentItem=0;this.keep.enabled=!!b;this.mergeButton.enabled=false;
      this.keep.visible=this.mergeButton.visible=!issue?.listId;this.repairButton.visible=!!issue?.listId;
      this.reason.text=ABL.html(issue?issue.reason:!this.scanResult.issues.length?'No potential duplicates or data issues found.':'No more findings in this view.');
      if(!a)return;
      const left=fields(a),right=fields(b);
      for(const [i,title] of ['Identifier','Display name','Object type','J2000 position','Catalog main ID','Catalog position',
         'Aliases','Apparent size','Position angle','Target band','Imaged','Lists','Filters','Comments','Catalog information'].entries())
         if(left[i]||right[i])row(this.details,[title,left[i],right[i]]);
   };
   this.populate=()=>{
      this.tree.clear();this.nodes=[];
      const {groups,issues,entries,limited,limit}=this.scanResult,group=groups[this.filter.currentItem-1];
      for(const issue of issues){
         if(group&&issue.group!==group||skipped.has(issue.key))continue;
         const d=issue.sep,n=row(this.tree,[issue.title,name(entries.get(issue.first)),name(entries.get(issue.second)),
            d===null?'':d<60?d.toFixed(1)+'″':d<3600?(d/60).toFixed(2)+'′':(d/3600).toFixed(2)+'°']);
         n.issue=issue;this.nodes.push(n);
      }
      this.summary.text='Entire collection  ·  '+entries.size+' objects  ·  '+this.nodes.length+' findings shown'+(limited?'  ·  Limited to '+limit+' per category':'');
      const n=this.nodes[0];if(n){this.tree.currentNode=n;n.selected=true;}this.showIssue(n?.issue);
   };
   this.scan=()=>{
      this.scanResult=ABL.checkConsistency(manager.doc,manager.catalogConflicts);
      if(!this.filter.numberOfItems)for(const s of ['All findings',...this.scanResult.groups])this.filter.addItem(s);
      this.populate();
   };
   this.merge=()=>{
      const issue=this.issue,i=this.keep.currentItem;if(!issue?.second||i<1)return;
      const a=this.scanResult.entries.get(i===1?issue.first:issue.second),b=this.scanResult.entries.get(i===1?issue.second:issue.first);
      if(!manager.confirmObjectDeletion('Merge '+name(b)+' into '+name(a)+'?\n\nThis removes the separate entry for '+name(b)+'. Keep '+name(a)+' when values conflict, combine lists, aliases, comments and filters, and retain imaging status from either entry. Save the collection to write the change.'))return;
      ABL.mergeReviewed(manager.doc,a.id,b.id);
      if(manager.exportIds.delete(b.id))manager.exportIds.add(a.id);
      manager.catalogConflicts.delete(a.id);manager.catalogConflicts.delete(b.id);
      manager.changed();manager.refreshLists(a.id);this.scan();
   };
   this.repair=()=>{
      const issue=this.issue;if(!issue?.listId)return;
      if(!manager.confirmObjectDeletion('Keep one occurrence of '+name(this.scanResult.entries.get(issue.first))+' in '+manager.doc.observingLists[issue.listId].name+'? Other lists stay unchanged.'))return;
      if(ABL.removeRepeatedMembership(manager.doc,issue.listId,issue.first)){manager.changed();manager.refreshLists(issue.first);}
      this.scan();
   };
   this.tree.onCurrentNodeUpdated=n=>this.showIssue(n?.issue);
   this.filter.onItemSelected=()=>this.populate();
   this.keep.onItemSelected=()=>{this.mergeButton.enabled=!!this.issue?.second&&this.keep.currentItem>0;};
   this.scan();this.adjustToContents();
}}

// Date-only selection uses civil year/month/day values. Avoid UTC conversions
// that could shift an imaging date, and clamp days when changing month/year.
class ABLImagingDateDialog extends Dialog { constructor(parent,value){
   super(parent);this.windowTitle='Imaging date';this.selectedDate=null;
   this.year=new SpinBox(this);this.year.setRange(0,9999);this.year.setScaledFixedWidth(85);
   this.month=new ComboBox(this);for(let name of ABL.MONTHS.slice(1))this.month.addItem(name);
   this.day=new SpinBox(this);this.day.setRange(1,31);
   this.updateDays=()=>{let y=this.year.value,m=this.month.currentItem+1,leap=y%4===0&&(y%100!==0||y%400===0);
      this.day.maxValue=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31][m-1];
      // Updating a SpinBox range resets its native width.
      this.day.setScaledFixedWidth(65);
   };
   this.setDate=s=>{let values=s.split('-').map(Number);this.year.value=values[0];this.month.currentItem=values[1]-1;this.updateDays();this.day.value=values[2];};
   this.value=()=>String(this.year.value).padStart(4,'0')+'-'+String(this.month.currentItem+1).padStart(2,'0')+'-'+String(this.day.value).padStart(2,'0');
   this.year.onValueUpdated=this.month.onItemSelected=()=>this.updateDays();this.setDate(value&&ABL.validDate(value)?value:ABL.today());
   let fields=new HorizontalSizer;fields.spacing=8;
   for(let [title,control] of [['Year:',this.year],['Month:',this.month],['Day:',this.day]]){let label=new Label(this);label.text=title;fields.add(label);fields.add(control);}
   this.todayButton=ablButton(this,'Today',()=>this.setDate(ABL.today()));
   this.clearButton=ablButton(this,'Clear date',()=>{this.selectedDate='';this.ok();},'Remove the date while retaining the object\'s imaged flag.');
   this.applyButton=ablButton(this,'Apply',()=>{this.selectedDate=this.value();this.ok();});this.applyButton.defaultButton=true;
   this.cancelButton=ablButton(this,'Cancel',()=>this.cancel());this.cancelButton.escapeButton=true;
   let buttons=new HorizontalSizer;buttons.spacing=8;buttons.add(this.todayButton);buttons.add(this.clearButton);buttons.addStretch();buttons.add(this.applyButton);buttons.add(this.cancelButton);
   this.sizer=new VerticalSizer;this.sizer.margin=12;this.sizer.spacing=12;this.sizer.add(fields);this.sizer.add(buttons);this.adjustToContents();
}}

// Optional sexagesimal entry for missing or manually supplied coordinates.
// Keep untouched axes at their original precision; the four-decimal seconds
// shown by the controls must not round an existing catalog position on Apply.
class ABLCoordinatesDialog extends Dialog { constructor(parent,raText,decText){
   super(parent);this.windowTitle='J2000 coordinates';this.coordinates=null;
   const spin=(maximum)=>{let c=new SpinBox(this);c.setRange(0,maximum);c.setFixedWidth(this.logicalPixelsToPhysical(65));return c;};
   const seconds=()=>{let c=new NumericEdit(this);c.label.hide();c.real=true;c.fixed=true;c.scientific=false;c.autoEditWidth=false;
      c.setRange(0,59.9999);c.setPrecision(4);c.edit.setFixedWidth(this.logicalPixelsToPhysical(100));return c;};
   this.raHours=spin(23);this.raMinutes=spin(59);this.raSeconds=seconds();
   this.decSign=new ComboBox(this);this.decSign.addItem('+');this.decSign.addItem('−');
   this.decDegrees=spin(90);this.decMinutes=spin(59);this.decSeconds=seconds();
   const parts=(degrees,hours)=>{let t=Math.round(Math.abs(degrees)*(hours?240:3600)*10000);if(hours)t%=864000000;
      return [Math.floor(t/36000000),Math.floor(t%36000000/600000),t%600000/10000];};
   let originalRA=ABL.coordinate(raText,true),originalDec=ABL.coordinate(decText,false),r=parts(originalRA===null?0:originalRA,true),d=parts(originalDec===null?0:originalDec,false);
   this.raHours.value=r[0];this.raMinutes.value=r[1];this.raSeconds.setValue(r[2]);
   this.decSign.currentItem=originalDec<0||Object.is(originalDec,-0)?1:0;this.decDegrees.value=d[0];this.decMinutes.value=d[1];this.decSeconds.setValue(d[2]);
   const raSignature=()=>[this.raHours.value,this.raMinutes.value,this.raSeconds.value].join('/');
   const decSignature=()=>[this.decSign.currentItem,this.decDegrees.value,this.decMinutes.value,this.decSeconds.value].join('/');
   let initialRA=raSignature(),initialDec=decSignature();
   this.value=()=>({ra:originalRA!==null&&raSignature()===initialRA?originalRA:(this.raHours.value+this.raMinutes.value/60+this.raSeconds.value/3600)*15,
      dec:originalDec!==null&&decSignature()===initialDec?originalDec:(this.decDegrees.value+this.decMinutes.value/60+this.decSeconds.value/3600)*(this.decSign.currentItem===1?-1:1)});
   this.preview=new Label(this);
   this.updatePosition=()=>{
      // At either pole the fractional degree components must be zero.
      let pole=this.decDegrees.value===90;this.decMinutes.enabled=this.decSeconds.enabled=!pole;
      if(pole){this.decMinutes.value=0;this.decSeconds.setValue(0);}
      let p=this.value();this.preview.text='Decimal degrees: RA '+p.ra.toFixed(8)+'; Dec '+p.dec.toFixed(8);
   };
   this.raHours.onValueUpdated=this.raMinutes.onValueUpdated=this.raSeconds.onValueUpdated=this.decSign.onItemSelected=this.decDegrees.onValueUpdated=this.decMinutes.onValueUpdated=this.decSeconds.onValueUpdated=()=>this.updatePosition();
   let info=new Label(this);info.text='Enter J2000 coordinates. RA uses hours; Dec uses signed degrees.';
   this.blankHint=new Label(this);this.blankHint.text='Missing or invalid coordinates start at zero. Enter the target position before Apply.';this.blankHint.visible=originalRA===null||originalDec===null;
   const row=(caption,controls)=>{let s=new HorizontalSizer;s.spacing=6;let l=new Label(this);l.text=caption;l.setFixedWidth(this.logicalPixelsToPhysical(35));s.add(l);
      for(let [control,unit] of controls){s.add(control);if(unit){let u=new Label(this);u.text=unit;s.add(u);}}s.addStretch();return s;};
   let raRow=row('RA:',[[this.raHours,'h'],[this.raMinutes,'m'],[this.raSeconds,'s']]);
   let decRow=row('Dec:',[[this.decSign,''],[this.decDegrees,'°'],[this.decMinutes,'′'],[this.decSeconds,'″']]);
   this.applyButton=ablButton(this,'Apply',()=>{this.coordinates=this.value();this.ok();});this.applyButton.defaultButton=true;
   this.cancelButton=ablButton(this,'Cancel',()=>this.cancel());this.cancelButton.escapeButton=true;
   let buttons=new HorizontalSizer;buttons.spacing=6;buttons.addStretch();buttons.add(this.applyButton);buttons.add(this.cancelButton);
   this.sizer=new VerticalSizer;this.sizer.margin=12;this.sizer.spacing=10;this.sizer.add(info);this.sizer.add(raRow);this.sizer.add(decRow);this.sizer.add(this.preview);this.sizer.add(this.blankHint);this.sizer.add(buttons);
   this.updatePosition();this.adjustToContents();
}}

const ABL_VIEW_SORTS=['constellation','month','month-desc','size','size-desc','ra','ra-desc','dec','dec-desc'];
function ablViewState(value={}){
   if(!value||typeof value!=='object')value={};
   let sorts=Array.isArray(value.sorts)?value.sorts:[],text=v=>typeof v==='string'?v:'';
   return {search:text(value.search).slice(0,4096),month:value.month==='near-current'||Number.isInteger(value.month)&&value.month>=-1&&value.month<=12?value.month:-1,
      status:['all','not-imaged','imaged'].includes(value.status)?value.status:'all',constellation:text(value.constellation)||null,objectType:text(value.objectType).slice(0,256)||null,
      band:['broadband','narrowband','unclassified'].includes(value.band)?value.band:null,selectedOnly:value.selectedOnly===true,
      sorts:[ABL_VIEW_SORTS.includes(sorts[0])?sorts[0]:'constellation',ABL_VIEW_SORTS.includes(sorts[1])?sorts[1]:null,ABL_VIEW_SORTS.includes(sorts[2])?sorts[2]:null]};
}
function ablLoadViewPresets(text){
   if(typeof text!=='string'||text.length>1048576)return [];
   try{let data=JSON.parse(text);if(!data||data.version!==1||!Array.isArray(data.presets)||data.presets.length>50)return [];
      let names=new Set,presets=[];
      for(let p of data.presets){if(!p||typeof p.name!=='string'||!p.name.trim()||p.name.trim().length>80||!p.view||typeof p.view!=='object')continue;
         let name=p.name.trim(),key=name.toLowerCase();if(names.has(key))continue;names.add(key);presets.push({name,view:ablViewState(p.view)});}
      return presets;
   }catch(e){return [];}
}
class ABLViewNameDialog extends Dialog { constructor(parent,name,chart=false){
   super(parent);this.windowTitle=chart?'Save chart preset':'Save view preset';this.autoDefaultButton=false;
   this.nameEdit=new Edit(this);this.nameEdit.text=name;this.nameEdit.setScaledMinWidth(320);
   let info=new Label(this);info.wordWrapping=true;info.text=chart?'Name a copy of the Finder settings shown in Configuration, including catalogs and annotations. Apply Configuration to save it. Targets, navigation history, table filters and DSS settings are excluded.':'Save Find, all filters and the three sort choices. The preset applies within the current list. Checked object identities and chart settings are not saved.';
   let save=ablButton(this,'Save',()=>{let value=this.nameEdit.text.trim();if(!value||value.length>80){parent.error(Error('Enter a preset name of 1 to 80 characters.'));return;}this.presetName=value;this.ok();});
   let cancel=ablButton(this,'Cancel',()=>this.cancel()),buttons=new HorizontalSizer;buttons.spacing=8;buttons.addStretch();buttons.add(save);buttons.add(cancel);
   this.sizer=new VerticalSizer;this.sizer.margin=12;this.sizer.spacing=8;this.sizer.add(info);this.sizer.add(ablRow(this,'Name:',this.nameEdit));this.sizer.add(buttons);this.adjustToContents();
}}

// The editor works on a copy; only Apply returns a validated replacement.
class ABLObjectDialog extends Dialog { constructor(parent,object,initialIdentifier='',seed=null){
   super(parent);
   this.windowTitle=(object?'Edit object':'Add object')+' — '+ABL_TITLE;
   this.source=object?ABL.copy(object):seed?ABL.copy(seed):{designation:'',name:'',type:'Nebula',isVisibleMarker:false,ra:'',dec:''};
   ABL.consolidateObjectInformation(this.source);
   this.editedObject=null;this.lookupPerformed=false;this.setScaledMinWidth(660);
   let m=ABL.meta(this.source);
   this.idEdit=new Edit(this);this.idEdit.text=object?(ABL.catalogIdentifier(object)||String(object.name||'')):String(initialIdentifier).trim();
   this.stellariumLabelEdit=new Edit(this);this.labelAutomatic=true;
   this.stellariumLabelEdit.toolTip='Exact label exported to Stellarium. It also serves as Stellarium\'s catalog lookup key. Use a recognized catalog identifier for reliable object selection. Labels containing marker opt into Stellarium\'s named coordinate-marker fallback and display that word. Editing this label retains the catalog identifier used by Astro Bucket List.';
   this.catalogLabelButton=ablButton(this,'Use catalog identifier',()=>{this.stellariumLabelEdit.text=this.idEdit.text.trim().replace(/\s+marker$/i,'');this.labelAutomatic=true;this.marker.checked=/marker/i.test(this.stellariumLabelEdit.text);},'Set the Stellarium label to the clean catalog identifier, removing an added marker suffix. Apply and Save to keep this repair.');
   let stellariumLabelRow=new HorizontalSizer;stellariumLabelRow.spacing=6;stellariumLabelRow.add(this.stellariumLabelEdit,100);stellariumLabelRow.add(this.catalogLabelButton);
   // All objects has no destination membership. Require an explicit choice;
   // null is the unanswered prompt, while '' deliberately means collection only.
   this.destinationListId='';
   if(!object){
      this.listSelect=new ComboBox(this);this.listIds=[null,''].concat(Object.keys(parent.doc.observingLists));
      this.listSelect.addItem('Choose a list…');this.listSelect.addItem('No list — collection only');
      for(let id of this.listIds.slice(2))this.listSelect.addItem(parent.doc.observingLists[id].name);
      this.listSelect.currentItem=parent.listId&&this.listIds.includes(parent.listId)?this.listIds.indexOf(parent.listId):0;
      this.listSelect.toolTip='Choose which list this object should belong to before applying. The active named list is preselected. Choose No list explicitly to store the object only in the collection. If no lists exist, create one in the main window or choose No list.';
   }else{
      this.membershipTree=new TreeBox(this);this.membershipTree.numberOfColumns=1;this.membershipTree.headerVisible=false;this.membershipTree.rootDecoration=false;
      this.membershipTree.setFixedHeight(this.logicalPixelsToPhysical(90));this.membershipNodes=[];
      let id=ABL.meta(object).objectId,lists=Object.keys(parent.doc.observingLists);
      lists.sort((a,b)=>parent.doc.observingLists[a].name.localeCompare(parent.doc.observingLists[b].name));
      for(let listId of lists){let list=parent.doc.observingLists[listId],node=new TreeBoxNode(this.membershipTree);
         node.listId=listId;node.checkable=true;node.checked=list.objects.some(o=>ABL.meta(o).objectId===id);node.setText(0,list.name);node.setToolTip(0,ABL.html(list.name));this.membershipNodes.push(node);}
      if(!lists.length){let node=new TreeBoxNode(this.membershipTree);node.setText(0,'No lists defined — object stays in the collection');}
      this.membershipTree.adjustColumnWidthToContents(0);
      this.membershipTree.toolTip='Checked lists contain this object. Check or uncheck memberships, then Apply. The object can belong to several lists; unchecking every list keeps it in the collection. Cancel discards membership changes. Create new lists in the main window.';
   }
   this.idEdit.toolTip='Examples: M 31, NGC 7000, LDN 1228, PK 164+31.1. Local catalogs supply coordinates and available apparent dimensions. Select SIMBAD for additional catalog data.';
   this.server=ablLookupSelector(this,parent.lookupSource);
   this.lookupButton=ablButton(this,'Look up',()=>{
      try{let previousObject=ABL.copy(this.source);ABL.setCatalogInformation(previousObject,this.catalogText.text);this.applyObjectType(previousObject);
         let previous=ABL.meta(previousObject);previous.notes=ABL.cleanNotes(this.notesEdit.text);
         if(ABL.own(previous,'displayName')||this.nameEdit.text!==(this.source.name||this.source.nameI18n||''))previous.displayName=this.nameEdit.text;
         previousObject.name=previousObject.nameI18n=this.nameEdit.text;previousObject.ra=this.raEdit.text;previousObject.dec=this.decEdit.text;
         let enteredId=this.idEdit.text.trim().replace(/\s+marker$/i,''),enteredLabel=this.stellariumLabelEdit.text.trim(),useMarker=this.marker.checked;
         if(!enteredLabel||this.labelAutomatic&&ABL.norm(enteredLabel)!==ABL.norm(enteredId))enteredLabel=enteredId+(useMarker?' marker':'');
         previous.imagedOn=this.imagedDate.text.trim();previous.imaged=this.imaged.checked||!!previous.imagedOn;previous.filters=this.filtersEdit.text;
         ABL.setTargetBand(previousObject,this.bandSelect.values[this.bandSelect.currentItem]);
         this.applySize(previous);
         this.applyAngle(previous);
         let found,choice=this.server.currentItem;
         try{found=ablBusy(this,'Looking up '+enteredId+' using '+ABL_LOOKUP_SOURCES[choice].label+'…',()=>ablRefreshLookup(parent,enteredId,choice));}
         catch(e){if(e.code!=='ABL_LOCAL_AMBIGUOUS')throw e;let picker=new ABLLocalMatchDialog(this,e.matches,enteredId);if(!parent.executeDialog(picker))return;found=ablLocalRecord(picker.match,enteredId);}
         this.lookupPerformed=true;this.source=ABL.refreshCatalog(previousObject,found);
         ABL.setStellariumLabel(this.source,enteredId,enteredLabel);this.idEdit.text=enteredId;this.fill();parent.lookupSource=choice;
         this.typeHint.text=(ABL.meta(found).catalogProvider==='local'?'Local catalogs':'SIMBAD')+' lookup complete. Manual edits retained; Apply to keep the result.';
      }catch(e){parent.error(e);}
   },'Resolve this identifier using the selected source. Fill missing data and refresh catalog-owned fields while preserving manual edits. Multiple local matches require a choice.');
   let idRow=new HorizontalSizer;idRow.spacing=6;idRow.add(this.idEdit,100);idRow.add(this.lookupButton);
   this.nameEdit=new Edit(this);this.raEdit=new Edit(this);this.decEdit=new Edit(this);
   this.nameCatalogButton=ablButton(this,'Use catalog identifier',()=>{this.nameEdit.text=this.idEdit.text.trim().replace(/\s+marker$/i,'');this.updateBand();},'Set Display name to the catalog identifier. The Stellarium label is unchanged until edited separately.');
   let nameRow=new HorizontalSizer;nameRow.spacing=6;nameRow.add(this.nameEdit,100);nameRow.add(this.nameCatalogButton);
   this.raEdit.setFixedWidth(this.logicalPixelsToPhysical(145));this.decEdit.setFixedWidth(this.logicalPixelsToPhysical(145));
   this.coordinatesButton=ablButton(this,'Enter…',()=>{let picker=new ABLCoordinatesDialog(this,this.raEdit.text,this.decEdit.text);
      if(parent.executeDialog(picker)){
         // Preserve direct-entry formatting when an axis was not changed.
         if(ABL.coordinate(this.raEdit.text,true)!==picker.coordinates.ra)this.raEdit.text=String(picker.coordinates.ra);
         if(ABL.coordinate(this.decEdit.text,false)!==picker.coordinates.dec)this.decEdit.text=String(picker.coordinates.dec);
         this.updatePosition();
      }
   },'Enter J2000 coordinates manually with separate RA hours/minutes/seconds and Dec sign/degrees/minutes/seconds controls. Existing coordinates are prefilled. Useful when a catalog lookup has no position. Direct decimal-degree or sexagesimal entry in these fields remains available.');
   this.catalogCoordinatesButton=ablTool(this,':/icons/reload.png','Use catalog coordinates: explicitly replace RA and Dec with the latest retrieved position. Apply to keep the change.',()=>{let p=ABL.meta(this.source).catalogPosition;if(p){this.raEdit.text=ABL.formatRA(p.ra,4);this.decEdit.text=ABL.formatDec(p.dec,4);this.updatePosition();}});
   let coordinateRow=new HorizontalSizer;coordinateRow.spacing=8;coordinateRow.add(this.raEdit);let decLabel=new Label(this);decLabel.text='Dec (J2000):';coordinateRow.add(decLabel);coordinateRow.add(this.decEdit);coordinateRow.add(this.coordinatesButton);coordinateRow.add(this.catalogCoordinatesButton);coordinateRow.addStretch();
   this.typeSelect=new ComboBox(this);this.typeSelect.editEnabled=true;this.typeSelect.autoCompletion=false;
   // Long catalog descriptions must not squeeze the adjacent action labels.
   this.typeSelect.setFixedWidth(this.logicalPixelsToPhysical(245));
   for(let label of ABL.objectTypeChoices(parent.doc))this.typeSelect.addItem(label);
   this.typeSelect.toolTip='Choose a common object type or type your own label. Manual types are retained by Look up and Update catalogs. Clear the field or choose Use catalog type to follow the catalog again.';
   this.typeReset=false;this.typeBaseline='';this.fillingType=false;
   this.applyObjectType=o=>{let value=this.typeSelect.editText.trim(),m=ABL.meta(o);
      if(this.typeReset||!value)delete m.manualObjectType;
      else if(value!==this.typeBaseline)m.manualObjectType=value;
   };
   this.catalogTypeButton=ablButton(this,'Use catalog type',()=>{
      let o=ABL.copy(this.source);delete ABL.meta(o).manualObjectType;
      this.fillingType=true;this.typeSelect.editText=ABL.objectType(o);this.fillingType=false;
      this.typeReset=true;this.catalogTypeButton.enabled=false;this.updateBand();
      this.typeHint.text='Catalog type restored. Apply to keep it.';this.typeHint.toolTip='';
   },'Restore the latest catalog classification for this object. Apply retains the reset.');
   this.typeChanged=()=>{if(this.fillingType)return;this.typeReset=false;this.catalogTypeButton.enabled=true;this.typeHint.text='Type edited manually. Apply to keep it.';this.typeHint.toolTip='';this.updateBand();};
   this.typeSelect.onEditTextUpdated=()=>this.typeChanged();
   this.typeSelect.onItemSelected=index=>{this.typeSelect.editText=this.typeSelect.itemText(index);this.typeChanged();};
   this.typeHint=new Label(this);this.typeHint.wordWrapping=true;this.typeHint.setFixedWidth(this.logicalPixelsToPhysical(478));this.typeHint.text='Re-evaluate considers catalog information, descriptions and comments.';
   this.reevaluateTypeButton=ablButton(this,'Re-evaluate',()=>{
      let o=ABL.copy(this.source);ABL.setCatalogInformation(o,this.catalogText.text);ABL.meta(o).notes=this.notesEdit.text;
      let suggestion=ABL.reevaluateObjectType(o);
      if(suggestion.type){
         delete ABL.meta(o).manualObjectType;this.typeSelect.editText=suggestion.type;this.typeChanged();
         if(suggestion.type===ABL.objectType(o)){this.typeReset=true;this.catalogTypeButton.enabled=false;this.updateBand();}
         this.typeHint.text='Suggested: '+suggestion.type+' ('+suggestion.evidence[0].source+'). Apply to keep it.';
      }else this.typeHint.text=suggestion.evidence.length?'No clear suggestion: conflicting information. See the tooltip.':'No recognizable type found; the current choice is unchanged.';
      this.typeHint.toolTip=ABL.html(suggestion.reason+'\n'+suggestion.evidence.map(c=>c.source+': '+c.evidence).join('\n'));
   },'Re-evaluate the object type from saved catalog data and the current Catalog information and Comments fields. Descriptions imported into Catalog information are included. No network lookup is performed; use Look up first for fresh SIMBAD data. Review the suggestion and its evidence, then Apply. Conflicting or unrecognized information leaves the current choice unchanged.');
   let typeRow=new HorizontalSizer;typeRow.spacing=6;typeRow.add(this.typeSelect,100);typeRow.add(this.reevaluateTypeButton);typeRow.add(this.catalogTypeButton);
   this.majorEdit=new Edit(this);this.minorEdit=new Edit(this);this.majorEdit.setScaledFixedWidth(100);this.minorEdit.setScaledFixedWidth(100);
   this.majorEdit.toolTip='Longer diameter in arcminutes. Enter two diameters in either order. Leave both blank if unknown.';
   this.minorEdit.toolTip='Shorter diameter in arcminutes. Leave blank for a single diameter. The larger value automatically goes in Major.';
   this.useCatalogSize=new CheckBox(this);this.useCatalogSize.text='Use catalog size';
   this.sizeSource=new Label(this);this.sizeSource.wordWrapping=true;
   this.fillSize=()=>{let size=this.useCatalogSize.checked?ABL.catalogSize(this.source):ABL.angularSize(this.source);
      this.majorEdit.text=size?String(size.majorArcmin):'';this.minorEdit.text=size&&size.minorArcmin?String(size.minorArcmin):'';
      this.majorEdit.enabled=this.minorEdit.enabled=!this.useCatalogSize.checked;
      const source=String(size?.source||'imported measurement').replace(/^PixInsight local catalog: /,'PixInsight ');
      this.sizeSource.text=this.useCatalogSize.checked?(size?'Size from '+ABL.html(source)+(size.bibcode?'  ·  Reference '+ABL.html(size.bibcode):''):'Catalog size unavailable. Use Look up or uncheck Use catalog size to enter dimensions.'):
         source==='User measurement'?'User measurement · Use catalog size to restore the catalog dimensions and center.':'Manual dimensions are retained when catalogs are updated.';};
   const readSize=()=>{
      const major=this.majorEdit.text,minor=this.minorEdit.text;
      const size=ABL.manualSize(major,minor);
      if(size&&size.majorArcmin!==Number(major)){
         this.majorEdit.text=minor;
         this.minorEdit.text=major;
      }
      return size;
   };
   // Treat the pair as one edit. Swapping between keystrokes or on the
   // way to the other field could overwrite a diameter still being entered.
   this.majorEdit.onEditCompleted=this.minorEdit.onEditCompleted=()=>{
      if(this.useCatalogSize.checked||this.majorEdit.hasFocus||this.minorEdit.hasFocus)return;
      try{readSize();}catch(e){/* Apply and Look up report invalid input. */}
   };
   this.applySize=m=>{
      if(this.useCatalogSize.checked){delete m.angularSize;return;}
      const size=readSize(),old=m.angularSize;
      // Look up and unrelated form edits must preserve a fitted sky center.
      if(size&&old?.source==='User measurement'&&old.majorArcmin===size.majorArcmin&&old.minorArcmin===size.minorArcmin)return;
      m.angularSize=size;
   };
   this.useCatalogSize.onCheck=()=>this.fillSize();
   const sizeRow=new HorizontalSizer;sizeRow.spacing=6;
   const sizeLabel=text=>{
      const label=new Label(this);label.text=text;label.adjustToContents();label.setFixedWidth();
      sizeRow.add(label);return label.width;
   };
   const majorWidth=sizeLabel('Major');sizeRow.add(this.majorEdit);
   sizeLabel('×');
   const minorWidth=sizeLabel('Minor');sizeRow.add(this.minorEdit);
   sizeRow.addSpacing(8);sizeRow.add(this.useCatalogSize);sizeRow.addStretch();
   this.angleEdit=new Edit(this);this.angleEdit.setScaledFixedWidth(100);
   this.useCatalogAngle=new CheckBox(this);this.useCatalogAngle.text='Use catalog angle';
   this.angleEdit.toolTip=this.useCatalogAngle.toolTip='Position angle of the major axis, measured east from north. Clear Use catalog angle to enter 0° to less than 180° or leave it blank for unknown. Manual angles survive catalog updates.';
   this.angleSource=new Label(this);this.angleSource.wordWrapping=true;
   this.fillAngle=()=>{
      const catalog=ABL.catalogAngle(this.source),fromCatalog=this.useCatalogAngle.checked;
      const angle=fromCatalog?catalog?.degrees:ABL.positionAngle(this.source).degrees;
      this.angleEdit.text=ABL.validPositionAngle(angle)?String(angle):'';this.angleEdit.enabled=!fromCatalog;
      this.angleSource.text=fromCatalog?(ABL.validPositionAngle(angle)?ABL.html(String(catalog.source||'Imported measurement').replace(/^PixInsight local catalog: /,'PixInsight ')):'Angle unavailable'):
         ABL.positionAngle(this.source).source==='User measurement'?'User measurement':'Manual';
   };
   this.applyAngle=m=>{
      const value=this.useCatalogAngle.checked?undefined:ABL.manualPositionAngle(this.angleEdit.text);
      if(value===undefined||value!==m.manualPositionAngleDeg)delete m.manualPositionAngleSource;
      if(value===undefined)delete m.manualPositionAngleDeg;
      else m.manualPositionAngleDeg=value;
   };
   this.useCatalogAngle.onCheck=()=>this.fillAngle();
   // Align the two catalog checkboxes even when the display scale changes.
   const convention=new Label(this);convention.text='0° N · 90° E';
   convention.setFixedWidth(this.minorEdit.width+majorWidth+minorWidth+2*sizeRow.spacing);
   const angleRow=new HorizontalSizer;angleRow.spacing=6;angleRow.add(this.angleEdit);angleRow.addSpacing(this.font.width('×')+6);
   angleRow.add(convention);angleRow.addSpacing(8);angleRow.add(this.useCatalogAngle);angleRow.add(this.angleSource,100);
   this.raEdit.toolTip='J2000 right ascension: decimal degrees, or hh:mm:ss / 12h34m56s.';
   this.decEdit.toolTip='J2000 declination: signed decimal degrees, or +dd:mm:ss / -12d34m56s.';
   this.constellationLabel=new Label(this);this.constellationLabel.wordWrapping=true;
   this.filtersEdit=new Edit(this);this.filtersEdit.toolTip='Filter information for this object. Explicit filter mentions in existing comments are offered initially; edit or clear this field to override them.';
   this.bandSelect=new ComboBox(this);this.bandSelect.values=['auto','broadband','narrowband'];
   for(let label of ['Automatic','Broadband','Narrowband'])this.bandSelect.addItem(label);
   this.bandSelect.toolTip='Automatic classifies galaxies (including starburst galaxies), star clusters, reflection nebulae, dark nebulae and IFN as Broadband; narrowband filters are optional additions. Other targets use saved filter mentions, then object metadata; narrowband wins for mixed filters. Select Broadband or Narrowband to keep a manual override, including during catalog refresh.';
   this.bandHint=new Label(this);let bandRow=new HorizontalSizer;bandRow.spacing=8;bandRow.add(this.bandSelect);bandRow.add(this.bandHint,100);
   this.notesEdit=new TextBox(this);this.notesEdit.setFixedHeight(this.logicalPixelsToPhysical(120));
   this.catalogText=new TextBox(this);this.catalogText.setFixedHeight(this.logicalPixelsToPhysical(150));
   this.catalogResetButton=ablButton(this,'Use catalog text',()=>{
      this.catalogReset=true;delete ABL.meta(this.source).catalogInformation;this.catalogText.text=ABL.html(ABL.fetchedCatalogInformation(this.source));this.updateBand();
   },'Replace your edited text with the latest retrieved catalog information. Apply to keep this change.');
   let catalogActions=new HorizontalSizer;catalogActions.addStretch();catalogActions.add(this.catalogResetButton);
   this.imaged=new CheckBox(this);this.imaged.text='I have imaged this object';
   this.imagedDate=new Edit(this);this.imagedDate.setScaledFixedWidth(120);this.imagedDate.toolTip='Editable imaging date, YYYY-MM-DD. Entering a date marks this object as imaged. Clear the date to keep an imaged object without a known date.';
   this.imaged.onCheck=checked=>{if(!checked)this.imagedDate.text='';else if(!this.imagedDate.text)this.imagedDate.text=ABL.today();};
   this.imagedDate.onTextUpdated=value=>{if(value.trim()&&ABL.validDate(value.trim()))this.imaged.checked=true;};
   this.imagedDateButton=ablButton(this,'Choose…',()=>{let picker=new ABLImagingDateDialog(this,this.imagedDate.text.trim());
      if(parent.executeDialog(picker)){this.imagedDate.text=picker.selectedDate;if(picker.selectedDate)this.imaged.checked=true;}
   },'Choose the imaging year, month and day, set Today, or clear the date. Cancel keeps the current entry.');
   this.marker=new CheckBox(this);this.marker.text='Use coordinate marker (adds “marker” to label)';
   this.marker.toolTip='<p><b>Normally leave this off</b> for recognized catalog objects such as NGC 936 or NGC 1232.</p>'+
      '<p>Use it when Stellarium cannot find a target by name, for example an obscure catalog object or a manually entered position without a recognized name. Double-clicking the imported entry then creates a named marker at its saved RA/Dec instead of potentially selecting a nearby star.</p>'+
      '<p>Stellarium requires the word <b>marker</b> in the label for this fallback and displays it. This option is unnecessary for <b>Highlight all</b>, which marks saved coordinates with clean labels. It is off by default.</p>';
   this.marker.onCheck=checked=>{let label=this.stellariumLabelEdit.text.trim()||this.idEdit.text.trim();
      this.stellariumLabelEdit.text=checked?(/marker/i.test(label)?label:label+' marker'):label.replace(/\s+marker$/i,'');
      this.marker.checked=/marker/i.test(this.stellariumLabelEdit.text);};
   this.stellariumLabelEdit.onTextUpdated=value=>{this.marker.checked=/marker/i.test(value);this.labelAutomatic=ABL.norm(value)===ABL.norm(this.idEdit.text);};
   this.idEdit.onTextUpdated=()=>{if(this.labelAutomatic)this.stellariumLabelEdit.text=this.idEdit.text.trim()+(this.marker.checked?' marker':'');};
   let status=new HorizontalSizer;status.spacing=8;status.add(this.imaged);status.addStretch();let dl=new Label(this);dl.text='Imaged on:';status.add(dl);status.add(this.imagedDate);status.add(this.imagedDateButton);
   this.applyButton=ablButton(this,'Apply',()=>{try{
      if(!object&&typeof this.listIds[this.listSelect.currentItem]!=='string')
         throw Error('Choose a destination in Add to list, or explicitly select No list — collection only.');
      let value=this.value();
      if(!object){this.destinationListId=this.listIds[this.listSelect.currentItem];ABL.validateNewObject(parent.doc,this.destinationListId,value);}
      else this.editedListIds=this.membershipNodes.filter(n=>n.checked).map(n=>n.listId);
      this.editedObject=value;this.ok();
   }catch(e){
      if(!object&&e.code==='ABL_DUPLICATE_OBJECT'){
         let duplicate=new ABLDuplicateDialog(this,this.value(),e.matches);
         if(parent.executeDialog(duplicate)){this.existingObjectId=duplicate.existingObjectId;this.ok();}
      }else parent.error(e);
   }});
   this.cancelButton=ablButton(this,'Cancel',()=>this.cancel());this.applyButton.defaultButton=true;
   let buttons=new HorizontalSizer;buttons.spacing=6;buttons.add(this.marker);buttons.addStretch();buttons.add(this.applyButton);buttons.add(this.cancelButton);
   this.sizer=new VerticalSizer;this.sizer.margin=12;this.sizer.spacing=7;
   if(this.listSelect)this.sizer.add(ablRow(this,'Add to list:',this.listSelect));
   if(this.membershipTree)this.sizer.add(ablRow(this,'List memberships:',this.membershipTree));
   this.sizer.add(ablRow(this,'Catalog identifier:',idRow));this.sizer.add(ablRow(this,'Lookup source:',this.server));
   this.sizer.add(ablRow(this,'Display name:',nameRow));this.sizer.add(ablRow(this,'Stellarium label:',stellariumLabelRow));this.sizer.add(ablRow(this,'Object type:',typeRow));this.sizer.add(ablRow(this,'',this.typeHint));this.sizer.add(ablRow(this,'RA (J2000):',coordinateRow));
   this.sizer.add(ablRow(this,'Constellation / month:',this.constellationLabel));
   this.sizer.add(ablRow(this,'Apparent size (arcmin):',sizeRow));this.sizer.add(ablRow(this,'',this.sizeSource));
   this.sizer.add(ablRow(this,'Position angle (°):',angleRow));
   this.sizer.add(ablRow(this,'Filters:',this.filtersEdit));this.sizer.add(ablRow(this,'Target band:',bandRow));this.sizer.add(ablRow(this,'Comments:',this.notesEdit));this.sizer.add(ablRow(this,'Catalog information:',this.catalogText));this.sizer.add(catalogActions);this.sizer.add(status);this.sizer.add(buttons);
   this.updateBand=()=>{
      let o=ABL.copy(this.source),m=ABL.meta(o);m.filters=this.filtersEdit.text;m.notes=this.notesEdit.text;o.name=o.nameI18n=m.displayName=this.nameEdit.text;
      this.applyObjectType(o);
      ABL.setCatalogInformation(o,this.catalogText.text);ABL.setTargetBand(o,this.bandSelect.values[this.bandSelect.currentItem]);
      let c=ABL.targetBand(o);this.bandHint.text=c.mode==='auto'?'Automatic: '+c.label:'Manual classification';this.bandHint.toolTip=c.reason;
   };
   this.bandSelect.onItemSelected=this.filtersEdit.onTextUpdated=this.notesEdit.onTextUpdated=this.catalogText.onTextUpdated=this.nameEdit.onTextUpdated=()=>this.updateBand();
   this.updatePosition=()=>{let ra=ABL.coordinate(this.raEdit.text,true),dec=ABL.coordinate(this.decEdit.text,false);
      let code=ra!==null&&dec!==null?ABL.constellation(ra,dec):'',key=ABL.monthKey(code,ra),month=ABL.config(parent.doc).constellationMonths[key]||0;
      this.constellationLabel.text=code?((key==='SerCap'?'Serpens Caput':key==='SerCau'?'Serpens Cauda':ABL_CONSTELLATIONS[code])+' — '+ABL.MONTHS[month]):'Enter coordinates or use Look up';};
   this.raEdit.onTextUpdated=this.decEdit.onTextUpdated=()=>this.updatePosition();
   this.fill=()=>{let o=this.source,m=ABL.meta(o);this.nameEdit.text=m.displayName||o.name||o.nameI18n||'';this.raEdit.text=o.ra===undefined||o.ra===null?'':String(o.ra);this.decEdit.text=o.dec===undefined||o.dec===null?'':String(o.dec);
      if(ABL.own(m,'displayName'))this.nameEdit.text=ABL.text(m.displayName);
      this.catalogCoordinatesButton.enabled=!!m.catalogPosition&&Number.isFinite(m.catalogPosition.ra)&&Number.isFinite(m.catalogPosition.dec);
      this.typeHint.text='Re-evaluate considers catalog information, descriptions and comments.';this.typeHint.toolTip='';
      this.stellariumLabelEdit.text=o.designation||this.idEdit.text;this.labelAutomatic=!o.designation||ABL.norm(o.designation)===ABL.norm(this.idEdit.text);
      this.fillingType=true;this.typeBaseline=ABL.objectType(o);this.typeSelect.editText=this.typeBaseline;this.typeReset=false;this.fillingType=false;
      this.catalogTypeButton.enabled=!!ABL.text(m.manualObjectType).trim();
      // TextBox setters interpret console markup; escape literal prose so
      // ampersands and angle brackets survive a fill/edit/save cycle.
      this.notesEdit.text=ABL.html(ABL.cleanNotes(m.notes));this.filtersEdit.text=ABL.filterInfo(o).text;
      this.useCatalogSize.checked=!ABL.own(m,'angularSize');this.fillSize();
      this.useCatalogAngle.checked=!ABL.positionAngle(o).manual;this.fillAngle();
      this.catalogText.text=ABL.html(ABL.catalogInformation(o));this.catalogText.toolTip='Object description and catalog facts in one editable field. Repeated lines are removed when applied. Your edits survive catalog updates.'+(m.catalogSource?'\nCatalog source: '+m.catalogSource:'');
      this.imaged.checked=m.imaged===true;this.imagedDate.text=m.imagedOn||'';
      let band=ABL.targetBand(o);this.bandSelect.currentItem=band.mode==='manual'?this.bandSelect.values.indexOf(band.value):0;
      this.marker.checked=/marker/i.test(this.stellariumLabelEdit.text);this.updatePosition();this.updateBand();};
   this.formSignature=()=>JSON.stringify([this.idEdit.text,this.nameEdit.text,this.raEdit.text,this.decEdit.text,this.useCatalogSize.checked,this.majorEdit.text,this.minorEdit.text,this.filtersEdit.text,this.notesEdit.text,this.catalogText.text,this.bandSelect.currentItem,this.imaged.checked,this.imagedDate.text,this.marker.checked,this.typeSelect.editText,this.typeReset,this.stellariumLabelEdit.text,this.useCatalogAngle.checked,this.angleEdit.text]);
   this.value=()=>{if(object&&!this.lookupPerformed&&!this.catalogReset&&this.formSignature()===this.initialForm)return ABL.copy(this.initialObject);let o=ABL.copy(this.source),m=ABL.meta(o);o.designation=this.idEdit.text.trim().replace(/\s+marker$/i,'');
      o.name=this.nameEdit.text.trim();o.nameI18n=o.name;o.ra=this.raEdit.text.trim();o.dec=this.decEdit.text.trim();
      m.displayName=o.name;m.notes=ABL.cleanNotes(this.notesEdit.text);m.filters=this.filtersEdit.text.trim();m.imagedOn=this.imagedDate.text.trim();m.imaged=this.imaged.checked||!!m.imagedOn;
      ABL.setCatalogInformation(o,this.catalogText.text);
      this.applyObjectType(o);
      ABL.setTargetBand(o,this.bandSelect.values[this.bandSelect.currentItem]);
      this.applySize(m);
      this.applyAngle(m);
      let label=this.stellariumLabelEdit.text.trim();
      if(!label||this.labelAutomatic&&ABL.norm(label)!==ABL.norm(o.designation))label=o.designation+(this.marker.checked?' marker':'');
      ABL.setStellariumLabel(o,this.idEdit.text,label);
      // Retain all four fractional-second digits offered by manual entry.
      if(!o.fov)o.fov=2;ABL.validateObject(o,4);
      // Applying one edit must not rewrite unrelated defaults or round the
      // original coordinate representation. This also lets a later edit
      // restore the original content and clear the unsaved-change prompt.
      if(object&&!this.lookupPerformed){
         let initial=JSON.parse(this.initialForm),current=JSON.parse(this.formSignature()),original=this.initialObject,old=ABL.meta(original);
         const unchanged=indices=>indices.every(i=>initial[i]===current[i]);
         const restore=(dest,source,keys)=>{for(let key of keys){if(ABL.own(source,key))dest[key]=ABL.copy(source[key]);else delete dest[key];}};
         if(unchanged([0,13,16])){restore(o,original,['designation','type','isVisibleMarker']);restore(m,old,['catalogIdentifier']);}
         if(unchanged([1])){restore(o,original,['name','nameI18n']);restore(m,old,['displayName']);}
         if(unchanged([2]))restore(o,original,['ra']);
         if(unchanged([3]))restore(o,original,['dec']);
         if(unchanged([2,3]))restore(o,original,['constellation']);
         if(unchanged([4,5,6])){
            restore(m,old,['angularSize']);
            if(unchanged([17,18]))restore(m,old,['manualPositionAngleDeg','manualPositionAngleSource']);
            else if(m.angularSize)delete m.angularSize.positionAngleDeg;
         }
         // Replacing imported dimensions moves their angle into the independent
         // override set by applyAngle(), even when the angle itself is unchanged.
         if(unchanged([7]))restore(m,old,['filters']);
         if(unchanged([8]))restore(m,old,['notes']);
         if(unchanged([9])&&!this.catalogReset)restore(m,old,['catalogInformation']);
         if(unchanged([10]))restore(m,old,['targetBand']);
         if(unchanged([11,12]))restore(m,old,['imaged','imagedOn']);
         if(unchanged([14,15]))restore(m,old,['manualObjectType']);
         restore(o,original,['fov']);
      }
      return o;};
   this.fill();this.initialForm=this.formSignature();this.initialObject=ABL.copy(this.source);this.adjustToContents();
   // Reserve the coordinate row's real width, including both actions. Native
   // sizers can otherwise squeeze labels between fixed-width input fields.
   let coordinateWidth=this.raEdit.position.x+this.raEdit.width+this.decEdit.width+this.font.width('Dec (J2000):')+this.coordinatesButton.width+this.catalogCoordinatesButton.width+this.logicalPixelsToPhysical(5*8+12);
   this.setMinWidth(Math.max(this.width,coordinateWidth));this.adjustToContents();
   // Wrapped hints and fixed-height editors need the fully calculated height;
   // a smaller vertical layout can otherwise overlap the catalog text action.
   this.setMinHeight(this.height);
   ablWatchDisplay(this);
   this.onShow=()=>{this.refreshDisplay();};
}}

class ABLMonthsDialog extends Dialog { constructor(parent){
   super(parent);this.windowTitle='Constellation imaging months';this.setScaledMinWidth(540);
   this.mapping=ABL.copy(ABL.config(parent.doc).constellationMonths);
   this.info=new Label(this);this.info.text='Assign a planning month to each constellation. Select a constellation to change its month.';this.info.wordWrapping=true;
   this.tree=new TreeBox(this);this.tree.numberOfColumns=2;this.tree.headerVisible=true;this.tree.setHeaderText(0,'Constellation');this.tree.setHeaderText(1,'Imaging month');this.tree.rootDecoration=false;this.tree.setScaledMinHeight(390);
   this.month=new ComboBox(this);for(let m of ABL.MONTHS)this.month.addItem(m);
   this.nodes=[];
   this.rebuild=()=>{this.tree.clear();this.nodes=[];let keys=Object.keys(ABL_CONSTELLATIONS).filter(k=>k!=='Ser').concat(['SerCap','SerCau']);
      keys.sort((a,b)=>this.label(a).localeCompare(this.label(b)));
      for(let key of keys){let n=new TreeBoxNode(this.tree);n.key=key;n.setText(0,this.label(key));n.setText(1,ABL.MONTHS[this.mapping[key]||0]);this.nodes.push(n);}
      this.tree.adjustColumnWidthToContents(0);this.tree.adjustColumnWidthToContents(1);};
   this.label=k=>k==='SerCap'?'Serpens Caput (west)':k==='SerCau'?'Serpens Cauda (east)':ABL_CONSTELLATIONS[k]+' ('+k+')';
   this.tree.onCurrentNodeUpdated=n=>{if(n)this.month.currentItem=this.mapping[n.key]||0;};
   this.month.onItemSelected=i=>{let n=this.tree.currentNode;if(n){this.mapping[n.key]=i;n.setText(1,ABL.MONTHS[i]);}};
   let reset=ablButton(this,'Bucket-list defaults',()=>{this.mapping=ABL.copy(ABL_DEFAULT_MONTHS);this.rebuild();});
   let apply=ablButton(this,'Apply',()=>this.ok()),cancel=ablButton(this,'Cancel',()=>this.cancel());
   let buttons=new HorizontalSizer;buttons.spacing=6;buttons.add(reset);buttons.addStretch();buttons.add(apply);buttons.add(cancel);
   this.sizer=new VerticalSizer;this.sizer.margin=12;this.sizer.spacing=8;this.sizer.add(this.info);this.sizer.add(this.tree,100);this.sizer.add(ablRow(this,'Imaging month:',this.month));this.sizer.add(buttons);
   this.rebuild();this.adjustToContents();
}}

// Preferences describe all targets. Effective framing is derived separately
// so fitting, missing sizes and survey limits never overwrite manual widths.
const ABL_DEFAULT_USABLE_MINUTES=60;
const ABL_DEFAULT_FLIP_DURATION_MINUTES=5;
// Store stable keys in preferences. Both selectors use the same order and labels.
const ABL_PLANNING_VIEWS=[
   {key:'altitude',label:'Altitude plot'},
   {key:'sequence',label:'Imaging sequence'},
   {key:'filters',label:'Altitude + filters'}
];
// The first choice applies to Markdown, HTML and PixInsight documents.
// Both the chart selection and preview format last for this session.
const ABL_REPORT_IMAGES=[
   {label:'Altitude + filters and Finder chart',plot:true, finder:true},
   {label:'None',                              plot:false,finder:false},
   {label:'Altitude + filters',                plot:true, finder:false},
   {label:'Finder chart',                      plot:false,finder:true}
];
function ablPlanningViewCombo(parent,key='altitude'){
   const combo=new ComboBox(parent);
   for(const view of ABL_PLANNING_VIEWS)combo.addItem(view.label);
   combo.currentItem=Math.max(0,ABL_PLANNING_VIEWS.findIndex(view=>view.key===key));
   return combo;
}
function ablLoadPreviewPreferences(text,style='modern-editorial'){
   let defaults={sky:Object.assign({coverage:45,fitObjectSize:false,style:ablChartStyle(style).key,labelDensity:'normal',inset:false,insetDegrees:2},ABL.chartAppearance()),dss:{coverage:30,fitObjectSize:true},details:ablChartDetailSettings(),planningUsableOnly:true,minimumUsableMinutes:ABL_DEFAULT_USABLE_MINUTES},saved;
   defaults.planningDefaultView='altitude';
   defaults.pdfCompleteFonts=false;defaults.pdfUseLiberation=false;
   defaults.imaging=ablImagingPreferences();
   try{saved=JSON.parse(text);}catch(e){return defaults;}
   defaults.imaging=ablImagingPreferences(saved?.imaging);
   defaults.pdfCompleteFonts=saved?.pdfCompleteFonts===true;
   defaults.pdfUseLiberation=saved?.pdfUseLiberation===true;
   for(let key of ['sky','dss']){let value=saved?.[key],target=defaults[key];if(!value||typeof value!=='object')continue;
      if(Number.isFinite(value.coverage)&&value.coverage>=(key==='sky'?.1:5)&&value.coverage<=120)target.coverage=value.coverage;
      if(typeof value.fitObjectSize==='boolean')target.fitObjectSize=value.fitObjectSize;
      if(key==='sky'){
         Object.assign(target,ABL.chartAppearance(value));
         if(['modern-editorial','vintage-atlas','observing-atlas'].includes(value.style))target.style=value.style;
         if(['sparse','normal','detailed'].includes(value.labelDensity))target.labelDensity=value.labelDensity;
         if(typeof value.inset==='boolean')target.inset=value.inset;
         if(Number.isFinite(value.insetDegrees)&&value.insetDegrees>=.1&&value.insetDegrees<=120)target.insetDegrees=value.insetDegrees;
      }
   }
   if(typeof saved?.planningUsableOnly==='boolean')defaults.planningUsableOnly=saved.planningUsableOnly;
   if(ABL_PLANNING_VIEWS.some(view=>view.key===saved?.planningDefaultView))defaults.planningDefaultView=saved.planningDefaultView;
   if(Number.isInteger(saved?.minimumUsableMinutes)&&saved.minimumUsableMinutes>=0&&saved.minimumUsableMinutes<=1440)
      defaults.minimumUsableMinutes=saved.minimumUsableMinutes;
   defaults.details=ablChartDetailSettings(saved?.details);
   return defaults;
}
function ablPreviewSettings(object,sky,preferences){
   let value=ABL.copy(preferences),size=object?ABL.angularSize(object):null;
   if(!sky&&size&&size.majorArcmin>120)value.coverage=120;
   else if(size&&value.fitObjectSize){let framing=ABL.chartFraming(object,sky);value.coverage=sky?framing.sky:framing.field;}
   if(sky){
      value.inset=!!value.inset&&!!object&&value.coverage>.1;
      if(value.insetDegrees>=value.coverage)value.insetDegrees=Math.max(.1,value.coverage/2);
   }
   return value;
}

// A chart preset stores preferred settings, never a target-specific fitted
// width or viewport. Normalize without masking catalog availability so saved
// choices remain intact when a local catalog is temporarily unavailable.
function ablChartDetailSettings(value){
   let raw=value&&typeof value==='object'?value:{},details={catalogs:{},borders:raw.borders!==false,starNames:raw.starNames===true,
      starMagnitudes:raw.starMagnitudes===true,objectDetails:raw.objectDetails===true,contours:raw.contours!==false};
   for(let entry of ablChartCatalogs()){
      let c=raw.catalogs?.[entry.key]||{};
      details.catalogs[entry.key]={enabled:typeof c.enabled==='boolean'?c.enabled:['messier','ngc'].includes(entry.key),
         labels:c.labels!==false,mode:['auto','manual','unlimited'].includes(c.mode)?c.mode:'auto',
         magnitude:Number.isFinite(c.magnitude)&&c.magnitude>=-5&&c.magnitude<=25?c.magnitude:12};
   }
   return details;
}
function ablChartPresetState(value={}){
   if(!value||typeof value!=='object')value={};
   return {sky:ablLoadPreviewPreferences(JSON.stringify({sky:value.sky})).sky,details:ablChartDetailSettings(value.details),
      contourPath:typeof value.contourPath==='string'?value.contourPath:'',outlineLevel:[0,1,2,3].includes(value.outlineLevel)?value.outlineLevel:2};
}
function ablLoadChartPresets(text){
   if(typeof text!=='string'||text.length>1048576)return [];
   try{let data=JSON.parse(text);if(!data||data.version!==1||!Array.isArray(data.presets)||data.presets.length>50)return [];
      let names=new Set,presets=[];
      for(let p of data.presets){
         if(!p||typeof p.name!=='string'||!p.name.trim()||p.name.trim().length>80||!p.chart||typeof p.chart!=='object'||Array.isArray(p.chart))continue;
         let name=p.name.trim(),key=name.toLowerCase();if(names.has(key))continue;
         if(typeof p.chart.contourPath==='string'&&p.chart.contourPath.length>4096)continue;
         names.add(key);presets.push({name,chart:ablChartPresetState(p.chart)});
      }
      return presets;
   }catch(e){return [];}
}
// Strip projected screen positions from a pick. Only fixed-sky facts belong
// in history and cache keys; the next chart projects the target afresh.
function ablNavigationPick(hit){
   if(!hit||!ablChartTargetPosition(hit))throw Error('Choose a chart object with valid J2000 coordinates.');
   return {designation:hit.designation||'',name:hit.name||hit.designation||'',type:hit.type||'',ra:hit.ra,dec:hit.dec,
      size:hit.size?ABL.copy(hit.size):null,magnitude:Number.isFinite(hit.magnitude)?hit.magnitude:null,magBand:hit.magBand,
      aliases:Array.isArray(hit.aliases)?hit.aliases.slice():[],catalog:hit.catalog||'',objectId:hit.objectId||''};
}
function ablNavigationIdentity(object,group,centerPick){
   return group?'group:'+JSON.stringify(group):object?JSON.stringify([ABL.position(object),ABL.norm(centerPick?centerPick.designation||centerPick.name:ABL.catalogIdentifier(object))]):'';
}

const ABL_LABEL_SCALES=[50,75,90,100,110,125,150,175,200,250,300,400];
function ablCustomLabelText(value){
   return typeof value==='string'?value.replace(/[\x00-\x1f\x7f]/g,' ').trim():'';
}
function ablReadCustomLabels(items){
   const seen=new Set(),result=[];
   if(Array.isArray(items))for(let v of items){
      const text=ablCustomLabelText(v?.text);
      if(!text||text.length>80||typeof v.id!=='string'||!v.id||seen.has(v.id)||
         !['main','inset'].includes(v.panel)||!Number.isFinite(v.ra)||v.ra<0||v.ra>=360||
         !Number.isFinite(v.dec)||Math.abs(v.dec)>90)continue;
      const leader=v.leader===true;
      const offset=leader&&[v.dx,v.dy].every(n=>Number.isFinite(n)&&Math.abs(n)<4096);
      const color=Number.isInteger(v.color)&&v.color>=0xff000000&&v.color<=0xffffffff?v.color:null;
      const percent=Number.isFinite(v.scale)?Math.round(v.scale*100):100;
      const scale=ABL_LABEL_SCALES.includes(percent)?percent/100:1;
      result.push({id:v.id,panel:v.panel,ra:v.ra,dec:v.dec,text,color,scale,leader,
         dx:offset?v.dx:null,dy:offset?v.dy:null});
      seen.add(v.id);
   }
   return result;
}

// Edits are per pointing, independent of collection IDs and appearance presets.
// The engine stores offsets relative to the object, so a change of projection
// or field width does not turn them into absolute positions on the page.
function ablLabelLayouts(store){
   let layouts=new Map,limit=2*1024*1024;
   const normalize=edits=>{
      let map=ChartLabels.EditMap(edits);
      for(let [key,entry] of map){
         if(entry.deleted)continue;
         for(let [line,v] of Object.entries(entry.lines))
            if(v&&(v[4]<ChartLabels.Editor.MinScale||v[4]>ChartLabels.Editor.MaxScale||
               v.some(x=>Math.abs(x)>10000)))delete entry.lines[line];
         if(!Object.keys(entry.lines).length)map.delete(key);
      }
      return ChartLabels.EditList(map);
   };
   if(store){
      let text=store.read();
      if(text&&text.length<=limit)try{
         let saved=JSON.parse(text);
         if(saved?.version===1&&Array.isArray(saved.targets))for(let item of saved.targets){
            if(typeof item?.key!=='string')continue;
            const layout={main:normalize(item.main),inset:normalize(item.inset)};
            const custom=ablReadCustomLabels(item.custom);
            if(custom.length)layout.custom=custom;
            layouts.set(item.key,layout);
         }
      }catch(e){console.warningln('Ignoring unreadable Finder label settings.');}
   }
   return {
      get:key=>layouts.get(key)||{main:[],inset:[]},
      save:(key,value)=>{
         const next=new Map(layouts);
         if(value.main.length||value.inset.length||value.custom?.length)next.set(key,value);else next.delete(key);
         if(store){
            const text=JSON.stringify({version:1,targets:Array.from(next,([key,edits])=>({key,...edits}))});
            if(text.length>limit)throw Error('Finder label settings are full. Delete unused custom labels or reset catalog edits first.');
            store.write(text);
         }
         layouts=next;
      }
   };
}

// The opt-in flag and filename are independent persistent script settings.
// They use PixInsight's settings store, never the collection or process icon.
// An existing filename alone does not enable automatic reopening.
function ablCollectionPreferenceStore(settings=Settings){
   return {
      readRemember:()=>{let value=settings.read('AstroBucketList/rememberCollection',DataType.Boolean);return settings.lastReadOK&&value===true;},
      readPath:()=>{let value=settings.read('AstroBucketList/lastFile',DataType.String);return settings.lastReadOK&&typeof value==='string'?value:'';},
      writeRemember:value=>settings.write('AstroBucketList/rememberCollection',DataType.Boolean,value),
      writePath:path=>{if(path)settings.write('AstroBucketList/lastFile',DataType.String,path);else settings.remove('AstroBucketList/lastFile');}
   };
}
function ablRememberedCollectionPath(store=ablCollectionPreferenceStore()){
   if(store.readRemember()!==true)return '';
   let path=store.readPath();return typeof path==='string'?path:'';
}

// Observing preferences belong to the local PixInsight profile, never to an
// object, SOL collection or chart preset. No site is assumed before setup.
// Horizon samples use true north = 0°, east = 90°. A periodic linear profile
// closes the last point back to the first, including horizons spanning north.
const ABL_HORIZON_MODES=['azDeg_altDeg','azDeg_zdDeg','azRad_altRad','azRad_zdRad','azGrad_altGrad','azGrad_zdGrad'];
function ablHorizonPoints(points){
   if(!Array.isArray(points)||points.length>720)throw Error('A horizon supports at most 720 azimuth/altitude pairs.');
   let sorted=points.map(p=>{
      if(!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite)||p[0]<0||p[0]>360||p[1]<-90||p[1]>90)throw Error('Horizon points require azimuth 0–360° and altitude −90–90°.');
      return [p[0]===360?0:p[0],p[1]];
   }).sort((a,b)=>a[0]-b[0]),result=[];
   for(let p of sorted){let last=result[result.length-1];
      if(last&&Math.abs(last[0]-p[0])<1e-8){if(Math.abs(last[1]-p[1])>1e-8)throw Error('Conflicting horizon altitudes at azimuth '+p[0]+'°.');}
      else result.push(p);
   }
   if(result.length===1)throw Error('Enter at least two distinct azimuths, or clear the horizon.');
   return result;
}
function ablParseHorizon(text,mode='azDeg_altDeg',rotation=0){
   if(typeof text!=='string'||text.length>131072)throw Error('The horizon text is too large (maximum 128 KiB).');
   if(!ABL_HORIZON_MODES.includes(mode)||!Number.isFinite(rotation)||Math.abs(rotation)>360)throw Error('Choose valid horizon units and a rotation from −360° to +360°.');
   let factor=mode.includes('Rad')?180/Math.PI:mode.includes('Grad')?.9:1,points=[];
   for(let [i,line]of text.replace(/^\uFEFF/,'').split(/\r?\n/).entries()){
      line=line.split('#')[0].trim();if(!line)continue;
      let parts=line.split(/[\s,;]+/);
      if(parts.length!==2||parts.some(s=>!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?$/.test(s)))throw Error('Horizon line '+(i+1)+': enter exactly two numbers, azimuth and altitude.');
      let az=Number(parts[0])*factor,alt=Number(parts[1])*factor;
      if(mode.includes('_zd'))alt=90-alt;
      if(!Number.isFinite(az)||az<0||az>360+1e-8||!Number.isFinite(alt)||alt<-90||alt>90)throw Error('Horizon line '+(i+1)+': coordinates are outside their allowed ranges.');
      points.push([((az+rotation)%360+360)%360,alt]);
   }
   return ablHorizonPoints(points);
}
function ablHorizonText(points){return points.map(p=>p.map(String).join(' ')).join('\n');}
function ablHorizonIndex(points,az){let lo=0,hi=points.length;while(lo<hi){let mid=(lo+hi)>>1;if(points[mid][0]<=az)lo=mid+1;else hi=mid;}return lo;}
function ablHorizonAltitude(points,az){
   if(!points.length)return 0;az=((az%360)+360)%360;
   let index=ablHorizonIndex(points,az),a=points[(index+points.length-1)%points.length],b=points[index%points.length];
   let left=a[0],right=b[0];if(index===0)left-=360;if(index===points.length)right+=360;
   return a[1]+(b[1]-a[1])*(az-left)/(right-left);
}
function ablHorizonSource(value){return typeof value==='string'?value.replace(/[\x00-\x1f]/g,' ').slice(0,160):'';}
function ablPlanningPreferences(value={}){
   let p={siteName:'Observing site',latitude:null,longitude:null,height:0,utcOffset:-new Date().getTimezoneOffset()/60,minAltitude:0,sunAltitude:-18,moonSeparation:0,
      broadbandMoonSeparation:null,narrowbandMoonSeparation:null,plotRange:'night',beforeDuskHours:1,afterDawnHours:1,
      showAirmass:true,flipEnabled:true,
      flipDurationMinutes:ABL_DEFAULT_FLIP_DURATION_MINUTES,
      horizonEnabled:false,horizonSource:'',horizonPoints:[]};
   if(!value||typeof value!=='object')return p;
   if(typeof value.siteName==='string')p.siteName=value.siteName.trim().slice(0,80);
   for(let [key,min,max]of [['latitude',-90,90],['longitude',-180,180],['height',-500,10000],['utcOffset',-12,14],['minAltitude',0,90],['moonSeparation',0,180],['broadbandMoonSeparation',0,180],['narrowbandMoonSeparation',0,180]])
      if(Number.isFinite(value[key])&&value[key]>=min&&value[key]<=max)p[key]=value[key];
   if([0,-6,-12,-18].includes(value.sunAltitude))p.sunAltitude=value.sunAltitude;
   if(value.plotRange==='full')p.plotRange='full';
   if(typeof value.showAirmass==='boolean')p.showAirmass=value.showAirmass;
   // Preserve the saved opt-out from profiles that used a nullable offset.
   // A numeric offset no longer shifts the start away from upper transit.
   if(typeof value.flipEnabled==='boolean')p.flipEnabled=value.flipEnabled;
   else if(value.flipOffsetMinutes===null)p.flipEnabled=false;
   const duration=value.flipDurationMinutes;
   if(Number.isInteger(duration)&&duration>=1&&duration<=120)p.flipDurationMinutes=duration;
   for(const key of ['beforeDuskHours','afterDawnHours'])
      if(Number.isFinite(value[key])&&value[key]>=0&&value[key]<=12)p[key]=value[key];
   if(value.horizonPoints!==undefined)p.horizonPoints=ablHorizonPoints(value.horizonPoints);
   p.horizonEnabled=value.horizonEnabled===true;
   p.horizonSource=ablHorizonSource(value.horizonSource);
   if(p.horizonEnabled&&!p.horizonPoints.length)throw Error('Load or enter a horizon before enabling it.');
   return p;
}
function ablLoadPlanningPreferences(text){let state=ablLoadObservingSites(text);return state.sites[state.active];}
function ablValidatePlanningPreferences(value){
   let normalized=ablPlanningPreferences(value);
   if(!value||Object.keys(normalized).some(key=>value[key]!==undefined&&(key==='horizonPoints'?JSON.stringify(value[key])!==JSON.stringify(normalized[key]):value[key]!==normalized[key])))throw Error('Enter valid observing coordinates, UTC offset, horizon and planning limits.');
   if((normalized.latitude===null)!==(normalized.longitude===null))throw Error('Enter both latitude and longitude, or leave both empty.');
   if(Math.abs(normalized.utcOffset*60-Math.round(normalized.utcOffset*60))>1e-8)throw Error('Specify the UTC offset in whole minutes, for example 1, 5.5 or 5.75 hours.');
   return normalized;
}
function ablValidateObservingSites(value){
   if(!value||value.version!==2||!Array.isArray(value.sites)||!value.sites.length||value.sites.length>30||!Number.isInteger(value.active)||value.active<0||value.active>=value.sites.length)throw Error('Choose an observing site (maximum 30 profiles).');
   let sites=value.sites.map(ablValidatePlanningPreferences),names=new Set;
   for(let p of sites){if(!p.siteName||names.has(p.siteName.toLowerCase()))throw Error('Give every observing site a distinct name.');names.add(p.siteName.toLowerCase());}
   let result={version:2,active:value.active,sites};if(JSON.stringify(result).length>1048576)throw Error('Observing profiles exceed the 1 MiB settings limit.');return result;
}
function ablLoadObservingSites(text){
   const empty=()=>({version:2,active:0,sites:[ablPlanningPreferences()]});
   if(!text)return empty();
   try{
      if(text.length>1048576)throw Error('settings exceed 1 MiB');let value=JSON.parse(text);
      if(value?.version===2)return ablValidateObservingSites(value);
      // Migrate the former single-site settings in memory. A profile edit
      // persists the new structure; unrelated chart settings write nothing.
      if(!value||typeof value!=='object'||Array.isArray(value)||value.version!==undefined)throw Error('unrecognized settings format');
      let p=ablValidatePlanningPreferences(value);p.siteName=p.siteName||'Observing site';return {version:2,active:0,sites:[p]};
   }catch(e){let result=empty();result.warning='Observing profiles could not be loaded: '+String(e.message||e)+'. Configure a site before planning. Stored settings have not been overwritten.';return result;}
}

// Include every horizon vertex traversed between two position samples. This
// prevents a narrow obstruction from disappearing when both endpoints clear
// it. Azimuth, altitude and solar/lunar constraints are interpolated over the
// original two-minute segment; times remain approximate, not mount guidance.
function ablPlanningHorizonSeries(night,azimuths,altitudes,separations,moonLimit=night.preferences.moonSeparation){
   let p=night.preferences,points=p.horizonPoints,times=[],series=[[],[],[],[],[]],limits=[];
   for(let i=0;i<night.times.length-1;++i){
      let az=azimuths[i],delta=((azimuths[i+1]-az+540)%360)-180,breaks=[0,1];
      if(p.horizonEnabled&&Math.abs(delta)>1e-10){let low=Math.min(az,az+delta),high=Math.max(az,az+delta);
         for(let turn=Math.floor(low/360);turn<=Math.floor(high/360);++turn){let shift=turn*360;
            for(let j=ablHorizonIndex(points,low-shift);j<points.length&&points[j][0]+shift<high;++j){let f=(points[j][0]+shift-az)/delta;if(f>1e-9&&f<1-1e-9)breaks.push(f);}
         }
      }
      breaks.sort((a,b)=>a-b);
      if(p.horizonEnabled){
         // Each interval is linear after inserting the horizon vertices.
         // Its crossing of the minimum altitude is a corner of the plotted
         // maximum; joining only the endpoints would overstate the limit.
         let crossings=[];
         for(let j=1;j<breaks.length;++j){let a=breaks[j-1],b=breaks[j],ha=ablHorizonAltitude(points,az+a*delta),hb=ablHorizonAltitude(points,az+b*delta);
            if(hb!==ha){let f=(p.minAltitude-ha)/(hb-ha);if(f>0&&f<1)crossings.push(a+f*(b-a));}
         }
         breaks.push(...crossings);breaks.sort((a,b)=>a-b);
      }
      // The next segment supplies this endpoint, except at the end of the night.
      if(i<night.times.length-2)breaks.pop();
      for(let f of breaks){const at=v=>v[i]+f*(v[i+1]-v[i]);let altitude=at(altitudes),horizon=p.horizonEnabled?ablHorizonAltitude(points,az+f*delta):0;
         times.push(night.times[i]+f*night.step);limits.push(Math.max(p.minAltitude,horizon));
         series[0].push(altitude-p.minAltitude);series[1].push(at(night.darkness));series[2].push(at(night.moonAltitudes));series[3].push(at(separations)-moonLimit);series[4].push(p.horizonEnabled?altitude-horizon:altitude-p.minAltitude);
      }
   }
   return {times,series,limits};
}

// Export a completed snapshot in the visible ranking. UTC instants accompany
// local timestamps in CSV so midnight and fixed-offset interpretation are clear.
function ablPlanningTimestamp(ms,period){
   let local=ablPlanningLocalISO(ms,period).slice(0,16),offset=ablPlanningOffset(period.offset).slice(3).replace('−','-');return local+offset;
}
function ablPlanningCSV(night,rows){
   let p=night.preferences,period=night.period;
   const cell=value=>{if(typeof value==='number')return Number.isFinite(value)?String(value):'';
      let s=String(value??'');if(/^[\s\x00-\x1f]*[=+@-]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
   let lines=[['Object','Display name','RA J2000 deg','Dec J2000 deg','Night','Site','Latitude deg N','Longitude deg E','Height m','UTC offset hours','Minimum altitude deg','Sun limit deg','Moon separation deg','Horizon enabled','Horizon source','Peak altitude deg','Peak local','Above minimum hours','Clear horizon hours','Dark hours','Usable hours','Best start local','Best end local','All usable windows local','All usable windows UTC','Moon minimum deg','Status','Target band','Minimum usable minutes'].map(cell).join(',')];
   for(let r of rows){let c=ABL.position(r.record.object);lines.push([r.record.designation,r.record.name,c.ra,c.dec,period.date,p.siteName,p.latitude,p.longitude,p.height,p.utcOffset,p.minAltitude,p.sunAltitude,r.moonLimit,p.horizonEnabled?'yes':'no',p.horizonSource,r.peak?.value??'',r.peak?ablPlanningTimestamp(r.peak.time,period):'',r.missing?'':r.above/3600000,r.missing?'':r.clear/3600000,r.missing?'':r.dark/3600000,r.missing?'':r.usable/3600000,r.best?ablPlanningTimestamp(r.best[0],period):'',r.best?ablPlanningTimestamp(r.best[1],period):'',r.windows.map(w=>w.map(t=>ablPlanningTimestamp(t,period)).join(' / ')).join('; '),r.windows.map(w=>w.map(t=>new Date(Math.round(t/60000)*60000).toISOString()).join(' / ')).join('; '),r.moonMinimum??'',r.status,ABL.BAND_LABELS[r.band],night.minimumUsableMinutes??ABL_DEFAULT_USABLE_MINUTES].map(cell).join(','));}
   return '\uFEFF'+lines.join('\r\n')+'\r\n';
}
// Treat imported names and notes as text, even when they contain table
// delimiters, links, images, HTML or Markdown block markers.
function ablMarkdownText(value){
   return String(value??'').replace(/[\x00-\x1f\u2028\u2029]+/g,' ').trim()
      .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
      .replace(/[\\\x60*_[\]|~$]/g,'\\$&').replace(/^(#|=|[-+](?=[\s-]|$))/,'\\$1').replace(/^(\d+)([.)])(?=\s|$)/,'$1\\$2');
}
function ablMarkdownRow(cells){return '| '+cells.map(ablMarkdownText).join(' | ')+' |';}
function ablMarkdownTable(lines,columns){
   lines.push('',ablMarkdownRow(columns),'| '+columns.map(()=>'---').join(' | ')+' |');
}
function ablMarkdownNotes(lines,heading,value){
   if(!value?.trim())return;
   lines.push('','**'+heading+'**','');
   const text=value.trim().split(/\r\n?|\n/);
   text.forEach((s,i)=>lines.push(s.trim()?'> '+ablMarkdownText(s)+(text[i+1]?.trim()?'  ':''):'>'));
}
// Standard block quotes and task markers stay readable even in viewers
// without PixInsight's Markdown extensions. Alert text is generated here,
// never interpreted from an imported target name or user comment.
function ablReportAlert(lines,kind,text){
   lines.push('','> [!'+kind+']','> '+text);
}
// Resolve the imaging limits, filter order and flip once per target. Both
// report writers use the same run for all tables, alerts and plot stripes.
function ablReportSequence(night,result,options){
   const {period}=night;
   const {imaging,site,roundFor,requested}=options;
   const alerts=[];
   if(!result.windows.length){
      alerts.push(['WARNING',result.missing?'Missing coordinates. Set RA and Dec to calculate visibility.':
         result.status+'. No imaging sequence is available for this night.']);
      return {alerts};
   }
   if(!ablHasUsableTime(result,night.minimumUsableMinutes??ABL_DEFAULT_USABLE_MINUTES))
      alerts.push(['NOTE','Usable time is below the configured minimum. Check this shorter plan before imaging.']);
   // A valid shared range can miss this particular target.
   const session=ablClipSession(result,requested,true);
   if(!session){
      alerts.push(['WARNING','No usable time in this range. Adjust the imaging times or reset them to use the full night.']);
      return {alerts};
   }
   const {mode,filters}=roundFor(result);
   const run=ablScheduleRoundSet(session,night,result,site,imaging,mode,filters);
   const {plan,cut,efficiency,pauses,waits}=run;
   const stamp=t=>ablSequenceLocal(t,period).join(' ');
   if(session.clipped)alerts.push(['NOTE','The requested times extend outside the usable windows. Only the overlap is scheduled.']);
   if(!cut&&plan.overrun)alerts.push(['WARNING',ablSequenceDuration(plan.overrun/efficiency)+
      ' past the usable window. Enable Cut final round to finish within the window.','Overrun']);
   for(const [a,b] of pauses){
      const wait=waits.find(([,end])=>end===a);
      alerts.push(['IMPORTANT','· '+stamp(a)+' – '+stamp(b)+' local.'+
         (wait?' Hold new exposures from '+stamp(wait[0])+'.':'')+' Check framing and guiding before resuming.','Meridian flip']);
   }
   if(!plan.seconds)alerts.push(['WARNING','No balanced group of whole exposures fits in the available time.']);
   return {session,mode,run,alerts};
}
function ablMarkdownSequence(lines,tables,night,result,options){
   const {period}=night;
   const {session,mode,run,alerts}=ablReportSequence(night,result,options);
   const notices=()=>{
      for(const [kind,text,title] of alerts)
         ablReportAlert(lines,kind,(title?'**'+title+'** ':'')+ablMarkdownText(text));
   };
   if(!run){notices();return null;}
   const {ordered,plan,finish,localClock,pauses,waits,flipTime,reserved,budget}=run;
   const duration=ablSequenceDuration,stamp=t=>ablSequenceLocal(t,period).join(' ');
   const narrow=mode.startsWith('H')?' (H = Hα, '+(mode.includes('S')?'S = S II, ':'')+'O = O III)':'';
   lines.push('','### Imaging sequence · '+mode+narrow,'',
      '- **Integration** '+duration(plan.seconds)+' · Exposure budget '+duration(budget/1000)+
         ' · '+(session.custom?'Usable in range ':'Usable ')+duration(session.usable/1000),
      '- **Operation time** '+ablOverheadMinutes(reserved)+(flipTime?' including '+ablOverheadMinutes(flipTime)+' for the flip':''));
   if(session.custom)lines.push('- **Imaging windows** '+session.windows.map(([a,b])=>stamp(a)+' – '+stamp(b)).join(' · '));
   if(plan.adjusted)lines.push('- Filter ratios adjusted for available darkness.');
   if(plan.reordered)lines.push('- Twilight priority applied. Rounds are grouped by integration time.');
   notices();
   if(plan.seconds){
      ablMarkdownTable(tables,['Done','Filter','Exposure (s)','Frames/round','Total frames','Integration','Rounds']);
      ordered.forEach((f,i)=>{
         const count=plan.totals[i];
         // Only our own markers are markup. User-provided table cells stay escaped.
         tables.push('| '+(count?'[ ]':'—')+' '+ablMarkdownRow([f.name,f.seconds,f.frames,count,duration(count*f.seconds),ablFilterRounds(count,f.frames)]));
      });
   }
   if(plan.seconds||pauses.length){
      ablMarkdownTable(tables,['Round','Start (local)','End (local)','Filter sequence and notes']);
      ablVisitRoundRows(plan,ordered,period,finish,localClock,pauses,waits,(number,start,end,notes)=>{
         tables.push(ablMarkdownRow([number,stamp(start),stamp(end),notes]));
      });
   }
   return ablPlotSchedule(run);
}

// Each target is an alternative for this night. Use the already ranked
// windows and read current metadata separately, since changing a comment
// or imaging date does not invalidate the visibility calculation.
function ablReportContext(night,options){
   const {period,preferences:p}=night,{site=p,from='',to='',imaging=ablImagingPreferences()}=options;
   // Validate once, even when no exported target has a usable interval.
   const requested=ablSessionRange(period,from,to);
   const roundFor=options.roundFor??(r=>{
      const mode=ablTargetMode(r);
      return {mode,filters:ablPrepareRound(ablFilterInputs(mode,{}),imaging[mode],true,false)};
   });
   const duration=ms=>ablSequenceDuration(ms/1000);
   const range=pair=>ablPlanningRange(pair,period,true);
   const heading=r=>ABL.objectHeading(r.record.designation,r.record.name);
   const moonLimit=band=>{const limit=ablPlanningMoonLimit(p,band);return limit?'≥ '+limit+'°':'off';};
   const moon=p.broadbandMoonSeparation==null&&p.narrowbandMoonSeparation==null?moonLimit('unclassified'):
      'broadband '+moonLimit('broadband')+' · narrowband '+moonLimit('narrowband')+' · unclassified '+moonLimit('unclassified');
   return {period,p,site,from,to,imaging,requested,roundFor,duration,range,heading,moon};
}
const ABL_NIGHT_CHECKLIST=[
   'Verify the site, local UTC offset and weather forecast.',
   'Check the camera temperature, focus and guiding.',
   'Confirm the filter order and exposure times before starting.',
   'Review and back up the subframes after imaging.'
];
function ablPlanningMarkdown(night,rows,scope='All results',options={}){
   const context=ablReportContext(night,options);
   const {period,p,site,from,to,imaging,duration,range,heading,moon}=context;
   const md=ablMarkdownText;
   const lines=['# Observing report · '+period.date,'',
      '**'+md(p.siteName)+'** · '+Math.abs(p.latitude).toFixed(5)+'° '+(p.latitude<0?'S':'N')+', '+
         Math.abs(p.longitude).toFixed(5)+'° '+(p.longitude<0?'W':'E')+' · '+p.height+' m  ',
      ablPlanningTimeContext(period)+' · '+period.date+' – '+ablPlanningDateTime(period.end,period).slice(0,10),'',
      '- **Darkness** '+(night.darkIntervals.map(range).join(' · ')||'None')+' (Sun ≤ '+p.sunAltitude+'°)',
      '- **Altitude** ≥ '+p.minAltitude+'° · Custom horizon '+(p.horizonEnabled?md(p.horizonSource||'enabled'):'off'),
      '- **Moon separation when up** '+moon,
      '- **Minimum usable time** '+ablMinimumTimeText(night.minimumUsableMinutes??ABL_DEFAULT_USABLE_MINUTES),
      '- **Meridian flip** '+(site.flipEnabled?site.flipDurationMinutes+' min at upper transit':'off')+
         ' · Imaging operations '+imaging.overhead+'%'];
   if(from||to)lines.push('- **Requested imaging time** '+md(from||'Auto')+' – '+md(to||'Auto')+' (local)');
   lines.push('','## Night checklist','',...ABL_NIGHT_CHECKLIST.map(s=>'- [ ] '+s));
   lines.push('','## Ranked targets · '+md(scope)+' ('+rows.length+')','',
      (rows.length>1?'Each sequence is an independent plan for the same night. ':'')+
      'Durations use h:mm:ss. Times are approximate and use the fixed site offset. A vertical bar in a sequence marks a gap.');
   ablMarkdownTable(lines,['Object','Band','Usable','Best window (local)','Status']);
   for(const r of rows)lines.push(ablMarkdownRow([heading(r),ABL.BAND_LABELS[r.band],r.missing?'—':duration(r.usable),
      r.best?range(r.best):'—',r.status]));

   let simbad=false;
   for(const [index,r] of rows.entries()){
      const rec=r.record,m=rec.object[ABL.EXT]||{},pos=ABL.position(rec.object);
      lines.push('','## '+(index+1)+'. '+md(heading(r)),'',
         [rec.objectType,rec.constellation,rec.imaged?'Imaged '+(rec.imagedOn||''):'Not imaged'].filter(Boolean).map(md).join(' · '),'');
      if(!r.missing)lines.push('- **J2000** RA '+ABL.formatRA(pos.ra)+' · Dec '+ABL.formatDec(pos.dec));
      if(rec.size||Number.isFinite(rec.positionAngleDeg))lines.push('- **Apparent size** '+md(rec.sizeText)+
         (Number.isFinite(rec.positionAngleDeg)?' · PA '+rec.positionAngleDeg+'°':''));
      if(rec.filters)lines.push('- **Suggested filters** '+md(rec.filters));
      if(m.catalogSource||m.catalogMainId)lines.push('- **Catalog** '+[m.catalogMainId,m.catalogSource].filter(Boolean).map(md).join(' · '));
      if(m.catalogProvider==='simbad'||/SIMBAD/i.test(m.catalogSource||''))simbad=true;
      lines.push('- **'+md(r.status)+'** · '+ablTargetMoonLimitText(r)+
         (Number.isFinite(r.moonMinimum)?' · Closest Moon separation '+r.moonMinimum.toFixed(1)+'°':''));
      if(!r.missing){
         if(r.peak)lines.push('- **Peak in darkness** '+r.peak.value.toFixed(1)+'° at '+ablPlanningDateTime(r.peak.time,period));
         lines.push('- **Above minimum** '+duration(r.above)+' · Clear horizon '+duration(r.clear)+' · Dark time '+duration(r.dark),
            '- **Usable windows** '+(r.windows.map(range).join(' · ')||'None'));
      }
      if(rec.catalogSummary!==rec.objectType)ablMarkdownNotes(lines,'Catalog information',rec.catalogSummary);
      ablMarkdownNotes(lines,'Comments',rec.comments);
      // Render each graph from the same run as its frame counts and round
      // times. Never borrow the selected row's plot for another target.
      const sequence=[],tables=[];
      const schedule=ablMarkdownSequence(sequence,tables,night,r,context);
      const pictures=options.illustrate&&!r.missing?options.illustrate(r,index,schedule):{};
      // Put time-critical notices above the graph, and keep the chart
      // below the round table so it cannot separate times from exposures.
      for(const line of sequence)lines.push(line);
      if(pictures.plot)lines.push('',pictures.plot);
      for(const line of tables)lines.push(line);
      if(pictures.finder)lines.push('','### Finder chart','',pictures.finder);
   }
   lines.push('','---','','Generated by Astro Bucket List '+ABL_VERSION+' for PixInsight.');
   if(simbad)lines.push('','This report uses data from SIMBAD, operated at CDS, Strasbourg, France.');
   return lines.join('\n')+'\n';
}
function ablWritePlanPDF(night,rows,path,scope,options={}){
   // Native PDF rendering keeps the report inside PixInsight. A verified
   // temporary PDF is handed to the same replacement writer as chart exports.
   let temporary=File.uniqueFileName(File.systemTempDirectory,20,'AstroBucketList-plan-','.pdf');
   TGFileProtection.assertOutsideInstallation(temporary,'Temporary observing plan');
   if(File.exists(temporary)||File.directoryExists(temporary))throw Error('Temporary plan path is occupied.');
   try{
      let pdf=new PDF(temporary);pdf.pageSize=new Rect(0,0,210,297);pdf.landscape=true;pdf.margins=new Rect(0,0,0,0);pdf.resolution=72;pdf.title='Observing plan - '+night.period.date;pdf.creator='Astro Bucket List '+ABL_VERSION+' / PixInsight';
      const face=options.completeFonts&&options.liberation?'Liberation Sans':'DejaVu Sans';
      let g=new Graphics(pdf),body=new Font(face,9,'px'),bold=new Font(face,11,'px'),title=new Font(face,18,'px');bold.bold=true;title.bold=true;
      let y=0,page=0,p=night.preferences,width=297/25.4*72,left=36,right=width-36,bottom=210/25.4*72-45;
      const wrap=(text,font)=>{let lines=[],line='';for(let word of String(text).replace(/[\r\n\t]+/g,' ').split(' ')){
         if(font.width(line+(line?' ':'')+word)<=right-left){line+=(line?' ':'')+word;continue;}
         if(line){lines.push(line);line='';}for(let ch of word){if(font.width(line+ch)>right-left){lines.push(line);line='';}line+=ch;}
      }if(line)lines.push(line);return lines;};
      const newPage=()=>{
         if(page>=200)throw Error('The report exceeds 200 pages. Narrow the table filters or export CSV.');
         if(page)pdf.newPage();++page;g.pen=new Pen(0xff203344);g.font=title;g.drawText(left,42,'Observing plan');
         const count=rows.length===1?'1 target':rows.length+' targets';
         g.font=body;g.pen=new Pen(0xff465866);g.drawText(left,61,night.period.date+' / '+ablPlanningLocalISO(night.period.end,night.period).slice(0,10)+'  |  '+ablPlanningTimeContext(night.period)+'  |  '+count+'  |  '+scope);
         let site=p.siteName+'  |  '+p.latitude.toFixed(4)+'°, '+p.longitude.toFixed(4)+'°  |  '+p.height+' m',headerY=76;
         for(let line of wrap(site,body)){g.drawText(left,headerY,line);headerY+=15;}
         let limits='Altitude ≥ '+p.minAltitude+'°  |  Sun ≤ '+p.sunAltitude+'°  |  '+ablSiteMoonLimitText(p)+'  |  Minimum usable '+ablMinimumTimeText(night.minimumUsableMinutes??ABL_DEFAULT_USABLE_MINUTES)+'  |  Horizon '+(p.horizonEnabled?'enabled: '+(p.horizonSource||'Manual profile'):'off');
         for(let line of wrap(limits,body)){g.drawText(left,headerY,line);headerY+=15;}
         g.pen=new Pen(0xffaab9c4);g.drawLine(left,headerY-3,right,headerY-3);g.font=body;g.pen=new Pen(0xff52606b);
         g.drawText(left,bottom+25,'Local times; dates identify midnight crossings. Approximate windows. Check daylight saving offset.');g.drawText(right-52,bottom+25,'Page '+page);y=headerY+16;
      };
      const paragraph=(text,font,color=0xff203344)=>{for(let line of wrap(text,font)){if(y+15>bottom)newPage();g.font=font;g.pen=new Pen(color);g.drawText(left,y,line);y+=14;}};
      try{
         newPage();
         for(let r of rows){if(y+72>bottom)newPage();paragraph(ABL.objectHeading(r.record.designation,r.record.name),bold);
            let peak=r.peak?r.peak.value.toFixed(1)+'° at '+ablPlanningDateTime(r.peak.time,night.period):'not available';
            paragraph(r.status+'  |  '+ablTargetMoonLimitText(r)+'  |  Peak in darkness: '+peak+'  |  Usable: '+(r.missing?'unknown':ablPlanningHours(r.usable))+'  |  Dark: '+(r.missing?'unknown':ablPlanningHours(r.dark)),body);
            paragraph('Windows: '+(r.windows.length?r.windows.map(w=>ablPlanningRange(w,night.period,true)).join('; '):'none')+(r.moonMinimum===null?'':'  |  Minimum Moon separation: '+r.moonMinimum.toFixed(1)+'°'),body);
            g.pen=new Pen(0xffd6dfe5);g.drawLine(left,y+2,right,y+2);y+=22;
         }
      }finally{g.end();}
      const bytes=ablPDFBytes(temporary,options);
      TGFileProtection.writeFile(path,bytes,'Observing plan export');
   }finally{if(File.exists(temporary))try{TGFileProtection.removeFile(temporary,'Temporary observing plan');}catch(e){console.warningln('Temporary plan remains at '+temporary+': '+e);}}
}
function ablExportPlan(night,rows,path,scope='All results',options={}){
   if(!night||!rows.length)throw Error('Finish planning and select at least one result to export.');
   path=TGFileProtection.assertOutsideInstallation(path,'Observing plan export');
   let ext=File.extractExtension(path).toLowerCase();
   if(ext==='.csv')TGFileProtection.writeTextFile(path,ablPlanningCSV(night,rows),'Observing plan export');
   else if(ext==='.pdf')ablWritePlanPDF(night,rows,path,scope,options);
   else if(ext==='.html')ablExportPlanHTML(night,rows,path,scope,options);
   else if(ext==='.md'||ext==='.xpsm')ablExportReport(night,rows,path,scope,options,ext==='.xpsm');
   else throw Error('Choose a filename ending in .md, .html, .xpsm, .csv or .pdf.');
   return path;
}

function ablPlanningToday(offset){return new Date(Date.now()+offset*3600000).toISOString().slice(0,10);}
function ablPlanningOffset(offset){let minutes=Math.round(Math.abs(offset)*60);return 'UTC'+(offset<0?'−':'+')+String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');}
function ablPlanningPeriod(date,offset){
   if(!ABL.validDate(date))throw Error('Enter an observing date as YYYY-MM-DD.');
   // UTC parsing avoids the computer's timezone and Date's special handling
   // of years 0–99. The selected date denotes the evening, noon to next noon.
   let day=Date.parse(date+'T00:00:00Z'),start=day+(12-offset)*3600000;
   if(!Number.isFinite(start))throw Error('Invalid observing date.');
   return {date,offset,start,end:start+86400000,day};
}
// Clock and calendar labels use the observing site's fixed local offset,
// including minute rounding at midnight. UTC is never used as a display fallback.
function ablPlanningLocalISO(ms,period){return new Date(Math.round((ms+period.offset*3600000)/60000)*60000).toISOString();}
function ablPlanningTime(ms,period){return ablPlanningLocalISO(ms,period).slice(11,16);}
function ablPlanningDateTime(ms,period){return ablPlanningLocalISO(ms,period).slice(0,16).replace('T',' ');}
function ablPlanningTimeContext(period){return 'Local time ('+ablPlanningOffset(period.offset)+')';}

// Separate calendar labels from HH:mm ticks. The midnight divider remains at
// the selected site's midnight, including fractional offsets and year rollover.
function ablPlanningPlotRange(night,site){
   const {period,darkIntervals}=night;
   if(site.plotRange==='full'||!darkIntervals.length)return period;
   // Use the same interpolated solar crossings as the plan, clipped to the sampled day.
   return {start:Math.max(period.start,darkIntervals[0][0]-site.beforeDuskHours*3600000),
           end:Math.min(period.end,darkIntervals[darkIntervals.length-1][1]+site.afterDawnHours*3600000)};
}
const ABL_NIGHT_SHADING={darkness:0xff526f98,unusable:0xff51353f,usable:0xff214739,idle:0xff282f38};
// Dark fills leave the altitude curves visible. The brighter swatches
// and letters in the filter strip identify blocks without colour alone.
const ABL_FILTER_SHADE={
   R:[0xff652f39,0xfffa9095],G:[0xff1c503d,0xff74dca7],B:[0xff273f70,0xff8faeff],
   L:[0xff474f5b,0xffe1e6ef],S:[0xff614326,0xfff6b96c],
   H:[0xff682e46,0xfffb8ea6],O:[0xff16525b,0xff69dce5]
};
// Resolve a scheduled block without expanding repeated rotations. The
// search uses real clock time, including the operation allowance.
function ablFilterBlockAt(schedule,time){
   if(!schedule)return null;
   const {blocks,filters,localClock}=schedule;
   let lo=0,hi=blocks.length;
   while(lo<hi){
      const mid=(lo+hi)>>>1;
      if(localClock(blocks[mid].end)<=time)lo=mid+1;else hi=mid;
   }
   const b=blocks[lo];
   if(!b||time<localClock(b.start))return null;
   if(!b.repeat)return {filter:filters[b.filter],frames:b.frames,start:localClock(b.start),end:localClock(b.end)};
   const length=(b.end-b.start)/b.repeat;
   let k=Math.min(b.repeat-1,Math.floor((time-localClock(b.start))*schedule.efficiency/length));
   // Correct clock rounding at exact rotation boundaries.
   if(localClock(b.start+k*length)>time)--k;
   else if(localClock(b.start+(k+1)*length)<=time)++k;
   let start=b.start+k*length;
   for(let j=0;j<(b.order?.length??filters.length);++j){
      const filter=filters[b.order?b.order[j]:j],frames=filter.frames,end=start+frames*filter.seconds*1000;
      if(time<localClock(end))return {filter,frames,start:localClock(start),end:localClock(end)};
      start=end;
   }
   return null;
}
function ablDrawFilterBands(g,plot,schedule,scale){
   const {left,top,width,height,x,timeAt}=plot,right=left+width;
   g.pen=new Pen(0xffcbd3dc);g.drawText(scale(4),top-scale(10),'Filter');
   if(!schedule)return;
   for(const [a,b] of schedule.pauses||[]){
      const start=Math.max(left,x(a)),end=Math.min(right,x(b));
      if(end<=start)continue;
      g.fillRect(start,top,end,top+height,new Brush(0xff604322));
      g.fillRect(start,top-scale(19),end,top-scale(2),new Brush(0xffffb662));
      const w=g.font.width('Flip');
      if(end-start>w+scale(2)){
         g.pen=new Pen(0xff142031);g.drawText((start+end-w)/2,top-scale(6),'Flip');
      }
   }
   // Jump to the next block boundary, sampling at pixel centres. Work is
   // bounded by the plot width even for thousands of short rotations.
   for(let px=left;px<right;){
      const block=ablFilterBlockAt(schedule,timeAt(px+0.5));
      if(!block){++px;continue;}
      const stop=Math.min(right,Math.max(px+1,Math.ceil(x(block.end)-0.5)));
      const name=block.filter.name,[shade,accent]=ABL_FILTER_SHADE[name];
      g.fillRect(px,top,stop,top+height,new Brush(shade));
      g.fillRect(px,top-scale(19),stop,top-scale(2),new Brush(accent));
      const labelWidth=g.font.width(name);
      if(stop-px>=labelWidth+scale(2)){
         g.pen=new Pen(0xff142031);g.drawText((px+stop-labelWidth)/2,top-scale(6),name);
      }
      if(block.end>schedule.finish){
         const a=Math.max(px,Math.round(x(schedule.finish)));
         if(a<stop)g.fillRect(a,top-scale(3),stop,top,new Brush(0xffffae35));
      }
      px=stop;
   }
}
function ablDrawPlanningBands(g,plot,darkIntervals,windows,scale){
   const {left,top,width,height,range,x}=plot;
   const sky=top-(plot.filters?scale(19):0),stripTop=sky-scale(18),stripBottom=sky-scale(8);
   const fillIntervals=(intervals,y0,y1,color)=>{
      const brush=new Brush(color);
      for(const [start,end] of intervals){
         const a=Math.max(start,range.start),b=Math.min(end,range.end);
         if(a<b)g.fillRect(x(a),y0,x(b),y1,brush);
      }
   };
   g.pen=new Pen(0xffb2c5e1);g.drawText(scale(4),stripBottom,'Sky');
   g.fillRect(left,stripTop,left+width,stripBottom,new Brush(0xff30343c));
   fillIntervals(darkIntervals,stripTop,stripBottom,ABL_NIGHT_SHADING.darkness);
   // The sky strip stays visible across every target window. The altitude
   // plot distinguishes usable windows from the rest of the site's dark time.
   fillIntervals(darkIntervals,top,top+height,ABL_NIGHT_SHADING.unusable);
   fillIntervals(windows,top,top+height,plot.filters?ABL_NIGHT_SHADING.idle:ABL_NIGHT_SHADING.usable);
}
// Relative optical airmass for geometric altitude (A. T. Young, 1994,
// Applied Optics 33, 1108–1110). Never draw through the horizon.
function ablRelativeAirmass(altitude){
   if(!Number.isFinite(altitude)||altitude<=0)return null;
   const s=Math.sin(altitude*Math.PI/180);
   return Math.max(1,((1.002432*s+.148386)*s+.0096467)/(((s+.149864)*s+.0102963)*s+.000303978));
}

// Across an upper transit the east component of the unit direction changes
// from positive to negative. This also handles a northern transit across
// azimuth zero and avoids treating a twilight-limited peak as a transit.
function ablUpperTransits(night,curve){
   const times=[],rad=Math.PI/180;
   let previous;
   for(let i=0;i<night.times.length;++i){
      const east=Math.cos(curve.altitudes[i]*rad)*Math.sin(curve.azimuths[i]*rad);
      if(i&&previous>=0&&east<0){
         const fraction=previous/(previous-east);
         const t=night.times[i-1]+fraction*(night.times[i]-night.times[i-1]);
         if(ablPlanningAt(curve.altitudes,t,night)>0)times.push(t);
      }
      previous=east;
   }
   return times;
}

// Start the pause at the same upper transit shown on the altitude graph.
function ablMeridianFlips(result,site){
   if(!site.flipEnabled)return [];
   return result.transits.map(t=>[t,t+site.flipDurationMinutes*60000]);
}

// Altitude follows the table's best window. Altitude + filters follows the
// actual exposure blocks, after time limits, operation time and rounding.
function ablGraphEvents(night,result,site,range,filters,schedule,now){
   const events=[];
   const add=(name,time,color,exact=false)=>{
      if(!Number.isFinite(time)||time<range.start||time>range.end)return;
      const clock=exact?ablSequenceLocal(time,night.period)[1]:ablPlanningTime(time,night.period);
      events.push({name,time,color,caption:name+' '+clock});
   };
   const startColor=0xff77e4ba,endColor=0xffff9a99;
   if(filters){
      const blocks=schedule?.blocks;
      if(blocks?.length){
         add('Start',schedule.localClock(blocks[0].start),startColor,true);
         add('End',schedule.localClock(blocks[blocks.length-1].end),endColor,true);
      }
   }else if(result.best){
      add('Best start',result.best[0],startColor);
      add('Best end',result.best[1],endColor);
   }
   for(const transit of result.transits)
      add(site.flipEnabled?'Transit / flip est.':'Transit',transit,0xffc7adff,site.flipEnabled);
   add('Now',now,0xff67e8f9);
   return events.sort((a,b)=>a.time-b.time);
}

// Measure the legend at the current UI scale. Wrapping changes the plot's
// origin, so painting and cursor hit testing use the same layout.
function ablGraphLegend(night,filters,schedule,airmass,events,font,left,right,scale,record){
   const items=[],lineHeight=Math.max(scale(18),font.height+scale(4)),gap=scale(14);
   let x=left,y=lineHeight;
   const newLine=()=>{x=left;y+=lineHeight;};
   const add=(text,color,kind='curve',fill=null)=>{
      const width=scale(18)+font.width(text);
      if(x>left&&x+width>right)newLine();
      items.push({x,y,text,color,kind,fill});x+=width+gap;
   };
   // Keep the catalog identifier visible when the row scrolls off screen.
   let target=record?ABL.objectHeading(record.designation,record.name):'Target';
   const maxWidth=Math.min(scale(320),(right-left)*.4);
   if(font.width(target)>maxWidth){
      const chars=Array.from(target);
      let lo=0,hi=chars.length;
      while(lo<hi){
         const mid=Math.ceil((lo+hi)/2);
         if(font.width(chars.slice(0,mid).join('')+'…')<=maxWidth)lo=mid;else hi=mid-1;
      }
      target=chars.slice(0,lo).join('')+'…';
   }
   add(target,0xff72c8ff);add('Moon',0xffe8c465);add('Sun',filters?0xffe5b197:0xffc9a58b);
   if(night.preferences.horizonEnabled)add('Horizon/min',0xffe6a861);
   if(airmass)add('Airmass (right)',0xffeda2e3,'airmass');
   // Keep related swatches together when the graph is narrow.
   const areas=[['Darkness (Sun ≤ '+night.preferences.sunAltitude+'°)',0xffb2c5e1,ABL_NIGHT_SHADING.darkness],
                ['Unusable',0xffe2a8b9,ABL_NIGHT_SHADING.unusable]];
   if(filters){
      areas.push(['Unscheduled',0xffcbd3dc,ABL_NIGHT_SHADING.idle]);
      if(schedule?.pauses?.length)areas.push(['Flip',0xffffb662,0xff604322]);
      for(let f of schedule?.filters||[]){
         const [shade,accent]=ABL_FILTER_SHADE[f.name];areas.push([f.name,accent,shade]);
      }
   }else areas.push(['Usable',0xff8ed4a2,ABL_NIGHT_SHADING.usable]);
   if(x+areas.reduce((w,[text])=>w+scale(18)+font.width(text)+gap,-gap)>right)newLine();
   for(const [text,accent,shade] of areas)add(text,accent,'area',shade);
   if(events.length){
      newLine();
      for(let event of events)add(event.caption,event.color,'event');
   }
   return {items,bottom:y+scale(5)};
}
function ablDrawGraphLegend(g,legend,scale){
   for(let {x,y,text,color,kind,fill} of legend.items){
      if(kind==='area'){
         g.fillRect(x,y-scale(10),x+scale(12),y,new Brush(color));
         g.fillRect(x+scale(1),y-scale(9),x+scale(11),y-scale(1),new Brush(fill));
      }else if(kind==='event'){
         g.fillRect(x+scale(5),y-scale(11),x+scale(8),y+scale(1),new Brush(color));
      }else{
         g.pen=new Pen(color,scale(2),kind==='airmass'?PenStyle.Dash:PenStyle.Solid);
         g.drawLine(x,y-scale(4),x+scale(13),y-scale(4));
      }
      g.pen=new Pen(color);g.drawText(x+scale(18),y,text);
   }
}

function ablDrawPlanningTimeAxis(g,period,plot,scale,range=period){
   let left=plot.left,right=left+plot.width,bottom=plot.top+plot.height;
   const duration=range.end-range.start,x=time=>left+(time-range.start)/duration*plot.width;
   let midnight=period.day+86400000-period.offset*3600000,mid=x(midnight);
   const crosses=range.start<midnight&&midnight<=range.end;
   if(crosses){g.pen=new Pen(0xff71829b,scale(1),PenStyle.Dash);g.drawLine(mid,plot.top,mid,bottom+scale(5));}
   g.pen=new Pen(0xffaebaca,scale(1));
   // Align ticks to the site's clock. Pick the label interval from the actual
   // font and available width, keeping hour marks even when labels need more room.
   const gap=scale(6),labelSpace=g.font.width('00:00')+gap;
   const intervals=duration>=6*3600000?[60,120,180,240,360,720]:[1,5,10,15,30,60,120,180];
   const labelStep=(intervals.find(m=>m*60000/duration*plot.width>=labelSpace)||intervals[intervals.length-1])*60000;
   const tickStep=Math.min(labelStep,3600000),first=midnight+Math.ceil((range.start-midnight)/tickStep)*tickStep;
   const labelLeft=(time,width)=>Math.max(left,Math.min(right-width,x(time)-width/2));
   const midnightLeft=labelLeft(midnight,g.font.width('00:00'));
   let previousRight=-Infinity;
   for(let time=Math.min(first,range.end);time<=range.end;time+=tickStep){
      g.drawLine(x(time),bottom,x(time),bottom+scale(4));
      if((time-midnight)%labelStep!==0&&first<=range.end)continue;
      const label=ablPlanningTime(time,period),width=g.font.width(label),start=labelLeft(time,width);
      if(start<previousRight+gap||(crosses&&time<midnight&&start+width+gap>midnightLeft))continue;
      g.drawText(start,bottom+scale(18),label);previousRight=start+width;
   }
   let date=new Date(range.start+period.offset*3600000).toISOString().slice(0,10),nextDate=ablPlanningLocalISO(midnight,period).slice(0,10),context=ablPlanningTimeContext(period);
   g.pen=new Pen(0xffcbd3dc);g.drawText(left,bottom+scale(38),date);
   if(crosses){
      const lo=left+g.font.width(date)+scale(8),hi=right-g.font.width(context)-g.font.width(nextDate)-scale(8);
      g.drawText(Math.max(lo,Math.min(hi,mid-g.font.width(nextDate)/2)),bottom+scale(38),nextDate);
   }
   g.pen=new Pen(0xffaebaca);g.drawText(right-g.font.width(context),bottom+scale(38),context);
}
// Screen plots and exported snapshots share time bounds, filter stripes,
// transit markers and legend layout. Only the live plot has a clock and cursor.
const ABL_PLOT_MIN=-30,ABL_PLOT_MAX=90;
function ablNightFrame(night,result,site,filters,schedule,canvas,font,scale,now){
   const airmass=site.showAirmass,left=scale(48);
   const width=Math.max(1,canvas.width-left-scale(airmass?43:16));
   const range=ablPlanningPlotRange(night,site),duration=range.end-range.start;
   const events=ablGraphEvents(night,result,site,range,filters,schedule,now);
   const legend=ablGraphLegend(night,filters,schedule,airmass,events,font,left,left+width,scale,result?.record);
   const top=legend.bottom+scale(filters?39:20),height=Math.max(1,canvas.height-top-scale(50));
   return {left,top,width,height,range,filters,airmass,events,legend,x:t=>left+(t-range.start)/duration*width,
      airY:value=>top+(5-value)*height/4,
      y:alt=>top+(ABL_PLOT_MAX-alt)/(ABL_PLOT_MAX-ABL_PLOT_MIN)*height,
      timeAt:px=>range.start+Math.max(0,Math.min(1,(px-left)/width))*duration};
}
function ablDrawNightPlot(g,night,r,plot,schedule,scale,cursorTime=null,cursorHeld=false){
   const {left,top,width,height,range,x,y}=plot;
   ablDrawPlanningBands(g,plot,night.darkIntervals,r.windows,scale);
   if(plot.filters)ablDrawFilterBands(g,plot,schedule,scale);
   for(let altitude=ABL_PLOT_MIN;altitude<=ABL_PLOT_MAX;altitude+=30){
      g.pen=new Pen(0xff405063,scale(1));g.drawLine(left,y(altitude),left+width,y(altitude));
      g.pen=new Pen(0xffaebaca);g.drawText(scale(4),y(altitude)+scale(4),altitude+'°');
   }
   ablDrawPlanningTimeAxis(g,night.period,plot,scale,range);
   const limitY=y(night.preferences.minAltitude),dash=scale(6),step=scale(12);
   g.pen=new Pen(0xff83b58d,scale(1));
   for(let px=left;px<left+width;px+=step)g.drawLine(px,limitY,Math.min(left+width,px+dash),limitY);
   g.pushState();
   g.clipRect=new Rect(left,top,left+width+1,top+height+1);
   g.clipping=true;g.antialiasing=true;
   for(const event of plot.events){
      const px=x(event.time);
      g.pen=new Pen(event.color,scale(1),event.name==='Now'?PenStyle.Solid:PenStyle.Dash);
      g.drawLine(px,top,px,top+height);
      g.fillRect(px-scale(3),top,px+scale(3),top+scale(4),new Brush(event.color));
   }
   const drawCurve=(times,values,color)=>{
      g.pen=new Pen(color,scale(2));
      for(let i=1;i<times.length;++i){
         const t0=times[i-1],t1=times[i];
         if(t1<=range.start)continue;
         if(t0>=range.end)break;
         if(t1<=t0)continue;
         const a=Math.max(t0,range.start),b=Math.min(t1,range.end);
         const slope=(values[i]-values[i-1])/(t1-t0);
         g.drawLine(x(a),y(values[i-1]+(a-t0)*slope),x(b),y(values[i-1]+(b-t0)*slope));
      }
   };
   if(night.preferences.horizonEnabled)drawCurve(r.curve.horizonTimes,r.curve.horizonLimits,0xffe6a861);
   const sunColor=plot.filters?0xffe5b197:0xffc9a58b;
   drawCurve(night.times,night.sunAltitudes,sunColor);
   drawCurve(night.times,night.moonAltitudes,0xffe8c465);
   drawCurve(night.times,r.curve.altitudes,0xff72c8ff);
   if(plot.airmass){
      // Clip the curve at 5 instead of drawing a flat line along the
      // edge. The time cursor still reports the full calculated value.
      g.pen=new Pen(0xffeda2e3,scale(2),PenStyle.Dash);
      let points=[];
      const flush=()=>{if(points.length>1)g.drawPolyline(points);points=[];};
      for(let i=0;i<night.times.length;++i){
         const mass=r.airmass[i];
         if(mass===null){flush();continue;}
         points.push(new Point(x(night.times[i]),plot.airY(mass)));
      }
      flush();
   }
   if(cursorTime!==null){
      const t=cursorTime,px=x(t),py=y(ablPlanningAt(r.curve.altitudes,t,night));
      const color=cursorHeld?0xffffda82:0xfff3f6fa,radius=scale(4);
      g.pen=new Pen(color,scale(1));g.drawLine(px,top,px,top+height);
      g.fillEllipse(px-radius,py-radius,px+radius,py+radius,new Brush(color));
      const label=ablSequenceLocal(t,night.period)[1],pad=scale(5),w=g.font.width(label)+pad*2;
      const tx=px+w+pad<left+width?px+pad:px-w-pad;
      const ty=py<top+height/2?top+height-g.font.height-pad*2:top+pad;
      g.fillRect(tx,ty,tx+w,ty+g.font.height+pad,new Brush(0xef111820));
      g.drawText(tx+pad,ty+g.font.ascent+pad/2,label);
   }
   g.popState();
   if(plot.airmass){
      g.pen=new Pen(0xffeda2e3,scale(1));
      for(let mass=1;mass<=5;++mass){
         const py=plot.airY(mass),right=left+width;
         g.drawLine(right,py,right+scale(4),py);g.drawText(right+scale(7),py+scale(4),String(mass));
      }
   }
   ablDrawGraphLegend(g,plot.legend,scale);
}

function ablPlanningHours(ms){return ms>0&&ms<360000?' <0.1 h':(ms/3600000).toFixed(1)+' h';}
// Eligibility uses the full unrounded nightly total, including disjoint windows.
function ablHasUsableTime(result,minutes){return result.usable>0&&result.usable>=minutes*60000;}
function ablMinimumTimeText(minutes){return minutes>0&&minutes%60===0?minutes/60+' h':minutes+' min';}
function ablPositiveTimeStatus(result,minutes){return ablHasUsableTime(result,minutes)?'Available':'Under '+ablMinimumTimeText(minutes)+' usable';}
function ablPlanningDuration(intervals){return intervals.reduce((sum,r)=>sum+r[1]-r[0],0);}
function ablPlanningRange(range,period,dated=false){
   if(!dated)return ablPlanningTime(range[0],period)+'–'+ablPlanningTime(range[1],period);
   let start=ablPlanningDateTime(range[0],period),end=ablPlanningDateTime(range[1],period);
   return start+(start.slice(0,10)===end.slice(0,10)?'–'+end.slice(11):' – '+end);
}

// Locate crossings of each sampled constraint, then test the resulting
// subintervals. Splitting every crossing preserves the Moon-below-horizon OR
// separation rule and disjoint windows that a single Boolean sample would lose.
function ablVisitPlanningIntervals(times,series,visit){
   const breaks=[],sample=new Array(series.length);
   for(let i=0;i<times.length-1;++i){
      breaks.length=0;breaks.push(0,1);
      for(const values of series){let a=values[i],b=values[i+1];if(a*b<0)breaks.push(a/(a-b));}
      if(breaks.length>2)breaks.sort((a,b)=>a-b);
      for(let j=0;j<breaks.length-1;++j){let a=breaks[j],b=breaks[j+1];if(b-a<1e-12)continue;
         const middle=(a+b)/2,span=times[i+1]-times[i];
         for(let k=0;k<series.length;++k){const values=series[k];sample[k]=values[i]+middle*(values[i+1]-values[i]);}
         visit(sample,times[i]+a*span,times[i]+b*span);
      }
   }
}
function ablAppendPlanningInterval(intervals,start,end){
   const last=intervals[intervals.length-1];
   if(last&&Math.abs(last[1]-start)<1)last[1]=end;
   else intervals.push([start,end]);
}
function ablPlanningIntervals(times,series,accept){
   const result=[];
   ablVisitPlanningIntervals(times,series,(sample,start,end)=>{
      if(accept(sample))ablAppendPlanningInterval(result,start,end);
   });
   return result;
}
function ablPlanningAt(values,time,night){let index=Math.max(0,Math.min(values.length-1,(time-night.period.start)/night.step)),i=Math.floor(index),f=index-i;return i+1<values.length?values[i]+f*(values[i+1]-values[i]):values[i];}
function ablPlanningExtremum(values,intervals,night,maximum){
   let best=null;const consider=(time,value)=>{if(!best||(maximum?value>best.value:value<best.value))best={time,value};};
   for(let range of intervals){consider(range[0],ablPlanningAt(values,range[0],night));consider(range[1],ablPlanningAt(values,range[1],night));
      for(let i=Math.ceil((range[0]-night.period.start)/night.step);i<values.length&&night.times[i]<=range[1];++i)consider(night.times[i],values[i]);}
   return best;
}

// Native IAU reductions keep Sun, Moon and fixed J2000 collection targets in
// one apparent topocentric frame. Equinox-based ObserverPosition matches
// apparent(); equatorialToHorizontal() handles GAST and east-positive longitude.
// Geometric horizons are used: no weather-dependent atmospheric refraction.
function ablPlanningNight(date,preferences){
   let p=ablValidatePlanningPreferences(preferences);if(p.latitude===null)throw Error('Set latitude and longitude in Configuration → Observing.');
   let period=ablPlanningPeriod(date,p.utcOffset),ephemeris=EphemerisFile.fundamentalEphemerides;
   if(period.start<ephemeris.startTime.getTime()+86400000||period.end>ephemeris.endTime.getTime()-86400000)throw Error('This night is outside the installed fundamental ephemeris date range.');
   return {preferences:p,period,step:120000,count:721,ephemeris,
      observer:new ObserverPosition(p.longitude,p.latitude,p.height),sun:new EphemerisHandle(ephemeris,'Sn','SSB'),moon:new EphemerisHandle(ephemeris,'Mn','Ea'),
      minimumUsableMinutes:ABL_DEFAULT_USABLE_MINUTES,times:[],positions:[],sunAltitudes:[],moonAltitudes:[],moonCoordinates:[],darkness:[],darkIntervals:[]};
}
function ablPlanningPosition(time,observer){
   const position=new Position(new Date(time),'UTC');
   // Polar motion is negligible at the minute/degree resolution of planning.
   // Disabling this correction also avoids requiring a separate CIP database.
   position.polarMotionEnabled=false;position.observer=observer;
   return position;
}
function ablPlanningSample(night){
   const time=night.period.start+night.times.length*night.step,position=ablPlanningPosition(time,night.observer);
   let sun=position.apparent(night.sun).toSpherical2Pi(),moon=position.apparent(night.moon).toSpherical2Pi();
   let sunAltitude=Math.deg(position.equatorialToHorizontal(sun).y),moonAltitude=Math.deg(position.equatorialToHorizontal(moon).y);
   night.times.push(time);night.positions.push(position);night.sunAltitudes.push(sunAltitude);night.moonAltitudes.push(moonAltitude);
   // Every target uses the same topocentric Moon position at this instant.
   night.moonCoordinates.push({ra:moon[0],sinDec:Math.sin(moon[1]),cosDec:Math.cos(moon[1])});
   night.darkness.push(night.preferences.sunAltitude-sunAltitude);
   if(night.times.length===night.count)night.darkIntervals=ablPlanningIntervals(night.times,[night.darkness],v=>v[0]>=0);
}
// Null inherits the site's default. An explicit zero disables the Moon limit.
function ablPlanningMoonLimit(site,band){
   if(band==='broadband')return site.broadbandMoonSeparation??site.moonSeparation;
   if(band==='narrowband')return site.narrowbandMoonSeparation??site.moonSeparation;
   return site.moonSeparation;
}
function ablTargetMoonLimitText(result){
   const limit=result.moonLimit>0?result.moonLimit+'°':'off';
   return ABL.BAND_LABELS[result.band]+' · Moon limit '+limit;
}
function ablSiteMoonLimitText(site){
   if(site.broadbandMoonSeparation!=null||site.narrowbandMoonSeparation!=null)return 'Moon limits by target band';
   return site.moonSeparation?'Moon separation ≥ '+site.moonSeparation+'° when up':'Moon separation unrestricted';
}
function ablPlanningInput(record){
   return {...ABL.position(record.object),band:record.band??ABL.targetBand(record.object).value};
}
function ablPlanningTarget(night,record){
   return ablCalculateTarget(night,ablPlanningInput(record),record);
}
// Both the selected graph and the ranking use this same reduction. The
// worker receives coordinates and band only, never the collection record.
function ablCalculateTarget(night,coordinates,record){
   const p=night.preferences,band=coordinates.band;
   const moonLimit=ablPlanningMoonLimit(p,band);
   let result={record,band,moonLimit,missing:!Number.isFinite(coordinates.ra)||!Number.isFinite(coordinates.dec),above:0,clear:0,dark:0,usable:0,windows:[],peak:null,moonMinimum:null,moonUp:false};
   if(result.missing){result.status='Missing coordinates';return result;}
   let star=new StarPosition(coordinates.ra,coordinates.dec),altitudes=[],azimuths=[],separations=[],altitudeLimit=[];
   for(let i=0;i<night.positions.length;++i){let position=night.positions[i],s=position.apparent(star).toSpherical2Pi(),m=night.moonCoordinates[i];
      let horizontal=position.equatorialToHorizontal(s),altitude=Math.deg(horizontal.y),cosine=Math.sin(s[1])*m.sinDec+Math.cos(s[1])*m.cosDec*Math.cos(s[0]-m.ra);
      let separation=Math.deg(Math.acos(Math.max(-1,Math.min(1,cosine))));altitudes.push(altitude);separations.push(separation);altitudeLimit.push(altitude-p.minAltitude);azimuths.push(Math.deg(horizontal.x));
   }
   let above=ablPlanningIntervals(night.times,[altitudeLimit],v=>v[0]>=0),profile=ablPlanningHorizonSeries(night,azimuths,altitudes,separations,moonLimit);
   // The horizon, darkness and Moon rules share the same crossings. Classify
   // each subinterval once so every duration uses exactly the same boundaries.
   const clear=[],base=[],moonUp=[];
   ablVisitPlanningIntervals(profile.times,profile.series,(sample,start,end)=>{
      const [altitude,darkness,moonAltitude,separation,horizon]=sample;
      if(altitude<0||horizon<0)return;
      ablAppendPlanningInterval(clear,start,end);
      if(darkness<0)return;
      ablAppendPlanningInterval(base,start,end);
      if(moonAltitude>0)ablAppendPlanningInterval(moonUp,start,end);
      if(moonLimit&&(moonAltitude<=0||separation>=0))ablAppendPlanningInterval(result.windows,start,end);
   });
   if(!moonLimit)result.windows=base;
   result.above=ablPlanningDuration(above);result.clear=ablPlanningDuration(clear);result.dark=ablPlanningDuration(base);result.usable=ablPlanningDuration(result.windows);
   result.best=result.windows.reduce((best,range)=>!best||range[1]-range[0]>best[1]-best[0]?range:best,null);
   result.peak=ablPlanningExtremum(altitudes,night.darkIntervals,night,true);result.moonUp=moonUp.length>0;
   result.moonMinimum=ablPlanningExtremum(separations,moonUp,night,false)?.value??null;
   result.status=!night.darkIntervals.length?'No darkness':!result.above?'Below altitude limit':!result.clear?'Blocked by horizon':!result.dark?(p.horizonEnabled?'No dark horizon window':'No dark altitude window'):!result.usable?'Moon separation limit':ablPositiveTimeStatus(result,night.minimumUsableMinutes);
   // Curves are transient. The page retains only the selected row's curve,
   // not hundreds of samples for every collection object.
   result.curve={altitudes,separations,azimuths,horizonTimes:profile.times,horizonLimits:profile.limits};
   // Keep the few transit times when discarding the curve. A report can
   // then schedule any ranked target without recomputing its ephemeris.
   result.transits=ablUpperTransits(night,result.curve);
   return result;
}

// Starting a second set of native Position objects costs more than a short
// list. Keep the dialog thread free and cap the number of resident runtimes.
function ablPlanningWorkerCount(positioned,build=CoreApplication.versionBuild){
   if(positioned<160||build<1729||typeof Thread==='undefined')return 0;
   try{
      if(!Settings.readGlobal('Process/EnableParallelProcessing',DataType.Boolean)||
         !Settings.readGlobal('Process/EnableParallelModuleProcessing',DataType.Boolean))return 0;
      const available=Math.min(Thread.numberOfProcessors,Settings.readGlobal('Process/MaxProcessors',DataType.Int32));
      const count=Math.min(8,available-1,Math.floor(positioned/32));
      return count>=2?count:0;
   }catch(e){return 0;}
}

// Runs in a pooled V8 worker. Native ephemeris objects cannot be cloned.
// Retain just one site's time grid per worker. The horizon, Moon constraints
// and sampled sky always come from the current job, even on a cache hit.
function ablPlanningBatch({night,targets}){
   const {longitude,latitude,height}=night.preferences;
   const key=JSON.stringify([night.times[0],night.step,night.times.length,longitude,latitude,height]);
   let grid=globalThis.__ablPositionGrid;
   if(grid?.key!==key){
      grid={key,observer:new ObserverPosition(longitude,latitude,height),positions:[]};
      for(const time of night.times){
         if(Thread.current.isAborted)return;
         grid.positions.push(ablPlanningPosition(time,grid.observer));
      }
      globalThis.__ablPositionGrid=grid;
   }
   night.positions=grid.positions;
   const rows=[];
   for(const target of targets){
      if(Thread.current.isAborted)return;
      const result=ablCalculateTarget(night,target);
      delete result.curve;
      rows.push(result);
   }
   return rows;
}

// Thread compiles this function in an isolated runtime. Only script-owned
// functions form its source. All inputs travel separately as cloned data.
function ablPlanningWorkerSource(){
   const helpers=[ablPlanningPosition,ablPlanningMoonLimit,ablHorizonIndex,ablHorizonAltitude,
      ablPlanningHorizonSeries,ablVisitPlanningIntervals,ablAppendPlanningInterval,ablPlanningIntervals,
      ablPlanningDuration,ablPlanningAt,ablPlanningExtremum,ablUpperTransits,ablHasUsableTime,
      ablMinimumTimeText,ablPositiveTimeStatus,ablCalculateTarget,ablPlanningBatch];
   return '(function(data){\n'+helpers.map(f=>f.toString()).join('\n')+'\nreturn ablPlanningBatch(data);\n})';
}

class ABLPlanningWorkers {
   constructor(night,count){
      const {preferences,period,step,times,moonCoordinates,moonAltitudes,darkness,darkIntervals}=night;
      this.sky={preferences,period,step,times,moonCoordinates,moonAltitudes,darkness,darkIntervals};
      this.count=count;
      this.pending=[];
   }
   step(job,records,deadline){
      if(!this.source)this.source=ablPlanningWorkerSource();
      // Join in input order so equal ranking keys keep the original order.
      // The public cursor advances only over complete, validated batches.
      while(this.pending.length&&Date.now()<deadline){
         const {thread,first,end}=this.pending[0];
         if(thread.isActive||!thread.wait(0))break;
         this.pending.shift();
         if(thread.error)throw Error(thread.error);
         const rows=thread.result;
         if(first!==job.index||!Array.isArray(rows)||rows.length!==end-first||rows.some(r=>!r||!Array.isArray(r.windows)))
            throw Error('Incomplete observing results.');
         for(const row of rows){
            row.record=records[job.index++];
            job.results.push(row);
         }
      }
      // A blocking map would stall Stop and the progressive table. Keep at
      // most one small outstanding batch per worker between timer ticks.
      let first=this.pending.length?this.pending[this.pending.length-1].end:job.index;
      while(first<job.total&&this.pending.length<this.count&&Date.now()<deadline){
         const end=Math.min(first+16,job.total);
         const night={...this.sky,minimumUsableMinutes:job.night.minimumUsableMinutes};
         const targets=records.slice(first,end).map(ablPlanningInput);
         const thread=new Thread(this.source,{night,targets},{pooled:true});
         thread.start();
         this.pending.push({thread,first,end});
         first=end;
      }
   }
   stop(){
      // Request all cancellations before waiting. A worker checks the flag
      // between targets and while building its time grid.
      for(const {thread} of this.pending)thread.abort();
      for(const {thread} of this.pending)thread.wait();
      this.pending=[];
   }
}

const ABL_SEQUENCE_MODES=['RGBL','RGB','HSO','HO','HSOL','HOL'];
const ABL_EXPOSURES=[60,120,180,300,600];
function ablExposureChoices(text){
   const tokens=text.trim().split(/[,;\s]+/).filter(Boolean);
   if(!tokens.length||tokens.some(s=>!/^\d+$/.test(s)||Number(s)<1||Number(s)>86400))
      throw Error('Enter exposure times from 1 to 86400 whole seconds, separated by commas or spaces.');
   const values=Array.from(new Set(tokens.map(Number)));
   if(values.length>100)throw Error('Use at most 100 different exposure times.');
   return values;
}
function ablImagingPreferences(saved){
   const percent=saved?.overhead;
   const prefs={cut:saved?.cut!==false,twilight:saved?.twilight!==false,narrowTwilight:saved?.narrowTwilight!==false,
      overhead:Number.isFinite(percent)&&percent>=0&&percent<=99?Math.round(10*percent)/10:3,
      exposures:ABL_EXPOSURES.slice()};
   if(Array.isArray(saved?.exposures)&&saved.exposures.length&&saved.exposures.length<=100&&
      saved.exposures.every(n=>Number.isInteger(n)&&n>=1&&n<=86400))
      prefs.exposures=Array.from(new Set(saved.exposures));
   for(const mode of ABL_SEQUENCE_MODES){
      const row=saved?.[mode],weights=Array.from(mode,(f,i)=>{
         const n=row?.weights?.[i];
         return Number.isInteger(n)&&n>=1&&n<=999?n:(f==='L'?mode.length-1:1);
      });
      prefs[mode]={weights,start:Array.from(mode).includes(row?.start)?row.start:mode[0]};
   }
   return prefs;
}
function ablSequenceGCD(a,b){while(b)[a,b]=[b,a%b];return a;}
// The weights describe integration, independent of exposure length.
// Balance chooses a nearby exact colour ratio when practical. Linked
// editing always preserves the reference count and rounds other counts.
function ablBalancedFrames(filters,weights,balance){
   let count=filters[0].frames;
   if(balance){
      let step=1;
      for(let i=1;i<filters.length;++i){
         if(filters[i].name==='L')continue;
         const a=weights[i]*filters[0].seconds,b=weights[0]*filters[i].seconds;
         const multiple=b/ablSequenceGCD(a,b);
         step=step/ablSequenceGCD(step,multiple)*multiple;
         if(step>86400)break;
      }
      if(step<=86400)count=step*Math.max(1,Math.round(count/step));
   }
   return filters.map((f,i)=>Math.max(1,Math.ceil(count*filters[0].seconds*weights[i]/(weights[0]*f.seconds)-0.5)));
}
// Build the same round for an unvisited target as for a freshly opened
// sequence panel. Work on new objects so exporting never changes the controls.
function ablTargetMode(result,target){
   return target?.mode??(result.band==='narrowband'?'HSO':'RGBL');
}
function ablFilterInputs(mode,settings){
   return Array.from(mode,name=>({name,seconds:settings[name]?.seconds??('RGB'.includes(name)?'180':'300'),
      frames:settings[name]?.frames??(name==='L'?9:5)}));
}
function ablPrepareRound(inputs,prefs,linked,manualL,balance=false){
   const filters=inputs.map(f=>({...f,seconds:Number(linked&&f.name!=='L'?inputs[0].seconds:f.seconds)}));
   const invalid=filters.find(f=>!Number.isInteger(f.seconds)||f.seconds<1||f.seconds>86400);
   if(invalid)throw Error('Enter a whole exposure from 1 to 86400 seconds for '+invalid.name+'.');
   if(balance||linked){
      const counts=ablBalancedFrames(filters,prefs.weights,balance);
      filters.forEach((f,i)=>{if(f.name!=='L'||!manualL||balance)f.frames=counts[i];});
      if(filters.some(f=>f.frames>86400))throw Error('Balancing exceeds 86400 frames per filter. Reduce the reference count or change the exposures.');
   }
   return filters;
}
function ablPlotSchedule({plan,ordered,localClock,efficiency,finish,pauses,waits}){
   return plan.seconds||pauses.length?{blocks:plan.blocks,filters:ordered,localClock,efficiency,finish:localClock(finish),pauses,waits}:null;
}
function ablScheduleRoundSet(session,night,result,site,imaging,mode,filters){
   const offset=mode.indexOf(imaging[mode].start),ordered=filters.slice(offset).concat(filters.slice(0,offset));
   const optimize=mode.startsWith('H')?imaging.narrowTwilight:imaging.twilight;
   const cut=imaging.cut||!!session.custom;
   return {ordered,optimize,cut,...ablSessionSchedule(session,night,ordered,imaging.overhead,optimize,cut,ablMeridianFlips(result,site))};
}
function ablSequenceDuration(seconds){
   const t=Math.round(seconds),two=n=>String(n).padStart(2,'0');
   return Math.floor(t/3600)+':'+two(Math.floor(t/60)%60)+':'+two(t%60);
}
function ablSequenceLocal(time,period){
   return new Date(Math.round((time+period.offset*3600000)/1000)*1000).toISOString().slice(0,19).split('T');
}

// Offer quarter hours and the nearest whole second inside each usable
// boundary. List starts from dusk forward and ends from dawn backward.
function ablSessionTimeChoices(windows,period,end){
   const choices=new Set,step=15*60000;
   const add=t=>choices.add(ablSequenceLocal(t,period)[1].replace(/:00$/,''));
   for(const [a,b] of windows){
      const first=Math.ceil(a/1000)*1000,last=Math.floor(b/1000)*1000;
      if(!end&&first<b)add(first);
      for(let t=period.start+Math.ceil((a-period.start)/step)*step;t<=b;t+=step)
         if(end?t>a:t<b)add(t);
      if(end&&last>a)add(last);
   }
   const list=Array.from(choices);
   if(end)list.reverse();
   const bound=end?windows[windows.length-1]?.[1]:windows[0]?.[0];
   return [bound===undefined?'Auto':'Auto · '+ablSequenceLocal(bound,period)[1],...list];
}
function ablSessionTimeValue(combo){
   const text=combo.editText.trim();
   return text===combo.itemText(0)||/^auto$/i.test(text)?'':text;
}

// The evening's local noon is the origin, independent of the computer's
// time zone. An empty pair of clock fields uses each target's full windows.
function ablSessionRange(period,from,to){
   from=from.trim();to=to.trim();
   if(!from&&!to)return null;
   function clock(text,end){
      if(!text)return end?period.end:period.start;
      const m=/^(\d{1,2}):([0-5]\d)(?::([0-5]\d))?$/.exec(text);
      if(!m||Number(m[1])>23)throw Error('Enter the local '+(end?'end':'start')+' time as HH:MM or HH:MM:SS.');
      const seconds=((Number(m[1])+12)%24)*3600+Number(m[2])*60+Number(m[3]||0);
      return end&&!seconds?period.end:period.start+seconds*1000;
   }
   const start=clock(from,false),end=clock(to,true);
   if(end<=start)throw Error('End must follow start within the observing night (noon to noon).');
   return {start,end,from,to};
}
// Intersect each interval separately to preserve visibility gaps.
function ablClipSession(result,requested,allowEmpty=false){
   if(!requested)return result;
   const {start,end,from,to}=requested;
   const windows=result.windows.map(([a,b])=>[Math.max(a,start),Math.min(b,end)]).filter(([a,b])=>a<b);
   if(!windows.length){
      if(allowEmpty)return null;
      throw Error('No usable time in this range. Adjust the times or choose Reset times.');
   }
   const clipped=!!(from&&windows[0][0]>start||to&&windows[windows.length-1][1]<end);
   return {windows,usable:ablPlanningDuration(windows),custom:true,clipped};
}
function ablSessionWindows(result,period,from,to,allowEmpty=false){
   return ablClipSession(result,ablSessionRange(period,from,to),allowEmpty);
}

function ablOverheadMinutes(usable,percent=100){
   return (usable*percent/6000000).toFixed(2)+' min';
}

// Relative photon yield compared with L for the same integration.
// Use scheduled seconds in filter-set order, after any cutoff.
function ablPhotonYield(mode,integration){
   const total=integration.reduce((a,b)=>a+b,0);
   const lum=mode.includes('L')?integration[mode.indexOf('L')]:0;
   if(!total||mode.startsWith('H')&&!lum)return null;
   const weight=mode==='HOL'?0.5:0.3;
   return (lum+weight*(total-lum))/total;
}

// Remove only the part of a flip that overlaps usable imaging time. Count
// it against the operations allowance before spreading the remainder over
// frames. The site visibility windows and target ranking stay unchanged.
function ablSessionBudget(session,overhead,flips){
   const windows=[],pauses=[];
   for(const [a,b] of session.windows){
      let next=a;
      for(const [start,end] of flips){
         const lo=Math.max(next,start),hi=Math.min(b,end);
         if(lo>=hi)continue;
         if(next<lo)windows.push([next,lo]);
         pauses.push([lo,hi]);next=hi;
      }
      if(next<b)windows.push([next,b]);
   }
   const usable=ablPlanningDuration(session.windows),flipTime=ablPlanningDuration(pauses);
   const fraction=Math.round(overhead*10);
   const reserved=Math.max(flipTime,usable*fraction/1000);
   let rate=1000-fraction;
   if(flipTime>0)rate=reserved===flipTime?1000:1000*(usable-reserved)/(usable-flipTime);
   return {windows,pauses,flipTime,reserved,budget:usable-reserved,rate};
}

// Keep time limits, solar crossings and flip boundaries on the same axis.
// Only the remaining, unscheduled operations scale exposure durations.
function ablSessionSchedule(session,night,filters,overhead,optimize,cut,flips=[]){
   const {windows:open,pauses,flipTime,reserved,budget,rate}=ablSessionBudget(session,overhead,flips);
   const origin=night.period.start;
   const scaled=t=>origin+(t-origin)*rate/1000;
   const localClock=t=>origin+(t-origin)*1000/rate;
   const windows=open.map(([a,b])=>[scaled(a),scaled(b)]).filter(([a,b])=>a<b);
   const sessionEnd=session.windows.length?session.windows[session.windows.length-1][1]:origin;
   const finish=scaled(sessionEnd);
   // Both schedulers may extend only the original final window. If a flip
   // covers that window entirely, the previous window still ends at its
   // visibility limit, even when transit occurs later in the gap.
   const later=!cut&&open.length&&flips.find(([,end])=>end>=sessionEnd);
   const lastOpenEnd=open[open.length-1]?.[1];
   const tail=later?{stop:scaled(lastOpenEnd===sessionEnd?later[0]:lastOpenEnd),resume:scaled(later[1])}:null;
   let plan=ablImagingSequence(windows,filters,tail);
   if(cut)plan=ablCutSequence(plan,filters,windows);
   if(optimize&&windows.length){
      const flipStarts=new Set(flips.map(([start])=>scaled(start)));
      plan=ablOptimizeSequence(night,{windows,flipStarts},filters,plan,scaled,tail);
   }
   if(tail&&plan.blocks.length){
      const end=plan.blocks[plan.blocks.length-1].end;
      // Show the actual flip once if imaging resumes after it. Only its
      // in-window intersections counted toward the operations budget.
      if(end>tail.resume){
         while(pauses.length&&pauses[pauses.length-1][0]>=later[0])pauses.pop();
         pauses.push([later[0],later[1]]);
      }
      plan.overrun=Math.max(0,(end-finish)/1000);
   }
   // Report the actual idle interval before a flip separately from the
   // mount's pause. Never charge the wait as another imaging operation.
   const waits=[];
   for(const [start,end] of pauses){
      // A complete final round can continue beyond the last usable window
      // up to transit. Only that overrun can bridge a gap before a flip.
      const before=start>sessionEnd?open[open.length-1]:open.find(([,b])=>b===start);
      if(!before)continue;
      const resume=scaled(end),next=plan.blocks.findIndex(b=>b.start>=resume);
      if(next<0)continue;
      const from=next?Math.max(before[0],localClock(plan.blocks[next-1].end)):before[0];
      if(start-from>=1000)waits.push([from,start]);
   }
   return {plan,finish,localClock,efficiency:rate/1000,pauses,waits,flipTime,reserved,budget};
}

// Start rounds while usable time remains. Only the final window may be
// overrun; at earlier gaps, defer any exposure that cannot finish in time.
function ablImagingSequence(windows,filters,tail=null){
   windows=windows.filter(([start,end])=>end>start);
   const roundSeconds=filters.reduce((sum,f)=>sum+f.frames*f.seconds,0);
   const finish=windows.length?windows[windows.length-1][1]:0;
   if(tail&&windows.length){
      windows[windows.length-1]=[windows[windows.length-1][0],tail.stop];
      windows.push([tail.resume,Infinity]);
   }
   const blocks=[],last=windows.length-1;
   let index=0,time=windows[0]?.[0],rounds=0,unused=0;
   while(index<=last&&time<finish){
      // Group long uninterrupted runs, even for one-second exposures.
      const repeat=Math.floor((Math.min(finish,windows[index][1])-time)/(roundSeconds*1000));
      if(repeat>12){
         const end=time+repeat*roundSeconds*1000;
         blocks.push({round:rounds+1,repeat,start:time,end});
         rounds+=repeat;time=end;continue;
      }
      ++rounds;
      for(let i=0;i<filters.length;++i){
         const exposure=filters[i].seconds*1000;
         let left=filters[i].frames;
         while(left){
            const remaining=windows[index][1]-time;
            const frames=index===last?left:Math.min(left,Math.floor(remaining/exposure));
            if(!frames){
               unused+=remaining/1000;
               time=windows[++index][0];
               continue;
            }
            const end=time+frames*exposure;
            blocks.push({round:rounds,filter:i,frames,start:time,end});
            time=end;left-=frames;
         }
      }
   }
   const totals=filters.map(f=>rounds*f.frames);
   const overrun=rounds?(time-finish)/1000:0;
   return {roundSeconds,rounds,totals,blocks,seconds:rounds*roundSeconds,unused,overrun};
}

// Reserve R/G or S/H for twilight, including dawn. In narrowband mode
// every O/L exposure must also finish before astronomical darkness ends.
function ablOptimizeSequence(night,result,filters,base,scaled=t=>t,tail=null){
   const narrow=filters.some(f=>f.name==='H');
   if(!base.rounds&&!narrow)return base;
   const priority=Array.from(narrow?'SH':'RG',name=>filters.findIndex(f=>f.name===name)).filter(i=>i>=0);
   // Interpolate on the same clock as the usable windows, then transform
   // their boundaries alike. Interpolating scaled epoch times can invent
   // a sliver of twilight large enough to trigger a whole S or R frame.
   const twilight=ablPlanningIntervals(night.times,[night.sunAltitudes.map(a=>a+18)],v=>v[0]>0)
      .map(([a,b])=>[scaled(a),scaled(b)]);
   const windows=result.windows.filter(([a,b])=>b>a);
   if(!windows.length)return base;
   const finish=windows[windows.length-1][1];
   // Full rounds may extend past the last window, but never assume
   // darkness outside the sampled night or beyond astronomical dawn.
   const requested=finish+base.overrun*1000;
   if(base.overrun&&(narrow||tail&&requested>tail.stop)){
      const end=narrow?Math.min(requested,scaled(night.times[night.times.length-1])):requested;
      const last=windows.length-1;
      windows[last]=[windows[last][0],tail?Math.min(end,tail.stop):end];
      if(tail&&tail.resume<end)windows.push([tail.resume,end]);
   }
   const last=windows.length-1;
   const exposure=filters.map(f=>1000*f.seconds),left=base.totals.slice(),blocks=[];
   const spare=[];
   let brightTime=0;
   const parts=windows.map(([start,end])=>{
      const spans=[];
      let t=start;
      for(const [a,b] of twilight){
         if(a>=end||b<=t)continue;
         if(a>t)spans.push({start:t,end:a,bright:false});
         brightTime+=Math.min(end,b)-Math.max(t,a);
         t=Math.min(end,b);spans.push({end:t,bright:true});
      }
      if(t<end)spans.push({start:t,end,bright:false});
      return spans;
   });
   if(!brightTime&&(!narrow||windows[last][1]>=requested))return base;
   const darkTime=ablPlanningDuration(windows)-brightTime;
   // A long O/L frame cannot be deferred to several shorter dark windows.
   // Record both the total later darkness and the number of whole frames
   // of each length it could hold. Never add time across a visibility gap
   // when counting slots.
   const darkOnly=filters.map((f,i)=>i).filter(i=>!priority.includes(i));
   if(narrow){
      let later=0;
      const slots=filters.map(()=>0);
      for(let w=last;w>=0;--w)for(let j=parts[w].length-1;j>=0;--j){
         const span=parts[w][j];
         if(span.bright)continue;
         span.later=later;span.slots=slots.slice();
         const duration=span.end-span.start;
         later+=duration;
         for(const i of darkOnly)slots[i]+=Math.floor(duration/exposure[i]);
      }
   }
   let time,unused=0,next=0,partial=0;
   // Limit S/H before and during a dark interval. Allow them to cross
   // dusk only when the remaining darkness can absorb the overlap.
   function redLimit(dark,limit){
      if(!dark)return limit;
      let required=0,due=0,canFit=false;
      const available=dark.end-Math.max(time,dark.start);
      for(const i of darkOnly){
         required+=left[i]*exposure[i];
         if(left[i]&&exposure[i]<=available){
            canFit=true;
            due+=Math.max(0,left[i]-dark.slots[i])*exposure[i];
         }
      }
      const reserve=Math.max(due,required-dark.later);
      return canFit&&reserve>0?Math.max(dark.start,dark.end-reserve):limit;
   }
   const cycle=()=>filters.map((f,k)=>(next+k)%filters.length);
   function take(i,n){
      const end=time+n*exposure[i],prev=blocks[blocks.length-1];
      if(prev&&prev.filter===i&&prev.end===time){prev.frames+=n;prev.end=end;}
      else blocks.push({filter:i,frames:n,start:time,end});
      left[i]-=n;time=end;
   }
   // No exposure is split at a solar crossing. Recheck the light at
   // the next frame boundary. Before a visibility gap, require a full fit.
   function fill(end,limit,bright,dark,beforeFlip=false){
      const budget=left.slice();
      if(!bright){
         let reserve=brightTime;
         for(const i of priority){
            // A night starting in darkness should still begin with the
            // configured filter, even if all its frames could fit at dawn.
            const first=!narrow&&!blocks.length&&i===0?Math.min(budget[i],filters[i].frames):0;
            const n=Math.min(budget[i]-first,Math.ceil(reserve/exposure[i]));
            budget[i]-=n;reserve=Math.max(0,reserve-n*exposure[i]);
         }
      }
      while(time<end){
         const redEnd=redLimit(dark,limit);
         const boundary=i=>{
            if(!narrow)return limit;
            if(priority.includes(i))return redEnd;
            if(bright)return time;
            // If O and L have different lengths, leave space for the
            // other channel's frames that cannot fit in later windows.
            const other=darkOnly.find(j=>j!==i);
            if(other!==undefined){
               const needed=Math.max(0,left[other]-dark.slots[other])*exposure[other];
               const own=Math.max(0,left[i]-dark.slots[i])*exposure[i];
               if(own+needed<=end-time)return end-needed;
            }
            return end;
         };
         // Decide which filter is due before testing its fit at the meridian.
         // A shorter filter must not jump the queue just to fill this gap.
         // Keep the existing darkness constraints and other visibility gaps.
         const eligible=i=>{
            if(!left[i])return false;
            const stop=boundary(i);
            return beforeFlip&&stop===limit||time+exposure[i]<=stop;
         };
         const preferred=bright?priority.find(eligible):undefined;
         if(narrow&&bright&&preferred===undefined)break;
         const order=cycle().filter(eligible);
         if(!order.length)break;
         let rotation=order.filter(i=>budget[i]>0);
         if(!rotation.length){for(const i of order)budget[i]=left[i];rotation=order;}
         const i=preferred??rotation[0];
         if(beforeFlip&&time+exposure[i]>limit){
            // Skip the rest of this window, including any twilight that
            // would otherwise be filled in the narrowband second pass.
            unused+=(limit-time)/1000;
            time=limit;return;
         }
         // Compress long runs of identical rotations for short exposures.
         if(preferred===undefined&&!partial&&rotation.length>1){
            const length=rotation.reduce((s,j)=>s+filters[j].frames*exposure[j],0);
            const stopAt=Math.min(end,...rotation.map(boundary));
            const repeat=Math.floor(Math.min((stopAt-time)/length,
               ...rotation.map(j=>budget[j]/filters[j].frames)));
            if(repeat>12){
               const stop=time+repeat*length;
               blocks.push({repeat,order:rotation,start:time,end:stop});
               for(const j of rotation){const n=repeat*filters[j].frames;left[j]-=n;budget[j]-=n;}
               next=(rotation[rotation.length-1]+1)%filters.length;time=stop;continue;
            }
         }
         const batch=preferred!==undefined||rotation.length===1?left[i]:
            filters[i].frames-(next===i?partial:0);
         const n=Math.min(batch,budget[i],Math.ceil((end-time)/exposure[i]),Math.floor((boundary(i)-time)/exposure[i]));
         take(i,n);budget[i]-=n;
         if(preferred!==undefined){
            // Twilight overrides the starting filter only while needed.
            if(i===next){next=(i+1)%filters.length;partial=0;}
         }else if(n<batch&&budget[i]&&rotation.length>1){
            partial=(i===next?partial:0)+n;next=i;
         }else{next=(i+1)%filters.length;partial=0;}
      }
   }
   windows.forEach(([start,end],w)=>{
      time=start;
      const beforeFlip=result.flipStarts?.has(end)===true;
      let boundary=start;
      for(let j=0;j<parts[w].length;++j){
         const span=parts[w][j],dark=narrow?(span.bright?parts[w][j+1]:span):null;
         if(span.bright)brightTime=Math.max(0,brightTime-(span.end-boundary));
         fill(span.end,!narrow&&w===last&&!beforeFlip?Infinity:end,span.bright,dark,beforeFlip);
         if(narrow&&time<span.end){
            if(span.bright&&time<finish)spare.push([time,Math.min(finish,span.end)]);
            time=span.end;
         }
         boundary=span.end;
      }
      if(w<windows.length-1)unused+=(end-time)/1000;
   });
   if(narrow){
      const shortage=left.some((n,i)=>n&&!priority.includes(i))||
         (!base.rounds&&darkTime<filters.reduce((s,f,i)=>s+(priority.includes(i)?0:exposure[i]),0));
      // Only replace lost dark exposures. Split spare twilight between
      // S and H using their entered time ratio, with S first on ties.
      if(shortage){
         const share=priority.map(i=>filters[i].frames*exposure[i]);
         const fraction=share[0]/share.reduce((a,b)=>a+b,0);
         for(const [a,b] of spare){
            const i=priority[0],j=priority[1],duration=b-a;
            let n=Math.min(Math.floor(duration/exposure[i]),Math.round(duration*fraction/exposure[i]));
            const m=j===undefined?0:Math.floor((duration-n*exposure[i])/exposure[j]);
            n=Math.floor((duration-(m?m*exposure[j]:0))/exposure[i]);
            time=a;if(n)take(i,n);if(m)take(j,m);
         }
      }
      // Extra twilight blocks were appended after the first pass.
      // Restore chronological order and coalesce touching equal filters.
      const merged=[];
      for(const b of blocks.sort((a,b)=>a.start-b.start)){
         const prev=merged[merged.length-1];
         if(!b.repeat&&prev?.filter===b.filter&&prev.end===b.start){prev.frames+=b.frames;prev.end=b.end;}
         else merged.push(b);
      }
      const totals=base.totals.map((n,i)=>n-left[i]),seconds=totals.reduce((s,n,i)=>s+n*filters[i].seconds,0);
      const end=merged.length?merged[merged.length-1].end:windows[0][0];
      const used=windows.reduce((s,[a,b])=>s+Math.max(0,Math.min(end,b)-a),0);
      return {...base,totals,seconds,blocks:merged,reordered:true,rounds:Math.ceil(seconds/base.roundSeconds),
         adjusted:left.some(n=>n!==0),unused:Math.max(0,used/1000-seconds),overrun:Math.max(0,(end-finish)/1000)};
   }
   brightTime=0;
   fill(Infinity,Infinity,false);
   const overrun=Math.max(0,(time-finish)/1000);
   if(overrun>base.overrun)return {...base,packingFallback:true};
   return {...base,blocks,unused,overrun,reordered:true};
}

// Replace only the last, overflowing round of the regular sequence.
// Dividing the non-L counts by their GCD gives the smallest whole-frame
// group preserving the entered integration ratios even at unequal exposures.
function ablCutSequence(plan,filters,windows){
   if(!plan.overrun)return plan;
   const full=plan.rounds-1,lum=filters.findIndex(f=>f.name==='L');
   const groups=filters.filter(f=>f.name!=='L').map(f=>f.frames).reduce(ablSequenceGCD);
   const blocks=plan.blocks.filter(b=>b.round<=full);
   const after=blocks.length?blocks[blocks.length-1].end:windows[0][0];
   const tail=windows.filter(([a,b])=>b>after&&b>a);
   // Pack in the chosen order, retaining the exact window boundaries.
   // For a given group count try the nearest L count first, then the
   // lower neighbouring integer. Never omit a requested channel.
   function pack(counts){
      const parts=[];
      let w=0,time=Math.max(after,tail[0][0]);
      for(let i=0;i<filters.length;++i){
         const ms=filters[i].seconds*1000;
         let left=counts[i];
         while(left){
            const frames=Math.min(left,Math.floor((tail[w][1]-time)/ms));
            if(frames){
               const end=time+frames*ms;
               parts.push({round:full+1,filter:i,frames,start:time,end});
               time=end;left-=frames;
            }else{
               if(++w===tail.length)return null;
               time=tail[w][0];
            }
         }
      }
      return {counts,parts};
   }
   // Smaller groups are subsequences of larger ones, so a binary search
   // bounds the work even with tens of thousands of frames per filter.
   let lo=1,hi=groups-1,best=null;
   while(lo<=hi){
      const k=Math.floor((lo+hi)/2),counts=filters.map(f=>k*f.frames/groups);
      const lower=lum<0?0:Math.max(1,Math.floor(counts[lum]));
      if(lum>=0)counts[lum]=Math.max(1,Math.round(counts[lum]));
      let fit=pack(counts);
      if(!fit&&lum>=0&&lower<counts[lum]){counts[lum]=lower;fit=pack(counts);}
      if(fit){best=fit;lo=k+1;}else hi=k-1;
   }
   if(best)for(const part of best.parts)blocks.push(part);
   const totals=filters.map((f,i)=>full*f.frames+(best?best.counts[i]:0));
   const seconds=totals.reduce((sum,n,i)=>sum+n*filters[i].seconds,0);
   const end=blocks.length?blocks[blocks.length-1].end:after;
   const usedSpan=windows.reduce((sum,[a,b])=>sum+Math.max(0,Math.min(end,b)-a),0);
   return {...plan,blocks,totals,seconds,rounds:full+(best?1:0),unused:Math.max(0,usedSpan/1000-seconds),
      overrun:0,cut:true,skippedPartial:!best};
}

// Keep the denominator in frames per round so the partial count is visible.
function ablFilterRounds(count,perRound){
   const full=Math.floor(count/perRound),rest=count%perRound;
   return rest?(full?full+' + ':'')+rest+'/'+perRound:String(full);
}

// Use the finished schedule, including twilight reordering and any cutoff.
// Keep compressed rotations compact even for thousands of short exposures.
function ablSessionOrder(blocks,filters){
   let order='',previous;
   for(const b of blocks){
      if(previous)order+=b.start>previous.end?' | ':'-';
      if(b.repeat){
         const cycle=b.order?b.order.map(i=>filters[i]):filters;
         order+='('+cycle.map(f=>f.name).join('-')+') × '+b.repeat;
      }else order+=filters[b.filter].name;
      previous=b;
   }
   return order;
}

// Advance by integrated seconds, excluding gaps. In a regular rotation the
// boundaries coincide with complete rounds. After twilight reordering use
// the first whole-frame boundary at or past each cumulative round duration.
function ablRoundTimeline(plan,filters){
   const rounds=Math.ceil(plan.seconds/plan.roundSeconds),rows=[];
   // Bound the preview for exceptionally short rounds (up to 28800/night).
   const stride=Math.max(1,Math.ceil(rounds/500));
   let integrated=0,current;
   function add(i,frames,time){
      const seconds=filters[i].seconds;
      while(frames){
         if(!current){
            const first=rows.length*stride+1;
            current={first,last:Math.min(rounds,first+stride-1),start:time,end:time,gap:false,sequence:[]};
            rows.push(current);
         }
         const target=current.last*plan.roundSeconds;
         const n=Math.min(frames,Math.ceil((target-integrated)/seconds));
         const gap=time>current.end,prev=current.sequence[current.sequence.length-1];
         if(gap)current.gap=true;
         if(!gap&&prev?.filter===i)prev.frames+=n;
         else current.sequence.push({filter:i,frames:n,gap});
         time+=n*seconds*1000;current.end=time;
         frames-=n;integrated+=n*seconds;
         if(integrated>=target)current=null;
      }
      return time;
   }
   for(const b of plan.blocks){
      if(!b.repeat){add(b.filter,b.frames,b.start);continue;}
      const order=b.order??filters.map((f,i)=>i);
      let time=b.start;
      for(let k=0;k<b.repeat;++k)for(const i of order)time=add(i,filters[i].frames,time);
   }
   if(current)current.partial=true;
   return rows;
}

// Static, in-memory report. Restrict the embedded view to inline styles;
// collection text is escaped and no network resources or scripts are used.
const ABL_SESSION_HTML=`<!doctype html><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<style>
*{box-sizing:border-box}
body{margin:0;background:#fff;color:#213448;font:13px/1.35 "Segoe UI",sans-serif;
 font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
header{background:#20364b;color:white;padding:7px 12px;display:flex;align-items:baseline;
 justify-content:space-between;gap:2px 12px;flex-wrap:wrap}
header b{font-size:15px}header span{color:#dceafa;font-size:12px}
main{padding:8px 12px}section{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}
section div{padding:4px 8px;background:#edf3f8;border-radius:4px}
small{font-size:11px}section small,section strong{display:block}section strong{font-size:15px}
.ok{background:#e4f3ee;color:#195d50}.warn{background:#fff0d8;color:#804200}
p{margin:4px 0}.muted,footer{color:#516579;font-size:12px}
.order{padding:5px 0;border-top:1px solid #dce5ed;margin-top:6px;line-height:1.7}
summary{cursor:pointer}summary::marker{color:#526c85}
.chip{display:inline-block;min-width:21px;text-align:center;border-radius:4px;
 background:#e7ebf1;color:#334358;font-weight:600;line-height:1.5}
.R,.H{color:#9e2e3b;background:#ffe4e6}.G{color:#196443;background:#dcf4e6}
.B{color:#254d98;background:#dfeaff}.S{color:#805000;background:#ffebce}
.O{color:#126675;background:#d7f3f6}
table{width:100%;border-spacing:0;text-align:left;font-size:13px}
th{position:sticky;top:0;background:#dfe9f2;color:#273f55;font-size:12px}
td,th{padding:3px 7px;vertical-align:top}td:first-child{font-weight:600}
tbody:nth-of-type(even){background:#f2f6fa}
tbody.warn{background:#fff0d8}tbody.day tr:first-child td{border-top:1px solid #9fbbcf}
td small{display:block}th,td:not(.note){white-space:nowrap}td.note{font-size:12px}
footer{margin-top:6px}
@media(max-width:395px){main{padding:6px}header{padding:6px}td,th{padding:3px 4px}}
@media(max-height:450px){
 body,table{font-size:12px;line-height:1.25}header{padding:4px 8px}header b{font-size:14px}
 main{padding:4px 7px}section div{padding:3px 6px}section strong{font-size:14px}
 p{margin:3px 0}.order{margin-top:3px;padding:3px 0}td,th{padding:2px 5px}
}
</style>`;

// Shorten only exact, uninterrupted rotations. A native disclosure keeps
// the unabridged block order available without an extra dialog.
function ablSessionSequenceHTML(blocks,filters){
   const raw=ablSessionOrder(blocks,filters),cycle=filters.map(f=>f.name).join('-');
   const compact=raw.replace(new RegExp(cycle+'(?:-'+cycle+')+','g'),
      run=>'('+cycle+') × '+((run.length+1)/(cycle.length+1)));
   // Thousands of irregular blocks should neither bury the timeline nor
   // inflate the embedded document with one styled element per filter.
   if(compact.length>160)return '<details class="order"><summary><b>Filter sequence</b> · Show all blocks'+
      (raw.includes('|')?' · | = gap':'')+'</summary>'+ABL.html(raw)+'</details>';
   const chips=ABL.html(compact).replace(/[RGBLHSO]/g,f=>'<span class="chip '+f+'">'+f+'</span>');
   const title='<b>Filter sequence</b> &nbsp;'+chips+(raw.includes('|')?' <small>| = gap</small>':'');
   return '<div class="order">'+(raw===compact?title:
      '<details><summary>'+title+'</summary>'+ABL.html(raw)+'</details>')+'</div>';
}

// Preserve the order of distinct visits to a filter, even in a reordered
// round. Fold identical cycles in long rows without hiding interruptions.
function ablRoundSequence(row,filters){
   const parts=row.sequence,labels=parts.map(p=>filters[p.filter].name+' × '+p.frames);
   let text='';
   for(let i=0;i<parts.length;){
      if(i)text+=parts[i].gap?' | ':' · ';
      let size=1,repeats=1;
      for(let k=2;k<=filters.length&&i+2*k<=parts.length;++k){
         let j=i+1;
         while(j<parts.length&&!parts[j].gap&&labels[j]===labels[i+(j-i)%k])++j;
         if(j-i>=2*k){size=k;repeats=Math.floor((j-i)/k);break;}
      }
      text+=repeats===1?labels[i]:'('+labels.slice(i,i+size).join(' · ')+') × '+repeats;
      i+=size*repeats;
   }
   return text;
}

// The sequence panel and the exported observing report use the same local
// times, group boundaries, partial rounds and pre-flip waits.
function ablVisitRoundRows(plan,filters,period,finish,localClock,pauses,waits,line){
   // Flip times are already on the local clock. Insert them chronologically
   // without splitting, renumbering or adding integration to a round.
   let next=0;
   const flipsThrough=time=>{
      while(next<pauses.length&&pauses[next][0]<=time){
         const [from,to]=pauses[next++];
         const wait=waits.find(([,end])=>end===from);
         const note=wait?' · Waiting since '+ablSequenceLocal(wait[0],period)[1]:'';
         line('—',from,to,'Meridian flip · '+ablSequenceDuration((to-from)/1000)+note,true);
      }
   };
   for(const r of ablRoundTimeline(plan,filters)){
      const start=localClock(r.start),end=localClock(r.end);
      flipsThrough(start);
      const late=r.end>finish,notes=[];
      if(r.partial)notes.push('Partial round');
      if(r.gap&&!pauses.some(([a,b])=>a<end&&b>start))notes.push('Includes gap');
      if(late)notes.push(r.start<finish?'Crosses window end':'After window');
      notes.push(ablRoundSequence(r,filters));
      line(r.first+(r.first!==r.last?'–'+r.last:''),start,end,notes.join(' · '),late);
   }
   flipsThrough(Infinity);
}
function ablRoundTableHTML(plan,filters,period,finish,localClock,pauses=[],waits=[]){
   let html='<table aria-label="Round times"><thead><tr><th>Round</th><th>Date</th><th>Start</th><th>End</th><th>Notes</th></tr></thead>';
   let day='';
   ablVisitRoundRows(plan,filters,period,finish,localClock,pauses,waits,(number,from,to,notes,highlight)=>{
      const [date,start]=ablSequenceLocal(from,period),[endDate,end]=ablSequenceLocal(to,period);
      notes=ABL.html(notes).replace(/^Meridian flip/,'<b>Meridian flip</b>').replace(/ × /g,'\u00a0×\u00a0');
      html+='<tbody class="'+(highlight?'warn ':'')+(day&&day!==date?'day':'')+'"><tr><td>'+
         number+'</td><td>'+(day===date?'':date)+
         '</td><td>'+start+'</td><td>'+end+(endDate!==date?'<small>'+endDate+'</small>':'')+'</td>';
      html+='<td class="note">'+notes+'</td></tr></tbody>';day=date;
   });
   return html+'</table>';
}

// Share the plot's space and the focused planning row. Exposure settings are
// session-local and independent of the object's descriptive Filters field.
class ABLSequencePanel extends Control { constructor(page){
   super(page);
   this.setMinHeight(page.graph.minHeight);
   const controls=new VerticalSizer;controls.spacing=4;
   const row=()=>{const s=new HorizontalSizer;s.spacing=6;controls.add(s);return s;};
   const headings=['Filter','Exposure (s)','Frames/round','Total frames','Integration','Number of rounds'];
   const widths=headings.map((title,i)=>this.font.width(i===4?'00:00:00':title)+this.logicalPixelsToPhysical(14));
   widths[4]=Math.max(widths[4],this.font.width(headings[4])+this.logicalPixelsToPhysical(8));
   const cell=(s,widget,i)=>{widget.setFixedWidth(widths[i]);s.add(widget);return widget;};
   const label=(s,title,i)=>{const l=new Label(this);l.text=title;l.textAlignment=TextAlignment.Center;return cell(s,l,i);};
   // Share one button column so the native style can size both labels
   // together, including at different display scales.
   const toolbar=row(),fields=new VerticalSizer,actions=new VerticalSizer;
   fields.spacing=actions.spacing=4;
   const options=new HorizontalSizer,timing=new HorizontalSizer;
   options.spacing=timing.spacing=6;
   fields.add(options);fields.add(timing);toolbar.add(fields,100);toolbar.add(actions);
   controls.addSpacing(3);
   const header=row();
   headings.forEach((title,i)=>label(header,title,i));
   this.inputs=['R','G','B','L'].map(name=>{
      const s=row(),tag=label(s,name,0),exposure=cell(s,new ComboBox(this),1);
      exposure.editEnabled=true;exposure.autoCompletion=false;
      exposure.toolTip='Choose or enter whole seconds per subframe.';
      const count=cell(s,new SpinBox(this),2);
      count.setRange(1,86400);
      const frames=label(s,'—',3),time=label(s,'—',4),rounds=label(s,'—',5);
      rounds.toolTip='Total frames divided by frames per round. A fraction shows the remaining frames.';
      return {name,tag,exposure,count,frames,time,rounds};
   });
   const modes=ABL_SEQUENCE_MODES;
   this.mode=new ComboBox(this);
   for(const set of modes)this.mode.addItem((set[0]==='R'?'Broadband':'Narrowband')+' · '+Array.from(set).join('–'));
   this.mode.toolTip='H = Hα, S = S II, O = O III. Narrowband L can represent a dual- or tri-band luminance filter.';
   this.linked=new CheckBox(this);this.linked.text='Link filters';
   this.linked.toolTip='Set R or H once. Other colours follow the configured ratios. L exposure and count are always editable.';
   this.balance=ablButton(this,'Balance round',()=>this.refresh(true),'Adjust counts to the integration ratios in Configuration → Imaging plan. Restore automatic L counts.');
   options.add(this.mode);options.add(this.linked);options.addStretch();actions.add(this.balance);
   const timeField=title=>{
      const label=new Label(this);label.text=title;timing.add(label);
      const edit=new ComboBox(this);edit.editEnabled=true;edit.autoCompletion=false;
      edit.setFixedWidth(this.font.width('Auto · 00:00:00')+this.logicalPixelsToPhysical(38));
      edit.addItem('Auto');edit.currentItem=0;
      edit.toolTip='Choose a usable time or enter local HH:MM or HH:MM:SS. Auto follows the target. Morning hours are on the following date.';
      timing.add(edit);return edit;
   };
   this.startTime=timeField('Start (local)');this.endTime=timeField('End');
   timing.addStretch();
   this.resetTimes=ablButton(this,'Reset times',()=>{
      for(const edit of [this.startTime,this.endTime]){
         edit.currentItem=0;edit.editText=edit.itemText(0);
      }
      this.refresh();
   },'Use the full observable windows.');
   actions.add(this.resetTimes);controls.addStretch();
   this.output=new Control(this);this.output.sizer=new VerticalSizer;
   // Avoid starting the embedded renderer when only the collection or
   // altitude plot is used. Do not reload an unchanged report on refresh.
   const display=body=>{
      if(page.view.currentItem!==1)return;
      if(!this.report){
         this.report=new WebView(this.output);this.output.sizer.add(this.report,100);
      }
      if(this.reportBody!==body){this.reportBody=body;this.report.setHTML(ABL_SESSION_HTML+body);}
   };
   this.sizer=new HorizontalSizer;this.sizer.spacing=12;this.sizer.add(controls);this.sizer.add(this.output,100);
   // Keep RGB exposures shared across both broadband choices. Narrowband
   // counts and overrides belong to the target, so a custom H:O ratio cannot
   // leak into another target or its H–S–O round.
   const targets=new Map,broadband={};
   let changing=false,target={},active=[],settings,choices,timeWindows;
   const inputs=()=>active.map(f=>({name:f.name,seconds:f.exposure.editText.trim(),frames:f.count.value}));
   // Like switching rows, use the session's time limits and broadband
   // settings, but keep narrowband overrides and mode choices per object.
   this.reportOptions=()=>{
      const imaging=page.manager.previewPreferences.imaging;
      return {imaging,site:page.manager.planningPreferences,
         from:ablSessionTimeValue(this.startTime),to:ablSessionTimeValue(this.endTime),
         roundFor:result=>{
            const id=result.record.id,saved=targets.get(id),mode=ablTargetMode(result,saved);
            const values=mode.startsWith('R')?broadband:saved?.[mode]??{};
            const live=this.focusedResult?.record.id===id&&modes[this.mode.currentItem]===mode;
            const filters=ablPrepareRound(live?inputs():ablFilterInputs(mode,values),imaging[mode],
               live?this.linked.checked:values.linked!==false,values.manualL);
            return {mode,filters};
         }};
   };
   const loadMode=mode=>{
      changing=true;
      try{
         this.mode.currentItem=modes.indexOf(mode);
         settings=mode.startsWith('R')?broadband:(target[mode]??={});
         this.linked.checked=settings.linked!==false;
         active=this.inputs.slice(0,mode.length);
         const defaults=ablFilterInputs(mode,settings);
         this.inputs.forEach((f,i)=>{
            const name=mode[i];
            for(const c of [f.tag,f.exposure,f.count,f.frames,f.time,f.rounds])c.visible=!!name;
            if(!name)return;
            f.name=f.tag.text=name;
            f.count.toolTip=name==='L'?'Edit to override the L ratio. Balance round restores automatic counts.':'';
            f.exposure.editText=defaults[i].seconds;
            f.count.value=defaults[i].frames;
         });
      }finally{changing=false;}
      this.refresh();
   };
   this.showTarget=()=>{
      const result=page.plotResult;
      if(result===this.focusedResult){this.refresh();return;}
      this.focusedResult=result;
      if(!result){this.refresh();return;}
      const id=result.record.id;
      if(!targets.has(id))targets.set(id,{});
      target=targets.get(id);
      loadMode(ablTargetMode(result,target));
   };
   this.refresh=(balance=false)=>{
      if(changing)return;
      this.plotSchedule=null;this.plotNotice='';
      const combined=page.view.currentItem===2;
      const updateChart=message=>{
         if(combined){this.plotNotice=message;page.scheduleChanged();}
      };
      for(const f of this.inputs)f.frames.text=f.time.text=f.rounds.text='—';
      const show=lines=>{updateChart(lines.join(' '));display('<main>'+lines.map(s=>ABL.html(s)).join('<br>')+'</main>');};
      const result=page.plotResult;
      const linked=this.linked.checked;
      this.mode.enabled=this.linked.enabled=this.balance.enabled=!!result;
      const mode=modes[this.mode.currentItem],imaging=page.manager.previewPreferences.imaging,prefs=imaging[mode];
      if(choices!==imaging.exposures.join()){
         changing=true;
         try{
            for(const {exposure} of this.inputs){
               const value=exposure.editText;
               exposure.clear();
               for(const seconds of imaging.exposures)exposure.addItem(String(seconds));
               exposure.editText=value;
            }
            choices=imaging.exposures.join();
         }finally{changing=false;}
      }
      if(timeWindows!==result?.windows){
         changing=true;
         try{
            timeWindows=result?.windows;
            for(const edit of [this.startTime,this.endTime]){
               const value=ablSessionTimeValue(edit);
               const times=ablSessionTimeChoices(timeWindows||[],page.night?.period,edit===this.endTime);
               edit.clear();for(const t of times)edit.addItem(t);
               edit.currentItem=Math.max(0,times.indexOf(value));
               edit.editText=value||times[0];
            }
         }finally{changing=false;}
      }
      const from=ablSessionTimeValue(this.startTime),to=ablSessionTimeValue(this.endTime);
      this.startTime.enabled=this.endTime.enabled=!!result;
      this.resetTimes.enabled=!!(from||to);
      for(const f of active){
         f.exposure.enabled=f.count.enabled=!!result&&(!linked||f===active[0]||f.name==='L');
      }
      if(!page.night||!result){show(['Select a target with coordinates in the observing table.']);return;}
      if(linked){
         changing=true;
         try{
            for(const f of active.slice(1)){
               if(f.name==='L')continue;
               f.exposure.editText=active[0].exposure.editText;
            }
         }finally{changing=false;}
      }
      const lum=mode.indexOf('L');
      let filters;
      try{filters=ablPrepareRound(inputs(),prefs,linked,settings.manualL,balance);}
      catch(e){show([e.message]);return;}
      if(balance||linked){
         if(balance&&lum>=0)settings.manualL=false;
         changing=true;
         try{filters.forEach((f,i)=>{
            if(f.frames!==active[i].count.value)active[i].count.value=f.frames;
         });}finally{changing=false;}
      }
      for(const f of active)settings[f.name]={seconds:f.exposure.editText,frames:f.count.value};
      const heading=ABL.objectHeading(result.record.designation,result.record.name);
      const header='<header><b>'+ABL.html(heading)+'</b><span>'+ablPlanningTimeContext(page.night.period)+'</span></header>';
      if(!result.windows.length){updateChart('No usable imaging window.');display(header+'<main>No usable imaging window for this target.</main>');return;}
      let session;
      try{session=ablSessionWindows(result,page.night.period,from,to);}
      catch(e){updateChart(e.message);display(header+'<main>'+ABL.html(e.message)+'</main>');return;}
      const duration=ablSequenceDuration;
      const narrow=mode.startsWith('H');
      const run=ablScheduleRoundSet(session,page.night,result,page.manager.planningPreferences,imaging,mode,filters);
      const {ordered,optimize,cut,plan,finish,efficiency,localClock,pauses,waits,flipTime,reserved,budget}=run;
      const clock=t=>ablSequenceLocal(t,page.night.period)[1];
      const pauseText=pauses.length?'Meridian flip · '+pauses.map(([a,b])=>clock(a)+'–'+clock(b)).join(', '):'';
      // Both views share these exact blocks. Avoid building a hidden HTML
      // report, and never recompute the plan while painting or hovering.
      if(combined){
         this.plotSchedule=ablPlotSchedule(run);
         if(!plan.seconds){updateChart((pauseText?pauseText+' · ':'')+'No balanced group fits. Check Imaging sequence.');return;}
         const notices=[mode+' · Integration '+duration(plan.seconds)];
         if(pauseText)notices.push(pauseText);
         if(plan.adjusted)notices.push('Ratios adjusted for darkness');
         if(plan.overrun)notices.push('Overrun '+duration(plan.overrun/efficiency)+' (amber underline)');
         if(session.clipped)notices.push('Range trimmed to usable windows');
         updateChart(notices.join(' · '));return;
      }
      const integration=filters.map((f,i)=>{
         const count=plan.totals[ordered.indexOf(f)],seconds=count*f.seconds;
         active[i].frames.text=String(count);active[i].time.text=duration(seconds);
         active[i].rounds.text=ablFilterRounds(count,f.frames);
         return seconds;
      });
      const full=Math.min(...ordered.map((f,i)=>Math.floor(plan.totals[i]/f.frames)));
      const elapsed=t=>t>0&&t<1?'&lt;1 s':duration(t);
      const metric=(title,value,kind='')=>'<div class="'+kind+'"><small>'+title+'</small><strong>'+elapsed(value)+'</strong></div>';
      let body=header+'<main><section>'+metric(session.custom?'Usable in range':'Usable',session.usable/1000)+metric('Integration',plan.seconds)+
         (cut?metric('Unused budget',Math.max(0,budget/1000-plan.seconds),'ok'):
            metric('Overrun',plan.overrun/efficiency,plan.overrun?'warn':'ok'))+'</section>';
      body+='<p title="Time reserved for focusing, dithering and meridian flips.">Operation time <b>'+
         (reserved>session.usable*imaging.overhead/100+.001?'':imaging.overhead+'% · ')+ablOverheadMinutes(reserved)+
         '</b>'+(flipTime?' including '+ablOverheadMinutes(flipTime)+' for the flip':'')+' · Exposure budget '+duration(budget/1000)+'</p>';
      if(!plan.seconds&&pauseText)body+='<p class="warn"><b>'+pauseText+'</b></p>';
      if(session.clipped)body+='<p>Range trimmed to usable windows.</p>';
      if(!plan.seconds){display(body+'<p>No balanced group of whole exposures fits in the usable time.</p></main>');return;}
      const summary=plan.adjusted?'Grouped by round duration':
         (plan.reordered?'Equivalent to ':'')+full+' full round'+(full===1?'':'s')+
         (plan.seconds>full*plan.roundSeconds?' + partial':'');
      body+='<p><b>'+summary+'</b> · '+duration(plan.roundSeconds/efficiency)+' per round'+(pauses.length?' excluding flip':'')+'</p>';
      const channels=mode.replace('L',''),times=integration.slice(0,channels.length),divisor=times.reduce(ablSequenceGCD)||1;
      const notes=[lum>=0?channels+' total '+duration(times.reduce((a,b)=>a+b,0))+' · L total '+duration(integration[lum]):
         mode+' '+times.map(t=>t/divisor).join(':')];
      const photonYield=ablPhotonYield(mode,integration);
      if(photonYield!==null){
         // The operation share includes the flip, unlike the per-frame
         // scaling factor, which covers only the remaining operations.
         const basis='Imaging efficiency relative to L at 100%. '+channels.split('').join(', ')+' = '+
            (mode==='HOL'?'50':'30')+'% each. The operation share uses the usable session, excluding visibility gaps.';
         notes.push('<span title="'+basis+'">Efficiency <b>'+(100*photonYield).toFixed(2)+
            '%</b> exposures only · <b>'+(100*photonYield*budget/session.usable).toFixed(2)+'%</b> with operations</span>');
      }
      if(!cut&&plan.unused)notes.push('Unused before gaps '+elapsed(plan.unused/efficiency));
      if(plan.skippedPartial&&!plan.adjusted)notes.push('Remaining time is too short for a balanced group.');
      if(narrow&&plan.reordered){
         notes.push('Twilight · '+(mode.includes('S')?'S II → Hα':'Hα only')+' · '+(lum>=0?'O III and L':'O III')+' in darkness');
         if(plan.adjusted)notes.push('<b>Ratios adjusted for available darkness.</b>');
      }
      if(optimize&&!narrow)notes.push(plan.reordered?'Twilight R → G · rounds grouped by integration':
         plan.packingFallback?'Regular rotation avoids a longer overrun at gaps.':'No usable twilight · regular rotation');
      const balanced=ablBalancedFrames(filters,prefs.weights,false);
      if(filters.some((f,i)=>f.frames!==balanced[i]))
         notes.push('Custom round · Balance round restores '+mode+' '+prefs.weights.join(':')+'.');
      body+='<div class="muted">'+notes.join('<br>')+'</div>'+ablSessionSequenceHTML(plan.blocks,ordered);
      display(body+ablRoundTableHTML(plan,ordered,page.night.period,finish,localClock,pauses,waits)+
         '<footer>Round times include imaging operations · Durations in h:mm:ss</footer></main>');
   };
   this.mode.onItemSelected=index=>{if(!changing){target.mode=modes[index];loadMode(target.mode);}};
   this.linked.onCheck=()=>{if(!changing){settings.linked=this.linked.checked;this.refresh();}};
   for(const edit of [this.startTime,this.endTime]){
      edit.onItemSelected=i=>{if(!changing){edit.editText=edit.itemText(i);this.refresh();}};
      edit.onEditTextUpdated=()=>this.refresh();
   }
   for(const f of this.inputs){
      f.exposure.onItemSelected=index=>{f.exposure.editText=f.exposure.itemText(index);this.refresh();};
      f.exposure.onEditTextUpdated=()=>this.refresh();
      f.count.onValueUpdated=()=>{
         if(!changing&&f.name==='L')settings.manualL=true;
         this.refresh();
      };
   }
   loadMode('RGBL');
}}

// WebView renders local Markdown and PDF documents directly from build 1729.
// Keep the viewer lazy: a session spent browsing targets needs no web engine.
function ablReportViewerAvailable(build=CoreApplication.versionBuild){return build>=1729;}
const ABL_REPORT_TAB=4; // Insert between Observing night and Image review on first use.
class ABLReportPage extends Control { constructor(parent,selectTab){
   super(parent);
   this.files=[];
   this.back=ablButton(this,'Back to plan',()=>selectTab(this.origin));
   this.title=new Label(this);this.title.useRichText=false;
   this.reader=new WebView(this);
   this.zoomLabel=new Label(this);
   this.zoomLabel.textAlignment=TextAlignment.Right|TextAlignment.VertCenter;
   this.zoomLabel.setFixedWidth(this.zoomLabel.font.width('Zoom 500%')+this.logicalPixelsToPhysical(8));
   const showZoom=()=>{
      const factor=this.reader.zoomFactor;
      const text='Zoom '+Math.round(100*factor)+'%';
      if(this.zoomLabel.text!==text)this.zoomLabel.text=text;
      const changed=Math.abs(factor-1)>1e-6;
      if(this.resetZoom.enabled!==changed)this.resetZoom.enabled=changed;
   };
   this.resetZoom=ablButton(this,'Reset to 100%',()=>{
      this.reader.zoomFactor=1;
      showZoom();
   },'Restore the original report size without reloading the document.');
   // WebView handles wheel zoom internally and has no zoom-change event.
   // Read its scale only while a text report is visible. PDFs have their
   // own zoom controls inside the embedded PDF viewer.
   this.zoomTimer=new Timer(.12,true,this);
   this.zoomTimer.onTimeout=showZoom;
   const trackZoom=()=>{
      this.zoomTimer.stop();
      if(this.visible&&this.zoomLabel.visible){
         showZoom();
         this.zoomTimer.start();
      }
   };
   this.onShow=trackZoom;
   this.onHide=()=>this.zoomTimer.stop();
   this.reader.onLoadFinished=ok=>{
      this.title.text=ok?this.caption:'Cannot display this document. Check the file and try again.';
   };
   const bar=new HorizontalSizer;bar.spacing=10;bar.add(this.back);bar.add(this.title,100);
   bar.add(this.zoomLabel);bar.add(this.resetZoom);
   this.sizer=new VerticalSizer;this.sizer.margin=8;this.sizer.spacing=6;
   this.sizer.add(bar);this.sizer.add(this.reader,100);
   this.releasePreview=()=>{
      // Only paths allocated by ablReportTemp are owned by this page.
      for(const path of this.files)ablRemoveCubeTemp(path);
      this.files=[];
   };
   this.display=(path,caption,origin,files)=>{
      this.origin=origin;
      this.back.text=origin===1?'Back to Finder chart':'Back to plan';
      this.caption=caption;
      this.title.text=caption;this.title.toolTip=files.length?'':path;
      this.reader.loadContent(File.fileURI(path));
      this.releasePreview();this.files=files;
      this.zoomLabel.visible=this.resetZoom.visible=!/\.pdf$/i.test(path);
      selectTab(ABL_REPORT_TAB);
      trackZoom();
   };
}}

// The planner processes short timer slices. Leaving the tab or opening a
// modal dialog pauses it; a new date, site or filtered set discards stale work.
class ABLPlanningPage extends Control { constructor(parent,manager){
   super(parent);this.manager=manager;this.disposed=false;this.pendingRedraw=false;this.job=null;this.night=null;this.results=[];this.selectedId='';this.inputSelection='';this.key='';this.completedKey='';this.plotResult=null;this.building=false;
   this.date=ablPlanningToday(manager.planningPreferences.utcOffset);
   this.message=new TextBox(this);this.message.readOnly=true;this.message.font=this.font;
   this.message.setFixedHeight(5*this.font.height+this.logicalPixelsToPhysical(12));
   const note='Times are local to the selected site · Fixed UTC offset: check daylight saving time · Custom horizon applies when enabled · Weather/refraction are not modeled.';
   let planText='',targetText='',lastMessage='';
   const showMessage=(detail=targetText)=>{
      if(detail===targetText&&this.view?.currentItem===2&&this.plotResult&&this.sequence?.plotNotice)
         detail=this.sequence.plotNotice+' · '+detail;
      const text=[detail,planText,note].filter(Boolean).join('\n');
      if(text!==lastMessage){this.message.text=ABL.html(text);this.message.home();lastMessage=text;}
   };
   const showPlanStatus=text=>{planText=text;targetText='';showMessage();};
   this.controlsSection=new Control(this);
   this.controlsBar=new SectionBar(this,'Observing controls');
   ablStableSection(manager,this.controlsBar,this.controlsSection);
   this.timeGroup=ablGroup(this.controlsSection,'Time and location');
   this.rankGroup=ablGroup(this.controlsSection,'Ranking and results');
   this.actionsGroup=ablGroup(this.controlsSection,'Actions');
   this.focusOnly=new CheckBox(this.actionsGroup);this.focusOnly.text='Show current target only';this.focusOnly.enabled=false;
   this.focusOnly.toolTip='Show and export only the current target, regardless of Results. Clear to restore the ranked rows and export selections.';
   this.dateEdit=new Edit(this.timeGroup);this.dateEdit.text=this.date;this.dateEdit.setFixedWidth(this.logicalPixelsToPhysical(110));
   this.dateEdit.toolTip='Evening date, YYYY-MM-DD. The plan covers local noon on this date through noon the following day. Times use the fixed UTC offset in Observing configuration, including any daylight saving adjustment.';
   this.changeDate=date=>{this.date=date;this.dateEdit.text=date;this.refreshInput();};
   this.dateEdit.onEditCompleted=()=>this.changeDate(this.dateEdit.text.trim());this.dateEdit.onKeyPress=key=>{if(key!==KeyCode.Return)return false;this.changeDate(this.dateEdit.text.trim());return true;};
   this.dateButton=ablButton(this.timeGroup,'Choose…',()=>manager.safe(()=>{let d=new ABLImagingDateDialog(manager,this.date);d.windowTitle='Observing night';d.clearButton.hide();d.todayButton.onClick=()=>d.setDate(ablPlanningToday(manager.planningPreferences.utcOffset));if(manager.executeDialog(d)&&d.selectedDate)this.changeDate(d.selectedDate);}));
   this.todayButton=ablButton(this.timeGroup,'Tonight',()=>this.changeDate(ablPlanningToday(manager.planningPreferences.utcOffset)));
   // Endpoints use absolute instants so ranking remains chronological across midnight.
   const numericRank=key=>(a,b)=>{
      const first=key(a),second=key(b);
      return first===second?0:first-second;
   };
   const byName=(a,b)=>a.record.designation.localeCompare(b.record.designation);
   const rankings=[
      ['Usable time',numericRank(r=>-r.usable)],
      ['Peak in darkness',numericRank(r=>-(r.peak?.value??-Infinity))],
      ['Object name',byName],
      ['Observation start',numericRank(r=>r.best?.[0]??Infinity)],
      ['Observation end',numericRank(r=>r.best?.[1]??Infinity)]
   ];
   this.sort=new ComboBox(this.rankGroup);
   this.thenBy=new ComboBox(this.rankGroup);
   for(const [label] of rankings)this.sort.addItem(label);
   this.sort.adjustToContents();this.sort.setFixedWidth();this.thenBy.setFixedWidth(this.sort.width);
   let primary=rankings[0],secondary=rankings[2],remaining=[];
   const compareRows=(a,b)=>primary[1](a,b)||secondary[1](a,b)||byName(a,b);
   const updateRanks=()=>{
      const previous=primary;
      primary=rankings[this.sort.currentItem];
      if(secondary===primary)secondary=previous;
      remaining=rankings.filter(rank=>rank!==primary);
      this.thenBy.clear();
      for(const [label] of remaining)this.thenBy.addItem(label);
      this.thenBy.currentItem=remaining.indexOf(secondary);
   };
   updateRanks();
   this.sort.onItemSelected=()=>{updateRanks();this.rebuild();};
   this.thenBy.onItemSelected=()=>{secondary=remaining[this.thenBy.currentItem];this.rebuild();};
   // Share the third Actions row so planning never adds a fourth row.
   const showPlanningAction=button=>{
      this.focusOnly.visible=!button;
      this.stopButton.visible=button===this.stopButton;
      this.retryButton.visible=button===this.retryButton;
   };
   this.stopButton=ablButton(this.actionsGroup,'Stop',()=>{this.redrawTimer.stop();this.pendingRedraw=false;this.clearResults();showPlanStatus('Planning stopped. Recalculate to try again.');showPlanningAction(this.retryButton);});this.stopButton.visible=false;
   this.retryButton=ablButton(this.actionsGroup,'Recalculate',()=>{this.key='';this.refreshInput();});this.retryButton.visible=false;
   this.siteSelect=new ComboBox(this.timeGroup);this.siteSelect.setFixedWidth(this.logicalPixelsToPhysical(220));
   this.refreshSites=()=>{this.siteSelect.clear();for(let p of manager.observingSites.sites)this.siteSelect.addItem(p.siteName);this.siteSelect.currentItem=manager.observingSites.active;};
   this.siteSelect.onItemSelected=index=>manager.safe(()=>{try{let value=manager.currentConfiguration();value.observingSites.active=index;value.planning=ABL.copy(value.observingSites.sites[index]);manager.applyConfiguration(value);}finally{this.refreshSites();}});
   this.exportScope=new ComboBox(this.rankGroup);for(let text of ['All displayed rows','Usable rows','Selected rows'])this.exportScope.addItem(text);this.exportScope.adjustToContents();this.exportScope.setFixedWidth();
   this.exportScope.onItemSelected=()=>this.updateExport();
   // Published rows already contain their complete observing windows. Only
   // a selection has a known scope before the rest of the night is ranked.
   // During a replay, wait for the old rows to go and all highlights to return.
   const resultsReady=(scope=0)=>{
      if(!this.night||!this.nodes.length)return false;
      if(this.completedKey===this.key)return true;
      const job=this.job;
      return scope===2&&this.pendingRedraw&&job?.key===this.key&&job.night===this.night&&
         !job.removingRows&&!job.selection.size;
   };
   this.exportScope.toolTip='Add to list uses Results. File exports use highlighted rows first. Click the sole highlighted row again to use Results.';
   const scopedRows=(scope=this.exportScope.currentItem)=>!resultsReady(scope)?[]:this.nodes.filter(n=>
      scope===0||scope===1&&ablHasUsableTime(n.result,this.night.minimumUsableMinutes)||scope===2&&n.selected).map(n=>n.result);
   // File exports follow the visible highlights in ranking order. Keep the
   // chosen Results scope for Add to list and for exports after deselection.
   const exportScope=(selected=this.tree.selectedNodes.length>0)=>selected?2:this.exportScope.currentItem;
   this.exportRows=()=>{
      if(!this.focusOnly.checked)return scopedRows(exportScope());
      if(!resultsReady()||this.nodes.length!==1)return [];
      const row=this.nodes[0].result;
      return row.record.id===displayedId?[row]:[];
   };
   this.updateExport=()=>{
      const selected=this.tree.selectedNodes.length>0;
      const enabled=scope=>resultsReady(scope)&&(scope===0||scope===1&&this.displayedUsableCount>0||scope===2&&selected);
      if(this.exportButton)this.exportButton.enabled=this.focusOnly.checked?this.exportRows().length===1:enabled(exportScope(selected));
      if(this.libraryButton)this.libraryButton.enabled=ablLibraryAvailable()&&this.exportButton.enabled;
      if(this.previewButton)this.previewButton.enabled=this.exportButton.enabled;
      if(this.planListButton)this.planListButton.enabled=enabled(this.exportScope.currentItem);
   };
   const htmlSelected=()=>this.previewFormat?.currentItem===1;
   this.chooseExportPath=()=>{
      const d=new SaveFileDialog;d.caption='Export observing plan';
      const formats=[['Markdown observing report','*.md'],['Self-contained HTML report','*.html']];
      if(htmlSelected())formats.reverse();
      if(ablLibraryAvailable())formats.push(['PixInsight Markdown document','*.xpsm']);
      formats.push(['CSV table','*.csv'],['PDF document','*.pdf']);
      d.filters=formats;
      d.defaultExtension=htmlSelected()?'html':'md';d.overwritePrompt=true;
      d.initialPath='Observing-plan-'+this.date+'.'+d.defaultExtension;
      return manager.executeDialog(d)?d.filePath:'';
   };
   this.exportPlan=(library=false,preview=false)=>{
      if(preview&&(!ablReportViewerAvailable()||library))return false;
      const focusId=()=>this.focusOnly.checked?displayedId:null,focus=focusId();
      this.refreshInput();let rows=this.exportRows();if(!rows.length||focus!==focusId())return false;
      const scope=focus?'Current target only':this.exportScope.itemText(exportScope());
      const night=this.night,key=this.key,minimum=night.minimumUsableMinutes;
      const currentRows=()=>{
         this.refreshInput();
         // An unfinished plan has no completedKey. Verify the actual night
         // and the ordered results again after the destination dialog.
         const live=this.exportRows();
         if(this.key!==key||this.night!==night||night.minimumUsableMinutes!==minimum||focus!==focusId()||
            live.length!==rows.length||live.some((row,i)=>row!==rows[i]))
            throw Error('The plan changed. Review the current results before exporting.');
         const current=new Map(this.records.map(r=>[r.id,r]));
         return rows.map(r=>({...r,record:current.get(r.record.id)??r.record}));
      };
      // Confirm the actual selection before opening either destination
      // dialog. Clearing a single highlight can expose the whole ranking.
      if(rows.length>1){
         const question=new MessageBox('<p>'+(preview?'Preview':'Export')+' <b>'+rows.length+' targets</b> ('+ABL.html(scope)+')?</p>'+
            '<p>For just one target, choose No and click its row.</p>',
            preview?'Preview observing report':library?'Export observing library':'Export observing plan',StdIcon.Question,StdButton.No,StdButton.Yes);
         question.defaultButton=question.escapeButton=0;
         if(manager.executeDialog(question)!==StdButton.Yes)return false;
      }
      if(library){
         const dialog=new ABLNightLibraryDialog(manager,night,rows,scope,currentRows,()=>this.sequence.reportOptions());
         if(!manager.executeDialog(dialog))return false;
         showMessage('Library saved to '+dialog.output+' · Open the .xpsm file in PixInsight on Workspace01.');return true;
      }
      const files=[];
      const path=preview?ablReportTemp(files,htmlSelected()?'.html':'.md'):this.chooseExportPath();if(!path)return false;
      rows=currentRows();
      const ext=File.extractExtension(path).toLowerCase(),report=['.md','.html','.xpsm'].includes(ext);
      const options=report?{...this.sequence.reportOptions(),manager,
         pictures:ABL_REPORT_IMAGES[this.reportImages.currentItem]}:ablPDFOptions(manager.previewPreferences);
      if(preview)options.previewFiles=files;
      const write=()=>ablExportPlan(night,rows,path,scope,options);
      let displayed=false;
      try{
         if(report&&(preview||ext==='.html'||options.pictures.plot||options.pictures.finder)&&rows.length>1){
            const progress=new ABLReportProgress(manager,rows.length,write,preview);
            options.progress=progress.updateProgress;
            const completed=manager.executeDialog(progress);
            if(progress.failure)throw progress.failure;
            if(!completed){showMessage(preview?'Preview cancelled.':'Report export cancelled.');return false;}
         }else manager.withChartPaused(()=>ablBusy(manager,preview?'Preparing report preview…':'Exporting observing plan…',write,false));
         if(preview){
            manager.showReport(path,'Preview · '+night.period.date+' · '+rows.length+(rows.length===1?' target':' targets')+' · '+scope,3,files);
            displayed=true;
            return true;
         }
      }finally{if(!displayed)for(const file of files)ablRemoveCubeTemp(file);}
      if(this.openLastButton&&['.md','.html','.pdf'].includes(ext)){
         this.lastReport=path;this.openLastButton.enabled=true;this.openLastButton.toolTip=path;
         if(this.openAfterExport.checked)manager.safe(()=>this.openLastReport());
      }
      showMessage((ext==='.xpsm'?'Document saved. Open in PixInsight: ':'Plan exported: ')+path+(options.report?' · '+options.report:''));return true;
   };
   this.exportButton=ablButton(this.actionsGroup,'Export plan…',()=>manager.safe(()=>this.exportPlan()),
      'Export highlighted targets or use Results after planning finishes. HTML embeds the charts in one offline file. Markdown keeps them in a separate folder. Reports include site coordinates.');
   this.libraryButton=ablButton(this.actionsGroup,'Export library…',()=>manager.safe(()=>this.exportPlan(true)),
      ablLibraryAvailable()?'Save a library for highlighted targets while planning continues. With no highlights, Results applies once planning finishes.':'Library export requires PixInsight 1.9.6 build 1727 or later.');
   this.libraryButton.enabled=false;
   this.addPlanToList=()=>{
      this.refreshInput();let ids=scopedRows().map(r=>r.record.id);if(!ids.length)return false;
      let d=new ABLListTransferDialog(manager,'add',ids);d.destination.currentItem=1;d.destination.onItemSelected();d.nameEdit.text='Observing night '+this.date;
      if(!manager.executeDialog(d))return false;let result=d.transferResult;
      if(result.changed){manager.doc=result.doc;manager.changed();manager.refreshLists();}
      showMessage('Targets added to '+manager.doc.observingLists[result.destinationId].name+'. Save the collection to retain the grouping.');return true;
   };
   this.planListButton=ablButton(this.actionsGroup,'Add to list…',()=>manager.safe(()=>this.addPlanToList()),'Add the chosen planning results to a new or existing observing list. Other memberships and metadata are retained. Save the collection to keep the grouping.');this.planListButton.enabled=false;
   const addRow=(group,label,width,...controls)=>{
      const row=new HorizontalSizer;row.spacing=6;
      if(label){
         const caption=new Label(group);caption.text=label;caption.setFixedWidth(width);
         row.add(caption);
      }
      for(const control of controls)row.add(control);
      row.addStretch();group.sizer.add(row);
   };
   const timeWidth=this.font.width('Night of:')+2;
   const rankWidth=Math.max(...['Rank by:','Then by:','Results:'].map(s=>this.font.width(s)))+2;
   addRow(this.timeGroup,'Night of:',timeWidth,this.dateEdit,this.dateButton,this.todayButton);
   addRow(this.timeGroup,'Site:',timeWidth,this.siteSelect);
   addRow(this.rankGroup,'Rank by:',rankWidth,this.sort);
   addRow(this.rankGroup,'Then by:',rankWidth,this.thenBy);
   addRow(this.rankGroup,'Results:',rankWidth,this.exportScope);
   const previewActions=[],openActions=[];
   if(ablReportViewerAvailable()){
      this.lastReport='';
      this.previewButton=ablButton(this.actionsGroup,'Preview report',()=>manager.safe(()=>this.exportPlan(false,true)),
         'Preview the selected format with the same targets and images as Export plan.');
      this.previewFormat=new ComboBox(this.actionsGroup);
      this.previewFormat.addItem('Markdown');this.previewFormat.addItem('HTML');
      this.previewFormat.currentItem=0;this.previewFormat.adjustToContents();this.previewFormat.setFixedWidth();
      this.previewFormat.toolTip='Choose the preview format and the initial file type for Export plan. HTML includes the charts in one file.';
      this.openLastReport=()=>manager.showReport(this.lastReport,'Observing report',3);
      this.openLastButton=ablButton(this.actionsGroup,'Open last report',()=>manager.safe(()=>this.openLastReport()),
         'Open the most recent Markdown, HTML or PDF plan exported in this session.');
      this.openLastButton.enabled=false;
      this.openAfterExport=new CheckBox(this.actionsGroup);this.openAfterExport.text='Open after export';
      this.openAfterExport.checked=false;
      this.openAfterExport.toolTip='Show Markdown, HTML and PDF plans and Finder chart PDFs in the Report tab for this session.';
      previewActions.push(this.previewButton,this.previewFormat);
      openActions.push(this.openLastButton,this.openAfterExport);
   }
   addRow(this.actionsGroup,'',0,...previewActions,this.exportButton,this.libraryButton,this.planListButton);
   this.view=ablPlanningViewCombo(this.actionsGroup);
   const imagesLabel=new Label(this.actionsGroup);imagesLabel.text='Report images:';
   this.reportImages=new ComboBox(this.actionsGroup);
   for(const choice of ABL_REPORT_IMAGES)this.reportImages.addItem(choice.label);
   this.reportImages.currentItem=0;this.reportImages.adjustToContents();this.reportImages.setFixedWidth();
   imagesLabel.toolTip=this.reportImages.toolTip='Markdown links to PNG files beside the report. HTML and PixInsight documents embed the images. Choose None for text only. CSV and PDF are unchanged.';
   addRow(this.actionsGroup,'View:',this.font.width('View:')+2,this.view,imagesLabel,this.reportImages);
   addRow(this.actionsGroup,'',0,this.focusOnly,this.stopButton,this.retryButton,...openActions);
   this.timeGroup.sizer.addStretch();this.actionsGroup.sizer.addStretch();
   this.controlsSection.sizer=new HorizontalSizer;this.controlsSection.sizer.spacing=8;
   for(const group of [this.timeGroup,this.rankGroup,this.actionsGroup])this.controlsSection.sizer.add(group);
   this.controlsSection.sizer.addStretch();
   this.tree=new TreeBox(this);this.tree.headerVisible=true;this.tree.rootDecoration=false;this.tree.alternateRowColor=true;this.tree.multipleSelection=true;this.tree.onNodeSelectionUpdated=()=>{if(!this.building)this.updateExport();};this.tree.setMinHeight(this.logicalPixelsToPhysical(160));
   const columns=['Object','Peak in dark','Above minimum','Dark time','Usable','Observation start','Observation end','Moon min','Status'];
   this.tree.numberOfColumns=columns.length;
   columns.forEach((label,i)=>this.tree.setHeaderText(i,label));
   this.tree.toolTip='Double-click a row to open its Finder chart.';
   // The target ID survives a re-ranking that replaces all TreeBox nodes.
   let displayedId='',pendingTableId='',hiddenSelections=new Set;
   // TreeBox can change its selection before onMousePress. Remember the
   // settled highlight from the previous click, key or table rebuild.
   let soleHighlight='',toggleId='',plainClick=false,selectionCleared=false;
   const rememberHighlight=()=>{
      const rows=this.tree.selectedNodes;
      soleHighlight=rows.length===1?rows[0].result.record.id:'';
   };
   this.currentTargetId=()=>displayedId;
   const showTarget=node=>{
      displayedId=node?.result?.record.id||'';
      this.focusOnly.enabled=!this.pendingRedraw&&(!!node||this.focusOnly.checked);
      if(manager.tabs.currentPageIndex===3)manager.updateCubeButton?.();
      this.updatePlot(node?.result||null);
   };
   const setFocusOnly=enabled=>{
      this.focusOnly.checked=enabled;
      if(enabled)this.tree.setFixedHeight(2*this.tree.font.height+this.logicalPixelsToPhysical(40));
      else{this.tree.setVariableHeight();this.tree.setMinHeight(this.logicalPixelsToPhysical(160));}
   };
   this.focusOnly.onCheck=checked=>{
      if(checked)pendingTableId='';
      setFocusOnly(checked&&!!displayedId);
      this.rebuild();
   };
   this.graph=new Control(this);this.graph.setMinSize(this.logicalPixelsToPhysical(620),this.logicalPixelsToPhysical(238));this.graph.mouseTracking=true;
   this.cursorTime=null;this.cursorHeld=false;
   this.resetCursor=()=>{this.cursorHeld=false;this.cursorTime=null;};
   this.scheduleChanged=()=>{
      // Re-read the block under a held cursor after a settings change.
      // If the new plan is empty, make the planner's explanation visible.
      if(this.cursorHeld&&this.sequence.plotSchedule)this.describeTime(this.cursorTime);
      else{this.resetCursor();showMessage();}
      this.graph.update();
   };
   // The live marker needs a repaint only. Never invalidate the ranked plan
   // or recalculate an imaging sequence on a clock tick.
   this.clockTimer=new Timer(20,true,this);
   this.clockTimer.onTimeout=()=>{
      if(this.disposed||manager.tabs.currentPageIndex!==3||!manager.visible||this.view.currentItem===1){this.clockTimer.stop();return;}
      if(this.night&&this.plotResult&&!manager.chartPauseDepth)this.graph.update();
   };
   this.syncClock=()=>{
      this.clockTimer.stop();
      if(!this.disposed&&manager.tabs.currentPageIndex===3&&manager.visible&&this.view.currentItem!==1)this.clockTimer.start();
   };
   this.sequence=new ABLSequencePanel(this);this.sequence.hide();
   const showView=()=>{
      const sequence=this.view.currentItem===1;
      this.resetCursor();this.syncClock();
      this.graph.visible=!sequence;this.sequence.visible=sequence;
      if(this.view.currentItem!==0)this.sequence.showTarget();
      showMessage();this.graph.update();
   };
   this.view.onItemSelected=showView;
   // Defer the report until the tab opens. A manual selection then lasts
   // for this session unless the user applies a different default.
   let appliedDefaultView='altitude';
   this.syncDefaultView=()=>{
      const key=manager.previewPreferences.planningDefaultView;
      if(manager.tabs.currentPageIndex!==3||key===appliedDefaultView)return;
      appliedDefaultView=key;
      const index=ABL_PLANNING_VIEWS.findIndex(view=>view.key===key);
      if(index>=0&&index!==this.view.currentItem){this.view.currentItem=index;showView();}
   };
   const chooseTarget=node=>{
      pendingTableId='';selectionCleared=!node;
      this.selectedId=node?.result?.record.id||'';
      showTarget(node);
   };
   const applySelection=(node,replace)=>{
      // TreeBox can only deselect rows already rebuilt. A plain click or
      // keyboard replacement also supersedes pending highlights. Preserve
      // additive selections and the rows hidden by Show current target only.
      const job=this.job;
      if(replace&&job&&!job.removingRows&&!job.focusId)job.selection.clear();
      rememberHighlight();
      const target=node?.selected?node:this.tree.selectedNodes[0];
      // The native currentNode remains a keyboard anchor after deselection.
      // Keep that anchor out of the plot, process cube and the next refresh.
      chooseTarget(target);
      if(!target&&this.focusOnly.checked){
         setFocusOnly(false);
         if(hiddenSelections.size){this.selectedId=hiddenSelections.values().next().value;selectionCleared=false;}
         this.rebuild();
      }
      this.updateExport();
      this.queueRedraw();
   };
   this.tree.onCurrentNodeUpdated=node=>{if(!this.building&&node)chooseTarget(node);};
   this.tree.onMousePress=(x,y,button,buttons,modifiers)=>{
      plainClick=button===MouseButton.Left&&!modifiers;
      toggleId=plainClick?soleHighlight:'';
      return false;
   };
   this.tree.onNodeClicked=node=>{
      if(this.building||!node?.result)return;
      if(toggleId===node.result.record.id)node.selected=false;
      toggleId='';
      applySelection(node,plainClick);
      plainClick=false;
   };
   this.tree.onKeyRelease=(key,modifiers)=>{
      const replace=!(modifiers&~KeyModifier.SpaceBar)&&[KeyCode.Up,KeyCode.Down,KeyCode.Home,
         KeyCode.End,KeyCode.PageUp,KeyCode.PageDown,KeyCode.Space].includes(key);
      if(!this.building)applySelection(this.tree.currentNode,replace);
      return false;
   };
   this.tree.onNodeActivated=node=>{let id=node?.result?.record.id,n=manager.nodes.find(n=>n.record.id===id);if(n)manager.tree.onNodeActivated(n);};
   this.refreshInput=(entering=false)=>{this.refreshSites();this.setRecords((manager.nodes||[]).map(n=>n.record),manager.selected?.()?.id||'',entering);this.updateExport();};
   this.clearResults=()=>{
      this.job?.workers?.stop();this.job=null;
      this.resetCursor();
      displayedId=soleHighlight=toggleId='';hiddenSelections.clear();this.focusOnly.enabled=false;
      if(this.focusOnly.checked)setFocusOnly(false);
      this.night=null;this.results=[];this.plotResult=null;this.completedKey='';
      if(this.view.currentItem!==0)this.sequence.showTarget();
      this.building=true;try{this.tree.clear();this.nodes=[];this.tree.enabled=true;}finally{this.building=false;}
      if(manager.tabs.currentPageIndex===3)manager.updateCubeButton?.();
      this.graph.update();this.updateExport();
   };
   this.setRecords=(records,selection,entering=false)=>{
      this.records=records;
      // Revisit the Table target on tab entry even if its ID hasn't changed.
      // Ordinary refreshes (including export) respect a choice made in this tab.
      const syncTable=selection!==this.inputSelection||entering&&!!selection;
      const changedTarget=syncTable&&selection!==this.selectedId;
      if(syncTable){this.inputSelection=selection;this.selectedId=selection;pendingTableId=selection;selectionCleared=false;}
      // Display and sequence options reuse the calculated night and ranked results.
      const {plotRange,beforeDuskHours,afterDawnHours,showAirmass,flipEnabled,flipDurationMinutes,...observingLimits}=manager.planningPreferences;
      let positioned=0;
      const key=JSON.stringify([this.date,observingLimits,records.map(r=>{
         const pos=ABL.position(r.object);
         if(Number.isFinite(pos.ra)&&Number.isFinite(pos.dec))++positioned;
         return [r.id,r.designation,r.name,r.band,pos];
      })]);
      if(key!==this.key){this.key=key;this.redrawTimer.stop();this.clearResults();
         this.positioned=positioned;
         showPlanningAction();
         if(manager.planningPreferences.latitude===null||manager.planningPreferences.longitude===null){this.pendingRedraw=false;showPlanStatus(manager.observingSites.warning||'Set your observing site in Configuration → Observing to plan the objects shown in Table.');return;}
         if(!ABL.validDate(this.date)){this.pendingRedraw=false;showPlanStatus('Enter the evening date as YYYY-MM-DD.');return;}
         if(!records.length){this.pendingRedraw=false;showPlanStatus('No objects shown in Table. Adjust its list or filters to plan targets.');return;}
         this.pendingRedraw=true;showPlanStatus('Ready to plan '+records.length+' objects shown in Table.');this.queueRedraw();
      }else if(this.night){
         const resetFocus=this.focusOnly.checked&&changedTarget;
         if(resetFocus)setFocusOnly(false);
         if(resetFocus||this.displayedUsableOnly!==manager.previewPreferences.planningUsableOnly||this.night.minimumUsableMinutes!==manager.previewPreferences.minimumUsableMinutes)this.rebuild();
         else if(!this.job?.removingRows)this.selectCurrent();
      }
   };
   const planningVisible=()=>this.pendingRedraw&&!this.disposed&&manager.tabs.currentPageIndex===3&&manager.visible;
   this.queueRedraw=()=>{
      if(planningVisible()&&!manager.chartPauseDepth&&!this.redrawTimer.isRunning){
         this.redrawTimer.interval=.01;this.redrawTimer.start();
      }
   };
   this.activate=(returning=false)=>{this.refreshInput(!returning);this.syncDefaultView();this.syncClock();this.queueRedraw();};
   this.step=(budget=25)=>{
      if(!this.pendingRedraw||this.disposed)return;
      try{
         if(!this.job)this.job={key:this.key,night:ablPlanningNight(this.date,manager.planningPreferences),total:this.records.length,index:0,results:[],selection:new Set};
         let job=this.job,deadline=Date.now()+budget;showPlanningAction(this.stopButton);
         while(job.night.times.length<job.night.count&&Date.now()<deadline)ablPlanningSample(job.night);
         if(job.night.times.length<job.night.count){showPlanStatus('Calculating local Sun and Moon positions…');return;}
         if(!this.night){
            this.night=job.night;this.results=job.results;this.initPublication(job);
            const count=ablPlanningWorkerCount(this.positioned);
            if(count)job.workers=new ABLPlanningWorkers(job.night,count);
         }
         if(job.removingRows||job.published<job.index&&(job.index===job.total||Date.now()>=job.nextUpdate)){
            this.publishRows(job,deadline);
            return;
         }
         // Show the first few rows without waiting for the workers to warm
         // up. Subsequent batches feed the same publication and replay path.
         const firstRows=job.workers?4:job.total;
         if(job.index>=firstRows&&job.workers){
            const before=job.index;
            try{
               job.workers.step(job,this.records,deadline);
               if(!this.nodes.length&&job.index>before)job.nextUpdate=0;
            }catch(e){
               job.workers.stop();job.workers=null;
               console.warningln('Observing night: continuing on the main thread. '+String(e.message||e));
            }
            return;
         }
         while(job.index<firstRows&&Date.now()<deadline){
            const result=ablPlanningTarget(job.night,this.records[job.index++]);
            delete result.curve;job.results.push(result);
            if(!this.nodes.length&&(!this.displayedUsableOnly||ablHasUsableTime(result,this.night.minimumUsableMinutes)))job.nextUpdate=0;
         }
      }catch(e){this.pendingRedraw=false;this.clearResults();showPlanningAction(this.retryButton);showPlanStatus('Planning unavailable: '+String(e.message||e));}
   };
   // A periodic timer keeps the remaining batches moving even if a click or
   // a focus change interrupts a tick. Yield between slices and during dialogs.
   this.redrawTimer=new Timer(.01,true,this);
   this.redrawTimer.onTimeout=()=>{
      if(!planningVisible()){this.redrawTimer.stop();return;}
      if(manager.chartPauseDepth||!manager.enabled)return;
      // The visible script dialog can lose active-window status while its
      // tab stays open. Slow down in the background without blocking completion.
      const interval=manager.isActiveWindow ? .01 : .1;
      if(this.redrawTimer.interval!==interval)this.redrawTimer.interval=interval;
      this.step();
      if(!this.pendingRedraw)this.redrawTimer.stop();
   };
   this.selectCurrent=()=>{
      const current=this.tree.currentNode,id=pendingTableId||this.selectedId;
      let node=null;
      if(id)node=current?.result?.record.id===id?current:this.nodes?.find(n=>n.result.record.id===id);
      // A filtered-out Table target can become visible again after changing
      // the observing limits. Keep it separate from the fallback graph row.
      if(!node&&!this.pendingRedraw&&id&&id===this.inputSelection)pendingTableId=id;
      const fromTable=!!node&&!!pendingTableId;
      // A new leader can be inserted between batches. Refreshing for export
      // must not move an existing highlight onto that different target.
      if(!id&&this.pendingRedraw&&current?.selected&&current.result.record.id===displayedId)node=current;
      if(!node&&!selectionCleared&&(!this.pendingRedraw||!id))node=this.nodes?.[0];
      const changed=node&&node.result.record.id!==displayedId;
      if(node&&(node!==current||changed||fromTable)){
         // Use the same native row highlight as Table. Move a single highlight
         // with the plot, but preserve explicit multi-selections and deselections
         // when TreeBox recreates the rows for the same target.
         const selected=this.tree.selectedNodes,wasSelected=node.selected;
         const follow=changed&&(!selected.length||selected.length===1&&selected[0].result.record.id===displayedId);
         this.building=true;
         try{
            this.tree.currentNode=node;
            if(follow){
               if(selected.length)selected[0].selected=false;
               node.selected=true;
            }else{
               node.selected=fromTable||wasSelected;
               for(const n of selected)n.selected=true;
            }
            this.tree.setNodeIntoViewport(node);
            if(fromTable)pendingTableId='';
         }finally{this.building=false;}
      }
      // An explicitly chosen target may still be waiting for its calculation.
      if(fromTable||!this.pendingRedraw)this.selectedId=node?.result.record.id||'';
      rememberHighlight();
      showTarget(node);
   };
   const altitudeHeading=p=>p.horizonEnabled?'Clear horizon':'Above '+p.minAltitude+'°';
   const insertRow=(r,index,selected)=>{
      const p=this.night.preferences,period=this.night.period,n=new TreeBoxNode;
      const cells=[ABL.objectHeading(r.record.designation,r.record.name),r.peak?r.peak.value.toFixed(1)+'° · '+ablPlanningTime(r.peak.time,period):'—',r.missing?'—':ablPlanningHours(p.horizonEnabled?r.clear:r.above),r.missing?'—':ablPlanningHours(r.dark),r.missing?'—':ablPlanningHours(r.usable),
         r.best?ablPlanningTime(r.best[0],period):'—',r.best?ablPlanningTime(r.best[1],period):'—',
         r.moonMinimum!==null?r.moonMinimum.toFixed(1)+'°':r.dark?'Moon down':'—',r.status];
      n.result=r;
      for(let i=0;i<cells.length;++i)n.setText(i,cells[i]);
      this.tree.insert(index,n);this.nodes.splice(index,0,n);
      if(selected)n.selected=true;
      return cells;
   };
   const updateSummary=usableCount=>{
      const p=this.night.preferences,period=this.night.period,dark=ablPlanningDuration(this.night.darkIntervals);
      planText=(p.siteName||'Observing site')+' · '+p.latitude.toFixed(3)+'°, '+p.longitude.toFixed(3)+'° · '+this.date+' → '+ablPlanningLocalISO(period.end,period).slice(0,10)+' · '+ablPlanningTimeContext(period)+'\n'+usableCount+' / '+this.results.length+' targets usable (minimum '+ablMinimumTimeText(this.night.minimumUsableMinutes)+') · Darkness '+ablPlanningHours(dark)+' (Sun ≤ '+p.sunAltitude+'°) · Altitude ≥ '+p.minAltitude+'°'+(p.horizonEnabled?' + horizon':'')+' · '+ablSiteMoonLimitText(p);
   };
   const rowPadding=this.logicalPixelsToPhysical(18),nameWidth=this.logicalPixelsToPhysical(320),rowFont=this.tree.font;
   this.initPublication=job=>{
      this.displayedUsableOnly=manager.previewPreferences.planningUsableOnly;
      this.night.minimumUsableMinutes=manager.previewPreferences.minimumUsableMinutes;
      this.tree.setHeaderText(2,altitudeHeading(this.night.preferences));
      job.widths=columns.map((_,i)=>rowFont.width(this.tree.headerText(i))+rowPadding);
      for(let i=0;i<columns.length;++i)this.tree.setColumnWidth(i,job.widths[i]);
      job.focusId=this.focusOnly.checked?this.selectedId:'';
      job.published=0;job.usable=0;job.displayedUsable=0;job.nextUpdate=0;
   };
   this.publishRows=(job,deadline)=>{
      // Keep established TreeBox nodes (and their selection). Insert after
      // equal keys to preserve the same stable ordering as a full sort.
      let remaining=32;
      const previousWidths=job.widths.slice();
      this.building=true;
      try{
         // Remove rows from the previous ranking within the insertion budget.
         // Remove the focused row last so TreeBox cannot select a neighbour
         // before we have recorded that neighbour's own selection state.
         if(job.removingRows){
            const focus=this.tree.currentNode;
            while(this.nodes.length&&remaining>0&&Date.now()<deadline){
               const last=this.nodes.length-1,index=last>0&&this.nodes[last]===focus?last-1:last;
               const node=this.nodes[index];
               if(node.selected)job.selection.add(node.result.record.id);
               this.tree.remove(index);this.nodes.splice(index,1);--remaining;
            }
            job.removingRows=this.nodes.length>0;
            if(!job.removingRows)this.tree.enabled=true;
         }
         const limit=Math.min(job.index,job.published+remaining);
         while(!job.removingRows&&job.published<limit&&Date.now()<deadline){
            const r=job.results[job.published++],minimum=this.night.minimumUsableMinutes;
            if(r.usable>0)r.status=ablPositiveTimeStatus(r,minimum);
            const usable=ablHasUsableTime(r,minimum);
            if(usable)++job.usable;
            else if(this.displayedUsableOnly)continue;
            if(job.focusId&&r.record.id!==job.focusId)continue;
            if(usable)++job.displayedUsable;
            let lo=0,hi=this.nodes.length;
            while(lo<hi){const mid=Math.floor((lo+hi)/2);if(compareRows(r,this.nodes[mid].result)<0)hi=mid;else lo=mid+1;}
            const cells=insertRow(r,lo,job.selection.delete(r.record.id));
            for(let i=0;i<cells.length;++i){
               let width=rowFont.width(cells[i])+rowPadding;
               if(i===0)width=Math.min(nameWidth,width);
               if(width>job.widths[i])job.widths[i]=width;
            }
         }
         // Measure new cells only. Asking TreeBox to fit a column would
         // traverse every previous row again, even in a small timer slice.
         for(let i=0;i<columns.length;++i)if(job.widths[i]>previousWidths[i]&&job.widths[i]>this.tree.columnWidth(i))this.tree.setColumnWidth(i,job.widths[i]);
      }finally{this.building=false;}
      const caughtUp=!job.removingRows&&job.published===job.index;
      if(caughtUp&&job.index===job.total){
         this.completedKey=job.key;this.job=null;this.pendingRedraw=false;showPlanningAction();
         // IDs left over from the replay belong to rows hidden by focus.
         // Restore them on the next replay without selecting the plotted row.
         hiddenSelections=job.focusId?job.selection:new Set;
         this.displayedUsableCount=job.displayedUsable;updateSummary(job.usable);
      }else if(job.removingRows)planText='Updating table…';
      else planText=job.index===job.total?'Updating table: '+job.published+' / '+job.index+' targets…':
         'Planning '+job.index+' / '+job.total+' objects…'+(job.workers?' · Up to '+job.workers.count+' workers':'');
      if(caughtUp){
         this.selectCurrent();
         // Later batches can move a previously plotted target off screen.
         if(!this.pendingRedraw&&this.tree.currentNode)this.tree.setNodeIntoViewport(this.tree.currentNode);
         job.nextUpdate=Date.now()+(job.workers?250:750);
      }
      else showMessage();
      this.updateExport();
   };
   this.rebuild=()=>{
      if(!this.night)return;
      if(this.focusOnly.checked){
         const current=this.results.find(r=>r.record.id===this.selectedId);
         if(!current||manager.previewPreferences.planningUsableOnly&&!ablHasUsableTime(current,manager.previewPreferences.minimumUsableMinutes))
            setFocusOnly(false);
      }
      this.focusOnly.enabled=false;
      // A completed plan already has every result. Start its publication at
      // row zero, with the calculation cursor at the end of the cached night.
      if(!this.job){
         const count=this.results.length;
         this.job={key:this.key,night:this.night,results:this.results,total:count,index:count,selection:hiddenSelections};
      }
      const job=this.job;
      this.pendingRedraw=true;this.completedKey='';
      job.removingRows=this.nodes.length>0;this.tree.enabled=!job.removingRows;
      this.updateExport();
      this.initPublication(job);this.publishRows(job,Date.now()+25);
      this.queueRedraw();
   };
   this.updatePlot=(row=this.results.find(r=>r.record.id===this.selectedId))=>{
      const previous=this.plotResult;
      if(!row||row.missing||!this.night)this.plotResult=null;
      else if(this.plotResult?.record!==row.record){
         this.plotResult=ablPlanningTarget(this.night,row.record);
         // Derive overlays once for the selected row, never for the full list.
         this.plotResult.airmass=this.plotResult.curve.altitudes.map(ablRelativeAirmass);
      }
      if(this.plotResult!==previous)this.resetCursor();
      if(this.view.currentItem!==0&&this.plotResult!==previous)this.sequence.showTarget();
      targetText=row?row.missing?'Enter coordinates in Edit object to plan this target.':row.windows.length?'Usable (local): '+row.windows.map(w=>ablPlanningRange(w,this.night.period,true)).join(' · '):row.status+'. Try another night or adjust the observing limits.':'Select a planning row to inspect its altitude curve.';
      if(row)targetText=ablTargetMoonLimitText(row)+' · '+targetText;
      else if(!this.pendingRedraw&&this.night&&manager.previewPreferences.planningUsableOnly&&!this.nodes.length){
         const minimum=this.night.minimumUsableMinutes;
         targetText=(minimum?'No target has at least '+ablMinimumTimeText(minimum)+' of usable time.':'No target has any usable time.')+' Clear “Usable targets only” in Configuration → Observing to see each target’s status.';
      }
      if(pendingTableId&&!this.pendingRedraw&&this.displayedUsableOnly){
         const hidden=this.results.find(r=>r.record.id===pendingTableId);
         if(hidden){
            const showing=row?' Showing '+ABL.objectHeading(row.record.designation,row.record.name)+'.':'';
            targetText=ABL.objectHeading(hidden.record.designation,hidden.record.name)+' hidden by “Usable targets only” ('+hidden.status+').'+showing+'\n'+targetText;
         }
      }
      if(this.cursorTime!==null){
         const range=ablPlanningPlotRange(this.night,manager.planningPreferences);
         if(this.cursorTime<range.start||this.cursorTime>range.end)this.resetCursor();
      }
      if(this.cursorTime!==null)this.describeTime(this.cursorTime);else showMessage();
      this.graph.update();
   };
   this.plotFrame=(now=Date.now())=>ablNightFrame(this.night,this.plotResult,manager.planningPreferences,
      this.view.currentItem===2,this.sequence.plotSchedule,this.graph,this.font,v=>this.logicalPixelsToPhysical(v),now);
   this.describeTime=time=>{
      const night=this.night,curve=this.plotResult.curve;
      const degrees=values=>ablPlanningAt(values,time,night).toFixed(1)+'°';
      const containsTime=([start,end])=>start<=time&&time<=end;
      let status='Outside darkness';
      if(night.darkIntervals.some(containsTime))
         status=this.plotResult.windows.some(containsTime)?'Dark · target usable':'Dark · target unusable';
      if(this.view.currentItem===2){
         const schedule=this.sequence.plotSchedule,b=ablFilterBlockAt(schedule,time);
         const pause=schedule?.pauses?.find(([start,end])=>time>=start&&time<end);
         const wait=schedule?.waits?.find(([start,end])=>time>=start&&time<end);
         const clock=t=>ablSequenceLocal(t,night.period)[1];
         if(pause)status='Meridian flip · '+clock(pause[0])+'–'+clock(pause[1]);
         else if(wait)status='Waiting for meridian flip · '+clock(wait[0])+'–'+clock(wait[1]);
         else if(b){
            status=b.filter.name+' · '+b.frames+' × '+b.filter.seconds+' s · '+clock(b.start)+'–'+clock(b.end)+
               (time>=schedule.finish?' · Overrun':'');
         }else if(this.plotResult.windows.some(containsTime))status='Usable · unscheduled';
      }
      let detail=ablSequenceLocal(time,night.period).join(' ')+' local · '+status+' · Target '+degrees(curve.altitudes);
      if(manager.planningPreferences.showAirmass){
         const mass=ablRelativeAirmass(ablPlanningAt(curve.altitudes,time,night));
         detail+=' · Airmass '+(mass===null?'—':mass.toFixed(2));
      }
      detail+=' · Moon '+degrees(night.moonAltitudes)+' · Sun '+degrees(night.sunAltitudes)+' · Moon separation '+degrees(curve.separations);
      if(night.preferences.horizonEnabled){
         const index=(time-night.period.start)/night.step,i=Math.floor(index),a=curve.azimuths[i],b=curve.azimuths[i+1]??a;
         const az=(a+(index-i)*(((b-a+540)%360)-180)+360)%360;
         detail+=' · Az '+az.toFixed(1)+'° · Horizon '+ablHorizonAltitude(night.preferences.horizonPoints,az).toFixed(1)+'°';
      }
      showMessage(detail+(this.cursorHeld?' · Click to release':' · Click to hold'));
   };
   this.graph.onMouseMove=(px,py)=>{
      if(this.cursorHeld||!this.plotResult||!this.night)return;
      const plot=this.plotFrame();
      if(px<plot.left||px>plot.left+plot.width||py<plot.legend.bottom||py>plot.top+plot.height){
         this.graph.onLeave();return;
      }
      this.cursorTime=plot.timeAt(px);this.describeTime(this.cursorTime);this.graph.update();
   };
   this.graph.onMousePress=(px,py,button)=>{
      if(button!==MouseButton.Left||!this.plotResult||!this.night)return;
      if(this.cursorHeld){this.resetCursor();showMessage();this.graph.update();return;}
      this.graph.onMouseMove(px,py);
      if(this.cursorTime!==null){this.cursorHeld=true;this.describeTime(this.cursorTime);this.graph.update();}
   };
   this.graph.onLeave=()=>{
      if(!this.cursorHeld){this.cursorTime=null;showMessage();this.graph.update();}
   };
   this.graph.onPaint=()=>{
      let g=new Graphics(this.graph);try{
         g.fillRect(this.graph.boundsRect,new Brush(0xff171d25));g.font=this.font;g.pen=new Pen(0xffcbd3dc);
         if(!this.night||!this.plotResult){g.drawText(this.logicalPixelsToPhysical(18),this.logicalPixelsToPhysical(30),'Select a target with coordinates to display its night.');return;}
         const night=this.night,r=this.plotResult,plot=this.plotFrame();
         ablDrawNightPlot(g,night,r,plot,this.sequence.plotSchedule,v=>this.logicalPixelsToPhysical(v),this.cursorTime,this.cursorHeld);
      }finally{g.end();}
   };
   this.sizer=new VerticalSizer;this.sizer.margin=10;this.sizer.spacing=8;this.sizer.add(this.controlsBar);this.sizer.add(this.controlsSection);this.sizer.add(this.tree,50);this.sizer.add(this.graph,50);this.sizer.add(this.sequence,50);this.sizer.add(this.message);
   this.dispose=()=>{this.disposed=true;this.pendingRedraw=false;this.redrawTimer.stop();this.clockTimer.stop();this.job?.workers?.stop();this.job=null;this.night=null;this.results=[];this.plotResult=null;};
}}


// Configuration owns temporary controls and proposed values. Cancel leaves
// previews, local preferences and collection metadata untouched.
class ABLConfigurationDialog extends Dialog { constructor(manager){
   super(manager);this.windowTitle='Configuration — '+ABL_TITLE;this.autoDefaultButton=false;
   this.doc=ABL.newDocument();ABL.config(this.doc).constellationMonths=ABL.copy(ABL.config(manager.doc).constellationMonths);
   this.outlinePath=manager.contourPath;this.outlineState=ablContourFileState(this.outlinePath);
   this.error=e=>manager.error(e);this.loadingChart=false;
   this.chartPresets=ABL.copy(manager.chartPresets);this.activeChartPreset=manager.finderPage.activeChartPreset;
   this.tabs=new TabBox(this);this.finderTab=new Control(this.tabs);this.dssTab=new Control(this.tabs);this.generalTab=new Control(this.tabs);
   this.tabs.addPage(this.finderTab,'Finder chart');this.tabs.addPage(this.dssTab,'DSS survey image');this.tabs.addPage(this.generalTab,'General');
   this.observingTab=new Control(this.tabs);this.tabs.addPage(this.observingTab,'Observing');
   this.imagingTab=new Control(this.tabs);this.tabs.addPage(this.imagingTab,'Imaging plan');
   this.imagingTab.sizer=new VerticalSizer;this.imagingTab.sizer.margin=10;this.imagingTab.sizer.spacing=8;
   this.imagingRows={};
   const presetsGroup=ablGroup(this.imagingTab,'Exposure times (seconds)');
   const presetsRow=new HorizontalSizer;presetsRow.spacing=8;
   this.exposureChoices=new Edit(presetsGroup);
   this.exposureChoices.text=manager.previewPreferences.imaging.exposures.join(', ');
   this.exposureChoices.toolTip='Whole seconds separated by commas or spaces, in menu order. You can still enter any exposure in the planner.';
   this.resetChoices=ablButton(presetsGroup,'Reset list',()=>{this.exposureChoices.text=ABL_EXPOSURES.join(', ');});
   presetsRow.add(this.exposureChoices,100);presetsRow.add(this.resetChoices);
   presetsGroup.sizer.add(presetsRow);this.imagingTab.sizer.add(presetsGroup);
   for(const [title,modes] of [['Broadband',['RGBL','RGB']],['Narrowband',['HSO','HSOL','HO','HOL']]]){
      const group=ablGroup(this.imagingTab,title+' · integration ratios');
      for(const mode of modes){
         const pref=manager.previewPreferences.imaging[mode],row=new HorizontalSizer;row.spacing=6;
         const label=(text,width)=>{const l=new Label(group);l.text=text;l.setFixedWidth(this.font.width(width)+this.logicalPixelsToPhysical(8));row.add(l);};
         label(Array.from(mode).join('–'),'H–S–O–L');
         label('Start with','Start with');
         const first=new ComboBox(group);
         for(const name of mode)first.addItem(name);
         first.currentItem=mode.indexOf(pref.start);row.add(first);row.addSpacing(16);
         const weights=Array.from(mode,(name,i)=>{
            label(name,'W');
            const value=new SpinBox(group);value.setRange(1,999);value.value=pref.weights[i];
            value.toolTip='Relative integrated time for '+name+'.';
            row.add(value);return value;
         });
         row.addStretch();group.sizer.add(row);this.imagingRows[mode]={first,weights};
      }
      this.imagingTab.sizer.add(group);
   }
   const schedule=ablGroup(this.imagingTab,'Scheduling');
   this.cut=new CheckBox(schedule);this.cut.text='Cut final round';
   this.cut.checked=manager.previewPreferences.imaging.cut;
   this.cut.toolTip='Reduce the last round proportionally. Round L to a whole frame. Skip the round if no balanced group fits. Clear to finish full rounds with automatic times.';
   this.optimize=new CheckBox(schedule);this.optimize.text='R, then G in twilight';
   this.optimize.checked=manager.previewPreferences.imaging.twilight;
   this.optimize.toolTip='For broadband, prefer R, then G above −18° Sun altitude. Rotate available filters in darkness.';
   this.narrowTwilight=new CheckBox(schedule);this.narrowTwilight.text='S II, then Hα in twilight';
   this.narrowTwilight.checked=manager.previewPreferences.imaging.narrowTwilight;
   this.narrowTwilight.toolTip='Keep O III and L entirely at Sun altitude ≤ −18°. Use Hα alone without S II. Short dark windows can change the ratios.';
   schedule.sizer.add(this.cut);schedule.sizer.add(this.optimize);schedule.sizer.add(this.narrowTwilight);
   this.imagingTab.sizer.add(schedule);
   const reserve=new HorizontalSizer;reserve.spacing=10;
   this.overhead=new NumericEdit(schedule);this.overhead.label.text='Imaging operations (%)';
   this.overhead.setRange(0,99);this.overhead.setPrecision(1);this.overhead.fixed=true;
   this.overhead.edit.setFixedWidth(this.logicalPixelsToPhysical(60));
   this.overhead.setValue(manager.previewPreferences.imaging.overhead);
   this.overhead.toolTip='Reserve this percentage of usable time for operations. An enabled meridian flip uses this allowance first. At 0% only the flip pause remains.';
   this.reserveTime=new Label(schedule);
   const page=manager.planningPage;
   let session;
   if(page.night&&page.plotResult){
      try{session=ablSessionWindows(page.plotResult,page.night.period,ablSessionTimeValue(page.sequence.startTime),ablSessionTimeValue(page.sequence.endTime));}
      catch(e){session=null;}
   }
   const updateReserve=()=>{
      if(!session?.usable||!this.flipMarker||this.activeSite!==manager.observingSites.active){
         this.reserveTime.text='Select a usable session to see the equivalent in minutes.';return;
      }
      const flips=ablMeridianFlips(page.plotResult,this.flipValues());
      const {reserved,flipTime}=ablSessionBudget(session,this.overhead.value,flips);
      this.reserveTime.text=ablOverheadMinutes(reserved)+' reserved'+
         (flipTime?' including '+ablOverheadMinutes(flipTime)+' for the flip':' for the selected session');
   };
   this.overhead.onValueUpdated=updateReserve;
   reserve.add(this.overhead);reserve.add(this.reserveTime);reserve.addStretch();schedule.sizer.add(reserve);
   const imagingHint=new Label(this.imagingTab);imagingHint.wordWrapping=true;
   imagingHint.setFixedWidth(this.logicalPixelsToPhysical(620));
   imagingHint.text='Ratios specify integrated time. By default L matches the other channels combined. Narrowband L can be a dual- or tri-band filter. Balance round resets manual counts. Twilight options can override the starting filter.';
   this.imagingTab.sizer.add(imagingHint);this.imagingTab.sizer.addStretch();
   this.imagingValues=()=>({cut:this.cut.checked,twilight:this.optimize.checked,narrowTwilight:this.narrowTwilight.checked,overhead:this.overhead.value,
      exposures:ablExposureChoices(this.exposureChoices.text),...Object.fromEntries(ABL_SEQUENCE_MODES.map(mode=>{
      const row=this.imagingRows[mode];
      return [mode,{weights:row.weights.map(box=>box.value),start:mode[row.first.currentItem]}];
   }))});
   this.startupGroup=ablGroup(this.generalTab,'Startup');
   this.rememberCollection=new CheckBox(this.startupGroup);this.rememberCollection.text='Remember last opened or saved collection';this.rememberCollection.checked=manager.rememberCollection;
   this.rememberCollection.toolTip='Off by default. When enabled, successful Open, Save and Save as operations remember the collection path for normal startup. This independent preference is stored in PixInsight settings alongside the filename. It does not save unsaved object edits. Explicit process-instance paths still open their specified collection.';
   this.startupHint=new Label(this.startupGroup);this.startupHint.wordWrapping=true;this.startupHint.setFixedWidth(this.logicalPixelsToPhysical(510));
   this.startupHint.text='Off starts with an empty collection. On reopens the last opened or saved file. Turning this off clears the remembered path, leaving the current collection open.';
   this.startupGroup.sizer.add(this.rememberCollection);this.startupGroup.sizer.add(this.startupHint);
   this.pdfGroup=ablGroup(this.generalTab,'PDF export');
   this.pdfCompleteFonts=new CheckBox(this.pdfGroup);this.pdfCompleteFonts.text='Embed complete fonts in PDF';this.pdfCompleteFonts.checked=manager.previewPreferences.pdfCompleteFonts;
   this.pdfCompleteFonts.toolTip='Include additional characters for editing text later. Only matching fonts that permit editable embedding are included in full. This can increase file size.';
   this.pdfUseLiberation=new CheckBox(this.pdfGroup);this.pdfUseLiberation.text='Use Liberation fonts for editing';this.pdfUseLiberation.checked=manager.previewPreferences.pdfUseLiberation;
   this.pdfUseLiberation.toolTip='Render PDF text in Liberation Sans or Liberation Serif when the original fonts are difficult to embed. This changes the lettering in the PDF only. The same embedding checks apply.';
   this.pdfCompleteFonts.onCheck=checked=>{this.pdfUseLiberation.enabled=checked;};
   this.pdfUseLiberation.enabled=this.pdfCompleteFonts.checked;
   const pdfHint=new Label(this.pdfGroup);pdfHint.text='Applies to Finder charts and observing plans. Embed complete fonts to edit text later.';
   const pdfFamily=new HorizontalSizer;pdfFamily.addSpacing(this.logicalPixelsToPhysical(18));pdfFamily.add(this.pdfUseLiberation);pdfFamily.addStretch();
   this.pdfGroup.sizer.add(pdfHint);this.pdfGroup.sizer.add(this.pdfCompleteFonts);this.pdfGroup.sizer.add(pdfFamily);
   this.finderGroup=ablGroup(this.finderTab,'Appearance and coverage');this.dssGroup=ablGroup(this.dssTab,'DSS survey image');
   const optionWidth=this.logicalPixelsToPhysical(118),labelWidth=Math.max(this.font.width('Survey field (arcmin):'),this.font.width('Constellation labels:'))+this.logicalPixelsToPhysical(8);
   const widthEdit=(group,label,min,value)=>{let edit=new NumericEdit(group);edit.label.text=label;edit.label.setFixedWidth(labelWidth);edit.sizer.spacing=6;edit.fixed=true;edit.autoEditWidth=false;edit.setRange(min,120);edit.setPrecision(2);edit.setValue(value);edit.edit.setFixedWidth(this.logicalPixelsToPhysical(85));return edit;};
   this.skyCoverage=widthEdit(this.finderGroup,'Sky coverage (°):',.1,manager.previewPreferences.sky.coverage);
   this.surveyField=widthEdit(this.dssGroup,'Survey field (arcmin):',5,manager.previewPreferences.dss.coverage);
   this.skyFit=new CheckBox(this.finderGroup);this.skyFit.text='Fit object size';this.skyFit.checked=manager.previewPreferences.sky.fitObjectSize;
   this.showApparentSize=new CheckBox(this.finderGroup);this.showApparentSize.text='Show apparent size';this.showApparentSize.checked=manager.previewPreferences.sky.showApparentSize;
   this.showApparentSize.toolTip='Shade each target at its saved angular size without changing sky coverage. A single diameter gives a circle. A dashed ellipse means the position angle is unknown.';
   this.dssFit=new CheckBox(this.dssGroup);this.dssFit.text='Fit object size';this.dssFit.checked=manager.previewPreferences.dss.fitObjectSize;
   this.skyFit.toolTip='Fit sky coverage to six times the apparent major diameter, within 0.1–120 degrees.';
   this.dssFit.toolTip='Fit the DSS width to 1.5 times the apparent major diameter. Objects larger than 120 arcminutes always use the maximum field.';
   this.skyCoverage.toolTip='Preferred Finder width for every target, 0.1–120 degrees. When fitting is enabled this is the fallback for unknown sizes.';
   this.surveyField.toolTip='Preferred square DSS width for every target, 5–120 arcminutes. Fitting uses the target size when available; larger targets always use 120 arcminutes without replacing this preference.';
   this.styleSelect=new ComboBox(this.finderGroup);this.styleSelect.values=['modern-editorial','vintage-atlas','observing-atlas'];
   for(let key of this.styleSelect.values)this.styleSelect.addItem(ablChartStyle(key).name);
   this.styleSelect.currentItem=this.styleSelect.values.indexOf(manager.previewPreferences.sky.style);
   this.styleSelect.toolTip='Modern Editorial uses a dark sky and sans-serif labels. Vintage Atlas uses warm paper, sepia ink and serif labels. Observing Atlas uses white paper, black stars and colored astronomical symbols.';
   this.constellationLabels=new ComboBox(this.finderGroup);this.constellationLabels.values=['auto','full','abbreviated'];
   for(const name of ['Automatic','Full names','Abbreviations'])this.constellationLabels.addItem(name);
   this.constellationLabels.currentItem=this.constellationLabels.values.indexOf(manager.previewPreferences.sky.constellationLabels);
   this.constellationLabels.toolTip='Automatic keeps full names where they fit and uses IAU abbreviations such as UMa and CVn in crowded areas. Constellation labels appear on fields of 5° or wider.';
   this.labelDensity=new ComboBox(this.finderGroup);this.labelDensity.values=['sparse','normal','detailed'];
   for(let name of ['Sparse','Normal','Detailed'])this.labelDensity.addItem(name);
   this.labelDensity.currentItem=this.labelDensity.values.indexOf(manager.previewPreferences.sky.labelDensity);
   this.labelDensity.toolTip='Control the number and spacing of labels without hiding object markers.';
   this.inset=new CheckBox(this.finderGroup);this.inset.text='Close-up inset';this.inset.checked=manager.previewPreferences.sky.inset;
   this.inset.toolTip='Add a separate square close-up beside the overview, using the same style, catalogs and details.';
   this.insetField=widthEdit(this.finderGroup,'Coverage (°):',.1,manager.previewPreferences.sky.insetDegrees);
   this.insetField.toolTip='Preferred close-up width for all targets. If it is too large for the current overview, that chart uses half the overview width without changing this preference.';
   this.projection=new ComboBox(this.finderGroup);this.projection.values=['auto','gnomonic','stereographic'];
   for(let name of ['Automatic','Gnomonic','Stereographic'])this.projection.addItem(name);
   this.projection.currentItem=this.projection.values.indexOf(manager.previewPreferences.sky.projection);
   this.projection.toolTip='Automatic uses Gnomonic up to 20° and Stereographic above 20° to reduce stretching in wide views. The close-up is chosen independently. Manual choices apply to both. Sky coverage remains the actual horizontal angular width.';
   this.appearanceColumn=new Control(this.finderGroup);this.appearanceColumn.sizer=new VerticalSizer;this.appearanceColumn.sizer.spacing=6;
   const appearance=manager.previewPreferences.sky;
   this.starCatalog=new ComboBox(this.finderGroup);this.starCatalog.values=Object.keys(ABL.STAR_CATALOGS);
   for(const key of this.starCatalog.values)this.starCatalog.addItem(ABL.STAR_CATALOGS[key]);
   this.starCatalog.currentItem=this.starCatalog.values.indexOf(appearance.starCatalog);
   this.starCatalog.toolTip='Automatic tries Gaia DR4 BVR, DR4 and DR4/SP before older catalogs. An unavailable choice falls back to Automatic. Bundled only uses named and bright stars without querying Gaia. The chart reports the source used.';
   this.autoStarLimit=new CheckBox(this.finderGroup);this.autoStarLimit.text='Automatic limit';this.autoStarLimit.checked=appearance.autoStarLimit;
   this.starMagnitude=widthEdit(this.finderGroup,'Faintest star (mag):',0,appearance.starMagnitude);
   this.starMagnitude.setRange(0,19.5);this.starMagnitude.setPrecision(1);
   this.autoStarLimit.toolTip=this.starMagnitude.toolTip='Automatic adjusts to field width and star density. Clear to choose a limit from 0 to 19.5. Higher values show fainter stars. Wide fields and catalog depth can reduce the limit shown on each map.';
   this.milkyWay=new CheckBox(this.appearanceColumn);this.milkyWay.text='Milky Way shading';this.milkyWay.checked=appearance.milkyWay;this.milkyWay.enabled=ablMilkyWayAvailable();
   this.milkyWay.toolTip='Shade integrated-starlight contours from PixInsight’s local MilkyWay database. Enabled by default. No download is made. When the database is unavailable, charts omit shading and retain your preference. All details also toggles this layer.';
   this.milkyWayStrength=new NumericEdit(this.appearanceColumn);this.milkyWayStrength.label.text='Shading strength (%):';this.milkyWayStrength.setRange(5,30);this.milkyWayStrength.setPrecision(0);this.milkyWayStrength.setValue(appearance.milkyWayStrength);
   this.milkyWayStrength.toolTip='Opacity added by each Milky Way brightness contour, from 5 to 30 percent. Overlapping levels build up the shading; 10 percent is the default.';
   this.starDensity=new ComboBox(this.appearanceColumn);this.starDensity.values=['sparse','normal','dense'];for(let name of ['Sparse','Normal','Dense'])this.starDensity.addItem(name);
   this.starDensity.currentItem=this.starDensity.values.indexOf(appearance.starDensity);
   this.starDensity.toolTip='With Automatic limit enabled, Normal adjusts to sky coverage. Sparse goes one magnitude brighter and Dense one magnitude fainter. Label density and deep-sky limits are independent.';
   this.starSize=new NumericEdit(this.appearanceColumn);this.starSize.label.text='Star size (%):';this.starSize.setRange(50,200);this.starSize.setPrecision(0);this.starSize.setValue(appearance.starSize);
   this.starSize.toolTip='Scale magnitude-dependent star symbols and their halos from 50 to 200 percent. This does not change the star count, field coverage or deep-sky object sizes.';
   for(let edit of [this.milkyWayStrength,this.starSize]){edit.label.setFixedWidth(this.font.width('Shading strength (%):')+this.logicalPixelsToPhysical(8));edit.sizer.spacing=6;edit.fixed=true;edit.autoEditWidth=false;edit.edit.setFixedWidth(this.logicalPixelsToPhysical(65));}
   this.starColors=new CheckBox(this.appearanceColumn);this.starColors.text='Use catalog star colors';this.starColors.checked=appearance.starColors;
   this.starColors.toolTip='Use B−V from synthetic BVR catalogs or the available stellar color indices. Stars without color data keep the chart style’s neutral color. Off by default.';
   let densityRow=new HorizontalSizer;densityRow.spacing=6;let densityLabel=new Label(this.appearanceColumn);densityLabel.text='Star density:';densityLabel.setFixedWidth(this.starSize.label.width);densityLabel.textAlignment=TextAlignment.Right|TextAlignment.VertCenter;this.starDensity.setFixedWidth(this.logicalPixelsToPhysical(110));densityRow.add(densityLabel);densityRow.add(this.starDensity);densityRow.addStretch();
   this.milkyWayHint=new Label(this.appearanceColumn);this.milkyWayHint.text=this.milkyWay.enabled?'Local MilkyWay database available':'MilkyWay database unavailable — shading omitted';this.milkyWayHint.wordWrapping=true;this.milkyWayHint.setFixedWidth(this.logicalPixelsToPhysical(285));
   for(let control of [this.milkyWay,this.milkyWayStrength,this.milkyWayHint])this.appearanceColumn.sizer.add(control);this.appearanceColumn.sizer.addSpacing(6);this.appearanceColumn.sizer.add(densityRow);this.appearanceColumn.sizer.add(this.starSize);this.appearanceColumn.sizer.add(this.starColors);this.appearanceColumn.sizer.addStretch();
   this.previewValues=()=>({sky:{constellationLabels:this.constellationLabels.values[this.constellationLabels.currentItem],
      projection:this.projection.values[this.projection.currentItem],showApparentSize:this.showApparentSize.checked,milkyWay:this.milkyWay.checked,milkyWayStrength:this.milkyWayStrength.value,
      starCatalog:this.starCatalog.values[this.starCatalog.currentItem],autoStarLimit:this.autoStarLimit.checked,starMagnitude:this.starMagnitude.value,
      starColors:this.starColors.checked,starDensity:this.starDensity.values[this.starDensity.currentItem],starSize:this.starSize.value,coverage:this.skyCoverage.value,fitObjectSize:this.skyFit.checked,style:this.styleSelect.values[this.styleSelect.currentItem],labelDensity:this.labelDensity.values[this.labelDensity.currentItem],inset:this.inset.checked,insetDegrees:this.insetField.value},dss:{coverage:this.surveyField.value,fitObjectSize:this.dssFit.checked}});
   this.coverageHint=new Label(this.dssTab);this.coverageHint.wordWrapping=true;this.coverageHint.setFixedWidth(this.logicalPixelsToPhysical(510));
   this.updating=false;
   this.updateFraming=()=>{
      this.starDensity.enabled=this.autoStarLimit.checked;this.starMagnitude.enabled=!this.autoStarLimit.checked;
      this.milkyWayStrength.enabled=this.milkyWay.enabled&&this.milkyWay.checked;this.skyCoverage.enabled=!this.skyFit.checked;this.surveyField.enabled=!this.dssFit.checked;this.insetField.enabled=this.inset.checked;
      let size=manager.dssPage.object?ABL.angularSize(manager.dssPage.object):null;
      this.coverageHint.text='Settings apply to all targets and are remembered between launches. With fitting enabled, the widths shown are used when object size is unknown.'+(size&&size.majorArcmin>120?' The current DSS target uses the 120′ maximum.':'');
   };
   this.dssFit.onCheck=this.updateFraming;
   const pair=(left,right)=>{left.setFixedWidth(optionWidth);let row=new HorizontalSizer;row.spacing=12;row.add(left);row.add(right);row.addStretch();return row;};
   // Reserve the same checkbox and label columns on every row. Fixed-width
   // choices align with the numeric fields without expanding across the group.
   const choiceRow=(caption,control)=>{control.setFixedWidth(this.logicalPixelsToPhysical(150));let label=new Label(this.finderGroup);label.text=caption;label.textAlignment=TextAlignment.Right|TextAlignment.VertCenter;label.setFixedWidth(labelWidth);let row=new HorizontalSizer;row.spacing=6;row.addSpacing(optionWidth+this.logicalPixelsToPhysical(12));row.add(label);row.add(control);row.addStretch();return row;};
   let geometry=new VerticalSizer;geometry.spacing=6;geometry.add(pair(this.skyFit,this.skyCoverage));geometry.add(pair(this.inset,this.insetField));
   geometry.add(this.showApparentSize);
   geometry.add(choiceRow('Projection:',this.projection));geometry.add(choiceRow('Star catalog:',this.starCatalog));geometry.add(pair(this.autoStarLimit,this.starMagnitude));
   geometry.addStretch();geometry.add(choiceRow('Chart style:',this.styleSelect));geometry.add(choiceRow('Label density:',this.labelDensity));
   geometry.add(choiceRow('Constellation labels:',this.constellationLabels));
   let finderColumns=new HorizontalSizer;finderColumns.spacing=24;finderColumns.add(geometry);finderColumns.add(this.appearanceColumn);finderColumns.addStretch();this.finderGroup.sizer.add(finderColumns);
   this.dssGroup.sizer.add(pair(this.dssFit,this.surveyField));this.updateFraming();
   this.outlineGroup=ablGroup(this.finderTab,'Nebula outlines');this.outlineLabel=new Label(this.outlineGroup);this.outlineLabel.text='Outline source:';
   this.outlineLevel=new ComboBox(this.outlineGroup);for(let name of NebulaOutlines.levelNames)this.outlineLevel.addItem(name);this.outlineLevel.currentItem=manager.outlineLevel;
   this.outlineLevel.adjustToContents();this.outlineLevel.setFixedWidth();
   this.outlineLevel.toolTip='Brightness level of bundled nebula outlines. If unavailable for a nebula, PixInsight uses the nearest available level. Custom Stellarium files provide their own contours.';
   this.outlineStatus=new Label(this.outlineGroup);this.outlineStatus.wordWrapping=true;this.outlineStatus.setFixedWidth(this.logicalPixelsToPhysical(480));
   this.setOutlinePath=path=>{
      let state=ablContourFileState(path);if(path&&state.status!=='loaded')throw Error(state.error);
      let wasAvailable=ablContoursAvailable(this.outlineState);
      this.outlinePath=path;this.outlineState=state;this.updateOutlineStatus();
      if(this.detailsEditor){let available=ablContoursAvailable(state);this.detailsEditor.contours.enabled=available;
         if(!available)this.detailsEditor.contours.checked=false;else if(!wasAvailable)this.detailsEditor.contours.checked=true;}
      this.syncChartPreset();
   };
   this.chooseOutline=ablButton(this.outlineGroup,'Choose file…',()=>{try{
      let d=new OpenFileDialog;d.caption='Choose Stellarium outline file';d.filters=[['Stellarium / SkyChart outlines','*.dat'],['All files','*']];if(manager.executeDialog(d))this.setOutlinePath(d.filePath);
   }catch(e){manager.error(e);}},'Choose a local Stellarium outlines.dat file, also compatible with SkyChart. The data is validated before it is reported as Loaded.');
   this.clearOutline=ablButton(this.outlineGroup,'Use bundled',()=>this.setOutlinePath(''),'Use the local nebula outline databases supplied with PixInsight. Deselects a custom Stellarium file without deleting it.');
   this.updateOutlineStatus=()=>{let state=this.outlineState,name=this.outlinePath.replace(/.*[\\/]/,'');
      this.outlineStatus.text=state.status==='bundled'?'Bundled PixInsight nebula outlines available':state.status==='loaded'?'Custom file loaded: '+name+' · '+state.count+' outlines':state.status==='unavailable'?'Bundled nebula outlines unavailable':state.status==='missing'?'File missing: '+name:'Not loaded: '+name;
      this.outlineStatus.toolTip=this.outlinePath?'Custom Stellarium outline file (usually outlines.dat), also compatible with SkyChart.\n'+this.outlinePath:'Uses the OpenNGC and Nebula-Outlines databases configured in PixInsight. No download or separate outline file is required.';
      if(state.error)this.outlineStatus.toolTip+='\n'+state.error;this.clearOutline.enabled=!!this.outlinePath;this.outlineLevel.enabled=state.status==='bundled';
   };
   let outlineRow=new HorizontalSizer;outlineRow.spacing=8;outlineRow.add(this.outlineLabel);outlineRow.add(this.chooseOutline);outlineRow.add(this.clearOutline);outlineRow.addStretch();this.outlineGroup.sizer.add(outlineRow);this.outlineGroup.sizer.add(this.outlineStatus);
   let levelRow=ablRow(this.outlineGroup,'Brightness level:',this.outlineLevel);levelRow.addStretch();this.outlineGroup.sizer.add(levelRow);this.updateOutlineStatus();
   this.monthsGroup=ablGroup(this.generalTab,'Collection planning');
   this.monthsButton=ablButton(this.monthsGroup,'Constellation months…',()=>{let d=new ABLMonthsDialog(this);if(manager.executeDialog(d))ABL.config(this.doc).constellationMonths=d.mapping;},'Edit planning months. The proposed mapping is stored with the collection only after applying Configuration.');
   this.detailsEditor=new ABLChartDetailsControl(this.finderTab,manager);
   this.captureChartPreset=()=>ablChartPresetState({sky:this.previewValues().sky,details:this.detailsEditor.values(),contourPath:this.outlinePath,outlineLevel:this.outlineLevel.currentItem});
   this.refreshChartPresets=()=>{
      this.chartPresetSelect.clear();this.chartPresetSelect.addItem('Custom settings');for(let p of this.chartPresets)this.chartPresetSelect.addItem(p.name);
      this.chartPresetSelect.currentItem=Math.max(0,1+this.chartPresets.findIndex(p=>p.name===this.activeChartPreset));this.deleteChartPresetButton.enabled=!!this.activeChartPreset;
   };
   this.syncChartPreset=()=>{
      if(this.loadingChart)return;
      this.updateFraming();this.detailsEditor.settings=manager.finderPage.effectiveSettings(this.previewValues().sky);this.detailsEditor.updateCatalogEditor();
      let preset=this.chartPresets.find(p=>p.name===this.activeChartPreset);
      if(!preset||JSON.stringify(preset.chart)!==JSON.stringify(this.captureChartPreset()))this.activeChartPreset='';
      this.refreshChartPresets();
   };
   this.loadChartPreset=name=>{
      let preset=this.chartPresets.find(p=>p.name===name);if(!preset)return false;
      let chart=ablChartPresetState(preset.chart),state=ablContourFileState(chart.contourPath),unavailable=[];
      // Reject a missing explicit file before changing the proposal. A preset
      // never silently substitutes bundled outlines for a custom source.
      if(chart.contourPath&&state.status!=='loaded')throw Error('Cannot load chart preset “'+name+'”: '+state.error+' Current settings were retained. Choose an available outline source and save the preset again.');
      this.loadingChart=true;
      try{
         for(let [key,control]of [['coverage',this.skyCoverage],['insetDegrees',this.insetField],['milkyWayStrength',this.milkyWayStrength],['starSize',this.starSize],['starMagnitude',this.starMagnitude]])control.setValue(chart.sky[key]);
         for(let [key,control]of [['fitObjectSize',this.skyFit],['showApparentSize',this.showApparentSize],['inset',this.inset],['milkyWay',this.milkyWay],['starColors',this.starColors],['autoStarLimit',this.autoStarLimit]])control.checked=chart.sky[key];
         for(let [key,control]of [['style',this.styleSelect],['labelDensity',this.labelDensity],['constellationLabels',this.constellationLabels],['projection',this.projection],['starDensity',this.starDensity],['starCatalog',this.starCatalog]])control.currentItem=control.values.indexOf(chart.sky[key]);
         this.outlinePath=chart.contourPath;this.outlineState=state;this.outlineLevel.currentItem=chart.outlineLevel;this.updateOutlineStatus();
         for(let entry of this.detailsEditor.catalogEntries)if(!entry.available&&chart.details.catalogs[entry.key].enabled)unavailable.push(entry.label);
         if(chart.details.contours&&!ablContoursAvailable(state))unavailable.push('nebula outlines');
         this.detailsEditor.setValues(chart.details,manager.finderPage.effectiveSettings(chart.sky),ablContoursAvailable(state));this.activeChartPreset=name;
      }finally{this.loadingChart=false;}
      this.syncChartPreset();
      if(unavailable.length)manager.notice('Unavailable local data was omitted from the proposed settings: '+unavailable.join(', ')+'. The saved preset is unchanged.');
      return true;
   };
   this.saveChartPreset=name=>{
      name=String(name).trim();if(!name||name.length>80)throw Error('Enter a preset name of 1 to 80 characters.');
      let chart=this.captureChartPreset();if(chart.contourPath.length>4096)throw Error('The outline file path is too long for a chart preset.');
      let next=ABL.copy(this.chartPresets),index=next.findIndex(p=>p.name.toLowerCase()===name.toLowerCase());
      if(index>=0&&!manager.confirm('Replace chart preset “'+next[index].name+'” with the Finder settings shown in Configuration?'))return false;
      if(index<0&&next.length>=50)throw Error('There are already 50 chart presets. Delete an unused preset first.');
      if(index>=0)next[index]={name,chart};else next.push({name,chart});next.sort((a,b)=>a.name.localeCompare(b.name));
      this.chartPresets=next;this.activeChartPreset=name;this.refreshChartPresets();return true;
   };
   this.chartPresetSelect=new ComboBox(this.finderTab);this.chartPresetSelect.setFixedWidth(this.logicalPixelsToPhysical(220));
   this.chartPresetSelect.toolTip='Fill the settings below from a named preset. Apply updates the chart and remembers these settings for all targets. Cancel discards the proposal. Custom settings retains the values without associating a preset name.';
   this.chartPresetSelect.onItemSelected=index=>manager.safe(()=>{
      if(index>0){try{this.loadChartPreset(this.chartPresets[index-1].name);}catch(e){this.refreshChartPresets();throw e;}}
      else{this.activeChartPreset='';this.refreshChartPresets();}
   });
   this.saveChartPresetButton=ablButton(this.finderTab,'Save preset…',()=>manager.safe(()=>{let d=new ABLViewNameDialog(this,this.activeChartPreset,true);if(manager.executeDialog(d))this.saveChartPreset(d.presetName);}),
      'Name a copy of all Finder settings shown below, including catalogs and annotations. The preset is saved when you Apply Configuration. Existing names require confirmation before replacement.');
   this.deleteChartPresetButton=ablTool(this.finderTab,':/icons/delete.png','Remove the selected preset after confirmation. Apply saves the deletion; Cancel restores it. The settings below are retained.',()=>manager.safe(()=>{
      if(!this.activeChartPreset||!manager.confirm('Delete chart preset “'+this.activeChartPreset+'”? The settings shown below will be retained. Apply Configuration to save the deletion.'))return;
      this.chartPresets=this.chartPresets.filter(p=>p.name!==this.activeChartPreset);this.activeChartPreset='';this.refreshChartPresets();
   }));
   let presetLabel=new Label(this.finderTab);presetLabel.text='Chart preset:';let presets=new HorizontalSizer;presets.spacing=8;presets.add(presetLabel);presets.add(this.chartPresetSelect);presets.add(this.saveChartPresetButton);presets.add(this.deleteChartPresetButton);presets.addStretch();
   this.presetHint=new Label(this.finderTab);this.presetHint.text='A preset is a named copy of the Finder settings below. Apply saves all changes; Cancel discards them.';
   this.presetHint.wordWrapping=true;this.presetHint.setFixedWidth(this.logicalPixelsToPhysical(700));
   this.detailsEditor.onChanged=()=>this.syncChartPreset();
   for(let control of [this.skyFit,this.showApparentSize,this.inset,this.milkyWay,this.starColors,this.autoStarLimit])control.onCheck=()=>this.syncChartPreset();
   for(let control of [this.skyCoverage,this.insetField,this.milkyWayStrength,this.starSize,this.starMagnitude])control.onValueUpdated=()=>this.syncChartPreset();
   for(let control of [this.styleSelect,this.labelDensity,this.constellationLabels,this.projection,this.starDensity,this.starCatalog,this.outlineLevel])control.onItemSelected=()=>this.syncChartPreset();
   this.refreshChartPresets();this.updateFraming();
   this.usableOnly=new CheckBox(this.observingTab);
   this.usableOnly.text='Usable targets only';
   this.usableOnly.toolTip='Show targets that meet Minimum usable time. This filter applies to all observing sites and collections.';
   this.usableOnly.checked=manager.previewPreferences.planningUsableOnly;
   const minimumLabel=new Label(this.observingTab);minimumLabel.text='Minimum usable time (min):';
   this.minimumUsableTime=new SpinBox(this.observingTab);this.minimumUsableTime.setRange(0,1440);
   this.minimumUsableTime.value=manager.previewPreferences.minimumUsableMinutes;
   this.minimumUsableTime.setFixedWidth(this.logicalPixelsToPhysical(75));
   minimumLabel.toolTip=this.minimumUsableTime.toolTip='Total usable minutes across all windows for one target in one night. Zero accepts any positive duration. Applies to the usable count, filter and Usable rows actions.';
   const viewLabel=new Label(this.observingTab);viewLabel.text='Default view:';
   this.defaultView=ablPlanningViewCombo(this.observingTab,manager.previewPreferences.planningDefaultView);
   viewLabel.toolTip=this.defaultView.toolTip='Choose the view shown when you first open Observing night. Switching View under Actions affects only the current session.';
   const usableSettings=new HorizontalSizer;usableSettings.spacing=6;usableSettings.add(this.usableOnly);usableSettings.addSpacing(12);usableSettings.add(minimumLabel);usableSettings.add(this.minimumUsableTime);
   usableSettings.addSpacing(12);usableSettings.add(viewLabel);usableSettings.add(this.defaultView);usableSettings.addStretch();
   this.observingSites=ABL.copy(manager.observingSites);delete this.observingSites.warning;
   this.activeSite=this.observingSites.active;this.loadingSite=false;
   const observing=this.observingSites.sites[this.activeSite];
   this.siteGroup=ablGroup(this.observingTab,'Observing site');this.limitGroup=ablGroup(this.observingTab,'Night limits');
   this.siteSelect=new ComboBox(this.observingTab);this.siteSelect.setFixedWidth(this.logicalPixelsToPhysical(240));
   this.siteName=new Edit(this.siteGroup);this.siteName.setFixedWidth(this.logicalPixelsToPhysical(260));
   this.latitude=new Edit(this.siteGroup);this.longitude=new Edit(this.siteGroup);
   for(let control of [this.latitude,this.longitude])control.setFixedWidth(this.logicalPixelsToPhysical(100));
   this.latitude.toolTip='Geodetic latitude in decimal degrees, −90 to +90. North is positive.';
   this.longitude.toolTip='Geodetic longitude in decimal degrees, −180 to +180. East is positive. Exported plans include site coordinates. Choosing this site when plate solving also stores them in the image.';
   const number=(group,label,min,max,value,precision=0)=>{let edit=new NumericEdit(group);edit.label.text=label;edit.label.setFixedWidth(this.logicalPixelsToPhysical(155));edit.fixed=true;edit.autoEditWidth=false;edit.setRange(min,max);edit.setPrecision(precision);edit.setValue(value);edit.edit.setFixedWidth(this.logicalPixelsToPhysical(75));return edit;};
   this.siteHeight=number(this.siteGroup,'Height (m):',-500,10000,0);
   this.siteHeight.toolTip='Geodetic height above the reference ellipsoid. Zero is sufficient for ordinary planning if unknown.';
   this.utcOffset=number(this.siteGroup,'UTC offset (hours):',-12,14,0,2);
   this.utcOffset.toolTip='Fixed offset for the selected night, including daylight saving time. No automatic timezone or daylight-saving conversion is performed.';
   this.minimumAltitude=number(this.limitGroup,'Minimum altitude (°):',0,90,observing.minAltitude,1);
   this.minimumAltitude.toolTip='Minimum height of the target’s center above the geometric horizon (0° at the horizon, 90° overhead). Imaging time counts only while the target clears this angle and any higher custom horizon in its direction.';
   this.minimumAltitude.label.toolTip=this.minimumAltitude.edit.toolTip=this.minimumAltitude.toolTip;
   this.minimumMoon=number(this.limitGroup,'Default Moon limit (°):',0,180,0,1);
   this.minimumMoon.toolTip='Minimum target-to-Moon separation while the Moon is above the geometric horizon. Unclassified targets always use this value. Zero disables the restriction.';
   this.darkness=new ComboBox(this.limitGroup);this.darkness.values=[-18,-12,-6,0];
   for(let name of ['Astronomical · Sun below −18°','Nautical · Sun below −12°','Civil · Sun below −6°','Sun below horizon'])this.darkness.addItem(name);
   this.darkness.adjustToContents();this.darkness.setFixedWidth();
   const compact=(group,label,control)=>{let row=ablRow(group,label,control);row.addStretch();group.sizer.add(row);};
   compact(this.siteGroup,'Name:',this.siteName);
   let coordinates=new HorizontalSizer;coordinates.spacing=6;coordinates.add(this.latitude);let lonLabel=new Label(this.siteGroup);lonLabel.text='Longitude (°E):';coordinates.add(lonLabel);coordinates.add(this.longitude);coordinates.addStretch();this.siteGroup.sizer.add(ablRow(this.siteGroup,'Latitude (°N):',coordinates));
   this.siteGroup.sizer.add(this.siteHeight);this.siteGroup.sizer.add(this.utcOffset);
   this.limitGroup.sizer.add(this.minimumAltitude);compact(this.limitGroup,'Darkness:',this.darkness);this.limitGroup.sizer.add(this.minimumMoon);
   this.moonBandControls={};
   for(const band of ['broadband','narrowband']){
      const edit=number(this.limitGroup,ABL.BAND_LABELS[band]+' (°):',0,180,0,1);
      const inherit=new CheckBox(this.limitGroup);
      inherit.text='Use default';
      inherit.toolTip='Use this site’s default Moon limit. Clear to set a separate angle for '+band+' targets, including zero to disable the limit.';
      edit.toolTip=inherit.toolTip;
      const update=()=>{
         edit.edit.enabled=!inherit.checked;
         if(inherit.checked)edit.setValue(this.minimumMoon.value);
      };
      inherit.onCheck=update;
      this.moonBandControls[band]={edit,inherit,update};
      const row=new HorizontalSizer;
      row.spacing=6;row.add(edit);row.add(inherit);row.addStretch();this.limitGroup.sizer.add(row);
   }
   this.minimumMoon.onValueUpdated=()=>{for(const control of Object.values(this.moonBandControls))control.update();};
   this.limitGroup.sizer.addStretch();
   this.plotRangeGroup=ablGroup(this.observingTab,'Observing plot');
   this.plotRange=new ComboBox(this.plotRangeGroup);
   this.plotRange.addItem('Dusk to dawn');this.plotRange.addItem('Full day (noon to noon)');
   this.plotRange.adjustToContents();this.plotRange.setFixedWidth();
   this.plotRange.toolTip='Dusk and dawn use the Darkness limit above. The full day is shown when there is no darkness or darkness lasts all day.';
   this.beforeDusk=number(this.plotRangeGroup,'Before dusk (h):',0,12,1,2);
   this.afterDawn=number(this.plotRangeGroup,'After dawn (h):',0,12,1,2);
   this.updatePlotMargins=()=>{
      this.beforeDusk.enabled=this.afterDawn.enabled=this.plotRange.currentItem===0;
   };
   this.plotRange.onItemSelected=this.updatePlotMargins;
   let plotControls=new HorizontalSizer;plotControls.spacing=8;plotControls.add(this.plotRange);
   for(const edit of [this.beforeDusk,this.afterDawn]){
      edit.label.setFixedWidth(this.logicalPixelsToPhysical(105));
      edit.edit.setFixedWidth(this.logicalPixelsToPhysical(55));plotControls.add(edit);
   }
   plotControls.addStretch();this.plotRangeGroup.sizer.add(plotControls);
   this.airmass=new CheckBox(this.plotRangeGroup);this.airmass.text='Airmass curve';
   this.airmass.toolTip='Show relative airmass on the right axis, from 1 to 5. The cursor reports larger values near the horizon.';
   this.flipMarker=new CheckBox(this.plotRangeGroup);this.flipMarker.text='Estimate meridian flip';
   this.flipDuration=number(this.plotRangeGroup,'Meridian flip duration (min):',1,120,ABL_DEFAULT_FLIP_DURATION_MINUTES);
   this.flipDuration.setReal(false);
   this.flipDuration.label.setFixedWidth(this.flipDuration.label.font.width(this.flipDuration.label.text)+this.logicalPixelsToPhysical(8));
   this.flipDuration.edit.setFixedWidth(this.logicalPixelsToPhysical(55));
   this.flipMarker.toolTip='Pause the imaging sequence at upper transit. The planner does not control the mount.';
   this.flipDuration.label.toolTip=this.flipDuration.edit.toolTip=this.flipDuration.toolTip='Reserve 1–120 minutes for the flip and recovery starting at transit. The default is 5 minutes. No exposure crosses this pause.';
   this.flipValues=()=>({flipEnabled:this.flipMarker.checked,flipDurationMinutes:this.flipDuration.value});
   this.flipMarker.onCheck=checked=>{this.flipDuration.enabled=checked;updateReserve();};
   this.flipDuration.onValueUpdated=updateReserve;
   const graphOptions=new HorizontalSizer;graphOptions.spacing=8;
   graphOptions.add(this.airmass);graphOptions.addSpacing(12);graphOptions.add(this.flipMarker);graphOptions.add(this.flipDuration);
   graphOptions.addStretch();this.plotRangeGroup.sizer.add(graphOptions);
   this.horizonGroup=ablGroup(this.observingTab,'Custom horizon');this.horizonEnabled=new CheckBox(this.horizonGroup);this.horizonEnabled.text='Use this site’s horizon';
   this.horizonEnabled.toolTip='The target must clear both this profile and Minimum altitude. The profile wraps through north; it does not alter twilight or Moon-up calculations.';
   this.horizonText=new TextBox(this.horizonGroup);this.horizonText.readOnly=false;this.horizonText.setFixedSize(this.logicalPixelsToPhysical(330),this.logicalPixelsToPhysical(130));
   this.horizonText.toolTip='One azimuth altitude pair per line, in decimal degrees. True north = 0°, east = 90°, south = 180°, west = 270°. Up to 720 pairs; # starts a comment. Values are interpolated and the profile closes through north. Import converts the chosen file units to these degrees.';
   this.horizonGraph=new Control(this.horizonGroup);this.horizonGraph.setFixedSize(this.logicalPixelsToPhysical(380),this.logicalPixelsToPhysical(130));
   this.horizonStatus=new Label(this.horizonGroup);this.horizonStatus.wordWrapping=true;this.horizonStatus.setFixedSize(this.logicalPixelsToPhysical(730),this.logicalPixelsToPhysical(34));
   this.horizonMode=new ComboBox(this.horizonGroup);for(let mode of ABL_HORIZON_MODES)this.horizonMode.addItem(mode);this.horizonMode.adjustToContents();this.horizonMode.setFixedWidth();
   this.horizonMode.toolTip='Import format from Stellarium’s landscape.ini polygonal_horizon_list_mode. The default is azimuth and altitude in degrees. Select the horizon point file, not landscape.ini or a landscape ZIP.';
   this.horizonRotation=number(this.horizonGroup,'Rotation (°):',-360,360,0,2);this.horizonRotation.label.setFixedWidth(this.logicalPixelsToPhysical(90));
   this.horizonRotation.toolTip='Import only: add Stellarium’s polygonal_angle_rotatez offset, in degrees. Existing editor values are already converted.';
   this.horizonSource='';this.horizonPreview=[];
   this.updateHorizon=()=>{
      try{this.horizonPreview=ablParseHorizon(this.horizonText.text);this.horizonStatus.text=this.horizonPreview.length?(this.horizonEnabled.checked?'Enabled':'Disabled')+' · '+this.horizonPreview.length+' points · '+(this.horizonSource||'Manual profile')+' · 0° N / 90° E / 180° S / 270° W':'No horizon loaded. Enter points or import a Stellarium horizon file.';}
      catch(e){this.horizonPreview=[];this.horizonStatus.text=String(e.message||e);}
      this.horizonGraph.update();
   };
   this.horizonText.onTextUpdated=()=>{if(this.loadingSite)return;this.horizonSource='Manual profile';this.updateHorizon();};this.horizonEnabled.onCheck=()=>this.updateHorizon();
   this.horizonGraph.onPaint=()=>{let g=new Graphics(this.horizonGraph);try{
      const px=n=>this.horizonGraph.logicalPixelsToPhysical(n);
      const left=px(32),top=px(12),right=this.horizonGraph.width-px(10),bottom=this.horizonGraph.height-px(25);
      const x=a=>left+a/360*(right-left),y=a=>bottom-a/90*(bottom-top);
      g.fillRect(this.horizonGraph.boundsRect,new Brush(0xff171d25));g.font=this.font;
      for(const a of [0,30,60,90]){
         g.pen=new Pen(0xff405063,px(1));g.drawLine(left,y(a),right,y(a));
         g.pen=new Pen(0xffaebaca);g.drawText(px(2),y(a)+px(4),String(a));
      }
      for(const [a,label] of [[0,'N'],[90,'E'],[180,'S'],[270,'W'],[360,'N']])
         g.drawText(x(a)-g.font.width(label)/2,this.horizonGraph.height-px(5),label);
      if(this.horizonPreview.length){
         g.antialiasing=true;g.pen=new Pen(0xffe6a861,px(2));
         for(let a=1;a<=360;++a)g.drawLine(x(a-1),y(Math.max(0,ablHorizonAltitude(this.horizonPreview,a-1))),x(a),y(Math.max(0,ablHorizonAltitude(this.horizonPreview,a))));
      }
   }finally{g.end();}};
   this.importHorizon=path=>{
      let info=new FileInfo(path);if(!info.isFile||info.size>131072)throw Error('Choose a horizon point file of at most 128 KiB.');
      let points=ablParseHorizon(File.readTextFile(path),ABL_HORIZON_MODES[this.horizonMode.currentItem],this.horizonRotation.value);if(!points.length)throw Error('The selected file contains no horizon points.');
      this.loadingSite=true;try{this.horizonText.text=ablHorizonText(points);this.horizonSource=ablHorizonSource(File.extractName(path)+File.extractExtension(path));this.horizonEnabled.checked=true;}finally{this.loadingSite=false;}this.updateHorizon();
   };
   this.importHorizonButton=ablButton(this.horizonGroup,'Import…',()=>manager.safe(()=>{
      let d=new OpenFileDialog;d.caption='Import Stellarium horizon point file';d.multipleSelections=false;d.filters=[['Horizon points','*.txt','*.dat','*.csv'],['All files','*']];if(manager.executeDialog(d))this.importHorizon(d.filePath);
   }));
   this.clearHorizonButton=ablButton(this.horizonGroup,'Clear',()=>{this.loadingSite=true;try{this.horizonText.clear();this.horizonSource='';this.horizonEnabled.checked=false;}finally{this.loadingSite=false;}this.updateHorizon();});
   let horizonControls=new HorizontalSizer;horizonControls.spacing=8;horizonControls.add(this.horizonEnabled);horizonControls.add(this.clearHorizonButton);horizonControls.addStretch();
   let importControls=new HorizontalSizer;importControls.spacing=8;let formatLabel=new Label(this.horizonGroup);formatLabel.text='Import format:';importControls.add(formatLabel);importControls.add(this.horizonMode);importControls.add(this.horizonRotation);importControls.add(this.importHorizonButton);importControls.addStretch();
   let horizonEditor=new HorizontalSizer;horizonEditor.spacing=10;horizonEditor.add(this.horizonText);horizonEditor.add(this.horizonGraph);horizonEditor.addStretch();
   this.horizonGroup.sizer.add(horizonControls);this.horizonGroup.sizer.add(importControls);this.horizonGroup.sizer.add(horizonEditor);this.horizonGroup.sizer.add(this.horizonStatus);
   const bandValue=band=>{const {edit,inherit}=this.moonBandControls[band];return inherit.checked?null:edit.value;};
   this.planningValues=()=>ablValidatePlanningPreferences({siteName:this.siteName.text.trim(),latitude:this.latitude.text.trim()?Number(this.latitude.text):null,longitude:this.longitude.text.trim()?Number(this.longitude.text):null,height:this.siteHeight.value,utcOffset:this.utcOffset.value,minAltitude:this.minimumAltitude.value,sunAltitude:this.darkness.values[this.darkness.currentItem],moonSeparation:this.minimumMoon.value,
      broadbandMoonSeparation:bandValue('broadband'),narrowbandMoonSeparation:bandValue('narrowband'),
      plotRange:this.plotRange.currentItem===1?'full':'night',beforeDuskHours:this.beforeDusk.value,afterDawnHours:this.afterDawn.value,
      showAirmass:this.airmass.checked,...this.flipValues(),
      horizonEnabled:this.horizonEnabled.checked,horizonSource:this.horizonSource,horizonPoints:ablParseHorizon(this.horizonText.text)});
   this.commitSiteDraft=()=>{let draft=ABL.copy(this.observingSites);draft.sites[this.activeSite]=this.planningValues();draft.active=this.activeSite;this.observingSites=ablValidateObservingSites(draft);};
   this.refreshSites=()=>{this.siteSelect.clear();for(let site of this.observingSites.sites)this.siteSelect.addItem(site.siteName);this.siteSelect.currentItem=this.activeSite;this.deleteSiteButton.enabled=this.observingSites.sites.length>1;};
   this.loadSite=index=>{this.activeSite=index;this.observingSites.active=index;let p=this.observingSites.sites[index];this.loadingSite=true;try{
      this.siteName.text=p.siteName;this.latitude.text=p.latitude===null?'':String(p.latitude);this.longitude.text=p.longitude===null?'':String(p.longitude);this.siteHeight.setValue(p.height);this.utcOffset.setValue(p.utcOffset);this.minimumAltitude.setValue(p.minAltitude);this.minimumMoon.setValue(p.moonSeparation);this.darkness.currentItem=this.darkness.values.indexOf(p.sunAltitude);
      for(const [band,control] of Object.entries(this.moonBandControls)){
         control.inherit.checked=p[band+'MoonSeparation']==null;
         control.edit.setValue(ablPlanningMoonLimit(p,band));
         control.update();
      }
      this.plotRange.currentItem=p.plotRange==='full'?1:0;
      this.beforeDusk.setValue(p.beforeDuskHours);this.afterDawn.setValue(p.afterDawnHours);this.updatePlotMargins();
      this.airmass.checked=p.showAirmass===true;this.flipMarker.checked=p.flipEnabled;
      this.flipDuration.setValue(p.flipDurationMinutes);this.flipDuration.enabled=this.flipMarker.checked;
      this.horizonText.text=ablHorizonText(p.horizonPoints);this.horizonEnabled.checked=p.horizonEnabled;this.horizonSource=p.horizonSource;
   }finally{this.loadingSite=false;}this.refreshSites();this.updateHorizon();updateReserve();};
   this.siteSelect.onItemSelected=index=>{if(this.loadingSite||index===this.activeSite)return;try{this.commitSiteDraft();this.loadSite(index);}catch(e){this.siteSelect.currentItem=this.activeSite;manager.error(e);}};
   this.addSite=duplicate=>{this.commitSiteDraft();if(this.observingSites.sites.length>=30)throw Error('At most 30 observing sites can be saved.');
      let p=duplicate?ABL.copy(this.observingSites.sites[this.activeSite]):ablPlanningPreferences(),base=duplicate?p.siteName.slice(0,65)+' copy':'Observing site',name=base,index=2;
      while(this.observingSites.sites.some(s=>s.siteName.toLowerCase()===name.toLowerCase()))name=base+' '+index++;
      p.siteName=name.slice(0,80);this.observingSites.sites.push(p);this.loadSite(this.observingSites.sites.length-1);
   };
   this.newSiteButton=ablButton(this.observingTab,'New',()=>manager.safe(()=>this.addSite(false)));
   this.duplicateSiteButton=ablButton(this.observingTab,'Duplicate',()=>manager.safe(()=>this.addSite(true)));
   this.deleteSiteButton=ablButton(this.observingTab,'Delete',()=>manager.safe(()=>{
      if(this.observingSites.sites.length<=1)return;if(!manager.confirm('Delete observing profile “'+this.observingSites.sites[this.activeSite].siteName+'”? Apply saves the deletion; Cancel restores it.'))return;
      this.observingSites.sites.splice(this.activeSite,1);this.loadSite(Math.min(this.activeSite,this.observingSites.sites.length-1));
   }));
   let sites=new HorizontalSizer;sites.spacing=8;let siteLabel=new Label(this.observingTab);siteLabel.text='Profile:';sites.add(siteLabel);sites.add(this.siteSelect);sites.add(this.newSiteButton);sites.add(this.duplicateSiteButton);sites.add(this.deleteSiteButton);sites.addStretch();
   let siteSettings=new HorizontalSizer;siteSettings.spacing=10;siteSettings.add(this.siteGroup);siteSettings.add(this.limitGroup);siteSettings.addStretch();
   this.observingHint=new Label(this.observingTab);this.observingHint.wordWrapping=true;this.observingHint.setFixedWidth(this.logicalPixelsToPhysical(730));
   this.observingHint.text=manager.observingSites.warning||'Apply saves all site profiles and selects the displayed site. Cancel discards changes to every profile. Horizons are stored as points, so the imported file is not needed afterwards. Check the fixed UTC offset for daylight saving time; weather and refraction are not modeled.';
   this.loadSite(this.activeSite);

   this.values=()=>{this.commitSiteDraft();return Object.assign(this.previewValues(),{pdfCompleteFonts:this.pdfCompleteFonts.checked,pdfUseLiberation:this.pdfUseLiberation.checked,planningUsableOnly:this.usableOnly.checked,minimumUsableMinutes:this.minimumUsableTime.value,observingSites:ABL.copy(this.observingSites),planning:this.planningValues(),details:this.detailsEditor.values(),chartPresets:ABL.copy(this.chartPresets),activeChartPreset:this.activeChartPreset,
      planningDefaultView:ABL_PLANNING_VIEWS[this.defaultView.currentItem].key,imaging:this.imagingValues(),rememberCollection:this.rememberCollection.checked,contourPath:this.outlinePath,outlineLevel:this.outlineLevel.currentItem,constellationMonths:ABL.copy(ABL.config(this.doc).constellationMonths)});};
   this.applyButton=ablButton(this,'Apply',()=>{try{manager.validateConfiguration(this.values());this.ok();}catch(e){manager.error(e);}});this.applyButton.defaultButton=true;
   this.cancelButton=ablButton(this,'Cancel',()=>this.cancel());
   let buttons=new HorizontalSizer;buttons.spacing=8;buttons.addStretch();buttons.add(this.applyButton);buttons.add(this.cancelButton);
   for(let tab of [this.finderTab,this.dssTab,this.generalTab,this.observingTab]){tab.sizer=new VerticalSizer;tab.sizer.margin=10;tab.sizer.spacing=8;}
   this.finderTab.sizer.add(presets);this.finderTab.sizer.add(this.presetHint);this.finderTab.sizer.add(this.finderGroup);this.finderTab.sizer.add(this.detailsEditor);this.finderTab.sizer.add(this.outlineGroup);this.finderTab.sizer.addStretch();
   this.dssTab.sizer.add(this.dssGroup);this.dssTab.sizer.add(this.coverageHint);this.dssTab.sizer.addStretch();
   let months=new HorizontalSizer;months.add(this.monthsButton);months.addStretch();this.monthsGroup.sizer.add(months);this.generalTab.sizer.add(this.startupGroup);this.generalTab.sizer.add(this.monthsGroup);this.generalTab.sizer.add(this.pdfGroup);this.generalTab.sizer.addStretch();
   this.observingTab.sizer.add(usableSettings);this.observingTab.sizer.add(sites);this.observingTab.sizer.add(siteSettings);this.observingTab.sizer.add(this.plotRangeGroup);this.observingTab.sizer.add(this.horizonGroup);this.observingTab.sizer.add(this.observingHint);this.observingTab.sizer.addStretch();
   this.tabs.currentPageIndex=manager.tabs.currentPageIndex===3?(manager.planningPage.view.currentItem!==0?4:3):manager.tabs.currentPageIndex===2?1:0;
   ablWatchDisplay(this,()=>this.horizonGraph.update());
   this.onShow=()=>{this.refreshDisplay();};
   this.sizer=new VerticalSizer;this.sizer.margin=12;this.sizer.spacing=10;this.sizer.add(this.tabs);this.sizer.add(buttons);this.adjustToContents();
}}

// Reusable detail editor. Its controls change only the Configuration draft;
// the manager commits current preferences and named presets together on Apply.
class ABLChartDetailsControl extends Control { constructor(parent,manager){
   super(parent);this.onChanged=()=>{};
   let page=manager.finderPage;this.settings=ABL.copy(page.settings);
   this.detailsGroup=new Control(this);this.detailsGroup.sizer=new HorizontalSizer;this.detailsGroup.sizer.spacing=10;
   this.annotationPage=ablGroup(this.detailsGroup,'Annotations');this.catalogPage=ablGroup(this.detailsGroup,'Catalogs');
   this.catalogEntries=page.catalogEntries;this.catalogSettings=ABL.copy(page.details.catalogs);this.catalogNodes=[];
   this.catalogTree=new TreeBox(this.catalogPage);this.catalogTree.numberOfColumns=2;this.catalogTree.headerVisible=true;
   this.catalogTree.setHeaderText(0,'Catalog');this.catalogTree.setHeaderText(1,'Contains');this.catalogTree.rootDecoration=false;
   this.catalogTree.setFixedSize(this.logicalPixelsToPhysical(410),this.logicalPixelsToPhysical(112));
   for(let entry of this.catalogEntries){
      let n=new TreeBoxNode(this.catalogTree);n.entry=entry;n.checkable=entry.available;n.checked=this.catalogSettings[entry.key].enabled;
      n.setText(0,entry.label);n.setText(1,entry.available?entry.content:'Unavailable');
      n.setToolTip(0,entry.catalog?entry.catalog.description+'\n'+entry.catalog.catalogPath:'Not installed.');
      n.setToolTip(1,entry.content+(entry.available?' — local file bundled with PixInsight.':' — catalog file or class is missing.'));
      this.catalogNodes.push(n);
   }
   this.catalogTree.adjustColumnWidthToContents(0);this.catalogTree.adjustColumnWidthToContents(1);
   this.catalogLabels=new CheckBox(this.catalogPage);this.catalogLabels.text='Labels';
   this.catalogLabels.toolTip='Show labels for the selected catalog. Markers remain visible. Label density controls how many labels fit on the map.';
   this.catalogLimit=new ComboBox(this.catalogPage);this.catalogLimit.values=['auto','manual','unlimited'];
   for(let name of ['Automatic','Custom','No limit'])this.catalogLimit.addItem(name);
   this.catalogLimit.toolTip='Faintest catalog magnitude: Automatic adjusts to chart coverage; Custom uses the entered value; No limit includes all objects. Objects without magnitudes are always retained. Catalog passbands can differ.';
   this.catalogMagnitude=new NumericEdit(this.catalogPage);this.catalogMagnitude.fixed=true;this.catalogMagnitude.autoEditWidth=false;
   this.catalogMagnitude.setRange(-5,25);this.catalogMagnitude.setPrecision(1);this.catalogMagnitude.edit.setScaledFixedWidth(55);this.catalogMagnitude.setValue(12);
   this.catalogHint=new Label(this.catalogPage);this.catalogHint.wordWrapping=true;this.catalogHint.setFixedWidth(this.logicalPixelsToPhysical(210));
   this.updatingCatalog=false;
   this.updateCatalogEditor=()=>{
      let entry=this.catalogTree.currentNode?.entry,config=entry?this.catalogSettings[entry.key]:null;
      this.updatingCatalog=true;
      try{
         this.catalogLabels.enabled=!!entry&&entry.available;this.catalogLabels.checked=!!config&&config.labels;
         this.catalogLimit.enabled=!!entry&&entry.available&&entry.hasMagnitude;
         this.catalogLimit.currentItem=config?this.catalogLimit.values.indexOf(config.mode):0;
         this.catalogMagnitude.enabled=this.catalogLimit.enabled&&config.mode==='manual';this.catalogMagnitude.setValue(config?config.magnitude:12);
         let choice=entry?ablChartCatalogOptions({catalogs:this.catalogSettings}).find(c=>c.key===entry.key):null;
         this.catalogHint.text=!entry?'Select a catalog row to edit its properties.':entry.label+': '+(!entry.available?'not installed.':!entry.hasMagnitude?'no magnitude data; labels can be changed.':
            config.mode==='unlimited'?'all magnitudes.':'faintest magnitude '+ablCatalogMagnitude(entry,choice,this.settings.coverage).toFixed(1)+(config.mode==='auto'?' (automatic).':'.'));
         this.catalogHint.toolTip=entry?.catalog?entry.catalog.description+'\nAvailable fields: '+entry.catalog.fields.join(', '):'';
      }finally{this.updatingCatalog=false;}
   };
   this.catalogTree.onCurrentNodeUpdated=()=>this.updateCatalogEditor();
   this.catalogTree.onNodeUpdated=(n,column)=>{if(column!==0||this.updatingCatalog||!n.entry.available)return;
      this.catalogSettings[n.entry.key].enabled=n.checked;this.updateCatalogEditor();this.onChanged();};
   this.changeCatalogProperty=()=>{
      if(this.updatingCatalog)return;let entry=this.catalogTree.currentNode?.entry;if(!entry)return;
      Object.assign(this.catalogSettings[entry.key],{labels:this.catalogLabels.checked,mode:this.catalogLimit.values[this.catalogLimit.currentItem],magnitude:this.catalogMagnitude.value});
      this.updateCatalogEditor();this.onChanged();
   };
   this.catalogLabels.onCheck=this.catalogLimit.onItemSelected=this.catalogMagnitude.onValueUpdated=this.changeCatalogProperty;
   let catalogProperties=new VerticalSizer;catalogProperties.spacing=6;catalogProperties.add(this.catalogLabels);
   let limitLabel=new Label(this.catalogPage);limitLabel.text='Magnitude:';catalogProperties.add(limitLabel);
   let limitRow=new HorizontalSizer;limitRow.spacing=8;limitRow.add(this.catalogLimit);limitRow.add(this.catalogMagnitude);limitRow.addStretch();catalogProperties.add(limitRow);catalogProperties.add(this.catalogHint);catalogProperties.addStretch();
   let catalogColumns=new HorizontalSizer;catalogColumns.spacing=12;catalogColumns.add(this.catalogTree);catalogColumns.add(catalogProperties);this.catalogPage.sizer.add(catalogColumns);
   this.borders=new CheckBox(this.annotationPage);this.borders.text='Constellation borders';this.borders.checked=page.details.borders;
   this.borders.toolTip='Draw dashed constellation boundaries from PixInsight’s bundled local data. Solid lines connect constellation stars. No online lookup is required.';
   // Annotation controls edit the proposed values only.
   this.starNames=new CheckBox(this.annotationPage);this.starNames.text='Star names';
   this.starMagnitudes=new CheckBox(this.annotationPage);this.starMagnitudes.text='Star magnitudes';
   this.starNames.toolTip='Label bright named stars from the bundled catalog; use common names where available.';
   this.starMagnitudes.toolTip='Label stellar magnitudes from the active local catalog. Passbands differ between Gaia and named-star catalogs; these are catalog brightness values.';
   this.objectDetails=new CheckBox(this.annotationPage);this.objectDetails.text='Object details';
   this.objectDetails.toolTip='Add catalog type, major/minor size in arcminutes and magnitude where available. Missing values are omitted.';
   this.contours=new CheckBox(this.annotationPage);this.contours.text='Nebula contours';
   this.contours.toolTip='Draw nebula outlines from PixInsight local databases by default, or from a custom Stellarium outlines.dat file. Choose the source and bundled outline brightness level in Configuration. Uncheck to hide all nebula contours.';
   for(let key of ['borders','contours','starNames','starMagnitudes','objectDetails']){
      this[key].checked=page.details[key];this[key].onCheck=()=>this.onChanged();this.annotationPage.sizer.add(this[key]);
   }
   this.contours.enabled=ablContoursAvailable(manager.contourState);if(!this.contours.enabled)this.contours.checked=false;
   this.values=()=>({catalogs:ABL.copy(this.catalogSettings),borders:this.borders.checked,starNames:this.starNames.checked,starMagnitudes:this.starMagnitudes.checked,objectDetails:this.objectDetails.checked,contours:this.contours.checked});
   this.setValues=(value,settings,outlineAvailable)=>{
      let details=ablChartDetailSettings(value);this.settings=ABL.copy(settings);this.catalogSettings=details.catalogs;
      this.updatingCatalog=true;
      try{for(let n of this.catalogNodes){this.catalogSettings[n.entry.key].enabled=n.entry.available&&this.catalogSettings[n.entry.key].enabled;n.checked=this.catalogSettings[n.entry.key].enabled;}}
      finally{this.updatingCatalog=false;}
      for(let key of ['borders','contours','starNames','starMagnitudes','objectDetails'])this[key].checked=details[key];
      this.contours.enabled=outlineAvailable;if(!outlineAvailable)this.contours.checked=false;this.updateCatalogEditor();
   };
   this.detailsGroup.sizer.add(this.annotationPage);this.detailsGroup.sizer.add(this.catalogPage);
   if(this.catalogNodes.length)this.catalogTree.currentNode=this.catalogNodes[0];this.updateCatalogEditor();
   this.sizer=new VerticalSizer;this.sizer.add(this.detailsGroup);
}}

// A draft occupies the usual hint row, keeping the chart and its scale
// visible while typing. Only Apply writes to the current target's layout.
class ABLCustomLabelForm extends Control { constructor(editor){
   super(editor.page);
   this.setFixedHeight(editor.page.hoverInfo.height);
   const row=this.sizer=new HorizontalSizer;row.spacing=6;
   const caption=new Label(this);caption.text='Label';row.add(caption);
   this.input=new Edit(this);this.input.setMinWidth(this.logicalPixelsToPhysical(130));
   this.input.toolTip='Enter up to 80 characters. Return applies the label and Escape cancels.';
   row.add(this.input,100);
   this.colorBox=new ComboBox(this);this.colorBox.setFixedWidth(this.logicalPixelsToPhysical(145));
   this.colorBox.toolTip='Chart accent follows the active style. Choose a fixed color to keep it across styles.';
   this.setColor=color=>{
      this.color=color;
      const palette=[['Chart accent',null],['White',0xffffffff],['Black',0xff000000],['Gold',0xffffbf42],
         ['Cyan',0xff42d8ff],['Red',0xffed5151],['Green',0xff4ed38a],['Blue',0xff3466d6]];
      if(!palette.some(entry=>entry[1]===color))palette.push(['#'+color.toString(16).slice(-6).toUpperCase(),color]);
      this.colors=palette.map(entry=>entry[1]);this.colorBox.clear();
      for(let [name,rgb] of palette){
         const swatch=new Bitmap(14,14);swatch.fill(rgb??ablChartStyle(editor.page.settings.style).accent);
         this.colorBox.addItem(name,swatch);
      }
      this.colorBox.addItem('Custom color…');this.colorBox.currentItem=this.colors.indexOf(color);
   };
   this.colorBox.onItemSelected=i=>editor.manager.safe(()=>{
      if(i<this.colors.length)this.color=this.colors[i];
      else{
         let d=new SimpleColorDialog(this.color??ablChartStyle(editor.page.settings.style).accent,this);
         d.alphaEnabled=false;
         this.setColor(editor.manager.executeDialog(d)?(d.color|0xff000000)>>>0:this.color);
      }
      editor.page.chart.update();
   });
   row.add(this.colorBox);
   this.leader=new CheckBox(this);this.leader.text='Leader line';
   this.leader.toolTip='With a leader, dragging the text keeps the sky anchor fixed. Without a leader, the text moves to a new sky position.';
   this.leader.onCheck=()=>editor.page.chart.update();row.add(this.leader);
   this.applyButton=ablButton(this,'Apply',()=>editor.manager.safe(()=>editor.saveDraft()));
   this.cancelButton=ablButton(this,'Cancel',()=>editor.finishDraft());
   row.add(this.applyButton);row.add(this.cancelButton);
   this.input.onTextUpdated=text=>{
      const n=ablCustomLabelText(text).length;
      this.applyButton.enabled=n>0&&n<=80;
      caption.text=n>80?'Limit 80':'Label';editor.page.chart.update();
   };
   this.input.onKeyPress=key=>{
      if(key===KeyCode.Escape){editor.finishDraft();return true;}
      if(key!==KeyCode.Return)return false;
      if(this.applyButton.enabled)this.applyButton.onClick();return true;
   };
   this.load=item=>{
      this.input.text=item.text;this.setColor(item.color);this.leader.checked=item.leader;
      this.input.onTextUpdated(item.text);
   };
   this.value=item=>({...item,text:ablCustomLabelText(this.input.text),color:this.color,leader:this.leader.checked,
      dx:this.leader.checked?item.dx:null,dy:this.leader.checked?item.dy:null});
   this.visible=false;
}}

// A label is a single catalog text line. Use its engine key and field, not
// its caption, since names and magnitudes can repeat on the same chart.
class ABLChartLabelEditor {
   constructor(page,controls){
      this.page=page;this.manager=page.manager;this.key='';this.undo=[];this.redo=[];
      this.toggle=new CheckBox(page);this.toggle.text='Edit labels';
      this.toggle.toolTip='Add your own labels or adjust catalog labels. Changes are saved for this target in PixInsight settings.';
      controls.addSpacing(12);controls.add(this.toggle);
      this.bar=new Control(page);let row=this.bar.sizer=new HorizontalSizer;row.spacing=6;
      this.bar.setFixedHeight(page.pickInfo.height);
      let button=(title,tip,action)=>{
         let b=ablButton(this.bar,title,()=>this.manager.safe(action),tip);row.add(b);return b;
      };
      this.form=new ABLCustomLabelForm(this);
      this.addButton=button('Add label','Click inside the overview or close-up to anchor a new label.',()=>{
         const start=!this.placing;
         this.clearSelection();this.placing=start;this.update();page.chart.update();
      });
      let sizeLabel=new Label(this.bar);sizeLabel.text='Size';row.add(sizeLabel);
      this.size=new ComboBox(this.bar);
      this.scales=ABL_LABEL_SCALES;
      for(let percent of this.scales)this.size.addItem(percent+'%');
      this.size.onItemSelected=i=>this.manager.safe(()=>this.change('size',this.scales[i]/100));row.add(this.size);
      this.hideButton=button('Hide','Hide this line. Undo or Reset all restores hidden labels.',()=>this.change('hide'));
      this.leaderButton=button('Auto leader','Return the end of the leader line to automatic placement.',()=>this.change('leader'));
      this.editButton=button('Edit label','Change the text, color or leader line of this custom label.',()=>this.startDraft(this.selected.frame,this.selected.line.custom));
      this.restoreButton=button('Reset label','Restore the selected line to its original position and size.',()=>this.change('reset'));
      row.addSpacing(12);
      this.undoButton=button('Undo','Undo the last label edit for this target.',()=>this.apply(this.undo.at(-1),'undo'));
      this.redoButton=button('Redo','Redo the last label edit for this target.',()=>this.apply(this.redo.at(-1),'redo'));
      row.addSpacing(12);
      this.resetButton=button('Reset all','Restore catalog labels and reset custom label sizes and offsets on both maps. Keep custom text, color and sky positions.',()=>{
         const next={main:[],inset:[]};
         if(this.edits.custom)next.custom=this.edits.custom.map(v=>({...v,scale:1,dx:null,dy:null}));
         this.apply(next,'reset');
      });
      row.addStretch();
      this.toggle.onCheck=checked=>{
         this.toggle.checked=checked;this.clearSelection();page.view.drag=null;
         page.pickedHit=page.hoverHit=null;page.updateInspection();page.chart.update();
         this.manager.updateMinimumSize();
      };
      this.clearSelection();
   }
   get active(){return this.toggle.checked;}
   get frames(){return this.page.vectorChart?.labelFrames||[];}
   get edits(){return this.manager.labelLayouts.get(this.key);}
   clearSelection(){this.selected=this.hover=this.drag=this.draft=null;this.placing=false;}
   startDraft(frame,item){
      this.placing=false;this.hover=this.drag=null;
      this.draft={frame,item};this.form.load(item);this.update();
      this.form.input.hasFocus=true;this.page.chart.update();
   }
   finishDraft(){
      this.draft=null;this.update();this.page.chart.update();
   }
   saveDraft(){
      if(!this.draft||!this.form.applyButton.enabled)return;
      const {frame,item}=this.draft,next=this.form.value(item);
      const edits=this.edits,custom=(edits.custom||[]).slice();
      const index=custom.findIndex(v=>v.id===item.id);
      if(index<0)custom.push(next);else custom[index]=next;
      this.apply({...edits,custom});
      const line=frame.customLines.find(l=>l.custom.id===item.id);
      this.selected=line?{frame,line}:null;
      this.finishDraft();
   }
   target(key){
      if(key===this.key)return;
      this.key=key;this.clearSelection();this.undo=[];this.redo=[];
   }
   update(){
      const p=this.page,on=this.active,line=this.selected?.line,edits=this.edits;
      this.toggle.enabled=on||this.frames.length>0;
      this.form.visible=!!this.draft;p.hoverInfo.visible=!this.draft;
      if(this.showing!==on){
         this.showing=on;this.bar.visible=on;
         p.pickInfo.visible=p.pickAction.visible=p.showPickButton.visible=!on;
      }
      p.updateViewCursor();
      if(!on)return;
      const ready=!!this.frames.length&&!p.rendering&&!p.disposed;
      const custom=line?.custom;
      this.bar.enabled=ready&&!this.draft;
      this.addButton.text=this.placing?'Cancel':'Add label';
      this.hideButton.text=custom?'Delete':'Hide';
      this.hideButton.toolTip=custom?'Delete this custom label. Undo restores it.':'Hide this catalog line. Undo or Reset all restores hidden labels.';
      this.leaderButton.visible=!custom;this.editButton.visible=!!custom;
      this.size.enabled=this.hideButton.enabled=!!line;
      this.size.currentItem=this.scales.indexOf(Math.round((line?.fontScale??1)*100));
      this.leaderButton.enabled=!!line?.leaderAnchor;this.restoreButton.enabled=line?.edited===true;
      this.undoButton.enabled=!this.placing&&this.undo.length>0;
      this.redoButton.enabled=!this.placing&&this.redo.length>0;
      this.resetButton.enabled=!this.placing&&!!(edits.main.length||edits.inset.length||edits.custom?.some(v=>v.scale!==1||v.dx!==null));
      const hint=this.placing?'Click a point inside the map to place a label · Cancel to stop':
         custom?'Custom label · '+ABL.formatRA(custom.ra)+' '+ABL.formatDec(custom.dec)+(custom.leader?' · Drag the text to move it or the gold dot to move its sky anchor':' · Drag to change sky position'):
         line?line.text+' · Drag to move'+(line.leader?' · Drag the gold dot to move the leader end':' · Move away from the object to add a leader'):
         'Select or drag a label · Add label to mark a sky position · Wheel to zoom · Drag empty sky to pan';
      p.hoverInfo.text=ready?hint:'';p.hoverInfo.toolTip='';
   }
   apply(next,mode='edit'){
      const p=this.page,c=p.vectorChart;
      if(!this.active||!c||!next||p.rendering||p.disposed)return;
      const previous=this.edits;
      if(JSON.stringify(previous)===JSON.stringify(next))return;
      let bitmap;
      try{bitmap=this.manager.relabelChart(c,next,()=>this.manager.labelLayouts.save(this.key,next));}
      finally{
         // Repainting recreates the custom hit rectangles, even on rollback.
         if(this.selected?.line.custom){
            const {frame,line}=this.selected;
            const match=frame.customLines.find(l=>l.custom.id===line.custom.id);
            this.selected=match?{frame,line:match}:null;
         }
         this.hover=null;
         if(!bitmap)this.update();
      }
      if(mode==='undo'){this.undo.pop();this.redo.push(previous);}
      else{
         if(mode==='redo')this.redo.pop();else this.redo=[];
         this.undo.push(previous);if(this.undo.length>32)this.undo.shift();
      }
      if(this.selected?.line.deleted||mode!=='edit')this.clearSelection();
      p.bitmap.clear();p.bitmap=bitmap;p.loadedPath=c.path;p.exportPath='';
      p.vectorTiles.use(null,0);p.vectorTiles.use(c.recording,c.background);
      this.update();p.updateInfo();p.chart.update();
   }
   changeCustom(kind,value){
      const {frame,line}=this.selected,edits=this.edits;
      const next={...edits,custom:edits.custom.slice()};
      const index=next.custom.findIndex(v=>v.id===line.custom.id);
      if(index<0)return;
      const item=next.custom[index]={...line.custom};
      if(kind==='hide'){
         next.custom.splice(index,1);
         if(!next.custom.length)delete next.custom;
      }else if(kind==='reset'){item.scale=1;item.dx=item.dy=null;}
      else if(kind==='size')item.scale=value;
      else if(kind==='move'||kind==='anchor'){
         const r=kind==='anchor'?line.rect:value,x=(r.x0+r.x1)/2,y=(r.y0+r.y1)/2;
         const anchor=kind==='anchor'?value:item.leader?line.center:{x,y};
         if(kind==='anchor'||!item.leader){
            const position=ablLabelSkyPosition(frame,anchor);
            if(!position)return;
            Object.assign(item,position);
         }
         if(item.leader){item.dx=x-anchor.x;item.dy=y-anchor.y;}
      }
      this.apply(next);
   }
   change(kind,value){
      if(!this.selected)return;
      if(this.selected.line.custom)return this.changeCustom(kind,value);
      const {frame,line}=this.selected,edits=this.edits,map=ChartLabels.EditMap(edits[frame.panel]);
      let entry=map.get(line.editKey)||{key:line.editKey,lines:{}};
      if(kind==='reset')delete entry.lines[line.editLine];
      else{
         const copy={editLine:line.editLine,center:line.center,rect:line.rect,edited:true,fontScale:line.fontScale??1,leaderAnchor:line.leaderAnchor};
         if(kind==='hide')copy.deleted=true;
         if(kind==='size'){
            if(copy.fontScale===value)return;
            copy.fontScale=value;
         }
         if(kind==='move')copy.rect=value;
         if(kind==='leader')copy.leaderAnchor=value||null;
         Object.assign(entry.lines,ChartLabels.LineEdits([copy]));
      }
      if(Object.keys(entry.lines).length)map.set(entry.key,entry);else map.delete(entry.key);
      this.apply({...edits,[frame.panel]:ChartLabels.EditList(map)});
   }
   point(r,frame,x,y){
      return {x:(x-Math.round(r.x))/r.scale-frame.x,y:(y-Math.round(r.y))/r.scale-frame.y};
   }
   hit(r,x,y){
      const tolerance=this.page.logicalPixelsToPhysical(3)/r.scale;
      const handleTolerance=this.page.logicalPixelsToPhysical(6)/r.scale;
      if(this.selected?.line.custom?.leader){
         const {frame,line}=this.selected,p=this.point(r,frame,x,y);
         if(Math.hypot(p.x-line.center.x,p.y-line.center.y)<=handleTolerance)return {frame,line,anchor:true};
      }else if(this.selected?.line.leader){
         const {frame,line}=this.selected,p=this.point(r,frame,x,y),end=line.leader;
         if(Math.hypot(p.x-end.x1,p.y-end.y1)<=handleTolerance)return {frame,line,handle:true};
      }
      for(let frame of this.frames){
         const p=this.point(r,frame,x,y);
         // Custom text is drawn last. Give it priority over catalog lines.
         for(let i=frame.customLines.length-1;i>=0;--i){
            const line=frame.customLines[i],b=line.rect;
            if(p.x>=b.x0-tolerance&&p.x<=b.x1+tolerance&&p.y>=b.y0-tolerance&&p.y<=b.y1+tolerance)
               return {frame,line};
         }
         let line=frame.state.lineAt(p.x,p.y,tolerance);
         if(line)return {frame,line};
      }
      return null;
   }
   press(r,x,y){
      if(this.draft)return true;
      if(this.placing){
         for(let frame of this.frames){
            const rd=ablLabelSkyPosition(frame,this.point(r,frame,x,y));
            if(!rd)continue;
            this.startDraft(frame,{id:ABL.uuid(),panel:frame.panel,...rd,text:'',color:null,scale:1,leader:true,dx:null,dy:null});
            break;
         }
         return true;
      }
      this.selected=this.hit(r,x,y);this.hover=null;this.update();this.page.chart.update();
      if(!this.selected)return false;
      this.drag={x,y,scale:r.scale};return true;
   }
   move(x,y,buttons){
      if(this.draft||this.placing)return;
      const d=this.drag;
      if(d){
         if(!(buttons&MouseButton.Left))this.drag=null;
         else if(d.value||Math.hypot(x-d.x,y-d.y)>this.page.logicalPixelsToPhysical(3)){
            let {line,frame,handle}=this.selected,r=line.rect,state=frame.state;
            let dx=(x-d.x)/d.scale,dy=(y-d.y)/d.scale;
            if(this.selected.anchor){
               d.value={x:Math.range(line.center.x+dx,0,state.width),y:Math.range(line.center.y+dy,0,state.height)};
            }else if(handle){
               const px=Math.range(line.leader.x1+dx,0,state.width),py=Math.range(line.leader.y1+dy,0,state.height);
               d.value={x:(px-r.x0)/Math.max(1,r.x1-r.x0),y:(py-r.y0)/Math.max(1,r.y1-r.y0)};
            }else{
               dx=Math.range(dx,-r.x0,state.width-r.x1);dy=Math.range(dy,-r.y0,state.height-r.y1);
               d.value={x0:r.x0+dx,x1:r.x1+dx,y0:r.y0+dy,y1:r.y1+dy};
            }
         }
         this.page.chart.update();
      }else if(this.frames.length){
         const hit=this.hit(this.page.previewRect(),x,y);
         if(hit?.line!==this.hover?.line){this.hover=hit;this.page.chart.update();}
      }
   }
   release(x,y){
      this.move(x,y,MouseButton.Left);
      const d=this.drag;this.drag=null;this.page.chart.update();
      if(d?.value)this.manager.safe(()=>this.change(this.selected.anchor?'anchor':this.selected.handle?'leader':'move',d.value));
   }
   paint(g,r){
      // Only the guide box and leader preview follow the pointer. Neither
      // belongs to the chart recording, exported document or raster image.
      // Label fonts already follow chart zoom. Scale only the editing aids.
      const px=n=>this.page.logicalPixelsToPhysical(n),pad=px(3);
      if(this.draft){
         const {frame,item}=this.draft,p=ablLabelMapPoint(frame,item);
         if(!p)return;
         g.antialiasing=true;
         const x=Math.round(r.x)+(frame.x+p.x)*r.scale,y=Math.round(r.y)+(frame.y+p.y)*r.scale;
         const radius=px(6);
         g.pen=new Pen(0xff172332,px(4));g.strokeEllipse(x-radius,y-radius,x+radius,y+radius);
         g.pen=new Pen(0xffffc457,px(2));g.strokeEllipse(x-radius,y-radius,x+radius,y+radius);
         if(!this.selected&&this.form.applyButton.enabled){
            const style=ablChartStyle(this.page.settings.style),line=ablCustomLabelLine(frame,this.form.value(item),style);
            g.pen=new Pen(line.color,1.5*this.page.displayPixelRatio);
            if(line.leader)g.drawLine(x,y,x+(line.leader.x1-p.x)*r.scale,y+(line.leader.y1-p.y)*r.scale);
            g.font=new Font(style.face,Math.max(1,line.font.pixelSize*r.scale),'px');
            g.drawText(x+(line.rect.x0-p.x)*r.scale,y+(line.rect.y1-p.y)*r.scale,line.text);
         }
         return;
      }
      for(let hit of [this.hover,this.selected]){
         if(!hit)continue;
         const {line,frame}=hit,selected=hit===this.selected,d=selected?this.drag?.value:null;
         const box=d&&!hit.handle&&!hit.anchor?d:line.rect,s=r.scale;
         const X=t=>Math.round(r.x)+(frame.x+t)*s,Y=t=>Math.round(r.y)+(frame.y+t)*s;
         const a=X(box.x0)-pad,b=Y(box.y0)-pad,c=X(box.x1)+pad,e=Y(box.y1)+pad;
         const color=selected?0xffffc457:0xff55dbff;
         g.pen=new Pen(0xff152131,px(3));g.strokeRect(a,b,c,e);g.pen=new Pen(color,px(1));g.strokeRect(a,b,c,e);
         if(!selected)continue;
         if(d&&hit.anchor)g.drawLine(X(d.x),Y(d.y),(a+c)/2,(b+e)/2);
         else if(d){
            const end=hit.handle?ChartLabels.LeaderEnd({rect:box,leaderAnchor:d}):{x:(box.x0+box.x1)/2,y:(box.y0+box.y1)/2};
            if(!line.custom||line.custom.leader)g.drawLine(X(line.center.x),Y(line.center.y),X(end.x),Y(end.y));
            if(!hit.handle){
               g.fillRect(a,b,c,e,new Brush(0xe4182232));
               g.font=line.custom?new Font(ablChartStyle(this.page.settings.style).face,Math.max(1,line.font.pixelSize*s),'px'):line.editUnit.group.style.font((line.fontScale??1)*s);
               g.drawText(a+pad,e-pad,line.text);
            }
         }
         if(line.leader||line.custom?.leader){
            const end=line.custom?(d&&hit.anchor?d:line.center):d&&hit.handle?ChartLabels.LeaderEnd({rect:box,leaderAnchor:d}):{x:line.leader.x1,y:line.leader.y1};
            const x=X(end.x),y=Y(end.y),radius=px(4);
            g.fillEllipse(x-radius,y-radius,x+radius,y+radius,new Brush(color));
         }
      }
   }
}

// Each tab page owns its preview bitmap; the manager owns temporary chart
// files and the render cache. Open as image loads independent pixels. Tab
// changes retain preview pixels; a changed target or chart key invalidates
// the affected page, and hidden pages defer rendering until activated.
class ABLChartPage extends Control { constructor(parent,manager,sky){
   super(parent);this.manager=manager;this.sky=sky;this.object=null;this.objectKey=null;this.bitmap=null;this.loadedPath='';this.updating=false;
   this.vectorChart=null;this.vectorTiles=sky?new ChartTileCache(32*1024*1024):null;this.exportPath='';
   this.hitIndex=null;this.hoverHit=null;this.pickedHit=null;
   this.tableGroup=null;this.frameError='';
   this.centerPick=null;this.navigationHistory=[];this.navigationIndex=-1;this.navigationActive=false;
   this.navigationInputKey=null;this.navigationDocument=null;this.pendingView=null;this.activeChartPreset='';
   this.previewState='idle';this.previewError='';this.renderSummary='';this.canPreview=false;
   this.settings=ablPreviewSettings(null,sky,manager.previewPreferences[sky?'sky':'dss']);
   this.catalogEntries=sky?ablChartCatalogs():[];
   this.details=ablChartDetailSettings(manager.previewPreferences.details);
   this.details.contours=sky&&this.details.contours&&ablContoursAvailable(manager.contourState);
   for(let entry of this.catalogEntries)this.details.catalogs[entry.key].enabled=this.details.catalogs[entry.key].enabled&&entry.available;
   this.captureChartPreset=()=>ablChartPresetState({sky:manager.previewPreferences.sky,details:this.details,contourPath:manager.contourPath,outlineLevel:manager.outlineLevel});
   this.syncChartPreset=()=>{
      if(!sky||!this.activeChartPreset)return;
      let preset=manager.chartPresets.find(p=>p.name===this.activeChartPreset);
      if(!preset||JSON.stringify(preset.chart)!==JSON.stringify(this.captureChartPreset()))this.activeChartPreset='';
   };
   this.updateNavigationControls=()=>{
      if(!sky||!this.backButton)return;
      this.backButton.enabled=!this.disposed&&!this.rendering&&this.navigationIndex>0;
      this.forwardButton.enabled=!this.disposed&&!this.rendering&&this.navigationIndex>=0&&this.navigationIndex<this.navigationHistory.length-1;
      this.tableTargetButton.enabled=!this.disposed&&!this.rendering&&this.navigationActive;
      this.scopeLabel.visible=this.scopeSelect.visible=!this.navigationActive;this.browsingLabel.visible=this.navigationActive;
   };
   this.resetNavigation=()=>{
      this.navigationHistory=[];this.navigationIndex=-1;this.navigationActive=false;this.centerPick=null;this.pendingView=null;this.updateNavigationControls();
   };
   this.navigationSnapshot=source=>({object:this.object,group:this.tableGroup,centerPick:this.centerPick,source,
      view:{zoom:this.view.zoom,centerX:this.view.centerX,centerY:this.view.centerY},settingsKey:JSON.stringify(this.captureChartPreset())});
   this.rememberNavigationView=()=>{
      if(this.bitmap&&this.navigationIndex>=0){let entry=this.navigationHistory[this.navigationIndex];
         entry.view={zoom:this.view.zoom,centerX:this.view.centerX,centerY:this.view.centerY};entry.settingsKey=JSON.stringify(this.captureChartPreset());}
   };
   this.restoreViewport=view=>{
      if(!view||!this.bitmap)return;
      this.view={zoom:Math.max(1,Math.min(16,Number(view.zoom)||1)),centerX:Number.isFinite(view.centerX)?Math.max(0,Math.min(1,view.centerX)):.5,centerY:Number.isFinite(view.centerY)?Math.max(0,Math.min(1,view.centerY)):.5,drag:null};
      this.previewRect();this.updateViewCursor();this.chart.update();
   };
   this.showNavigationEntry=entry=>{
      this.navigationActive=!entry.source;
      let view=entry.settingsKey===JSON.stringify(this.captureChartPreset())?entry.view:null;
      this.displayTarget(entry.object,entry.group,entry.centerPick,view);this.updateNavigationControls();
   };
   this.centerOnSelection=()=>{
      if(!sky||!this.pickedHit||!this.bitmap||this.rendering||this.disposed)return false;
      let pick=ablNavigationPick(this.pickedHit),object=ablChartPickObject(pick);ABL.meta(object).objectId=pick.objectId;
      if(ablNavigationIdentity(object,null,pick)===ablNavigationIdentity(this.object,this.tableGroup,this.centerPick))return false;
      return this.browseChart(object,null,pick);
   };
   this.browseChart=(object,group,pick)=>{
      if(this.navigationIndex<0){this.navigationHistory=[this.navigationSnapshot(true)];this.navigationIndex=0;}else this.rememberNavigationView();
      this.navigationHistory=this.navigationHistory.slice(0,this.navigationIndex+1);
      let entry={object,group,centerPick:pick,source:false,view:null,settingsKey:JSON.stringify(this.captureChartPreset())};
      this.navigationHistory.push(entry);
      // Keep target snapshots and view transforms only, never retained native
      // engines or bitmaps. Bound the session's navigation history.
      if(this.navigationHistory.length>32)this.navigationHistory.shift();
      this.navigationIndex=this.navigationHistory.length-1;this.showNavigationEntry(entry);return true;
   };
   this.navigateChart=delta=>{
      let index=this.navigationIndex+delta;
      if(!sky||this.rendering||this.disposed||![-1,1].includes(delta)||index<0||index>=this.navigationHistory.length)return false;
      this.rememberNavigationView();this.navigationIndex=index;this.showNavigationEntry(this.navigationHistory[index]);return true;
   };
   this.returnToTableTarget=()=>{
      if(this.rendering||this.disposed)return;
      this.navigationInputKey=null;this.navigationDocument=null;this.resetNavigation();manager.updateSelection();
   };
   this.availableDetails=()=>['borders','starNames','starMagnitudes','objectDetails'].concat(ablContoursAvailable(manager.contourState)?['contours']:[]);
   this.allDetailsEnabled=()=>sky&&(!ablMilkyWayAvailable()||this.settings.milkyWay)&&this.availableDetails().every(key=>this.details[key])&&this.catalogEntries.filter(e=>e.available).every(e=>this.details.catalogs[e.key].enabled);
   this.setAllDetails=checked=>{
      let value=manager.currentConfiguration(),available=this.availableDetails();
      for(let key of ['borders','starNames','starMagnitudes','objectDetails','contours'])value.details[key]=checked&&available.includes(key);
      for(let entry of this.catalogEntries)value.details.catalogs[entry.key].enabled=checked&&entry.available;
      if(ablMilkyWayAvailable())value.sky.milkyWay=checked;
      // This shortcut uses the same persisted preferences as Configuration.
      manager.applyConfiguration(value);
   };
   this.chartOptions=()=>Object.assign(ABL.copy(this.details),ABL.chartAppearance(this.settings),{style:this.settings.style,labelDensity:this.settings.labelDensity,contourPath:manager.contourPath,outlineLevel:manager.outlineLevel,inset:this.settings.inset,insetDegrees:this.settings.insetDegrees,labelEdits:this.labelEditor?.edits},this.tableGroup?{tableTargets:ABL.copy(this.tableGroup.targets),fieldOutline:this.tableGroup.outline}:this.centerPick?{centerPick:ABL.copy(this.centerPick)}:{});
   // One information block owns target identity, size, progress, source,
   // coverage limitations and errors. The image area contains only the image.
   this.info=new Label(this);this.info.useRichText=true;this.info.wordWrapping=true;
   this.updateInfo=()=>{
      let o=this.object,r=o?ABL.record(o,manager.doc):null,size=o?ABL.angularSize(o):null,position=o?ABL.position(o):null;
      let lines=[r?'<b>'+ABL.html(ABL.objectHeading(r.designation,r.name))+'</b> · Size: '+ABL.html(sky?ablChartSizeText(size):ABL.sizeText(size)):'<b>No object selected</b>'];
      if(this.tableGroup)lines=['<b>'+ABL.html(this.tableGroup.title)+'</b> · '+(this.tableGroup.outline?'Image footprint in red':'All filtered objects')+' · '+this.tableGroup.targets.length+' shown'];
      if(position&&position.ra!==null&&position.dec!==null)lines.push('J2000: '+ABL.formatRA(position.ra)+' '+ABL.formatDec(position.dec));
      let status=!o?'Select an object in the Table tab.':!this.canPreview?'Enter coordinates through Edit object.':this.previewState==='loading'?(sky?'Rendering finder chart…':'Loading DSS2 Red survey image…'):this.previewState==='error'?'Preview unavailable: '+this.previewError:this.bitmap?this.renderSummary:'Preview updates automatically when this tab is active.';
      if(this.frameError)status=this.frameError;
      if(this.navigationActive)status+=' · Browsing chart objects; table and DSS target unchanged';
      if(this.bitmap)status+=' · View: '+(this.view.zoom===1?'Fit':Math.round(this.view.zoom*100)+'% of fit');
      lines.push(ABL.html(status));
      if(this.tableGroup){let missing=this.tableGroup.targets.filter(t=>!ablChartTargetPosition(t));
         if(missing.length)lines.push(ABL.html(missing.length+' without coordinates; listed in the object key but not plotted.'));
         else if(this.canPreview&&!this.bitmap&&!this.tableGroup.outline)lines.push('Coverage fits all shown objects. Numbered markers match the object key; close-up is omitted.');
      }
      if(!sky&&size&&size.majorArcmin>120)lines.push('Object exceeds DSS coverage: the maximum 120′ field is used.');
      else if(sky&&size&&size.majorArcmin>7200)lines.push('Sky coverage is limited to 120°.');
      if(sky){let state=manager.contourState,source=state.status==='bundled'?'Bundled PixInsight outlines · '+NebulaOutlines.levelNames[manager.outlineLevel]:state.status==='loaded'?'Custom outlines: '+manager.contourPath.replace(/.*[\\/]/,''):'Nebula outlines unavailable · check Configuration';lines.push(ABL.html(source+(ablContoursAvailable(state)?this.details.contours?' · contours enabled':' · contours off':'')));}
      if(this.exportPath)lines.push('Exported chart: '+ABL.html(this.exportPath.replace(/.*[\\/]/,'')+(this.exportReport?' · '+this.exportReport:'')));
      this.info.text=lines.join('<br/>');this.info.toolTip=this.previewError||this.frameError||this.exportPath||(this.tableGroup?this.tableGroup.targets.filter(t=>!ablChartTargetPosition(t)).map(t=>t.name+' — coordinates missing').join('\n'):sky?manager.contourPath:'DSS2 Red survey at STScI');
   };
   this.clearPreview=()=>{this.labelEditor?.clearSelection();this.pendingView=null;if(this.bitmap){this.bitmap.clear();this.bitmap=null;}this.vectorChart=null;this.hitIndex=null;this.hoverHit=this.pickedHit=null;if(this.updateInspection)this.updateInspection();if(this.vectorTiles)this.vectorTiles.use(null,0);this.exportPath='';this.resetView(false);this.loadedPath='';this.renderSummary='';this.previewError='';this.previewState='idle';if(manager.updateImageAction)manager.updateImageAction();if(this.retryButton)this.retryButton.visible=false;this.updateInfo();this.chart.update();};
   this.effectiveSettings=preferences=>{
      let value=ablPreviewSettings(this.object,sky,preferences);
      if(this.tableGroup){value.inset=false;try{value.coverage=ablGroupChartFrame(this.tableGroup,preferences).coverage;}catch(e){/* updateFields presents framing errors in the information block. */}}
      return value;
   };
   this.updateFields=()=>{
      this.frameError='';
      if(this.tableGroup){
         try{let frame=ablGroupChartFrame(this.tableGroup,manager.previewPreferences.sky);
            this.object={designation:this.tableGroup.title,ra:ABL.formatRA(frame.ra),dec:ABL.formatDec(frame.dec)};
         }catch(e){this.object=null;this.frameError=String(e.message||e);}
      }
      let object=this.object,position=object?ABL.position(object):{ra:null,dec:null};
      this.settings=this.effectiveSettings(manager.previewPreferences[sky?'sky':'dss']);
      if(!manager.contourState||manager.contourState.path!==manager.contourPath||manager.contourState.status==='loaded'&&!File.exists(manager.contourPath))manager.contourState=ablContourFileState(manager.contourPath);
      let state=manager.contourState,loaded=ablContoursAvailable(state);
      if(!loaded)this.details.contours=false;
      if(manager.updateFinderActions)manager.updateFinderActions();
      this.canPreview=position.ra!==null&&position.dec!==null;this.updateInfo();this.updateNavigationControls();
      if(manager.updateMinimumSize)manager.updateMinimumSize();
   };
   this.targetKey=(object,tableGroup,centerPick=null)=>{
      let r=object?ABL.record(object,manager.doc):null;
      return tableGroup?JSON.stringify(tableGroup):r?JSON.stringify([r.id,r.designation,r.name,ABL.position(object),ABL.angularSize(object),ABL.objectType(object),centerPick]):'';
   };
   this.displayTarget=(object,tableGroup=null,centerPick=null,viewport=null)=>{
      let key=this.targetKey(object,tableGroup,centerPick);
      if(key===this.objectKey){if(viewport)this.restoreViewport(viewport);return;}
      this.tableGroup=tableGroup?ABL.copy(tableGroup):null;this.object=object?ABL.copy(object):null;this.centerPick=centerPick?ABL.copy(centerPick):null;
      if(sky)this.labelEditor.target(tableGroup?.outline?'image:'+JSON.stringify(tableGroup.outline.filter((p,i)=>i%32===0)):tableGroup?'constellation:'+tableGroup.title:ablNavigationIdentity(object,null,centerPick));
      this.objectKey=key;this.redrawTimer.stop();this.pendingRedraw=false;this.clearPreview();this.pendingView=viewport;
      this.updateFields();this.queueRedraw();
   };
   this.setObject=(object,tableGroup=null)=>{
      let key=this.targetKey(object,tableGroup);
      if(sky){
         // A new table target/filter scope or collection replaces the browsing
         // context. Refreshes with the same input must not recenter navigation.
         if(key!==this.navigationInputKey||manager.doc!==this.navigationDocument){
            this.navigationInputKey=key;this.navigationDocument=manager.doc;this.resetNavigation();
         }else if(this.navigationActive)return;
      }
      this.displayTarget(object,tableGroup);
   };
   this.renderPreview=()=>{
      if(this.rendering||this.disposed)return;this.redrawTimer.stop();this.pendingRedraw=false;this.rendering=true;
      try{
      if(!this.object||!this.canPreview)return;
      // Enforce the DSS cap again immediately before every request, including
      // when a manual width was entered or automatic fitting was unchecked.
      this.updateFields();let object=this.object,field=this.settings.coverage;this.previewState='loading';this.previewError='';this.updateInfo();manager.updateMinimumSize();
      let response=ablBusy(manager,sky?'Creating a finder chart…':'Loading DSS2 Red survey image…',()=>sky?
         manager.io.skyChart(object,ABL.chartFraming(object,true).field,field,this.chartOptions()):manager.io.finder(object,ABL.dssField(object,field)),false);
      let path=typeof response==='string'?response:response.path,bitmap=new Bitmap(path);
      if(bitmap.isNull)throw Error('No chart image was returned. Try again with a different field.');
      let restore=this.pendingView;this.clearPreview();this.bitmap=bitmap;this.loadedPath=path;this.loadedField=field;
      if(sky&&response.recording instanceof ChartRecording){this.vectorChart=response;this.hitIndex=new ABLChartHitIndex(response.picks);this.vectorTiles.use(response.recording,response.background);}
      this.restoreViewport(restore);this.chart.update();
      const source=sky&&response.starSource?ablStarSourceText(response):response.catalog||'local catalogs';
      this.previewState='ready';this.renderSummary=sky?ablChartStyle(this.settings.style).name+' · '+field+'° coverage · target at crosshair · '+source+(Number.isFinite(response.objectCount)?' · '+response.objectCount+' catalog objects':''):'DSS2 Red · '+field+' × '+field+' arcmin · target at crosshair';
      if(this.tableGroup)this.renderSummary=ablChartStyle(this.settings.style).name+' · '+field+'° coverage · '+(this.tableGroup.outline?'Image review':this.tableGroup.targets.filter(ablChartTargetPosition).length+' numbered table objects')+' · '+source;
      if(sky&&response.projectionName)this.renderSummary+=' · '+response.projectionName;
      if(sky&&response.milkyWay)this.renderSummary+=' · Milky Way shading';
      else if(sky&&this.settings.milkyWay&&response.milkyWayAvailable===false)this.renderSummary+=' · Milky Way database unavailable';
      if(sky&&this.details.contours)this.renderSummary+=' · '+(response.contourCount||0)+' nebula contours';
      if(sky&&response.inset)this.renderSummary+=' · close-up '+response.inset.coverage+'°'+(Number.isFinite(response.inset.starLimit)?' to '+(response.starBand||'mag')+' '+response.inset.starLimit.toFixed(1):'');
      this.updateInfo();manager.updateMinimumSize();
   }catch(e){this.previewError=String(e.message||e);this.previewState='error';this.retryButton.visible=true;this.updateInfo();manager.updateMinimumSize();}finally{this.rendering=false;this.updateNavigationControls();this.updateInspection();if(manager.updateImageAction)manager.updateImageAction();}
   };
   this.retryButton=ablButton(this,'Retry',()=>this.queueRedraw(),'Retry this preview after a failed request.');this.retryButton.visible=false;
   // A single-shot timer coalesces edits and is stopped before rendering.
   // Never render recursively from processEvents, on a hidden tab, behind a
   // modal editor, after closing, or during another manager operation.
   this.pendingRedraw=false;this.rendering=false;this.disposed=false;
   this.redrawTimer=new Timer(.45,false,this);
   this.queueRedraw=()=>{
      this.redrawTimer.stop();
      if(this.disposed||!this.object||!this.canPreview){this.pendingRedraw=false;return;}
      this.pendingRedraw=true;
      if(manager.tabs.currentPageIndex===(sky?1:2)&&manager.visible)this.redrawTimer.start();
   };
   this.redrawTimer.onTimeout=()=>{
      if(!this.pendingRedraw||this.disposed||!manager.visible||manager.tabs.currentPageIndex!==(sky?1:2))return;
      if(this.rendering||manager.chartPauseDepth||!manager.enabled||!manager.isActiveWindow){this.redrawTimer.start();return;}
      if(!this.object||!this.canPreview){this.pendingRedraw=false;return;}
      this.renderPreview();
   };
   this.optionsChanged=()=>{this.updateFields();this.clearPreview();this.syncChartPreset();this.queueRedraw();};
   this.activate=()=>{this.updateFields();if(!this.bitmap)this.queueRedraw();};
   let controls=new HorizontalSizer;controls.spacing=8;
   if(sky){
      this.backButton=ablTool(this,':/icons/arrow-left.png','Back to the previous Finder target. Retains current chart settings; restores zoom and pan if the settings still match.',()=>manager.safe(()=>this.navigateChart(-1)));
      this.forwardButton=ablTool(this,':/icons/arrow-right.png','Forward to the next Finder target in this session.',()=>manager.safe(()=>this.navigateChart(1)));
      this.tableTargetButton=ablTool(this,':/file-explorer/home.png','Return to the current table target or filtered-object chart and clear browsing history. Table selection, filters and DSS are retained.',()=>manager.safe(()=>this.returnToTableTarget()));
      this.centerPickButton=ablButton(this,'Center on selection',()=>manager.safe(()=>this.centerOnSelection()),
         'Center the Finder chart on this object using the current chart settings. Leaves table selection, filters, export checks and the DSS target unchanged. Use Back/Forward or Return to table target above to navigate.');
      controls.add(this.backButton);controls.add(this.forwardButton);controls.add(this.tableTargetButton);controls.add(this.centerPickButton);controls.addSpacing(12);
      this.browsingLabel=new Label(this);this.browsingLabel.text='Chart selection';this.browsingLabel.visible=false;
      this.scopeLabel=new Label(this);this.scopeLabel.text='Chart:';this.scopeLabel.textAlignment=TextAlignment.Left|TextAlignment.VertCenter;
      this.scopeSelect=new ComboBox(this);this.scopeSelect.addItem('Selected object');this.scopeSelect.addItem('All filtered objects');this.scopeSelect.enabled=false;
      this.scopeSelect.toolTip='With a constellation filter active, chart every object currently shown in the table. All other filters and the selected list apply; checks and highlighted rows do not limit the chart. Coverage expands to fit the objects and their sizes. Numbered markers match the object key. DSS remains a single-object image.';
      this.scopeSelect.onItemSelected=()=>manager.updateSelection();controls.add(this.scopeLabel);controls.add(this.scopeSelect);controls.add(this.browsingLabel);
      this.updateNavigationControls();
   }
   if(!sky){controls.addStretch();controls.add(this.retryButton);}
   this.chart=new Control(this);this.chart.setScaledMinSize(620,360);this.chart.mouseTracking=sky;
   // Zoom changes only the viewport transform. Finder paints cached vectors
   // at display resolution; DSS magnifies its bitmap. Neither queries a catalog.
   // Store a normalized center so resizing keeps the viewed region centered.
   this.view={zoom:1,centerX:.5,centerY:.5,drag:null};
   const arrowCursor=new Cursor(StdCursor.Arrow),panCursor=new Cursor(StdCursor.OpenHand),dragCursor=new Cursor(StdCursor.ClosedHand);
   const placeCursor=new Cursor(StdCursor.Cross);
   this.updateViewCursor=()=>{this.chart.cursor=this.labelEditor?.placing?placeCursor:this.view.drag&&this.view.drag.moved&&this.view.zoom>1?dragCursor:this.bitmap&&this.view.zoom>1?panCursor:arrowCursor;};
   this.resetView=(notify=true)=>{this.view={zoom:1,centerX:.5,centerY:.5,drag:null};this.hoverHit=null;this.updateViewCursor();if(notify){this.updateInfo();this.updateInspection();this.chart.update();}};
   this.previewRect=()=>{
      if(!this.bitmap)return null;
      let width=this.chart.width,height=this.chart.height,v=this.view;
      let scale=Math.max(.0001,Math.min(Math.max(1,width-24)/this.bitmap.width,Math.max(1,height-24)/this.bitmap.height))*v.zoom;
      let w=this.bitmap.width*scale,h=this.bitmap.height*scale;
      // Center short axes; clamp long axes so dragging never loses the image.
      let x=w<=width-24?(width-w)/2:Math.min(12,Math.max(width-12-w,width/2-v.centerX*w));
      let y=h<=height-24?(height-h)/2:Math.min(12,Math.max(height-12-h,height/2-v.centerY*h));
      v.centerX=(width/2-x)/w;v.centerY=(height/2-y)/h;
      return {x,y,width:w,height:h,scale};
   };
   this.zoomAt=(x,y,delta)=>{
      if(!this.bitmap||this.disposed||this.rendering||!Number.isFinite(delta)||!delta)return false;
      if(this.labelEditor)this.labelEditor.drag=this.labelEditor.hover=null;
      let before=this.previewRect(),v=this.view,zoom=Math.max(1,Math.min(16,v.zoom*Math.pow(1.25,Math.max(-8,Math.min(8,delta/120)))));
      if(Math.abs(zoom-v.zoom)<1e-10)return true;
      if(zoom<1.000001){this.resetView();return true;}
      // Hold the image point under the pointer fixed, until an image edge
      // prevents further panning. Margins anchor to the nearest image edge.
      x=Math.max(before.x,Math.min(before.x+before.width,x));y=Math.max(before.y,Math.min(before.y+before.height,y));
      let ratio=zoom/v.zoom,u=(x-before.x)/before.width,w=(y-before.y)/before.height;
      v.zoom=zoom;v.centerX=u+(this.chart.width/2-x)/(before.width*ratio);v.centerY=w+(this.chart.height/2-y)/(before.height*ratio);v.drag=null;
      this.hoverHit=null;this.previewRect();this.updateViewCursor();this.updateInfo();this.updateInspection();this.chart.update();return true;
   };
   this.chart.toolTip=sky?'':'Wheel up to zoom in at the pointer; wheel down to zoom out. Drag with the left mouse button to pan. Double-click to fit the whole image. This changes only the preview, not sky coverage or the saved image.';
   this.chart.onMouseWheel=(x,y,delta)=>this.zoomAt(x,y,delta);
   this.pickAt=(x,y)=>{
      const r=this.previewRect();
      return r&&this.hitIndex?this.hitIndex.hit((x-r.x)/r.scale,(y-r.y)/r.scale,r.scale,
         this.logicalPixelsToPhysical(9),this.logicalPixelsToPhysical(2)):null;
   };
   this.chart.onMousePress=(x,y,button)=>{
      if(button!==MouseButton.Left||!this.bitmap||this.disposed||this.rendering)return false;
      let rect=this.previewRect();
      if(this.labelEditor?.active&&this.labelEditor.press(rect,x,y))return true;
      this.view.drag={x,y,moved:false,centerX:this.view.centerX,centerY:this.view.centerY,width:rect.width,height:rect.height};return true;
   };
   this.chart.onMouseMove=(x,y,buttons)=>{
      let drag=this.view.drag;
      if(drag&&!(buttons&MouseButton.Left)){this.view.drag=null;this.updateViewCursor();drag=null;}
      if(drag){
         if(Math.hypot(x-drag.x,y-drag.y)>this.logicalPixelsToPhysical(4))drag.moved=true;
         if(drag.moved&&this.view.zoom>1){
            this.hoverHit=null;this.view.centerX=drag.centerX-(x-drag.x)/drag.width;this.view.centerY=drag.centerY-(y-drag.y)/drag.height;
            this.previewRect();this.updateViewCursor();this.updateInspection();this.chart.update();
         }
      }else if(this.labelEditor?.active)this.labelEditor.move(x,y,buttons);
      else if(sky){let hit=this.pickAt(x,y);if(hit!==this.hoverHit){this.hoverHit=hit;this.updateInspection();this.chart.update();}}
      return true;
   };
   this.chart.onMouseRelease=(x,y,button)=>{
      if(button===MouseButton.Left&&this.labelEditor?.drag){this.labelEditor.release(x,y);return true;}
      if(button!==MouseButton.Left||!this.view.drag)return false;
      let drag=this.view.drag;this.view.drag=null;this.updateViewCursor();
      if(sky&&!this.labelEditor.active&&!drag.moved&&Math.hypot(x-drag.x,y-drag.y)<=this.logicalPixelsToPhysical(4)){
         this.pickedHit=this.pickAt(x,y);this.hoverHit=null;this.updateInspection();this.chart.update();
      }
      return true;
   };
   this.chart.onMouseDoubleClick=(x,y,buttons)=>{
      if(!this.bitmap||!(buttons&MouseButton.Left))return false;
      const editor=this.labelEditor;
      if(editor){
         editor.drag=null;
         if(editor.draft||editor.placing)return true;
         const hit=editor.active?editor.hit(this.previewRect(),x,y):null;
         if(hit?.line.custom){editor.selected=hit;editor.startDraft(hit.frame,hit.line.custom);return true;}
      }
      this.resetView();return true;
   };
   this.chart.onLeave=()=>{if(this.labelEditor)this.labelEditor.hover=null;this.hoverHit=null;this.updateInspection();this.chart.update();return true;};
   this.chart.onResize=()=>{if(this.labelEditor)this.labelEditor.drag=null;this.view.drag=null;this.hoverHit=null;this.previewRect();this.updateViewCursor();this.updateInspection();this.chart.update();};
   this.chart.onHide=()=>{if(this.labelEditor)this.labelEditor.drag=null;this.view.drag=null;this.hoverHit=null;this.updateViewCursor();this.updateInspection();};
   this.chart.onPaint=()=>{let g=new Graphics(this.chart);try{
      g.fillRect(this.chart.boundsRect,new Brush(0xff10141a));
      if(this.bitmap){let r=this.previewRect(),x=r.x,y=r.y,w=r.width,h=r.height;
         // Draw only the visible source region; do not allocate enlarged
         // bitmaps at high zoom. The DSS target marker follows image center.
         let x0=Math.max(0,x),y0=Math.max(0,y),x1=Math.min(this.chart.width,x+w),y1=Math.min(this.chart.height,y+h);
         if(x1>x0&&y1>y0){
            if(this.vectorChart)this.vectorTiles.paint(g,Math.round(x),Math.round(y),r.scale,x0,y0,x1,y1,this.chart.resourcePixelRatio/this.chart.displayPixelRatio);
            else g.drawScaledBitmapRect(new Rect(x0,y0,x1,y1),this.bitmap,new Rect((x0-x)/r.scale,(y0-y)/r.scale,(x1-x)/r.scale,(y1-y)/r.scale));
         }
         const px=n=>this.chart.logicalPixelsToPhysical(n);
         if(this.labelEditor?.active)this.labelEditor.paint(g,r);
         else if(sky){
            for(const hit of [this.pickedHit,this.hoverHit]){
               if(!hit)continue;
               const cx=x+hit.x*r.scale,cy=y+hit.y*r.scale;
               if(cx<0||cy<0||cx>=this.chart.width||cy>=this.chart.height)continue;
               const selected=hit===this.pickedHit,radius=px(selected?12:9);
               g.antialiasing=true;
               g.pen=new Pen(0xff10141a,px(4));g.strokeEllipse(cx-radius,cy-radius,cx+radius,cy+radius);
               g.pen=new Pen(selected?0xffffca60:0xff72ddff,px(2));g.strokeEllipse(cx-radius,cy-radius,cx+radius,cy+radius);
            }
         }else{
            const cx=x+w/2,cy=y+h/2,arm=px(18),gap=px(6);
            g.pen=new Pen(0xff65ff99,px(1));
            g.drawLine(cx-arm,cy,cx-gap,cy);g.drawLine(cx+gap,cy,cx+arm,cy);
            g.drawLine(cx,cy-arm,cx,cy-gap);g.drawLine(cx,cy+gap,cx,cy+arm);
         }
      }
   }finally{g.end();}};
   this.updateInspection=()=>{
      if(!sky||!this.hoverInfo)return;
      this.hoverInfo.text=this.hoverHit?'Hover: '+ablChartPickText(this.hoverHit):'Hover to inspect · Click to select · Wheel to zoom · Drag to pan · Double-click to fit';
      this.hoverInfo.toolTip=this.hoverHit?ablChartPickText(this.hoverHit)+'\nJ2000: '+ABL.formatRA(this.hoverHit.ra)+' '+ABL.formatDec(this.hoverHit.dec)+'\n'+this.hoverHit.catalog:'';
      let hit=this.pickedHit;
      // Hover never scans the collection. Reconcile the selected symbol once
      // per selection or collection revision, including edits and imports.
      if(this.matchHit!==hit||this.matchDocument!==manager.doc||this.matchRevision!==manager.objectRevision){
         this.pickMatches=hit?ablChartPickMatches(manager.doc,hit):[];this.matchHit=hit;this.matchDocument=manager.doc;this.matchRevision=manager.objectRevision;
      }
      let matches=this.pickMatches||[];
      this.pickInfo.text=hit?'Selected: '+ablChartPickText(hit):'No chart object selected';this.pickInfo.toolTip=hit?ablChartPickText(hit):'';
      this.pickAction.text=matches.length?'Edit object…':'Add object…';this.pickAction.enabled=!!hit;
      this.showPickButton.enabled=matches.length>0;
      this.centerPickButton.enabled=!!hit&&ablChartTargetPosition(hit)&&!this.rendering&&!this.disposed;
      this.labelEditor?.update();
   };
   this.resolvePick=()=>{
      let hit=this.pickedHit;if(!hit)return null;
      let matches=ablChartPickMatches(manager.doc,hit);
      if(matches.length<=1)return {hit,id:matches.length?matches[0].id:''};
      // Imported collections can contain ambiguous aliases. Reuse the
      // existing chooser rather than silently editing the first match.
      let d=new ABLDuplicateDialog(manager,ablChartPickObject(hit),matches);d.windowTitle='Choose collection object';d.info.text='More than one collection entry matches this chart identifier. Choose the entry for this action.';d.hint.text='The chart data will not overwrite the selected entry.';d.openButton.text='Choose object';d.backButton.text='Cancel';
      return manager.executeDialog(d)?{hit,id:d.existingObjectId}:null;
   };
   this.sizer=new VerticalSizer;this.sizer.margin=10;this.sizer.spacing=8;this.sizer.add(controls);this.sizer.add(this.info);this.sizer.add(this.chart,100);
   if(sky){
      this.hoverInfo=new Label(this);this.hoverInfo.wordWrapping=true;this.hoverInfo.setFixedHeight(this.logicalPixelsToPhysical(34));
      this.pickInfo=new Label(this);this.pickInfo.wordWrapping=true;this.pickInfo.setScaledMinWidth(100);this.pickInfo.setFixedHeight(this.logicalPixelsToPhysical(38));
      this.pickAction=ablButton(this,'Add object…',()=>manager.safe(()=>{let pick=this.resolvePick();if(!pick)return;if(pick.id)manager.editObject(pick.id);else manager.addObject(pick.hit.designation,ablChartPickObject(pick.hit));this.updateInspection();}),
         'Edit the matching collection entry, even if hidden by filters, or review a new object with local chart facts. Only Apply changes the collection. Look up in the editor can enrich its information.');
      this.showPickButton=ablButton(this,'Show in table',()=>manager.safe(()=>{let pick=this.resolvePick();if(pick&&pick.id)manager.openExistingObject(pick.id,false);}),
         'Reveal the existing object in All objects, clearing table filters. Sorting and export checks are retained.');
      let row=new HorizontalSizer;row.spacing=8;row.add(this.pickInfo,100);row.add(this.pickAction);row.add(this.showPickButton);
      this.labelEditor=new ABLChartLabelEditor(this,controls);
      controls.addStretch();controls.add(this.retryButton);
      this.sizer.add(this.hoverInfo);this.sizer.add(this.labelEditor.form);this.sizer.add(row);this.sizer.add(this.labelEditor.bar);
   }
   this.setObject(null);this.updateInspection();
}}

// Apply returns a complete proposed transfer. Cancel discards the proposal,
// including any new destination, without modifying the live collection.
class ABLListTransferDialog extends Dialog { constructor(parent,mode,ids){
   super(parent);this.windowTitle=mode==='move'?'Move selected to list':'Add selected to list';this.transferResult=null;this.autoDefaultButton=false;
   this.setScaledMinWidth(560);this.ids=ids.slice();this.sourceId='';
   let lists=parent.doc.observingLists,sorted=Object.keys(lists).sort((a,b)=>lists[a].name.localeCompare(lists[b].name));
   const sourceIds=id=>ids.filter(wanted=>lists[id].objects.some(o=>ABL.meta(o).objectId===wanted));
   this.info=new Label(this);this.info.wordWrapping=true;this.info.setFixedWidth(this.logicalPixelsToPhysical(530));
   this.source=new ComboBox(this);this.sourceIds=[''];this.source.addItem('Choose source list');
   for(let id of sorted){let count=sourceIds(id).length;if(count){this.sourceIds.push(id);this.source.addItem(lists[id].name+' ('+count+')');}}
   this.source.currentItem=Math.max(0,this.sourceIds.indexOf(parent.listId));if(!this.source.currentItem&&this.sourceIds.length===2)this.source.currentItem=1;
   this.destination=new ComboBox(this);this.destinationIds=[];
   this.nameEdit=new Edit(this);this.nameEdit.setScaledMinWidth(300);this.nameEdit.enabled=false;
   this.destination.onItemSelected=()=>{this.nameEdit.enabled=this.destinationIds[this.destination.currentItem]==='new';};
   this.updateSource=()=>{
      this.sourceId=mode==='move'?(this.sourceIds[this.source.currentItem]||''):'';
      this.transferIds=mode==='move'?(this.sourceId?sourceIds(this.sourceId):[]):ids.slice();
      let previous=this.destinationIds[this.destination.currentItem];this.destination.clear();this.destinationIds=['','new'];this.destination.addItem('Choose destination list');this.destination.addItem('Create new list…');
      for(let id of sorted)if(id!==this.sourceId){this.destinationIds.push(id);this.destination.addItem(lists[id].name);}
      this.destination.currentItem=Math.max(0,this.destinationIds.indexOf(previous));this.destination.onItemSelected();
      this.info.text=ids.length+' selected object'+(ids.length===1?'':'s')+'. '+(mode==='add'?'Add them to the destination and keep all current memberships.':this.sourceId?'Move '+this.transferIds.length+' from “'+lists[this.sourceId].name+'”. '+(ids.length-this.transferIds.length)+' selected objects outside this source remain unchanged. Other list memberships are kept.':'Choose the list to remove memberships from, then select or create the destination.');
      if(this.applyButton)this.applyButton.enabled=mode==='add'||this.transferIds.length>0;
   };
   this.source.onItemSelected=this.updateSource;
   this.note=new Label(this);this.note.wordWrapping=true;this.note.setFixedWidth(this.logicalPixelsToPhysical(530));this.note.text='Objects already in the destination are not duplicated. Comments, imaging information and other metadata are retained. Save the collection to keep membership changes.';
   this.applyButton=ablButton(this,mode==='move'?'Move':'Add',()=>{try{
      if(mode==='move'&&!this.sourceId)throw Error('Choose a source list.');
      let options={mode,sourceId:this.sourceId};if(this.destinationIds[this.destination.currentItem]==='new')options.newListName=this.nameEdit.text;else options.destinationId=this.destinationIds[this.destination.currentItem];
      this.transferResult=ABL.transferObjects(parent.doc,this.transferIds,options);this.ok();
   }catch(e){parent.error(e);}});this.applyButton.defaultButton=true;
   this.cancelButton=ablButton(this,'Cancel',()=>this.cancel());let buttons=new HorizontalSizer;buttons.spacing=6;buttons.addStretch();buttons.add(this.applyButton);buttons.add(this.cancelButton);
   this.sizer=new VerticalSizer;this.sizer.margin=12;this.sizer.spacing=8;this.sizer.add(this.info);if(mode==='move')this.sizer.add(ablRow(this,'Source list:',this.source));else this.source.hide();this.sizer.add(ablRow(this,'Destination:',this.destination));this.sizer.add(ablRow(this,'New list name:',this.nameEdit));this.sizer.add(this.note);this.sizer.add(buttons);this.updateSource();this.adjustToContents();
}}

// Select one source list and propose a destination before merging any objects.
// A multiple-list file requires an explicit source choice. Source selection
// suggests its saved name without overwriting a name the user has customized.
class ABLListImportDialog extends Dialog { constructor(parent,source,path){
   super(parent);this.windowTitle='Import objects as a list';this.autoDefaultButton=false;this.importOptions=null;
   this.sourceChoices=ABL.importListChoices(source);this.suggestedName='';
   let basename=String(path).replace(/\\/g,'/').split('/').pop(),fallback=basename.replace(/\.(sol|ol|json)$/i,'');
   this.info=new Label(this);this.info.wordWrapping=true;this.info.setFixedWidth(this.logicalPixelsToPhysical(560));this.info.text=ABL.html('File: '+basename);this.info.toolTip=ABL.html(path);
   this.sourceSelect=new ComboBox(this);this.sourceIndexes=[];
   if(this.sourceChoices.length!==1){this.sourceSelect.addItem('Choose list to import');this.sourceIndexes.push(-1);}
   for(let i=0;i<this.sourceChoices.length;++i){let c=this.sourceChoices[i];this.sourceSelect.addItem(c.name+' ('+c.count+' objects)');this.sourceIndexes.push(i);}
   this.sourceSelect.enabled=this.sourceChoices.length>1;this.sourceSelect.toolTip='Only objects belonging to this source list are imported. Other lists in the file remain excluded.';
   this.destination=new ComboBox(this);this.destinationIds=[''];this.destination.addItem('Create new list…');
   for(let id of Object.keys(parent.doc.observingLists).sort((a,b)=>parent.doc.observingLists[a].name.localeCompare(parent.doc.observingLists[b].name))){this.destinationIds.push(id);this.destination.addItem(parent.doc.observingLists[id].name);}
   this.nameEdit=new Edit(this);this.nameEdit.setScaledMinWidth(320);this.nameEdit.toolTip='Defaults to the selected source list name. Enter a different name here or choose an existing destination list.';
   this.hint=new Label(this);this.hint.wordWrapping=true;this.hint.setFixedWidth(this.logicalPixelsToPhysical(560));
   this.hint.text='Objects are matched against the whole collection. Duplicates share one entry; current values take priority, missing information is filled, and distinct notes, filters and aliases are combined.';
   this.sourceChoice=()=>this.sourceChoices[this.sourceIndexes[this.sourceSelect.currentItem]];
   this.updateControls=()=>{this.nameEdit.enabled=!this.destinationIds[this.destination.currentItem];this.applyButton.enabled=!!this.sourceChoice();};
   this.sourceSelect.onItemSelected=()=>{let c=this.sourceChoice(),name=c?(c.sourceUnlisted?fallback:c.name):'';if(!this.nameEdit.text.trim()||this.nameEdit.text===this.suggestedName)this.nameEdit.text=name;this.suggestedName=name;this.updateControls();};
   this.destination.onItemSelected=()=>this.updateControls();
   this.applyButton=ablButton(this,'Import',()=>{try{
      let c=this.sourceChoice();if(!c)throw Error('Choose a list from the import file.');
      let o=c.sourceUnlisted?{sourceUnlisted:true}:{sourceListId:c.sourceListId},id=this.destinationIds[this.destination.currentItem];
      if(id)o.destinationId=id;else o.newListName=this.nameEdit.text.trim();
      ABL.importListDestination(parent.doc,o);this.importOptions=o;this.ok();
   }catch(e){parent.error(e);}});this.applyButton.defaultButton=true;
   this.cancelButton=ablButton(this,'Cancel',()=>this.cancel());let buttons=new HorizontalSizer;buttons.spacing=8;buttons.addStretch();buttons.add(this.applyButton);buttons.add(this.cancelButton);
   this.sizer=new VerticalSizer;this.sizer.margin=12;this.sizer.spacing=8;this.sizer.add(this.info);this.sizer.add(ablRow(this,'Source list:',this.sourceSelect));this.sizer.add(ablRow(this,'Destination:',this.destination));this.sizer.add(ablRow(this,'New list name:',this.nameEdit));this.sizer.add(this.hint);this.sizer.add(buttons);
   this.sourceSelect.onItemSelected();
}}

// An image review is a read-only snapshot of a solved main view. Never use
// the midpoint, current date or a catalog epoch as the acquisition date.
function ablImageStartDate(window){
   const view=window.mainView;
   let value='';
   if(view.hasProperty('Observation:Time:Start')){
      try{value=view.propertyValue('Observation:Time:Start').toISOString();}catch(e){return '';}
   }else{
      const keys=window.keywords;
      const start=keys.find(k=>k.name==='DATE-BEG')||keys.find(k=>k.name==='DATE-OBS');
      if(start)value=start.value.replace(/'/g,'').trim();
   }
   const date=value.slice(0,10);
   if(!date||!ABL.validDate(date))return '';
   if(value.length===10)return date;
   // FITS dates without a zone are UTC. Honor an explicit offset if present.
   if(!/^\d{4}-\d\d-\d\d[T ]\d\d:\d\d(:\d\d(\.\d+)?)?(Z|[+-]\d\d:\d\d)?$/.test(value))return '';
   let time=Date.parse(value.replace(' ','T')+(/(Z|[+-]\d\d:\d\d)$/.test(value)?'':'Z'));
   return Number.isFinite(time)?new Date(time).toISOString().slice(0,10):'';
}
function ablImageField(window,source,m=SkyChartEngine.ImageMetadata(window)){
   if(!m)throw Error('ImageSolver could not read a plate solution. Check the image metadata.');
   const system=String(m.referenceSystem||'ICRS').trim().toUpperCase();
   if(system!=='ICRS'&&!(system==='FK5'&&Number((window.keywords.find(k=>k.name==='EQUINOX')?.value||'2000').replace(/'/g,''))===2000))
      throw Error('This image needs an ICRS or FK5 J2000 plate solution.');
   const field={id:window.mainView.id,width:m.width,height:m.height,metadata:m,date:ablImageStartDate(window),
      outline:[],catalog:[],catalogs:[],failed:[]};
   // Trace all four sides through the actual transformation, including any
   // distortion model. Do not join across an invalid segment of the solution.
   const corners=[[0,0],[m.width,0],[m.width,m.height],[0,m.height],[0,0]];
   for(let i=0;i<4;++i)for(let k=0;k<32;++k){
      const a=corners[i],b=corners[i+1],f=k/32;
      let p=m.Convert_I_RD(new Point(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f),true);
      if(p)field.outline.push({ra:(p.x+360)%360,dec:p.y});
   }
   if(field.outline.length!==128||!field.outline.every(ablChartTargetPosition))field.outline=null;
   if(source===1)return field;
   // Load only PixInsight's installed deep-sky catalogs. The chart's display
   // magnitude limits must not hide possible identifications in a deep image.
   if(m.observationTime==null)m.observationTime=2451545;
   const crossIds=new Map();
   for(let entry of ablChartCatalogs()){
      if(source===0&&entry.key!=='messier'&&entry.key!=='ngc')continue;
      try{
         let c=entry.catalog;
         if(!entry.available)throw Error('Unavailable');
         c.showOutlines=false;c.magMax=Catalog.NullMag;
         if(!c.Load(m))throw Error('Cannot read catalog');
         for(let o of c.objects)if(o?.posRD&&o.name){
            const hit=ablChartPick(o,entry.label);
            if(!ablChartTargetPosition(hit))continue;
            const p=ablImagePoint(m,hit);
            if(!p)continue;
            // Messier lists explicit NGC/IC cross-identifiers. Join the two
            // records before matching the collection, even when the user's
            // entry only names one of them. Never merge by position alone.
            if(entry.key==='messier'&&o['NGC/IC'])crossIds.set(ABL.norm(o['NGC/IC']),hit);
            const primary=entry.key==='ngc'&&crossIds.get(ABL.norm(hit.designation));
            if(primary){
               primary.type=primary.type||hit.type;primary.size=primary.size||hit.size;
               primary.aliases=Array.from(new Set(primary.aliases.concat(hit.aliases)));
               primary.catalog='Messier + NGC/IC';
            }else field.catalog.push({hit,p});
         }
         field.catalogs.push(entry.label);
      }catch(e){field.failed.push(entry.label);}
   }
   return field;
}
function ablImagePoint(m,position){
   if(!ablChartTargetPosition(position))return null;
   // The native boundary test also checks the inverse solution, rejecting
   // false positives from spline extrapolation far outside the image.
   let rd=new Point(position.ra,position.dec);
   if(!m.insideImageBoundaries(rd))return null;
   let p=m.Convert_RD_I(rd,true);
   return p&&Number.isFinite(p.x)&&Number.isFinite(p.y)?{x:p.x,y:p.y}:null;
}
function ablImageMatches(doc,field){
   const index=ABL.objectMatchIndex(),seen=new Set(),rows=[];
   // Index the whole collection, even objects missing a position. A catalog
   // match must never silently replace the user's coordinates or edits.
   for(let {object} of ABL.refs(doc)){
      let id=ABL.meta(object).objectId;
      if(seen.has(id))continue;
      seen.add(id);index.add(object,object);
      const p=ablImagePoint(field.metadata,ABL.position(object));
      if(p)rows.push({record:ABL.record(object,doc),p,source:'Collection',existing:true});
   }
   for(let {hit,p} of field.catalog){
      const object=ablChartPickObject(hit);
      if(Array.from(index.candidates(object)).some(other=>ABL.same(other,object)))continue;
      index.add(object,object);
      let record=ABL.record(object,doc);
      record.id=''; // A chart pick must never point to a synthetic collection ID.
      rows.push({record,p,source:hit.catalog,existing:false});
   }
   return rows;
}

// Use a fresh native engine per attempt. Never inherit saved ImageSolver
// coordinates, change its preferences or let Automatic choose an online
// reference catalog. Gaia's standard DR4 is preferred for astrometry.
function ablLocalSolver(window,catalog){
   const solver=new ImageSolver;
   solver.interactive=false;solver.useDefaultSettings=true;
   solver.initialize(window);
   Object.assign(solver.solverCfg,{catalogMode:CatalogMode.LocalXPSDServer,catalog:catalog.id,
      generateErrorImg:false,generateDistortModel:false,showStars:false,showStarMatches:false,
      showSimplifiedSurfaces:false,showDistortion:false,roiPreviewId:''});
   return solver;
}
function ablSolveSeed(raText,decText,scaleText){
   const ra=ABL.coordinate(raText,true),dec=ABL.coordinate(decText,false);
   const scale=String(scaleText).trim().replace(',','.');
   if(ra===null||dec===null||Number(raText)>=360||Number(raText)<0||
      !/^(?:\d+\.?\d*|\.\d+)$/.test(scale)||Number(scale)<=0||Number(scale)>1800)return null;
   return {ra,dec,resolution:Number(scale)/3600};
}

// ImageSolver uses a Julian date at the middle of the exposure for star
// positions. Only a real start belongs in DATE-OBS / Observation:Time:Start.
function ablSolveUTC(jd){
   return new Date(Math.round((jd-2440587.5)*86400000)).toISOString().slice(0,-1).replace('T',' ').replace(/\.000$/,'');
}
function ablSolveStart(date,time,offset){
   if(!date||!ABL.validDate(date))throw Error('Choose a valid acquisition date (YYYY-MM-DD).');
   if(!/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?$/.test(time))
      throw Error('Enter the acquisition start as HH:MM or HH:MM:SS.');
   // Interpret the entered calendar day at the selected fixed offset,
   // independently of the computer's time zone or current daylight saving time.
   const ms=Date.parse(date+'T'+time+'Z')-Math.round(offset*60)*60000;
   return 2440587.5+ms/86400000;
}
function ablSolveSource(window,m){
   const view=window.mainView,keys=window.keywords;
   const key=name=>keys.find(k=>k.name===name)?.value.replace(/'/g,'').trim();
   const start=m.startTime,instant=m.observationTime;
   // Native extraction treats a date without a clock as midnight. Keep its
   // calendar day fixed and offer just the missing UTC clock in that case.
   const dateOnly=Number.isFinite(start)&&!view.hasProperty('Observation:Time:Start')&&
      /^\d{4}-\d\d-\d\d$/.test(key('DATE-BEG')||key('DATE-OBS')||'');
   let end=m.endTime,seconds=null;
   if(!Number.isFinite(instant)||dateOnly){
      // The native metadata reader discards an isolated end time, but it
      // becomes useful once a missing start is entered by the user.
      if(view.hasProperty('Observation:Time:End'))end=Math.calendarTimeToJD(view.propertyValue('Observation:Time:End').toISOString());
      else if(key('DATE-END'))end=new WCSKeywords().ExtractDate(key('DATE-END'));
      const exposure=view.hasProperty('Instrument:ExposureTime')?view.propertyValue('Instrument:ExposureTime'):
         Number(key('EXPTIME')??key('EXPOSURE'));
      if(Number.isFinite(exposure)&&exposure>0)seconds=exposure;
   }
   let longitude=m.obsLongitude,latitude=m.obsLatitude,height=m.obsHeight;
   // The engine exposes only complete coordinate pairs. Check for individual
   // components before accepting a profile that could overwrite one of them.
   if(!m.topocentric){
      const wcs=new WCSKeywords();wcs.Read(window);
      longitude=wcs.longobs;latitude=wcs.latobs;height=wcs.altobs;
   }
   return {start,instant,end,seconds,dateOnly,longitude,latitude,height,hasSite:!!m.topocentric};
}
function ablObserverText(latitude,longitude,height){
   return 'Lat '+Number(latitude.toFixed(6))+'° · Lon '+Number(longitude.toFixed(6))+'°'+
      (Number.isFinite(height)?' · '+height+' m':'');
}
function ablSolveObservation(src,site,date,time,local){
   const values={},info=[];
   if(src.hasSite||site){
      const longitude=src.longitude??site?.longitude,latitude=src.latitude??site?.latitude,height=src.height??site?.height;
      if(!Number.isFinite(longitude)||!Number.isFinite(latitude)||Math.abs(latitude)>90||Math.abs(longitude)>360||
         height!=null&&!Number.isFinite(height))throw Error('Invalid observer location. Check the image metadata.');
      if(!src.hasSite){
         if(Math.abs(latitude-site.latitude)>1e-6||Math.abs((longitude-site.longitude+540)%360-180)>1e-6)
            throw Error('The saved site conflicts with a coordinate in the image. Choose a matching site or No site.');
         Object.assign(values,{topocentric:true,obsLongitude:longitude,obsLatitude:latitude,obsHeight:height});
      }
      info.push((src.hasSite?'Image':'Site')+' · '+ablObserverText(latitude,longitude,height));
   }else info.push(src.latitude!=null||src.longitude!=null||src.height!=null?'Incomplete image location · No site added':'No observer location');
   let instant=src.instant;
   if((!Number.isFinite(instant)||src.dateOnly)&&(time||date&&!src.dateOnly)){
      if(local&&!site)throw Error('Choose an observing site for local time, or switch to UTC.');
      const start=ablSolveStart(src.dateOnly?ablSolveUTC(src.start).slice(0,10):date,time,local?site.utcOffset:0);
      if(Number.isFinite(src.end)&&src.end<start)throw Error('The start must be on or before the image’s observation end.');
      instant=Number.isFinite(src.end)?start+(src.end-start)/2:start+(src.seconds||0)/172800;
      Object.assign(values,{startTime:start,observationTime:instant});
      if(Number.isFinite(src.end))values.endTime=src.end;
      info.push('Entered start '+ablSolveUTC(start)+' UTC');
   }else if(Number.isFinite(instant))info.push(src.dateOnly?'Image date only · Midnight UTC assumed':'Time from image');
   info.push(Number.isFinite(instant)?'Solve at '+ablSolveUTC(instant)+' UTC':'No start time · J2000.0 for star positions only');
   return {values,summary:info.join('　·　')};
}

// Keep the solve action next to the selected main view. Only the explicit
// button can update an image. Scanning the field remains read-only.
class ABLPlateSolvePanel extends Control { constructor(parent,manager){
   super(parent);
   this.visible=false;this.target=null;this.catalog=null;
   const edit=(width,tip)=>{let c=new Edit(this);c.setFixedWidth(this.logicalPixelsToPhysical(width));c.toolTip=tip;return c;};
   this.ra=edit(124,'Approximate J2000 right ascension in hours, minutes and seconds (05h35m17s) or decimal degrees.');
   this.dec=edit(124,'Approximate J2000 declination in signed degrees, minutes and seconds (−05d23m17s) or decimal degrees.');
   this.scale=edit(90,'Arcseconds per pixel in this image. For example, enter 1.25. Account for binning and resampling.');
   this.fromTable=ablButton(this,'Use table target',()=>{
      const r=manager.selected();if(!r||!ablChartTargetPosition(r))return;
      this.ra.text=ABL.formatRA(r.ra);this.dec.text=ABL.formatDec(r.dec);this.validate();
   },'Use the selected Table object as the approximate center. The image scale is unchanged.');
   this.blind=new CheckBox(this);this.blind.text='Blind solve';
   this.blind.toolTip='Determine the center and scale from stars using the astrometric index configured in Gaia preferences.';
   this.solveButton=ablButton(this,'Plate solve',()=>manager.safe(()=>this.solve()),
      'Run the local ImageSolver engine on the selected open image. Save the image separately to retain the solution.');
   this.site=new ComboBox(this);this.site.setFixedWidth(this.logicalPixelsToPhysical(194));
   this.site.toolTip='Choose a saved observing site only if the exposure was taken there. Its coordinates and elevation will be stored in the solved image. Configure sites under Configuration → Observing.';
   this.startDate=edit(98,'Acquisition start date, YYYY-MM-DD. Leave both date and time empty if unknown.');
   this.startTime=edit(102,'Acquisition start in 24-hour time, HH:MM or HH:MM:SS. Fractional seconds are optional. The solver uses the exposure midpoint when available.');
   this.clock=new ComboBox(this);this.clock.setFixedWidth(this.logicalPixelsToPhysical(166));
   this.clock.toolTip='Interpret the entered date and time as UTC or as local time at the chosen site. Check the site’s fixed UTC offset for daylight saving time on that date.';
   this.dateButton=ablButton(this,'Choose…',()=>manager.safe(()=>{
      const offset=this.clock.currentItem===1?this.selectedSite()?.utcOffset||0:0;
      const value=this.startDate.text.trim(),today=()=>ablPlanningToday(offset);
      const picker=new ABLImagingDateDialog(manager,value&&ABL.validDate(value)?value:today());
      picker.windowTitle='Acquisition start date';picker.todayButton.onClick=()=>picker.setDate(today());
      picker.clearButton.toolTip='Clear the optional acquisition date and time.';
      if(manager.executeDialog(picker)){
         this.startDate.text=picker.selectedDate;
         if(!picker.selectedDate)this.startTime.text='';
         this.validate();
      }
   }),'Choose or clear the acquisition start date.');
   this.observation=new Label(this);this.observation.wordWrapping=true;
   this.observation.toolTip='Coordinates are in degrees, north and east positive. The solve time is the observation midpoint when available. Image metadata takes precedence.';
   this.hint=new Label(this);this.hint.wordWrapping=true;
   const row=new HorizontalSizer;row.spacing=6;
   for(let [name,control] of [['RA',this.ra],['Dec',this.dec],['Scale (″/px)',this.scale]]){
      const label=new Label(this);label.text=name;row.add(label);row.add(control);
   }
   row.add(this.fromTable);row.add(this.blind);row.addStretch();row.add(this.solveButton);
   const capture=new HorizontalSizer;capture.spacing=6;
   for(const [name,control] of [['Site',this.site],['Start date',this.startDate],['',this.dateButton],['Time',this.startTime],['',this.clock]]){
      if(name){const label=new Label(this);label.text=name;capture.add(label);}
      capture.add(control);
   }
   capture.addStretch();
   this.sizer=new VerticalSizer;this.sizer.spacing=6;this.sizer.add(row);this.sizer.add(capture);
   this.sizer.add(this.observation);this.sizer.add(this.hint);

   this.sites=[];this.source=null;this.loading=false;
   this.selectedSite=()=>this.sites[this.site.currentItem-1]||null;
   this.refreshClock=(local=false)=>{
      const site=this.selectedSite();
      this.clock.clear();this.clock.addItem('UTC');
      if(site)this.clock.addItem('Site time ('+ablPlanningOffset(site.utcOffset)+')');
      else if(local)this.clock.addItem('Site time (choose site)');
      this.clock.currentItem=local?1:0;
      this.clock.enabled=this.startTime.enabled&&!this.source.dateOnly&&(!!site||local);
   };
   this.refreshSites=(reset=false)=>{
      if(!this.target||!this.source)return;
      // Selecting a profile here is local to this image. The active planning
      // site is offered first, never silently copied to an image header.
      this.loading=true;
      const old=reset?null:this.selectedSite(),local=!reset&&this.clock.currentItem===1;
      const {active,sites}=manager.observingSites;
      const ordered=[sites[active],...sites.filter((_,i)=>i!==active)];
      this.sites=this.source.hasSite?[]:ordered.filter(p=>Number.isFinite(p.latitude)&&Number.isFinite(p.longitude));
      this.site.clear();
      this.site.addItem(this.source.hasSite?'From image':this.sites.length?'No site':'No configured site');
      let index=0;
      this.sites.forEach((s,i)=>{
         this.site.addItem(s.siteName+(s===sites[active]?' (active)':''));
         if(old&&['siteName','latitude','longitude','height','utcOffset'].every(k=>s[k]===old[k]))index=i+1;
      });
      this.site.currentItem=index;this.site.enabled=this.sites.length>0;
      this.refreshClock(local);this.loading=false;this.validate();
   };
   this.site.onItemSelected=()=>{
      if(this.loading)return;
      this.loading=true;
      this.refreshClock(this.clock.currentItem===1&&!!(this.selectedSite()||this.startDate.text.trim()||this.startTime.text.trim()));
      this.loading=false;this.validate();
   };
   this.clock.onItemSelected=this.startDate.onTextUpdated=this.startTime.onTextUpdated=()=>this.validate();
   this.readObservation=(window,m)=>{
      this.loading=true;
      const src=this.source=ablSolveSource(window,m);
      const start=Number.isFinite(src.start)?ablSolveUTC(src.start):'';
      this.startDate.text=start.slice(0,10);this.startTime.text=src.dateOnly?'':start.slice(11);
      this.startDate.enabled=this.dateButton.enabled=!Number.isFinite(src.instant);
      this.startTime.enabled=this.startDate.enabled||src.dateOnly;
      this.refreshSites(true);
   };
   this.observationData=()=>ablSolveObservation(this.source,this.selectedSite(),this.startDate.text.trim(),
      this.startTime.text.trim(),this.clock.currentItem===1);
   this.seed=()=>ablSolveSeed(this.ra.text,this.dec.text,this.scale.text);
   this.validate=()=>{
      if(this.loading||!this.target||!this.source)return;
      const blind=this.blind.enabled&&this.blind.checked,manual=!!this.catalog&&!blind;
      this.ra.enabled=this.dec.enabled=this.scale.enabled=manual;
      const r=manager.selected();this.fromTable.enabled=manual&&!!r&&ablChartTargetPosition(r);
      let supplied=false,valid=true;
      try{
         const obs=this.observationData();
         this.observation.text=obs.summary;
         supplied=!!Object.keys(obs.values).length;
      }catch(e){this.observation.text=String(e.message||e);valid=false;}
      this.solveButton.enabled=valid&&!!this.catalog&&(blind||!!this.seed());
      this.hint.text=!this.catalog?'Configure local Gaia databases in PixInsight, then choose Refresh.':
         !blind&&!this.seed()?'Enter the approximate J2000 center and a positive scale up to 1800″/px.'+
            (this.blind.enabled?' Or select Blind solve.':' Blind solving requires an astrometric index in Gaia preferences.'):
         supplied?'Uses local '+this.catalog.name+'. The solution and supplied observation data will be added to the open image in one undoable step.':
         'Uses local '+this.catalog.name+'. Updates the open image’s astrometry with undo support. Save the image separately to keep the solution.';
   };
   this.ra.onTextUpdated=this.dec.onTextUpdated=this.scale.onTextUpdated=this.blind.onCheck=()=>this.validate();
   this.prepare=window=>{
      this.target=window;this.catalog=ablLocalChartCatalog(undefined,'dr4');
      const engine=this.catalog?ablLocalSolver(window,this.catalog):null;
      const m=engine?.metadata;
      this.ra.text=engine?.seedFromImage.coordinates?ABL.formatRA(m.ra):'';
      this.dec.text=engine?.seedFromImage.coordinates?ABL.formatDec(m.dec):'';
      this.scale.text=engine?.seedFromImage.scale?String(Number((m.resolution*3600).toPrecision(8))):'';
      this.blind.enabled=!!engine&&!!engine.astrometricIndexFilePath();
      this.blind.checked=this.blind.enabled&&!this.seed();
      let metadata=m;
      if(!metadata){metadata=new AstrometricMetadata('AstroBucketList');metadata.ExtractMetadata(window);}
      this.readObservation(window,metadata);this.visible=true;
   };
   this.solve=()=>{
      const window=this.target,blind=this.blind.enabled&&this.blind.checked,seed=this.seed();
      if(!window||window.isNull||window!==parent.windows[parent.image.currentItem]){parent.activate(true);return;}
      if(!this.catalog||(!blind&&!seed)){this.validate();return;}
      if(window.hasAstrometricSolution||SkyChartEngine.ImageMetadata(window)){parent.scan();return;}
      const engine=ablLocalSolver(window,this.catalog);
      // Re-read the current image before solving. Previewing a profile must
      // never grant it priority over metadata acquired after the panel opened.
      if(JSON.stringify(ablSolveSource(window,engine.metadata))!==JSON.stringify(this.source)){
         this.readObservation(window,engine.metadata);
         parent.summary.text='Observation metadata changed. Review the current values before solving.';return;
      }
      this.validate();if(!this.solveButton.enabled)return;
      // Set only missing fields on this fresh, initialized engine. Both blind
      // and guided solves use the same metadata and native undo transaction.
      Object.assign(engine.metadata,this.observationData().values);
      if(!blind){
         Object.assign(engine.metadata,seed,{useFocal:false});
         engine.userSeed={coordinates:true,scale:true};
      }
      engine.solverCfg.blindSolver=blind?BlindSolverMode.Always:BlindSolverMode.Disabled;
      parent.summary.text='Solving '+window.mainView.id+' with ImageSolver…';
      let error='';
      try{
         manager.withChartPaused(()=>ablBusy(manager,'Plate solving '+window.mainView.id+'…',()=>{
            if(console.abortRequested)throw Error('Aborted');
            // The engine adds a normal astrometric history state to this
            // window. No pixel operations or file saves are requested.
            engine.solveImage(window);
         }));
      }catch(e){error=console.abortRequested||/abort/i.test(String(e))?'Plate solving canceled.':
         'Plate solving failed. '+String(e.message||e).split('\n')[0];}
      // Re-read the actual solution. The optimizer can finish with its best
      // fit on a late abort. A failed attempt keeps all manual hints for retry.
      if(window.isNull){parent.activate(true);return;}
      if(SkyChartEngine.ImageMetadata(window))parent.scan();
      else parent.summary.text=error||'No solution found. Check the center and scale or see the Process Console.';
   };
}}

// Average small blocks in strips so a large master never needs a second
// full-resolution RGB buffer. Keep fractional edge blocks in the preview.
function ablReviewReduction(image,maxSide=2400){return Math.max(1,Math.ceil(Math.max(image.width,image.height)/maxSide));}
function ablReviewImage(image,maxSide,reader=null){
   const w=image.width,h=image.height;
   const n=reader?(image.colorSpace===ColorSpace.Gray?1:3):image.numberOfNominalChannels;
   const k=ablReviewReduction(image,maxSide),width=Math.ceil(w/k),height=Math.ceil(h/k);
   const preview=new Image(width,height,n,image.colorSpace);
   try{
      const stripHeight=k*Math.max(1,Math.floor(1048576/(k*w)));
      for(let c=0;c<n;++c)for(let y0=0;y0<h;y0+=stripHeight){
         const end=Math.min(h,y0+stripHeight);
         const src=reader?reader.read(y0,end-y0,c)?.toFloat32Array():image.toFloat32Array(new Rect(0,y0,w,end),c);
         if(!src)throw Error('Could not read the linked image for its thumbnail.');
         const rect=new Rect(0,y0/k,width,Math.ceil(end/k));
         if(k===1){preview.setSamples(src,rect,c);continue;}
         const out=new Float32Array(width*rect.height);
         let pos=0;
         for(let y=y0;y<end;y+=k){
            const dy=Math.min(k,end-y);
            for(let x=0;x<w;x+=k){
               const dx=Math.min(k,w-x);
               let sum=0;
               for(let j=0;j<dy;++j){
                  const offset=(y-y0+j)*w+x;
                  for(let i=0;i<dx;++i)sum+=src[offset+i];
               }
               out[pos++]=sum/(dx*dy);
            }
         }
         preview.setSamples(out,rect,c);
      }
      return preview;
   }catch(e){preview.free();throw e;}
}
// Apply at most one screen transfer to a disposable copy. ImageSolver always
// receives the original main view, including when its pixels are linear.
function ablReviewBitmap(view,mode,{maxSide,localContrast=false}={}){
   const k=localContrast?ablReviewReduction(view.image,maxSide):0;
   return ablRenderPreview(ablReviewImage(view.image,maxSide),view.stf,mode,k);
}
// Takes ownership of the reduced image, never of the source pixels.
function ablRenderPreview(image,stf,mode,contrastReduction=0){
   try{
      let caption='Original pixels';
      if(mode===0&&stf.slice(0,image.numberOfNominalChannels).some(f=>f[0]!==.5||f[1]!==0||f[2]!==1)){
         image.applyDisplayFunction(stf);caption='View STF';
      }else if(mode===0||mode===1){
         const n=image.numberOfNominalChannels,center=new Vector(n),sigma=new Vector(n);
         // Exclude black registration borders and clipped samples.
         image.rangeClipLow=0;image.rangeClipHigh=1;image.rangeClippingEnabled=true;
         let background=0;
         for(let c=0;c<n;++c){
            image.selectedChannel=c;
            const median=image.median();
            center.at(c,median);sigma.at(c,1.4826*image.MAD(median));background+=median/n;
         }
         image.rangeClippingEnabled=false;image.resetSelections();
         if((mode===1||background<.1)&&image.maximum()>image.minimum()){
            image.applyDisplayFunction(image.computeAutoStretch(center,sigma,-2.8,.25,true));
            caption='Auto stretch';
         }
      }
      if(contrastReduction&&(mode===0||mode===1)){
         // The reduced copy is already in display space, even for a linear
         // master. Do not apply a second stretch. Scale the detail sizes
         // with the preview reduction, protect bright stars and limit
         // amplification of noise.
         image.localLaplacianFilter({amount:.9,minScale:8,maxScale:192,scaleFactor:1/contrastReduction,
            highlightProtection:true,noiseThreshold:1.5});
         caption=caption==='Original pixels'?'Local contrast':caption+' · Local contrast';
      }
      return {bitmap:image.render(),caption};
   }finally{image.free();}
}

// Keep geometry in original image pixels. ImageView zooms the reduced bitmap,
// so the preview reduction must be applied exactly once in both directions.
function ablReviewGeometry(map){
   const origin=map.imageToViewport(0,0),zoom=map.imageToViewport(1,0).x-origin.x;
   return {x:origin.x,y:origin.y,zoom,scale:zoom*map.imageScale};
}
// Fit again when the viewport changes size, but leave a zoomed inspection
// alone. Let the scroll bars settle before asking ImageView for a new fit.
class ABLReviewView extends ImageView {
   constructor(parent){
      super(parent);
      this.fitLevel=null;
      this.fitTimer=new Timer(.05,false,this);
      this.fitTimer.onTimeout=()=>{
         if(this.isValid&&this.fitLevel!==null&&Math.abs(ablReviewGeometry(this).zoom-this.fitLevel)<1e-6)this.zoomToFit();
      };
      this.onResize=this.onShow=()=>{this.fitTimer.stop();if(this.isValid)this.fitTimer.start();};
   }
   zoomToFit(){
      super.zoomToFit();
      this.fitLevel=this.isValid?ablReviewGeometry(this).zoom:null;
   }
}
function ablReviewBounds(points){
   let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
   for(const p of points){
      x0=Math.min(x0,p.x);y0=Math.min(y0,p.y);x1=Math.max(x1,p.x);y1=Math.max(y1,p.y);
   }
   return {x0,y0,x1,y1};
}
function ablReviewExtent(field,match){
   if(match.area===undefined){
      const area=ablTargetExtent(field.metadata,match.record);
      if(area){area.bounds=ablReviewBounds(area.points);area.points.push(area.points[0]);}
      match.area=area;
   }
   return match.area;
}
function ablReviewContours(field,path,level){
   const m=field.metadata,lines=[];
   const data=path?ABL.parseOutlines(File.readTextFile(path)):ablBundledContours(m,level);
   for(const outline of data)
      for(const points of GridLayerBase.convertLines(m,outline.points)){
         if(points.length<2)continue;
         const bounds=ablReviewBounds(points);
         if(bounds.x1>=0&&bounds.y1>=0&&bounds.x0<=field.width&&bounds.y0<=field.height)
            lines.push({points,bounds});
      }
   return lines;
}

// Invert the spherical offsets used by ablTargetExtent. The bearing is north
// through east in the tangent frame of the fitted center. This also handles a
// mirrored image, a nonuniform scale, the RA seam and high declinations.
function ablMeasureOffset(center,tip){
   const rad=Math.PI/180,d=(tip.ra-center.ra)*rad,a=center.dec*rad,b=tip.dec*rad;
   const east=Math.cos(b)*Math.sin(d),north=Math.cos(a)*Math.sin(b)-Math.sin(a)*Math.cos(b)*Math.cos(d);
   const along=Math.sin(a)*Math.sin(b)+Math.cos(a)*Math.cos(b)*Math.cos(d);
   const diameter=120*Math.atan2(Math.hypot(east,north),along)/rad;
   return {diameter,pa:(Math.atan2(east,north)/rad+180)%180};
}

// A draft contains angular dimensions and a J2000 center, never preview
// coordinates. Handles come from the same projected outline as the Finder
// chart. Only the drag origin and hit tolerance depend on the current zoom.
class ABLReviewMeasurement {
   constructor(field,match){
      this.field=field;this.match=match;
      this.reset();
   }
   reset(){
      this.drag=null;this.shape=null;this.edited=false;this.issue='';
      const r=this.match.record;
      if(r.size){
         const {ra,dec}=ablExtentCenter(r),s=r.size;
         this.project({ra,dec},s.majorArcmin,s.minorArcmin||s.majorArcmin,s.positionAngleDeg);
      }
   }
   sky(point){
      const f=this.field;
      if(!(point.x>=0&&point.y>=0&&point.x<f.width&&point.y<f.height))return null;
      try{
         const q=f.metadata.Convert_I_RD(point,true);
         if(q){
            const sky={ra:(q.x+360)%360,dec:q.y};
            if(ablChartTargetPosition(sky))return sky;
         }
      }catch(e){}
      return null;
   }
   project(center,majorArcmin,minorArcmin,positionAngleDeg){
      const size={majorArcmin,minorArcmin,positionAngleDeg};
      if(!ABL.validSize(size))return false;
      try{
         const m=this.field.metadata,p=m.Convert_RD_I(new Point(center.ra,center.dec),true);
         if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y))return false;
         const area=ablTargetExtent(m,{...center,size});
         if(!area)return false;
         const line=area.points,k=line.length/4;
         // Opposite handle pairs are separated by half a revolution.
         const handles=[p,line[0],line[k],line[2*k],line[3*k]];
         line.push(line[0]);
         this.shape={center,size,handles,line};
         return true;
      }catch(e){return false;}
   }
   press(point,scale,radius,shift){
      const start=this.sky(point);
      if(!start)return;
      let action='draw',best=radius;
      if(this.shape)this.shape.handles.forEach((p,i)=>{
         const d=Math.hypot(p.x-point.x,p.y-point.y)*scale;
         if(d<best){best=d;action=i===0?'move':i%2?(shift?'rotate':'major'):'minor';}
      });
      this.drag={action,start,point,base:this.shape};
      this.issue='';
   }
   move(point,scale,threshold){
      const drag=this.drag;
      if(!drag||Math.hypot(point.x-drag.point.x,point.y-drag.point.y)*scale<threshold&&!drag.moved)return;
      drag.moved=true;
      const sky=this.sky(point);
      this.issue='Drag inside the solved image.';
      if(!sky)return;
      const {action,base}=drag;
      const center=action==='draw'?drag.start:action==='move'?sky:base.center;
      const old=base?.size;
      let major=old?.majorArcmin,minor=old?.minorArcmin,pa=old?.positionAngleDeg;
      if(action!=='move'){
         const offset=ablMeasureOffset(center,sky);
         if(offset.diameter<1e-8){this.issue='Drag farther from the center.';return;}
         if(action==='minor'){
            // Orthogonal component of the offset along the minor axis.
            const width=offset.diameter*Math.abs(Math.sin((offset.pa-(pa??90))*Math.PI/180));
            if(width<1e-8){this.issue='Drag away from the major axis.';return;}
            minor=Math.min(major,width);
         }else{
            pa=offset.pa;
            if(action!=='rotate')major=offset.diameter;
            minor=action==='draw'?major*.6:Math.min(major,minor);
         }
      }
      if(!this.project(center,major,minor,pa)){this.issue='The ellipse is outside the plate solution.';return;}
      this.issue='';this.edited=true;
   }
   get canApply(){return !!this.shape&&this.edited&&!this.issue&&!this.drag;}
   get angle(){
      const s=this.shape?.size;
      // The orientation of a circle is undefined. Never store the default
      // east-west display of an unknown PA as an observation.
      if(!s||s.majorArcmin===s.minorArcmin||!ABL.validPositionAngle(s.positionAngleDeg))return null;
      return Number(s.positionAngleDeg.toFixed(3))%180;
   }
   get readout(){
      if(this.issue)return this.issue;
      if(!this.shape)return 'Drag from the center to the end of the major axis.';
      const s=this.shape.size,fmt=v=>Number(v.toPrecision(6))+'′';
      return 'Major '+fmt(s.majorArcmin)+'　 Minor '+fmt(s.minorArcmin)+'　 PA '+(this.angle===null?'—':this.angle+'°');
   }
   apply(doc){
      if(!this.canApply)throw Error('Adjust the ellipse before applying the measurement.');
      const r=this.match.record;
      if(!this.match.existing||!r.id||!ABL.refs(doc).some(ref=>ref.object===r.object&&ABL.meta(ref.object).objectId===r.id))
         throw Error('This object is no longer available. Refresh Image review.');
      const object=ABL.copy(r.object),m=ABL.meta(object),{center,size}=this.shape;
      m.angularSize={majorArcmin:Number(size.majorArcmin.toPrecision(6)),minorArcmin:Number(size.minorArcmin.toPrecision(6)),
         source:'User measurement',measurementCenter:{...center}};
      m.manualPositionAngleDeg=this.angle;
      if(this.angle===null)delete m.manualPositionAngleSource;
      else m.manualPositionAngleSource='User measurement';
      ABL.replaceObject(doc,r.id,object);
   }
}

function ablPaintMeasurement(g,shape,x,y,scale,px){
   const view=p=>new Point(x+p.x*scale,y+p.y*scale);
   const line=shape.line.map(view),handles=shape.handles.map(view);
   const gold=0xffffc457,aqua=0xff4cebe2,ink=0xff10161e;
   g.pen=new Pen(0xc010161e,px(4));g.drawPolyline(line);
   g.pen=new Pen(gold,px(2));g.drawPolyline(line);
   for(let i=1;i<=2;++i){
      g.pen=new Pen(i===1?gold:aqua,px(1.3),PenStyle.Dash);
      g.drawPolyline([handles[i],handles[0],handles[i+2]]);
   }
   g.pen=new Pen(ink,px(1.5));
   handles.forEach((p,i)=>{
      const a=p.x,b=p.y,r=px(i===0?5:6),color=i===0?0xffffffff:i%2?gold:aqua;
      if(i%2){
         g.fillRect(a-r,b-r,a+r,b+r,new Brush(color));g.strokeRect(a-r,b-r,a+r,b+r);
      }else{
         g.fillEllipse(a-r,b-r,a+r,b+r,new Brush(color));g.strokeEllipse(a-r,b-r,a+r,b+r);
      }
   });
}

// Draw in the viewport only. The bitmap, its display stretch and the source
// image are independent of selection, zoom, labels and projected geometry.
function ablPaintReview(page,g){
   const map=page.map,f=page.field,px=n=>page.logicalPixelsToPhysical(n);
   page.labelHits=[];
   if(!f||!map.isValid)return;
   const {x,y,scale}=ablReviewGeometry(map),vp=map.scrollbox.viewport;
   if(!(scale>0))return;
   const left=Math.max(x,0),top=Math.max(y,0),right=Math.min(x+scale*f.width,vp.width),bottom=Math.min(y+scale*f.height,vp.height);
   if(left>=right||top>=bottom)return;
   const inView=b=>x+b.x1*scale>=left&&x+b.x0*scale<=right&&y+b.y1*scale>=top&&y+b.y0*scale<=bottom;
   const colors=[0xff75dcaa,0xff75c6ff,0xffc7b5ff],gold=0xffffc457;
   const markers=[];
   g.pushState();
   try{
      g.resetTransformation();g.clipRect=new Rect(left,top,right,bottom);g.clipping=true;
      g.antialiasing=true;
      // Draw cached paths with screen-width pens, even at high magnification.
      g.translateTransformation(x,y);g.scaleTransformation(scale,scale);
      if(page.contours.checked&&page.contours.enabled){
         g.pen=new Pen(0xc15ee5d5,px(1.3)/scale);
         for(const line of page.contourLines)if(inView(line.bounds))g.drawPolyline(line.points);
      }
      for(const node of page.nodes){
         const match=node.match,selected=node.selected;
         if(match===page.measurement?.match&&page.measurement.shape)continue;
         const color=colors[match.existing?match.record.imaged?0:1:2];
         if(page.sizes.checked&&match.area&&inView(match.area.bounds)){
            g.pen=new Pen(selected?gold:color,px(selected?2:1)/scale,match.area.unknownAngle?PenStyle.Dash:PenStyle.Solid);
            g.drawPolyline(match.area.points);
         }
         const a=x+match.p.x*scale,b=y+match.p.y*scale;
         if(a>=left&&a<=right&&b>=top&&b<=bottom)
            markers.push({node,a,b,color,selected,r:px(selected?9:5),priority:selected?0:match.existing?1:2});
      }
      g.resetTransformation();g.font=page.font;
      markers.sort((a,b)=>a.priority-b.priority);
      for(let i=markers.length-1;i>=0;--i){
         const {a,b,color,selected,r}=markers[i];
         g.pen=new Pen(0xd010141b,px(4));g.strokeEllipse(a-r,b-r,a+r,b+r);
         g.pen=new Pen(selected?gold:color,px(2));g.strokeEllipse(a-r,b-r,a+r,b+r);
      }
      if(page.measurement?.shape)ablPaintMeasurement(g,page.measurement.shape,x,y,scale,px);
      if(!page.labels.checked)return;
      // Give selected and collection targets first choice of space. Try all
      // four corners before dropping a crowded label. The marker stays active.
      const pad=px(4),height=g.font.height+2*pad,hits=page.labelHits;
      for(const {node,a,b,r,color,selected} of markers.slice(0,400)){
         if(hits.length>=100)break;
         let text=node.match.record.designation;
         if(text.length>40)text=text.slice(0,39)+'…';
         const width=g.font.width(text)+2*pad,offset=r+pad;
         for(const [u,v] of [[a+offset,b-offset-height],[a+offset,b+offset],[a-offset-width,b-offset-height],[a-offset-width,b+offset]]){
            if(u<left||v<top||u+width>right||v+height>bottom)continue;
            if(page.measurement?.shape?.handles.some(p=>Math.abs(x+p.x*scale-u-width/2)<width/2+px(9)&&
               Math.abs(y+p.y*scale-v-height/2)<height/2+px(9)))continue;
            if(hits.some(h=>h.x0<u+width+pad&&h.x1>u-pad&&h.y0<v+height+pad&&h.y1>v-pad))continue;
            if(markers.some(m=>m.a+m.r>u&&m.a-m.r<u+width&&m.b+m.r>v&&m.b-m.r<v+height))continue;
            g.fillRect(u,v,u+width,v+height,new Brush(0xd4111820));
            g.pen=new Pen(selected?gold:color);g.drawText(u+pad,v+pad+g.font.ascent,text);
            hits.push({node,x0:u,y0:v,x1:u+width,y1:v+height});break;
         }
      }
   }finally{g.popState();}
}

class ABLImageReviewPage extends Control { constructor(parent,manager){
   super(parent);
   const px=n=>this.logicalPixelsToPhysical(n);
   const label=text=>{let l=new Label(this);l.text=text;return l;};
   const combo=items=>{let c=new ComboBox(this);for(let item of items)c.addItem(item);if(items.length)c.currentItem=0;return c;};
   this.field=null;this.rows=[];this.nodes=[];this.windows=[];this.building=false;
   this.image=combo([]);this.image.setMinWidth(px(170));
   this.image.toolTip='Open main views. Refresh after changing the solution, image geometry or metadata.';
   this.refreshButton=ablButton(this,'Refresh',()=>this.activate(true));
   this.sources=combo(['Collection + Messier and NGC/IC','Collection only','Collection + all local deep-sky catalogs']);
   this.sources.toolTip='Search the whole collection, regardless of Table filters. Catalog matches use installed files only.';
   this.showRows=combo(['All matches','In collection','Imaged','Not yet imaged','Catalog only']);
   this.summary=label('');this.summary.wordWrapping=true;
   this.solvePanel=new ABLPlateSolvePanel(this,manager);
   this.tree=new TreeBox(this);this.tree.rootDecoration=false;this.tree.multipleSelection=true;
   this.tree.setMinWidth(px(445));this.tree.setMaxWidth(px(810));
   this.tree.headerVisible=true;this.tree.alternateRowColor=true;this.tree.setMinHeight(px(200));
   this.tree.numberOfColumns=7;
   for(let [i,title] of ['Object','Object type','Status','Imaged on','X (px)','Y (px)','Source'].entries()){
      this.tree.setHeaderText(i,title);this.tree.setColumnWidth(i,px([105,120,88,84,60,60,88][i]));
   }
   this.tree.toolTip='Double-click to edit a collection object or add a catalog match.';
   this.map=new ABLReviewView(this);this.map.setMinSize(px(390),px(225));
   this.map.viewportCanvasColor=0xff171d25;
   // Keep ImageView's native actions, shortcuts and checked states.
   for(const [button,resource] of [
      [this.map.zoomIn_Button,':/icons/zoom-in.png'],[this.map.zoomOut_Button,':/icons/zoom-out.png'],
      [this.map.zoom11_Button,':/icons/zoom-1-1.png'],[this.map.zoomFit_Button,':/toolbar/view-zoom-fit.png'],
      [this.map.zoomInMode_Button,':/toolbar/image-mode-zoom-in.png'],
      [this.map.zoomOutMode_Button,':/toolbar/image-mode-zoom-out.png'],
      [this.map.customMode_Button,':/toolbar/image-mode-readout.png']
   ])ablBindTool(button,resource);
   this.selectHint='Click a marker or label to select it. Shift-click to toggle individual selections. Drag to pan.';
   this.map.customMode_Button.toolTip=this.selectHint;
   this.map.customMode_Button.show();this.map.mode=ImageView.CustomMode;
   this.zoomButton=ablButton(this.map,'Zoom to object',()=>manager.safe(()=>this.zoomSelection()),
      'Frame the selected object using its apparent size. Use Fit to return to the whole image.');
   this.map.appendTopControl(this.zoomButton);
   const toggle=(title,checked,tip)=>{
      const box=new CheckBox(this);box.text=title;box.checked=checked;box.toolTip=tip;
      box.onCheck=()=>this.updateOverlays();return box;
   };
   this.labels=toggle('Labels',true,'Show clickable names. Selected objects have priority in crowded fields.');
   this.sizes=toggle('Apparent sizes',manager.previewPreferences.sky.showApparentSize,
      'Show angular dimensions at the measured position angle. A dashed ellipse means the orientation is unknown.');
   this.contours=toggle('Nebula contours',manager.finderPage.details.contours,
      'Use the outline source and brightness level from Finder chart configuration.');
   this.labelHits=[];this.contourLines=[];this.contourField=null;this.contourIssue='';
   this.updateOverlays=()=>{
      const f=this.field;
      this.labels.enabled=this.sizes.enabled=!!f;
      this.contours.enabled=!!f&&ablContoursAvailable(manager.contourState);
      if(f&&this.sizes.checked)for(const n of this.nodes)ablReviewExtent(f,n.match);
      const key=JSON.stringify([manager.contourPath,manager.outlineLevel]);
      if(this.contourField!==f||this.contourKey!==key){
         this.contourLines=[];this.contourIssue='';this.contourField=null;
      }
      if(this.contours.enabled&&this.contours.checked&&!this.contourField){
         this.contourField=f;this.contourKey=key;
         try{this.contourLines=ablReviewContours(f,manager.contourPath,manager.outlineLevel);}
         catch(e){
            this.contourIssue='Contours unavailable';
            console.warningln('Image review contours: '+String(e.message||e));
         }
      }
      this.labelHits=[];this.updateActions();
   };
   this.zoomSelection=()=>{
      const selected=this.selection();
      if(!this.field||selected.length!==1||!this.map.isValid)return;
      const match=selected[0],draft=this.measurement?.shape;
      const area=draft?{bounds:ablReviewBounds(draft.line)}:ablReviewExtent(this.field,match),k=this.map.imageScale;
      const center=ablExtentCenter(match.record);
      const p=draft?draft.handles[0]:center!==match.record?ablImagePoint(this.field.metadata,center)||match.p:match.p;
      // The projection can rotate an elongated target. Fit its actual bounds
      // with a small margin. Give unresolved targets enough surrounding sky.
      const radius=(center,min,max)=>Math.max(px(24)/k,1.12*Math.max(center-min,max-center));
      const fallback=Math.min(this.field.width,this.field.height)/8;
      const dx=area?radius(p.x,area.bounds.x0,area.bounds.x1):fallback;
      const dy=area?radius(p.y,area.bounds.y0,area.bounds.y1):fallback;
      this.map.fitLevel=null;
      this.map.zoomToRect((p.x-dx)*k,(p.y-dy)*k,(p.x+dx)*k,(p.y+dy)*k);
   };
   this.previewMode=combo(['Automatic','Auto stretch','Original pixels','Positions only']);
   this.localContrast=new CheckBox(this);this.localContrast.text='Local contrast';
   this.localContrast.checked=false;this.localContrast.enabled=false;
   const supportsContrast=CoreApplication.versionBuild>=1727;
   this.localContrast.toolTip=supportsContrast?
      'Bring out faint structures in Automatic or Auto stretch. Only the preview changes. Clear to compare.':
      'Local contrast requires PixInsight 1.9.6 build 1727 or later.';
   this.previewMode.toolTip='Automatic uses the view STF if set, or stretches a dark preview. Display changes leave the image and plate solving untouched.';
   this.preview=null;
   this.clearPreview=()=>{
      if(this.measurement)this.finishMeasurement();
      this.map.fitTimer.stop();this.map.metadata=null;this.map.reset();this.map.setStatusMessage('');
      this.drag=null;
      this.labelHits=[];this.contourLines=[];this.contourField=null;this.contourIssue='';
      if(this.preview?.bitmap)this.preview.bitmap.clear();
      this.preview=null;
   };
   this.loadPreview=(keepView=false)=>{
      const window=this.windows[this.image.currentItem];
      const mode=this.previewMode.currentItem;
      this.previewMode.enabled=!!window&&!window.isNull;
      this.localContrast.enabled=supportsContrast&&this.previewMode.enabled&&(mode===0||mode===1);
      if(!this.previewMode.enabled||!keepView||window.mainView.id!==this.preview?.id)this.clearPreview();
      if(this.previewMode.enabled){
         const view=window.mainView;
         const replace=!!this.preview&&this.map.isValid;
         if(this.preview?.bitmap)this.preview.bitmap.clear();
         this.preview={id:view.id,width:view.image.width,height:view.image.height,caption:'Positions only'};
         if(mode!==3)try{
            const localContrast=this.localContrast.enabled&&this.localContrast.checked;
            try{
               Object.assign(this.preview,ablReviewBitmap(view,mode,{localContrast}));
            }catch(e){
               if(!localContrast)throw e;
               // Discard the failed copy. Keep the normal preview available
               // without changing the current zoom, overlay or ellipse.
               this.localContrast.checked=false;
               console.warningln('Image review local contrast: '+String(e.message||e));
               Object.assign(this.preview,ablReviewBitmap(view,mode));
               this.preview.caption+=' · Local contrast unavailable';
            }
         }catch(e){
            // A rendering problem must not prevent a solution or position review.
            this.preview.caption='Preview unavailable';
            console.warningln('Image review preview: '+String(e.message||e));
         }
         const k=ablReviewReduction(view.image);
         let bitmap=this.preview.bitmap;
         if(!bitmap){
            bitmap=new Bitmap(Math.ceil(view.image.width/k),Math.ceil(view.image.height/k));
            bitmap.fill(0xff0c131d);
         }
         try{
            if(replace)this.map.regenerate(bitmap);
            else{
               this.map.setImage(bitmap,null,1/k);
               this.map.zoomToFit();
            }
         }finally{if(!this.preview.bitmap)bitmap.clear();}
         this.map.setStatusMessage(this.preview.caption);
      }
      this.map.forceRedraw();
   };
   this.previewMode.onItemSelected=()=>this.loadPreview(true);
   this.localContrast.onCheck=()=>this.loadPreview(true);
   this.objectButton=ablButton(this,'Add object…',()=>manager.safe(()=>this.openObject()));
   this.tableButton=ablButton(this,'Show in table',()=>manager.safe(()=>{
      let row=this.selection()[0];if(row?.existing)manager.openExistingObject(row.record.id,false);
   }));
   this.dateButton=ablButton(this,'Apply image date…',()=>manager.safe(()=>this.applyDate()));
   this.measurement=null;
   this.measureButton=ablButton(this,'Measure object',()=>manager.safe(()=>this.beginMeasurement()),
      'Select one collection object on a solved image to measure its apparent dimensions and position angle. Add a catalog suggestion to the collection first.');
   this.measureReadout=label('');this.measureReadout.useRichText=true;this.measureReadout.wordWrapping=true;
   this.measureReadout.toolTip='Full diameters in arcminutes. Position angle is measured east from north. A circle has no position angle.';
   this.redrawButton=ablButton(this,'New ellipse',()=>{
      this.measurement.shape=null;this.measurement.edited=false;this.measurement.issue='';this.updateMeasurement();
   },'Clear the draft and draw a new ellipse from its center.');
   this.resetMeasureButton=ablButton(this,'Reset',()=>{this.measurement.reset();this.updateMeasurement();},
      'Return to the dimensions and position angle stored for this object.');
   this.applyMeasureButton=ablButton(this,'Apply measurement',()=>manager.safe(()=>this.applyMeasurement()),
      'Update the object in the collection and all its lists. The fitted center only positions the outline. Save the collection to keep your measurement.');
   this.cancelMeasureButton=ablButton(this,'Cancel',()=>this.finishMeasurement(),'Discard the draft and return to selection mode.');
   this.chartButton=ablButton(this,'Show footprint',()=>manager.safe(()=>this.showFootprint()),
      'Open the Finder chart with the image boundary and selected positions. With no selection, number the visible collection objects.');
   this.message=label('');this.message.wordWrapping=true;this.message.useRichText=true;
   // The rich-text size hint can round two lines down by a pixel.
   this.message.setMinHeight(2*this.message.font.height);
   const top=new HorizontalSizer;top.spacing=8;top.add(label('Open image'));top.add(this.image,100);top.add(this.refreshButton);top.addSpacing(8);
   top.add(label('Sources'));top.add(this.sources);top.addSpacing(8);top.add(label('Show'));top.add(this.showRows);
   // Share narrow windows equally. Once the seven columns fit, give all
   // remaining width to the image instead of stretching the Source column.
   const content=new HorizontalSizer;content.spacing=8;content.add(this.tree,50);content.add(this.map,50);
   const buttons=new HorizontalSizer;buttons.spacing=8;buttons.add(this.objectButton);buttons.add(this.tableButton);buttons.add(this.dateButton);
   buttons.add(this.measureButton);
   this.measureControls=[this.redrawButton,this.resetMeasureButton,this.applyMeasureButton,this.cancelMeasureButton];
   for(const c of this.measureControls){buttons.add(c);c.hide();}
   buttons.addStretch();buttons.add(label('Preview'));buttons.add(this.previewMode);buttons.add(this.localContrast);buttons.add(this.chartButton);
   const status=new HorizontalSizer;status.spacing=10;status.add(this.summary,100);
   status.add(this.measureReadout,100);this.measureReadout.hide();
   status.add(this.labels);status.add(this.sizes);status.add(this.contours);
   this.sizer=new VerticalSizer;this.sizer.margin=8;this.sizer.spacing=8;
   this.sizer.add(top);this.sizer.add(status);this.sizer.add(this.solvePanel);this.sizer.add(content,100);this.sizer.add(buttons);this.sizer.add(this.message);

   this.selection=()=>this.tree.selectedNodes.map(n=>n.match);
   // Keep the draft bound to one object and one solution. Normal selection,
   // catalog and image changes resume on Apply or Cancel. Zoom and display
   // stretch remain available while drawing.
   this.measureMode=active=>{
      this.tree.visible=this.summary.visible=!active;
      this.measureReadout.visible=active;
      this.sources.enabled=this.showRows.enabled=this.refreshButton.enabled=!active;
      this.image.enabled=!active&&this.windows.length>0;
      for(const c of [this.objectButton,this.tableButton,this.dateButton,this.measureButton,this.chartButton])c.visible=!active;
      for(const c of this.measureControls)c.visible=active;
      this.map.customMode_Button.toolTip=active?'Edit the ellipse. Hold Space and drag to pan.':this.selectHint;
      this.drag=null;this.map.mode=ImageView.CustomMode;
      this.updateActions();
   };
   this.beginMeasurement=()=>{
      const rows=this.selection();
      if(this.measurement||!this.field||!this.map.isValid||rows.length!==1||!rows[0].existing)return;
      this.measurement=new ABLReviewMeasurement(this.field,rows[0]);
      this.measureMode(true);
   };
   this.finishMeasurement=()=>{
      this.measurement=null;
      this.measureMode(false);
   };
   this.updateMeasurement=()=>{
      const draft=this.measurement;
      const name=draft.match.record.designation;
      this.measureReadout.text='<b>'+ABL.html(name.length>36?name.slice(0,35)+'…':name)+'</b>　·　'+ABL.html(draft.readout);
      this.applyMeasureButton.enabled=draft.canApply;
      this.redrawButton.enabled=!!draft.shape;
      this.map.forceRedraw();
   };
   this.applyMeasurement=()=>{
      const draft=this.measurement;
      if(!draft?.canApply)return;
      const r=draft.match.record;
      if(draft.field!==this.field||manager.doc!==this.document||this.revision!==manager.objectRevision)
         throw Error('The image or collection changed. Cancel and select the target again.');
      if((ABL.own(ABL.meta(r.object),'angularSize')||ABL.positionAngle(r.object).manual)&&
         !manager.confirm('Replace the current manual dimensions and position angle for '+r.designation+' with this measurement?'))return;
      draft.apply(manager.doc);
      this.finishMeasurement();
      manager.changed();this.syncCollection(r.id);manager.refreshTree();
   };
   this.updateActions=()=>{
      if(this.building)return;
      const rows=this.selection(),one=rows.length===1?rows[0]:null,date=this.field?.date;
      if(manager.tabs.currentPageControl===this)manager.updateCubeButton?.();
      this.objectButton.enabled=!!one;this.objectButton.text=one?.existing?'Edit object…':'Add object…';
      this.tableButton.enabled=!!one?.existing;
      this.dateButton.enabled=!!date&&rows.every(r=>r.existing)&&rows.some(r=>!r.record.imaged||r.record.imagedOn!==date);
      this.dateButton.toolTip=!date?'This image has no valid observation start date.':'Mark selected collection objects as imaged on '+date+' (UTC), after confirmation.';
      this.chartButton.enabled=!!this.field?.outline;
      this.zoomButton.enabled=!!one&&!!this.field&&this.map.isValid;
      this.measureButton.enabled=this.zoomButton.enabled&&!!one.existing;
      if(this.measurement){
         this.message.text=(this.map.mode===ImageView.CustomMode?
            'Drag from center to edge to draw　·　Space + drag to pan　·　Wheel to zoom':
            'Choose the crosshair tool to resume drawing')+
            '<br/>Drag the white center to move　·　Gold squares to resize and rotate (Shift to rotate only)　·　Aqua circles for width';
         this.updateMeasurement();return;
      }
      this.message.text=this.solvePanel.target?'After a successful solve, matches appear here automatically.':
         !this.field?'Choose an open image to review its field.':
         '<font color="#38b687">●</font> Imaged　<font color="#3899db">●</font> Not imaged　<font color="#9880d0">●</font> Catalog only'+
         (rows.length?'　<font color="#eea520">●</font> '+rows.length+' selected':'')+
         '<br/>Click marker or label to select　·　Shift-click for multiple selection　·　Wheel to zoom　·　Drag to pan'+
         (this.contours.checked&&this.contourIssue?'　·　'+this.contourIssue:'')+(!this.field.outline?'　·　Footprint unavailable.':'');
      this.map.forceRedraw();
   };
   this.populate=(selectId='')=>{
      if(this.measurement)this.finishMeasurement();
      let mode=this.showRows.currentItem;
      const visible=this.rows.filter(r=>mode===0||(mode===4?!r.existing:r.existing&&(mode===1||r.record.imaged===(mode===2))));
      this.building=true;this.tree.canUpdate=false;
      try{
         this.tree.clear();this.nodes=[];
         for(let match of visible){
            const r=match.record,n=new TreeBoxNode(this.tree);n.match=match;
            const cells=[r.designation,r.objectType,!match.existing?'Catalog only':r.imaged?'Imaged':'Not imaged',r.imagedOn,
               match.p.x.toFixed(1),match.p.y.toFixed(1),match.source];
            for(let i=0;i<cells.length;++i)n.setText(i,cells[i]);
            n.setToolTip(0,ABL.html(ABL.objectHeading(r.designation,r.name)));
            n.setToolTip(1,ABL.html(r.objectType));n.setToolTip(6,ABL.html(match.source));
            this.nodes.push(n);
            if(selectId&&selectId===r.id){this.tree.currentNode=n;n.selected=true;}
         }
      }finally{this.tree.canUpdate=true;this.building=false;}
      if(this.field){
         const f=this.field,count=this.rows.filter(r=>r.existing).length,imaged=this.rows.filter(r=>r.record.imaged).length;
         this.summary.text=f.width+' × '+f.height+' px  ·  '+(f.date?'Observed '+f.date+' UTC':'No observation date')+
            '  ·  '+count+' in collection  ·  '+imaged+' imaged  ·  '+(this.rows.length-count)+' catalog only  ·  '+visible.length+' shown'+
            (f.failed.length?'  ·  Unavailable: '+f.failed.join(', '):'');
         const m=f.metadata,details=[f.catalogs.length?'Local catalogs: '+f.catalogs.join(', '):'Collection only'];
         if(m.topocentric&&Number.isFinite(m.obsLatitude)&&Number.isFinite(m.obsLongitude))
            details.push(ablObserverText(m.obsLatitude,m.obsLongitude,m.obsHeight));
         if(Number.isFinite(m.startTime))details.push('Acquisition start '+ablSolveUTC(m.startTime)+' UTC');
         this.summary.toolTip=details.join('\n');
      }
      this.updateOverlays();
   };
   this.syncCollection=(selectId='')=>{
      if(this.solvePanel.target){this.solvePanel.validate();return;}
      if(!this.field||(!selectId&&manager.doc===this.document&&this.revision===manager.objectRevision))return;
      this.rows=ablImageMatches(manager.doc,this.field);
      this.document=manager.doc;this.revision=manager.objectRevision;
      this.populate(selectId);
   };
   this.scan=(refreshPreview=true)=>{
      if(this.building)return;
      if(this.measurement)this.finishMeasurement();
      this.field=this.document=null;this.rows=[];this.summary.toolTip='';
      this.map.metadata=null;this.labelHits=[];
      this.solvePanel.visible=false;this.solvePanel.target=null;this.solvePanel.solveButton.enabled=false;
      const window=this.windows[this.image.currentItem];
      if(refreshPreview||!window||window.isNull||window.mainView.id!==this.preview?.id)this.loadPreview();
      try{
         if(!window||window.isNull)this.summary.text='No open image. Open an image in PixInsight and choose Refresh.';
         else{
            const metadata=SkyChartEngine.ImageMetadata(window);
            if(!metadata&&!window.hasAstrometricSolution){
               this.summary.text='No plate solution. Choose Plate solve to run ImageSolver on '+window.mainView.id+'.';
               this.solvePanel.prepare(window);
            }else{
               this.field=ablImageField(window,this.sources.currentItem,metadata);
               // Apply the original solution to preview coordinates without
               // rescaling the shared metadata used by catalog projections.
               const scale=this.map.imageScale;
               this.map.metadata={Convert_I_RD:p=>metadata.Convert_I_RD(new Point(p.x/scale,p.y/scale),true)};
               this.syncCollection();return;
            }
         }
      }catch(e){this.map.metadata=null;this.field=null;this.rows=[];this.solvePanel.target=null;this.summary.text=String(e.message||e);}
      this.populate();
   };
   this.activate=(force=false)=>{
      const previous=this.windows[this.image.currentItem],active=ImageWindow.activeWindow;
      this.building=true;
      try{
         this.windows=ImageWindow.windows;
         this.image.clear();
         for(let win of this.windows)this.image.addItem(win.mainView.id);
         this.image.enabled=!this.measurement&&this.windows.length>0;
         if(this.windows.length){
            let index=this.windows.findIndex(w=>previous&&!previous.isNull&&w.mainView.id===previous.mainView.id);
            if(index<0){
               index=this.windows.findIndex(w=>!active.isNull&&w.mainView.id===active.mainView.id);
               if(index<0)index=this.windows.findIndex(w=>{try{return !!SkyChartEngine.ImageMetadata(w);}catch(e){return false;}});
            }
            this.image.currentItem=Math.max(0,index);
         }
      }finally{this.building=false;}
      // Returning from Table to copy a target should preserve a manually
      // entered scale. Refresh and switching images always reload metadata.
      const current=this.windows[this.image.currentItem];
      if(!force&&previous&&!previous.isNull&&current?.mainView.id===previous.mainView.id&&
         (this.field?.id===current.mainView.id||this.solvePanel.target===previous)){
         if(this.solvePanel.target)this.solvePanel.target=current;
         this.syncCollection();
      }
      else this.scan();
   };
   this.openObject=()=>{
      let rows=this.selection();if(rows.length!==1)return;
      const match=rows[0],r=match.record;
      if(match.existing)manager.editObject(r.id);
      else{
         const id=manager.addObject(r.designation,ABL.copy(r.object));
         if(id){this.showRows.currentItem=0;this.syncCollection(id);}
      }
   };
   this.applyDate=()=>{
      const rows=this.selection(),date=this.field?.date;
      if(!date||!rows.every(r=>r.existing))return;
      const changes=rows.map(r=>r.record).filter(r=>!r.imaged||r.imagedOn!==date);
      if(!changes.length)return;
      const replace=changes.filter(r=>r.imagedOn&&r.imagedOn!==date);
      const what=changes.length===1?changes[0].designation:changes.length+' selected objects';
      const warning=replace.length===1?' This replaces '+replace[0].imagedOn+' for '+replace[0].designation+'.':
         replace.length?' This replaces '+replace.length+' existing dates.':'';
      if(!manager.confirm('Mark '+what+' as imaged on '+date+' (UTC) from '+this.field.id+' in the collection and all its lists?'+warning))return;
      ABL.setState(manager.doc,new Set(changes.map(r=>r.id)),{imaged:true,imagedOn:date});
      manager.changed();manager.refreshTree();this.syncCollection();
   };
   this.showFootprint=()=>{
      if(!this.field?.outline)return;
      let rows=this.selection();
      if(!rows.length)rows=this.nodes.map(n=>n.match).filter(r=>r.existing);
      if(rows.length>100)throw Error('Select up to 100 matches to number on the Finder chart.');
      const group={title:'Image '+this.field.id,targets:ablTableChartTargets(rows.map(r=>r.record)),outline:this.field.outline};
      ablGroupChartFrame(group,manager.previewPreferences.sky);
      manager.finderPage.browseChart(null,group,null);
      manager.tabs.currentPageIndex=1;manager.tabs.onPageSelected();
   };
   this.sources.onItemSelected=()=>{if(!this.solvePanel.target)this.scan(false);};
   this.image.onItemSelected=()=>this.scan();
   this.showRows.onItemSelected=()=>this.populate();
   this.tree.onNodeSelectionUpdated=()=>this.updateActions();
   this.tree.onNodeActivated=()=>manager.safe(()=>this.openObject());

   this.map.onCustomPaint=g=>ablPaintReview(this,g);
   const original=p=>new Point(p.x/this.map.imageScale,p.y/this.map.imageScale);
   this.selectAt=(point,extend=false)=>{
      if(!this.field)return;
      const view=this.map.imageToViewport(point.x,point.y),{scale}=ablReviewGeometry(this.map);
      let best=null,distance=px(12);
      for(const node of this.nodes){
         const p=node.match.p,d=Math.hypot(p.x-point.x/this.map.imageScale,p.y-point.y/this.map.imageScale)*scale;
         if(d<distance){distance=d;best=node;}
      }
      if(!best)best=this.labelHits.find(h=>view.x>=h.x0&&view.x<=h.x1&&view.y>=h.y0&&view.y<=h.y1)?.node;
      const selected=new Set(extend?this.tree.selectedNodes:[]);
      if(best){if(selected.has(best))selected.delete(best);else selected.add(best);}
      this.building=true;
      try{
         if(best)this.tree.currentNode=best;
         for(const n of this.nodes)n.selected=selected.has(n);
      }finally{this.building=false;}
      this.updateActions();
   };
   // Keep clicks distinct from drags in selection mode. Native zoom tools,
   // wheel, middle-button and Space panning remain owned by ImageView.
   this.drag=null;
   this.map.onCustomMousePress=(p,modifiers)=>{
      if(this.measurement){
         this.measurement.press(original(p),ablReviewGeometry(this.map).scale,px(10),!!(modifiers&KeyModifier.Shift));
         this.updateMeasurement();return;
      }
      const sb=this.map.scrollbox;
      this.drag={start:this.map.imageToViewport(p.x,p.y),h:sb.horizontalScrollPosition,v:sb.verticalScrollPosition,
         extend:!!(modifiers&KeyModifier.Shift),moved:false};
   };
   this.map.onCustomMouseMove=(p,buttons)=>{
      if(this.measurement){
         if(this.measurement.drag&&(buttons&MouseButton.Left)){
            this.measurement.move(original(p),ablReviewGeometry(this.map).scale,px(2));
            this.updateMeasurement();
         }
         return;
      }
      if(!this.drag||!(buttons&MouseButton.Left))return;
      const a=this.map.imageToViewport(p.x,p.y),d=this.drag,dx=a.x-d.start.x,dy=a.y-d.start.y;
      if(!d.moved&&Math.hypot(dx,dy)<px(4))return;
      d.moved=true;
      this.map.scrollbox.horizontalScrollPosition=Math.round(d.h-dx);
      this.map.scrollbox.verticalScrollPosition=Math.round(d.v-dy);
   };
   this.map.onCustomMouseRelease=p=>{
      if(this.measurement){
         this.measurement.move(original(p),ablReviewGeometry(this.map).scale,px(2));
         this.measurement.drag=null;
         this.updateMeasurement();return;
      }
      const d=this.drag;this.drag=null;
      if(d&&!d.moved)this.selectAt(p,d.extend);
   };
   this.map.onModeChanged=()=>{
      this.drag=null;
      if(this.measurement){this.measurement.drag=null;this.updateActions();}
   };
   this.map.onCustomKeyPress=key=>{
      if(key!==KeyCode.Escape||!this.measurement)return false;
      this.finishMeasurement();return true;
   };
   this.updateOverlays();
}}

// Build 1729 fixes raising and activating dialogs inside PixInsight workspaces.
// Wait for the show event so the window is mapped. Never poll for focus while
// a catalog update or an export is running.
function ablRaiseDialog(dialog){
   if(dialog.visible&&dialog.enabled&&!dialog.isMinimized){
      dialog.bringToFront();
      dialog.activateWindow();
   }
}
function ablExecuteChild(manager,dialog,build=CoreApplication.versionBuild){
   // Native file choosers and message boxes manage their own focus.
   if(build<1729||!(dialog instanceof Dialog))return dialog.execute();
   const previous=manager.activeChild,show=dialog.onShow;
   dialog.onShow=()=>{
      ablRaiseDialog(dialog);
      return show?.call(dialog); // Refresh display scaling or start the export timer.
   };
   manager.activeChild=dialog;
   try{return dialog.execute();}
   finally{
      manager.activeChild=previous;
      dialog.onShow=show??null;
      // Return to the enclosing editor, if any. PixInsight handles the main
      // window when the outermost dialog closes, including unattended exports.
      if(previous)ablRaiseDialog(previous);
   }
}

class ABLDialog extends Dialog { constructor(doc,path='',options={}){
   super();
   // Let PixInsight handle the native title-bar + in contained mode.
   this.userMaximizable=true;
   // The manager has no implicit action for Return. Otherwise PixInsight
   // promotes the first button (New list) when an edit control has focus.
   this.autoDefaultButton=false;
   this.doc=ABL.normalizeDocument(doc);this.path=path;ABL.cleanDocumentNotes(this.doc);ABL.consolidateDocumentInformation(this.doc);this.savedSignature=ablCollectionSignature(this.doc);this.dirty=false;this.building=false;this.lookupSource=0;this.exportIds=new Set;
   this.catalogConflicts=new Map; // Rejected lookups are session-only evidence.
   this.persistPreferences=options.persistPreferences!==false;
   this.collectionPreferenceStore=options.collectionPreferenceStore||ablCollectionPreferenceStore();
   this.rememberCollection=this.persistPreferences&&this.collectionPreferenceStore.readRemember()===true;
   // Call only after Open or Save has fully succeeded. Export and Merge keep
   // the active collection identity and must not replace the remembered path.
   this.rememberCurrentCollection=()=>{if(this.persistPreferences&&this.rememberCollection&&this.path)this.collectionPreferenceStore.writePath(this.path);};
   // Native parent windows can still report active while a modal child is
   // running. Explicitly suspend the timer around every nested dialog,
   // including native file choosers and confirmation/error messages.
   this.chartPauseDepth=0;
   this.withChartPaused=operation=>{
      ++this.chartPauseDepth;for(let page of [this.finderPage,this.dssPage,this.planningPage])if(page)page.redrawTimer.stop();
      try{return operation();}finally{
         --this.chartPauseDepth;
         if(!this.chartPauseDepth)for(let page of [this.finderPage,this.dssPage,this.planningPage])if(page?.pendingRedraw)page.queueRedraw();
      }
   };
   this.activeChild=null;
   this.executeDialog=dialog=>this.withChartPaused(()=>ablExecuteChild(this,dialog));
   this.error=e=>this.withChartPaused(()=>(options.error||ablError)(e));
   this.notice=s=>this.withChartPaused(()=>(options.notice||ablNotice)(s));
   this.chartStyle='modern-editorial';
   if(this.persistPreferences){let saved=Settings.read('AstroBucketList/chartStyle',DataType.String);if(Settings.lastReadOK)this.chartStyle=ablChartStyle(saved).key;}
   this.previewPreferenceStore=options.previewPreferenceStore||{
      read:()=>{let text=Settings.read('AstroBucketList/previewPreferences',DataType.String);return Settings.lastReadOK?text:null;},
      write:text=>Settings.write('AstroBucketList/previewPreferences',DataType.String,text)
   };
   this.previewPreferences=ablLoadPreviewPreferences(this.persistPreferences?this.previewPreferenceStore.read():null,this.chartStyle);
   this.labelLayouts=ablLabelLayouts(options.labelPreferenceStore||(this.persistPreferences?{
      read:()=>{let text=Settings.read('AstroBucketList/chartLabelEdits',DataType.String);return Settings.lastReadOK?text:null;},
      write:text=>Settings.write('AstroBucketList/chartLabelEdits',DataType.String,text)
   }:null));
   this.chartStyle=this.previewPreferences.sky.style;
   this.viewPresetStore=options.viewPresetStore||{
      read:()=>{let text=Settings.read('AstroBucketList/viewPresets',DataType.String);return Settings.lastReadOK?text:null;},
      write:text=>Settings.write('AstroBucketList/viewPresets',DataType.String,text)
   };
   this.viewPresets=ablLoadViewPresets(this.persistPreferences?this.viewPresetStore.read():null);this.activeViewPreset='';
   this.chartPresetStore=options.chartPresetStore||{
      read:()=>{let text=Settings.read('AstroBucketList/chartPresets',DataType.String);return Settings.lastReadOK?text:null;},
      write:text=>Settings.write('AstroBucketList/chartPresets',DataType.String,text)
   };
   this.chartPresets=ablLoadChartPresets(this.persistPreferences?this.chartPresetStore.read():null);
   this.planningPreferenceStore=options.planningPreferenceStore||{
      read:()=>{let text=Settings.read('AstroBucketList/observingPreferences',DataType.String);return Settings.lastReadOK?text:null;},
      write:text=>{if(text===null)Settings.remove('AstroBucketList/observingPreferences');else Settings.write('AstroBucketList/observingPreferences',DataType.String,text);}
   };
   // Keep the original text for rollback, including malformed recoverable
   // data. The normalized fallback and its warning are only in-memory state.
   this.observingSitesText=this.persistPreferences?(this.planningPreferenceStore.read()??null):null;
   this.observingSites=ablLoadObservingSites(this.observingSitesText);
   this.planningPreferences=ABL.copy(this.observingSites.sites[this.observingSites.active]);
   this.contourPath=ablDefaultContourPath();
   if(this.persistPreferences){let saved=Settings.read('AstroBucketList/contourPath',DataType.String);if(Settings.lastReadOK)this.contourPath=saved;}
   this.contourState=ablContourFileState(this.contourPath);
   this.outlineLevel=2;if(this.persistPreferences){let saved=Settings.read('AstroBucketList/outlineLevel',DataType.Int32);if(Settings.lastReadOK&&[0,1,2,3].includes(saved))this.outlineLevel=saved;}
   this.chartFiles=[];this.chartCache=new Map;
   this.newChartPath=()=>{
      const path=File.uniqueFileName(File.systemTempDirectory,20,'AstroBucketList-','.png');
      this.chartFiles.push(path);return path;
   };
   // The map stays cached. Replace its temporary PNG only after the new
   // drawing has rendered and the optional settings write has succeeded.
   this.relabelChart=(chart,edits,save=null)=>{
      const old=chart.path,path=this.newChartPath();
      let bitmap;
      try{
         ablPaintLabelEdits(chart,edits);
         bitmap=ablSaveChartBitmap(chart.recording,path);
         if(save)save();
      }catch(e){
         if(bitmap)bitmap.clear();
         ablPaintLabelEdits(chart,chart.labelEdits);throw e;
      }
      chart.path=path;chart.labelEdits=edits;
      try{
         if(this.chartFiles.includes(old)&&File.exists(old))TGFileProtection.removeFile(old,'Previous Finder chart image');
         this.chartFiles=this.chartFiles.filter(p=>p!==old);
      }catch(e){/* cleanup retries removal when the dialog closes. */}
      return bitmap;
   };
   this.io={read:ablRead,readListImport:ablReadListImport,write:ablWrite,lookup:ablLookup,finder:(o,fov,keepGoing=null)=>{
      // A full 120-arcminute DSS2 field can exceed 24 MiB. Keep a bounded
      // allowance large enough for the full-resolution GIF and a longer,
      // cancellable transfer deadline for these survey images.
      return ablDSSImage(ABL.finderURL(o,fov),this.chartCache,this.chartFiles,keepGoing);
   }};
   // Cache each chart variant only for this manager session. A chart never
   // changes list metadata, imaging flags, Gaia configuration or source images.
   this.io.skyChart=(o,field,sky,chartOptions={})=>{
      let details=ABL.chartDetails(chartOptions),outlineText='';
      if(details.contours&&details.contourPath){
         if(!File.exists(details.contourPath))throw Error('The selected Stellarium outline file is unavailable. Choose another file or Use bundled in Configuration.');
         outlineText=File.readTextFile(details.contourPath);
      }
      // Include every display option and contour contents. Editing a local
      // contour file cannot silently reuse a stale preview.
      const local=ablLocalChartCatalog(undefined,details.starCatalog);
      let cacheDetails=Object.assign({},details,{starSource:local?.ablKey,depth:local?.magMax,contourPath:details.contours?details.contourPath:'',insetDegrees:details.inset?details.insetDegrees:2});
      if(chartOptions.fieldOutline)cacheDetails.fieldOutline=chartOptions.fieldOutline;
      let key='sky:'+JSON.stringify([ABL.position(o),o.designation||o.name,o.name,o.nameI18n,ABL.meta(o).displayName,ABL.meta(o).objectId,ABL.meta(o).aliases,ABL.angularSize(o),ABL.objectType(o),field,sky,ablChartCatalogOptions(chartOptions),ablChartStyle(chartOptions.style).key,chartOptions.borders!==false,cacheDetails,details.milkyWay?ablMilkyWayAvailable():false,outlineText,chartOptions.tableTargets||null,chartOptions.centerPick||null]);
      let cached=this.chartCache.get(key);
      if(cached&&File.exists(cached.path)){
         // Raster-only results have no independently editable label layers.
         if(cached.labelFrames){
            const edits=chartOptions.labelEdits||{main:[],inset:[]};
            if(JSON.stringify(cached.labelEdits)!==JSON.stringify(edits))this.relabelChart(cached,edits).clear();
         }
         return cached;
      }
      let file=this.newChartPath();
      let result=ablSkyChart(o,field,sky,file,Object.assign({},chartOptions,{outlineData:details.contours&&details.contourPath?ABL.parseOutlines(outlineText):[]}),local);this.chartCache.set(key,result);
      // Vector recordings are larger than bitmap-cache metadata. Bound their
      // retained memory; an evicted chart can be rebuilt from the same inputs.
      let charts=Array.from(this.chartCache).filter(e=>e[0].startsWith('sky:')),bytes=charts.reduce((n,e)=>n+(e[1].recording?e[1].recording.bytes:0)+(e[1].interactionBytes||0),0);
      while(charts.length>1&&(charts.length>6||bytes>32*1024*1024)){let old=charts.shift();bytes-=(old[1].recording?old[1].recording.bytes:0)+(old[1].interactionBytes||0);this.chartCache.delete(old[0]);}
      return result;
   };
   if(options.io)for(let k of Object.keys(options.io))this.io[k]=options.io[k];
   this.windowTitle=ABL_TITLE+' '+ABL_VERSION;
   this.titleLabel=new Label(this);this.titleLabel.wordWrapping=true;this.titleLabel.text='Plan your imaging by constellation and month, maintain Stellarium lists, and record the objects you have imaged.';
   this.fileLabel=new Label(this);this.fileLabel.wordWrapping=true;this.fileLabel.setFixedWidth(this.logicalPixelsToPhysical(390));
   this.listSelect=new ComboBox(this);this.listSelect.setFixedWidth(this.logicalPixelsToPhysical(220));
   this.newListButton=ablButton(this,'New list',()=>this.safe(()=>{let v=ablDialogValue(this,'New observing list','','');if(v){this.listId=ABL.addList(this.doc,v.name);this.doc.observingLists[this.listId].description=v.description;this.changed();this.refreshLists();}}));
   this.renameListButton=ablButton(this,'List details',()=>this.safe(()=>{let l=this.doc.observingLists[this.listId];if(!l)return;let v=ablDialogValue(this,'List details',l.name,l.description);if(v){if(!v.name)throw Error('Enter a list name.');l.name=v.name;l.description=v.description;l['last edit']=ABL.stamp();this.changed();this.refreshLists();}}));
   this.deleteListButton=ablButton(this,'Delete list',()=>this.safe(()=>{let l=this.doc.observingLists[this.listId];if(!l)return;
      if(!this.confirm('Delete the list “'+l.name+'”? All of its objects remain in the collection. Only this grouping is removed.'))return;ABL.deleteList(this.doc,this.listId);this.listId='';this.changed();this.refreshLists();}));
   let lists=new HorizontalSizer;lists.add(this.listSelect);lists.addStretch();
   let listActions=new HorizontalSizer;listActions.spacing=6;listActions.add(this.newListButton);listActions.add(this.renameListButton);listActions.add(this.deleteListButton);listActions.addStretch();
   this.openButton=ablButton(this,'Open…',()=>this.safe(()=>this.openFile()));
   this.importButton=ablButton(this,'Merge lists…',()=>this.safe(()=>this.importFiles()));
   this.importButton.toolTip='Merge one or more saved lists into this collection. Matching objects share combined comments, catalog information, filters and aliases; current values win other conflicts. Save to persist the result.';
   this.importListButton=ablButton(this,'Import list…',()=>this.safe(()=>this.importListFile()),'Choose one list from a saved file, merge its objects into the collection, and add them to a new named list or an existing list.');
   this.saveButton=ablButton(this,'Save',()=>this.safe(()=>this.save()),'Save changes to the current collection. After confirmation, keep its previous contents in a single .bak file beside it.');
   this.saveAsButton=ablButton(this,'Save as…',()=>this.safe(()=>this.save(true)));
   this.exportButton=ablButton(this,'Export…',()=>this.safe(()=>this.exportFiles()));
   let files=new HorizontalSizer;files.spacing=6;for(let b of [this.openButton,this.importListButton,this.importButton,this.saveButton,this.saveAsButton,this.exportButton])files.add(b);files.addStretch();
   this.tabs=new TabBox(this);this.tablePage=new Control(this.tabs);
   // Search, filters and sorting share a collapsible section. Separate group
   // titles distinguish row visibility from row order; none of these controls
   // changes the collection or an object's list memberships.
   this.filterSection=new Control(this.tablePage);this.filterColumn=new Control(this.filterSection);
   this.filterBar=new SectionBar(this.tablePage,'Find, filter and sort');ablStableSection(this,this.filterBar,this.filterSection);
   this.filterGroup=ablGroup(this.filterColumn,'Filter objects');this.sortGroup=ablGroup(this.filterSection,'Sort rows');
   this.searchEdit=new Edit(this.filterColumn);this.searchEdit.setFixedWidth(this.logicalPixelsToPhysical(440));
   this.searchEdit.toolTip='Find a catalog number (NGC 246), a prefix (Sh2, SNR G206 or PN G036), a filter (O3) or part of a name, description or comment.';
   this.clearSearchButton=ablButton(this.filterColumn,'Clear search',()=>{this.searchEdit.text='';this.refreshTree();},'Clear only Find. Keep all filter choices, sorting and export checks.');
   let searchRow=new HorizontalSizer;searchRow.spacing=8;this.searchLabel=new Label(this.filterColumn);this.searchLabel.text='Find:';searchRow.add(this.searchLabel);searchRow.add(this.searchEdit);searchRow.add(this.clearSearchButton);searchRow.addStretch();
   this.monthFilter=new ComboBox(this.filterGroup);this.monthFilter.values=[-1];this.monthFilter.addItem('All months');
   for(let i=1;i<=12;++i){this.monthFilter.addItem(ABL.MONTHS[i]);this.monthFilter.values.push(i);}
   this.monthFilter.addItem('Unassigned month');this.monthFilter.values.push(0);
   this.monthFilter.addItem('Previous / current / next');this.monthFilter.values.push('near-current');
   this.statusFilter=new ComboBox(this.filterGroup);for(let s of ['All imaging states','Not yet imaged','Imaged'])this.statusFilter.addItem(s);
   this.constellationFilter=new ComboBox(this.filterGroup);this.constellationFilter.values=[null];this.constellationFilter.addItem('All constellations');this.constellationFilter.setScaledMinWidth(190);
   this.constellationFilter.toolTip='Constellations present in the selected list and planning month, including separate Serpens Caput and Cauda regions. Previous / current / next includes all three months. An unavailable selection resets to All constellations.';
   this.typeFilter=new ComboBox(this.filterGroup);this.typeFilter.values=[null];this.typeFilter.addItem('All object types');this.typeFilter.setScaledMinWidth(190);
   this.typeFilter.toolTip='Object types available after the selected list, Find, Month, Constellation, Target band, Imaging status and Selected only filters. The current Object type choice does not hide alternative types. An unavailable selection resets to All object types.';
   this.bandFilter=new ComboBox(this.filterGroup);this.bandFilter.values=[null,'broadband','narrowband','unclassified'];
   for(let label of ['All target bands','Broadband','Narrowband','Unclassified'])this.bandFilter.addItem(label);
   this.bandFilter.toolTip='Filter by imaging target band. Unclassified finds objects that need a manual choice in Edit object.';
   this.selectedOnlyFilter=new CheckBox(this.filterGroup);this.selectedOnlyFilter.text='Selected only';
   this.selectedOnlyFilter.toolTip='Show only objects whose row checkboxes are checked for list actions or export, within the current list and other filters. Highlighting a row alone does not count. Unchecking an object hides it from this view. Turn this off to choose more objects.';
   this.clearFilters=()=>{this.searchEdit.text='';this.monthFilter.currentItem=0;this.statusFilter.currentItem=0;this.constellationFilter.currentItem=0;this.typeFilter.currentItem=0;this.bandFilter.currentItem=0;this.selectedOnlyFilter.checked=false;};
   this.resetFiltersButton=ablButton(this.filterGroup,'Reset filters',()=>{
      // Reset view filters only. Keep list choice, row order, export checks
      // and saved object metadata, including imaging/filter information.
      this.clearFilters();this.refreshTree();
   },'Clear Find, Month, imaging state, Constellation, Object type, Target band and Selected only. Keep the sort order and checked objects.');
   this.sortModes=ABL_VIEW_SORTS;
   this.sortSelect=new ComboBox(this.sortGroup);this.secondarySortSelect=new ComboBox(this.sortGroup);this.tertiarySortSelect=new ComboBox(this.sortGroup);
   for(let control of [this.secondarySortSelect,this.tertiarySortSelect])control.addItem('None');
   for(let text of ['Constellation','Month: January–December','Month: December–January','Size: smallest first','Size: largest first','RA: increasing','RA: decreasing','Dec: increasing','Dec: decreasing'])for(let control of [this.sortSelect,this.secondarySortSelect,this.tertiarySortSelect])control.addItem(text);
   this.sortSelect.toolTip='Primary sort: change row order by constellation, calendar month, major diameter, or numeric J2000 RA/Dec. Then by breaks ties. Missing values stay last in either direction.';
   this.secondarySortSelect.toolTip='Optional secondary sort, used only when primary values are equal. For example: Sort by Dec: increasing, then Size: largest first. None skips this criterion.';
   this.tertiarySortSelect.toolTip='Optional third sort, used only when the preceding selected criteria tie. For example: Dec: increasing, then Size: largest first, finally RA: increasing. None skips this criterion. Missing values stay last.';
   this.viewPresetSelect=new ComboBox(this.filterColumn);this.viewPresetSelect.setFixedWidth(this.logicalPixelsToPhysical(270));
   this.viewPresetSelect.toolTip='Restore saved search, filters and three sort criteria within the current list. The relative month choice remains relative to today. Presets are local PixInsight preferences shared by your collections.';
   this.captureView=()=>ablViewState(Object.assign({},this.filterOptions(),{selectedOnly:this.selectedOnlyFilter.checked,
      sorts:[this.sortModes[this.sortSelect.currentItem],this.secondarySortSelect.currentItem?this.sortModes[this.secondarySortSelect.currentItem-1]:null,this.tertiarySortSelect.currentItem?this.sortModes[this.tertiarySortSelect.currentItem-1]:null]}));
   this.refreshViewPresets=()=>{
      this.viewPresetSelect.clear();this.viewPresetSelect.addItem('Custom view');
      for(let p of this.viewPresets)this.viewPresetSelect.addItem(p.name);
      this.viewPresetSelect.currentItem=Math.max(0,1+this.viewPresets.findIndex(p=>p.name===this.activeViewPreset));
      this.deleteViewPresetButton.enabled=!!this.activeViewPreset;
   };
   this.syncViewPreset=()=>{
      if(this.activeViewPreset){let preset=this.viewPresets.find(p=>p.name===this.activeViewPreset);
         if(!preset||JSON.stringify(preset.view)!==JSON.stringify(this.captureView())){this.activeViewPreset='';this.refreshViewPresets();}}
   };
   this.storeViewPresets=next=>{
      // Write before committing the in-memory change; a failed settings write
      // must not masquerade as a saved, renamed or removed preset.
      if(this.persistPreferences)this.viewPresetStore.write(JSON.stringify({version:1,presets:next}));
      this.viewPresets=next;
   };
   this.saveViewPreset=name=>{
      name=String(name).trim();if(!name||name.length>80)throw Error('Enter a preset name of 1 to 80 characters.');
      let view=this.captureView();
      if(view.search!==this.searchEdit.text||view.objectType!==(this.typeFilter.values[this.typeFilter.currentItem]||null))
         throw Error('A saved view supports up to 4096 search characters and 256 object-type characters. Shorten the value before saving.');
      let next=ABL.copy(this.viewPresets),index=next.findIndex(p=>p.name.toLowerCase()===name.toLowerCase());
      if(index>=0&&!this.confirm('Replace the saved view “'+next[index].name+'” with the current filters and sorting?'))return false;
      if(index<0&&next.length>=50)throw Error('There are already 50 saved views. Delete an unused preset first.');
      let preset={name,view};if(index>=0)next[index]=preset;else next.push(preset);
      next.sort((a,b)=>a.name.localeCompare(b.name));this.storeViewPresets(next);this.activeViewPreset=name;this.refreshViewPresets();return true;
   };
   this.applyViewPreset=name=>{
      let preset=this.viewPresets.find(p=>p.name===name);if(!preset)return;
      let v=ablViewState(preset.view),all=ABL.records(this.doc,this.listId),date=new Date(),unavailable=[];
      this.building=true;
      try{
         this.searchEdit.text=v.search;this.monthFilter.currentItem=Math.max(0,this.monthFilter.values.indexOf(v.month));this.statusFilter.currentItem=['all','not-imaged','imaged'].indexOf(v.status);
         this.bandFilter.currentItem=Math.max(0,this.bandFilter.values.indexOf(v.band));this.selectedOnlyFilter.checked=v.selectedOnly;
         this.constellationFilter.currentItem=0;this.typeFilter.currentItem=0;this.refreshFilterChoices(all,date);
         let index=this.constellationFilter.values.indexOf(v.constellation);if(index<0&&v.constellation)unavailable.push('Constellation');this.constellationFilter.currentItem=Math.max(0,index);
         this.refreshFilterChoices(all,date);index=this.typeFilter.values.indexOf(v.objectType);if(index<0&&v.objectType)unavailable.push('Object type');this.typeFilter.currentItem=Math.max(0,index);
         this.sortSelect.currentItem=this.sortModes.indexOf(v.sorts[0]);this.secondarySortSelect.currentItem=v.sorts[1]?this.sortModes.indexOf(v.sorts[1])+1:0;this.tertiarySortSelect.currentItem=v.sorts[2]?this.sortModes.indexOf(v.sorts[2])+1:0;
      }finally{this.building=false;}
      this.activeViewPreset=name;this.refreshViewPresets();this.refreshTree();
      if(unavailable.length)this.notice('Applied “'+name+'”. '+unavailable.join(' and ')+' choices are unavailable in this list or filtered set and were reset to All. The saved preset is unchanged; the controls now show Custom view.');
   };
   this.viewPresetSelect.onItemSelected=index=>this.safe(()=>{if(this.building)return;if(index>0)this.applyViewPreset(this.viewPresets[index-1].name);else{this.activeViewPreset='';this.refreshViewPresets();}});
   this.saveViewPresetButton=ablButton(this.filterColumn,'Save view…',()=>this.safe(()=>{let d=new ABLViewNameDialog(this,this.activeViewPreset);if(this.executeDialog(d))this.saveViewPreset(d.presetName);}),
      'Save or replace a named view in local PixInsight preferences. Collection contents, list memberships, checked identities and chart settings are unchanged.');
   this.deleteViewPresetButton=ablTool(this.filterColumn,':/icons/delete.png','Delete the selected saved view after confirmation. The displayed filters and collection are retained.',()=>this.safe(()=>{
      if(!this.activeViewPreset||!this.confirm('Delete saved view “'+this.activeViewPreset+'”? The collection and current filters are retained.'))return;
      this.storeViewPresets(this.viewPresets.filter(p=>p.name!==this.activeViewPreset));this.activeViewPreset='';this.refreshViewPresets();
   }));
   let presetRow=new HorizontalSizer;presetRow.spacing=8;let presetLabel=new Label(this.filterColumn);presetLabel.text='View preset:';presetRow.add(presetLabel);presetRow.add(this.viewPresetSelect);presetRow.add(this.saveViewPresetButton);presetRow.add(this.deleteViewPresetButton);presetRow.addStretch();this.refreshViewPresets();
   // Align labelled filters in two compact columns. Search has its own row
   // above the filters, while sorting remains a separate operation.
   // Measure the actual font and right-align text so even short labels end
   // immediately before their controls, without a large blank label cell.
   this.filterLabels=[];
   const filterRow=(caption,control,width)=>{let row=new HorizontalSizer;row.spacing=6;let label=new Label(this.filterGroup);label.text=caption;label.textAlignment=TextAlignment.Right|TextAlignment.VertCenter;label.setFixedWidth(width);row.add(label);row.add(control,100);this.filterLabels.push({label,control});return row;};
   let leftLabelWidth=Math.max(...['Month:','Constellation:','Target band:'].map(t=>this.font.width(t))),rightLabelWidth=Math.max(...['Imaging status:','Object type:'].map(t=>this.font.width(t)));
   let filterLeft=new VerticalSizer;filterLeft.spacing=6;filterLeft.add(filterRow('Month:',this.monthFilter,leftLabelWidth));filterLeft.add(filterRow('Constellation:',this.constellationFilter,leftLabelWidth));filterLeft.add(filterRow('Target band:',this.bandFilter,leftLabelWidth));
   let filterRight=new VerticalSizer;filterRight.spacing=6;filterRight.add(filterRow('Imaging status:',this.statusFilter,rightLabelWidth));filterRight.add(filterRow('Object type:',this.typeFilter,rightLabelWidth));let resetRow=new HorizontalSizer;resetRow.spacing=8;resetRow.add(this.selectedOnlyFilter);resetRow.addStretch();resetRow.add(this.resetFiltersButton);filterRight.add(resetRow);
   let filterColumns=new HorizontalSizer;filterColumns.spacing=16;filterColumns.add(filterLeft);filterColumns.add(filterRight);this.filterGroup.sizer.add(filterColumns);
   let sortRow=new HorizontalSizer;sortRow.spacing=8;let sortLabel=new Label(this.sortGroup);sortLabel.text='Sort by:';sortRow.add(sortLabel);sortRow.add(this.sortSelect,100);
   let secondaryRow=new HorizontalSizer;secondaryRow.spacing=8;let secondaryLabel=new Label(this.sortGroup);secondaryLabel.text='Then by:';secondaryRow.add(secondaryLabel);secondaryRow.add(this.secondarySortSelect,100);
   let tertiaryRow=new HorizontalSizer;tertiaryRow.spacing=8;let tertiaryLabel=new Label(this.sortGroup);tertiaryLabel.text='Finally by:';tertiaryRow.add(tertiaryLabel);tertiaryRow.add(this.tertiarySortSelect,100);
   for(let label of [sortLabel,secondaryLabel,tertiaryLabel])label.setFixedWidth(this.font.width('Finally by:'));
   this.sortGroup.sizer.add(sortRow);this.sortGroup.sizer.add(secondaryRow);this.sortGroup.sizer.add(tertiaryRow);this.sortGroup.sizer.addStretch();
   // Keep the control groups at their useful content widths. A trailing
   // spacer receives extra window width instead of stretching the filters.
   // One section owns search, filters and sorting. Keep the two groups
   // compact and distinct while hiding all view controls with one toggle.
   this.filterColumn.sizer=new VerticalSizer;this.filterColumn.sizer.spacing=8;this.filterColumn.sizer.add(presetRow);this.filterColumn.sizer.add(searchRow);this.filterColumn.sizer.add(this.filterGroup);this.filterColumn.sizer.addStretch();
   this.filterSection.sizer=new HorizontalSizer;this.filterSection.sizer.spacing=8;this.filterSection.sizer.add(this.filterColumn);this.filterSection.sizer.add(this.sortGroup);this.filterSection.sizer.addStretch();
   // Use the native item view strictly as a flat table. Each object is a leaf
   // row; no constellation parents or expand/collapse controls are created.
   this.tree=new TreeBox(this.tablePage);this.tree.numberOfColumns=12;this.tree.headerVisible=true;this.tree.alternateRowColor=true;this.tree.rootDecoration=false;this.tree.multipleSelection=true;
   for(let [i,t]of ['Select / object','Constellation','Name','Object type','Target band','Apparent size','Filters','Comments','Month','RA (J2000)','Dec (J2000)','Imaging status'].entries())this.tree.setHeaderText(i,t);
   this.tree.toolTip='Double-click a row to open its Finder chart.';
   // Leave room for the third sort row and the optional no-results notice
   // at the normal dialog height; the table expands into all spare space.
   this.tree.setMinHeight(210);this.nodes=[];
   this.details=new TextBox(this.tablePage);this.details.readOnly=true;this.details.font=this.font;this.details.setMinHeight(105);
   this.detailsBar=new SectionBar(this.tablePage,'Object information and imaging notes');this.detailsBar.setSection(this.details);
   this.searchNotice=new Label(this.tablePage);this.searchNotice.wordWrapping=true;this.searchNotice.visible=false;
   this.addObject=(query='',seed=null)=>{
      let d=new ABLObjectDialog(this,null,query,seed);
      if(seed&&!query){d.idEdit.toolTip='This chart catalog supplies coordinates and magnitude, but no source identifier. Enter a known catalog identifier or your own unique label before applying.';d.idEdit.hasFocus=true;}
      if(this.executeDialog(d)){
         if(d.existingObjectId){this.openExistingObject(d.existingObjectId);return;}
         let o=ABL.addObject(this.doc,d.destinationListId,d.editedObject);this.listId=d.destinationListId;this.changed();
         // Reveal the accepted entry without losing export checks. A chart
         // selection uses the same validation and explicit list choice as Add.
         if(query)this.clearFilters();this.refreshLists(ABL.meta(o).objectId);return ABL.meta(o).objectId;
      }
   };
   this.addButton=ablButton(this.tablePage,'Add object…',()=>this.safe(()=>this.addObject(this.nodes.length===0?this.searchEdit.text.trim():'')));
   this.editButton=ablButton(this.tablePage,'Edit object…',()=>this.safe(()=>this.editSelected()));
   this.deleteObjectButton=ablButton(this.tablePage,'Delete object…',()=>this.safe(()=>{
      let r=this.selected();if(!r)return;
      if(!this.confirmObjectDeletion('Delete '+r.designation+' from the collection?\n\nThis removes the object from every list, together with its catalog information, comments and imaging information.\n\nUse Remove from list to remove only a grouping membership.'))return;
      if(ABL.deleteObject(this.doc,r.id)){this.exportIds.delete(r.id);this.clearedSelectionId='';this.changed();this.refreshTree();}
   }),'Delete the current object from the collection and all its lists, after confirmation. Use Remove from list to keep the object.');
   this.removeButton=ablButton(this.tablePage,'Remove from list',()=>this.safe(()=>{let r=this.selected();if(!r||!this.listId)return;
      if(!this.confirm('Remove '+r.designation+' from this list? The object stays in the collection and remains available in All objects.'))return;
      if(ABL.removeFromList(this.doc,this.listId,r.id)){this.changed();this.refreshTree();}
   }),'Remove only the current list membership. The object and its information remain in the collection.');
   this.catalogButton=ablButton(this.tablePage,'Update catalogs…',()=>this.safe(()=>this.chooseCatalogUpdate()),'Fill missing position angles or refresh catalog data from local catalogs or SIMBAD. Manual sizes and angles, personal notes, imaging status and filters are retained.');
   this.consistencyButton=ablButton(this.tablePage,'Check consistency…',()=>this.safe(()=>this.executeDialog(new ABLConsistencyDialog(this))),'Review potential duplicates and data issues across all lists, including hidden and unlisted objects. No catalog queries or automatic changes.');
   this.addToListButton=ablButton(this.tablePage,'Add selected to list…',()=>this.safe(()=>this.transferSelected('add')),'Add checked objects to an existing or new list. With no checks, use highlighted rows. Hidden checked objects are included; existing memberships are kept.');
   this.moveToListButton=ablButton(this.tablePage,'Move selected to list…',()=>this.safe(()=>this.transferSelected('move')),'Move checked objects, or highlighted rows when none are checked. Choose the source and destination in the dialog; other list memberships are kept.');
   this.checkSelectedButton=ablButton(this.tablePage,'Check selected',()=>this.checkForExport(true,true),'Check all highlighted rows for list actions or export. Use Ctrl-click for individual rows or Shift-click for a range. Existing checks are retained.');
   this.checkShownButton=ablButton(this.tablePage,'Check shown',()=>this.checkForExport(true),'Check all currently displayed objects for list actions or export, retaining any already checked objects hidden by filters.');
   this.uncheckButton=ablButton(this.tablePage,'Uncheck all',()=>this.checkForExport(false),'Clear all object checkboxes, including objects hidden by filters. Highlighted rows remain selected.');
   this.exportSelectedButton=ablButton(this.tablePage,'Export selected…',()=>this.safe(()=>this.exportSelected()),'Export checked objects directly to a Stellarium file. With no checks, export highlighted rows. Includes hidden checked objects, once each.');
   let objects=new HorizontalSizer;objects.spacing=6;for(let b of [this.addButton,this.editButton,this.deleteObjectButton,this.removeButton,this.catalogButton,this.consistencyButton,this.exportSelectedButton])objects.add(b);objects.addStretch();
   let selectedObjects=new HorizontalSizer;selectedObjects.spacing=6;for(let b of [this.addToListButton,this.moveToListButton,this.checkSelectedButton,this.checkShownButton,this.uncheckButton])selectedObjects.add(b);selectedObjects.addStretch();
   this.summary=new Label(this);this.summary.wordWrapping=true;
   this.instanceButton=ablTool(this,':/process-interface/new-instance.png','Drag to save this collection path as a process icon. Save the collection first; unsaved edits are not stored in the icon.',()=>{});
   this.instanceButton.onMousePress=()=>this.safe(()=>{ablStoreInstance(this.path);this.newInstance();});
   this.cubeButton=ablTool(this,':/icons/polyhedron-cube.png','Export a PixInsight process cube for the current target.',()=>this.safe(()=>this.exportCube()));
   this.cubeTargetId=()=>{
      const tab=this.tabs.currentPageIndex;
      if(this.reportPage&&this.tabs.currentPageControl===this.reportPage)return null; // A report can cover several targets.
      if(tab===3)return this.planningPage?.currentTargetId();
      if(this.tabs.currentPageControl===this.imagePage){
         const rows=this.imagePage?.selection();
         return rows?.length===1&&rows[0].existing?rows[0].record.id:null;
      }
      if(tab===1||tab===2){
         const page=tab===1?this.finderPage:this.dssPage;
         return page&&!page.tableGroup&&!page.centerPick?page.object?.[ABL.EXT]?.objectId:null;
      }
      const id=this.tree.currentNode?.record?.id;
      return id!==this.clearedSelectionId?id:null;
   };
   this.updateCubeButton=()=>{
      this.cubeButton.enabled=!!this.cubeTargetId();
      this.cubeButton.toolTip=this.cubeButton.enabled?'Export a process cube (.xpsm) for the current target. Choose charts, open images and a process icon or report.':
         'Select a single collection target to export a process cube.';
   };
   this.exportCube=()=>{
      const id=this.cubeTargetId(),record=ABL.records(this.doc).find(r=>r.id===id);
      if(!record)throw Error('Select a single collection target first.');
      if(!this.path||this.dirty||!File.exists(this.path)){
         if(!this.confirm('The cube opens the target from its saved collection. Save the collection before continuing?')||!this.save())return false;
      }
      const dialog=new ABLCubeDialog(this,record);
      if(!this.executeDialog(dialog))return false;
      this.notice('Process cube saved to\n'+dialog.output+'\n\nOpen the .xpsm file in PixInsight to load the cube on Workspace01.');
      return true;
   };
   this.helpButton=ablTool(this,':/process-interface/browse-documentation.png','Open the PiDoc user guide.',()=>ablShowDocumentation());
   this.validateConfiguration=value=>{
      if(value.planning!==undefined)ablValidatePlanningPreferences(value.planning);
      if(value.observingSites!==undefined)ablValidateObservingSites(value.observingSites);
      if(typeof value.rememberCollection!=='boolean')throw Error('Choose whether to remember the last opened or saved collection.');
      for(let [key,min]of [['sky',.1],['dss',5]])if(!value[key]||!Number.isFinite(value[key].coverage)||value[key].coverage<min||value[key].coverage>120)throw Error('Choose sky coverage from 0.1–120° and survey field from 5–120 arcminutes.');
      if(!['modern-editorial','vintage-atlas','observing-atlas'].includes(value.sky.style)||!['sparse','normal','detailed'].includes(value.sky.labelDensity))throw Error('Choose a chart style and label density.');
      if(!Number.isFinite(value.sky.insetDegrees)||value.sky.insetDegrees<.1||value.sky.insetDegrees>120)throw Error('Choose close-up coverage from 0.1–120°.');
      let appearance=ABL.chartAppearance(value.sky);
      for(let key of Object.keys(appearance))if(value.sky[key]!==undefined&&appearance[key]!==value.sky[key])throw Error('Choose valid projection, constellation labels, Milky Way and star appearance settings.');
      let state=ablContourFileState(value.contourPath);if(value.contourPath!==this.contourPath&&value.contourPath&&state.status!=='loaded')throw Error(state.error);
      if(value.outlineLevel!==undefined&&![0,1,2,3].includes(value.outlineLevel))throw Error('Choose a nebula outline brightness level.');
      return state;
   };
   this.currentConfiguration=()=>Object.assign(ABL.copy(this.previewPreferences),{
      observingSites:ABL.copy(this.observingSites),planning:ABL.copy(this.planningPreferences),details:ABL.copy(this.finderPage.details),contourPath:this.contourPath,outlineLevel:this.outlineLevel,
      rememberCollection:this.rememberCollection,constellationMonths:ABL.copy(ABL.config(this.doc).constellationMonths)});
   this.applyConfiguration=value=>{
      let state=this.validateConfiguration(value),p=this.finderPage,q=this.dssPage,sites=ablValidateObservingSites(value.observingSites||this.observingSites);
      if(value.planning!==undefined)sites.sites[sites.active]=ablValidatePlanningPreferences(value.planning);
      sites=ablValidateObservingSites(sites);let planning=sites.sites[sites.active],sitesText=JSON.stringify(sites);
      let sitesChanged=sitesText!==JSON.stringify(ablValidateObservingSites(this.observingSites));
      // Store preferred widths rather than the current target's fitted field.
      // Normalize property order so an unchanged Apply retains the preview.
      let next=ablLoadPreviewPreferences(JSON.stringify({sky:value.sky,dss:value.dss,details:value.details||p.details,
         pdfCompleteFonts:value.pdfCompleteFonts??this.previewPreferences.pdfCompleteFonts,
         pdfUseLiberation:value.pdfUseLiberation??this.previewPreferences.pdfUseLiberation,
         planningDefaultView:value.planningDefaultView??this.previewPreferences.planningDefaultView,
         planningUsableOnly:value.planningUsableOnly??this.previewPreferences.planningUsableOnly,minimumUsableMinutes:value.minimumUsableMinutes??this.previewPreferences.minimumUsableMinutes}));
      next.imaging=ablImagingPreferences(value.imaging??this.previewPreferences.imaging);
      const imagingChanged=JSON.stringify(next.imaging)!==JSON.stringify(this.previewPreferences.imaging)||
         planning.flipEnabled!==this.planningPreferences.flipEnabled||
         planning.flipDurationMinutes!==this.planningPreferences.flipDurationMinutes;
      let sky=p.effectiveSettings(next.sky),dss=q.effectiveSettings(next.dss),details=ABL.copy(next.details);
      for(let entry of p.catalogEntries)details.catalogs[entry.key].enabled=entry.available&&details.catalogs[entry.key].enabled;
      details.contours=details.contours&&ablContoursAvailable(state);
      let level=value.outlineLevel===undefined?this.outlineLevel:value.outlineLevel,pathChanged=this.contourPath!==value.contourPath;
      let finderChanged=JSON.stringify(p.settings)!==JSON.stringify(sky)||JSON.stringify(p.details)!==JSON.stringify(details)||pathChanged||level!==this.outlineLevel;
      let dssChanged=JSON.stringify(q.settings)!==JSON.stringify(dss),presets=value.chartPresets===undefined?this.chartPresets:value.chartPresets;
      let presetText=JSON.stringify({version:1,presets}),previousPresets=JSON.stringify({version:1,presets:this.chartPresets});
      if(presetText.length>1048576||!Array.isArray(presets)||presets.length>50)throw Error('Chart presets exceed the supported settings size.');
      let writes=[];const change=(write,before,after)=>{if(before!==after)writes.push({write,before,after});};
      if(this.persistPreferences){
         // Warnings are not profile edits. Finder shortcuts and an unchanged
         // Apply must leave invalid stored profiles available for recovery.
         if(sitesChanged)change(text=>this.planningPreferenceStore.write(text),this.observingSitesText,sitesText);
         change(text=>this.previewPreferenceStore.write(text),JSON.stringify(this.previewPreferences),JSON.stringify(next));
         change(text=>this.chartPresetStore.write(text),previousPresets,presetText);
         change(path=>Settings.write('AstroBucketList/contourPath',DataType.String,path),this.contourPath,value.contourPath);
         change(n=>Settings.write('AstroBucketList/outlineLevel',DataType.Int32,n),this.outlineLevel,level);
         if(value.rememberCollection!==this.rememberCollection){
            change(path=>this.collectionPreferenceStore.writePath(path),this.collectionPreferenceStore.readPath(),value.rememberCollection?this.path:'');
            change(flag=>this.collectionPreferenceStore.writeRemember(flag),this.rememberCollection,value.rememberCollection);
         }
      }
      let attempted=[];
      try{for(let entry of writes){attempted.push(entry);entry.write(entry.after);}}
      catch(e){let failures=[];for(let entry of attempted.reverse())try{entry.write(entry.before);}catch(restore){failures.push(String(restore));}
         throw Error('Could not save Configuration: '+e+(failures.length?' Some previous preferences could not be restored: '+failures.join('; '):' Previous preferences were restored.')+' The current chart and collection are unchanged.');}
      if(sitesChanged){this.observingSites=ABL.copy(sites);if(this.persistPreferences)this.observingSitesText=sitesText;}
      if(sitesChanged)this.imagePage.solvePanel.refreshSites();
      const reviewSizesChanged=p.settings.showApparentSize!==sky.showApparentSize;
      const reviewContoursChanged=p.details.contours!==details.contours||pathChanged||level!==this.outlineLevel||state.status!==this.contourState.status;
      this.planningPreferences=ABL.copy(planning);this.previewPreferences=next;this.chartPresets=ABL.copy(presets);this.rememberCollection=value.rememberCollection;
      this.contourPath=value.contourPath;this.contourState=state;this.outlineLevel=level;this.chartStyle=next.sky.style;
      p.settings=sky;p.details=details;q.settings=dss;
      if(reviewSizesChanged)this.imagePage.sizes.checked=sky.showApparentSize;
      if(reviewContoursChanged)this.imagePage.contours.checked=details.contours;
      if(reviewSizesChanged||reviewContoursChanged)this.imagePage.updateOverlays();
      if(value.activeChartPreset!==undefined)p.activeChartPreset=value.activeChartPreset;
      if(finderChanged)p.optionsChanged();if(dssChanged)q.optionsChanged();
      if(JSON.stringify(ABL.config(this.doc).constellationMonths)!==JSON.stringify(value.constellationMonths)){
         ABL.config(this.doc).constellationMonths=ABL.copy(value.constellationMonths);this.changed();this.refreshTree();
      }
      p.syncChartPreset();this.updateFinderActions();this.planningPage.refreshInput();
      this.planningPage.syncDefaultView();
      if(imagingChanged&&this.planningPage.view.currentItem!==0)this.planningPage.sequence.refresh();
   };
   this.openConfiguration=tab=>{
      this.finderPage.updateFields();this.dssPage.updateFields();let d=new ABLConfigurationDialog(this);if(tab!==undefined)d.tabs.currentPageIndex=tab;
      if(this.executeDialog(d))this.applyConfiguration(d.values());
   };
   this.configurationButton=ablTool(this,':/icons/gear.png','Configure charts, observing sites and limits, imaging plans, startup and constellation months.',()=>this.safe(()=>this.openConfiguration()));

   this.activePreview=()=>this.tabs.currentPageIndex===1?this.finderPage:this.tabs.currentPageIndex===2?this.dssPage:null;
   this.updateImageAction=()=>{let p=this.activePreview();this.openImageButton.enabled=!!p&&!!p.bitmap&&!!p.loadedPath&&!p.disposed;this.openImageButton.toolTip='Open as image: '+(p?(p.sky?'Finder chart':'DSS survey image')+' in a native PixInsight image window.':'select the Finder chart or DSS survey image tab first.');if(this.exportChartButton)this.exportChartButton.enabled=!!p&&p.sky&&!!p.vectorChart&&p.previewState==='ready'&&!p.rendering&&!p.disposed;};
   this.openImageButton=ablTool(this,':/icons/window-export.png','Open as image: select a preview tab.',()=>this.safe(()=>{
      let p=this.activePreview();if(!p||!p.bitmap||!p.loadedPath||p.disposed)return;
      // Opening an image reads the temporary file again. Re-enter the DSS
      // cache verification path even when the displayed bitmap is still valid.
      if(!p.sky){p.renderPreview();if(p.previewState!=='ready')return;}
      let windows=ImageWindow.open(p.loadedPath);if(!windows.length)throw Error('Could not open the preview image.');for(let w of windows)w.show();
   }));this.openImageButton.enabled=false;
   this.chooseChartExportPath=()=>{let d=new SaveFileDialog;d.caption='Export Finder chart';d.filters=[['Scalable Vector Graphics','*.svg'],['PDF document','*.pdf']];d.defaultExtension='svg';d.overwritePrompt=true;let title=this.finderPage.vectorChart?this.finderPage.vectorChart.title:'Finder chart';d.initialPath=title.replace(/[\\/:*?"<>|\x00-\x1f]/g,'_')+'.svg';return this.executeDialog(d)?d.filePath:'';};
   this.exportChart=()=>{
      let p=this.activePreview();if(!p||!p.sky||!p.vectorChart||p.previewState!=='ready'||p.rendering||p.disposed)return false;
      let path=this.chooseChartExportPath();if(!path)return false;
      let exportOptions=ablPDFOptions(this.previewPreferences);
      ablBusy(this,'Exporting Finder chart…',()=>ablExportChart(p.vectorChart,path,exportOptions),false);
      p.exportPath=path;p.exportReport=exportOptions.report||'';p.updateInfo();
      if(this.planningPage.openAfterExport?.checked&&/\.pdf$/i.test(path))
         this.safe(()=>this.showReport(path,'Finder chart',1));
      return true;
   };
   this.exportChartButton=ablTool(this,':/icons/document-save.png','Export the full Finder chart as SVG or PDF, including its close-up or object key, regardless of preview zoom. For editable PDF text, see Configuration → General → PDF export.',()=>this.safe(()=>this.exportChart()));this.exportChartButton.enabled=false;
   this.updateFinderActions=()=>{
      let p=this.finderPage,active=this.tabs.currentPageIndex===1&&!!p&&!p.disposed;
      this.updateCubeButton();
      this.allDetailsButton.enabled=active;
      this.allDetailsButton.checked=!!p&&p.allDetailsEnabled();
      this.allDetailsButton.toolTip='All details: '+(this.allDetailsButton.checked?'turn off all available annotations and catalogs.':'turn on all available annotations and catalogs.')+' Milky Way shading is included; star appearance, catalog labels and magnitude settings are retained. Available only on Finder chart.';
   };
   this.allDetailsButton=ablTool(this,':/icons/select-all.png','All details',()=>{});this.allDetailsButton.checkable=true;this.allDetailsButton.enabled=false;
   this.allDetailsButton.onClick=checked=>this.safe(()=>{if(this.tabs.currentPageIndex!==1||this.finderPage.disposed)return;
      try{this.finderPage.setAllDetails(!!checked);}finally{this.updateFinderActions();}});
   this.closeButton=ablTool(this,':/process-interface/cancel.png','Close the list manager; offer to save any changes.',()=>{if(this.canClose())this.ok();});
   // One section toggle hides both groups. Keep their distinct titles and
   // compact widths so file actions and list membership remain easy to find.
   this.collectionSection=new Control(this);
   this.collectionBar=new SectionBar(this,'Collection and lists');this.collectionBar.setSection(this.collectionSection);
   this.collectionGroup=ablGroup(this.collectionSection,'Collection');this.collectionGroup.sizer.add(this.fileLabel);this.collectionGroup.sizer.add(files);
   this.listsGroup=ablGroup(this.collectionSection,'Lists');this.listsGroup.sizer.add(lists);this.listsGroup.sizer.add(listActions);this.listsGroup.sizer.addStretch();
   this.collectionSection.sizer=new HorizontalSizer;this.collectionSection.sizer.spacing=8;this.collectionSection.sizer.add(this.collectionGroup);this.collectionSection.sizer.add(this.listsGroup);this.collectionSection.sizer.addStretch();
   this.objectsGroup=ablGroup(this.tablePage,'Objects');this.objectsGroup.sizer.add(this.tree,100);this.objectsGroup.sizer.add(this.searchNotice);this.objectsGroup.sizer.add(objects);this.objectsGroup.sizer.add(selectedObjects);
   let footer=new HorizontalSizer;footer.spacing=8;footer.add(this.instanceButton);footer.add(this.cubeButton);footer.add(this.summary,100);
   footer.add(this.allDetailsButton);footer.add(this.exportChartButton);footer.add(this.openImageButton);
   footer.add(this.configurationButton);footer.add(this.closeButton);footer.add(this.helpButton);
   this.tablePage.sizer=new VerticalSizer;this.tablePage.sizer.margin=8;this.tablePage.sizer.spacing=8;this.tablePage.sizer.add(this.filterBar);this.tablePage.sizer.add(this.filterSection);this.tablePage.sizer.add(this.objectsGroup,100);this.tablePage.sizer.add(this.detailsBar);this.tablePage.sizer.add(this.details);
   this.finderPage=new ABLChartPage(this.tabs,this,true);this.dssPage=new ABLChartPage(this.tabs,this,false);
   this.planningPage=new ABLPlanningPage(this.tabs,this);
   this.imagePage=new ABLImageReviewPage(this.tabs,this);
   // Image review moves one place when the first report opens. Track the
   // controls themselves so changing the order cannot reroute their actions.
   let previousPage=this.tablePage;
   const selectTab=index=>{
      this.tabs.currentPageIndex=index;
      if(previousPage!==this.tabs.currentPageControl)this.tabs.onPageSelected();
   };
   this.showReport=(path,caption,origin,files=[])=>{
      if(!ablReportViewerAvailable()||!/\.(md|html|pdf)$/i.test(path)||!File.exists(path))
         throw Error('The report is unavailable. Export the plan again or check the saved file.\n\n'+path);
      if(!this.reportPage){
         this.reportPage=new ABLReportPage(this.tabs,selectTab);
         this.tabs.insertPage(ABL_REPORT_TAB,this.reportPage,'Report');
      }
      if(!files.length)caption+=' · '+File.extractName(path)+File.extractExtension(path);
      this.reportPage.display(path,caption,origin,files);
      return true;
   };
   this.tabs.addPage(this.tablePage,'Table');this.tabs.addPage(this.finderPage,'Finder chart');this.tabs.addPage(this.dssPage,'DSS survey image');this.tabs.addPage(this.planningPage,'Observing night');this.tabs.addPage(this.imagePage,'Image review');this.tabs.currentPageIndex=0;
   this.sizer=new VerticalSizer;this.sizer.margin=10;this.sizer.spacing=8;this.sizer.add(this.titleLabel);this.sizer.add(this.collectionBar);this.sizer.add(this.collectionSection);this.sizer.add(this.tabs,100);this.sizer.add(footer);
   this.safe=f=>{try{return f();}catch(e){this.error(e);return false;}};
   // A checkbox's native item must outlive Qt's mouse/keyboard event handler.
   // Only remove rows after that handler returns to the event loop.
   this.stateRefreshTimer=new Timer(.01,false);
   this.stateRefreshTimer.onTimeout=()=>this.safe(()=>this.refreshTree());
   // Native Qt selection changes precede mouse callbacks. Retain the last
   // settled selection until the press captures it, then decide on release.
   // No tree nodes are destroyed from mouse or checkbox callbacks.
   this.rowSelectionState={id:'',highlights:[]};this.rowClick=null;this.clearedSelectionId='';
   this.selectionUpdateTimer=new Timer(.01,false,this);
   this.selectionUpdateTimer.onTimeout=()=>{if(!this.building){this.updateSelection();this.updateSummary();}};
   this.clearObjectSelection=id=>{
      this.selectionUpdateTimer.stop();this.rowClick=null;this.clearedSelectionId=id;
      // PJSR does not accept null for currentNode. Keep its keyboard anchor,
      // but explicitly suppress that row as the active object until selected.
      this.building=true;try{for(let n of this.nodes)n.selected=false;}finally{this.building=false;}
      this.updateSelection();this.updateSummary();
   };
   this.confirm=s=>this.executeDialog(new MessageBox(ABL.html(s),ABL_TITLE,StdIcon.Question,StdButton.Yes,StdButton.No))===StdButton.Yes;
   // No is the first/default answer for collection-wide deletion.
   this.confirmObjectDeletion=s=>this.executeDialog(new MessageBox(ABL.html(s),ABL_TITLE,StdIcon.Question,StdButton.No,StdButton.Yes))===StdButton.Yes;
   this.selected=()=>{let n=this.tree.currentNode;return n&&n.record&&n.record.id!==this.clearedSelectionId?ABL.record(n.record.object,this.doc):null;};
   // Batch actions prefer checked objects across the whole collection. With
   // no checks, use highlighted rows. Edit/Delete and single-target previews
   // instead use selected(), which resolves the current active row.
   this.actionSelectionIds=()=>this.exportIds.size?Array.from(this.exportIds):this.tree.selectedNodes.filter(n=>n.record).map(n=>n.record.id);
   this.transferSelected=mode=>{
      let ids=this.actionSelectionIds();if(!ids.length)return;
      let dialog=new ABLListTransferDialog(this,mode,ids);if(!this.executeDialog(dialog))return;
      let result=dialog.transferResult;if(result.changed){this.doc=result.doc;this.changed();}
      // Review the destination with filters, sorting and export checks intact.
      this.listId=result.destinationId;this.refreshLists(ids[0]);
   };
   this.objectRevision=0;
   this.changed=()=>{++this.objectRevision;this.dirty=ablCollectionSignature(this.doc)!==this.savedSignature;this.updateHeader();};
   this.updateHeader=()=>{this.windowTitle=ABL_TITLE+' '+ABL_VERSION+(this.dirty?' *':'');this.fileLabel.text=(this.path||'Unsaved collection')+(this.dirty?' — modified':'');this.fileLabel.toolTip=this.path;this.listSelect.toolTip=this.listSelect.itemText(this.listSelect.currentItem);this.saveButton.enabled=this.dirty||!this.path;this.instanceButton.enabled=!!this.path;if(this.updateMinimumSize)this.updateMinimumSize();};
   this.refreshLists=(selectId='')=>{let ids=Object.keys(this.doc.observingLists);if(this.listId&&!ABL.own(this.doc.observingLists,this.listId))this.listId='';
      this.listIds=[''].concat(ids);this.listSelect.clear();this.listSelect.addItem('All objects');for(let id of ids)this.listSelect.addItem(this.doc.observingLists[id].name);
      this.listSelect.currentItem=Math.max(0,this.listIds.indexOf(this.listId||''));this.refreshTree(selectId);};
   this.filterOptions=()=>({search:this.searchEdit.text,month:this.monthFilter.values[this.monthFilter.currentItem],status:['all','not-imaged','imaged'][this.statusFilter.currentItem],constellation:this.constellationFilter.values[this.constellationFilter.currentItem],objectType:this.typeFilter.values[this.typeFilter.currentItem],band:this.bandFilter.values[this.bandFilter.currentItem],selectedIds:this.selectedOnlyFilter.checked?this.exportIds:null});
   // Apply dependencies in one direction: Month -> Constellation -> Object
   // type. Rebuild types with all other filters, but exclude their own current
   // value so users can still switch between the available alternatives.
   // Preserve valid choices by value, not by their changing menu indexes.
   this.refreshFilterChoices=(all,date=new Date())=>{
      const populate=(control,records,field,label)=>{
         let selected=control.values[control.currentItem],choices=new Map;
         for(let r of records)choices.set(r[field],field==='key'?r.constellation:r.objectType);
         let entries=Array.from(choices).sort((a,b)=>a[1].localeCompare(b[1]));
         control.clear();control.addItem(label);control.values=[null];
         for(let [value,title] of entries){control.addItem(title);control.values.push(value);}
         control.currentItem=Math.max(0,control.values.indexOf(selected));
      };
      populate(this.constellationFilter,ABL.filter(all,{month:this.monthFilter.values[this.monthFilter.currentItem]},date),'key','All constellations');
      // Read the constellation only after an obsolete selection has reset.
      populate(this.typeFilter,ABL.filter(all,Object.assign(this.filterOptions(),{objectType:null}),date),'objectType','All object types');
   };
   // Rebuild rows after data, selection-navigation or view changes. Never call
   // this from a checkbox callback: Qt still owns the native item during that
   // event, so check/uncheck handlers update existing rows in place.
   this.refreshTree=(selectId='')=>{
      if(this.building)return;
      this.stateRefreshTimer.stop();
      this.selectionUpdateTimer.stop();this.rowClick=null;
      if(selectId)this.clearedSelectionId='';
      this.clearSearchButton.enabled=!!this.searchEdit.text;
      this.building=true;
      try{
         let existingIds=new Set(ABL.refs(this.doc).map(r=>ABL.meta(r.object).objectId));for(let id of this.exportIds)if(!existingIds.has(id))this.exportIds.delete(id);
         // Highlights and export checks are independent. Preserve every
         // highlighted object that remains visible after sorting/filtering.
         let highlightIds=new Set(this.tree.selectedNodes.filter(n=>n.record).map(n=>n.record.id));if(selectId)highlightIds.add(selectId);
         let previous=this.selected();if(!selectId&&previous)selectId=previous.id;
         // Resolve the relative choice on every refresh, not once at startup.
         // The tooltip names the same local calendar months used by the filter.
         let all=ABL.records(this.doc,this.listId),date=new Date();this.refreshFilterChoices(all,date);
         this.monthFilter.toolTip='Filter by the configured constellation planning month. Previous / current / next includes '+ABL.adjacentMonths(date).map(m=>ABL.MONTHS[m]).join(', ')+'. Based on your computer\'s local date; unassigned months are excluded.';
         let filtered=ABL.filter(all,this.filterOptions(),date);
         // Skip None while retaining priority. The model applies its name
         // fallback only after all selected criteria, including the third.
         let modes=[this.sortModes[this.sortSelect.currentItem]];
         for(let control of [this.secondarySortSelect,this.tertiarySortSelect])if(control.currentItem>0)modes.push(this.sortModes[control.currentItem-1]);
         let visible=ABL.sortedRecords(filtered,modes);
         this.tree.clear();this.nodes=[];let selected=null;
         for(let r of visible){
            let n=new TreeBoxNode(this.tree);n.record=r;n.checkable=true;n.checked=this.exportIds.has(r.id);n.setText(0,r.designation.replace(/\s+marker$/i,''));n.setText(1,r.constellation);n.setText(2,r.name);n.setText(3,r.objectType);n.setText(4,r.bandLabel);n.setText(5,r.sizeText);n.setText(6,r.filters);
            // Compact the preview only; preserve the original multiline notes
            // for editing, searching, details, tooltips and SOL persistence.
            n.setText(7,r.comments.replace(/\s+/g,' ').trim());n.setText(8,r.monthName);n.setText(9,r.ra===null?'Needs lookup':ABL.formatRA(r.ra));n.setText(10,r.dec===null?'Needs lookup':ABL.formatDec(r.dec));n.setText(11,r.imaged?'Imaged'+(r.imagedOn?' · '+r.imagedOn:''):'Not yet imaged');
            n.setToolTip(0,ABL.html(r.designation));n.setToolTip(1,ABL.html(r.constellation+(r.code?' ('+r.code+')':'')));n.setToolTip(2,ABL.html(r.catalogSummary));n.setToolTip(3,ABL.html(r.objectType));n.setToolTip(4,ABL.html((r.bandMode==='manual'?'Manual':'Automatic')+' — '+r.bandReason));n.setToolTip(5,ABL.html(r.size?r.sizeText+' (arcminutes) · '+(r.size.source||'imported measurement'):'No measured size available. Use Update catalogs or Edit object.'));n.setToolTip(6,ABL.html((r.filtersFromNotes?'Filter mentions from comments: ':'')+r.filters));n.setToolTip(7,r.comments?'<p>'+ABL.html(r.comments).replace(/\r?\n/g,'<br/>')+'</p>':'');this.nodes.push(n);if(r.id===selectId)selected=n;
         }
         for(let i=0;i<12;++i)this.tree.adjustColumnWidthToContents(i);
         for(let [column,width] of [[0,180],[1,140],[2,180],[3,150],[4,120],[5,130],[6,90],[7,200]])this.tree.setColumnWidth(column,this.logicalPixelsToPhysical(width));
         // A sole visible result is unambiguous: make it the current object
         // for details and both previews, without adding export or row checks.
         if(!selected&&this.nodes.length===1&&this.nodes[0].record.id!==this.clearedSelectionId)selected=this.nodes[0];
         if(selected)this.tree.currentNode=selected;
         for(let n of this.nodes)n.selected=highlightIds.has(n.record.id);
         this.updateSummary(all);
         this.renameListButton.enabled=this.deleteListButton.enabled=!!this.listId;
         let noMatch=!!this.searchEdit.text.trim()&&!this.nodes.length;
         this.addButton.enabled=true;this.addButton.text=noMatch?'Add searched object…':'Add object…';
         this.addButton.toolTip=noMatch?'Create an entry using the search text as its catalog identifier. Choose Look up or enter coordinates, then Apply.':'Add an object to the collection, with an optional list membership.';
         let noCheckedMatch=this.selectedOnlyFilter.checked&&!this.nodes.length;
         this.searchNotice.text=noCheckedMatch?'No checked objects match this view. Turn off Selected only to choose more objects, or Reset filters to widen the search.':'No matches in this view. Use Add searched object to create an entry, or Reset filters to widen the search.';
         this.searchNotice.visible=noMatch||noCheckedMatch;
      }finally{this.building=false;this.updateSelection();this.updateHeader();this.syncViewPreset();}
   };
   this.updateSummary=(all=ABL.records(this.doc,this.listId))=>{let highlighted=this.tree.selectedNodes.length;this.summary.text=this.nodes.length+' shown / '+all.length+' objects · '+all.filter(r=>r.imaged).length+' imaged · '+highlighted+' selected · '+this.exportIds.size+' checked';this.uncheckButton.enabled=this.exportIds.size>0;this.checkSelectedButton.enabled=highlighted>0;this.addToListButton.enabled=this.moveToListButton.enabled=this.exportSelectedButton.enabled=this.actionSelectionIds().length>0;this.checkShownButton.enabled=this.nodes.length>0;this.resetFiltersButton.enabled=!!this.searchEdit.text||this.monthFilter.currentItem!==0||this.statusFilter.currentItem!==0||this.constellationFilter.currentItem!==0||this.typeFilter.currentItem!==0||this.bandFilter.currentItem!==0||this.selectedOnlyFilter.checked;};
   this.updateSelection=()=>{let r=this.selected();this.editButton.enabled=this.deleteObjectButton.enabled=!!r;this.catalogButton.enabled=(this.listId?this.doc.observingLists[this.listId].objects:ABL.refs(this.doc)).length>0;this.removeButton.enabled=!!r&&!!this.listId;
      this.updateCubeButton();
      this.consistencyButton.enabled=ABL.config(this.doc).objects.length>0;
      this.rowSelectionState={id:r?r.id:'',highlights:this.tree.selectedNodes.filter(n=>n.record).map(n=>n.record.id)};if(r)this.clearedSelectionId='';
      let p=this.finderPage,code=this.constellationFilter.values[this.constellationFilter.currentItem];p.scopeSelect.enabled=!!code;
      if(!code)p.scopeSelect.currentItem=0;
      let group=code&&p.scopeSelect.currentItem===1?{title:this.constellationFilter.itemText(this.constellationFilter.currentItem),targets:ablTableChartTargets(this.nodes.map(n=>n.record))}:null;
      p.setObject(r?r.object:null,group);this.dssPage.setObject(r?r.object:null);this.planningPage.setRecords(this.nodes.map(n=>n.record),r?r.id:'');
      if(this.tabs.currentPageControl===this.imagePage)this.imagePage.syncCollection();
      const angle=r?.positionAngleDeg==null?'Unknown':r.positionAngleDeg+'° ('+r.positionAngleSource+')';
      this.details.text=r?ABL.html([ABL.objectHeading(r.designation,r.name),r.constellation+' · '+r.monthName+' · '+(r.imaged?'Imaged '+r.imagedOn:'Not yet imaged'),'Target band: '+r.bandLabel+' ('+(r.bandMode==='manual'?'Manual':'Automatic')+')','Apparent size: '+r.sizeText+' · Position angle: '+angle,r.catalogSummary,r.notes].filter(Boolean).join('\n')):'Check objects for list actions or export. Use Edit object to record imaging status and date.';
      if(this.updateMinimumSize)this.updateMinimumSize();
   };
   this.setImaged=(id,flag)=>{
      let current=ABL.refs(this.doc).find(r=>ABL.meta(r.object).objectId===id),date=current?ABL.meta(current.object).imagedOn:'';
      ABL.setState(this.doc,id,{imaged:flag,imagedOn:flag?(date||ABL.today()):''});
      this.building=true;
      try{
         for(let n of this.nodes)if(n.record.id===id){let r=n.record=ABL.record(n.record.object,this.doc);
            n.checked=this.exportIds.has(r.id);n.setText(11,r.imaged?'Imaged'+(r.imagedOn?' · '+r.imagedOn:''):'Not yet imaged');}
      }finally{this.building=false;}
      this.changed();this.updateSelection();this.updateSummary();
      if(this.statusFilter.currentItem!==0){this.stateRefreshTimer.stop();this.stateRefreshTimer.start();}
   };
   // Navigate only after the Add and duplicate dialogs have returned, so the
   // active table and modal editor have a consistent current object.
   this.openExistingObject=(id,edit=true)=>{
      if(!ABL.refs(this.doc).some(r=>ABL.meta(r.object).objectId===id))throw Error('The existing object is no longer in this collection.');
      this.tabs.currentPageIndex=0;this.tabs.onPageSelected();this.listId='';this.clearFilters();
      for(let n of this.nodes)n.selected=false;
      this.refreshLists(id);if(edit)this.editSelected();
   };
   this.editSelected=()=>{let r=this.selected();if(r)this.editObject(r.id);};
   this.editObject=id=>{let r=ABL.records(this.doc).find(r=>r.id===id);if(!r)return;let d=new ABLObjectDialog(this,r.object);if(this.executeDialog(d)){
      ABL.replaceObject(this.doc,r.id,d.editedObject,d.editedListIds);
      this.catalogConflicts.delete(r.id);
      // Keep the edited target visible if it was removed from the active list.
      if(this.listId&&!d.editedListIds.includes(this.listId))this.listId='';
      this.changed();this.refreshLists(r.id);return true;
   }};
   this.updateCatalogs=(targets,choice=this.lookupSource||0,progress=null,anglesOnly=false)=>{
      // Each object is committed only after a successful lookup/validation.
      // Stop and console cancellation keep completed updates for an explicit Save.
      const result={total:targets.length,processed:0,updated:0,sizesAdded:0,withoutSize:0,unmatched:0,missing:[],simbadMissing:[],
         anglesOnly,anglesAdded:0,anglesUpdated:0,withoutAngle:0,noAngles:[],
         pending:[],reviewed:0,skipped:0,errors:[],cancelled:false,blocked:this.catalogConflicts};
      if(anglesOnly){
         result.angleRefs=new Map;
         for(const ref of ABL.refs(this.doc)){
            const id=ABL.meta(ref.object).objectId;
            if(!result.angleRefs.has(id))result.angleRefs.set(id,[]);
            result.angleRefs.get(id).push(ref);
         }
      }
      const source=ABL_LOOKUP_SOURCES[choice],paused=new Map,online=[];
      const tick=(query,phase)=>{
         CoreApplication.processEvents();
         return !console.abortRequested&&(!progress||progress(result,query,phase));
      };
      const failed=(query,reason)=>{
         result.errors.push(query+': '+reason);console.warningln(query+': '+reason);
      };
      // Only identifiers enter the request. The angle-only scope also tries
      // SIMBAD for a local identification that lacks a usable position angle.
      const flush=()=>{
         if(!online.length)return;
         const names=online.map(item=>item.query);
         const caption=names[0]+(names.length>1?' (+'+(names.length-1)+' more)':'');
         let answers;
         try{answers=ablTapLookup(names,source.server||0,paused,phase=>tick(caption,phase));}
         catch(e){
            if(console.abortRequested||/Cancelled/.test(String(e))){result.cancelled=true;return;}
            answers=online.map(()=>({error:e.message||String(e)}));
         }
         for(const [i,{query,record,localName}] of online.entries()){
            if(!tick(query,'Processing SIMBAD results')){result.cancelled=true;return;}
            const answer=answers[i];
            if(answer.missing&&localName){result.noAngles.push(query);++result.withoutAngle;}
            else if(answer.missing){result.simbadMissing.push(query);++result.unmatched;}
            else if(answer.error)failed(query,answer.error);
            else try{ablApplyCatalogResult(this.doc,result,record,answer.found);}
            catch(e){failed(query,e.message||String(e));}
            ++result.processed;
         }
         online.length=0;
      };
      try{ablBusy(progress?null:this,'Updating '+targets.length+' catalog objects…',()=>{
         for(let i=0;i<targets.length;++i){
            const r=targets[i],query=String(r.designation).replace(/\s+marker$/i,'').trim();
            if(!tick(query,source.mode==='simbad'?'Preparing SIMBAD request':'Local catalogs')){result.cancelled=true;break;}
            console.writeln('['+(i+1)+'/'+targets.length+'] '+query);
            try{
               const matches=ablLocalCandidates(ablLookupName(query),source.mode);
               const found=ablResolveLocal(matches,query,anglesOnly?r:null);
               if(source.mode!=='local'&&(!found||anglesOnly&&!ABL.catalogAngle(found))){
                  online.push({query,record:r,localName:matches.length>0});
                  if(online.length===ABL_TAP_LIMIT)flush();
                  if(result.cancelled)break;
                  continue;
               }
               ablApplyCatalogResult(this.doc,result,r,found);
            }catch(e){if(console.abortRequested||/Cancelled/.test(String(e))){result.cancelled=true;break;}
               if(e.code==='ABL_LOCAL_AMBIGUOUS')result.pending.push({record:r,query,matches:e.matches});
               else if(e.code==='ABL_LOCAL_MISSING'){result.missing.push(query);++result.unmatched;console.writeln(e.message);}
               else failed(query,e.message||String(e));
            }
            ++result.processed;
         }
         if(!result.cancelled)flush();
      },!progress);}finally{
         // Compare the collection to its saved state once, even on Stop.
         if(result.updated)this.changed();
         this.refreshTree();
      }
      return result;
   };
   this.chooseCatalogUpdate=()=>{
      const dialog=new ABLCatalogUpdateDialog(this);
      try{this.executeDialog(dialog);}finally{
         // Refresh the main table once for all choices made after the batch.
         if(dialog.batch?.reviewed){this.changed();this.refreshTree();}
      }
   };
   // Selection is transient UI state. Keep the native row alive inside its
   // checkbox callback, and never alter saved imaging information here.
   this.tree.onNodeUpdated=(n,column)=>{if(!this.building&&n.record&&column===0){if(this.rowClick)this.rowClick.checkbox=true;if(n.checked)this.exportIds.add(n.record.id);else this.exportIds.delete(n.record.id);this.updateSummary();if(this.selectedOnlyFilter.checked){this.stateRefreshTimer.stop();this.stateRefreshTimer.start();}}};
   // Batch checks update existing native rows in place, just like a single
   // checkbox click. Selected only may hide unchecked rows, so defer that
   // rebuild until after the native event; imaging flags remain unchanged.
   this.checkForExport=(checked,selectedOnly=false)=>{this.building=true;try{
      if(checked)for(let n of selectedOnly?this.tree.selectedNodes:this.nodes)this.exportIds.add(n.record.id);else this.exportIds.clear();
      for(let n of this.nodes)n.checked=this.exportIds.has(n.record.id);
   }finally{this.building=false;this.updateSummary();if(this.selectedOnlyFilter.checked){this.stateRefreshTimer.stop();this.stateRefreshTimer.start();}}};
   this.tree.onCurrentNodeUpdated=()=>{if(!this.building){this.selectionUpdateTimer.stop();this.selectionUpdateTimer.start();}};
   this.tree.onNodeSelectionUpdated=()=>{if(!this.building){this.updateSummary();this.selectionUpdateTimer.stop();this.selectionUpdateTimer.start();}};
   this.tree.onMousePress=(x,y,button,buttons,modifiers)=>{
      this.selectionUpdateTimer.stop();this.rowClick={button,modifiers,previous:ABL.copy(this.rowSelectionState),checkbox:false};return false;
   };
   this.tree.onMouseRelease=()=>{this.selectionUpdateTimer.stop();this.selectionUpdateTimer.start();return false;};
   this.tree.onNodeClicked=n=>{
      if(this.building||!n?.record)return;let click=this.rowClick;this.rowClick=null;this.selectionUpdateTimer.stop();
      if(click&&click.button===MouseButton.Left&&!click.modifiers&&!click.checkbox&&click.previous.id===n.record.id&&click.previous.highlights.length===1&&click.previous.highlights[0]===n.record.id)
         this.clearObjectSelection(n.record.id);
      else{this.clearedSelectionId='';this.updateSelection();this.updateSummary();}
   };
   this.tree.onKeyRelease=()=>{if(this.tree.currentNode?.selected){this.clearedSelectionId='';this.updateSelection();this.updateSummary();}return false;};
   this.tree.onNodeActivated=n=>{if(n&&n.record){
      this.selectionUpdateTimer.stop();this.rowClick=null;this.clearedSelectionId='';this.tree.currentNode=n;n.selected=true;
      // Double-click explicitly requests this table target, even when it is
      // unchanged and the Finder is currently browsing a different object.
      this.finderPage.navigationInputKey=null;this.finderPage.resetNavigation();
      this.updateSelection();this.updateSummary();this.tabs.currentPageIndex=1;this.tabs.onPageSelected();
   }};
   this.listSelect.onItemSelected=i=>{this.listId=this.listIds[i]||'';this.refreshTree();};
   this.searchEdit.onTextUpdated=()=>this.refreshTree();
   this.selectedOnlyFilter.onCheck=()=>this.refreshTree();
   this.searchEdit.onKeyPress=key=>{if(key!==KeyCode.Return)return false;this.refreshTree();return true;};
   this.monthFilter.onItemSelected=this.statusFilter.onItemSelected=this.constellationFilter.onItemSelected=this.typeFilter.onItemSelected=this.bandFilter.onItemSelected=this.sortSelect.onItemSelected=this.secondarySortSelect.onItemSelected=this.tertiarySortSelect.onItemSelected=()=>this.refreshTree();
   this.chooseSavePath=(name)=>{let d=new SaveFileDialog;d.caption='Save observing lists';d.filters=[['Stellarium observing lists','*.sol'],['Stellarium observing-list collection','*.ol']];d.defaultExtension='sol';d.initialPath=name||'Astro_Bucket_List.sol';d.overwritePrompt=true;return this.executeDialog(d)?d.filePath:'';};
   this.save=(as=false)=>{let choosePath=as||!this.path,target=choosePath?this.chooseSavePath(this.path||'Astro_Bucket_List.sol'):this.path;if(!target)return false;
      // Save As and first saves use the native file dialog's overwrite prompt.
      // Advance the path and clean baseline only after io.write() succeeds;
      // validation or write errors leave pending edits and the current path.
      if(!choosePath&&File.exists(target)&&!this.confirm('Overwrite the existing collection?\n\n'+target+'\n\nIts previous contents will be kept in '+target+'.bak, replacing the previous backup.'))return false;
      let data=ABL.exportDocument(this.doc);this.io.write(target,data);this.path=target;this.savedSignature=ablCollectionSignature(this.doc);this.dirty=false;this.updateHeader();
      this.rememberCurrentCollection();return true;};
   this.canClose=()=>{this.changed();if(!this.dirty)return true;let answer=this.executeDialog(new MessageBox('Save changes to your observing lists?',ABL_TITLE,StdIcon.Question,StdButton.Yes,StdButton.No,StdButton.Cancel));
      if(answer===StdButton.Cancel)return false;if(answer===StdButton.No)return true;return this.safe(()=>this.save());};
   this.openFile=()=>{if(!this.canClose())return;let d=new OpenFileDialog;d.caption='Open observing lists';d.filters=[['Stellarium lists','*.sol','*.ol','*.json']];if(!this.executeDialog(d))return;
      this.openPath(d.filePath);};
   this.openPath=path=>{let next=this.io.read(path);this.doc=ABL.normalizeDocument(next);this.path=path;this.listId='';this.exportIds.clear();this.catalogConflicts.clear();this.selectedOnlyFilter.checked=false;ABL.cleanDocumentNotes(this.doc);ABL.consolidateDocumentInformation(this.doc);this.savedSignature=ablCollectionSignature(this.doc);this.dirty=false;this.refreshLists();this.rememberCurrentCollection();};
   this.importPaths=paths=>{let raws=paths.map(p=>this.io.read(p)),merged=ABL.importDocuments(this.doc,raws),selected=this.selected();this.doc=merged.doc;this.exportIds=new Set(Array.from(this.exportIds,id=>merged.idMap[id]||id));this.changed();this.refreshLists(selected?(merged.idMap[selected.id]||selected.id):undefined);return merged;};
   this.importListDocument=(source,options)=>{
      let merged=ABL.importObjectsAsList(this.doc,source,options);
      this.doc=merged.doc;this.exportIds=new Set(Array.from(this.exportIds,id=>merged.idMap[id]||id));this.listId=merged.destinationId;
      this.tabs.currentPageIndex=0;this.tabs.onPageSelected();this.clearFilters();this.changed();this.refreshLists(merged.objectIds[0]);return merged;
   };
   this.chooseImportListPath=()=>{let d=new OpenFileDialog;d.caption='Import objects from a saved list';d.multipleSelections=false;d.filters=[['Stellarium lists','*.sol','*.ol','*.json']];return this.executeDialog(d)?d.filePath:'';};
   this.importListFile=()=>{
      let path=this.chooseImportListPath();if(!path)return;
      let source=this.io.readListImport(path),dialog=new ABLListImportDialog(this,source,path);if(!this.executeDialog(dialog))return;
      let r=this.importListDocument(source,dialog.importOptions);
      this.notice('Imported '+r.importedCount+' objects into “'+r.destinationName+'”.\n'+r.addedObjects+' new objects · '+r.mergedObjects+' existing objects matched · '+r.destinationCount+' objects in the destination list.\nDuplicates share one collection entry. Current values won conflicts; missing information and distinct notes, filters and aliases were merged. Choose Save to persist the result.');
   };
   this.importFiles=()=>{let d=new OpenFileDialog;d.caption='Merge saved lists into the current collection';d.multipleSelections=true;d.filters=[['Stellarium lists','*.sol','*.ol','*.json']];if(!this.executeDialog(d))return;let r=this.importPaths(d.filePaths);this.notice('Merged saved lists into the collection.\n'+r.addedLists+' new lists · '+r.addedObjects+' new objects · '+r.mergedObjects+' matching objects reconciled · '+r.duplicatesRemoved+' duplicate entries skipped.\nCurrent values won conflicts; distinct comments, catalog information, filters and aliases were combined. Choose Save to persist the merged collection.');};
   this.exportToPath=(target,mode,selectionIds=null)=>{
      if(!['selected','checked','list','all'].includes(mode))throw Error('Select an export scope.');
      if(mode==='list'&&!this.listId)throw Error('Select a specific list first.');
      let samePath=this.path&&File.fullPath(target).replace(/\\/g,'/').toLowerCase()===File.fullPath(this.path).replace(/\\/g,'/').toLowerCase();
      if(mode!=='all'&&samePath)throw Error('Use a different filename for a partial export, so your complete collection stays intact.');
      let data=mode==='checked'||mode==='selected'?ABL.exportObjects(this.doc,mode==='checked'?Array.from(this.exportIds):(selectionIds||this.actionSelectionIds())):ABL.exportDocument(this.doc,mode==='list'?[this.listId]:null);
      this.io.write(target,data);if(mode==='all'&&samePath){this.savedSignature=ablCollectionSignature(this.doc);this.dirty=false;this.updateHeader();}return data;
   };
   this.exportSelected=()=>{let ids=this.actionSelectionIds();if(!ids.length)return false;
      let target=this.chooseSavePath('Selected_Objects.sol');if(!target)return false;
      this.exportToPath(target,'selected',ids);return true;
   };
   this.exportFiles=()=>{let d=new Dialog(this);d.windowTitle='Export Stellarium lists';let choice=new ComboBox(d),modes=[];
      if(this.exportIds.size){choice.addItem('Checked objects ('+this.exportIds.size+') — new list');modes.push('checked');}
      choice.addItem('Entire collection');modes.push('all');if(this.listId){choice.addItem('Selected list only');modes.push('list');}
      let ok=ablButton(d,'Export…',()=>d.ok()),cancel=ablButton(d,'Cancel',()=>d.cancel());let buttons=new HorizontalSizer;buttons.spacing=8;buttons.addStretch();buttons.add(ok);buttons.add(cancel);
      d.sizer=new VerticalSizer;d.sizer.margin=12;d.sizer.spacing=8;d.sizer.add(choice);d.sizer.add(buttons);if(!this.executeDialog(d))return;
      let mode=modes[choice.currentItem],target=this.chooseSavePath(mode==='checked'?'Selected_Objects.sol':'Astro_Bucket_List_Export.sol');if(!target)return;
      this.exportToPath(target,mode);
   };
   this.onClose=()=>this.canClose();
   this.cleanup=()=>{
      this.reportPage?.zoomTimer.stop();this.reportPage?.releasePreview();this.reportPlots?.clear();
      this.planningPage.dispose();this.finderPage.disposed=this.dssPage.disposed=true;
      this.finderPage.redrawTimer.stop();this.dssPage.redrawTimer.stop();this.stateRefreshTimer.stop();
      this.selectionUpdateTimer.stop();this.rowClick=null;this.imagePage.clearPreview();
      this.finderPage.clearPreview();this.finderPage.resetNavigation();this.dssPage.clearPreview();this.updateFinderActions();
      for(let path of this.chartFiles)try{if(File.exists(path))TGFileProtection.removeFile(path,"Collection or preview file");}catch(e){}
      this.chartFiles=[];this.chartCache.clear();
   };
   let initialLists=Object.keys(this.doc.observingLists);this.listId=initialLists.length===1&&!ABL.refs(this.doc).some(r=>!r.listId)?initialLists[0]:'';
   // Explicit minimums override PJSR's computed ones. Measure without that
   // override, then enforce the complete native layout instead of allowing
   // a small window to place buttons over the table. Refresh after wrapping
   // labels, empty-search notices, tab changes and section toggles as well.
   this.updatingMinimumSize=false;this.togglingSection=false;
   this.updateMinimumSize=()=>{
      if(this.updatingMinimumSize||this.togglingSection)return;
      this.updatingMinimumSize=true;
      try{
         this.setMinSize(0,0);this.ensureLayoutUpdated();
         let gutter=this.logicalPixelsToPhysical(8);
         this.setMinSize(this.smartMinWidth+gutter,this.smartMinHeight+gutter);this.ensureLayoutUpdated();
         // Native wrapped labels and the tree's scrollbar can settle after
         // the smart minimum is measured. Reserve any actual shortfall so
         // both action rows remain below the tree at the new window width.
         if(this.tabs.currentPageIndex===0)for(let pass=0;pass<3;++pass){
            let gap=this.logicalPixelsToPhysical(4),next=this.searchNotice.visible?this.searchNotice:this.addButton;
            let shortfall=Math.max(0,this.tree.position.y+this.tree.height+gap-next.position.y,
               this.addButton.position.y+this.addButton.height+gap-this.addToListButton.position.y,
               this.addToListButton.position.y+this.addToListButton.height+gap-this.objectsGroup.height);
            if(this.searchNotice.visible)shortfall=Math.max(shortfall,this.searchNotice.position.y+this.searchNotice.height+gap-this.addButton.position.y);
            if(shortfall<=0)break;
            this.setMinHeight(this.height+shortfall);this.ensureLayoutUpdated();
         }
         else if(this.tabs.currentPageIndex===1||this.tabs.currentPageIndex===2)for(let pass=0;pass<3;++pass){
            // Wrapped hints can gain a line after the adjacent groups settle.
            // Reserve the actual preview bounds as well as the smart minimum,
            // including when entering this tab from a shorter collapsed table.
            let page=this.tabs.currentPageIndex===1?this.finderPage:this.dssPage;
            let shortfall=Math.max(0,page.chart.position.y+page.chart.height+gutter-page.height,
               page.info.position.y+page.info.height+gutter-page.chart.position.y);
            if(shortfall<=0)break;
            this.setMinHeight(this.height+shortfall);this.ensureLayoutUpdated();
         }
         else if(this.tabs.currentPageIndex===3){
            // Reserve room for the two expandable controls and their shared footer.
            const page=this.planningPage;
            const needed=page.tree.position.y+page.tree.minHeight+page.graph.minHeight+
               page.message.height+2*page.sizer.spacing+page.sizer.margin;
            this.setMinHeight(Math.max(this.minHeight,this.height-page.height+needed));
            this.ensureLayoutUpdated();
         }
      }finally{this.updatingMinimumSize=false;}
   };
   ablWatchDisplay(this,()=>{
      // Only screen-space caches depend on the display. Keep the chart
      // recording, sky coordinates, measurement and zoom intact.
      this.finderPage.vectorTiles.clear();
      this.finderPage.chart.update();this.dssPage.chart.update();
      this.imagePage.labelHits=[];
      this.imagePage.map.scrollbox.viewport.update();
      this.planningPage.graph.update();
   });
   this.onResize=()=>{this.refreshDisplay();this.updateMinimumSize();};
   this.tabs.onPageSelected=()=>{
      const returning=previousPage===this.reportPage;
      const page=this.tabs.currentPageControl;
      previousPage=page;
      this.refreshDisplay();
      this.updateMinimumSize();
      this.planningPage.clockTimer.stop();
      for(let page of [this.finderPage,this.dssPage,this.planningPage])page.redrawTimer.stop();
      // Coming back from the viewer must not reselect the Table target.
      if(page===this.planningPage)page.activate(returning);
      else if(page===this.finderPage||page===this.dssPage||page===this.imagePage)page.activate();
      this.updateImageAction();this.updateFinderActions();
   };
   this.onHide=()=>{this.finderPage.redrawTimer.stop();this.dssPage.redrawTimer.stop();this.planningPage.redrawTimer.stop();this.planningPage.clockTimer.stop();};
   this.onShow=()=>this.tabs.onPageSelected();
   // Preserve the window dimensions for both sections. Recompute minimums
   // after the visibility change so the active tab receives the freed space.
   ablStableSection(this,this.detailsBar,this.details);
   ablStableSection(this,this.collectionBar,this.collectionSection);
   this.refreshLists();this.ensureLayoutUpdated();this.adjustToContents();this.updateMinimumSize();
   this.resize(Math.max(this.minWidth,this.logicalPixelsToPhysical(1560)),Math.max(this.minHeight,this.logicalPixelsToPhysical(820)));
}}

// Use XPSM 1.1 for reference faces and keep self-contained images compatible
// with the XPSM 1.0 reader on earlier builds. Delegate
// instance serialization to PixInsight, including the script's file identity.
// A normal New Instance still opens just the collection.
function ablCubeId(record){
   return 'ABL_'+(record.designation.replace(/[^A-Za-z0-9]+/g,'_').replace(/^_+|_+$/g,'').slice(0,48)||'Target');
}
function ablCubeTargetKey(record){
   return JSON.stringify([record.designation,record.ra,record.dec]);
}
function ablCubeInstance(path,record){
   const saved={};
   for(const name of ['collectionPath','targetId','targetKey'])
      if(Parameters.has(name))saved[name]=Parameters.getString(name);
   try{
      ablStoreInstance(path);
      Parameters.set('targetId',record.id);
      Parameters.set('targetKey',ablCubeTargetKey(record));
      return new Script;
   }finally{
      Parameters.clear();
      for(const [name,value] of Object.entries(saved))Parameters.set(name,value);
   }
}
function ablRestoreCubeTarget(manager,id,key){
   if(!id)return;
   // Plain Stellarium lists can acquire new internal IDs each time they
   // open. Only use an exact, unique designation and position as fallback.
   const rows=ABL.records(manager.doc);
   let target=rows.find(r=>r.id===id);
   if(!target&&key){
      const matches=rows.filter(r=>ablCubeTargetKey(r)===key);
      if(matches.length===1)target=matches[0];
   }
   if(target)manager.openExistingObject(target.id,false);
   else{
      manager.clearObjectSelection(manager.tree.currentNode?.record?.id||'');
      manager.notice('The saved target could not be identified in this collection. Select it in Table.');
   }
}

// Each image is a new, monolithic XISF snapshot. Writing through the file
// format API leaves the original window's path, pixels and history intact.
function ablCubeSnapshot(path,id,image,window=null){
   const f=new FileFormatInstance(new FileFormat('.xisf',false,true));
   try{
      if(!f.create(path,'verbosity 0 compression-codec zstd+sh'))throw Error('Cannot create the image for '+id+'.');
      const d=new ImageDescription;
      d.bitsPerSample=window?window.bitsPerSample:8;
      d.ieeefpSampleFormat=window?window.isFloatSample:false;
      if(window){
         d.embedProperties=d.embedDisplayFunction=d.embedICCProfile=d.embedRGBWS=true;
         d.imageType=window.imageType;
      }
      if(!f.setOptions(d))throw Error('Unsupported XISF image options for '+id+'.');
      f.setImageId(id);
      if(window){
         f.keywords=window.keywords;
         window.mainView.exportProperties(f);
         f.displayFunction=window.mainView.stf;
         f.rgbws=window.rgbWorkingSpace;
         const profile=window.iccProfile;
         if(profile.length)f.iccProfile=profile;
      }
      if(!f.writeImage(image)||!f.close())throw Error('Cannot finish the image for '+id+'.');
   }finally{if(f.isOpen)f.close();}
}

// Stream large masters in bounded chunks. The first pass supplies XPSM's
// required checksum. Recheck each attachment in the finished staging file.
function ablCubeStream(file,size,output=null,progress=null){
   const hash=new CryptographicHash(CryptographicHash.SHA256);
   hash.initialize();
   while(size>0){
      const count=Math.min(size,4*1024*1024),bytes=file.read(DataType.ByteArray,count);
      if(bytes.length!==count)throw Error('Incomplete file data.');
      hash.update(bytes);
      if(output)output.write(bytes);
      size-=count;
      if(progress)progress(size);
   }
   return hash.finalize().toHex();
}
function ablCubeAttachment(path){
   const file=new File;
   try{
      file.openForReading(path);
      const size=file.size;
      if(!size)throw Error('Empty XPSM attachment.');
      return {path,size,digest:ablCubeStream(file,size),offset:0};
   }finally{if(file.isOpen)file.close();}
}
function ablCubeHeader(id,unfolded,title,faces){
   const instances=[],entries=[];
   const description=text=>'<description>'+ABL.html(ablMarkdownText(text))+'</description>';
   for(const [i,face] of faces.entries()){
      const a=face.attachment;
      let attrs='index="'+(i+1)+'" id="'+face.id+'"',content=description(face.label);
      if(face.process){
         const instanceId=id+'_face'+(i+1)+'_instance';
         // Only rename the outer instance. ProcessContainer children have
         // their own identifiers and parameters.
         // Reuse the same bytes on every pass of the offset calculation.
         const xml=face.xml;
         if(!/^<instance\b[^>]*\sid="[^"]*"/.test(xml))throw Error('Cannot serialize the process on face '+(i+1)+'.');
         instances.push(xml.replace(/^(<instance\b[^>]*?\sid=")[^"]*"/,'$1'+instanceId+'"'));
         attrs+=' instance="'+instanceId+'"';
      }else if(face.reference){
         // Reference faces carry a URI and an optional thumbnail inline.
         // An image attribute would instead require an XISF attachment.
         content+=face.reference;
      }else if(a){
         attrs+=' image="'+face.id+'"';
         content+='<image location="attachment:'+a.offset+':'+a.size+'" checksum="sha256:'+a.digest+'"/>';
      }
      entries.push('<face '+attrs+'>'+content+'</face>');
   }
   return ByteArray.stringToUTF8(['<?xml version="1.0" encoding="UTF-8"?>',
      '<xpsm version="'+(faces.some(face=>face.reference)?'1.1':'1.0')+'" xmlns="http://www.pixinsight.com/xpsm">',...instances,
      '<polyhedron id="'+id+'" faces="6" xpos="160" ypos="160" workspace="Workspace01" orientation="1,0,0,0" unfolded="'+unfolded+'">',
      description(title),...entries,'</polyhedron>','</xpsm>'].join('\n')+'\n');
}
function ablCubeLayout(id,unfolded,title,faces){
   for(const face of faces)if(face.process)face.xml=face.process.toSource('XPSM 1.0').trim();
   return ablXpsmLayout(faces,()=>ablCubeHeader(id,unfolded,title,faces));
}
function ablXpsmLayout(parts,makeHeader){
   // Offsets are measured in UTF-8 bytes from the beginning of the file.
   // Their decimal lengths can change the size of the XML itself.
   for(let pass=0;pass<12;++pass){
      const header=makeHeader();
      let end=header.length,stable=true;
      for(const {attachment:a} of parts)if(a){
         const offset=Math.ceil((end+(end===header.length?1:0))/64)*64;
         if(a.offset!==offset)stable=false;
         a.offset=offset;end=offset+a.size;
      }
      if(stable)return {header,end};
   }
   throw Error('Cannot calculate XPSM attachment offsets.');
}
function ablWriteXpsmFile(path,header,end,parts,progress){
   const out=new File;
   try{
      out.createForWriting(path);out.write(header);
      for(const {attachment:a} of parts)if(a){
         if(progress)progress('Writing',a);
         if(out.position<a.offset)out.write(new ByteArray(a.offset-out.position,0));
         const source=new File;
         try{
            source.openForReading(a.path);
            if(ablCubeStream(source,a.size,out)!==a.digest)throw Error('An attachment changed during export.');
         }finally{if(source.isOpen)source.close();}
      }
      out.close();
      out.openForReading(path);
      if(out.size!==end||ablCubeStream(out,header.length)!==ablSHA256(header))throw Error('Cannot verify the XPSM header.');
      for(const {attachment:a} of parts)if(a){
         if(progress)progress('Verifying',a);
         out.position=a.offset;
         if(ablCubeStream(out,a.size)!==a.digest)throw Error('Cannot verify the XPSM attachment.');
      }
   }finally{if(out.isOpen)out.close();}
}

// Stage beside the destination to allow same-volume renames. Avoid reading
// the previous cube into memory. Keep the recovery file if rollback fails.
function ablPublishCube(path,header,end,parts,progress=null){
   ablPublishStaged(path,'PixInsight icon export',staged=>{
      ablWriteXpsmFile(staged,header,end,parts,progress);
      if(progress)progress('Finishing');
   });
}
// Both XPSM and illustrated HTML can exceed the size of a single JS string.
// The writer verifies its staging file before the first destination rename.
function ablPublishStaged(path,label,write){
   const check=p=>TGFileProtection.assertOutsideInstallation(p,label);
   path=check(path);
   const directory=File.extractDrive(path)+File.extractDirectory(path);
   const unique=prefix=>{
      const file=check(File.uniqueFileName(directory,20,prefix,'.tmp'));
      if(File.exists(file)||File.directoryExists(file))throw Error('The temporary filename is occupied.');
      return file;
   };
   const staged=unique('.tgscripts-write-');
   let recovery='';
   try{
      write(staged);
      check(path);check(staged);
      if(File.exists(path)){
         const file=unique('.tgscripts-recovery-');
         File.moveFile(file,path);recovery=file;
      }
      try{File.moveFile(path,staged);}
      catch(e){
         if(recovery){
            try{check(path);check(recovery);File.moveFile(path,recovery);}
            catch(restore){throw Error(String(e)+'\nPrevious file preserved at '+recovery);}
         }
         throw e;
      }
      if(recovery)ablRemoveCubeTemp(recovery);
   }finally{ablRemoveCubeTemp(staged);}
}
function ablRemoveCubeTemp(path){
   try{if(File.exists(path))TGFileProtection.removeFile(path,'Temporary XPSM file');}
   catch(e){console.warningln('Temporary file remains at '+path+' · '+String(e));}
}

// Make a target-centered chart independently of navigation, group views and
// image footprints. The DSS path always goes through the verified cache.
function ablCubePreviewSource(manager,record,sky,keepGoing=null){
   const object=record.object,page=manager.finderPage;
   const settings=ablPreviewSettings(object,sky,manager.previewPreferences[sky?'sky':'dss']);
   let source;
   if(sky){
      const options=Object.assign(ABL.copy(page.details),ABL.chartAppearance(settings),
         {style:settings.style,labelDensity:settings.labelDensity,contourPath:manager.contourPath,
          outlineLevel:manager.outlineLevel,inset:settings.inset,insetDegrees:settings.insetDegrees});
      // A batch can include targets the Finder tab has never displayed.
      options.labelEdits=manager.labelLayouts.get(ablNavigationIdentity(object,null,null));
      source=manager.io.skyChart(object,ABL.chartFraming(object,true).field,settings.coverage,options);
   }else source=manager.io.finder(object,ABL.dssField(object,settings.coverage),keepGoing);
   return source;
}
function ablCubePreview(manager,record,sky,keepGoing=null){
   const source=ablCubePreviewSource(manager,record,sky,keepGoing);
   const bitmap=new Bitmap(typeof source==='string'?source:source.path);
   try{
      if(bitmap.isNull)throw Error('The preview could not be decoded.');
      return bitmap.toImage(false);
   }finally{bitmap.clear();}
}
// PixInsight Libraries, Reference and Document Icons, section 17. A link
// always names the saved file. Never link a download cache or an unsaved view.
function ablCubeLinkFile(path,label){
   if(!path||!/^([A-Za-z]:)?\/(?!\/)/.test(path.replace(/\\/g,'/')))
      throw Error('Choose a local file for '+label+'.');
   const file=new FileInfo(path);
   if(!file.isFile||!file.isReadable||!file.size)throw Error('Missing, empty or unreadable '+label+': '+path);
   return {path,size:file.size,time:file.lastModified.toISOString(),url:ABL.html(File.fileURI(path))};
}
function ablCubeWindow(name){
   const window=ImageWindow.windowById(name);
   if(!window||window.isNull)throw Error('Image '+name+' is no longer open.');
   return window;
}
function ablCubeImageFile(name){
   const window=ablCubeWindow(name);
   if(window.isNew||!window.filePath||window.fileURL||window.isModified)
      throw Error('Save '+name+' locally before linking it, or clear Link file to embed the open image.');
   return ablCubeLinkFile(window.filePath,'image '+name);
}
// A clean window can still predate an external file replacement. Read
// both pixels and display function from the linked file, even if its size
// and timestamp match the old file. The publisher rechecks it before commit.
function ablCubeThumbnail(path){
   const format=new FileFormat(File.extractExtension(path),true,false);
   const file=new FileFormatInstance(format);
   try{
      const items=file.open(path,'verbosity 0');
      if(!items?.length)throw Error('Cannot read the linked image: '+path);
      if(items.length!==1)throw Error('Link a single-image file or embed the selected image: '+path);
      const stf=format.canStoreDisplayFunctions?file.displayFunction:[];
      // Read strips where supported. Some compressed files need a full decode.
      if(file.canReadIncrementally)
         return ablRenderPreview(ablReviewImage(items[0],256,file),stf,0).bitmap;
      const image=new Image;
      try{
         if(!file.readImage(image))throw Error('Cannot read the linked image: '+path);
         return ablRenderPreview(ablReviewImage(image,256),stf,0).bitmap;
      }finally{image.free();}
   }finally{if(file.isOpen)file.close();}
}
function ablCubeImageReference(source,png){
   const bitmap=ablCubeThumbnail(source.path);
   try{
      bitmap.save(png);
      return '<imageReference url="'+source.url+'"><thumbnail format="png" encoding="base64" width="'+
         bitmap.width+'" height="'+bitmap.height+'" fileTime="'+source.time+'">'+
         File.readFile(png).toBase64()+'</thumbnail></imageReference>';
   }finally{bitmap.clear();}
}
function ablValidateCubeOptions(options,record,build=CoreApplication.versionBuild){
   const {master,final}=options;
   if(typeof options.id!=='string'||!/^[A-Za-z_][A-Za-z_0-9]{0,62}$/.test(options.id))throw Error('Use up to 63 letters, digits or underscores for the cube identifier. Start with a letter or underscore.');
   if(master&&master===final)throw Error('Choose different images for the master and final faces.');
   if((options.finder||options.dss)&&!ablChartTargetPosition(record))throw Error('Set coordinates before including the Finder chart or DSS image.');
   const {linkMaster,linkFinal,reportPath}=options;
   if((linkMaster||linkFinal||reportPath)&&!ablLibraryAvailable(build))
      throw Error('Linked cube faces require PixInsight 1.9.6 build 1727 or later.');
   if((linkMaster&&!master)||(linkFinal&&!final))throw Error('Choose an image for each linked face.');
   const links={};
   if(linkMaster)links.master=ablCubeImageFile(master);
   if(linkFinal)links.final=ablCubeImageFile(final);
   if(links.master&&links.master.url===links.final?.url)throw Error('Choose different files for the linked master and final images.');
   if(reportPath){
      if(options.icon)throw Error('Choose either a process icon or a linked report for face 5.');
      if(!/\.(md|markdown|html|pdf|txt)$/i.test(reportPath))throw Error('Choose a Markdown, HTML, PDF or text report.');
      links.report=ablCubeLinkFile(reportPath,'report');
   }
   return links;
}
function ablExportCube(manager,record,options,path){
   if(File.extractExtension(path).toLowerCase()!=='.xpsm')throw Error('Choose a filename ending in .xpsm.');
   path=TGFileProtection.assertOutsideInstallation(path,'Process cube export');
   if(manager.dirty||!manager.path||!File.exists(manager.path))throw Error('Save your collection before exporting a process cube.');
   const links=ablValidateCubeOptions(options,record);
   const {id,master,final,icon}=options;
   const title=ABL.objectHeading(record.designation,record.name);
   const faces=['Target','Finder','DSS','Master','Processing','Final'].map(name=>({id:name,label:name}));
   faces[0].process=ablCubeInstance(manager.path,record);
   faces[0].label='Open '+title+' in Astro Bucket List';
   if(icon){
      const process=ProcessInstance.fromIcon(icon);
      if(!process)throw Error('This process icon is no longer available. Choose a different icon.');
      faces[4].process=process;faces[4].label=icon+' · '+process.processId();
   }
   if(links.report){
      faces[4].id='Report';
      faces[4].label='Report · '+File.extractNameAndExtension(links.report.path);
      faces[4].reference='<documentReference url="'+links.report.url+'"/>';
   }
   const temps=[];
   function temporary(ext){
      const file=TGFileProtection.assertOutsideInstallation(File.uniqueFileName(File.systemTempDirectory,20,'AstroBucketList-cube-',ext),'Temporary cube image');
      if(File.exists(file)||File.directoryExists(file))throw Error('Temporary cube image path is occupied.');
      temps.push(file);
      return file;
   }
   function attach(index,label,window=null,link=null){
      const face=faces[index];
      face.label=label;face.id=id+'_'+face.id;
      if(link){
         face.reference=ablCubeImageReference(link,temporary('.png'));
         return;
      }
      const file=temporary('.xisf');
      const image=window?window.mainView.image:ablCubePreview(manager,record,index===1);
      try{ablCubeSnapshot(file,face.id,image,window);}
      finally{if(!window)image.free();}
      face.attachment=ablCubeAttachment(file);
   }
   function attachWindow(index,name,link){
      if(name)attach(index,faces[index].label+' · '+name,ablCubeWindow(name),link);
   }
   try{
      if(options.finder)attach(1,'Finder chart · '+title);
      if(options.dss)attach(2,'DSS2 Red · '+title);
      attachWindow(3,master,links.master);attachWindow(5,final,links.final);
      const {header,end}=ablCubeLayout(id,options.unfolded,title,faces);
      // A chart download or an embedded master can take time. Recheck the
      // linked files after staging, before replacing an existing cube.
      ablPublishCube(path,header,end,faces,phase=>{
         if(phase!=='Finishing')return;
         for(const [key,source] of Object.entries(links)){
            const now=key==='report'?ablCubeLinkFile(source.path,'report'):ablCubeImageFile(options[key]);
            if(now.url!==source.url||now.time!==source.time||now.size!==source.size)
               throw Error('A linked file changed during export. Check the source and try again: '+source.path);
         }
      });
   }finally{for(const file of temps)ablRemoveCubeTemp(file);}
}

// PixInsight Libraries, Reference and Document Icons, section 17 (XPSM 1.1).
function ablLibraryAvailable(build=CoreApplication.versionBuild){return build>=1727;}
function ablLibraryId(night){return 'ABL_Night_'+night.period.date.replace(/-/g,'_');}
function ablLibraryDescription(text){return '<description>'+ABL.html(ablMarkdownText(text))+'</description>';}
function ablLibraryItem(id,type,index,content){
   const x=16+(index%4)*156,y=16+Math.floor(index/4)*96;
   return '<item id="'+id+'" type="'+type+'" xpos="'+x+'" ypos="'+y+'">'+content+'</item>';
}
function ablLibraryLocation(a){
   return ' location="attachment:'+a.offset+':'+a.size+'" checksum="sha256:'+a.digest+'"';
}

// Recalculate just one transient curve at a time. Rasterize at a fixed
// resolution, independent of the current view, monitor scale or cursor.
function ablLibraryPlot(night,result,site,schedule,current=null){
   const r=current?{...current,record:result.record}:ablPlanningTarget(night,result.record);
   if(!r.airmass)r.airmass=r.curve.altitudes.map(ablRelativeAirmass);
   const b=new Bitmap(1800,680);
   try{
      const g=new Graphics(b);
      try{
         const font=new Font;font.pixelSize=17;g.font=font;
         const scale=v=>Math.round(1.5*v);
         const plot=ablNightFrame(night,r,site,!!schedule,schedule,b,font,scale,null);
         g.fillRect(0,0,b.width,b.height,new Brush(0xff171d25));
         ablDrawNightPlot(g,night,r,plot,schedule,scale);
      }finally{g.end();}
      return b.toImage(false);
   }finally{b.clear();}
}

function ablLibraryImage(image,id,temporary){
   const file=temporary('.xisf');
   ablCubeSnapshot(file,id,image);
   const attachment=ablCubeAttachment(file),width=image.width,height=image.height,channels=image.numberOfNominalChannels;
   const ratio=Math.min(1,144/Math.max(width,height)),bitmap=image.render();
   let preview;
   try{
      preview=bitmap.scaledTo(Math.max(1,Math.round(width*ratio)),Math.max(1,Math.round(height*ratio)));
      const path=temporary('.png');
      preview.save(path);
      const thumb='<thumbnail format="png" encoding="base64" width="'+preview.width+'" height="'+preview.height+'">'+
         File.readFile(path).toBase64()+'</thumbnail>';
      const metadata=' width="'+width+'" height="'+height+'" channels="'+channels+'" colorSpace="'+
         (channels===1?'Gray':'RGB')+'" sampleFormat="UInt8" format="XISF"';
      return {id,attachment,xml:(face=false)=>'<image'+(face?' id="'+id+'"':'')+
         ablLibraryLocation(attachment)+metadata+'>'+thumb+'</image>'};
   }finally{if(preview)preview.clear();bitmap.clear();}
}

function ablReportTemp(files,ext){
   const file=TGFileProtection.assertOutsideInstallation(
      File.uniqueFileName(File.systemTempDirectory,20,'AstroBucketList-night-',ext),'Temporary observing report file');
   if(File.exists(file)||File.directoryExists(file))throw Error('Temporary report path is occupied.');
   files.push(file);return file;
}
function ablReportAttachment(temporary,text){
   const path=temporary('.md');
   File.writeTextFile(path,text);
   return ablCubeAttachment(path);
}
function ablReportPNG(path,image){
   const bitmap=image.render();
   try{bitmap.save(path);}finally{bitmap.clear();}
   // A bad image must fail the export before an older report is replaced.
   const check=new Bitmap(path);
   try{
      if(check.isNull||check.width!==image.width||check.height!==image.height)
         throw Error('Cannot verify a report image.');
   }finally{check.clear();}
}
function ablReportResource(temporary,name,image){
   const file=temporary('.png');
   ablReportPNG(file,image);
   return {name,attachment:ablCubeAttachment(file)};
}

// Only generated filenames enter the Markdown links and XPSM attributes.
// A standalone document has workspace placement. A document inside a
// library gets its placement from the enclosing item.
function ablReportDocumentXML(id,report,resources,title=''){
   const attrs=title?' id="'+id+'" xpos="160" ypos="160" workspace="Workspace01"':'';
   const file=(name,a)=>'<file path="'+name+'"'+ablLibraryLocation(a)+'/>';
   return '<document name="'+id+'.md"'+attrs+'>'+
      ablLibraryDescription(title||'Observing windows and imaging sequence')+file(id+'.md',report)+
      resources.map(r=>file(r.name,r.attachment)).join('')+'</document>';
}
// Check the cached PNG before publishing it. A relabel creates a new file.
// Unchanged bytes need no second decode, resize or render.
function ablReportFinderBytes(manager,record){
   const chart=ablCubePreviewSource(manager,record,true);
   const path=typeof chart==='string'?chart:chart.path;
   const bytes=File.readFile(path),digest=ablSHA256(bytes);
   if(chart.reportPNG?.path===path){
      if(chart.reportPNG.digest!==digest)throw Error('The cached Finder chart changed. Recreate the chart before exporting.');
   }else{
      const bitmap=new Bitmap(path);
      try{if(bitmap.isNull)throw Error('Cannot verify the Finder chart image.');}
      finally{bitmap.clear();}
      if(typeof chart!=='string')chart.reportPNG={path,digest};
   }
   return bytes;
}

// Retain a bounded set of compressed plots for preview, Markdown and XPSM.
// The clock conversion is a function, so include its actual block boundaries
// in the key. Comments and the choice of other images do not affect a plot.
function ablReportPlotBytes(manager,night,row,site,schedule){
   const record=row.record;
   const key=ablSHA256(ByteArray.stringToUTF8(JSON.stringify([
      night.period,night.preferences,site,record.id,record.designation,record.name,
      ABL.position(record.object),row.band,row.windows,row.transits,schedule,
      schedule?.blocks.map(b=>[schedule.localClock(b.start),schedule.localClock(b.end)])
   ])));
   const cache=manager?(manager.reportPlots??=new Map):new Map;
   if(cache.has(key)){
      const bytes=cache.get(key);cache.delete(key);cache.set(key,bytes);return bytes;
   }
   const page=manager?.planningPage,current=page?.night===night?page.plotResult:null;
   const image=ablLibraryPlot(night,row,site,schedule,current?.record.id===record.id?current:null);
   const temps=[];
   try{
      const file=ablReportTemp(temps,'.png');
      ablReportPNG(file,image);
      const bytes=File.readFile(file);
      cache.set(key,bytes);
      let total=Array.from(cache.values()).reduce((sum,data)=>sum+data.length,0);
      while(cache.size>16||total>16*1024*1024){
         const first=cache.keys().next().value;
         total-=cache.get(first).length;cache.delete(first);
      }
      return bytes;
   }finally{image.free();for(const path of temps)ablRemoveCubeTemp(path);}
}

// Keep the report links identical for a preview, a portable document and
// a library. Only the library needs live Image objects for its XISF copies.
function ablReportIllustrations(schedule,pictures,tick,store,native){
   const entries={};
   function add(name,caption){
      tick(caption);
      const link=store(name);
      // Width is a PixInsight extension. Keep external .md files portable.
      return '!['+caption+']('+link+')'+(native?'{width=100%}':'');
   }
   if(pictures.plot)entries.plot=add('Altitude',schedule?'Altitude and filter sequence':'Altitude plot');
   if(pictures.finder)entries.finder=add('Finder_chart','Finder chart');
   return entries;
}

// A portable field copy. The page uses native links and checkboxes, no
// scripts. CSS hides folded sections on screen only, so every target prints.
const ABL_REPORT_STYLES=`
*{box-sizing:border-box}
body{margin:0;font:15px/1.5 "Segoe UI",system-ui,sans-serif;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.sheet{--ink:#172e42;--soft:#486177;--accent:#006d71;--paper:#fff;--bg:#edf2f5;--line:#d6e0e7;
 --band:#f1f6f8;--notice:#fff5da;--warn:#884500;background:var(--bg);color:var(--ink);min-height:100vh;padding:0 20px}
.switch{position:absolute;width:1px;height:1px;opacity:0}
main{max-width:1060px;margin:auto;padding:22px 0}
nav,.heading,.bar,.sub{display:flex;align-items:center;gap:8px 20px;justify-content:space-between;flex-wrap:wrap}
nav{margin-bottom:16px}nav b,.eyebrow{letter-spacing:.14em;text-transform:uppercase;font-size:12px;color:var(--accent)}
nav b:before{content:"✦";font-size:20px;vertical-align:-1px;margin-right:8px}
label{cursor:pointer}nav label,.fold{font-size:13px;font-weight:600;padding:5px 12px;border:1px solid var(--line);border-radius:20px;background:var(--paper)}
nav label:before{content:"☾  "}a{color:var(--accent);text-underline-offset:3px}
a:focus-visible,.switch:focus-visible+.sheet nav label,.switch:focus-visible+.bar label{outline:3px solid #d59b23}
header,article,.card{background:var(--paper);border:1px solid var(--line);border-radius:12px;margin:0 0 18px;padding:22px 26px}
.heading{background:#142c42;color:white;padding:23px 26px;margin:-23px -27px 18px;border-radius:12px 12px 0 0}
.heading .eyebrow{color:#8eddd5}.heading small{color:#d1dfed}.heading .site{text-align:right;max-width:55%}
.site strong{font-size:18px}.site small,td small{display:block}
h1,h2,h3,p,dl,figure{margin:0}h1{font-size:clamp(23px,3vw,32px);line-height:1.3}
h2{font-size:21px;line-height:1.35}h3{font-size:16px;margin:18px 0 8px}p{margin-top:8px}
small,.meta,footer,figcaption,.sub{color:var(--soft);font-size:13px}
dl,.tasks{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 24px}
dt{color:var(--soft);font-size:13px}dd{margin:1px 0 0;font-weight:600}
.tasks{font-size:14px;gap:6px 24px}.tasks label{display:flex;gap:6px;align-items:baseline}
input{accent-color:var(--accent)}input:checked+span{text-decoration:line-through;color:var(--soft)}
.scroll{overflow-x:auto;margin-top:12px}table{width:100%;border-collapse:collapse;font-size:14px;text-align:left}
th,td{padding:9px 10px;border-bottom:1px solid var(--line);vertical-align:top}
th{background:var(--band);font-size:13px;color:var(--soft);font-weight:600}
td:first-child a{font-weight:600}.index td:first-child{width:32%}.index td:nth-child(4){min-width:170px}
article{scroll-margin:12px}article:target{border-color:var(--accent)}
.bar h2{flex:1;min-width:150px}.bar a,.fold{white-space:nowrap;font-size:13px}
.rank{color:var(--accent);font-weight:600;margin-right:9px}
.fold:before{content:"−  Hide details"}.sub{justify-content:flex-start;margin:5px 0 14px}
.info{border-block:1px solid var(--line);padding:14px 0;gap:9px 22px}.info dd{font-weight:400}
.notes{white-space:pre-wrap;padding-left:13px;border-left:3px solid var(--line)}
.alert{padding:10px 14px;background:var(--band);border-left:4px solid var(--accent)}
.alert b{margin-right:5px}.WARNING,.IMPORTANT,.warn{background:var(--notice);color:var(--warn);border-color:var(--warn)}
figure{margin:16px auto}figure img{display:block;width:100%;height:auto;border-radius:5px}
figcaption{margin-bottom:6px}.finder{max-width:860px}
.order{margin:14px 0 6px}.chip{padding:2px 6px;border-radius:4px;background:var(--band);font-weight:600}
.R,.H{background:#ffe0e4;color:#8f2337}.B{background:#dfeaff;color:#244b92}.G{background:#d7f0e2;color:#17633f}
.S{background:#ffefd6;color:#805000}.O{background:#d7f3f6;color:#126675}
footer{margin-top:12px;break-before:avoid}summary{cursor:pointer}
@media screen{
 .switch:checked+.sheet{color-scheme:dark;--ink:#e0e7ec;--soft:#a2b3c2;--accent:#7ed4ca;--paper:#15232f;--bg:#09121b;
  --line:#324655;--band:#203241;--notice:#382e23;--warn:#ffcc88}
 .switch:checked+.sheet nav label:before{content:"☀  "}.switch:checked+.sheet nav label{color:var(--accent)}
 nav .light,.switch:checked+.sheet nav .dark{display:none}.switch:checked+.sheet nav .light{display:inline}
 .switch:checked~.body{display:none}.switch:checked+.bar .fold:before{content:"+  Show details"}
 .switch:checked+.sheet img{opacity:.82}
 .scroll table{min-width:570px;overflow-wrap:normal}.scroll td:first-child,.scroll .note{overflow-wrap:anywhere}
}
@media screen and (max-width:720px){
 .sheet{padding:0 9px}main{padding-top:12px}header,.card,article{padding:15px}
 .heading{padding:16px;margin:-16px -16px 14px}.heading .site{text-align:left;max-width:100%}
 dl,.tasks{grid-template-columns:1fr;gap:8px}.bar{gap:9px}.bar h2{flex-basis:100%}
 th,td{padding:7px}.scroll{font-size:13px}.index td:first-child{min-width:150px}
}
@media print{
 @page{margin:13mm}
 .sheet{background:white;padding:0;color:black}body{font-size:10pt}main{padding:0}
 nav label,.fold,.bar a,.switch{display:none}header,.card,article{padding:0;border:none}
 .heading{margin:0 0 10px;padding:0;background:white;color:black}.heading small,.heading .eyebrow{color:#33485e}
 article{break-before:page}.scroll{overflow:visible}table{table-layout:auto;font-size:9pt}th,td{font-size:9pt;padding:4px}
 tr,figure,.alert,.info{break-inside:avoid}h2,h3,figcaption{break-after:avoid}
 figure img{max-height:210mm;object-fit:contain}a{color:inherit;text-decoration:none}
}
`;

function ablHTMLFacts(fields,style=''){
   return '<dl class="'+style+'">'+fields.filter(([,v])=>v!==null&&v!==undefined&&v!=='').map(([label,v])=>
      '<div><dt>'+ABL.html(label)+'</dt><dd>'+ABL.html(v)+'</dd></div>').join('')+'</dl>';
}

function ablHTMLStart(write,night,rows,scope,context){
   const {period,p,site,from,to,imaging,duration,range,heading,moon}=context;
   const esc=ABL.html;
   const dates=period.date+' – '+ablPlanningDateTime(period.end,period).slice(0,10);
   const coords=Math.abs(p.latitude).toFixed(5)+'° '+(p.latitude<0?'S':'N')+', '+
      Math.abs(p.longitude).toFixed(5)+'° '+(p.longitude<0?'W':'E')+' · '+p.height+' m';
   const limits=[
      ['Darkness (Sun ≤ '+p.sunAltitude+'°)',night.darkIntervals.map(range).join(' · ')||'None'],
      ['Minimum altitude',p.minAltitude+'° · Custom horizon '+(p.horizonEnabled?p.horizonSource||'enabled':'off')],
      ['Minimum usable time',ablMinimumTimeText(night.minimumUsableMinutes??ABL_DEFAULT_USABLE_MINUTES)],
      ['Meridian flip and operations',(site.flipEnabled?site.flipDurationMinutes+' min at upper transit':'Flip off')+
         ' · '+imaging.overhead+'% operations'],
      ['Moon separation when up',moon]
   ];
   if(from||to)limits.push(['Requested imaging time (local)',(from||'Auto')+' – '+(to||'Auto')]);
   write('<!doctype html>\n<html lang="en"><head><meta charset="utf-8">'+
      '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'">'+
      '<meta name="viewport" content="width=device-width, initial-scale=1">'+
      '<title>Observing report · '+esc(period.date)+' · '+esc(p.siteName)+'</title><style>'+ABL_REPORT_STYLES+'</style></head>\n'+
      '<body><input class="switch" id="dark" type="checkbox"><div class="sheet"><main>'+
      '<nav><b>Astro Bucket List</b><label for="dark"><span class="dark">Dark mode</span><span class="light">Light mode</span></label></nav>'+
      '<header><div class="heading"><div><div class="eyebrow">Observing report</div><h1>'+esc(dates)+'</h1>'+
      '<small>'+esc(ablPlanningTimeContext(period))+'</small></div><div class="site"><strong>'+esc(p.siteName)+
      '</strong><small>'+esc(coords)+'</small></div></div>'+ablHTMLFacts(limits)+
      '<h3>Night checklist</h3><div class="tasks">'+ABL_NIGHT_CHECKLIST.map(task=>
         '<label><input type="checkbox"><span>'+esc(task)+'</span></label>').join('')+'</div></header>\n'+
      '<section class="card" id="index"><div class="bar"><h2>Ranked targets · '+rows.length+'</h2><span class="meta">'+esc(scope)+'</span></div>'+
      '<p class="meta">'+(rows.length>1?'Each target is an independent plan for the same night. ':'')+
      'Times are approximate and local to the site. Durations use h:mm:ss.</p>'+
      '<div class="scroll"><table class="index"><thead><tr><th>Object</th><th>Band</th><th>Usable</th>'+
      '<th>Best window (local)</th><th>Status</th></tr></thead><tbody>');
   for(const [i,r] of rows.entries())write('<tr><td><a href="#target-'+(i+1)+'">'+esc(heading(r))+'</a></td><td>'+
      esc(ABL.BAND_LABELS[r.band])+'</td><td>'+(r.missing?'—':duration(r.usable))+'</td><td>'+
      (r.best?esc(range(r.best)):'—')+'</td><td>'+esc(r.status)+'</td></tr>\n');
   // Keep the attribution with the index instead of printing it on a
   // separate page when the final Finder chart fills its page.
   const simbad=rows.some(r=>{
      const m=r.record.object[ABL.EXT];
      return m?.catalogProvider==='simbad'||/SIMBAD/i.test(m?.catalogSource||'');
   });
   write('</tbody></table></div><footer>Generated by Astro Bucket List '+ABL_VERSION+' for PixInsight. Checkmarks are temporary.'+
      (simbad?' This report uses data from SIMBAD, operated at CDS, Strasbourg, France.':'')+
      '</footer></section>\n');
}

function ablHTMLTarget(write,r,number,context){
   const {period,duration,range,heading}=context,rec=r.record,esc=ABL.html;
   const m=rec.object[ABL.EXT]||{},pos=ABL.position(rec.object);
   const fields=[
      ['J2000',r.missing?null:'RA '+ABL.formatRA(pos.ra)+' · Dec '+ABL.formatDec(pos.dec)],
      ['Apparent size',[rec.size?rec.sizeText:'',Number.isFinite(rec.positionAngleDeg)?'PA '+rec.positionAngleDeg+'°':''].filter(Boolean).join(' · ')],
      ['Suggested filters',rec.filters],
      ['Catalog',[m.catalogMainId,m.catalogSource].filter(Boolean).join(' · ')],
      ['Moon',ablTargetMoonLimitText(r)+(Number.isFinite(r.moonMinimum)?' · Closest separation '+r.moonMinimum.toFixed(1)+'°':'')]
   ];
   if(!r.missing){
      if(r.peak)fields.push(['Peak in darkness',r.peak.value.toFixed(1)+'° at '+ablPlanningDateTime(r.peak.time,period)]);
      fields.push(['Visibility','Above minimum '+duration(r.above)+' · Clear horizon '+duration(r.clear)+' · Dark time '+duration(r.dark)],
         ['Usable windows',r.windows.map(range).join(' · ')||'None']);
   }
   write('<article id="target-'+number+'"><input class="switch" type="checkbox" id="fold-'+number+
      '" aria-label="Collapse target '+number+'"><div class="bar"><h2><span class="rank">'+number+'</span>'+esc(heading(r))+
      '</h2><a href="#index">Target index ↑</a><label class="fold" for="fold-'+number+'"></label></div>'+
      '<p class="sub">'+[rec.objectType,rec.constellation,rec.imaged?'Imaged '+(rec.imagedOn||''):'Not imaged',r.status,
         r.missing?'':duration(r.usable)+' usable'].filter(Boolean).map(esc).join(' · ')+'</p>'+
      '<div class="body">'+ablHTMLFacts(fields,'info'));
   for(const [label,text] of [['Catalog information',rec.catalogSummary===rec.objectType?'':rec.catalogSummary],['Comments',rec.comments]])
      if(text?.trim())write('<h3>'+label+'</h3><p class="notes">'+esc(text.trim())+'</p>');
}

function ablHTMLSequence(write,sequence,period,plot){
   const {run,session,mode,alerts}=sequence,esc=ABL.html;
   if(run){
      const {plan,reserved,flipTime,budget}=run;
      const narrow=mode.startsWith('H')?' (H = Hα, '+(mode.includes('S')?'S = S II, ':'')+'O = O III)':'';
      write('<h3>Imaging sequence · '+esc(mode+narrow)+'</h3>'+ablHTMLFacts([
         ['Planned integration',ablSequenceDuration(plan.seconds)],
         ['Operation time',ablOverheadMinutes(reserved)+(flipTime?' including '+ablOverheadMinutes(flipTime)+' for the flip':'')],
         [session.custom?'Usable in range':'Usable',ablSequenceDuration(session.usable/1000)],
         ['Exposure budget',ablSequenceDuration(budget/1000)]
      ]));
      if(session.custom){
         const stamp=t=>ablSequenceLocal(t,period).join(' ');
         write('<p>Imaging windows · '+esc(session.windows.map(([a,b])=>stamp(a)+' – '+stamp(b)).join(' · '))+'</p>');
      }
      if(plan.adjusted)write('<p>Filter ratios adjusted for available darkness.</p>');
      if(plan.reordered)write('<p>Twilight priority applied. Rounds are grouped by integration time.</p>');
   }
   for(const [kind,text,title] of alerts)write('<p class="alert '+kind+'"><b>'+esc(title||kind)+'</b>'+esc(text)+'</p>');
   plot(run?ablPlotSchedule(run):null);
   if(!run)return;
   const {ordered,plan,finish,localClock,pauses,waits}=run;
   if(plan.seconds){
      write('<h3>Exposure checklist</h3><div class="scroll"><table><thead><tr><th>Done</th><th>Filter</th>'+
         '<th>Exposure (s)</th><th>Frames/round</th><th>Total frames</th><th>Integration</th><th>Rounds</th></tr></thead><tbody>');
      for(const [i,f] of ordered.entries()){
         const total=plan.totals[i],name=esc(f.name);
         write('<tr><td>'+(total?'<input type="checkbox" aria-label="Completed '+name+'">':'—')+
            '</td><td><b class="chip '+name+'">'+name+'</b></td><td>'+esc(f.seconds)+'</td><td>'+esc(f.frames)+
            '</td><td>'+total+'</td><td>'+ablSequenceDuration(total*f.seconds)+'</td><td>'+ablFilterRounds(total,f.frames)+'</td></tr>');
      }
      write('</tbody></table></div>'+ablSessionSequenceHTML(plan.blocks,ordered));
   }
   // The live sequence panel already handles gaps, waits and dates across midnight.
   if(plan.seconds||pauses.length)write('<h3>Round times · local</h3><div class="scroll">'+
      ablRoundTableHTML(plan,ordered,period,finish,localClock,pauses,waits)+'</div>');
}

// Stream one inline PNG at a time. Never include a temporary path, collection
// filename, network resource or user-supplied markup in a report link.
function ablWritePlanHTML(write,night,rows,scope,context,options,update){
   const images=options.pictures??ABL_REPORT_IMAGES[0];
   ablHTMLStart(write,night,rows,scope,context);
   for(const [i,row] of rows.entries()){
      const tick=phase=>update((i+1)+' / '+rows.length+' · '+row.record.designation+' · '+phase,.9*i/rows.length);
      tick('Preparing target');
      ablHTMLTarget(write,row,i+1,context);
      const figure=(caption,kind,bytes)=>{
         write('<figure class="'+kind+'"><figcaption>'+caption+'</figcaption><img loading="lazy" alt="'+caption+'" src="data:image/png;base64,');
         write(bytes.toBase64());
         write('"></figure>\n');
      };
      ablHTMLSequence(write,ablReportSequence(night,row,context),context.period,schedule=>{
         if(!row.missing&&images.plot){
            tick('Altitude plot');
            figure(schedule?'Altitude and filter sequence':'Altitude plot','plot',
               ablReportPlotBytes(options.manager,night,row,context.site,schedule));
         }
      });
      if(!row.missing&&images.finder){
         tick('Finder chart');
         figure('Finder chart','finder',ablReportFinderBytes(options.manager,row.record));
      }
      write('</div></article>\n');
   }
   write('</main></div></body></html>\n');
}

function ablExportPlanHTML(night,rows,path,scope,options){
   const context=ablReportContext(night,options);
   const update=(label,fraction)=>{
      if((options.progress&&!options.progress(label,fraction))||console.abortRequested)throw Error('Cancelled.');
   };
   ablPublishStaged(path,'HTML observing report',staged=>{
      const file=new File,hash=new CryptographicHash(CryptographicHash.SHA256);
      let size=0;
      try{
         file.createForWriting(staged);hash.initialize();
         const write=text=>{
            const bytes=ByteArray.stringToUTF8(text);
            file.write(bytes);hash.update(bytes);size+=bytes.length;
         };
         ablWritePlanHTML(write,night,rows,scope,context,options,update);
         file.close();
         update('Verifying HTML report…',.9);
         file.openForReading(staged);
         if(file.size!==size||ablCubeStream(file,size,null,left=>update('Verifying HTML report…',1-.1*left/size))!==hash.finalize().toHex())
            throw Error('Cannot verify the HTML observing report.');
      }finally{if(file.isOpen)file.close();}
      update('Finishing HTML report…',1);
   });
}

function ablExportReport(night,rows,path,scope,options,native){
   if(native&&!ablLibraryAvailable())throw Error('Document icons require PixInsight 1.9.6 build 1727 or later.');
   const pictures=options.pictures??ABL_REPORT_IMAGES[0];
   const temps=[],resources=[],created=[];
   const temporary=ext=>ablReportTemp(temps,ext);
   const update=(label,fraction)=>{
      if((options.progress&&!options.progress(label,fraction))||console.abortRequested)throw Error('Cancelled.');
   };
   let folder='',directory='',published=false;
   // Create a fresh sibling directory only if an actual chart is produced.
   // Replacing a report must never overwrite files used by the old report.
   const savePNG=(name,bytes)=>{
      if(!directory){
         const token=ABL.uuid().slice(1,13);
         folder='ABL-images-'+token;
         const dir=TGFileProtection.assertOutsideInstallation(path.slice(0,path.lastIndexOf('/')+1)+folder,'Report images');
         if(File.exists(dir)||File.directoryExists(dir))throw Error('Report image folder is occupied.');
         File.createDirectory(dir);
         directory=dir;
      }
      const file=TGFileProtection.assertOutsideInstallation(directory+'/'+name,'Report image');
      if(File.exists(file)||File.directoryExists(file))throw Error('Report image path is occupied.');
      created.push(file);
      TGFileProtection.writeFile(file,bytes,'Report image');
      return folder+'/'+name;
   };
   const illustrate=(row,index,schedule)=>{
      const tick=label=>update((index+1)+' / '+rows.length+' · '+row.record.designation+' · '+label,.85*index/rows.length);
      return ablReportIllustrations(schedule,pictures,tick,kind=>{
         // Ask the Finder cache for the current target's complete settings
         // and label layout. Reuse its PNG without rasterizing a second time.
         const bytes=kind==='Altitude'?
            ablReportPlotBytes(options.manager,night,row,options.site??night.preferences,schedule):
            ablReportFinderBytes(options.manager,row.record);
         const name='target-'+(index+1)+'-'+kind+'.png';
         if(!native&&!options.previewFiles)return savePNG(name,bytes);
         const file=ablReportTemp(options.previewFiles??temps,'.png');
         TGFileProtection.writeFile(file,bytes,'Temporary report image');
         if(options.previewFiles)return File.extractName(file)+'.png';
         resources.push({name,attachment:ablCubeAttachment(file)});
         return name;
      },native||!!options.previewFiles);
   };
   try{
      const text=ablPlanningMarkdown(night,rows,scope,{...options,illustrate});
      update(options.previewFiles?'Preparing preview…':'Writing report…',.85);
      if(native){
         const id='ABL_Report_'+night.period.date.replace(/-/g,'_');
         const title='Observing report · '+night.period.date+' · '+night.preferences.siteName+' · '+scope;
         const report=ablReportAttachment(temporary,text),parts=[{attachment:report},...resources];
         const {header,end}=ablXpsmLayout(parts,()=>ByteArray.stringToUTF8([
            '<?xml version="1.0" encoding="UTF-8"?>','<xpsm version="1.1" xmlns="http://www.pixinsight.com/xpsm">',
            ablReportDocumentXML(id,report,resources,title),'</xpsm>'].join('\n')+'\n'));
         let done=0;
         ablPublishCube(path,header,end,parts,phase=>update(phase+' document…',.85+.15*done++/(2*parts.length)));
      }else{
         TGFileProtection.writeTextFile(path,text,'Observing plan export');
         if(folder)options.report='Keep the '+folder+' folder beside this file.';
      }
      published=true;
   }finally{
      for(const path of temps)ablRemoveCubeTemp(path);
      if(!published&&directory){
         for(const path of created)ablRemoveCubeTemp(path);
         try{TGFileProtection.removeDirectory(directory,'Incomplete report image folder');}
         catch(e){console.warningln('Report image folder remains at '+directory+' · '+String(e));}
      }
   }
}

// Keep the active plan fixed while the user can stop a batch between
// renderings, during staging, or before the final replacement.
class ABLReportProgress extends Dialog { constructor(manager,count,write,preview=false){
   super(manager);
   this.windowTitle=preview?'Preview observing report':'Export observing report';this.autoDefaultButton=false;
   this.sizer=new VerticalSizer;this.sizer.margin=12;this.sizer.spacing=8;
   const label=new Label(this);label.useRichText=false;label.text='Preparing '+count+' targets…';
   label.setFixedWidth(this.logicalPixelsToPhysical(460));this.sizer.add(label);
   const meter=new Control(this);meter.setFixedHeight(this.logicalPixelsToPhysical(8));
   let fraction=0,stopped=false,running=false;
   meter.onPaint=()=>{
      const g=new Graphics(meter);
      try{
         g.fillRect(meter.boundsRect,new Brush(0xffc2c8ce));
         if(fraction>0)g.fillRect(0,0,Math.round(meter.width*fraction),meter.height,new Brush(0xff227bb7));
      }finally{g.end();}
   };
   this.sizer.add(meter);
   const stop=()=>{stopped=true;this.stopButton.enabled=false;label.text='Stopping…';};
   this.stopButton=ablButton(this,'Stop',stop);
   const row=new HorizontalSizer;row.addStretch();row.add(this.stopButton);this.sizer.add(row);
   this.updateProgress=(text,value)=>{
      label.text=text;fraction=value;meter.update();CoreApplication.processEvents();
      return !stopped;
   };
   // Allow the native modal loop to start after layout changes. A show
   // event or timer tick during processEvents must never repeat the write.
   // If the dialog is still visible after completion, retry only the close.
   this.timer=new Timer(.1,true,this);
   let finished=false,success=false;
   this.timer.onTimeout=()=>{
      if(running)return;
      if(!finished&&!stopped){
         running=true;
         try{ablBusy(null,preview?'Preparing report preview…':'Exporting observing report…',write,false);success=true;}
         catch(e){if(!stopped&&!console.abortRequested)this.failure=e;}
         finally{running=false;}
      }
      finished=true;
      if(success)this.ok();else this.cancel();
   };
   this.onClose=()=>{if(!running)return true;stop();return false;};
   this.onShow=()=>this.timer.start();
   this.onHide=()=>{this.timer.stop();if(running)stop();};
   this.adjustToContents();this.setFixedSize();
}}

// Within a library, instances belong to their item or face. Images on
// multiple faces and in the tree point at a single verified attachment.
function ablLibraryTargetXML(target,index){
   const {id,description,report,resources,shortcut,images}=target;
   const items=[];
   const add=(name,type,xml)=>items.push(ablLibraryItem(name,type,items.length,xml));
   if(shortcut)add('Open_target','process',shortcut);
   add('Observing_report','document',ablReportDocumentXML(id,report,resources));
   for(const [name,image] of images)add(name,'image',image.xml());
   if(shortcut){
      const faces=['Open_target','Finder_chart','DSS2_Red','Altitude','Processing','Final'].map((name,i)=>{
         const image=images.get(name);
         const content=i===0?shortcut:image?image.xml(true):'';
         return '<face index="'+(i+1)+'" id="'+name+'">'+content+'</face>';
      });
      add('Process_cube','polyhedron','<polyhedron faces="6" orientation="1,0,0,0" unfolded="false">'+
         faces.join('')+'</polyhedron>');
   }
   return ablLibraryItem(id,'library',index,'<library>'+description+items.join('')+'</library>');
}
function ablLibraryHeader(night,scope,targets){
   const title='Observing night '+night.period.date+' · '+night.preferences.siteName+' · '+scope+' · '+targets.length+
      (targets.length===1?' target':' targets · Independent plans for the same night');
   return ByteArray.stringToUTF8(['<?xml version="1.0" encoding="UTF-8"?>',
      '<xpsm version="1.1" xmlns="http://www.pixinsight.com/xpsm">',
      '<library id="'+ablLibraryId(night)+'" xpos="160" ypos="160" workspace="Workspace01" treeView="true" bullet="star-blue">',
      ablLibraryDescription(title),...targets.map(ablLibraryTargetXML),'</library>','</xpsm>'].join('\n')+'\n');
}

function ablExportNightLibrary(manager,night,rows,scope,reportOptions,options,path,progress=()=>true){
   if(!ablLibraryAvailable())throw Error('Library export requires PixInsight 1.9.6 build 1727 or later.');
   if(!night||!rows.length)throw Error('Finish planning and choose at least one target.');
   if(File.extractExtension(path).toLowerCase()!=='.xpsm')throw Error('Choose a filename ending in .xpsm.');
   path=TGFileProtection.assertOutsideInstallation(path,'Observing library export');
   if(options.link&&(manager.dirty||!manager.path||!File.exists(manager.path)))
      throw Error('Save your collection before including target shortcuts.');
   const targets=[],parts=[],temps=[];
   const temporary=ext=>ablReportTemp(temps,ext);
   const update=(label,fraction)=>{
      if(!progress(label,fraction)||console.abortRequested)throw Error('Cancelled.');
   };
   // Keep only the XML metadata and small thumbnails in memory between
   // targets. The shared writer streams each report and XISF into staging.
   try{
      for(const [i,result] of rows.entries()){
         const r=result.record,heading=ABL.objectHeading(r.designation,r.name);
         const tick=phase=>update((i+1)+' / '+rows.length+' · '+r.designation+' · '+phase,.8*i/rows.length);
         tick('Observing report');
         // A rank prefix preserves the table order in a sorted tree view and
         // distinguishes designations that collapse to the same identifier.
         const id='T'+String(i+1).padStart(String(rows.length).length,'0')+'_'+ablCubeId(r).slice(4);
         const description=ablLibraryDescription(heading+' · '+result.status+
            (result.best?' · '+ablPlanningRange(result.best,night.period,true):''));
         const images=new Map,resources=[];
         // The document viewer reads PNG resources. Keep the corresponding
         // editable XISF images in the tree, reusing the same rendering.
         const illustrate=(row,index,schedule)=>ablReportIllustrations(schedule,options,tick,name=>{
            const image=name==='Altitude'?ablLibraryPlot(night,row,reportOptions.site??night.preferences,schedule):
               ablCubePreview(manager,row.record,true);
            try{
               const resource=ablReportResource(temporary,name+'.png',image);
               resources.push(resource);
               images.set(name,ablLibraryImage(image,id+'_'+name,temporary));
               return resource.name;
            }finally{image.free();}
         },true);
         const text=ablPlanningMarkdown(night,[result],scope,{...reportOptions,illustrate});
         const report=ablReportAttachment(temporary,text);
         parts.push({attachment:report},...resources);
         let shortcut='';
         if(options.link){
            const xml=ablCubeInstance(manager.path,r).toSource('XPSM 1.0').trim();
            if(!/^<instance\b[^>]*\bclass="Script"/.test(xml))throw Error('Cannot serialize the target shortcut.');
            shortcut=xml.replace(/^(<instance\b[^>]*?)\s+id="[^"]*"/,'$1');
         }
         if(options.dss&&!result.missing){
            tick('DSS2 Red');
            const image=ablCubePreview(manager,r,false,()=>progress(
               (i+1)+' / '+rows.length+' · '+r.designation+' · DSS2 Red',.8*i/rows.length));
            try{images.set('DSS2_Red',ablLibraryImage(image,id+'_DSS2_Red',temporary));}
            finally{image.free();}
         }
         for(const image of images.values())parts.push(image);
         targets.push({id,description,report,resources,shortcut,images});
      }
      update('Preparing library',.8);
      const {header,end}=ablXpsmLayout(parts,()=>ablLibraryHeader(night,scope,targets));
      let done=0;
      ablPublishCube(path,header,end,parts,phase=>update(phase+' library…',.8+.2*done++/(2*parts.length)));
   }finally{for(const file of temps)ablRemoveCubeTemp(file);}
}

class ABLNightLibraryDialog extends Dialog { constructor(manager,night,rows,scope,currentRows,reportOptions){
   super(manager);
   this.windowTitle='Export observing library';this.autoDefaultButton=false;
   const px=n=>this.logicalPixelsToPhysical(n);
   this.sizer=new VerticalSizer;this.sizer.margin=12;this.sizer.spacing=9;
   const count=rows.length,located=rows.filter(r=>!r.missing).length;
   const label=(parent,text)=>{
      const l=new Label(parent);l.useRichText=false;l.wordWrapping=true;l.setFixedWidth(px(490));
      l.text=text;parent.sizer.add(l);return l;
   };
   label(this,night.period.date+' · '+night.preferences.siteName+' · '+scope+' · '+count+(count===1?' target':' targets'));
   const group=ablGroup(this,'One library per target');this.sizer.add(group);
   label(group,'Each target includes a Markdown report with its observing windows, status and imaging sequence when available.');
   const option=(text,checked,enabled=true)=>{
      const c=new CheckBox(group);c.text=text;c.enabled=enabled;c.checked=enabled&&checked;group.sizer.add(c);return c;
   };
   this.plot=option('Altitude graph with planned filter exposures',true,located>0);
   this.finder=option('Finder chart',true,located>0);
   this.dss=option('DSS2 Red survey image',false,located>0);
   this.dss.toolTip='For uncached images, send target coordinates and field size to archive.stsci.edu over HTTPS.';
   this.link=option('Target shortcut and process cube',true);
   this.link.toolTip='Reopen the target using the saved script and collection paths. Clear to omit these paths.';
   if(located<count)label(group,'Targets without coordinates will have no graph, chart or survey image.');
   const hint=label(this,'');
   const warn=()=>{
      hint.text='Reports include site coordinates and comments.'+(this.link.checked?' Shortcuts store script and collection paths.':'')+
         (this.dss.checked?' DSS sends coordinates and field size to archive.stsci.edu for up to '+located+' targets.':' No network requests.')+
         (count>10&&(this.finder.checked||this.dss.checked)?' Including images for many targets can take several minutes.':'');
   };
   this.dss.onCheck=this.link.onCheck=this.finder.onCheck=warn;warn();
   hint.setFixedHeight(this.font.height*4);
   this.activity=label(this,'Ready to export a PixInsight library (.xpsm).');
   this.activity.setFixedHeight(this.font.height*2);
   this.meter=new Control(this);this.meter.setFixedHeight(px(8));this.fraction=0;
   this.meter.onPaint=()=>{
      const g=new Graphics(this.meter);
      try{
         g.fillRect(this.meter.boundsRect,new Brush(0xffc2c8ce));
         if(this.fraction>0)g.fillRect(0,0,Math.round(this.meter.width*this.fraction),this.meter.height,new Brush(0xff227bb7));
      }finally{g.end();}
   };
   this.sizer.add(this.meter);
   this.values=()=>({link:this.link.checked,plot:this.plot.checked,finder:this.finder.checked,dss:this.dss.checked});
   this.progress=(label,fraction)=>{
      this.activity.text=label;this.fraction=fraction;this.meter.update();CoreApplication.processEvents();
      return !this.stopped;
   };
   this.stop=()=>{this.stopped=true;this.cancelButton.enabled=false;this.activity.text='Stopping…';};
   this.onClose=()=>{if(!this.running)return true;this.stop();return false;};
   this.onHide=()=>{if(this.running)this.stopped=true;};
   this.choosePath=()=>{
      const file=new SaveFileDialog;file.caption='Export observing library';
      file.filters=[['PixInsight process icons','*.xpsm']];file.defaultExtension='xpsm';
      file.initialPath=ablLibraryId(night)+'.xpsm';file.overwritePrompt=true;
      return manager.executeDialog(file)?file.filePath:'';
   };
   this.run=()=>{
      if(this.running)return;
      const options=this.values();
      if(options.link&&(!manager.path||manager.dirty||!File.exists(manager.path))){
         if(!manager.confirm('The shortcuts reopen targets from the saved collection. Save the collection now?')||!manager.save())return;
      }
      const path=this.choosePath();if(!path)return;
      const results=currentRows(),report=reportOptions();
      ablSessionRange(night.period,report.from,report.to);
      this.running=true;this.stopped=false;this.exportButton.enabled=group.enabled=false;this.cancelButton.text='Stop';
      try{
         ablBusy(null,'Exporting observing library…',()=>ablExportNightLibrary(manager,night,results,scope,report,options,path,this.progress),false);
      }catch(e){
         const cancelled=this.stopped||console.abortRequested;
         this.progress(cancelled?'Export stopped. No library was saved.':'Export failed during '+this.activity.text,0);
         if(cancelled)return;
         throw e;
      }finally{
         this.running=false;this.exportButton.enabled=group.enabled=this.cancelButton.enabled=true;this.cancelButton.text='Cancel';
      }
      this.output=path;this.ok();
   };
   this.exportButton=ablButton(this,'Export…',()=>manager.safe(()=>this.run()));
   this.cancelButton=ablButton(this,'Cancel',()=>this.running?this.stop():this.cancel());
   const buttons=new HorizontalSizer;buttons.spacing=6;buttons.addStretch();buttons.add(this.exportButton);buttons.add(this.cancelButton);
   this.sizer.add(buttons);this.adjustToContents();this.setFixedSize();
}}

class ABLCubeDialog extends Dialog { constructor(manager,record){
   super(manager);
   this.windowTitle='Export process cube';
   this.sizer=new VerticalSizer;this.sizer.margin=12;this.sizer.spacing=8;
   const title=new Label(this);title.useRichText=true;title.wordWrapping=true;
   title.text='<b>'+ABL.html(ABL.objectHeading(record.designation,record.name))+'</b> · PixInsight process icons (.xpsm)';
   this.sizer.add(title);
   this.nameEdit=new Edit(this);this.nameEdit.text=ablCubeId(record);
   this.nameEdit.toolTip='Workspace identifier. Use letters, digits and underscores.';
   this.sizer.add(ablRow(this,'Cube identifier',this.nameEdit));
   const group=ablGroup(this,'Cube faces');
   const row=(name,control)=>{group.sizer.add(ablRow(group,name,control));return control;};
   const target=row('1   Astro Bucket List',new Label(group));
   target.text='Reopen this target in the saved collection';
   target.toolTip=manager.path;
   const hasPosition=ablChartTargetPosition(record);
   this.finder=row('2   Finder chart',new CheckBox(group));
   this.finder.text='Include a target-centered chart';this.finder.checked=this.finder.enabled=hasPosition;
   this.dss=row('3   DSS survey',new CheckBox(group));
   this.dss.text='Include DSS2 Red from STScI';this.dss.enabled=hasPosition;
   this.dss.toolTip='Uses a verified cached preview when available. Otherwise sends the target coordinates and field size to archive.stsci.edu.';
   if(!hasPosition)this.finder.toolTip=this.dss.toolTip='Set the target coordinates in Edit object first.';
   const references=ablLibraryAvailable();
   const selected=box=>box.currentItem>0?box.itemText(box.currentItem):'';
   const select=(name,items,extra)=>{
      const box=new ComboBox(group);
      box.addItem('Leave empty');
      for(const item of items)box.addItem(item);
      box.currentItem=0;
      box.setFixedWidth(this.logicalPixelsToPhysical(300));
      const line=ablRow(group,name,box);
      if(references){extra.setFixedWidth(this.logicalPixelsToPhysical(104));line.add(extra);}
      group.sizer.add(line);
      return box;
   };
   const images=ImageWindow.windows.map(w=>w.mainView.id).sort();
   const imageChoice=(name,link)=>{
      const box=select(name,images,link);
      link.text='Link file';link.enabled=false;
      link.toolTip='Store the saved image path and a thumbnail. Clear to embed a copy of the open image.';
      box.toolTip='Embed a copy of the selected open image, including its storable properties.';
      if(references)box.onItemSelected=()=>{
         const id=selected(box);
         link.enabled=false;
         box.toolTip='Select an open image. Link file is available for saved, unchanged local images.';
         if(id)try{
            const source=ablCubeImageFile(id);
            link.enabled=true;box.toolTip=source.path;
         }catch(e){box.toolTip=String(e.message||e);}
         if(!link.enabled)link.checked=false;
      };
      return box;
   };
   this.linkMaster=new CheckBox(group);
   this.linkFinal=new CheckBox(group);
   this.master=imageChoice('4   Integrated master',this.linkMaster);
   // A report and a process instance are alternatives on the same face.
   // Keep the report in the selector so switching back needs no file dialog.
   let reportPath='',reportIndex=-1;
   this.reportButton=ablButton(group,'Link report…',()=>manager.safe(()=>{
      const file=new OpenFileDialog;
      file.caption='Link an observing report';file.multipleSelections=false;
      file.filters=[['Observing reports','*.md','*.markdown','*.html','*.pdf','*.txt']];
      if(manager.executeDialog(file))this.setReportPath(file.filePath);
   }),'Choose a saved Markdown, HTML, PDF or text file for face 5 instead of a process icon.');
   this.icon=select(references?'5   Process or report':'5   Process icon',ProcessInstance.icons().sort(),this.reportButton);
   const reportSelected=()=>reportIndex>=0&&this.icon.currentItem===reportIndex;
   this.icon.onItemSelected=()=>{
      this.icon.toolTip=reportSelected()?reportPath:'Copy an existing process icon from the current workspace without running it.';
   };
   this.icon.onItemSelected();
   this.setReportPath=path=>{
      const label='Report · '+File.extractNameAndExtension(path);
      if(reportIndex<0){reportIndex=this.icon.numberOfItems;this.icon.addItem(label);}
      else this.icon.setItemText(reportIndex,label);
      reportPath=path;this.icon.currentItem=reportIndex;this.icon.onItemSelected();
   };
   this.finalImage=imageChoice('6   Final image',this.linkFinal);
   if(!references)this.linkMaster.visible=this.linkFinal.visible=this.reportButton.visible=false;
   this.sizer.add(group);
   this.unfolded=new CheckBox(this);this.unfolded.text='Show all six faces when loaded';this.unfolded.checked=true;
   this.sizer.add(this.unfolded);
   const note=new Label(this);note.wordWrapping=true;note.useRichText=false;
   note.setFixedWidth(this.logicalPixelsToPhysical(references?600:500));
   note.text=(references?'Images are embedded by default. Link file requires a saved image with no unsaved changes. Keep linked files at their original paths.\n\n':'')+
      'Review paths, image data and process settings before sharing. The cube includes the script and collection paths.';
   this.sizer.add(note);
   this.values=()=>({
      id:this.nameEdit.text.trim(),finder:this.finder.checked,dss:this.dss.checked,master:selected(this.master),
      icon:reportSelected()?'':selected(this.icon),final:selected(this.finalImage),unfolded:this.unfolded.checked,
      linkMaster:this.linkMaster.checked,linkFinal:this.linkFinal.checked,reportPath:reportSelected()?reportPath:''
   });
   const buttons=new HorizontalSizer;buttons.spacing=6;buttons.addStretch();
   this.exportButton=ablButton(this,'Export…',()=>manager.safe(()=>{
      const options=this.values();ablValidateCubeOptions(options,record);
      const dialog=new SaveFileDialog;dialog.caption='Export process cube';
      dialog.filters=[['PixInsight process icons','*.xpsm']];dialog.defaultExtension='xpsm';
      dialog.initialPath=options.id+'.xpsm';dialog.overwritePrompt=true;
      if(!manager.executeDialog(dialog))return;
      ablBusy(this,'Exporting process cube…',()=>ablExportCube(manager,record,options,dialog.filePath),false);
      this.output=dialog.filePath;this.ok();
   }));
   buttons.add(this.exportButton);buttons.add(ablButton(this,'Cancel',()=>this.cancel()));
   this.sizer.add(buttons);this.adjustToContents();this.setFixedSize();
}}

// New Instance stores the saved path. A process cube adds a target reference.
function ablStoreInstance(path,parameters=Parameters){
   if(typeof path!=='string'||!path.trim())throw Error('Save the collection before creating a process instance.');
   parameters.clear();parameters.set('collectionPath',path);
}
// An explicit process-instance path takes precedence over the recent file.
// If that path fails, report it rather than opening an unrelated collection.
// A normal first launch has an empty list; no bundled file is ever consulted.
function ablStartupCollection(instancePath=null,lastPath='',io={exists:p=>File.exists(p),read:ablRead,notice:ablNotice}){
   let doc=null,path='';
   if(instancePath!==null){
      if(typeof instancePath!=='string'||!instancePath.trim())throw Error('This process instance has no collection path. Open and save a collection, then create a New Instance.');
      try{doc=io.read(instancePath);path=instancePath;}
      catch(e){throw Error('The collection saved in this process instance could not be opened:\n'+instancePath+'\n'+e.message);}
   }else if(lastPath){
      // A remembered filename can disappear after a move, rename or a sync
      // operation. Explain the empty manager without silently forgetting the
      // path: Open will update it after a replacement is loaded successfully.
      if(!io.exists(lastPath))
         io.notice('The remembered collection file was not found:\n\n'+lastPath+'\n\nAn empty collection will open. Use Open to choose the file at its current location. Remembering remains enabled, and a successful Open or Save will update the remembered path.');
      else try{doc=io.read(lastPath);path=lastPath;}
      catch(e){io.notice('The remembered collection could not be opened:\n\n'+lastPath+'\n\n'+e.message+'\n\nAn empty collection will open. Use Open to choose an accessible collection. The remembered path is kept until Open or Save succeeds.');}
   }
   if(!doc){doc=ABL.newDocument();ABL.addList(doc,'My imaging bucket list');}
   return {doc,path};
}
function ablMain(){
   if(Parameters.isViewTarget)throw Error('Run Astro Bucket List globally to open its collection manager.');
   let instancePath=Parameters.has('collectionPath')?Parameters.getString('collectionPath'):null,last='';
   if(instancePath===null)last=ablRememberedCollectionPath();
   let initial=ablStartupCollection(instancePath,last),dialog=new ABLDialog(initial.doc,initial.path);
   try{
      if(instancePath!==null&&Parameters.has('targetId'))
         ablRestoreCubeTarget(dialog,Parameters.getString('targetId'),Parameters.has('targetKey')?Parameters.getString('targetKey'):'');
      dialog.rememberCurrentCollection();dialog.execute();
   }finally{dialog.cleanup();}
}
#ifndef ABL_LIBRARY
ablMain();
#endif
