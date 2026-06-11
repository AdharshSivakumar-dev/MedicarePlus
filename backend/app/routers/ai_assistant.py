"""MediCare Plus – AI Assistant Router"""
from fastapi import APIRouter, Depends
from datetime import datetime
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas.schemas import AIChatMessage, AIChatResponse
from app.services.ai_service import get_ai_response, build_context
from app.dependencies import get_current_active_user
from pydantic import BaseModel
from typing import Optional

router = APIRouter(prefix="/api/v1/ai", tags=["AI Assistant"])


class AIAskRequest(BaseModel):
    prompt: str
    context: Optional[str] = None


@router.post("/chat", response_model=AIChatResponse)
def chat_with_ai(
    data: AIChatMessage,
    current_user=Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Send a message to the MediBot AI assistant with role-scoped context."""
    context = build_context(db, current_user)
    response_text = get_ai_response(data.message, context)
    return AIChatResponse(response=response_text, timestamp=datetime.utcnow())


@router.post("/ask")
def ask_ai(
    data: AIAskRequest,
    current_user=Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Send a prompt to the AI assistant (compatible with frontend ask endpoint)."""
    context = build_context(db, current_user)
    if data.context:
        context = f"Page/UI Context: {data.context}\n" + context
    response_text = get_ai_response(data.prompt, context)
    return {"response": response_text}

