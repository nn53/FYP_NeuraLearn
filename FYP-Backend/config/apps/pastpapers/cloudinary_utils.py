"""
apps/pastpapers/cloudinary_utils.py
Handles PDF uploads / deletions on Cloudinary.

Requirements:
  pip install cloudinary
  CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET in settings / env
"""

import cloudinary
import cloudinary.uploader
from django.conf import settings

cloudinary.config(
    cloud_name=settings.CLOUDINARY_CLOUD_NAME,
    api_key=settings.CLOUDINARY_API_KEY,
    api_secret=settings.CLOUDINARY_API_SECRET,
    secure=True,
)


def upload_pastpaper(file, folder: str = "past_papers") -> dict:
    """
    Upload a PDF file to Cloudinary.
    Returns {'url': str, 'public_id': str}
    """
    result = cloudinary.uploader.upload(
        file,
        folder=folder,
        resource_type="raw",        # required for PDF/non-image files
        use_filename=True,
        unique_filename=True,
        overwrite=False,
    )
    return {
        "url": result["secure_url"],
        "public_id": result["public_id"],
    }


def delete_pastpaper(public_id: str) -> bool:
    """Delete a file from Cloudinary by public_id. Returns True on success."""
    result = cloudinary.uploader.destroy(public_id, resource_type="raw")
    return result.get("result") == "ok"