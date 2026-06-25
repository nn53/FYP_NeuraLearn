from rest_framework import serializers
from .models import Student
from django.contrib.auth import get_user_model

User = get_user_model()

class UserMiniSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'role']

class StudentSerializer(serializers.ModelSerializer):
    user        = UserMiniSerializer(read_only=True)
    created_by  = UserMiniSerializer(read_only=True)
    updated_by  = UserMiniSerializer(read_only=True)

    class Meta:
        model  = Student
        fields = [
            'id', 'user',
            'department', 'semester', 'roll_number',
            'created_by', 'updated_by',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['created_at', 'updated_at', 'created_by', 'updated_by']


class StudentWriteSerializer(serializers.ModelSerializer):
    """Used for create/update — accepts user id not nested object"""
    class Meta:
        model  = Student
        fields = ['user', 'department', 'semester', 'roll_number']