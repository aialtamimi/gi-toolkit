// SPEC.md B3.19 Baveno VIII non-invasive portal hypertension. The old id baveno7 redirects here (js/registry.js).
import { ref } from "../../refs.js";
import { fmt, isNum } from "../../num.js";

export const ETIOLOGIES = [
  { label: "Viral", value: "viral" },
  { label: "Alcohol", value: "alcohol" },
  { label: "MASLD", value: "masld" },
  { label: "Other", value: "other" }
];

export const TEXT = {
  cacldOut: "cACLD ruled out; negligible 3-year risk of decompensation.",
  psvd: "LSM <10 kPa with signs of portal hypertension (varices, collaterals, splenomegaly or SSM >40 kPa): suspect vascular liver disease (portosinusoidal vascular disorder, PSVD).",
  cacldSigns: "LSM <10 kPa, but signs of portal hypertension are present: the negligible-risk rule does not apply.",
  cacldOutCsph: "The CSPH rules for cACLD do not apply; repeat non-invasive tests according to the etiology.",
  psvdEndo: "Suspected PSVD: the LSM-based endoscopy criteria do not apply; refer to an expert centre in vascular liver disease.",
  suggestive: "Suggestive of cACLD.",
  highly: "Highly suggestive of cACLD.",
  repeatFasting: "Repeat fasting LSM to confirm.",
  csphIn: "CSPH ruled in.",
  csphOut: "CSPH ruled out; repeat LSM in 12 months.",
  indeterminate: "CSPH indeterminate: repeat non-invasive tests in 12 months or add SSM.",
  discordant: "Discordant results: rule-out (LSM 15 or less and platelets 150 or more) and a rule-in criterion both met. Consider HVPG or specialist review.",
  other: "LSM 25 kPa or more suggests CSPH, but this rule is validated only in viral, alcohol and non-obese MASLD; confirm with SSM or HVPG.",
  probable: "Statement 1.16a has no etiology limit, but ANTICIPATE was built mainly in viral and alcohol cACLD; confirm with SSM >55 kPa, collaterals on imaging or varices on endoscopy where possible.",
  probableAction: "Carvedilol is reasonable (preferred non-selective beta-blocker); confirm with SSM >55 kPa, collaterals on imaging or varices on endoscopy where possible.",
  enterPlateletsAnticipate: "Enter platelets to calculate ANTICIPATE.",
  splenomegaly: "Splenomegaly is a non-specific sign of portal hypertension and does not rule in CSPH.",
  notEligibleScreen: "Not eligible for a beta-blocker: endoscopy to screen for varices; large varices (esophageal or GOV1) need endoscopic band ligation.",
  notEligibleEvl: "Not eligible for a beta-blocker: large varices (esophageal or GOV1) need endoscopic band ligation.",
  notEligibleAvoid: "Not eligible for a beta-blocker: screening endoscopy can be avoided (LSM <20 kPa and platelets ≥150, or SSM <40 kPa); repeat non-invasive tests in 12 months.",
  varicesFound: "Varices already found on endoscopy: screening endoscopy not needed.",
  hcc: "With HCC and macrovascular invasion, non-invasive tests for CSPH may not apply.",
  obese: "Obese MASLD (BMI 30 or more): the LSM 25 kPa rule does not apply; ANTICIPATE-NASH is used instead.",
  enterPlatelets: "Enter platelets to calculate it.",
  persist: "Varices and collaterals are generally signs of CSPH but may persist after the etiology is cured or controlled despite resolution of CSPH.",
  noCacldRules: "The CSPH rules for cACLD do not apply.",
  rounding: "Rules applied to the values as entered. ANTICIPATE probability shown as a whole percent; the 75% cut-off is applied to the unrounded value.",
  treat: "Start a non-selective beta-blocker, preferably carvedilol.",
  endoAlways: "Screening endoscopy only if not eligible for carvedilol or a non-selective beta-blocker; patients on these drugs do not need screening endoscopy.",
  endoAvoid: "If not eligible: screening endoscopy can be avoided (LSM <20 kPa and platelets ≥150, Baveno VI criteria; or SSM <40 kPa).",
  endoNeeded: "Not eligible: screening endoscopy. No varices: repeat upper endoscopy in 2 years (active etiology) or 3 years (etiology removed or suppressed).",
  ruleOfFive: "Rule of five: LSM 10, 15, 20, 25 kPa = progressively higher risk of decompensation and liver-related death.",
  repeatYearly: "Repeat non-invasive tests every 12 months in cACLD; the most recent value guides decisions.",
  stages: "Stages of cirrhosis (Baveno VIII): compensated without or with CSPH; decompensated (overt ascites, variceal bleeding, overt HE grade 2 or more); further decompensation; recompensation (etiology cured, controlled or suppressed; no ascites off diuretics; no overt HE off prophylaxis; no variceal rebleeding; for 6 months or more; Child-Pugh A5/A6)."
};

// ANTICIPATE (Abraldes, Hepatology 2016) and ANTICIPATE-NASH (Pons, Am J Gastroenterol 2021): probability of CSPH.
// ln = natural log; LSM in kPa; platelets ×10⁹/L. ANTICIPATE caps platelets at 150; ANTICIPATE-NASH has no cap.
const expit = x => 1 / (1 + Math.exp(-x));
export const anticipate = (lsm, plt) => expit(-6.3320165 + 3.1001014 * Math.log(lsm) - 0.020481545 * Math.min(plt, 150));
export const anticipateNash = (lsm, bmi, plt) => expit(-3.9529402 + 2.2835809 * Math.log(lsm) - 0.033777725 * bmi - 0.014490895 * plt);
export const pct = p => Math.round(p * 100);

// v: { lsm, etiology, bmi? (MASLD), plt?, ssm?, varices?, collaterals?, splenomegaly?, eligible? ("yes" | "no") }
// Old inputs obese and signs are not read.
// LSM <10 kPa: "vascular" with any sign (varices, collaterals, splenomegaly, SSM >40 kPa; statements 1.6, 8.44), otherwise
// "cacldOut" (statements 1.3, 1.5): no CSPH result. LSM ≥10 kPa: ANTICIPATE in every etiology; in other etiology ≥75% alone
// gives "probable" (statement 1.16a has no etiology limit; Fig. 1 and RA1.2 counsel caution). Rule-out with ANTICIPATE ≥75%
// or SSM >55 kPa and no varices or collaterals: "discordant".
export function baveno8(v) {
  const lsm10 = v.lsm >= 10;
  const obeseMasld = v.etiology === "masld" && isNum(v.bmi) && v.bmi >= 30;
  const lsmRuleApplies = ["viral", "alcohol"].includes(v.etiology) || (v.etiology === "masld" && !obeseMasld);
  const varices = !!v.varices, collaterals = !!v.collaterals, splenomegaly = !!v.splenomegaly;
  const ssmHigh40 = isNum(v.ssm) && v.ssm > 40;
  const vascular = !lsm10 && (varices || collaterals || splenomegaly || ssmHigh40);
  const model = !lsm10 ? null : obeseMasld ? "ANTICIPATE-NASH" : "ANTICIPATE";
  const prob = model && isNum(v.plt) ? (model === "ANTICIPATE" ? anticipate(v.lsm, v.plt) : anticipateNash(v.lsm, v.bmi, v.plt)) : null;
  const inByModel = prob !== null && prob >= 0.75;
  const inByLsm = lsm10 && lsmRuleApplies && v.lsm >= 25;
  const inBySsm = lsm10 && isNum(v.ssm) && v.ssm > 55;
  const inBySigns = lsm10 && (varices || collaterals);
  const outRule = lsm10 && isNum(v.plt) && v.lsm <= 15 && v.plt >= 150;
  const other = v.etiology === "other";
  const ruledIn = inByLsm || inBySsm || inBySigns || (inByModel && !other);
  const csph = vascular ? "vascular"
    : !lsm10 ? "cacldOut"
    : outRule && (inByModel || inBySsm) && !inBySigns ? "discordant"
    : ruledIn ? "in"
    : other && inByModel ? "probable"
    : outRule ? "out" : "indeterminate";
  const otherHigh = other && v.lsm >= 25;
  const cacld = v.lsm < 10 ? "out" : v.lsm <= 15 ? "suggestive" : "highly";
  const avoidable = (isNum(v.plt) && v.lsm < 20 && v.plt >= 150) || (isNum(v.ssm) && v.ssm < 40);
  const reached = [25, 20, 15, 10].find(t => v.lsm >= t) || null;
  return { csph, cacld, inByLsm, inBySsm, inByModel, inBySigns, outRule, obeseMasld, lsmRuleApplies, otherHigh, avoidable, reached,
    model, prob, varices, collaterals, splenomegaly, lsm10, etiology: v.etiology, hasPlt: isNum(v.plt), eligible: v.eligible };
}

// Action line (statements 1.19, 3.19): not eligible → band ligation if varices, else avoid or screen by the 1.19 criteria.
export function action(r) {
  if (r.csph !== "in" && r.csph !== "probable") return undefined;
  if (r.eligible === "no") return r.varices ? TEXT.notEligibleEvl : r.avoidable ? TEXT.notEligibleAvoid : TEXT.notEligibleScreen;
  return r.csph === "in" ? TEXT.treat : TEXT.probableAction;
}

const BAND = { in: "CSPH ruled in", probable: "CSPH probable", out: "CSPH ruled out", indeterminate: "CSPH indeterminate", discordant: "Discordant results",
  vascular: "Suspect vascular liver disease", cacldOut: "cACLD ruled out" };
const LEVEL = { in: "high", probable: "high", out: "low", indeterminate: "intermediate", discordant: "intermediate", vascular: "high", cacldOut: "low" };
// First display value and copy text: the cACLD text, or "signs of portal hypertension" with suspected vascular liver disease.
const lead = r => (r.csph === "vascular" ? "signs of portal hypertension" : CACLD_TEXT[r.cacld].replace(/[;.].*$/, ""));
export const modelLine = r => `${r.model} probability of CSPH: ${pct(r.prob)}% (75% or more rules in CSPH).`;
const CACLD_TEXT = { out: TEXT.cacldOut, suggestive: TEXT.suggestive, highly: TEXT.highly };

export default {
  id: "baveno8",
  name: "Baveno VIII non-invasive portal hypertension",
  short: "Baveno VIII",
  aliases: ["Baveno VIII", "Baveno", "CSPH", "portal hypertension", "cACLD", "varices screening", "LSM", "spleen stiffness", "SSM"],
  category: "liver",
  use: "Liver stiffness (VCTE), etiology, and optionally platelets and spleen stiffness. For compensated patients only (no current or past ascites, variceal bleeding or overt hepatic encephalopathy).",
  inputs: [
    { id: "lsm", label: "Liver stiffness LSM (VCTE)", type: "number", unit: "kPa", min: 1, max: 80 },
    { id: "etiology", label: "Etiology", type: "radio", options: ETIOLOGIES },
    { id: "bmi", label: "BMI", type: "number", unit: "kg/m²", min: 10, max: 80, showIf: v => v.etiology === "masld" },
    { id: "plt", label: "Platelets", type: "number", analyte: "platelets", base: "si", min: 0, max: 2000, optional: true },
    { id: "ssm", label: "Spleen stiffness SSM (100 Hz VCTE)", type: "number", unit: "kPa", min: 1, max: 100, optional: true },
    { id: "varices", label: "Varices on endoscopy (esophageal or gastric)", type: "checkbox" },
    { id: "collaterals", label: "Portosystemic collaterals on imaging (CT, MRI or ultrasound)", type: "checkbox" },
    { id: "splenomegaly", label: "Splenomegaly on imaging", type: "checkbox" },
    { id: "eligible", label: "Eligible for carvedilol or a non-selective beta-blocker", type: "radio", optional: true,
      options: [{ label: "Yes", value: "yes" }, { label: "No", value: "no" }] }
  ],
  compute(v) {
    const b = baveno8(v);
    const yn = x => (x ? "Yes" : "No");
    return { score: v.lsm, ...b, display: [`LSM ${fmt(v.lsm, 1)} kPa: ${lead(b)}`, BAND[b.csph]],
      label: "Baveno VIII", rounding: TEXT.rounding,
      breakdown: [
        { item: "CSPH ruled in by LSM ≥25 kPa (viral, alcohol, MASLD without BMI ≥30)", value: b.lsmRuleApplies ? yn(b.inByLsm) : "Not applicable" },
        { item: "ANTICIPATE (or ANTICIPATE-NASH) probability 75% or more",
          value: b.prob !== null ? `${pct(b.prob)}%: ${yn(b.inByModel)}` : b.model ? "Needs platelets" : "Not applicable" },
        { item: "CSPH ruled in by SSM >55 kPa", value: isNum(v.ssm) ? yn(b.inBySsm) : "Needs SSM" },
        { item: "Varices on endoscopy", value: yn(b.varices) },
        { item: "Portosystemic collaterals on imaging", value: yn(b.collaterals) },
        { item: "CSPH ruled out: LSM ≤15 kPa and platelets ≥150", value: !b.lsm10 ? "Not applicable" : isNum(v.plt) ? yn(b.outRule) : "Needs platelets" },
        { item: "Screening endoscopy avoidable: LSM <20 kPa and platelets ≥150, or SSM <40 kPa", value: yn(b.avoidable) }
      ] };
  },
  interpret(r) {
    let cacldLines;
    if (r.csph === "vascular") cacldLines = [TEXT.cacldSigns];
    else cacldLines = r.cacld === "out" ? [TEXT.cacldOut] : [CACLD_TEXT[r.cacld], TEXT.repeatFasting];
    let csphLines;
    if (r.csph === "vascular") csphLines = [TEXT.psvd, TEXT.noCacldRules];
    else if (r.csph === "cacldOut") csphLines = [TEXT.cacldOutCsph];
    else {
      csphLines = r.csph === "probable" ? [] : [{ in: TEXT.csphIn, out: TEXT.csphOut, indeterminate: TEXT.indeterminate, discordant: TEXT.discordant }[r.csph]];
      if (r.prob !== null) csphLines.push(modelLine(r));
      if (r.csph === "probable") csphLines.push(TEXT.probable);
      if (r.obeseMasld) csphLines.push(r.hasPlt ? TEXT.obese : `${TEXT.obese} ${TEXT.enterPlatelets}`);
      if (r.etiology === "other" && !r.hasPlt) csphLines.push(TEXT.enterPlateletsAnticipate);
      if (r.otherHigh && r.csph !== "probable") csphLines.push(TEXT.other);
      if (r.inBySigns) csphLines.push(TEXT.persist);
      if (r.splenomegaly) csphLines.push(TEXT.splenomegaly);
    }
    let endo = null;
    if (r.csph === "vascular") endo = [TEXT.psvdEndo];
    else if (r.csph === "cacldOut") endo = null;
    else if (r.varices) endo = r.eligible === "no" ? [TEXT.varicesFound, TEXT.notEligibleEvl] : [TEXT.varicesFound];
    else {
      endo = [TEXT.endoAlways];
      if (r.avoidable) endo.push(TEXT.endoAvoid);
      else if (r.eligible === "no") endo.push(TEXT.endoNeeded);
    }
    const sections = [
      { title: "cACLD", lines: cacldLines },
      { title: BAND[r.csph], level: LEVEL[r.csph], lines: csphLines },
      ...(endo ? [{ title: "Screening endoscopy", lines: endo }] : []),
      { title: "Rule of five", lines: [TEXT.ruleOfFive, r.reached ? `This LSM: ≥${r.reached} kPa.` : "This LSM: below 10 kPa."] }
    ];
    return { band: BAND[r.csph], level: LEVEL[r.csph], sections, action: action(r),
      notes: [TEXT.repeatYearly, TEXT.stages, TEXT.hcc],
      copy: `Baveno VIII (LSM ${fmt(r.score, 1)} kPa): ${lead(r)}; ${BAND[r.csph]}` + (r.prob !== null ? `; ${r.model} ${pct(r.prob)}%` : "") };
  },
  references: [
    ref("Baveno VIII Faculty. Baveno VIII - Advancing consensus in portal hypertension. J Hepatol 2026;85:993-1018. PMID 42624290", "https://pubmed.ncbi.nlm.nih.gov/42624290/"),
    ref("Abraldes JG et al. Noninvasive tools and risk of clinically significant portal hypertension and varices in compensated cirrhosis: the \"Anticipate\" study. Hepatology 2016;64:2173-2184. PMID 27639071", "https://pubmed.ncbi.nlm.nih.gov/27639071/"),
    ref("Pons M et al. Noninvasive diagnosis of portal hypertension in patients with compensated advanced chronic liver disease. Am J Gastroenterol 2021;116:723-732. PMID 33982942", "https://pubmed.ncbi.nlm.nih.gov/33982942/")
  ]
};
