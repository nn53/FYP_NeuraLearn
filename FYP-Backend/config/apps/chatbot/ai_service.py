import json
import logging
import base64
import tempfile
import os
from pathlib import Path

from django.conf import settings
from google import genai

from .models import ChatSession, ChatMessage
from .system_prompts import get_system_prompt

logger = logging.getLogger(__name__)


def _get_client():
    return genai.Client(api_key=settings.GEMINI_API_KEY)


def _build_history(session: ChatSession) -> list:
    """Convert DB message history to Gemini contents format."""
    history = list(
        session.messages
               .order_by('-created_at')[:20]
               .values('role', 'content')
    )
    history.reverse()

    contents = []
    for m in history:
        # Gemini uses 'model' not 'assistant'
        role = 'model' if m['role'] == 'assistant' else 'user'
        contents.append({
            'role':  role,
            'parts': [{'text': m['content']}]
        })
    return contents


def _save_messages(
    session: ChatSession,
    user_message: str,
    assistant_text: str,
    structured_data=None,
) -> ChatMessage:
    """Save user message and assistant reply to DB."""
    actor = session.user.username

    ChatMessage.objects.create(
        session    = session,
        role       = 'user',
        content    = user_message,
        created_by = actor,
        updated_by = actor,
    )

    assistant_msg = ChatMessage.objects.create(
        session         = session,
        role            = 'assistant',
        content         = assistant_text,
        structured_data = structured_data,
        created_by      = 'ai',
        updated_by      = 'ai',
    )

    # Auto-title session from first message
    if not session.title:
        session.title      = user_message[:80]
        session.updated_by = actor
        session.save(update_fields=['title', 'updated_at', 'updated_by'])

    return assistant_msg


def _parse_structured(raw: str):
    """Try to parse JSON from response. Returns (text, data_or_None)."""
    cleaned = raw.strip()
    if cleaned.startswith('```'):
        parts   = cleaned.split('```')
        cleaned = parts[1] if len(parts) > 1 else parts[0]
        if cleaned.startswith('json'):
            cleaned = cleaned[4:]
        cleaned = cleaned.strip()
    try:
        data = json.loads(cleaned)
        return raw, data
    except (json.JSONDecodeError, ValueError):
        return raw, None


# ─────────────────────────────────────────────────────────────────────────────
# STUDENT handlers
# ─────────────────────────────────────────────────────────────────────────────

def student_chat(session: ChatSession, user_message: str) -> dict:
    """
    Universal student chat handler.
    Routes to the right system prompt based on session.session_type.
    Handles: general, pdf, summary, quiz, flashcard.
    """
    client = _get_client()
    system = get_system_prompt(session.session_type, 'student')
    history = _build_history(session)

    # Append current user message
    history.append({'role': 'user', 'parts': [{'text': user_message}]})

    response = client.models.generate_content(
        model    = 'gemini-flash-lite-latest',
        contents = history,
        config   = {
            'system_instruction': system,
            'max_output_tokens':  2048,
            'temperature':        0.5,
        }
    )

    raw  = response.text.strip()
    text, structured = _parse_structured(raw)

    assistant_msg = _save_messages(session, user_message, text, structured)

    return {
        'message':         assistant_msg,
        'structured_data': structured,
    }


def student_pdf_chat(
    session: ChatSession,
    user_message: str,
    pdf_content: str,
) -> dict:
    """
    Student asks questions about a specific PDF.
    pdf_content is the extracted text from the PDF.
    """
    client = _get_client()
    system = get_system_prompt('pdf', 'student')

    history = _build_history(session)

    # Inject PDF content into the first user turn if history is empty
    if not history:
        combined = (
            f"I'm going to ask you questions about this document:\n\n"
            f"---DOCUMENT START---\n{pdf_content[:12000]}\n---DOCUMENT END---\n\n"
            f"My question: {user_message}"
        )
    else:
        combined = user_message

    history.append({'role': 'user', 'parts': [{'text': combined}]})

    response = client.models.generate_content(
        model    = 'gemini-flash-lite-latest',
        contents = history,
        config   = {
            'system_instruction': system,
            'max_output_tokens':  2048,
            'temperature':        0.3,
        }
    )

    raw  = response.text.strip()
    text, structured = _parse_structured(raw)
    assistant_msg = _save_messages(session, user_message, text, structured)

    return {'message': assistant_msg, 'structured_data': structured}


# ─────────────────────────────────────────────────────────────────────────────
# ADMIN handlers
# ─────────────────────────────────────────────────────────────────────────────

def admin_chat(session: ChatSession, user_message: str) -> dict:
    """
    Universal admin chat handler.
    Routes to right system prompt based on session.session_type.
    Handles: analytics, performance, report, weak_topics, feedback, data_upload.
    """
    client = _get_client()
    system = get_system_prompt(session.session_type, 'admin')
    history = _build_history(session)
    history.append({'role': 'user', 'parts': [{'text': user_message}]})

    response = client.models.generate_content(
        model    = 'gemini-flash-lite-latest',
        contents = history,
        config   = {
            'system_instruction': system,
            'max_output_tokens':  4096,
            'temperature':        0.3,
        }
    )

    raw  = response.text.strip()
    text, structured = _parse_structured(raw)
    assistant_msg = _save_messages(session, user_message, text, structured)

    return {'message': assistant_msg, 'structured_data': structured}


def admin_chat_with_file(
    session: ChatSession,
    user_message: str,
    file_content: str,
    file_name: str,
) -> dict:
    """
    Admin uploads a file (CSV, JSON, TXT) and asks questions about it.
    file_content is the decoded text content of the file.
    """
    client = _get_client()
    system = get_system_prompt('data_upload', 'admin')
    history = _build_history(session)

    # Inject file content on first message
    if not history:
        combined = (
            f"I've uploaded a file named '{file_name}' for analysis.\n\n"
            f"---FILE CONTENT START---\n{file_content[:20000]}\n---FILE CONTENT END---\n\n"
            f"My question: {user_message}"
        )
    else:
        combined = user_message

    history.append({'role': 'user', 'parts': [{'text': combined}]})

    response = client.models.generate_content(
        model    = 'gemini-flash-lite-latest',
        contents = history,
        config   = {
            'system_instruction': system,
            'max_output_tokens':  4096,
            'temperature':        0.2,
        }
    )

    raw  = response.text.strip()
    text, structured = _parse_structured(raw)
    assistant_msg = _save_messages(
        session,
        f"[File: {file_name}] {user_message}",
        text,
        structured,
    )

    return {'message': assistant_msg, 'structured_data': structured}


def admin_generate_report(session: ChatSession, context: str) -> dict:
    """
    Admin requests a full platform report.
    context contains platform stats injected from the analytics service.
    """
    client = _get_client()
    system = get_system_prompt('report', 'admin')

    prompt = (
        f"Generate a comprehensive platform report based on the following data:\n\n"
        f"{context}"
    )

    response = client.models.generate_content(
        model    = 'gemini-flash-lite-latest',
        contents = prompt,
        config   = {
            'system_instruction': system,
            'max_output_tokens':  4096,
            'temperature':        0.2,
        }
    )

    raw  = response.text.strip()
    text, structured = _parse_structured(raw)
    assistant_msg = _save_messages(session, 'Generate platform report', text, structured)

    return {'message': assistant_msg, 'structured_data': structured}