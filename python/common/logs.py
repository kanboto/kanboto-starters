"""JSON logs on stdout, one line per event, uvicorn's included. Every line logged while a request is being
handled carries its `request_id`, and every line logged while a task runs carries its `task_id`. A stack trace
stays on its line, in `exception`: importing this module also turns an uncaught exception (a crash at startup,
in a thread) into such a line, instead of the multi-line traceback Python prints."""

import json
import logging
import sys
import threading
from contextvars import ContextVar
from datetime import UTC, datetime
from types import TracebackType
from typing import Any

RESERVED = set(logging.makeLogRecord({}).__dict__) | {"message", "asctime", "color_message"}
request_id: ContextVar[str | None] = ContextVar("request_id", default=None)
task_id: ContextVar[str | None] = ContextVar("task_id", default=None)


class JsonFormatter(logging.Formatter):
    def format(self, record: logging.LogRecord) -> str:
        entry: dict[str, Any] = {
            "time": datetime.fromtimestamp(record.created, UTC).isoformat(),
            "level": record.levelname.lower(),
            "logger": record.name,
            "message": record.getMessage(),
        }
        if current := request_id.get():
            entry["request_id"] = current
        if current := task_id.get():
            entry["task_id"] = current
        entry |= {k: v for k, v in record.__dict__.items() if k not in RESERVED}
        if record.exc_info:
            entry["exception"] = self.formatException(record.exc_info)
        return json.dumps(entry, default=str, ensure_ascii=False)


def _uncaught(
    kind: type[BaseException], value: BaseException, traceback: TracebackType | None, where: str = "main"
) -> None:
    if issubclass(kind, KeyboardInterrupt):
        sys.__excepthook__(kind, value, traceback)
        return
    record = logging.LogRecord(
        "uncaught", logging.CRITICAL, __file__, 0, "uncaught exception", None, (kind, value, traceback)
    )
    record.thread_name = where
    sys.stdout.write(JsonFormatter().format(record) + "\n")
    sys.stdout.flush()


def _uncaught_in_thread(args: threading.ExceptHookArgs) -> None:
    if args.exc_value is not None and not issubclass(args.exc_type, SystemExit):
        name = args.thread.name if args.thread else "thread"
        _uncaught(args.exc_type, args.exc_value, args.exc_traceback, name)


sys.excepthook = _uncaught
threading.excepthook = _uncaught_in_thread


def config(level: str) -> dict[str, Any]:
    """`logging` configuration shared by the application and uvicorn."""
    handler = {"class": "logging.StreamHandler", "formatter": "json", "stream": "ext://sys.stdout"}
    return {
        "version": 1,
        "disable_existing_loggers": False,
        "formatters": {"json": {"()": JsonFormatter}},
        "handlers": {"stdout": handler},
        "root": {"handlers": ["stdout"], "level": level},
        "loggers": {
            name: {"handlers": ["stdout"], "level": level, "propagate": False}
            for name in ("uvicorn", "uvicorn.error", "uvicorn.access")
        },
    }
