from django.contrib.auth import get_user_model
from django.contrib.auth.tokens import PasswordResetTokenGenerator
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.utils.encoding import force_bytes, force_str
from django.core.mail import send_mail
from django.conf import settings

from rest_framework import generics, permissions, status, filters
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from .models import StudentWhitelist
from .serializers import (
    RegisterSerializer,
    UserSerializer,
    EmailLoginSerializer,
    ForgotPasswordSerializer,
    ResetPasswordSerializer,
    StudentWhitelistSerializer,   # ← new
)

User = get_user_model()


# ── Permission: admin role only ───────────────────────────────────────────────
class IsAdmin(permissions.BasePermission):
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated and
            getattr(request.user, 'role', None) == 'admin'
        )


# ── Register ──────────────────────────────────────────────────────────────────
class RegisterView(generics.CreateAPIView):
    queryset           = User.objects.all()
    serializer_class   = RegisterSerializer
    permission_classes = [permissions.AllowAny]


# ── Login ─────────────────────────────────────────────────────────────────────
class EmailLoginView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = EmailLoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return Response(serializer.validated_data)


# ── Users list ────────────────────────────────────────────────────────────────
class UserListView(generics.ListAPIView):
    queryset           = User.objects.all()
    serializer_class   = UserSerializer
    permission_classes = [permissions.IsAuthenticated]


# ── User detail / update / delete ─────────────────────────────────────────────
class UserDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset           = User.objects.all()
    serializer_class   = UserSerializer
    permission_classes = [permissions.IsAuthenticated]


# ── Forgot Password ───────────────────────────────────────────────────────────
class ForgotPasswordView(APIView):
    """
    POST /api/auth/forgot-password/
    Body: { "email": "user@example.com" }
    Always returns 200 — never reveals whether the email exists.
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = ForgotPasswordSerializer(
            data=request.data, context={'request': request}
        )
        serializer.is_valid(raise_exception=True)

        user = serializer.context.get('user')

        if user:
            token_generator = PasswordResetTokenGenerator()
            uid   = urlsafe_base64_encode(force_bytes(user.pk))
            token = token_generator.make_token(user)

            if user.role == 'admin':
                base_path = '/admin/reset-password'
            else:
                base_path = '/reset-password'

            reset_url = (
                f"{settings.FRONTEND_URL}{base_path}"
                f"?uid={uid}&token={token}"
            )

            _send_reset_email(user, reset_url)

        return Response(
            {'detail': 'If that email is registered, a reset link has been sent.'},
            status=status.HTTP_200_OK,
        )


# ── Reset Password ────────────────────────────────────────────────────────────
class ResetPasswordView(APIView):
    """
    POST /api/auth/reset-password/
    Body: { uid, token, new_password, confirm_password }
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = ResetPasswordSerializer(
            data=request.data, context={'request': request}
        )
        serializer.is_valid(raise_exception=True)

        user = serializer.context['user']
        user.set_password(serializer.validated_data['new_password'])
        user.save()

        return Response(
            {
                'detail': 'Password reset successfully. You can now log in.',
                'role':   user.role,
            },
            status=status.HTTP_200_OK,
        )


# ── Verify Reset Token ────────────────────────────────────────────────────────
class VerifyResetTokenView(APIView):
    """
    GET /api/auth/reset-password/verify/?uid=MQ&token=abc123
    200 { valid: true,  role: "student"|"admin" }
    400 { valid: false, detail: "..." }
    """
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        uid   = request.query_params.get('uid',   '')
        token = request.query_params.get('token', '')

        try:
            user_pk = force_str(urlsafe_base64_decode(uid))
            user    = User.objects.get(pk=user_pk)
        except (User.DoesNotExist, ValueError, TypeError, OverflowError):
            return Response(
                {'valid': False, 'detail': 'Invalid link.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        token_generator = PasswordResetTokenGenerator()
        if token_generator.check_token(user, token):
            return Response(
                {'valid': True, 'role': user.role},
                status=status.HTTP_200_OK,
            )

        return Response(
            {'valid': False, 'detail': 'Link has expired or already been used.'},
            status=status.HTTP_400_BAD_REQUEST,
        )


# ── Email helper ──────────────────────────────────────────────────────────────
def _send_reset_email(user, reset_url: str):
    subject = 'NeuraLearn — Password Reset Request'

    text_body = (
        f"Hi {user.username},\n\n"
        f"Click the link below to reset your password (valid for 1 hour):\n"
        f"{reset_url}\n\n"
        f"If you did not request this, ignore this email.\n\n"
        f"— The NeuraLearn Team"
    )

    html_body = f"""
<!DOCTYPE html>
<html>
<body style="font-family: Arial, sans-serif; background: #f8fafc; padding: 32px;">
  <div style="max-width: 480px; margin: 0 auto; background: white;
              border-radius: 12px; padding: 32px; box-shadow: 0 2px 8px rgba(0,0,0,0.08);">
    <h2 style="color: #0f172a; margin-bottom: 8px;">Password Reset</h2>
    <p style="color: #64748b;">Hi <strong>{user.username}</strong>,</p>
    <p style="color: #64748b;">
      You requested a password reset for your <strong>NeuraLearn</strong> account.
    </p>
    <p style="color: #94a3b8; font-size: 13px;">
      This link expires in <strong>1 hour</strong>.
    </p>
    <div style="text-align: center; margin: 28px 0;">
      <a href="{reset_url}"
         style="background: linear-gradient(135deg, #06b6d4, #a855f7);
                color: white; padding: 14px 32px; border-radius: 8px;
                text-decoration: none; font-weight: 600; font-size: 15px;
                display: inline-block;">
        Reset My Password
      </a>
    </div>
    <p style="color: #94a3b8; font-size: 12px;">
      Or copy this link:<br/>
      <a href="{reset_url}" style="color: #06b6d4; word-break: break-all;">{reset_url}</a>
    </p>
    <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
    <p style="color: #94a3b8; font-size: 12px;">
      If you didn't request this, ignore this email. Your password won't change.
    </p>
  </div>
</body>
</html>"""

    send_mail(
        subject        = subject,
        message        = text_body,
        from_email     = settings.DEFAULT_FROM_EMAIL,
        recipient_list = [user.email],
        html_message   = html_body,
        fail_silently  = False,
    )


# ═════════════════════════════════════════════════════════════════════════════
# STUDENT WHITELIST VIEWS  (admin role only)
# ═════════════════════════════════════════════════════════════════════════════

class StudentWhitelistListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/admin/students/
         ?search=email_or_name  &semester=3  &department=CS
         &is_registered=true|false  &is_active=true|false

    POST /api/admin/students/
         { email, semester, department, full_name, notes }
    """
    serializer_class   = StudentWhitelistSerializer
    permission_classes = [IsAdmin]
    filter_backends    = [filters.SearchFilter, filters.OrderingFilter]
    search_fields      = ['email', 'full_name', 'department']
    ordering_fields    = ['created_at', 'email', 'semester']
    ordering           = ['-created_at']

    def get_queryset(self):
        qs     = StudentWhitelist.objects.all()
        params = self.request.query_params

        if semester := params.get('semester'):
            qs = qs.filter(semester=semester)
        if department := params.get('department'):
            qs = qs.filter(department__icontains=department)
        if (is_reg := params.get('is_registered')) is not None:
            qs = qs.filter(is_registered=is_reg.lower() == 'true')
        if (is_act := params.get('is_active')) is not None:
            qs = qs.filter(is_active=is_act.lower() == 'true')

        return qs


class StudentWhitelistDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    GET    /api/admin/students/<id>/
    PATCH  /api/admin/students/<id>/  { semester, department, full_name, notes }
    DELETE /api/admin/students/<id>/  → removes entry + deactivates User if registered
    """
    queryset           = StudentWhitelist.objects.all()
    serializer_class   = StudentWhitelistSerializer
    permission_classes = [IsAdmin]
    http_method_names  = ['get', 'patch', 'delete', 'head', 'options']  # no PUT

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()

        # Deactivate their User account if they already signed up
        if instance.is_registered:
            try:
                student_user = User.objects.get(email=instance.email)
                student_user.is_active = False
                student_user.save(update_fields=['is_active'])
            except User.DoesNotExist:
                pass

        instance.delete()
        return Response(
            {'detail': 'Student removed. Account access has been revoked.'},
            status=status.HTTP_200_OK,
        )


class ToggleStudentAccessView(APIView):
    """
    PATCH /api/admin/students/<id>/toggle/
    Flips is_active on whitelist entry + mirrors on User if registered.
    Fully reversible — admin can re-enable anytime.
    """
    permission_classes = [IsAdmin]

    def patch(self, request, pk):
        try:
            entry = StudentWhitelist.objects.get(pk=pk)
        except StudentWhitelist.DoesNotExist:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)

        entry.is_active = not entry.is_active
        entry.save(update_fields=['is_active'])

        if entry.is_registered:
            try:
                student_user = User.objects.get(email=entry.email)
                student_user.is_active = entry.is_active
                student_user.save(update_fields=['is_active'])
            except User.DoesNotExist:
                pass

        action = 'restored' if entry.is_active else 'revoked'
        return Response(
            {
                'detail':    f"Access {action} for {entry.email}.",
                'is_active': entry.is_active,
            },
            status=status.HTTP_200_OK,
        )


class WhitelistStatsView(APIView):
    """
    GET /api/admin/students/stats/
    Returns counts for the 4 admin dashboard stat cards.
    """
    permission_classes = [IsAdmin]

    def get(self, request):
        qs = StudentWhitelist.objects.all()
        return Response({
            'total':      qs.count(),
            'registered': qs.filter(is_registered=True).count(),
            'pending':    qs.filter(is_registered=False, is_active=True).count(),
            'inactive':   qs.filter(is_active=False).count(),
        })