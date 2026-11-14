from functools import lru_cache

from groq import Groq

from .config import settings


@lru_cache(maxsize=1)
def _client() -> Groq:
    return Groq(api_key=settings.groq_api_key)


def generate_json(prompt: str) -> str:
    completion = _client().chat.completions.create(
        model=settings.groq_model,
        messages=[{"role": "user", "content": prompt}],
        response_format={"type": "json_object"},
        temperature=0.2,
    )
    return completion.choices[0].message.content or "{}"
