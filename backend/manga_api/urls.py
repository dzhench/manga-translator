from django.urls import path
from .views import (
    HealthCheckView, MangaListView, UploadMangaView,
    GetPageView, TranslatePageView, UpdateProgressView,
    DeleteMangaView, NoteListView, NoteCreateView, NoteDeleteView
)

urlpatterns = [
    path("health/", HealthCheckView.as_view()),
    path("manga/", MangaListView.as_view()),
    path("manga/<int:manga_id>/", DeleteMangaView.as_view()),
    path("upload/", UploadMangaView.as_view()),
    path("page/", GetPageView.as_view()),
    path("translate/", TranslatePageView.as_view()),
    path("progress/", UpdateProgressView.as_view()),
    path("notes/", NoteListView.as_view()),
    path("notes/create/", NoteCreateView.as_view()),
    path("notes/<int:note_id>/", NoteDeleteView.as_view()),
]