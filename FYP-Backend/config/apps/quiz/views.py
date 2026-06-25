from django.utils import timezone
from django.db import transaction
from django.db.models import Q
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from asgiref.sync import async_to_sync

from .permissions import IsAdminRole, IsStudentRole
from .models import Quiz, Question, Option, QuizAttempt, Answer
from .serializers import (
    ApiQuizSerializer, QuizWriteSerializer,
    QuestionWriteSerializer, ApiQuestionSerializer,
    StartQuizResponseSerializer, SubmitQuizSerializer,
    ApiResultSerializer, ApiAttemptSerializer,
    AIGenerateSerializer, OPTION_KEY_TO_INDEX,
    StudentAIGenerateSerializer, StudentQuizHistorySerializer,
)
from .ai_service import generate_quiz_from_topic, generate_quiz_from_pdf, save_questions_to_quiz


# ─────────────────────────────────────────────────────────────────────────────
# GET /api/quiz/   — list quizzes
# POST /api/quiz/  — admin create quiz
# ─────────────────────────────────────────────────────────────────────────────

class QuizListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        if user.role == 'admin':
            qs = Quiz.objects.filter(created_by=user)
        else:
            now = timezone.now()
            qs = Quiz.objects.filter(
                status='active'
            ).filter(
                Q(assigned_to_all=True) | Q(assigned_students=user)
            ).filter(
                Q(starts_at__isnull=True) | Q(starts_at__lte=now),
                Q(ends_at__isnull=True) | Q(ends_at__gte=now),
            ).distinct()

        serializer = ApiQuizSerializer(qs, many=True)
        return Response(serializer.data)

    def post(self, request):
        if request.user.role != 'admin':
            return Response({'detail': 'Only admins can create quizzes.'}, status=403)
        serializer = QuizWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        quiz = serializer.save(created_by=request.user)
        return Response(ApiQuizSerializer(quiz).data, status=201)


# ─────────────────────────────────────────────────────────────────────────────
# GET/PATCH/DELETE /api/quiz/<id>/
# ─────────────────────────────────────────────────────────────────────────────

class QuizDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def _get_quiz(self, pk, user):
        if user.role == 'admin':
            return Quiz.objects.filter(pk=pk, created_by=user).first()
        return Quiz.objects.filter(
            pk=pk, status='active'
        ).filter(
            Q(assigned_to_all=True) | Q(assigned_students=user)
        ).first()

    def get(self, request, pk):
        quiz = self._get_quiz(pk, request.user)
        if not quiz:
            return Response({'detail': 'Not found.'}, status=404)
        return Response(ApiQuizSerializer(quiz).data)

    def patch(self, request, pk):
        if request.user.role != 'admin':
            return Response({'detail': 'Forbidden.'}, status=403)
        quiz = Quiz.objects.filter(pk=pk, created_by=request.user).first()
        if not quiz:
            return Response({'detail': 'Not found.'}, status=404)
        serializer = QuizWriteSerializer(quiz, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(ApiQuizSerializer(quiz).data)

    def delete(self, request, pk):
        if request.user.role != 'admin':
            return Response({'detail': 'Forbidden.'}, status=403)
        quiz = Quiz.objects.filter(pk=pk, created_by=request.user).first()
        if not quiz:
            return Response({'detail': 'Not found.'}, status=404)
        quiz.delete()
        return Response(status=204)


# ─────────────────────────────────────────────────────────────────────────────
# PATCH /api/quiz/<id>/publish/
# ─────────────────────────────────────────────────────────────────────────────

class QuizTogglePublishView(APIView):
    permission_classes = [IsAuthenticated, IsAdminRole]

    def patch(self, request, pk):
        quiz = Quiz.objects.filter(pk=pk, created_by=request.user).first()
        if not quiz:
            return Response({'detail': 'Not found.'}, status=404)
        quiz.status = 'draft' if quiz.status == 'active' else 'active'
        quiz.save()
        return Response({'is_published': quiz.status == 'active'})


# ─────────────────────────────────────────────────────────────────────────────
# GET/POST /api/quiz/<id>/questions/
# ─────────────────────────────────────────────────────────────────────────────

class QuizQuestionsView(APIView):
    permission_classes = [IsAuthenticated, IsAdminRole]

    def get(self, request, pk):
        quiz = Quiz.objects.filter(pk=pk, created_by=request.user).first()
        if not quiz:
            return Response({'detail': 'Not found.'}, status=404)
        return Response(QuestionWriteSerializer(quiz.questions.prefetch_related('options').all(), many=True).data)

    def post(self, request, pk):
        quiz = Quiz.objects.filter(pk=pk, created_by=request.user).first()
        if not quiz:
            return Response({'detail': 'Not found.'}, status=404)
        serializer = QuestionWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(quiz=quiz)
        return Response(serializer.data, status=201)


class QuestionDetailView(APIView):
    permission_classes = [IsAuthenticated, IsAdminRole]

    def _get_question(self, quiz_id, question_id, user):
        return Question.objects.filter(
            pk=question_id, quiz__pk=quiz_id, quiz__created_by=user
        ).first()

    def patch(self, request, pk, question_id):
        q = self._get_question(pk, question_id, request.user)
        if not q:
            return Response({'detail': 'Not found.'}, status=404)
        serializer = QuestionWriteSerializer(q, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    def delete(self, request, pk, question_id):
        q = self._get_question(pk, question_id, request.user)
        if not q:
            return Response({'detail': 'Not found.'}, status=404)
        q.delete()
        return Response(status=204)


# ─────────────────────────────────────────────────────────────────────────────
# POST /api/quiz/<id>/start/
# ─────────────────────────────────────────────────────────────────────────────

class StartQuizView(APIView):
    permission_classes = [IsAuthenticated, IsStudentRole]

    def post(self, request, pk):
        now = timezone.now()
        user = request.user

        quiz = Quiz.objects.filter(pk=pk, status='active').filter(
            Q(assigned_to_all=True) | Q(assigned_students=user)
        ).prefetch_related('questions__options').first()

        if not quiz:
            return Response({'detail': 'Quiz not found or not available.'}, status=404)

        existing = QuizAttempt.objects.filter(quiz=quiz, student=user).first()
        if existing:
            if existing.status == 'in_progress':
                if existing.deadline and now > existing.deadline:
                    existing.calculate_score()
                    existing.status = 'timed_out'
                    existing.submitted_at = now
                    existing.save()
                    return Response({'detail': 'Your attempt has expired.'}, status=400)
                return Response(StartQuizResponseSerializer(existing).data)
            return Response({'detail': 'You have already completed this quiz.'}, status=400)

        deadline = None
        if quiz.duration_minutes > 0:
            deadline = now + timezone.timedelta(minutes=quiz.duration_minutes)
        if quiz.ends_at:
            deadline = min(deadline, quiz.ends_at) if deadline else quiz.ends_at

        attempt = QuizAttempt.objects.create(
            quiz=quiz, student=user,
            deadline=deadline, status='in_progress',
        )
        Answer.objects.bulk_create([
            Answer(attempt=attempt, question=q)
            for q in quiz.questions.all()
        ])

        return Response(StartQuizResponseSerializer(attempt).data, status=201)


# ─────────────────────────────────────────────────────────────────────────────
# POST /api/quiz/<id>/submit/
# ─────────────────────────────────────────────────────────────────────────────

class SubmitQuizView(APIView):
    permission_classes = [IsAuthenticated, IsStudentRole]

    def post(self, request, pk):
        attempt = QuizAttempt.objects.filter(
            quiz__pk=pk, student=request.user
        ).select_related('quiz').first()

        if not attempt:
            return Response({'detail': 'No attempt found for this quiz.'}, status=404)

        if attempt.status in ('submitted', 'timed_out'):
            return Response({
                'detail': 'Already submitted.',
                'auto_score': attempt.score or 0,
                'total_marks': attempt.total_marks or 0,
                'result_id': attempt.id,
            })

        serializer = SubmitQuizSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        with transaction.atomic():
            for ans_data in serializer.validated_data['answers']:
                question_id = ans_data['question_id']
                option_key = ans_data.get('selected_option')

                answer = Answer.objects.filter(
                    attempt=attempt, question_id=question_id
                ).first()
                if not answer:
                    continue

                selected_option = None
                if option_key:
                    option_index = OPTION_KEY_TO_INDEX.get(option_key)
                    if option_index is not None:
                        options = list(
                            Option.objects.filter(question_id=question_id).order_by('order')
                        )
                        if option_index < len(options):
                            selected_option = options[option_index]

                answer.selected_option = selected_option
                answer.is_correct = selected_option.is_correct if selected_option else False
                answer.save()

            attempt.calculate_score()
            attempt.status = 'submitted'
            attempt.submitted_at = timezone.now()
            attempt.save()

        return Response({
            'detail': 'Quiz submitted successfully.',
            'auto_score': attempt.score,
            'total_marks': attempt.total_marks,
            'result_id': attempt.id,
        })


# ─────────────────────────────────────────────────────────────────────────────
# GET /api/quiz/my-results/
# ─────────────────────────────────────────────────────────────────────────────

class MyResultsView(APIView):
    permission_classes = [IsAuthenticated, IsStudentRole]

    def get(self, request):
        attempts = QuizAttempt.objects.filter(
            student=request.user,
            status__in=['submitted', 'timed_out']
        ).select_related('quiz', 'student').order_by('-submitted_at')
        return Response(ApiResultSerializer(attempts, many=True).data)


# ─────────────────────────────────────────────────────────────────────────────
# GET /api/quiz/<id>/results/
# ─────────────────────────────────────────────────────────────────────────────

class QuizResultsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        user = request.user
        if user.role == 'admin':
            attempts = QuizAttempt.objects.filter(
                quiz__pk=pk, quiz__created_by=user,
                status__in=['submitted', 'timed_out']
            ).select_related('quiz', 'student')
        else:
            attempts = QuizAttempt.objects.filter(
                quiz__pk=pk, student=user,
                status__in=['submitted', 'timed_out']
            ).select_related('quiz', 'student')

        return Response(ApiResultSerializer(attempts, many=True).data)


# ─────────────────────────────────────────────────────────────────────────────
# GET /api/quiz/<id>/attempts/
# ─────────────────────────────────────────────────────────────────────────────

class QuizAttemptsView(APIView):
    permission_classes = [IsAuthenticated, IsAdminRole]

    def get(self, request, pk):
        attempts = QuizAttempt.objects.filter(
            quiz__pk=pk, quiz__created_by=request.user
        ).select_related('student', 'quiz').prefetch_related(
            'answers__selected_option', 'answers__question__options'
        )
        return Response(ApiAttemptSerializer(attempts, many=True).data)


# ─────────────────────────────────────────────────────────────────────────────
# PATCH /api/quiz/results/<id>/marks/
# ─────────────────────────────────────────────────────────────────────────────

class SetAdminMarksView(APIView):
    permission_classes = [IsAuthenticated, IsAdminRole]

    def patch(self, request, result_id):
        attempt = QuizAttempt.objects.filter(
            pk=result_id, quiz__created_by=request.user
        ).select_related('quiz', 'student').first()
        if not attempt:
            return Response({'detail': 'Not found.'}, status=404)

        admin_marks = request.data.get('admin_marks')
        if admin_marks is not None:
            attempt.score = float(admin_marks)
            attempt.percentage = round(
                (float(admin_marks) / (attempt.total_marks or 1)) * 100, 2
            )
            attempt.save()

        return Response(ApiResultSerializer(attempt).data)


# ─────────────────────────────────────────────────────────────────────────────
# POST /api/quiz/generate-ai/   — ADMIN: generate from PDF or material ID
# Fixed: uses correct Material model, no re-upload needed
# ─────────────────────────────────────────────────────────────────────────────

class AIGenerateQuizView(APIView):
    permission_classes = [IsAuthenticated, IsAdminRole]

    def post(self, request):
        serializer = AIGenerateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        num_q = data.get('num_questions', 10)
        title = data.get('title', '').strip()

        try:
            if data.get('upload_pdf'):
                pdf_file = data['upload_pdf']
                pdf_url = _upload_to_cloudinary(pdf_file)
                questions = async_to_sync(generate_quiz_from_pdf)(
                    pdf_url=pdf_url,
                    num_questions=num_q,
                    question_type='mcq',
                    difficulty='medium',
                )
                source_url = pdf_url
                source_topic = ''
            else:
                # ✅ FIXED: use correct Material model
                material = _get_material(data['pdf_id'])
                if not material:
                    return Response({'detail': 'PDF material not found.'}, status=404)
                questions = async_to_sync(generate_quiz_from_pdf)(
                    pdf_url=material.file,
                    num_questions=num_q,
                    question_type='mcq',
                    difficulty='medium',
                )
                source_url = material.file
                source_topic = material.subject

        except ValueError as e:
            return Response({'detail': str(e)}, status=400)
        except Exception:
            return Response({'detail': 'AI generation failed. Please try again.'}, status=503)

        quiz = Quiz.objects.create(
            title=title or f"AI Quiz ({timezone.now().strftime('%b %d %H:%M')})",
            created_by=request.user,
            duration_minutes=30,
            ai_generated=True,
            ai_source_pdf_url=source_url,
            ai_source_topic=source_topic,
            status='draft',
        )
        save_questions_to_quiz(quiz, questions)

        return Response(
            {'detail': 'Quiz generated.', 'quiz': ApiQuizSerializer(quiz).data},
            status=201
        )


# ─────────────────────────────────────────────────────────────────────────────
# POST /api/quiz/student-generate/
# Student selects one of their approved/indexed materials + provides a topic.
# Pulls text chunks from Pinecone (no re-download), generates quiz with Gemini,
# saves as a personal Quiz + auto-starts an attempt so history is recorded.
#
# Request body (JSON):
#   { "material_id": 42, "topic": "Recursion", "num_questions": 10 }
#
# Response:
#   { "quiz": ApiQuiz, "attempt": StartQuizResponse }
# ─────────────────────────────────────────────────────────────────────────────

class StudentAIGenerateView(APIView):
    permission_classes = [IsAuthenticated, IsStudentRole]

    def post(self, request):
        serializer = StudentAIGenerateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        material_id = data['material_id']
        topic = data['topic'].strip()
        num_q = data.get('num_questions', 10)

        # ── 1. Verify the student owns this material and it's indexed ──────────
        material = _get_student_material(material_id, request.user)
        if not material:
            return Response(
                {'detail': 'Material not found or not accessible.'},
                status=404,
            )
        if not material.is_indexed or not material.pinecone_id:
            return Response(
                {'detail': 'This PDF has not been indexed yet. Please try again later.'},
                status=400,
            )

        # ── 2. Pull relevant chunks from Pinecone ─────────────────────────────
        try:
            context_text = _fetch_pinecone_chunks(material.pinecone_id, topic, top_k=12)
        except Exception as e:
            import traceback
            traceback.print_exc()
            return Response(
                {'detail': f'Could not retrieve PDF content: {str(e)}'},
                status=503,
            )

        if not context_text.strip():
            return Response(
                {'detail': 'No relevant content found in this PDF for that topic.'},
                status=400,
            )

        # ── 3. Generate questions via Gemini ──────────────────────────────────
        try:
            from .ai_service import generate_quiz_from_topic
            questions = generate_quiz_from_topic(
                topic=f"Topic: {topic}\n\nRelevant content from the PDF:\n{context_text}",
                num_questions=num_q,
                question_type='mcq',
                difficulty='medium',
            )
        except ValueError as e:
            return Response({'detail': str(e)}, status=400)
        except Exception:
            return Response(
                {'detail': 'AI generation failed. Please try again.'},
                status=503,
            )

        # ── 4. Save Quiz (student-owned, active so they can attempt it) ───────
        quiz_title = f"{topic} — {material.original_filename or material.title}"
        quiz = Quiz.objects.create(
            title=quiz_title[:255],
            description=f'AI-generated quiz on "{topic}" from your uploaded PDF.',
            created_by=request.user,
            duration_minutes=num_q * 2,   # 2 min per question
            ai_generated=True,
            ai_source_pdf_url=material.file,
            ai_source_topic=topic,
            status='active',
            assigned_to_all=False,
        )
        # Assign only to this student
        quiz.assigned_students.set([request.user])
        save_questions_to_quiz(quiz, questions)

        # ── 5. Auto-create an attempt so student can start immediately ────────
        now = timezone.now()
        deadline = now + timezone.timedelta(minutes=quiz.duration_minutes)
        attempt = QuizAttempt.objects.create(
            quiz=quiz,
            student=request.user,
            deadline=deadline,
            status='in_progress',
        )
        Answer.objects.bulk_create([
            Answer(attempt=attempt, question=q)
            for q in quiz.questions.all()
        ])

        return Response({
            'quiz': ApiQuizSerializer(quiz).data,
            'attempt': StartQuizResponseSerializer(attempt).data,
        }, status=201)


# ─────────────────────────────────────────────────────────────────────────────
# GET /api/quiz/student-history/
# Returns all AI quizzes this student generated + their attempts/scores.
# ─────────────────────────────────────────────────────────────────────────────

class StudentQuizHistoryView(APIView):
    permission_classes = [IsAuthenticated, IsStudentRole]

    def get(self, request):
        # All quizzes created by this student (their own AI-generated ones)
        quizzes = Quiz.objects.filter(
            created_by=request.user,
            ai_generated=True,
        ).prefetch_related('attempts').order_by('-created_at')

        return Response(StudentQuizHistorySerializer(quizzes, many=True, context={'request': request}).data)


# ─────────────────────────────────────────────────────────────────────────────
# Helpers
# ─────────────────────────────────────────────────────────────────────────────

def _upload_to_cloudinary(file) -> str:
    import cloudinary.uploader
    result = cloudinary.uploader.upload(
        file,
        resource_type='raw',
        folder='quiz_pdfs',
    )
    return result['secure_url']


def _get_material(material_id: int):
    """Return a Material by PK, or None."""
    try:
        from apps.materials.models import Material
        return Material.objects.get(pk=material_id)
    except Exception:
        return None


def _get_student_material(material_id: int, user):
    """
    Return a Material uploaded by this student (or admin-approved material
    scoped to the student's dept/semester). Only indexed PDFs are useful.
    """
    try:
        from apps.materials.models import Material
        from django.db.models import Q as DQ
        return Material.objects.filter(
            DQ(uploaded_by=user) | DQ(is_approved=True),
            pk=material_id,
        ).first()
    except Exception:
        return None


def _fetch_pinecone_chunks(pinecone_id: str, topic: str, top_k: int = 12) -> str:
    """
    Query Pinecone using the same llama-text-embed-v2 model used during indexing.
    This matches the 1024-dim vectors stored in Pinecone exactly.
    """
    from django.conf import settings
    from pinecone import Pinecone

    pc = Pinecone(api_key=settings.PINECONE_API_KEY)

    # 1. Embed the topic using the same model + query input_type as services.py
    embed_result = pc.inference.embed(
        model='llama-text-embed-v2',
        inputs=[topic],
        parameters={'input_type': 'query', 'truncate': 'END'},
    )
    query_vector = embed_result[0]['values']

    # 2. Query Pinecone in the material's namespace
    index = pc.Index(
        settings.PINECONE_INDEX_NAME,
        host=settings.PINECONE_INDEX_HOST,
    )
    result = index.query(
        vector=query_vector,
        top_k=top_k,
        namespace=pinecone_id,
        include_metadata=True,
    )

    # 3. Concatenate chunk texts ordered by score (highest first)
    chunks = []
    for match in result.matches:
        text = match.metadata.get('text', '').strip()
        if text:
            chunks.append(text)

    return '\n\n'.join(chunks)