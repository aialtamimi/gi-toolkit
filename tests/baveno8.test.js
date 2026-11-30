// SPEC.md B3.19 Baveno VIII non-invasive portal hypertension; vectors from B8.3.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import bav, { baveno8, TEXT, ETIOLOGIES, anticipate, anticipateNash, action, pct } from "../js/calculators/liver/baveno8.js";
import { findItem, hrefFor, search, REDIRECTS } from "../js/registry.js";
import { calc } from "./helpers.js";
import { evaluate } from "../js/engine.js";

const ALL = ETIOLOGIES.map(e => e.value);
// MASLD needs a BMI (required input); tests that do not care use 25 (not obese).
const run = raw => calc(bav, raw.etiology === "masld" && raw.bmi === undefined ? { ...raw, bmi: 25 } : raw);
const lines = (interp, title) => interp.sections.find(s => s.title === title).lines;

// ---------- clinical owner test vectors (B8.3) ----------

test("B8.3: LSM 12, platelets 160 → suggestive cACLD, CSPH ruled out (every etiology)", () => {
  for (const etiology of ALL) {
    const { result, interp } = run({ lsm: 12, plt: 160, etiology });
    assert.equal(result.cacld, "suggestive", etiology);
    assert.equal(interp.band, "CSPH ruled out", etiology);
    assert.deepEqual(result.display, ["LSM 12.0 kPa: Suggestive of cACLD", "CSPH ruled out"]);
    assert.ok(lines(interp, "CSPH ruled out").includes(TEXT.csphOut));
    assert.equal(interp.action, undefined);
  }
});

test("B8.3: LSM 27, platelets 90, viral → CSPH ruled in; start a non-selective beta-blocker, preferably carvedilol", () => {
  const { result, interp } = run({ lsm: 27, plt: 90, etiology: "viral" });
  assert.equal(result.inByLsm, true);
  assert.equal(interp.band, "CSPH ruled in");
  assert.equal(interp.level, "high");
  assert.equal(interp.action, "Start a non-selective beta-blocker, preferably carvedilol.");
});

test("B8.3: LSM 27, MASLD, BMI 32, no platelets → indeterminate, with the obese MASLD line and 'Enter platelets to calculate it.'", () => {
  const { result, interp } = run({ lsm: 27, etiology: "masld", bmi: 32 });
  assert.equal(result.lsmRuleApplies, false);
  assert.equal(interp.band, "CSPH indeterminate");
  assert.deepEqual(lines(interp, "CSPH indeterminate"), [TEXT.indeterminate, `${TEXT.obese} ${TEXT.enterPlatelets}`]);
  assert.equal(TEXT.obese, "Obese MASLD (BMI 30 or more): the LSM 25 kPa rule does not apply; ANTICIPATE-NASH is used instead.");
  assert.equal(TEXT.enterPlatelets, "Enter platelets to calculate it.");
  // With platelets: no "Enter platelets" and the ANTICIPATE-NASH line.
  const withPlt = lines(run({ lsm: 27, etiology: "masld", bmi: 32, plt: 140 }).interp, "CSPH indeterminate");
  assert.ok(withPlt.includes(TEXT.obese));
  assert.ok(withPlt.some(l => l.startsWith("ANTICIPATE-NASH probability of CSPH: ")));
  // BMI exactly 30 is obese.
  assert.equal(run({ lsm: 27, etiology: "masld", bmi: 30 }).result.obeseMasld, true);
  assert.equal(run({ lsm: 27, etiology: "masld", bmi: 29.9 }).result.obeseMasld, false);
});

test("B8.3: LSM 18, SSM 60 → CSPH ruled in (every etiology, including obese MASLD)", () => {
  for (const etiology of ALL) assert.equal(run({ lsm: 18, ssm: 60, etiology }).interp.band, "CSPH ruled in", etiology);
  assert.equal(run({ lsm: 18, ssm: 60, etiology: "masld", bmi: 35 }).interp.band, "CSPH ruled in");
});

test("B8.3: LSM 18, platelets 160, SSM 35 → indeterminate; screening endoscopy avoidable if not eligible (every etiology)", () => {
  for (const etiology of ALL) {
    const { result, interp } = run({ lsm: 18, plt: 160, ssm: 35, etiology });
    assert.equal(interp.band, "CSPH indeterminate", etiology);
    assert.equal(result.avoidable, true);
    assert.deepEqual(lines(interp, "Screening endoscopy"), [TEXT.endoAlways, TEXT.endoAvoid]);
  }
});

// ---------- every rule in B3.19 ----------

test("cACLD by LSM: <10 ruled out; 10–15 suggestive; >15 highly suggestive; ≥10 repeat fasting LSM", () => {
  const c = lsm => run({ lsm, etiology: "viral" }).interp;
  assert.deepEqual(lines(c(9.9), "cACLD"), [TEXT.cacldOut]);
  assert.deepEqual(lines(c(10), "cACLD"), [TEXT.suggestive, TEXT.repeatFasting]);
  assert.deepEqual(lines(c(15), "cACLD"), [TEXT.suggestive, TEXT.repeatFasting]);
  assert.deepEqual(lines(c(15.1), "cACLD"), [TEXT.highly, TEXT.repeatFasting]);
  assert.equal(TEXT.cacldOut, "cACLD ruled out; negligible 3-year risk of decompensation.");
  assert.equal(TEXT.psvd, "LSM <10 kPa with signs of portal hypertension (varices, collaterals, splenomegaly or SSM >40 kPa): suspect vascular liver disease (portosinusoidal vascular disorder, PSVD).");
  assert.equal(TEXT.repeatFasting, "Repeat fasting LSM to confirm.");
});

test("B8.3: LSM 9.9, platelets 200 → band 'cACLD ruled out' (no CSPH result)", () => {
  const { result, interp } = run({ lsm: 9.9, plt: 200, etiology: "alcohol" });
  assert.equal(result.cacld, "out");
  assert.equal(interp.band, "cACLD ruled out");
  assert.equal(interp.level, "low");
});

test("CSPH ruled in by LSM ≥25 for viral, alcohol and non-obese MASLD; not for other etiology or obese MASLD", () => {
  for (const etiology of ["viral", "alcohol", "masld"]) {
    assert.equal(run({ lsm: 25, etiology }).interp.band, "CSPH ruled in", etiology);
    assert.equal(run({ lsm: 24.9, etiology }).interp.band, "CSPH indeterminate", etiology);
  }
  assert.equal(run({ lsm: 27, etiology: "other" }).interp.band, "CSPH indeterminate");
  assert.equal(run({ lsm: 40, etiology: "masld", bmi: 32 }).interp.band, "CSPH indeterminate");
});

test("CSPH ruled in by SSM >55 kPa (55 is not)", () => {
  assert.equal(run({ lsm: 18, ssm: 55.1, etiology: "other" }).interp.band, "CSPH ruled in");
  assert.equal(run({ lsm: 18, ssm: 55, etiology: "other" }).interp.band, "CSPH indeterminate");
});

test("B8.3: CSPH ruled out needs LSM ≤15 and platelets ≥150 (15/150 out; 15.1/150 and 15/149 indeterminate; no platelets indeterminate)", () => {
  assert.equal(run({ lsm: 15, plt: 150, etiology: "viral" }).interp.band, "CSPH ruled out");
  assert.equal(run({ lsm: 15.1, plt: 150, etiology: "viral" }).interp.band, "CSPH indeterminate");
  assert.equal(run({ lsm: 15, plt: 149, etiology: "viral" }).interp.band, "CSPH indeterminate");
  assert.equal(run({ lsm: 12, etiology: "viral" }).interp.band, "CSPH indeterminate");
});

test("B8.3: rule-out and SSM >55 both met → discordant results, no CSPH conclusion and no treatment line; SSM 55 → ruled out", () => {
  for (const etiology of ALL) {
    const { result, interp } = run({ lsm: 12, plt: 160, ssm: 56, etiology });
    assert.equal(result.csph, "discordant", etiology);
    assert.equal(interp.band, "Discordant results");
    assert.equal(lines(interp, "Discordant results")[0], TEXT.discordant);
    assert.equal(interp.action, undefined);
    assert.ok(!JSON.stringify(interp).includes("CSPH ruled"), "no CSPH conclusion");
    assert.ok(!JSON.stringify(interp).includes(TEXT.treat), "no treatment line");
  }
  assert.equal(TEXT.discordant, "Discordant results: rule-out (LSM 15 or less and platelets 150 or more) and a rule-in criterion both met. Consider HVPG or specialist review.");
  assert.equal(run({ lsm: 12, plt: 160, ssm: 55, etiology: "viral" }).interp.band, "CSPH ruled out");
  // SSM >55 without the rule-out: ruled in.
  assert.equal(run({ lsm: 15.1, plt: 160, ssm: 56, etiology: "viral" }).interp.band, "CSPH ruled in");
  assert.equal(run({ lsm: 12, plt: 149, ssm: 56, etiology: "viral" }).interp.band, "CSPH ruled in");
});

test("LSM <10 kPa with varices, collaterals, splenomegaly or SSM >40 kPa: suspect vascular liver disease (statements 1.6, 8.44)", () => {
  for (const extra of [{ varices: true }, { collaterals: true }, { splenomegaly: true }, { ssm: 40.1 }]) {
    const { result, interp } = run({ lsm: 9.9, etiology: "viral", plt: 200, ...extra });
    assert.equal(result.csph, "vascular", JSON.stringify(extra));
    assert.equal(interp.band, "Suspect vascular liver disease");
    assert.equal(interp.level, "high");
    assert.deepEqual(lines(interp, "cACLD"), [TEXT.cacldSigns]);
    assert.deepEqual(lines(interp, "Suspect vascular liver disease"), [TEXT.psvd, TEXT.noCacldRules]);
    assert.deepEqual(lines(interp, "Screening endoscopy"), [TEXT.psvdEndo]);
    assert.equal(interp.action, undefined, "no action line");
    assert.ok(!JSON.stringify(interp.sections).includes("ANTICIPATE"), "no ANTICIPATE");
  }
  assert.equal(TEXT.cacldSigns, "LSM <10 kPa, but signs of portal hypertension are present: the negligible-risk rule does not apply.");
  assert.equal(TEXT.noCacldRules, "The CSPH rules for cACLD do not apply.");
  assert.equal(TEXT.psvdEndo, "Suspected PSVD: the LSM-based endoscopy criteria do not apply; refer to an expert centre in vascular liver disease.");
  // SSM exactly 40 and platelets under 150 alone do not trigger it.
  assert.equal(run({ lsm: 9.9, etiology: "viral", ssm: 40 }).interp.band, "cACLD ruled out");
  assert.equal(run({ lsm: 9.9, etiology: "viral", plt: 90 }).interp.band, "cACLD ruled out");
  assert.deepEqual(bav.inputs.filter(i => i.type === "checkbox").map(i => i.label), [
    "Varices on endoscopy (esophageal or gastric)", "Portosystemic collaterals on imaging (CT, MRI or ultrasound)", "Splenomegaly on imaging"]);
});

test("other etiology: LSM 25 kPa line shown unless the band is 'CSPH probable'; SSM >55 still rules in", () => {
  // No platelets: indeterminate, enter-platelets line, LSM 25 line.
  let o = run({ lsm: 27, etiology: "other" });
  assert.equal(o.interp.band, "CSPH indeterminate");
  assert.deepEqual(lines(o.interp, "CSPH indeterminate"), [TEXT.indeterminate, TEXT.enterPlateletsAnticipate, TEXT.other]);
  assert.equal(TEXT.other, "LSM 25 kPa or more suggests CSPH, but this rule is validated only in viral, alcohol and non-obese MASLD; confirm with SSM or HVPG.");
  assert.deepEqual(lines(run({ lsm: 24.9, etiology: "other" }).interp, "CSPH indeterminate"), [TEXT.indeterminate, TEXT.enterPlateletsAnticipate]);
  assert.ok(!JSON.stringify(run({ lsm: 27, etiology: "viral" }).interp).includes(TEXT.other));
  // SSM >55 rules in for other etiology, with the LSM 25 line.
  o = run({ lsm: 27, ssm: 60, etiology: "other" });
  assert.deepEqual(lines(o.interp, "CSPH ruled in"), [TEXT.csphIn, TEXT.enterPlateletsAnticipate, TEXT.other]);
  assert.ok(!Object.values(TEXT).some(t => /not validated for other etiologies/.test(t)), "0.16.0 line removed");
});

test("B8.3: screening endoscopy avoidable at LSM <20 and platelets ≥150 (Baveno VI criteria) or SSM <40", () => {
  const e = raw => lines(run({ etiology: "viral", ...raw }).interp, "Screening endoscopy");
  assert.deepEqual(e({ lsm: 19.9, plt: 150, eligible: "no" }), [TEXT.endoAlways, TEXT.endoAvoid]);
  assert.deepEqual(e({ lsm: 20, plt: 150, eligible: "no" }), [TEXT.endoAlways, TEXT.endoNeeded]);
  assert.deepEqual(e({ lsm: 19.9, plt: 149, eligible: "no" }), [TEXT.endoAlways, TEXT.endoNeeded]);
  assert.deepEqual(e({ lsm: 22, ssm: 39.9 }), [TEXT.endoAlways, TEXT.endoAvoid]);
  assert.deepEqual(e({ lsm: 22, ssm: 40 }), [TEXT.endoAlways]);
  assert.equal(TEXT.endoNeeded, "Not eligible: screening endoscopy. No varices: repeat upper endoscopy in 2 years (active etiology) or 3 years (etiology removed or suppressed).");
  assert.equal(TEXT.endoAlways, "Screening endoscopy only if not eligible for carvedilol or a non-selective beta-blocker; patients on these drugs do not need screening endoscopy.");
  assert.ok(TEXT.endoAvoid.includes("Baveno VI criteria"));
});

test("eligibility: eligible (yes) or unknown never adds the 'Not eligible: screening endoscopy' line", () => {
  for (const eligible of [undefined, "yes"]) {
    const raw = { lsm: 22, etiology: "viral", plt: 100 };
    if (eligible) raw.eligible = eligible;
    assert.deepEqual(lines(run(raw).interp, "Screening endoscopy"), [TEXT.endoAlways]);
  }
});

test("rule of five: the highest of 10, 15, 20, 25 kPa reached", () => {
  const r5 = lsm => lines(run({ lsm, etiology: "viral" }).interp, "Rule of five");
  assert.deepEqual(r5(9.9), [TEXT.ruleOfFive, "This LSM: below 10 kPa."]);
  assert.deepEqual(r5(10), [TEXT.ruleOfFive, "This LSM: ≥10 kPa."]);
  assert.deepEqual(r5(19.9), [TEXT.ruleOfFive, "This LSM: ≥15 kPa."]);
  assert.deepEqual(r5(20), [TEXT.ruleOfFive, "This LSM: ≥20 kPa."]);
  assert.deepEqual(r5(30), [TEXT.ruleOfFive, "This LSM: ≥25 kPa."]);
  assert.equal(TEXT.ruleOfFive, "Rule of five: LSM 10, 15, 20, 25 kPa = progressively higher risk of decompensation and liver-related death.");
});

test("notes always shown: repeat non-invasive tests every 12 months, and the stages of cirrhosis", () => {
  const { interp } = run({ lsm: 12, etiology: "viral" });
  assert.deepEqual(interp.notes, [TEXT.repeatYearly, TEXT.stages, TEXT.hcc]);
  assert.equal(TEXT.hcc, "With HCC and macrovascular invasion, non-invasive tests for CSPH may not apply.");
  assert.equal(TEXT.repeatYearly, "Repeat non-invasive tests every 12 months in cACLD; the most recent value guides decisions.");
  assert.ok(TEXT.stages.startsWith("Stages of cirrhosis (Baveno VIII): compensated without or with CSPH; decompensated (overt ascites, variceal bleeding, overt HE grade 2 or more); further decompensation; recompensation"));
  assert.ok(TEXT.stages.includes("for 6 months or more; Child-Pugh A5/A6"));
});

test("inputs: BMI (kg/m², 10 to 80) shown and required only for MASLD; platelets, SSM and eligibility optional; old ids ignored", () => {
  const bmi = bav.inputs.find(i => i.id === "bmi");
  assert.deepEqual([bmi.type, bmi.unit, bmi.min, bmi.max, bmi.optional], ["number", "kg/m²", 10, 80, undefined]);
  assert.equal(bmi.showIf({ etiology: "masld" }), true);
  for (const e of ["viral", "alcohol", "other"]) assert.equal(bmi.showIf({ etiology: e }), false);
  assert.ok(evaluate(bav, { lsm: 20, etiology: "masld" }).missing.includes("BMI"), "BMI required for MASLD");
  assert.deepEqual(evaluate(bav, { lsm: 20, etiology: "viral" }).missing, []);
  for (const id of ["plt", "ssm", "eligible"]) assert.equal(bav.inputs.find(i => i.id === id).optional, true, id);
  assert.ok(!bav.inputs.some(i => i.id === "obese" || i.id === "signs"));
  assert.deepEqual(ETIOLOGIES.map(e => e.label), ["Viral", "Alcohol", "MASLD", "Other"]);
  // Saved values for the old ids obese and signs are ignored.
  assert.equal(run({ lsm: 27, etiology: "masld", bmi: 25, obese: true }).interp.band, "CSPH ruled in");
  assert.equal(run({ lsm: 9.9, etiology: "viral", signs: true }).interp.band, "cACLD ruled out");
  assert.ok(bav.use.endsWith("For compensated patients only (no current or past ascites, variceal bleeding or overt hepatic encephalopathy)."));
});

test("pure rules agree with the calculator", () => {
  assert.deepEqual(baveno8({ lsm: 27, etiology: "viral", plt: 90 }).csph, "in");
  assert.deepEqual(baveno8({ lsm: 12, etiology: "other", plt: 160 }).csph, "out");
});

// ---------- old id and name ----------

test("old id baveno7 opens the Baveno VIII calculator; search 'Baveno VII' and 'Baveno VIII' find it", () => {
  assert.equal(findItem("baveno8"), bav);
  assert.equal(hrefFor("baveno7"), "#/calc/baveno8");
  assert.ok(REDIRECTS.some(r => r.id === "baveno7" && r.redirect.calc === "baveno8"));
  const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  assert.match(app, /if \(REDIRECTS\.some\(r => r\.id === id && r\.redirect\.calc\)\) \{ location\.replace\(hrefFor\(id\)\); return; \}/);
  assert.equal(search("Baveno VIII")[0].id, "baveno8");
  assert.ok(search("Baveno VII").some(i => i.id === "baveno8"));
  assert.equal(bav.name, "Baveno VIII non-invasive portal hypertension");
  assert.equal(bav.references[0].url, "https://pubmed.ncbi.nlm.nih.gov/42624290/");
});

test("'Baveno VII' appears nowhere in the app or SPEC.md (Baveno VI kept where cited); CHANGELOG history is kept", () => {
  const ROOT = new URL("..", import.meta.url).pathname;
  const walk = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
  const files = ["js", "content", "css"].flatMap(d => walk(join(ROOT, d))).concat([join(ROOT, "index.html"), join(ROOT, "SPEC.md")]);
  const hits = files.filter(f => /Baveno VII(?!I)/.test(readFileSync(f, "utf8"))).map(f => f.slice(ROOT.length));
  assert.deepEqual(hits, []);
  assert.ok(/Baveno VI criteria/.test(readFileSync(join(ROOT, "js/calculators/liver/baveno8.js"), "utf8")));
});

test("PSVD is spelled 'portosinusoidal vascular disorder' everywhere (Baveno VIII)", () => {
  const ROOT = new URL("..", import.meta.url).pathname;
  const walk = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
  const files = ["js", "content"].flatMap(d => walk(join(ROOT, d))).concat([join(ROOT, "SPEC.md")]);
  assert.deepEqual(files.filter(f => /porto-sinusoidal/i.test(readFileSync(f, "utf8"))).map(f => f.slice(ROOT.length)), []);
  assert.ok(readFileSync(join(ROOT, "SPEC.md"), "utf8").includes("portosinusoidal vascular disorder, PSVD"));
});

// ---------- ANTICIPATE and ANTICIPATE-NASH (statements 1.14, 1.16a), varices and collaterals (Fig. 2, statement 3.2d) ----------

const model = interp => interp.sections[1].lines.find(l => /^ANTICIPATE/.test(l));

test("ANTICIPATE worked examples (viral): 71% indeterminate, 79% ruled in, 80% ruled in, 64% with platelets capped and ruled in by LSM ≥25", () => {
  const cases = [
    [{ lsm: 20, plt: 100 }, 71, "CSPH indeterminate"],
    [{ lsm: 20, plt: 80 }, 79, "CSPH ruled in"],
    [{ lsm: 18, plt: 60 }, 80, "CSPH ruled in"],
    [{ lsm: 25, plt: 200 }, 64, "CSPH ruled in"]
  ];
  for (const [raw, p, band] of cases) {
    const { result, interp } = run({ etiology: "viral", ...raw });
    assert.equal(result.model, "ANTICIPATE");
    assert.equal(Math.round(result.prob * 100), p, JSON.stringify(raw));
    assert.equal(interp.band, band, JSON.stringify(raw));
    assert.equal(model(interp), `ANTICIPATE probability of CSPH: ${p}% (75% or more rules in CSPH).`);
    assert.ok(interp.copy.endsWith(`; ANTICIPATE ${p}%`));
  }
  // LSM 25, platelets 200: platelets enter as 150; ruled in by LSM ≥25, not by the model.
  const r = run({ etiology: "viral", lsm: 25, plt: 200 }).result;
  assert.equal(r.prob, anticipate(25, 150));
  assert.deepEqual([r.inByLsm, r.inByModel], [true, false]);
  assert.equal(run({ etiology: "viral", lsm: 20, plt: 80 }).result.breakdown[1].value, "79%: Yes");
  assert.equal(run({ etiology: "viral", lsm: 20, plt: 100 }).result.breakdown[1].value, "71%: No");
});

test("ANTICIPATE formula: logit = −6.3320165 + 3.1001014 × ln(LSM) − 0.020481545 × min(platelets, 150)", () => {
  const logit = -6.3320165 + 3.1001014 * Math.log(20) - 0.020481545 * 100;
  assert.equal(anticipate(20, 100), 1 / (1 + Math.exp(-logit)));
  assert.equal(anticipate(20, 400), anticipate(20, 150));
});

test("ANTICIPATE-NASH worked examples: MASLD BMI 35 → 68% indeterminate; BMI 32 → 76% ruled in; BMI 28 uses ANTICIPATE → 83% ruled in", () => {
  let o = run({ etiology: "masld", bmi: 35, lsm: 25, plt: 100 });
  assert.equal(o.result.model, "ANTICIPATE-NASH");
  assert.equal(Math.round(o.result.prob * 100), 68);
  assert.equal(o.interp.band, "CSPH indeterminate");
  assert.equal(model(o.interp), "ANTICIPATE-NASH probability of CSPH: 68% (75% or more rules in CSPH).");
  assert.deepEqual(o.interp.sections[1].lines, [TEXT.indeterminate, model(o.interp), TEXT.obese]);
  o = run({ etiology: "masld", bmi: 32, lsm: 25, plt: 80 });
  assert.equal(Math.round(o.result.prob * 100), 76);
  assert.equal(o.interp.band, "CSPH ruled in");
  assert.ok(o.interp.copy.endsWith("; ANTICIPATE-NASH 76%"));
  o = run({ etiology: "masld", bmi: 28, lsm: 25, plt: 100 });
  assert.equal(o.result.model, "ANTICIPATE");
  assert.equal(Math.round(o.result.prob * 100), 83);
  assert.equal(o.interp.band, "CSPH ruled in");
  // ANTICIPATE-NASH has no platelet cap.
  assert.ok(anticipateNash(25, 32, 200) < anticipateNash(25, 32, 150));
  const logit = -3.9529402 + 2.2835809 * Math.log(25) - 0.033777725 * 35 - 0.014490895 * 100;
  assert.equal(anticipateNash(25, 35, 100), 1 / (1 + Math.exp(-logit)));
});

test("the 75% cut-off uses the unrounded probability", () => {
  // Find an LSM where ANTICIPATE rounds to 75% but is below 0.75, and one just at or above 0.75.
  let lo = null, hi = null;
  for (let l = 1000; l <= 4000; l++) {
    const p = anticipate(l / 100, 80);
    if (p < 0.75 && Math.round(p * 100) === 75 && !lo) lo = l / 100;
    if (p >= 0.75 && !hi) hi = l / 100;
  }
  assert.ok(lo && hi);
  assert.equal(run({ etiology: "viral", lsm: lo, plt: 80 }).interp.band, "CSPH indeterminate");
  assert.equal(run({ etiology: "viral", lsm: hi, plt: 80 }).interp.band, "CSPH ruled in");
  assert.equal(TEXT.rounding, "Rules applied to the values as entered. ANTICIPATE probability shown as a whole percent; the 75% cut-off is applied to the unrounded value.");
});

test("other etiology, LSM 25, platelets 80: ANTICIPATE (same formula, platelets capped) 88%, CSPH probable", () => {
  const { result, interp } = run({ etiology: "other", lsm: 25, plt: 80 });
  assert.equal(result.model, "ANTICIPATE");
  assert.equal(result.prob, anticipate(25, 80));
  assert.equal(Math.round(result.prob * 100), 88);
  assert.equal(interp.band, "CSPH probable");
  assert.equal(result.breakdown[1].value, "88%: Yes");
  assert.equal(run({ etiology: "other", lsm: 20, plt: 400 }).result.prob, anticipate(20, 150));
});

test("no ANTICIPATE below 10 kPa or without platelets ('Needs platelets')", () => {
  assert.equal(run({ etiology: "viral", lsm: 9.9, plt: 60 }).result.prob, null);
  assert.equal(run({ etiology: "viral", lsm: 9.9, plt: 60 }).result.breakdown[1].value, "Not applicable");
  assert.equal(run({ etiology: "viral", lsm: 20 }).result.breakdown[1].value, "Needs platelets");
});

test("varices or collaterals with LSM ≥10 kPa rule in CSPH, even with the rule-out met (not discordant); persistence line shown", () => {
  let o = run({ etiology: "alcohol", lsm: 14, plt: 160, varices: true });
  assert.equal(o.result.outRule, true);
  assert.equal(o.interp.band, "CSPH ruled in");
  assert.ok(lines(o.interp, "CSPH ruled in").includes(TEXT.persist));
  assert.equal(TEXT.persist, "Varices and collaterals are generally signs of CSPH but may persist after the etiology is cured or controlled despite resolution of CSPH.");
  assert.equal(o.interp.action, TEXT.treat);
  o = run({ etiology: "viral", lsm: 12, collaterals: true });
  assert.equal(o.interp.band, "CSPH ruled in");
  assert.ok(lines(o.interp, "CSPH ruled in").includes(TEXT.persist));
  assert.deepEqual(o.result.breakdown.slice(3, 5), [{ item: "Varices on endoscopy", value: "No" }, { item: "Portosystemic collaterals on imaging", value: "Yes" }]);
  // Varices with the rule-out and SSM >55: still ruled in, not discordant.
  assert.equal(run({ etiology: "viral", lsm: 12, plt: 160, ssm: 60, varices: true }).interp.band, "CSPH ruled in");
});

test("splenomegaly alone does not rule in CSPH (LSM ≥10)", () => {
  assert.equal(run({ etiology: "viral", lsm: 12, plt: 160, splenomegaly: true }).interp.band, "CSPH ruled out");
  assert.equal(run({ etiology: "viral", lsm: 20, splenomegaly: true }).interp.band, "CSPH indeterminate");
});

test("LSM 8 with splenomegaly or varices: suspect vascular liver disease, not CSPH ruled in, no treatment line", () => {
  for (const box of ["splenomegaly", "varices"]) {
    const { interp } = run({ etiology: "viral", lsm: 8, [box]: true });
    assert.equal(interp.band, "Suspect vascular liver disease", box);
    assert.notEqual(interp.band, "CSPH ruled in");
    assert.equal(interp.action, undefined);
  }
});

test("existing discordant example unchanged: LSM 15, platelets 150, SSM 60", () => {
  const { result, interp } = run({ etiology: "viral", lsm: 15, plt: 150, ssm: 60 });
  assert.equal(result.inByModel, false);
  assert.equal(interp.band, "Discordant results");
  assert.equal(interp.action, undefined);
});

test("references include ANTICIPATE (Abraldes 2016) and ANTICIPATE-NASH (Pons 2021) with exact PubMed links", () => {
  assert.deepEqual(bav.references.map(r => r.url), ["https://pubmed.ncbi.nlm.nih.gov/42624290/", "https://pubmed.ncbi.nlm.nih.gov/27639071/", "https://pubmed.ncbi.nlm.nih.gov/33982942/"]);
});

// ---------- 0.17.0: cACLD ruled out, vascular liver disease, other-etiology ANTICIPATE, not eligible, varices, splenomegaly ----------

const endoSection = interp => interp.sections.find(x => x.title === "Screening endoscopy");

test("viral, LSM 8 (with or without platelets 200 or 120): 'cACLD ruled out', no screening-endoscopy section, no action", () => {
  for (const extra of [{}, { plt: 200 }, { plt: 120 }]) {
    const { interp } = run({ etiology: "viral", lsm: 8, ...extra });
    assert.equal(interp.band, "cACLD ruled out", JSON.stringify(extra));
    assert.equal(interp.level, "low");
    assert.deepEqual(lines(interp, "cACLD ruled out"), [TEXT.cacldOutCsph]);
    assert.equal(endoSection(interp), undefined);
    assert.equal(interp.action, undefined);
    assert.ok(!/CSPH ruled|CSPH indeterminate|ANTICIPATE/.test(JSON.stringify(interp.sections)));
  }
  assert.equal(TEXT.cacldOutCsph, "The CSPH rules for cACLD do not apply; repeat non-invasive tests according to the etiology.");
});

test("viral, LSM 8: SSM 60 or 45 → suspect vascular liver disease, no action; SSM 38 → cACLD ruled out", () => {
  for (const ssm of [60, 45]) {
    const { interp } = run({ etiology: "viral", lsm: 8, ssm });
    assert.equal(interp.band, "Suspect vascular liver disease", String(ssm));
    assert.equal(interp.action, undefined);
  }
  assert.equal(run({ etiology: "viral", lsm: 8, ssm: 38 }).interp.band, "cACLD ruled out");
});

test("other, LSM 8, splenomegaly: suspect vascular liver disease; negligible-risk line replaced; PSVD endoscopy line", () => {
  const { interp } = run({ etiology: "other", lsm: 8, splenomegaly: true });
  assert.equal(interp.band, "Suspect vascular liver disease");
  assert.deepEqual(lines(interp, "cACLD"), [TEXT.cacldSigns]);
  assert.ok(!JSON.stringify(interp).includes(TEXT.cacldOut));
  assert.deepEqual(lines(interp, "Screening endoscopy"), [TEXT.psvdEndo]);
  assert.equal(interp.copy, "Baveno VIII (LSM 8.0 kPa): signs of portal hypertension; Suspect vascular liver disease");
});

test("other, LSM 25, platelets 105, splenomegaly: CSPH probable, ANTICIPATE 82%, carvedilol-reasonable action, splenomegaly line, no LSM 25 line", () => {
  const { result, interp } = run({ etiology: "other", lsm: 25, plt: 105, splenomegaly: true });
  assert.equal(interp.band, "CSPH probable");
  assert.equal(interp.level, "high");
  assert.equal(pct(result.prob), 82);
  assert.deepEqual(lines(interp, "CSPH probable"), ["ANTICIPATE probability of CSPH: 82% (75% or more rules in CSPH).", TEXT.probable, TEXT.splenomegaly]);
  assert.equal(TEXT.probable, "Statement 1.16a has no etiology limit, but ANTICIPATE was built mainly in viral and alcohol cACLD; confirm with SSM >55 kPa, collaterals on imaging or varices on endoscopy where possible.");
  assert.equal(interp.action, "Carvedilol is reasonable (preferred non-selective beta-blocker); confirm with SSM >55 kPa, collaterals on imaging or varices on endoscopy where possible.");
  assert.ok(!JSON.stringify(interp).includes(TEXT.other));
});

test("other, LSM 25: platelets 130 → indeterminate 73%; with collaterals → ruled in, carvedilol; LSM 30 no platelets → enter-platelets line", () => {
  let o = run({ etiology: "other", lsm: 25, plt: 130 });
  assert.equal(o.interp.band, "CSPH indeterminate");
  assert.equal(pct(o.result.prob), 73);
  assert.ok(lines(o.interp, "CSPH indeterminate").includes("ANTICIPATE probability of CSPH: 73% (75% or more rules in CSPH)."));
  o = run({ etiology: "other", lsm: 25, plt: 105, collaterals: true });
  assert.equal(o.interp.band, "CSPH ruled in");
  assert.equal(o.interp.action, TEXT.treat);
  o = run({ etiology: "other", lsm: 30 });
  assert.equal(o.interp.band, "CSPH indeterminate");
  assert.ok(lines(o.interp, "CSPH indeterminate").includes("Enter platelets to calculate ANTICIPATE."));
});

test("not eligible for a beta-blocker (statements 1.19, 3.19): endoscopy and band ligation, or band ligation with varices, or avoid", () => {
  let o = run({ etiology: "viral", lsm: 20, plt: 80, eligible: "no" });
  assert.equal(o.interp.band, "CSPH ruled in");
  assert.equal(o.interp.action, "Not eligible for a beta-blocker: endoscopy to screen for varices; large varices (esophageal or GOV1) need endoscopic band ligation.");
  assert.ok(!JSON.stringify(o.interp).includes(TEXT.treat));
  o = run({ etiology: "viral", lsm: 30, varices: true, eligible: "no" });
  assert.equal(o.interp.band, "CSPH ruled in");
  assert.equal(o.interp.action, "Not eligible for a beta-blocker: large varices (esophageal or GOV1) need endoscopic band ligation.");
  assert.deepEqual(lines(o.interp, "Screening endoscopy"), [TEXT.varicesFound, TEXT.notEligibleEvl]);
  // Statement 1.19: avoidance criteria apply to every non-eligible patient, whatever the CSPH status.
  o = run({ etiology: "viral", lsm: 18, plt: 160, ssm: 60, eligible: "no" });
  assert.equal(o.interp.band, "CSPH ruled in");
  assert.equal(o.interp.action, "Not eligible for a beta-blocker: screening endoscopy can be avoided (LSM <20 kPa and platelets ≥150, or SSM <40 kPa); repeat non-invasive tests in 12 months.");
  assert.deepEqual(lines(o.interp, "Screening endoscopy"), [TEXT.endoAlways, TEXT.endoAvoid]);
  assert.ok(!JSON.stringify(o.interp).includes(TEXT.notEligibleScreen) && !JSON.stringify(o.interp).includes(TEXT.endoNeeded), "no conflicting lines");
  // Eligible yes or not answered: unchanged.
  for (const eligible of ["yes", undefined]) assert.equal(run({ etiology: "viral", lsm: 20, plt: 80, ...(eligible ? { eligible } : {}) }).interp.action, TEXT.treat);
  // CSPH probable, not eligible: same rule.
  assert.equal(run({ etiology: "other", lsm: 25, plt: 105, eligible: "no" }).interp.action, TEXT.notEligibleScreen);
  // No action for bands other than ruled in or probable.
  for (const csph of ["out", "indeterminate", "discordant", "vascular", "cacldOut"]) assert.equal(action({ csph, eligible: "no" }), undefined, csph);
});

test("varices ticked (LSM ≥10): endoscopy section shows only 'Varices already found', not 'can be avoided'", () => {
  const { interp } = run({ etiology: "viral", lsm: 14, plt: 160, varices: true });
  assert.equal(interp.band, "CSPH ruled in");
  assert.deepEqual(lines(interp, "Screening endoscopy"), ["Varices already found on endoscopy: screening endoscopy not needed."]);
  assert.ok(!JSON.stringify(interp).includes(TEXT.endoAvoid));
});

test("SSM rule-in stays strictly above 55 kPa; splenomegaly line does not change the band; discordant unchanged; notes include HCC", () => {
  assert.equal(run({ etiology: "viral", lsm: 18, plt: 160, ssm: 55 }).interp.band, "CSPH indeterminate");
  const s = run({ etiology: "viral", lsm: 18, plt: 160, splenomegaly: true }).interp;
  assert.equal(s.band, "CSPH indeterminate");
  assert.ok(lines(s, "CSPH indeterminate").includes("Splenomegaly is a non-specific sign of portal hypertension and does not rule in CSPH."));
  assert.equal(run({ etiology: "viral", lsm: 14, plt: 160, ssm: 60 }).interp.band, "Discordant results");
  assert.ok(run({ etiology: "viral", lsm: 12 }).interp.notes.includes("With HCC and macrovascular invasion, non-invasive tests for CSPH may not apply."));
});
