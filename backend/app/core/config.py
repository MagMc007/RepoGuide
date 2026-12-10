from pydantic_settings import BaseSettings, SettingsConfigDict

"""
Reads env variables and makes them available to the app
"""
class Settings(BaseSettings):
    github_token: str | None = None

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
