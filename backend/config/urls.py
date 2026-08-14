from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/auth/', include('apps.users.urls')),
    path('api/audio/', include('apps.audio.urls')),
    path('api/annotations/', include('apps.annotations.urls')),
    path('api/reviews/', include('apps.reviews.urls')),
    path('api/dashboard/', include('apps.dashboard.urls')),
    path('api/questionnaires/', include('apps.questionnaires.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
