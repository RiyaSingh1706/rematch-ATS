# Evaluation

Back to the [README](../README.md).

Does Rematch find better people than a simple search? The Evaluation page in the app compares five ways of ranking with the grades of a person.

## How the test works

- **People:** 100 made-up people, 20 for each of 5 roles. They were made after the score was finished, and the score was not changed for them. A test in the code makes sure that they stay the same.
- **Question:** "Can this person do this job?", from 0 (no) to 3 (great). The grader sees the work, the skills and the years, but no name, college or score.
- **Order of things:** the people, the question, the rankings and the main measure (NDCG@10) were fixed first. Then came the grading. The results stayed hidden until all 100 grades were there, and then the grades were locked.

## Results

| Way of ranking | NDCG@10 | Precision@5 | Recall@10 | Wrong people in the top 10s |
|---|---|---|---|---|
| Keyword search | 0.67 | 0.64 | 0.67 | 17 of 50 |
| Search by meaning | 0.67 | 0.68 | 0.66 | 18 of 50 |
| **Rematch** | **0.91** | **0.92** | **0.86** | **8 of 50** |
| Rematch, without AI reading | 0.92 | 0.96 | 0.88 | 7 of 50 |
| Rematch, without AI or proof | 0.73 | 0.68 | 0.73 | 15 of 50 |

Rematch for each role:

| Role | NDCG@10 | Precision@5 | Recall@10 | Good people |
|---|---|---|---|---|
| Senior Backend Engineer | 0.81 | 0.80 | 1.00 | 7 of 20 |
| Frontend Engineer | 0.97 | 1.00 | 0.71 | 14 of 20 |
| Data Engineer | 0.87 | 0.80 | 0.89 | 9 of 20 |
| Platform Engineer | 0.95 | 1.00 | 0.80 | 10 of 20 |
| Product Manager, Growth | 0.96 | 1.00 | 0.90 | 10 of 20 |

## What we learned

- **Proof matters most.** In the last row of the first table, a skill that is only listed counts as much as real work. That costs more than any other change.
- **Reading by AI did not improve the order here.** The difference between 0.91 and 0.92 is too small to mean anything. AI still finds the quotes that a recruiter can check, and the made-up resumes often name the skill, which makes it easy to find without AI.
- **A new name or college changes nothing.** All 100 people got another name, email, phone number and college, and no score changed.

## Where it is wrong

- **Too high:** Ananya Iyer, place 1 for Senior Backend Engineer with a fit of 95, and graded 1. Every must-have is in their work, but they have about 3 years and the role asks for 4. Too few years cost very little in the score.
- **Too low:** Pranav Mehta, place 18 for Platform Engineer with a fit of 42, and graded 2. They ran Kubernetes for years, but Terraform and CI/CD are missing and AWS is only listed. The grader cared more about the most important skill.
- **Too low:** Grace Thomas, place 16 for Frontend Engineer with a fit of 55, and graded 2. The resume shows TypeScript, CSS and Next.js, but never names React. Next.js is built on React, and the score does not know that.

We did not change the score because of these cases. A change would need new people to test it.

## What this does not prove

- All people are made up. Their resumes are cleaner than real ones, so real results would be lower.
- One person graded everyone, and that person also built the app.
- The grader was asked to look at proof and years, and the score looks at the same things. That helps the score, because a search does not know this question.
- The set is small. One person more or less in a top 5 moves the average Precision@5 by 0.04.
- The search step and the advice about contacting somebody were not tested.

## Before this test

This was round 3. Rounds 1 and 2 used 30 other people and an early score that also counted old interviews. That ranked worse than skills alone (NDCG@10 0.78 against 0.87, and 0.86 against 0.94), so interviews no longer count. In round 1, a keyword search was better than both (0.94). Listed skills got fewer points after those rounds, and round 3 is the first test of that.

## Run it again

The grades of all rounds are in [`grades.json`](../server/src/evaluation/grades.json), and [SETUP.md](SETUP.md#keep-or-load-the-grades) says how to load them. The same grades give the same report for round 3, as long as the answers from AI are the same. They are saved in the database, and a new database asks Gemini again.
