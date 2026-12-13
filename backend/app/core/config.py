from pydantic_settings import BaseSettings, SettingsConfigDict

"""
Reads env variables and makes them available to the app
"""
class Settings(BaseSettings):
    github_token: str | None = None

    qdrant_url: str
    qdrant_api_key: str

    openrouter_api_key: str
    openrouter_model: str = "meta/muse-ember-1.1:free"

    cors_origins: list[str] = []
    
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
