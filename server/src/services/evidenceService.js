import { buildBlindText, checkVerdicts } from "../matching/evidence.js";
import { EvidenceAnswer } from "../models/EvidenceAnswer.js";
import { judgeEvidence } from "./aiClient.js";
import { hashText } from "./candidateText.js";

const BATCH_SIZE = 5;
const INSTRUCTIONS_VERSION = 1; // make this 2 when the instructions in ai/app/agents/evidence_reader.py change

function toBatches(items) {
  const batches = [];
  for (let i = 0; i < items.length; i += BATCH_SIZE) batches.push(items.slice(i, i + BATCH_SIZE));
  return batches;
}

// AI sees r1, r2 and c1, c2 instead of our real ids: shorter, and it cannot mistype them.
async function askAi(requirements, batch) {
  const answer = await judgeEvidence({
    requirements: requirements.map(({ label }, i) => ({ id: `r${i + 1}`, label })),
    candidates: batch.map(({ blindText }, i) => ({ id: `c${i + 1}`, text: blindText })),
  });

  return batch.flatMap(({ key }, i) => {
    const found = answer.candidates.find(({ candidate_id }) => candidate_id === `c${i + 1}`);
    const verdicts = (found?.verdicts ?? []).flatMap(({ requirement_id, verdict, quote }) => {
      const position = requirements.findIndex((_, r) => requirement_id === `r${r + 1}`);
      return position < 0 ? [] : [{ position, verdict, quote }];
    });
    // When AI skipped this person or a requirement, we do not save it, so it is asked again next time.
    return new Set(verdicts.map(({ position }) => position)).size === requirements.length ? [{ key, verdicts }] : [];
  });
}

/**
 * Lets AI read up to 5 people at a time and returns the checked evidence for each candidate id.
 * Every answer is saved at once, so after an error the next try carries on where this one stopped.
 */
export async function readEvidence(role, candidates) {
  const labels = role.requirements.map(({ label }) => label);
  const people = candidates.map((candidate) => {
    const blindText = buildBlindText(candidate);
    return { candidate, blindText, key: hashText(JSON.stringify([INSTRUCTIONS_VERSION, labels, blindText])) };
  });

  const saved = await EvidenceAnswer.find({ key: { $in: people.map(({ key }) => key) } }).lean();
  const answers = new Map(saved.map(({ key, verdicts }) => [key, verdicts]));

  const batches = toBatches(people.filter(({ key }) => !answers.has(key)));
  for (const batch of batches) {
    for (const { key, verdicts } of await askAi(role.requirements, batch)) {
      await EvidenceAnswer.updateOne({ key }, { $setOnInsert: { verdicts } }, { upsert: true });
      answers.set(key, verdicts);
    }
  }

  const evidence = new Map();
  for (const { candidate, blindText, key } of people) {
    if (!answers.has(key)) continue; // AI left this person out, so they keep their first score
    const verdicts = answers.get(key).map(({ position, verdict, quote }) => ({
      requirementId: role.requirements[position].id,
      verdict,
      quote,
    }));
    evidence.set(
      String(candidate._id),
      checkVerdicts(verdicts, { requirements: role.requirements, candidate, blindText }),
    );
  }
  return { evidence, aiCalls: batches.length };
}
