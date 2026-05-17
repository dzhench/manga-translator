import io
import os
import base64
from PIL import Image
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser
from rest_framework import status

from .gemini_service import translate_page_with_gemini
from .models import Manga, Page, ReadingProgress, Note


def pil_to_base64(img: Image.Image) -> str:
    buffer = io.BytesIO()
    if img.mode in ("RGBA", "P", "LA"):
        img = img.convert("RGB")
    img.save(buffer, format="JPEG", quality=80)
    buffer.seek(0)
    return base64.b64encode(buffer.read()).decode("utf-8")


def pil_to_bytes(img: Image.Image) -> bytes:
    buffer = io.BytesIO()
    if img.mode in ("RGBA", "P", "LA"):
        img = img.convert("RGB")
    img.save(buffer, format="JPEG", quality=80)
    buffer.seek(0)
    return buffer.read()


class HealthCheckView(APIView):
    def get(self, request):
        return Response({"status": "ok", "gemini_configured": bool(os.getenv("GEMINI_API_KEY"))})


class MangaListView(APIView):
    """GET /api/manga/ — list all manga in library"""

    def get(self, request):
        mangas = Manga.objects.all().order_by('-created_at')
        data = []
        for manga in mangas:
            progress = getattr(manga, 'progress', None)
            data.append({
                "id": manga.id,
                "title": manga.title,
                "file_name": manga.file_name,
                "total_pages": manga.total_pages,
                "last_page": progress.last_page if progress else 0,
                "cover": manga.cover,
                "created_at": manga.created_at.isoformat(),
            })
        return Response(data)


class UploadMangaView(APIView):
    """POST /api/upload/ — upload PDF, save all pages to DB"""
    parser_classes = [MultiPartParser]

    def post(self, request):
        file_obj = request.FILES.get("file")
        if not file_obj:
            return Response({"error": "No file provided."}, status=status.HTTP_400_BAD_REQUEST)

        file_name = file_obj.name
        images = []

        try:
            if file_name.lower().endswith(".pdf"):
                from pdf2image import convert_from_bytes
                images = convert_from_bytes(file_obj.read(), dpi=100, size=(800, None))
            elif any(file_name.lower().endswith(ext) for ext in [".jpg", ".jpeg", ".png", ".webp"]):
                images = [Image.open(file_obj)]
            else:
                return Response({"error": "Unsupported file type."}, status=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        # Save manga to DB
        # Save manga to DB
        title = os.path.splitext(file_name)[0]
        cover_b64 = pil_to_base64(images[0]) if images else None
        print(f"DEBUG: images count={len(images)}, cover length={len(cover_b64) if cover_b64 else 0}")
        manga = Manga.objects.create(
            title=title,
            file_name=file_name,
            total_pages=len(images),
            cover=cover_b64,
        )
        print(f"DEBUG: manga.cover length after save={len(manga.cover) if manga.cover else 0}")

        # Save all pages
        for i, img in enumerate(images):
            Page.objects.create(
                manga=manga,
                page_number=i,
                image_data=pil_to_base64(img),
            )

        # Init reading progress
        ReadingProgress.objects.create(manga=manga, last_page=0)

        return Response({
            "manga_id": manga.id,
            "title": manga.title,
            "total_pages": manga.total_pages,
        }, status=status.HTTP_201_CREATED)


class GetPageView(APIView):
    """GET /api/page/?manga_id=1&page=0"""

    def get(self, request):
        manga_id = request.query_params.get("manga_id")
        page_num = int(request.query_params.get("page", 0))

        try:
            page = Page.objects.get(manga_id=manga_id, page_number=page_num)
        except Page.DoesNotExist:
            return Response({"error": "Page not found."}, status=status.HTTP_404_NOT_FOUND)

        return Response({
            "page_b64": page.image_data,
            "translation": page.translation or "",
        })


class TranslatePageView(APIView):
    def post(self, request):
        manga_id = request.data.get("manga_id")
        page_num = int(request.data.get("page", 0))

        try:
            page = Page.objects.get(manga_id=manga_id, page_number=page_num)
        except Page.DoesNotExist:
            return Response({"error": "Page not found."}, status=status.HTTP_404_NOT_FOUND)

        # Always retranslate (ignore cache)
        image_bytes = base64.b64decode(page.image_data)
        translation = translate_page_with_gemini(image_bytes, mime_type="image/jpeg")

        # Check for API errors
        if translation.startswith("Translation error:") or "429" in translation or "Error" in translation:
            return Response(
                {"error": "Translation service unavailable. Please try again later."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        # Save to DB
        page.translation = translation
        page.save()

        return Response({"translation": translation})


class UpdateProgressView(APIView):
    """POST /api/progress/ — save reading progress"""

    def post(self, request):
        manga_id = request.data.get("manga_id")
        last_page = int(request.data.get("last_page", 0))

        try:
            progress = ReadingProgress.objects.get(manga_id=manga_id)
            progress.last_page = last_page
            progress.save()
        except ReadingProgress.DoesNotExist:
            return Response({"error": "Manga not found."}, status=status.HTTP_404_NOT_FOUND)

        return Response({"status": "ok"})


class DeleteMangaView(APIView):
    """DELETE /api/manga/<id>/"""

    def delete(self, request, manga_id):
        try:
            manga = Manga.objects.get(id=manga_id)
            manga.delete()
            return Response({"status": "deleted"})
        except Manga.DoesNotExist:
            return Response({"error": "Not found."}, status=status.HTTP_404_NOT_FOUND)
        
class NoteListView(APIView):
    """GET /api/notes/?manga_id=1&page=0 — get notes for page
       GET /api/notes/?manga_id=1 — get all notes for manga
    """
    def get(self, request):
        manga_id = request.query_params.get("manga_id")
        page_num = request.query_params.get("page")

        notes = Note.objects.filter(manga_id=manga_id)
        if page_num is not None:
            notes = notes.filter(page_number=int(page_num))

        data = [{
            "id": n.id,
            "page_number": n.page_number,
            "text": n.text,
            "x": n.x,
            "y": n.y,
            "created_at": n.created_at.isoformat(),
        } for n in notes]

        return Response(data)


class NoteCreateView(APIView):
    """POST /api/notes/ — create note"""
    def post(self, request):
        manga_id = request.data.get("manga_id")
        page_num = request.data.get("page_number")
        text = request.data.get("text", "")
        x = request.data.get("x", 0.5)
        y = request.data.get("y", 0.5)

        try:
            manga = Manga.objects.get(id=manga_id)
        except Manga.DoesNotExist:
            return Response({"error": "Manga not found."}, status=status.HTTP_404_NOT_FOUND)

        note = Note.objects.create(
            manga=manga,
            page_number=page_num,
            text=text,
            x=x,
            y=y,
        )

        return Response({
            "id": note.id,
            "page_number": note.page_number,
            "text": note.text,
            "x": note.x,
            "y": note.y,
            "created_at": note.created_at.isoformat(),
        }, status=status.HTTP_201_CREATED)


class NoteDeleteView(APIView):
    """DELETE /api/notes/<id>/"""
    def delete(self, request, note_id):
        try:
            note = Note.objects.get(id=note_id)
            note.delete()
            return Response({"status": "deleted"})
        except Note.DoesNotExist:
            return Response({"error": "Not found."}, status=status.HTTP_404_NOT_FOUND)