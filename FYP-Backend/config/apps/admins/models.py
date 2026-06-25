from django.db import models
from django.conf import settings

User = settings.AUTH_USER_MODEL


class AdminProfile(models.Model):
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name='admin_profile'
    )
    department = models.CharField(max_length=100, blank=True, null=True)

    # Audit fields
    created_at  = models.DateTimeField(auto_now_add=True)
    created_by  = models.ForeignKey(
        User, null=True, blank=True,
        on_delete=models.SET_NULL,
        related_name='admin_profiles_created'
    )
    updated_at  = models.DateTimeField(auto_now=True)
    updated_by  = models.ForeignKey(
        User, null=True, blank=True,
        on_delete=models.SET_NULL,
        related_name='admin_profiles_updated'
    )

    def __str__(self):
        return self.user.username