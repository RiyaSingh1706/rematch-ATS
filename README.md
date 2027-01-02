<div align="center">

<img src="client/public/favicon.svg" alt="" width="64">

# Rematch

**Find the good people you already turned down.**

Rematch matches past applicants with new roles, shows the proof for every score, and drafts an honest email that a recruiter approves.

![React](https://img.shields.io/badge/React_19-354024?logo=react&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js_22-354024?logo=nodedotjs&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB_Atlas-354024?logo=mongodb&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-354024?logo=fastapi&logoColor=white)
![Agno](https://img.shields.io/badge/Agno-354024)
![Gemini](https://img.shields.io/badge/Gemini-354024?logo=googlegemini&logoColor=white)

[How it works](#how-it-works) · [Evaluation](#does-it-work) · [Architecture](#architecture) · [Run it yourself](docs/SETUP.md)

</div>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/dashboard-dark.png">
  <img src="docs/images/dashboard.png" alt="The dashboard: how many people were found, shortlisted, emailed, replied and interested, and why people were not hired before">
</picture>

## The problem

Companies say no to many good people for reasons that later stop being true. They came second. The role was closed. Nobody wrote back. Their details stay in the hiring system, and the next search starts from zero.

A keyword search can't answer the question that matters: **who did we nearly hire, can they do this new job, and is the old reason gone?**

## What it does

### Ranks people by what they can show

Paste a job description and Rematch ranks the past applicants who fit it. A skill that is shown in real work counts five times as much as one that is only listed. The recruiter can change what counts most, and the list changes at once.

![Ranked matches for a role, with the points for each person and sliders for what counts most](docs/images/matches.png)

### Shows the proof

Each skill that counts as shown has a line from the resume next to it. AI picks the line, then code checks that it is really there. If it isn't, it doesn't count.

![The details of one score: points, quotes from the resume, and the resume with the quote marked](docs/images/why-this-score.png)

### Says if now is a good time

What happened last time never changes the score. It stands beside it as advice, and the recruiter decides:

| Label | Example |
|---|---|
| **Good to contact now** | They came second, or the role was closed |
| **Ask first** | Their notice period was too long |
| **Old reason still applies** | They lacked a skill that this role needs too |

People who opted out, took back their consent, or were contacted recently never reach the list.

### Writes an email that a person approves

AI writes a first email and two follow-ups from a short list of facts. It never sees ratings, notes or the old reason. Two checks look for invented claims, pressure and promises. Nothing is sent until a recruiter approves it, and every email has an opt-out link.

![An email with its two checks and the list of facts that AI was allowed to use](docs/images/email.png)

### Also in the app

- Upload resumes as PDF or Word, or import candidates from a CSV file
- See which open roles fit a person when their application closes
- Follow each role from found to interested on the dashboard
- Light and dark mode, and keyboard shortcuts for the match list

## How it works

```mermaid
flowchart TD
    A[AI reads the job description<br/>a recruiter checks the requirements] --> B[Leave out people<br/>we may not contact]
    B --> C[Search by meaning and by keyword<br/>keep the best 60]
    C --> D[AI looks for proof<br/>in the best 15 resumes]
    D --> E[Code checks every quote<br/>and works out the score]
    E --> F[Ranked list<br/>with contact advice]
```

**AI reads, code decides.** AI finds evidence, and plain tested code works out the score. The same input always gives the same score, and every point can be explained.

### The score, step by step

**1. Each part gets a number from 0 to 1.**

| Part | Points | How it is measured |
|---|---|---|
| Must-have skills | 8 | The table below. More important skills weigh up to 3 times as much |
| Years of experience | 3 | 1 inside the range of the role. See below |
| Nice-to-have skills | 2 | The same table as for must-haves |
| Similar kind of work | 2 | How close the meaning of the resume is to the role |

| What the resume shows for a skill | Number |
|---|---|
| The skill in real work or a project | 1 |
| A related skill in real work, such as Vue for React | 0.6 |
| The skill in a list, and nothing that shows it | 0.2 |
| Nothing, or only a related skill in a list | 0 |

So if all skills are equally important, somebody who lists 10 and shows none gets 0.2. Somebody who lists 5 and shows all 5 gets 0.5.

**2. The parts are added up, and 15 points become 100.**

```
fit = 100 × (8 × must-haves + 3 × years + 2 × nice-to-haves + 2 × similar work) / 15
```

**3. There is one limit.** With less than half of the must-haves, the fit is never higher than 59. A good fit starts at 60.

An example, for a role that asks for 4 to 9 years:

| Part | Number | Points |
|---|---|---|
| Every must-have shown in work | 1.00 | 8.00 of 8 |
| 3.1 years | 0.82 | 2.46 of 3 |
| Every nice-to-have shown in work | 1.00 | 2.00 of 2 |
| Very similar work | 0.90 | 1.80 of 2 |
| **Together** | | **14.26 of 15, a fit of 95** |

A recruiter can move the weights for each role. The numbers above are the normal ones.

**How years count.** Each missing year takes 0.2 from the years part, which is 4 points of the final 100. Each extra year takes 0.1, and never more than half. This is gentle on purpose, because the years are an estimate and a strong person can be a little early. The example shows the downside: somebody with every skill can still come first with too few years. That [really happened in the evaluation](#does-it-work).

## Does it work?

I graded 100 made-up people by hand, 20 for each of 5 roles, without seeing names or scores. Then I compared the rankings. The people, the question and the main measure (NDCG@10) were fixed before I graded anyone.

| Way of ranking | NDCG@10 | Precision@5 | Wrong people in the top 10s |
|---|---|---|---|
| **Rematch** | **0.91** | **0.92** | **8 of 50** |
| Keyword search | 0.67 | 0.64 | 17 of 50 |
| Search by meaning | 0.67 | 0.68 | 18 of 50 |

*NDCG@10: how close the first 10 are to the best possible order, where 1 is perfect. Precision@5: how many of the first 5 people are good.*

**What makes the difference is asking for proof.** When a skill that is only listed counts as much as real work, the same score drops from 0.92 to 0.73. Reading by AI did not make the order better in this test (0.91 with it, 0.92 without). It finds the quotes that a recruiter can check.

**One case where it is wrong:** it put a backend developer with every must-have in place 1, with a fit of 95. I graded them 1 of 3, because they have about 3 years and the role asks for 4. One missing year costs only about 4 points. I did not change this afterwards, because a new rule needs new people to test it.

**The limits:** the people are made up, one person graded them, and I looked at proof and years, just like the score does. So real results would be lower.

![The evaluation page with the results of each ranking](docs/images/evaluation.png)

### How the score got here

My first version was wrong, and testing showed it. Each round answered one question and changed the product:

| Round | Question | NDCG@10 | What I changed |
|---|---|---|---|
| 1 | Should old interviews count? | 0.78 with them, 0.87 with skills alone | Nothing yet. I had looked at skills only, so I graded again |
| 2 | The same, with years and history in the grades | 0.86 with them, 0.94 with skills alone | Old interviews left the score. They stand beside it as advice |
| 3 | Should a skill count without proof? | 0.73 without proof, 0.92 with proof | Listed skills stay low. Tested with 100 new people |

A keyword search got 0.94, 0.88 and 0.67 in the three rounds. In round 1 it beat both versions of my score. Compare numbers inside one round only, because round 3 has other people and a harder mix: most of them work in the right field.

[Read the full evaluation](docs/EVALUATION.md)

## Architecture

```mermaid
flowchart LR
    C[Client<br/>React, Vite, Tailwind] --> S[Server<br/>Node, Express]
    S --> D[(MongoDB Atlas<br/>data, vector and text search)]
    S --> A[AI service<br/>FastAPI, Agno]
    A --> G[Gemini]
    S --> M[Email<br/>test inbox]
```

| Folder | What it does |
|---|---|
| [`client`](client) | The screens |
| [`server`](server) | Login, rules, scoring, background jobs and the database |
| [`ai`](ai) | Talks to Gemini. It keeps nothing and never touches the database |

Slow work, such as reading resumes and matching, runs in a job queue in MongoDB that tries again when Gemini is busy.

## Privacy and safety

- **Made-up data only.** All 300 candidates are invented.
- **Scoring without names.** AI doesn't see a name, email, phone number or college when it looks for proof. A test changes these details and checks that no score changes.
- **Resumes are not trusted.** A resume that gives orders to the AI is treated as plain text. There is [one in the samples](docs/samples/trick-resume.pdf) to try.
- **Test mode.** Every email goes to a test inbox, never to a candidate.

## Run it yourself

You need Node 22.22, Python 3.12 or 3.13, a free MongoDB Atlas database and a Gemini API key. [The setup guide](docs/SETUP.md) has every step, and how to run the tests.

## Limits

- The score can't know if a line in a resume is true. That is for the interview.
- People from a CSV import only have a list of skills, so they rank low until their resume is uploaded.
- It is made for one company and isn't connected to a real hiring system.

## What could come next

- **Years:** try a stronger penalty for too few years, and test it with new people.
- **Related skills:** Next.js is built on React, but the score doesn't know that yet.
- **AI reading:** test it with messier resumes, where skills are described and not named.
- **A second grader,** to see how much two people agree.
- **An online demo,** so anyone can try it without setting it up.
