"""
MediCare Plus – File Service
Handles local filesystem uploads for medical files, profile pictures, etc.
"""
import os
import uuid
import shutil
from pathlib import Path
from typing import Optional
from fastapi import UploadFile, HTTPException, status
from app.config import settings

ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp", "image/gif"}
ALLOWED_DOCUMENT_TYPES = {"application/pdf", "image/jpeg", "image/png"}
MAX_FILE_SIZE = settings.MAX_FILE_SIZE_MB * 1024 * 1024  # bytes


def _get_upload_path(subfolder: str) -> Path:
    """Return and ensure upload subdirectory exists."""
    path = Path(settings.UPLOAD_DIR) / subfolder
    path.mkdir(parents=True, exist_ok=True)
    return path


def save_file(upload_file: UploadFile, subfolder: str, allowed_types: set = None) -> str:
    """
    Save an uploaded file to local storage.

    Args:
        upload_file: FastAPI UploadFile object
        subfolder: Subdirectory under UPLOAD_DIR (e.g., 'profiles', 'medical')
        allowed_types: Set of allowed MIME types; None = allow all

    Returns:
        Relative URL path to the saved file (e.g., '/uploads/profiles/uuid.jpg')
    """
    if allowed_types and upload_file.content_type not in allowed_types:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=f"File type '{upload_file.content_type}' is not allowed.",
        )

    # Read and check size
    content = upload_file.file.read()
    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File size exceeds maximum allowed {settings.MAX_FILE_SIZE_MB}MB.",
        )

    # Generate unique filename preserving extension
    ext = Path(upload_file.filename).suffix.lower() if upload_file.filename else ".bin"
    filename = f"{uuid.uuid4().hex}{ext}"

    dest_path = _get_upload_path(subfolder) / filename
    with open(dest_path, "wb") as f:
        f.write(content)

    return f"/{settings.UPLOAD_DIR}/{subfolder}/{filename}"


def delete_file(file_url: str) -> bool:
    """Delete a file given its relative URL. Returns True if deleted."""
    if not file_url:
        return False
    # Strip leading slash
    relative = file_url.lstrip("/")
    path = Path(relative)
    if path.exists() and path.is_file():
        path.unlink()
        return True
    return False


def save_profile_picture(upload_file: UploadFile) -> str:
    return save_file(upload_file, "profiles", ALLOWED_IMAGE_TYPES)


def save_medical_document(upload_file: UploadFile) -> str:
    return save_file(upload_file, "medical", ALLOWED_DOCUMENT_TYPES)


def save_lab_result(upload_file: UploadFile) -> str:
    return save_file(upload_file, "lab_results", ALLOWED_DOCUMENT_TYPES)
