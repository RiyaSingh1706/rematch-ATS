import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";
import { AppError } from "../middleware/errors.js";

const MAX_PAGES = 15;
const MAX_LETTERS = 60_000;
const MIN_LETTERS = 150;

const problem = (code, message) => new AppError(422, code, message);

async function readPdf(buffer) {
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  try {
    if (pdf.numPages > MAX_PAGES) {
      throw problem("TOO_LONG", `This file has ${pdf.numPages} pages. A resume can have up to ${MAX_PAGES}.`);
    }
    const { text } = await extractText(pdf, { mergePages: false });
    return text.join("\n");
  } finally {
    await pdf.loadingTask.destroy();
  }
}

async function readDocx(buffer) {
  const { value } = await mammoth.extractRawText({ buffer });
  return value;
}

// The first bytes show the real file type. The name can say anything.
function chooseReader(buffer, fileName) {
  if (buffer.subarray(0, 1024).includes("%PDF-")) return readPdf;
  if (buffer.subarray(0, 2).toString() === "PK" && /\.docx$/i.test(fileName)) return readDocx;
  if (/\.doc$/i.test(fileName)) {
    throw problem("OLD_WORD_FILE", "This is an old Word file. Open it in Word and save it as .docx or PDF.");
  }
  throw problem("WRONG_FILE_TYPE", "This is not a PDF or Word (.docx) file.");
}

/** Reads the text of a PDF or Word resume, or throws an AppError that says what is wrong with the file. */
export async function readResumeFile(buffer, fileName) {
  const read = chooseReader(buffer, fileName);

  let text;
  try {
    text = await read(buffer);
  } catch (err) {
    if (err instanceof AppError) throw err;
    if (err.name === "PasswordException") {
      throw problem("FILE_LOCKED", "This file has a password. Remove it and upload the file again.");
    }
    throw problem("FILE_DAMAGED", "This file could not be opened. It may be damaged.");
  }

  text = text
    .replaceAll("\0", "")
    .replace(/[^\S\n]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  const letters = text.match(/\p{L}/gu)?.length ?? 0;
  if (letters < MIN_LETTERS) {
    throw problem("NO_TEXT", "There is almost no text in this file. It may be a scan or a photo.");
  }
  if (text.length > MAX_LETTERS) throw problem("TOO_LONG", "This file is too long to be a resume.");
  return text;
}
