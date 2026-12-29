"""Regra determinística em torno do LLM: gatilho, retrieval, validação e publicação."""

from __future__ import annotations

import logging
from collections.abc import Callable
from typing import TypeVar

from .contracts import AdviceModel, EventBus, WikiRetriever
from .models import (
    Evidence,
    GameEvent,
    RecommendationData,
    recommendation_event,
)

PROFILE_CHANGED_TOPIC = "game/profile_changed"
logger = logging.getLogger(__name__)
T = TypeVar("T")


class WorldAdvisor:
    def __init__(
        self,
        retriever: WikiRetriever,
        model: AdviceModel,
        bus: EventBus,
        max_pages: int = 3,
    ) -> None:
        self._retriever = retriever
        self._model = model
        self._bus = bus
        self._max_pages = max_pages
        self._seen: set[tuple[str, str, str]] = set()
        bus.subscribe(PROFILE_CHANGED_TOPIC, self.advise)

    @staticmethod
    def _attempt(operation: Callable[[], T]) -> T | None:
        """Um retry para falhas transitórias; depois, falha fechada."""
        for attempt in range(2):
            try:
                return operation()
            except Exception as exc:
                logger.warning("world-advisor: tentativa %s/2 falhou: %s", attempt + 1, exc)
        return None

    def advise(self, event: GameEvent) -> None:
        if event.type != PROFILE_CHANGED_TOPIC:
            return

        profile = event.data["profile"]
        game = event.data.get("game", "super-mario-world")
        if game not in ("super-mario-world", "sonic-the-hedgehog"):
            return
        key = (game, event.sessionId, profile)
        if key in self._seen:
            return

        query = f"perfil {profile} {game.replace('-', ' ')}"
        pages = self._attempt(lambda: self._retriever.search(query))
        if pages is None:
            return

        contents: dict[str, str] = {}
        scoped = [
            page for page in pages
            if page.startswith(f"openwiki/{game}/") and page.endswith(".md")
            and ".." not in page and "\\" not in page
        ]
        for page in scoped[: self._max_pages]:
            text = self._attempt(lambda p=page: self._retriever.read(p))
            if text is None:
                return
            if text.strip():
                contents[page] = text
        if not contents:
            return

        draft = self._attempt(lambda: self._model.generate(profile, contents))
        if draft is None or draft.wikiPage not in contents:
            return

        self._seen.add(key)
        self._bus.publish(
            recommendation_event(
                event,
                RecommendationData(
                    source="world-advisor",
                    profile=profile,
                    message=draft.message,
                    evidence=Evidence(wikiPage=draft.wikiPage, events=[event.type]),
                ),
            )
        )
