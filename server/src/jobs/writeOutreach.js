import { Outreach } from "../models/Outreach.js";
import { judgeClaims } from "../outreach/rules.js";
import { AiError, checkOutreach, draftOutreach } from "../services/aiClient.js";
import { afterRuleCheck, queueCheck } from "../services/outreachService.js";

// AI gets the id and the text of each fact, and nothing else about the person.
const forAi = (facts) => facts.map(({ id, text }) => ({ id, text }));

const findWaiting = (ids, work) => Outreach.find({ _id: { $in: ids }, work }).sort({ step: 1 }).lean();

/** Writes all emails of one person in one AI call, and runs the first check on them. */
export async function writeMessages({ payload }) {
  const messages = await findWaiting(payload.ids, "writing");
  if (!messages.length) return { written: 0 };

  const [{ facts, tone }] = messages;
  const drafts = await draftOutreach({ facts: forAi(facts), tone, steps: messages.map(({ step }) => step) });

  const toCheck = [];
  for (const message of messages) {
    const { subject, body } = drafts.get(message.step);
    const saved = await Outreach.findOneAndUpdate(
      { _id: message._id, version: message.version, work: "writing" },
      {
        $set: { subject, body, ...afterRuleCheck({ ...message, subject, body }) },
        $inc: { version: 1 },
        $unset: { problem: 1 },
      },
      { returnDocument: "after" },
    ).lean();
    if (saved?.work === "checking") toCheck.push(saved);
  }
  if (toCheck.length) await queueCheck(toCheck);
  return { written: messages.length };
}

/** Asks AI which claims are not in the facts. A text that changed in the meantime has its own newer check. */
export async function checkMessages({ payload }) {
  const versions = new Map(payload.messages.map(({ id, version }) => [String(id), version]));
  const waiting = await findWaiting([...versions.keys()], "checking");
  const messages = waiting.filter(({ _id, version }) => versions.get(String(_id)) === version);
  if (!messages.length) return { checked: 0 };

  const [{ facts }] = messages;
  const answers = await checkOutreach({
    facts: forAi(facts),
    messages: messages.map(({ step, subject, body }) => ({ step, subject, body })),
  });
  // Every email names a job, so one without any claim was not really read.
  if (messages.some(({ step }) => !answers.get(step).claims.length)) {
    throw new AiError("AI_BAD_ANSWER", "The AI did not read the whole email.");
  }

  await Outreach.bulkWrite(
    messages.map(({ _id, version, step }) => {
      const { problems, factsUsed } = judgeClaims(answers.get(step).claims, facts);
      const checks = { passed: !problems.length, issues: problems.map((text) => ({ kind: "claim", text })) };
      return {
        updateOne: {
          filter: { _id, version, work: "checking" },
          update: { $set: { checks, factsUsed, work: null }, $unset: { problem: 1 } },
        },
      };
    }),
  );
  return { checked: messages.length };
}

/** Tells the screen why it takes longer. After the last try the recruiter can start it again. */
export async function noteOutreachProblem({ type, payload }, error, isTryingAgain) {
  const isWriting = type === "write_outreach";
  const update = { $set: { problem: error, ...(!isTryingAgain && { work: null }) } };
  const targets = isWriting
    ? [{ _id: { $in: payload.ids }, work: "writing" }]
    : payload.messages.map(({ id, version }) => ({ _id: id, version, work: "checking" }));
  if (targets.length) await Outreach.updateMany({ $or: targets }, update);
}
