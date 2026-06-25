import json
import logging
from django.conf import settings
from google import genai

logger = logging.getLogger(__name__)


def get_ai_recommendations(student, videos, query='', max_results=5):
    """Recommend from admin-uploaded videos via Gemini."""
    student_context    = _get_student_context(student)
    recent_chat_topics = _get_recent_chat_topics(student)

    video_catalog = [
        {
            'id':          v.id,
            'title':       v.title,
            'subject':     v.subject,
            'topic':       v.topic,
            'description': v.description[:200] if v.description else '',
        }
        for v in videos
    ]

    if not video_catalog:
        return []

    prompt = f"""
You are an educational video recommendation engine for a university platform.

Student Context:
- Department: {student_context.get('department', 'Not available')}
- Semester: {student_context.get('semester', 'Not available')}
- Current question/query: {query if query else 'General recommendations'}
- Recent chatbot questions: {', '.join(recent_chat_topics) if recent_chat_topics else 'None'}

Available Videos (JSON):
{json.dumps(video_catalog, indent=2)}

Task:
Recommend the top {max_results} most relevant videos for this student.
Return ONLY a valid JSON array with no explanation, no markdown fences, no extra text.
Format:
[
  {{"video_id": <int>, "reason": "<one sentence why this is relevant>"}},
  ...
]
"""
    try:
        client   = genai.Client(api_key=settings.GEMINI_API_KEY)
        response = client.models.generate_content(
            model='gemini-2.0-flash', contents=prompt
        )
        raw = response.text.strip()
        if raw.startswith('```'):
            raw = raw.split('```')[1]
            if raw.startswith('json'):
                raw = raw[4:]
        return json.loads(raw.strip())
    except json.JSONDecodeError as e:
        logger.error(f"Gemini invalid JSON: {e}")
        return []
    except Exception as e:
        logger.error(f"Gemini recommendation error: {e}")
        return []


def suggest_youtube_queries(student, user_query: str = '') -> list[str]:
    """
    Gemini generates 3 smart YouTube search queries based on student context.
    Returns a list of query strings.
    """
    student_context    = _get_student_context(student)
    recent_chat_topics = _get_recent_chat_topics(student)

    prompt = f"""
You are an educational assistant helping a university student find learning videos on YouTube.

Student Context:
- Department: {student_context.get('department', 'Not available')}
- Semester: {student_context.get('semester', 'Not available')}
- Recent chatbot questions: {', '.join(recent_chat_topics) if recent_chat_topics else 'None'}
- Student's current question (optional): {user_query if user_query else 'None'}

Task:
Generate exactly 3 concise YouTube search queries this student should search to learn effectively.
Queries should be specific, educational, and relevant to their context.
Return ONLY a valid JSON array of 3 strings, no explanation, no markdown.
Example: ["recursion in python explained", "stack memory tutorial", "dynamic programming beginner"]
"""
    try:
        client   = genai.Client(api_key=settings.GEMINI_API_KEY)
        response = client.models.generate_content(
            model='gemini-2.0-flash', contents=prompt
        )
        raw = response.text.strip()
        if raw.startswith('```'):
            raw = raw.split('```')[1]
            if raw.startswith('json'):
                raw = raw[4:]
        queries = json.loads(raw.strip())
        return queries if isinstance(queries, list) else []
    except Exception as e:
        logger.error(f"Gemini query suggestion error: {e}")
        return []


def _get_student_context(student):
    try:
        profile = student.student_profile
        return {
            'department': profile.department,
            'semester':   profile.semester,
        }
    except Exception as e:
        logger.warning(f"Could not fetch student profile: {e}")
        return {}


def _get_recent_chat_topics(student, limit=20):
    try:
        from chatbot.models import ChatMessage
        messages = ChatMessage.objects.filter(
            session__user=student,
            session__role='student',
            role='user'
        ).order_by('-created_at')[:limit]
        return [m.content[:150] for m in messages]
    except Exception as e:
        logger.warning(f"Could not fetch chat topics: {e}")
        return []