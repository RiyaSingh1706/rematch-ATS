import multer from "multer";
import { AppError } from "./errors.js";

const MAX_FILES = 20;
const MAX_MEGABYTES = 5;

const MESSAGES = {
  LIMIT_FILE_SIZE: `Each file can be up to ${MAX_MEGABYTES} MB.`,
  LIMIT_FILE_COUNT: `You can upload up to ${MAX_FILES} files at a time.`,
};

const readFiles = multer({
  storage: multer.memoryStorage(), // nothing is written to the disk
  limits: { files: MAX_FILES, fileSize: MAX_MEGABYTES * 1024 * 1024 },
  defParamCharset: "utf8", // keeps names such as "résumé.pdf" readable
}).array("files", MAX_FILES);

export function uploadFiles(req, res, next) {
  readFiles(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      const tooBig = err.code === "LIMIT_FILE_SIZE";
      return next(new AppError(tooBig ? 413 : 400, "BAD_UPLOAD", MESSAGES[err.code] ?? MESSAGES.LIMIT_FILE_COUNT));
    }
    if (err) return next(new AppError(400, "BAD_UPLOAD", "The upload did not arrive complete. Try again."));
    if (!req.files?.length) return next(new AppError(400, "NO_FILES", "Choose at least one file."));
    next();
  });
}
