"""
App configuration — reads all values from environment variables.
Uses pydantic-settings for automatic validation and .env loading.
"""
from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    # Database
    database_url: str = "postgresql://gymuser:gympassword@localhost:5432/gymtracker"

    # Gemini / OmniRoute NLP Gateway
    gemini_api_key: str = ""
    llm_api_base: str = "http://localhost:20128/v1"
    llm_api_key: str = "sk-16ae80c59322faac-bd7ff3-ec44fa2b"
    llm_model: str = "tllm/gemini_2_5_pro"

    # Scheduler / Business Rules
    cutoff_hour: int = 8
    cutoff_minute: int = 15
    checkin_window_start_hour: int = 6
    checkin_window_end_hour: int = 8

    # Recovery Mode
    sickness_streak_threshold: int = 3


@lru_cache
def get_settings() -> Settings:
    return Settings()
