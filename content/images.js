// Classification images and diagrams (SPEC.md B11). Each gallery belongs to one calculator or card.
// key: the table row (first cell) or, when `input` is set, the option value that shows this image.
// w, h: intrinsic size in pixels (set on <img> so the page does not jump while loading).
export const GALLERIES = {
  forrest: { title: "Endoscopic images", input: "cls", items: [
    { key: "Ia", src: "img/photos/forrest/ia.webp", w: 240, h: 220, caption: "Forrest Ia: Active spurting", alt: "Endoscopic photo of a peptic ulcer with active arterial spurting (Forrest Ia)." },
    { key: "Ib", src: "img/photos/forrest/ib.webp", w: 240, h: 219, caption: "Forrest Ib: Active oozing", alt: "Endoscopic photo of a peptic ulcer with active oozing of blood (Forrest Ib)." },
    { key: "IIa", src: "img/photos/forrest/iia.webp", w: 240, h: 215, caption: "Forrest IIa: Non-bleeding visible vessel", alt: "Endoscopic photo of a peptic ulcer with a non-bleeding visible vessel (Forrest IIa)." },
    { key: "IIb", src: "img/photos/forrest/iib.webp", w: 240, h: 223, caption: "Forrest IIb: Adherent clot", alt: "Endoscopic photo of a peptic ulcer with an adherent clot (Forrest IIb)." },
    { key: "IIc", src: "img/photos/forrest/iic.webp", w: 240, h: 223, caption: "Forrest IIc: Flat pigmented spot", alt: "Endoscopic photo of a peptic ulcer with a flat pigmented spot (Forrest IIc)." },
    { key: "III", src: "img/photos/forrest/iii.webp", w: 240, h: 219, caption: "Forrest III: Clean base", alt: "Endoscopic photo of a peptic ulcer with a clean base (Forrest III)." }
  ] },
  mayo_uc: { title: "Endoscopic images", input: "endo", items: [
    { key: "0", src: "img/photos/mayo/0.webp", w: 288, h: 247, caption: "Mayo endoscopic score 0: Normal or inactive", alt: "Endoscopic photo of colonic mucosa, Mayo endoscopic score 0: normal or inactive disease." },
    { key: "1", src: "img/photos/mayo/1.webp", w: 288, h: 247, caption: "Mayo endoscopic score 1: Mild", alt: "Endoscopic photo of colonic mucosa, Mayo endoscopic score 1: mild disease." },
    { key: "2", src: "img/photos/mayo/2.webp", w: 288, h: 247, caption: "Mayo endoscopic score 2: Moderate", alt: "Endoscopic photo of colonic mucosa, Mayo endoscopic score 2: moderate disease." },
    { key: "3", src: "img/photos/mayo/3.webp", w: 288, h: 247, caption: "Mayo endoscopic score 3: Severe", alt: "Endoscopic photo of colonic mucosa, Mayo endoscopic score 3: severe disease." }
  ] },
  rutgeerts: { title: "Endoscopic images", input: "score", items: [
    { key: "i0", src: "img/photos/rutgeerts/i0.webp", w: 385, h: 237, caption: "Rutgeerts i0", alt: "Endoscopic photo of the neo-terminal ileum, Rutgeerts i0: no lesions." },
    { key: "i1", src: "img/photos/rutgeerts/i1.webp", w: 385, h: 248, caption: "Rutgeerts i1", alt: "Endoscopic photo of the neo-terminal ileum, Rutgeerts i1." },
    { key: "i2a", src: "img/photos/rutgeerts/i2a.webp", w: 385, h: 263, caption: "Rutgeerts i2a", alt: "Endoscopic photo of the ileocolonic anastomosis, Rutgeerts i2a." },
    { key: "i2b", src: "img/photos/rutgeerts/i2b.webp", w: 385, h: 267, caption: "Rutgeerts i2b", alt: "Endoscopic photo of the neo-terminal ileum, Rutgeerts i2b." },
    { key: "i3", src: "img/photos/rutgeerts/i3.webp", w: 385, h: 250, caption: "Rutgeerts i3", alt: "Endoscopic photo of the neo-terminal ileum, Rutgeerts i3." },
    { key: "i4", src: "img/photos/rutgeerts/i4.webp", w: 385, h: 246, caption: "Rutgeerts i4", alt: "Endoscopic photo of the neo-terminal ileum, Rutgeerts i4." }
  ] },
  la_grade: { title: "Endoscopic images", items: [
    { key: "A", src: "img/photos/la/a.webp", w: 276, h: 266, caption: "LA grade A", alt: "Endoscopic photo of erosive esophagitis, Los Angeles grade A." },
    { key: "B", src: "img/photos/la/b.webp", w: 268, h: 266, caption: "LA grade B", alt: "Endoscopic photo of erosive esophagitis, Los Angeles grade B." },
    { key: "C", src: "img/photos/la/c.webp", w: 285, h: 266, caption: "LA grade C", alt: "Endoscopic photo of erosive esophagitis, Los Angeles grade C." },
    { key: "D", src: "img/photos/la/d.webp", w: 283, h: 264, caption: "LA grade D", alt: "Endoscopic photo of erosive esophagitis, Los Angeles grade D." }
  ] },
  zargar: { title: "Endoscopic images", items: [
    { key: "0", src: "img/photos/zargar/0.webp", w: 348, h: 277, caption: "Zargar grade 0", alt: "Endoscopic photo after caustic ingestion, Zargar grade 0." },
    { key: "1", src: "img/photos/zargar/1.webp", w: 343, h: 277, caption: "Zargar grade 1", alt: "Endoscopic photo after caustic ingestion, Zargar grade 1." },
    { key: "2a", src: "img/photos/zargar/2a.webp", w: 347, h: 276, caption: "Zargar grade 2a", alt: "Endoscopic photo after caustic ingestion, Zargar grade 2a." },
    { key: "2b", src: "img/photos/zargar/2b.webp", w: 348, h: 266, caption: "Zargar grade 2b", alt: "Endoscopic photo after caustic ingestion, Zargar grade 2b." },
    { key: "3a", src: "img/photos/zargar/3a.webp", w: 344, h: 266, caption: "Zargar grade 3a", alt: "Endoscopic photo after caustic ingestion, Zargar grade 3a." },
    { key: "3b", src: "img/photos/zargar/3b.webp", w: 347, h: 266, caption: "Zargar grade 3b", alt: "Endoscopic photo after caustic ingestion, Zargar grade 3b." }
  ] },
  erefs: { title: "Endoscopic images", items: [
    { key: "normal", src: "img/photos/erefs/normal.webp", w: 240, h: 195, caption: "Normal esophagus", alt: "Endoscopic photo of a normal esophagus for comparison." },
    { key: "edema", src: "img/photos/erefs/edema.webp", w: 240, h: 206, caption: "Edema: present", alt: "Endoscopic photo of eosinophilic esophagitis with edema (loss of vascular markings)." },
    { key: "rings1", src: "img/photos/erefs/rings1.webp", w: 240, h: 206, caption: "Rings 1: mild", alt: "Endoscopic photo of eosinophilic esophagitis with mild rings." },
    { key: "rings2", src: "img/photos/erefs/rings2.webp", w: 240, h: 205, caption: "Rings 2: moderate", alt: "Endoscopic photo of eosinophilic esophagitis with moderate rings." },
    { key: "rings3", src: "img/photos/erefs/rings3.webp", w: 240, h: 191, caption: "Rings 3: severe", alt: "Endoscopic photo of eosinophilic esophagitis with severe rings." },
    { key: "exudates1", src: "img/photos/erefs/exudates1.webp", w: 240, h: 209, caption: "Exudates 1: mild", alt: "Endoscopic photo of eosinophilic esophagitis with mild white exudates." },
    { key: "exudates2", src: "img/photos/erefs/exudates2.webp", w: 240, h: 195, caption: "Exudates 2: severe", alt: "Endoscopic photo of eosinophilic esophagitis with severe white exudates." },
    { key: "furrows1", src: "img/photos/erefs/furrows1.webp", w: 240, h: 206, caption: "Furrows 1: mild", alt: "Endoscopic photo of eosinophilic esophagitis with mild furrows." },
    { key: "furrows2", src: "img/photos/erefs/furrows2.webp", w: 240, h: 204, caption: "Furrows 2: severe", alt: "Endoscopic photo of eosinophilic esophagitis with severe furrows." },
    { key: "stricture", src: "img/photos/erefs/stricture.webp", w: 240, h: 209, caption: "Stricture: present", alt: "Endoscopic photo of eosinophilic esophagitis with a stricture." }
  ] },
  hill: { title: "Endoscopic images", items: [
    { key: "I", src: "img/photos/hill/i.webp", w: 240, h: 201, caption: "Hill grade I", alt: "Retroflexed endoscopic photo of the gastroesophageal flap valve, Hill grade I." },
    { key: "II", src: "img/photos/hill/ii.webp", w: 240, h: 187, caption: "Hill grade II", alt: "Retroflexed endoscopic photo of the gastroesophageal flap valve, Hill grade II." },
    { key: "III", src: "img/photos/hill/iii.webp", w: 240, h: 193, caption: "Hill grade III", alt: "Retroflexed endoscopic photo of the gastroesophageal flap valve, Hill grade III." },
    { key: "IV", src: "img/photos/hill/iv.webp", w: 240, h: 187, caption: "Hill grade IV", alt: "Retroflexed endoscopic photo of the gastroesophageal flap valve, Hill grade IV." }
  ] },
  paris: { title: "Images", items: [
    { key: "0-Ip", src: "img/photos/paris/0-ip.webp", w: 270, h: 143, caption: "0-Ip: Pedunculated", alt: "Drawing of a pedunculated lesion (Paris 0-Ip) on the bowel wall." },
    { key: "0-Isp", src: "img/photos/paris/0-isp.webp", w: 270, h: 128, caption: "0-Isp: Subpedunculated", alt: "Drawing of a subpedunculated lesion (Paris 0-Isp) on the bowel wall." },
    { key: "0-Is", src: "img/photos/paris/0-is.webp", w: 270, h: 150, caption: "0-Is: Sessile", alt: "Drawing of a sessile lesion (Paris 0-Is) on the bowel wall." },
    { key: "0-IIa", src: "img/photos/paris/0-iia.webp", w: 280, h: 143, caption: "0-IIa: Slightly elevated", alt: "Drawing of a slightly elevated lesion (Paris 0-IIa) on the bowel wall." },
    { key: "0-IIb", src: "img/photos/paris/0-iib.webp", w: 279, h: 143, caption: "0-IIb: Flat", alt: "Drawing of a flat lesion (Paris 0-IIb) on the bowel wall." },
    { key: "0-IIc", src: "img/photos/paris/0-iic.webp", w: 279, h: 128, caption: "0-IIc: Slightly depressed", alt: "Drawing of a slightly depressed lesion (Paris 0-IIc) on the bowel wall." },
    { key: "0-III", src: "img/photos/paris/0-iii.webp", w: 273, h: 150, caption: "0-III: Excavated", alt: "Drawing of an excavated lesion (Paris 0-III) on the bowel wall." },
    { key: "Mixed types", src: "img/photos/paris/0-iia-iic.webp", w: 280, h: 128, caption: "Mixed: 0-IIa+IIc", alt: "Drawing of a mixed lesion, slightly elevated with a central depression (Paris 0-IIa+IIc)." },
    { key: "0-IIa+Is", src: "img/photos/paris/0-iia-is.webp", w: 300, h: 150, caption: "Mixed: 0-IIa+Is", alt: "Drawing of a mixed lesion, flat elevation with a raised sessile nodule (Paris 0-IIa+Is)." },
    { key: "LST-G homogeneous", src: "img/photos/lst/g-h.webp", w: 540, h: 459, caption: "LST-G homogeneous", alt: "Endoscopic photo of a granular homogeneous laterally spreading tumor." },
    { key: "LST-G nodular mixed", src: "img/photos/lst/g-m.webp", w: 540, h: 472, caption: "LST-G nodular mixed", alt: "Endoscopic photo of a granular nodular mixed laterally spreading tumor." },
    { key: "LST-NG flat elevated", src: "img/photos/lst/ng-f.webp", w: 532, h: 459, caption: "LST-NG flat elevated", alt: "Endoscopic photo of a non-granular flat elevated laterally spreading tumor." },
    { key: "LST-NG pseudodepressed", src: "img/photos/lst/ng-pd.webp", w: 540, h: 466, caption: "LST-NG pseudodepressed", alt: "Endoscopic photo of a non-granular pseudodepressed laterally spreading tumor." }
  ] },
  nice: { title: "Endoscopic images", items: [
    { key: "Type 1", src: "img/photos/nice/1.webp", w: 240, h: 223, caption: "NICE type 1", alt: "Narrow-band imaging photo of a colorectal lesion, NICE type 1." },
    { key: "Type 2", src: "img/photos/nice/2.webp", w: 240, h: 223, caption: "NICE type 2", alt: "Narrow-band imaging photo of a colorectal lesion, NICE type 2." },
    { key: "Type 3", src: "img/photos/nice/3.webp", w: 240, h: 223, caption: "NICE type 3", alt: "Narrow-band imaging photo of a colorectal lesion, NICE type 3." }
  ] },
  jnet: { title: "Endoscopic images", items: [
    { key: "1", src: "img/photos/jnet/1.webp", w: 240, h: 209, caption: "JNET type 1", alt: "Magnified narrow-band imaging photo of a colorectal lesion, JNET type 1." },
    { key: "2A", src: "img/photos/jnet/2a.webp", w: 240, h: 209, caption: "JNET type 2A", alt: "Magnified narrow-band imaging photo of a colorectal lesion, JNET type 2A." },
    { key: "2B", src: "img/photos/jnet/2b.webp", w: 240, h: 210, caption: "JNET type 2B", alt: "Magnified narrow-band imaging photo of a colorectal lesion, JNET type 2B." },
    { key: "3", src: "img/photos/jnet/3.webp", w: 240, h: 211, caption: "JNET type 3", alt: "Magnified narrow-band imaging photo of a colorectal lesion, JNET type 3." }
  ] },
  prague: { title: "Endoscopic image", items: [
    { key: "CM", src: "img/photos/prague/endoscopy.webp", w: 637, h: 520, caption: "Prague C and M criteria", alt: "Endoscopic photo of Barrett's esophagus showing the circumferential (C) and maximum (M) extent above the top of the gastric folds." }
  ] },
  sydney_dmi: { title: "Diagram", items: [
    { key: "0-V", src: "img/photos/sydney/diagram.webp", w: 640, h: 189, caption: "Sydney deep mural injury types 0 to V", alt: "Diagram of the Sydney classification of deep mural injury after endoscopic mucosal resection, types 0 to V." }
  ] },
  sarin: { title: "Diagram", items: [
    { key: "all", src: "img/diagrams/sarin.svg", w: 640, h: 878, caption: "Sarin classification: GOV1, GOV2, IGV1, IGV2", alt: "Schematic stomach showing gastroesophageal varices GOV1 along the lesser curve and GOV2 toward the fundus, and isolated gastric varices IGV1 in the fundus and IGV2 in the antrum." }
  ] },
  bismuth_corlette: { title: "Diagram", items: [
    { key: "all", src: "img/diagrams/bismuth_corlette.svg", w: 640, h: 874, caption: "Bismuth-Corlette types I to IV", alt: "Schematic biliary confluence showing tumor extent for Bismuth-Corlette types I, II, IIIa, IIIb and IV." }
  ] },
  haggitt_kikuchi: { title: "Diagram", items: [
    { key: "all", src: "img/diagrams/haggitt_kikuchi.svg", w: 640, h: 810, caption: "Haggitt levels 0 to 4 and Kikuchi sm1 to sm3", alt: "Schematic pedunculated polyp with Haggitt levels 0 to 4, and a sessile lesion with Kikuchi submucosal thirds sm1, sm2 and sm3." }
  ] },
  siewert: { title: "Diagram", items: [
    { key: "all", src: "img/diagrams/siewert.svg", w: 640, h: 902, caption: "Siewert types I to III", alt: "Schematic esophagus and stomach with bands 1 to 5 cm above, 1 cm above to 2 cm below, and 2 to 5 cm below the gastroesophageal junction for Siewert types I, II and III." }
  ] },
  strasberg: { title: "Diagram", items: [
    { key: "all", src: "img/diagrams/strasberg.svg", w: 640, h: 1542, caption: "Strasberg types A to E5", alt: "Schematic biliary trees showing Strasberg bile duct injuries A, B, C, D and E1 to E5." }
  ] },
  goligher: { title: "Diagram", items: [
    { key: "all", src: "img/diagrams/goligher.svg", w: 640, h: 686, caption: "Goligher grades I to IV", alt: "Schematic sections of the anal canal showing internal hemorrhoids of Goligher grades I to IV." }
  ] },
  bristol: { title: "Diagram", items: [
    { key: "all", src: "img/diagrams/bristol.svg", w: 640, h: 634, caption: "Bristol stool form scale types 1 to 7", alt: "Drawings of the seven Bristol stool types, from separate hard lumps (type 1) to watery stool (type 7)." }
  ] },
  kudo: { title: "Diagram", items: [
    { key: "all", src: "img/diagrams/kudo.svg", w: 640, h: 702, caption: "Kudo pit patterns I to VN", alt: "Schematic tiles of Kudo pit patterns I, II, IIIS, IIIL, IV, VI and VN." }
  ] },
  chicago: { title: "Diagram", items: [
    { key: "all", src: "img/diagrams/chicago.svg", w: 640, h: 1322, caption: "Chicago Classification v4.0: schematic manometry plots", alt: "Schematic high-resolution manometry plots of a normal swallow, achalasia types I, II and III, EGJ outflow obstruction, distal esophageal spasm, hypercontractile esophagus, absent contractility and ineffective esophageal motility." }
  ] },
  marsh: { title: "Diagram", items: [
    { key: "all", src: "img/diagrams/marsh.svg", w: 640, h: 860, caption: "Marsh-Oberhuber types 0 to 3c", alt: "Schematic duodenal mucosa for Marsh types 0, 1, 2, 3a, 3b and 3c, showing intraepithelial lymphocytes, crypt hyperplasia and villous atrophy." }
  ] }
};
