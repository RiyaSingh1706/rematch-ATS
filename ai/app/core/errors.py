import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException

logger = logging.getLogger("uvicorn.error")


class AIServiceError(Exception):
    """An error with a message that is safe to show to people."""

    def __init__(self, code: str, message: str, status: int = 502):
        super().__init__(message)
        self.code = code
        self.message = message
        self.status = status


def error_response(status: int, code: str, message: str) -> JSONResponse:
    return JSONResponse({"error": {"code": code, "message": message}}, status_code=status)


def add_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(AIServiceError)
    async def ai_error(request: Request, err: AIServiceError):
        return error_response(err.status, err.code, err.message)

    @app.exception_handler(RequestValidationError)
    async def invalid_request(request: Request, err: RequestValidationError):
        first = err.errors()[0]
        field = ".".join(str(part) for part in first["loc"] if part != "body")
        return error_response(400, "VALIDATION_ERROR", f"{field}: {first['msg']}" if field else first["msg"])

    @app.exception_handler(HTTPException)
    async def http_error(request: Request, err: HTTPException):
        code = "NOT_FOUND" if err.status_code == 404 else "REQUEST_ERROR"
        return error_response(err.status_code, code, str(err.detail))

    @app.exception_handler(Exception)
    async def unexpected(request: Request, err: Exception):
        return error_response(500, "INTERNAL_ERROR", "Something went wrong in the AI service.")
