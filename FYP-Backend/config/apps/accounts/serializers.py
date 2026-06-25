from django.utils import timezone
from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.contrib.auth.tokens import PasswordResetTokenGenerator
from django.utils.http import urlsafe_base64_decode
from django.utils.encoding import force_str
from rest_framework_simplejwt.tokens import RefreshToken

from .models import StudentWhitelist   # ← new import

User = get_user_model()


# ── RegisterSerializer ────────────────────────────────────────────────────────
class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model  = User
        fields = ['id', 'username', 'email', 'password', 'role']

    def validate_email(self, value):
        email = value.strip().lower()
        role  = self.initial_data.get('role', 'student')

        # Admins are created via Django admin / createsuperuser,
        # so we only apply the whitelist check for students.
        if role != 'admin':
            try:
                entry = StudentWhitelist.objects.get(email=email)
            except StudentWhitelist.DoesNotExist:
                raise serializers.ValidationError(
                    "This email is not authorised for registration. "
                    "Please contact your administrator."
                )

            if not entry.is_active:
                raise serializers.ValidationError(
                    "Your access has been revoked. "
                    "Please contact your administrator."
                )

            if entry.is_registered:
                raise serializers.ValidationError(
                    "An account already exists for this email. "
                    "Please sign in instead."
                )

            # Stash so create() can mark it registered
            self._whitelist_entry = entry

        return email

    def create(self, validated_data):
        user = User.objects.create_user(
            username  = validated_data['username'],
            email     = validated_data['email'],
            password  = validated_data['password'],
            role      = validated_data.get('role', 'student'),
            is_active = True,
            created_by = (
                self.context['request'].user
                if self.context.get('request') and
                   self.context['request'].user.is_authenticated
                else None
            ),
        )

        # Mark whitelist entry as registered
        entry = getattr(self, '_whitelist_entry', None)
        if entry:
            entry.is_registered = True
            entry.registered_at = timezone.now()
            entry.save(update_fields=['is_registered', 'registered_at'])

        return user


# ── UserSerializer ────────────────────────────────────────────────────────────
class UserSerializer(serializers.ModelSerializer):
    password         = serializers.CharField(write_only=True, required=False, min_length=8)
    current_password = serializers.CharField(write_only=True, required=False)

    class Meta:
        model  = User
        fields = [
            'id', 'username', 'email', 'role',
            'password', 'current_password',
            # ── audit (read-only) ──────────────────────
            'created_at', 'updated_at',
            'created_by', 'updated_by',
        ]
        read_only_fields = ['id', 'role', 'created_at', 'updated_at', 'created_by']

    def update(self, instance, validated_data):
        current_password = validated_data.pop('current_password', None)
        new_password     = validated_data.pop('password', None)

        if new_password:
            if not current_password:
                raise serializers.ValidationError(
                    {'current_password': 'Required to change password.'}
                )
            if not instance.check_password(current_password):
                raise serializers.ValidationError(
                    {'current_password': 'Incorrect password.'}
                )
            instance.set_password(new_password)

        # Stamp updated_by
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            instance.updated_by = request.user

        return super().update(instance, validated_data)


# ── EmailLoginSerializer ──────────────────────────────────────────────────────
class EmailLoginSerializer(serializers.Serializer):
    email    = serializers.EmailField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate(self, data):
        email    = data.get('email').strip().lower()
        password = data.get('password')

        try:
            user = User.objects.get(email__iexact=email)
        except User.DoesNotExist:
            raise serializers.ValidationError({'detail': 'Invalid credentials'})

        if not user.check_password(password):
            raise serializers.ValidationError({'detail': 'Invalid credentials'})

        if not user.is_active:
            raise serializers.ValidationError({'detail': 'Account inactive'})

        refresh = RefreshToken.for_user(user)
        return {
            'access':  str(refresh.access_token),
            'refresh': str(refresh),
            'user':    UserSerializer(user).data,
        }


# ── ForgotPasswordSerializer ──────────────────────────────────────────────────
class ForgotPasswordSerializer(serializers.Serializer):
    email = serializers.EmailField()

    def validate_email(self, value):
        try:
            user = User.objects.get(email__iexact=value.strip().lower())
        except User.DoesNotExist:
            # Do NOT reveal whether the email exists — always return success
            return value
        self.context['user'] = user
        return value


# ── ResetPasswordSerializer ───────────────────────────────────────────────────
class ResetPasswordSerializer(serializers.Serializer):
    uid              = serializers.CharField()
    token            = serializers.CharField()
    new_password     = serializers.CharField(write_only=True, min_length=8)
    confirm_password = serializers.CharField(write_only=True)

    def validate(self, data):
        if data['new_password'] != data['confirm_password']:
            raise serializers.ValidationError(
                {'confirm_password': 'Passwords do not match.'}
            )

        try:
            uid  = force_str(urlsafe_base64_decode(data['uid']))
            user = User.objects.get(pk=uid)
        except (User.DoesNotExist, ValueError, TypeError, OverflowError):
            raise serializers.ValidationError({'uid': 'Invalid reset link.'})

        token_generator = PasswordResetTokenGenerator()
        if not token_generator.check_token(user, data['token']):
            raise serializers.ValidationError(
                {'token': 'Reset link is invalid or has expired (valid for 1 hour).'}
            )

        self.context['user'] = user
        self.context['role'] = user.role
        return data


# ── StudentWhitelistSerializer ────────────────────────────────────────────────
class StudentWhitelistSerializer(serializers.ModelSerializer):
    added_by_username = serializers.CharField(
        source='added_by.username', read_only=True
    )
    semester_display = serializers.CharField(
        source='get_semester_display', read_only=True
    )

    class Meta:
        model  = StudentWhitelist
        fields = [
            'id', 'email', 'semester', 'semester_display',
            'department', 'full_name', 'notes',
            'is_registered', 'is_active', 'registered_at',
            'added_by', 'added_by_username',
            'created_at', 'updated_at',
        ]
        read_only_fields = [
            'id', 'is_registered', 'registered_at',
            'added_by', 'added_by_username',
            'created_at', 'updated_at',
            'semester_display',
        ]

    def validate_email(self, value):
        return value.strip().lower()

    def create(self, validated_data):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            validated_data['added_by'] = request.user
        return super().create(validated_data)