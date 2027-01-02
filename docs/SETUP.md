# Setup

How to run Rematch on your own computer. Go back to the [README](../README.md) for what it does.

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

## Keep or load the grades

The grades for the evaluation live in the database. To save them in the repository, or to load them into a new database:

```
cd server
npm run grades -- save
npm run grades -- load
```

## Take new screenshots

The pictures in the README come from the running app. Start all three parts first. Then:

```
cd tools/screenshots
npm install
npm start
```

A browser window opens. Sign in there, and the script takes six pictures and saves them in `docs/images`. It replaces your name and email address in the pictures. Look at each picture before you push.

## Sample resumes

[`docs/samples`](samples) has three made-up resumes to upload. One of them tries to trick the AI. Do not upload real people's resumes while you use the free Gemini plan, because Google may use what you send to improve its products.
