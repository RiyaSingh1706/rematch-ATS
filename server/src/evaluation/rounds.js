/**
 * Rounds 1 and 2 used the same 30 people, and we changed the score because of them. So they can not test that score.
 * Round 3 has new people, 20 for each role. Everything about it was fixed before anybody was graded:
 * the people, the question for the grader, the rankings, and NDCG@10 as the main measure.
 * Its result stays, good or bad. Do not tune the score on it and do not grade the same people again.
 */
export const CURRENT_ROUND = 3;
export const EARLIER_ROUNDS = [1, 2];
export const FIRST_ROUND = 1;
