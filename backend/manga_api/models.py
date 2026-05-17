from django.db import models


class Manga(models.Model):
    title = models.CharField(max_length=255)
    file_name = models.CharField(max_length=255)
    total_pages = models.IntegerField(default=0)
    cover = models.TextField(blank=True, null=True)  # base64 первой страницы
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)


class Page(models.Model):
    manga = models.ForeignKey(Manga, on_delete=models.CASCADE, related_name='pages')
    page_number = models.IntegerField()
    image_data = models.TextField()  # base64 JPEG
    translation = models.TextField(blank=True, null=True)

    class Meta:
        unique_together = ('manga', 'page_number')
        ordering = ['page_number']

    def __str__(self):
        return f"{self.manga.title} - Page {self.page_number}"


class ReadingProgress(models.Model):
    manga = models.OneToOneField(Manga, on_delete=models.CASCADE, related_name='progress')
    last_page = models.IntegerField(default=0)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.manga.title} - Page {self.last_page}"
    
class Note(models.Model):
    manga = models.ForeignKey(Manga, on_delete=models.CASCADE, related_name='notes')
    page_number = models.IntegerField()
    text = models.TextField()
    x = models.FloatField()  
    y = models.FloatField()  
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['page_number', 'created_at']

    def __str__(self):
        return f"{self.manga.title} - Page {self.page_number} note"