"""
AI Quiz Generation Service
Uses Google Gemini gemini-2.0-flash-lite to generate quiz questions
from a topic string or a PDF URL (Cloudinary).
"""
import json
import re
import httpx
import logging
from typing import Literal

from google import genai
from django.conf import settings

logger = logging.getLogger(__name__)

GEMINI_MODEL = 'gemini-flash-lite-latest'


def _get_client() -> genai.Client:
    return genai.Client(api_key=settings.GEMINI_API_KEY)


def _build_prompt(
    content: str,
    num_questions: int,
    question_type: Literal['mcq', 'true_false', 'mixed'],
    difficulty: str,
) -> str:
    type_instruction = {
        'mcq': "All questions must be Multiple Choice with exactly 4 options.",
        'true_false': "All questions must be True/False with exactly 2 options: 'True' and 'False'.",
        'mixed': "Mix Multiple Choice (4 options) and True/False questions roughly 70/30.",
    }[question_type]

    return f"""You are an expert quiz creator. Generate exactly {num_questions} quiz questions at {difficulty} difficulty.
{type_instruction}

Content/Topic:
{content}

Respond ONLY with a valid JSON array. No markdown, no explanation, no backticks.
Each object must follow this exact schema:
{{
  "text": "Question text here",
  "question_type": "mcq" | "true_false",
  "marks": 1,
  "explanation": "Brief explanation of the correct answer",
  "options": [
    {{"text": "Option text", "is_correct": false}},
    {{"text": "Option text", "is_correct": true}},
    ...
  ]
}}
Rules:
- Exactly one option must have "is_correct": true per question
- For true_false: options must be exactly [{{"text":"True","is_correct":...}},{{"text":"False","is_correct":...}}]
- Questions must be clear and unambiguous
- Do not repeat questions
"""


async def _extract_text_from_pdf_url(pdf_url: str) -> str:
    async with httpx.AsyncClient(timeout=60) as http:
        response = await http.get(pdf_url)
        response.raise_for_status()
        pdf_bytes = response.content

    client = _get_client()
    result = client.models.generate_content(
        model=GEMINI_MODEL,
        contents=[
            {
                "inline_data": {
                    "mime_type": "application/pdf",
                    "data": pdf_bytes,
                }
            },
            "Extract and summarize all educational content from this PDF. "
            "Include all key concepts, definitions, facts, and topics. "
            "Be comprehensive as this will be used to generate quiz questions."
        ],
    )
    return result.text


def _parse_questions(raw_text: str) -> list[dict]:
    text = re.sub(r'```json|```', '', raw_text).strip()
    if text.startswith('{'):
        parsed = json.loads(text)
        for key in ['questions', 'quiz', 'data', 'items']:
            if key in parsed:
                return parsed[key]
        raise ValueError("Unexpected JSON object structure from Gemini")
    return json.loads(text)


def generate_quiz_from_topic(
    topic: str,
    num_questions: int = 10,
    question_type: str = 'mcq',
    difficulty: str = 'medium',
) -> list[dict]:
    client = _get_client()
    prompt = _build_prompt(topic, num_questions, question_type, difficulty)

    try:
        response = client.models.generate_content(
            model=GEMINI_MODEL,
            contents=prompt,
        )
        questions = _parse_questions(response.text)
        return _validate_questions(questions, question_type)
    except json.JSONDecodeError as e:
        logger.error(f"Gemini returned invalid JSON for topic '{topic}': {e}")
        logger.debug(f"Raw response: {response.text[:500]}")
        raise ValueError("AI returned invalid response. Please try again.") from e
    except Exception as e:
        logger.error(f"Gemini generation failed: {e}")
        raise


async def generate_quiz_from_pdf(
    pdf_url: str,
    num_questions: int = 10,
    question_type: str = 'mcq',
    difficulty: str = 'medium',
) -> list[dict]:
    try:
        pdf_content = await _extract_text_from_pdf_url(pdf_url)
    except Exception as e:
        logger.error(f"Failed to extract PDF from {pdf_url}: {e}")
        raise ValueError(f"Could not read PDF from URL: {str(e)}") from e

    client = _get_client()
    prompt = _build_prompt(pdf_content, num_questions, question_type, difficulty)

    try:
        response = client.models.generate_content(
            model=GEMINI_MODEL,
            contents=prompt,
        )
        questions = _parse_questions(response.text)
        return _validate_questions(questions, question_type)
    except json.JSONDecodeError as e:
        logger.error(f"Gemini returned invalid JSON for PDF '{pdf_url}': {e}")
        raise ValueError("AI returned invalid response. Please try again.") from e


def _validate_questions(questions: list[dict], question_type: str) -> list[dict]:
    validated = []
    for i, q in enumerate(questions):
        if not q.get('text') or not q.get('options'):
            logger.warning(f"Skipping malformed question at index {i}")
            continue

        options = q['options']
        correct_count = sum(1 for o in options if o.get('is_correct'))

        if correct_count != 1:
            logger.warning(f"Question {i} has {correct_count} correct answers, skipping")
            continue

        for j, opt in enumerate(options):
            opt['order'] = j

        validated.append({
            'text': q['text'],
            'question_type': q.get('question_type', 'mcq'),
            'marks': int(q.get('marks', 1)),
            'explanation': q.get('explanation', ''),
            'order': i,
            'options': options,
        })

    if not validated:
        raise ValueError("No valid questions could be generated. Please try a different topic.")

    return validated


def save_questions_to_quiz(quiz, questions: list[dict]) -> None:
    from .models import Question, Option

    quiz.questions.all().delete()

    for q_data in questions:
        options_data = q_data.pop('options', [])
        question = Question.objects.create(quiz=quiz, **q_data)
        Option.objects.bulk_create([
            Option(
                question=question,
                text=opt['text'],
                is_correct=opt.get('is_correct', False),
                order=opt.get('order', j),
            )
            for j, opt in enumerate(options_data)
        ])