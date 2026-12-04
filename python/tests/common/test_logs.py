"""JSON logs: one object per line, with the request id or the task id of the current context."""

import json
import logging
import subprocess
import sys
from pathlib import Path

from common import logs


def test_logs_are_json() -> None:
    record = logging.makeLogRecord({"name": "app", "levelname": "INFO", "msg": "ready", "request_id": "r1"})
    entry = json.loads(logs.JsonFormatter().format(record))
    assert entry["message"] == "ready" and entry["level"] == "info" and entry["request_id"] == "r1"


def test_logs_carry_the_task_id() -> None:
    token = logs.task_id.set("t1")
    try:
        entry = json.loads(logs.JsonFormatter().format(logging.makeLogRecord({"msg": "done"})))
    finally:
        logs.task_id.reset(token)
    assert entry["task_id"] == "t1" and "request_id" not in entry


def test_an_uncaught_exception_is_one_json_line() -> None:
    crash = "import threading\nfrom common import logs\n"
    crash += "t = threading.Thread(target=lambda: 1 / 0, name='poller'); t.start(); t.join()\n"
    crash += "raise RuntimeError('cannot start')\n"
    done = subprocess.run(
        [sys.executable, "-c", crash], capture_output=True, text=True, cwd=Path(logs.__file__).parents[1]
    )
    assert done.returncode == 1 and done.stderr == ""
    thread, main = [json.loads(line) for line in done.stdout.splitlines()]
    assert thread["thread_name"] == "poller" and "ZeroDivisionError" in thread["exception"]
    assert main["level"] == "critical" and main["message"] == "uncaught exception"
    assert main["exception"].endswith("RuntimeError: cannot start")
