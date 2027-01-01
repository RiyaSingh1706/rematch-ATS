# Rematch

Companies turn down many good people for reasons that later stop being true. Rematch finds the past candidates who fit a new role, and shows why.

All candidate data in this project is made up.

## How it fits together

| Folder | What it does | Built with |
|---|---|---|
| `client` | The screens | React, Vite, Tailwind CSS |
| `server` | Login, rules and the database | Node, Express, MongoDB |
| `ai` | Talks to Gemini | Python, FastAPI, Agno |

The client talks only to the server. The server talks to the database and to the AI service. The AI service never touches the database.

## What you need

- Node 22.22 or newer
- Python 3.12 or 3.13
- A MongoDB Atlas database (the free one is enough)
- A Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey)

## First setup

The commands are for the Windows Command Prompt. Start each block from the main project folder.

**Server**

```
cd server
npm install
copy .env.example .env
```

Fill in `server/.env`, then create the candidates and your account:

```
npm run seed
npm run create-user
npm run create-indexes
```

While the server and the AI service run, every candidate gets an embedding. The server terminal shows how many are left. After that, try a search by meaning:

```
npm run search -- "someone who makes websites load faster"
```

**Test inbox for emails**

Click "Create Ethereal Account" on [ethereal.email](https://ethereal.email). Copy the user name and the password into `SMTP_USER` and `SMTP_PASS` in `server/.env`, and use the same user name for `MAIL_FROM` and `TEST_INBOX`. While `SEND_MODE=test`, every email goes to that inbox and never to a candidate.

**AI service**

```
cd ai
py -3.13 -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
```

Fill in `ai/.env`. `INTERNAL_API_KEY` must be the same in both `.env` files.

**Client**

```
cd client
npm install
```

## Run it

Use three terminals.

| Terminal | Commands |
|---|---|
| Server | `cd server`, then `npm run dev` |
| AI service | `cd ai`, then `.venv\Scripts\activate`, then `uvicorn app.main:app --reload --port 8000` |
| Client | `cd client`, then `npm run dev` |

Open http://localhost:5173 and sign in. http://localhost:5000/api/health shows whether the server, the database and the AI service are up.

## Tests

**Server**

```
cd server
npm test
```

**AI service**

```
cd ai
.venv\Scripts\activate
python -m pytest
```

The tests never call Gemini. To check your real key, run `python -m app.try_gemini`.

## Evaluation

The Evaluation page compares our ranking with a keyword search and a search by meaning, on 5 roles and 30 made-up people who were set aside from the start. A person grades everyone first, without names or scores, and the results stay hidden until all 150 grades are there.

The grading was done in two rounds by the same person. Round 1 looked at skills only. Round 2 also counts years of experience and what happened last time. Round 2 used the same people and started after the results of round 1 were known, so it is weaker proof. The page shows both.

Your grades live in the database. To keep them in the repository, or to load them into a new database:

```
cd server
npm run grades -- save
npm run grades -- load
```

## Sample resumes

`docs/samples` has three made-up resumes to upload. One of them tries to trick the AI. Do not upload real people's resumes while you use the free Gemini plan, because Google may use what you send to improve its products.
