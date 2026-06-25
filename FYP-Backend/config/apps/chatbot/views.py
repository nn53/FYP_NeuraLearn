import logging

from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.permissions import IsAuthenticated

from .models import ChatSession, ChatMessage
from .serializers import (
    ChatSessionSerializer,
    ChatSessionDetailSerializer,
    ChatMessageSerializer,
    StudentSendMessageSerializer,
    AdminSendMessageSerializer,
    CreateSessionSerializer,
)
from .permissions import IsStudent, IsAdmin
from .ai_service import (
    student_chat,
    student_pdf_chat,
    admin_chat,
    admin_chat_with_file,
    admin_generate_report,
)
from .pdf_service import (
    upload_pdf_and_index,
    query_pdf_context,
    delete_pdf_vectors,
)

logger = logging.getLogger(__name__)


# ─────────────────────────────────────────────────────────────────────────────
# Shared helpers
# ─────────────────────────────────────────────────────────────────────────────

def _get_or_create_session(user, session_id, session_type, role):
    if session_id:
        return get_object_or_404(ChatSession, id=session_id, user=user)
    return ChatSession.objects.create(
        user         = user,
        role         = role,
        session_type = session_type,
        created_by   = user.username,
        updated_by   = user.username,
    )


def _session_response(session, assistant_msg, structured_data=None):
    return {
        'session_id':      session.id,
        'session_title':   session.title,
        'session_type':    session.session_type,
        'user_message':    ChatMessageSerializer(
                               session.messages.filter(role='user').last()
                           ).data,
        'reply':           ChatMessageSerializer(assistant_msg).data,
        'structured_data': structured_data,
    }


# ═══════════════════════════════════════════════════════════════════
# SHARED — Sessions
# ═══════════════════════════════════════════════════════════════════

class SessionListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class   = ChatSessionSerializer

    def get_queryset(self):
        return ChatSession.objects.filter(
            user=self.request.user,
            role=self.request.user.role,
        )

    def create(self, request, *args, **kwargs):
        s = CreateSessionSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        session = ChatSession.objects.create(
            user         = request.user,
            role         = request.user.role,
            session_type = s.validated_data.get('session_type', 'general'),
            title        = s.validated_data.get('title', ''),
            created_by   = request.user.username,
            updated_by   = request.user.username,
        )
        return Response(
            ChatSessionSerializer(session).data,
            status=status.HTTP_201_CREATED,
        )


class SessionDetailView(generics.RetrieveDestroyAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class   = ChatSessionDetailSerializer

    def get_queryset(self):
        return ChatSession.objects.filter(user=self.request.user)

    def perform_destroy(self, instance):
        if getattr(instance, 'pdf_indexed', False):
            delete_pdf_vectors(instance.id)
        instance.delete()


class SessionClearView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, pk):
        session = get_object_or_404(ChatSession, pk=pk, user=request.user)
        count, _ = ChatMessage.objects.filter(session=session).delete()
        session.title      = ''
        session.updated_by = request.user.username
        session.save(update_fields=['title', 'updated_at', 'updated_by'])
        return Response({'detail': f'{count} messages cleared.'})


class MessageHistoryView(generics.ListAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class   = ChatMessageSerializer

    def get_queryset(self):
        session = get_object_or_404(
            ChatSession, id=self.kwargs['session_id'], user=self.request.user
        )
        return ChatMessage.objects.filter(session=session)


# ═══════════════════════════════════════════════════════════════════
# STUDENT — PDF Upload (unchanged)
# ═══════════════════════════════════════════════════════════════════

class StudentPDFUploadView(APIView):
    permission_classes = [IsAuthenticated, IsStudent]
    parser_classes     = [MultiPartParser, FormParser]

    def post(self, request):
        pdf_file   = request.FILES.get('pdf')
        session_id = request.data.get('session_id')

        if not pdf_file:
            return Response(
                {'detail': 'pdf file is required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not pdf_file.name.lower().endswith('.pdf'):
            return Response(
                {'detail': 'Only PDF files are accepted.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user    = request.user
        session = _get_or_create_session(
            user,
            int(session_id) if session_id else None,
            'pdf',
            'student',
        )

        try:
            result = upload_pdf_and_index(pdf_file, session.id, user.id)
        except Exception as exc:
            logger.error(f"PDF upload failed for user {user.id}: {exc}")
            return Response(
                {'detail': f'PDF processing failed: {str(exc)}'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        session.pdf_cloudinary_url = result['cloudinary_url']
        session.pdf_indexed        = result['chunk_count'] > 0
        session.updated_by         = user.username
        session.save(update_fields=[
            'pdf_cloudinary_url', 'pdf_indexed', 'updated_at', 'updated_by',
        ])

        return Response({
            'session_id':     session.id,
            'cloudinary_url': result['cloudinary_url'],
            'page_count':     result['page_count'],
            'chunk_count':    result['chunk_count'],
            'pdf_indexed':    session.pdf_indexed,
            'message': (
                'PDF uploaded and indexed. You can now ask questions about it.'
                if session.pdf_indexed
                else result.get('warning', 'PDF uploaded but no text could be extracted.')
            ),
        }, status=status.HTTP_201_CREATED)


# ═══════════════════════════════════════════════════════════════════
# STUDENT — Chat
# ═══════════════════════════════════════════════════════════════════

class StudentChatView(APIView):
    permission_classes = [IsAuthenticated, IsStudent]

    def post(self, request):
        import sys
        sys.stdout.write("=== STUDENT CHAT HIT ===\n")
        sys.stdout.write(f"DATA: {dict(request.data)}\n")
        sys.stdout.write(f"CONTENT TYPE: {request.content_type}\n")
        sys.stdout.flush()

        s = StudentSendMessageSerializer(data=request.data)
        if not s.is_valid():
            sys.stdout.write(f"ERRORS: {s.errors}\n")
            sys.stdout.flush()
            return Response(s.errors, status=status.HTTP_400_BAD_REQUEST)

        data         = s.validated_data
        user         = request.user
        session_type = data.get('session_type', 'general')
        pdf_id       = data.get('pdf_id')

        sys.stdout.write(f"pdf_id value: {pdf_id!r}, type: {type(pdf_id)}\n")
        sys.stdout.flush()

        session = _get_or_create_session(
            user, data.get('session_id'), session_type, 'student'
        )

        try:
                if session_type == 'pdf':
                    if pdf_id is None:
                        return Response(
                            {'detail': 'pdf_id is required for PDF Q&A mode.'},
                            status=status.HTTP_400_BAD_REQUEST,
                        )
                    try:
                        from apps.materials.models import Material
                        pdf_obj = Material.objects.get(id=pdf_id, uploaded_by=user)
                    except Material.DoesNotExist:
                        return Response(
                            {'detail': f'PDF {pdf_id} not found in your documents.'},
                            status=status.HTTP_404_NOT_FOUND,
                        )
                    if not pdf_obj.is_indexed:
                        return Response(
                            {'detail': f'"{pdf_obj.title}" is still being indexed. Please wait and try again.'},
                            status=status.HTTP_202_ACCEPTED,
                        )
                    context = query_pdf_context(data['message'], pdf_obj.id)
                    if not context:
                        context = "No relevant content found in the PDF for this question."
                    result = student_pdf_chat(session, data['message'], context)
                else:
                    result = student_chat(session, data['message'])

        except Exception as exc:
            logger.error(f"Student chat error: {exc}", exc_info=True)
            return Response(
                {'detail': f'AI service error: {str(exc)}'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        return Response(
            _session_response(session, result['message'], result.get('structured_data'))
        )


# ═══════════════════════════════════════════════════════════════════
# ADMIN — Chat
# ═══════════════════════════════════════════════════════════════════

class AdminChatView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def post(self, request):
        
        s = AdminSendMessageSerializer(data=request.data)
        if not s.is_valid():
            return Response(s.errors, status=status.HTTP_400_BAD_REQUEST)

        data         = s.validated_data
        user         = request.user
        session_type = data.get('session_type', 'analytics')

        session = _get_or_create_session(
            user, data.get('session_id'), session_type, 'admin'
        )

        try:
            result = admin_chat(session, data['message'])
        except Exception as exc:
            logger.error(f"Admin chat error: {exc}", exc_info=True)
            return Response(
                {'detail': f'AI service error: {str(exc)}'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        return Response(
            _session_response(session, result['message'], result.get('structured_data'))
        )


class AdminFileUploadChatView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]
    parser_classes     = [MultiPartParser, FormParser]

    def post(self, request):
        uploaded_file = request.FILES.get('file')
        message       = request.data.get('message', '').strip()
        session_id    = request.data.get('session_id')

        if not uploaded_file:
            return Response({'detail': 'file is required.'}, status=status.HTTP_400_BAD_REQUEST)
        if not message:
            return Response({'detail': 'message is required.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            file_content = uploaded_file.read().decode('utf-8', errors='replace')
        except Exception:
            return Response(
                {'detail': 'Could not read file. Supported formats: CSV, JSON, TXT.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user    = request.user
        session = _get_or_create_session(
            user,
            int(session_id) if session_id else None,
            'data_upload',
            'admin',
        )

        if not session.uploaded_file_name:
            session.uploaded_file_name = uploaded_file.name
            session.updated_by         = user.username
            session.save(update_fields=['uploaded_file_name', 'updated_at', 'updated_by'])

        try:
            result = admin_chat_with_file(session, message, file_content, uploaded_file.name)
        except Exception as exc:
            logger.error(f"Admin file upload chat error: {exc}", exc_info=True)
            return Response(
                {'detail': f'AI service error: {str(exc)}'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        return Response(
            _session_response(session, result['message'], result.get('structured_data'))
        )

class AdminGenerateReportView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def post(self, request):
        import json as _json
        from apps.analytics.services.admin_service import get_admin_dashboard

        user    = request.user
        session = _get_or_create_session(
            user,
            request.data.get('session_id'),
            'report',
            'admin',
        )

        try:
            stats   = get_admin_dashboard()
            context = _json.dumps(stats, indent=2, default=str)
            result  = admin_generate_report(session, context)
        except Exception as exc:
            logger.error(f"Admin report generation error: {exc}", exc_info=True)
            return Response(
                {'detail': f'Report generation failed: {str(exc)}'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        return Response(
            _session_response(session, result['message'], result.get('structured_data'))
        )
