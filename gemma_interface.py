from pathlib import Path
from pydantic import BaseModel
import ollama


class FileEditResponse(BaseModel):
    modified_code: str
    summary_of_changes: str


def generate_code_edit(
    source_code: str,
    guidelines: str,
    model: str = "gemma4:e4b",
) -> FileEditResponse:
    """Sends source code and guidelines to Ollama and returns a structured edit."""
    system_prompt = (
        "You are a precise code editor. Modify the provided code strictly "
        "according to the user's guidelines. Return the complete, valid, "
        "modified file content in the `modified_code` field without markdown fences."
    )

    user_prompt = (
        f"Guidelines:\n{guidelines}\n\n"
        f"Source Code:\n{source_code}"
    )

    response = ollama.chat(
        model=model,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        format=FileEditResponse.model_json_schema(),
        options={"temperature": 0.2},  # Lower temperature for deterministic edits
    )

    return FileEditResponse.model_validate_json(response.message.content)


def apply_edit_to_file(
    file_path: Path,
    guidelines: str,
    backup: bool = True,
) -> str:
    """Reads a file, applies LLM-generated edits, and writes the result back."""
    original_code = file_path.read_text(encoding="utf-8")

    result = generate_code_edit(original_code, guidelines)

    if backup:
        backup_path = file_path.with_suffix(file_path.suffix + ".bak")
        backup_path.write_text(original_code, encoding="utf-8")

    file_path.write_text(result.modified_code, encoding="utf-8")
    return result.summary_of_changes


if __name__ == "__main__":
    target_file = Path("game.js")
    instructions = (
        "In here is a prototype for an army simulation game. I need you to make the following changes:\n"
        "1. Each unit should have a cooldown for an attack. Among enemies in its range, it picks one and unloads its attack on it.\n"
    )

    summary = apply_edit_to_file(target_file, instructions)
    print(f"Edit complete: {summary}")
