# Credits – reference material for the "New aircraft" flow and the A320-family model

Nothing below is embedded in the app. All 3D geometry, liveries and stencils are generated procedurally (three.js + canvas).
Images were looked at only as **modelling / colour references** (shape, nacelle form, tail layout, colour blocks).
Operator logos and wordmarks are trademarks of their owners and are NOT reproduced (generic plain-font lettering + colour blocks only).

## Official data used as the geometric base
| What | Source | Licence / terms |
|---|---|---|
| A318/A319/A320/A321 dimensions, door/gear/panel positions, ground clearances, engine oil servicing (AC 2-x, 5-4-x), nacelle data | Airbus "Aircraft Characteristics – Airport and Maintenance Planning", Rev 01 Jul 2026 (see `data.js` → `GAMD.SRC`) | Published free by Airbus; facts only are used, no drawings copied |
| Type certificate facts | FAA TCDS A28NM, EASA TCDS EASA.A.064 | public regulator documents |

## Freely licensed images (Wikimedia Commons) used as references only – not embedded
| File | Author | Licence | Used for |
|---|---|---|---|
| [D-AGWC Airbus A319-132 Eurowings, Manchester.jpg](https://commons.wikimedia.org/wiki/File:D-AGWC_Airbus_A319-132_Eurowings,_Manchester.jpg) | Ian Gratton | CC BY 2.0 | Eurowings colour layout of D-AGWC (port side), wingtip fences |
| [EC-MKN A320 Vueling V2500 SCQ.jpg](https://commons.wikimedia.org/wiki/File:EC-MKN_A320_Vueling_V2500_SCQ.jpg) | Bene Riobó | CC BY-SA 4.0 | IAE V2500 nacelle shape (round, near-cylindrical cowl, long reverser section) |
| [CS-TNT Airbus A320-214 Sharklets A320-S - TAP (27976629180).jpg](https://commons.wikimedia.org/wiki/File:CS-TNT_Airbus_A320-214_Sharklets_A320-S_-_TAP_(27976629180).jpg) | flybyeigenheer | CC BY-SA 2.0 | sharklet shape / dihedral reference |

Other freely licensed candidates found for future refinement (not used yet): Airbus A320 V2500 public-domain catalogue photos on Commons (NASA/Piction "Airbus A320 -V2500 Engines 1988").

## Copyrighted photos viewed for D-AGWC colour study only (not embedded, not traced, not redistributed)
- openspotter.org photo 52918 – © Jürgen Hennings – https://www.openspotter.org/photos/52918
- openspotter.org photos 52366 and 52370 – © Christian Borchmann-Backhaus – https://www.openspotter.org/index.php/photos/52366 , https://www.openspotter.org/index.php/photos/52370
- Photo lists (not opened image-by-image): airhistory.net, abpic.co.uk, planespotting.be, planepictures.net for D-AGWC.

## Aircraft facts (registration records in `data/registrations.json`)
Airfleets.fr, openspotter.org fleet pages, planespotting.be, airhistory.net, airport-data.com, rzjets.net – facts only (registration, MSN, engines, dates), each linked from the aircraft info card.

## Code
three.js r187 (MIT) – `vendor/three-LICENSE.txt`. Inter font (SIL OFL).

A glTF aircraft model was **not** used: the FIN stencils are placed by ray-casting onto the procedural airframe using Airbus AC coordinates, which an arbitrary third-party mesh would break. Revisit only with a CC0/CC-BY model whose licence and proportions fit.
