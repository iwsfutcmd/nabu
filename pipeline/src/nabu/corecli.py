"""Client for core-cli: the one TypeScript implementation of normalization and matching (§5.1).

The compiler keeps one subprocess alive and speaks JSON lines to it, so accept sets are checked
with exactly the code that will grade learners.
"""

from __future__ import annotations

from typing import Any

from nabu.jsonlines import JsonLinesProcess
from nabu.paths import CORE_CLI


class CoreCliError(RuntimeError):
    pass


#: The longest core-cli may take over one request (a batch included) before the compiler gives up
#: on it: far beyond any request's time, far short of a CI job's. Measured 2026-12-15 (issue #111),
#: every course built with --check on 4 cores: the slowest answer was chg's batch of 732 `paradigm`
#: requests, 26.7 s (52.8 s for its batch of 2,939 `phrase-variants` and `realise-phrase` with the
#: API's tests running beside it); then chg's other paradigm, phrase-puts and find-heads batches
#: (6-13 s), es's paradigm batch 4.7 s, and no single request over 1.7 s. 600 s is over 10x that.
ANSWER_TIMEOUT = 600.0


class CoreCli(JsonLinesProcess):
    def __init__(
        self, command: list[str] | None = None, answer_timeout: float = ANSWER_TIMEOUT
    ) -> None:
        super().__init__(
            command or ["node", str(CORE_CLI)], timeout=10, answer_timeout=answer_timeout
        )
        self.next_id = 0

    def call(self, request: dict[str, Any]) -> dict[str, Any]:
        answer = self.ask(request)
        if answer is None:
            raise CoreCliError("core-cli exited")
        return answer

    def try_result(self, op: str, **args: Any) -> tuple[bool, Any]:
        """(True, result) or (False, error message)."""
        self.next_id += 1
        response = self.call({"id": self.next_id, "op": op, **args})
        return (True, response["result"]) if response["ok"] else (False, response["error"])

    def result(self, op: str, **args: Any) -> Any:
        ok, value = self.try_result(op, **args)
        if not ok:
            raise CoreCliError(f"{op}: {value}")
        return value

    def batch(self, requests: list[dict[str, Any]]) -> list[Any]:
        """The results of many requests (each an op and its arguments) in one round trip, in
        order; an error in any raises, as `result` does."""
        if not requests:
            return []
        out: list[Any] = []
        for request, answer in zip(requests, self.result("batch", requests=requests), strict=True):
            if not answer["ok"]:
                raise CoreCliError(f"{request['op']}: {answer['error']}")
            out.append(answer["result"])
        return out
