from rest_framework import serializers
from django.utils import timezone
from .models import Quiz, Question, Option, QuizAttempt, Answer

OPTION_INDEX_TO_KEY = {0: 'a', 1: 'b', 2: 'c', 3: 'd'}
OPTION_KEY_TO_INDEX = {'a': 0, 'b': 1, 'c': 2, 'd': 3}


# ── Question: admin write ─────────────────────────────────────────────────────

class OptionWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Option
        fields = ['id', 'text', 'is_correct', 'order']


class QuestionWriteSerializer(serializers.ModelSerializer):
    options = OptionWriteSerializer(many=True)

    class Meta:
        model = Question
        fields = ['id', 'text', 'question_type', 'marks', 'order', 'explanation', 'options']

    def create(self, validated_data):
        options_data = validated_data.pop('options')
        question = Question.objects.create(**validated_data)
        for opt in options_data:
            Option.objects.create(question=question, **opt)
        return question

    def update(self, instance, validated_data):
        options_data = validated_data.pop('options', [])
        for attr, val in validated_data.items():
            setattr(instance, attr, val)
        instance.save()
        if options_data:
            instance.options.all().delete()
            for opt in options_data:
                Option.objects.create(question=instance, **opt)
        return instance


# ── Question: student (option_a/b/c/d, no correct_answer) ────────────────────

class ApiQuestionSerializer(serializers.ModelSerializer):
    question_text = serializers.CharField(source='text')
    option_a = serializers.SerializerMethodField()
    option_b = serializers.SerializerMethodField()
    option_c = serializers.SerializerMethodField()
    option_d = serializers.SerializerMethodField()

    class Meta:
        model = Question
        fields = ['id', 'question_text', 'option_a', 'option_b', 'option_c', 'option_d', 'marks', 'order']

    def _get_option(self, obj, index):
        opts = list(obj.options.all())
        return opts[index].text if index < len(opts) else ''

    def get_option_a(self, obj): return self._get_option(obj, 0)
    def get_option_b(self, obj): return self._get_option(obj, 1)
    def get_option_c(self, obj): return self._get_option(obj, 2)
    def get_option_d(self, obj): return self._get_option(obj, 3)


# ── Quiz list serializer ──────────────────────────────────────────────────────

class ApiQuizSerializer(serializers.ModelSerializer):
    quiz_type = serializers.SerializerMethodField()
    is_accepting_attempts = serializers.SerializerMethodField()
    time_limit_minutes = serializers.IntegerField(source='duration_minutes')
    scheduled_start = serializers.DateTimeField(source='starts_at')
    scheduled_end = serializers.DateTimeField(source='ends_at')
    total_questions = serializers.SerializerMethodField()
    total_marks = serializers.SerializerMethodField()
    department = serializers.SerializerMethodField()
    semester = serializers.SerializerMethodField()
    is_private = serializers.SerializerMethodField()
    is_published = serializers.SerializerMethodField()
    created_by_name = serializers.SerializerMethodField()

    class Meta:
        model = Quiz
        fields = [
            'id', 'title', 'description',
            'department', 'semester',
            'quiz_type', 'is_private', 'is_published',
            'time_limit_minutes', 'scheduled_start', 'scheduled_end',
            'is_accepting_attempts', 'total_questions', 'total_marks',
            'created_at', 'created_by_name',
        ]

    def get_quiz_type(self, obj):
        return 'ai_generated' if obj.ai_generated else 'manual'

    def get_is_accepting_attempts(self, obj):
        return obj.is_available

    def get_total_questions(self, obj):
        return obj.questions.count()

    def get_total_marks(self, obj):
        return obj.total_marks

    def get_department(self, obj):
        return obj.ai_source_topic or ''

    def get_semester(self, obj):
        return 0

    def get_is_private(self, obj):
        return not obj.assigned_to_all

    def get_is_published(self, obj):
        return obj.status == 'active'

    def get_created_by_name(self, obj):
        return obj.created_by.get_full_name() or obj.created_by.username


# ── Quiz write serializer ─────────────────────────────────────────────────────

class QuizWriteSerializer(serializers.ModelSerializer):
    time_limit_minutes = serializers.IntegerField(write_only=True)
    scheduled_start = serializers.DateTimeField(write_only=True, required=False, allow_null=True)
    scheduled_end = serializers.DateTimeField(write_only=True, required=False, allow_null=True)
    is_published = serializers.BooleanField(write_only=True, default=False)
    department = serializers.CharField(write_only=True, required=False, allow_blank=True, default='')
    semester = serializers.IntegerField(write_only=True, required=False, default=0)
    quiz_type = serializers.ChoiceField(
        choices=['manual', 'doc_import', 'ai_generated'],
        write_only=True, required=False, default='manual'
    )

    class Meta:
        model = Quiz
        fields = [
            'title', 'description',
            'department', 'semester',
            'time_limit_minutes', 'scheduled_start', 'scheduled_end',
            'is_published', 'quiz_type',
        ]

    def validate(self, data):
        s = data.get('scheduled_start')
        e = data.get('scheduled_end')
        if s and e and s >= e:
            raise serializers.ValidationError("scheduled_end must be after scheduled_start.")
        return data

    def _to_internal(self, validated_data):
        return {
            'title': validated_data.get('title'),
            'description': validated_data.get('description', ''),
            'duration_minutes': validated_data.get('time_limit_minutes', 0),
            'starts_at': validated_data.get('scheduled_start'),
            'ends_at': validated_data.get('scheduled_end'),
            'status': 'active' if validated_data.get('is_published') else 'draft',
            'ai_generated': validated_data.get('quiz_type') == 'ai_generated',
            'ai_source_topic': validated_data.get('department', ''),
        }

    def create(self, validated_data):
        return Quiz.objects.create(**self._to_internal(validated_data))

    def update(self, instance, validated_data):
        mapped = self._to_internal(validated_data)
        for attr, val in mapped.items():
            if val is not None:
                setattr(instance, attr, val)
        instance.save()
        return instance


# ── Start quiz response ───────────────────────────────────────────────────────

class StartQuizResponseSerializer(serializers.ModelSerializer):
    attempt_id = serializers.IntegerField(source='id')
    attempt_deadline = serializers.DateTimeField(source='deadline')
    seconds_remaining = serializers.SerializerMethodField()
    questions = serializers.SerializerMethodField()

    class Meta:
        model = QuizAttempt
        fields = ['attempt_id', 'started_at', 'attempt_deadline', 'seconds_remaining', 'questions']

    def get_seconds_remaining(self, obj):
        if obj.deadline:
            remaining = (obj.deadline - timezone.now()).total_seconds()
            return max(0, int(remaining))
        return 86400

    def get_questions(self, obj):
        questions = obj.quiz.questions.prefetch_related('options').all()
        return ApiQuestionSerializer(questions, many=True).data


# ── Submit response ───────────────────────────────────────────────────────────

class SubmitQuizResponseSerializer(serializers.Serializer):
    detail = serializers.CharField()
    auto_score = serializers.FloatField()
    total_marks = serializers.FloatField()
    result_id = serializers.IntegerField()


# ── Results (history) ─────────────────────────────────────────────────────────

class ApiResultSerializer(serializers.ModelSerializer):
    quiz_title = serializers.CharField(source='quiz.title', read_only=True)
    student = serializers.IntegerField(source='student_id', read_only=True)
    student_username = serializers.CharField(source='student.username', read_only=True)
    student_email = serializers.EmailField(source='student.email', read_only=True)
    auto_score = serializers.FloatField(source='score')
    admin_marks = serializers.SerializerMethodField()
    final_score = serializers.SerializerMethodField()
    total_marks = serializers.FloatField()
    remarks = serializers.SerializerMethodField()
    date = serializers.SerializerMethodField()

    class Meta:
        model = QuizAttempt
        fields = [
            'id', 'quiz', 'quiz_title',
            'student', 'student_username', 'student_email',
            'auto_score', 'admin_marks', 'final_score',
            'total_marks', 'remarks', 'date',
        ]

    def get_admin_marks(self, obj):
        return None

    def get_final_score(self, obj):
        return obj.score

    def get_remarks(self, obj):
        if obj.percentage is None:
            return ''
        if obj.percentage >= 90: return 'Excellent'
        if obj.percentage >= 70: return 'Good'
        if obj.percentage >= 50: return 'Average'
        return 'Needs Improvement'

    def get_date(self, obj):
        if obj.submitted_at:
            return obj.submitted_at.strftime('%b %d, %Y')
        return obj.started_at.strftime('%b %d, %Y')


# ── Answer submission ─────────────────────────────────────────────────────────

class SubmitAnswerItemSerializer(serializers.Serializer):
    question_id = serializers.IntegerField()
    selected_option = serializers.ChoiceField(choices=['a', 'b', 'c', 'd'], allow_null=True)


class SubmitQuizSerializer(serializers.Serializer):
    answers = SubmitAnswerItemSerializer(many=True)


# ── Admin attempt serializer ──────────────────────────────────────────────────

class ApiAttemptSerializer(serializers.ModelSerializer):
    student_username = serializers.CharField(source='student.username', read_only=True)
    seconds_remaining = serializers.SerializerMethodField()
    is_expired = serializers.SerializerMethodField()
    attempt_deadline = serializers.DateTimeField(source='deadline')
    answers = serializers.SerializerMethodField()
    auto_score = serializers.FloatField(source='score')

    class Meta:
        model = QuizAttempt
        fields = [
            'id', 'quiz', 'student', 'student_username',
            'started_at', 'submitted_at', 'status',
            'auto_score', 'seconds_remaining', 'is_expired',
            'attempt_deadline', 'answers',
        ]

    def get_seconds_remaining(self, obj):
        if obj.deadline and obj.status == 'in_progress':
            return max(0, int((obj.deadline - timezone.now()).total_seconds()))
        return 0

    def get_is_expired(self, obj):
        if obj.deadline:
            return timezone.now() > obj.deadline
        return False

    def get_answers(self, obj):
        return [
            {
                'id': a.id,
                'question': a.question_id,
                'selected_option': OPTION_INDEX_TO_KEY.get(
                    list(a.question.options.all()).index(a.selected_option)
                    if a.selected_option else -1, None
                ),
                'is_correct': a.is_correct,
            }
            for a in obj.answers.select_related('selected_option').prefetch_related('question__options').all()
        ]


# ── Admin AI generation ───────────────────────────────────────────────────────

class AIGenerateSerializer(serializers.Serializer):
    upload_pdf = serializers.FileField(required=False)
    pdf_id = serializers.IntegerField(required=False)
    num_questions = serializers.IntegerField(default=10, min_value=1, max_value=30)
    title = serializers.CharField(max_length=255, required=False, allow_blank=True)
    extra_instructions = serializers.CharField(required=False, allow_blank=True)

    def validate(self, data):
        if not data.get('upload_pdf') and not data.get('pdf_id'):
            raise serializers.ValidationError("Provide either upload_pdf or pdf_id.")
        return data


# ── NEW: Student AI generation ────────────────────────────────────────────────

class StudentAIGenerateSerializer(serializers.Serializer):
    """
    Student requests a quiz from one of their own indexed PDFs.
    Body (JSON):
      { "material_id": 42, "topic": "Recursion", "num_questions": 10 }
    """
    material_id = serializers.IntegerField()
    topic = serializers.CharField(max_length=300)
    num_questions = serializers.IntegerField(default=10, min_value=3, max_value=25)

    def validate_topic(self, value):
        if not value.strip():
            raise serializers.ValidationError("Topic cannot be blank.")
        return value.strip()


# ── NEW: Student quiz history ─────────────────────────────────────────────────

class StudentQuizHistorySerializer(serializers.ModelSerializer):
    """
    Summarises an AI-generated quiz + this student's attempt result for
    the history panel.
    """
    total_questions = serializers.SerializerMethodField()
    attempt = serializers.SerializerMethodField()
    source_topic = serializers.CharField(source='ai_source_topic')
    source_pdf = serializers.CharField(source='ai_source_pdf_url')

    class Meta:
        model = Quiz
        fields = [
            'id', 'title', 'source_topic', 'source_pdf',
            'total_questions', 'duration_minutes', 'created_at',
            'attempt',
        ]

    def get_total_questions(self, obj):
        return obj.questions.count()

    def get_attempt(self, obj):
        user = self.context['request'].user
        attempt = obj.attempts.filter(student=user).first()
        if not attempt:
            return None
        return {
            'id': attempt.id,
            'status': attempt.status,
            'score': attempt.score,
            'total_marks': attempt.total_marks,
            'percentage': attempt.percentage,
            'submitted_at': attempt.submitted_at.strftime('%b %d, %Y') if attempt.submitted_at else None,
        }