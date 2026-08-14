from django.urls import path
from . import views

urlpatterns = [
    # List audio files available for questionnaire
    path('audios/', views.audio_list, name='questionnaire-audio-list'),

    # Get questionnaire detail for a specific audio
    path('audio/<int:audio_id>/', views.audio_questionnaire_detail, name='questionnaire-audio-detail'),

    # Submit questionnaire answers for a specific audio
    path('audio/<int:audio_id>/submit/', views.submit_questionnaire, name='questionnaire-submit'),

    # List current user's responses (admins see all)
    path('responses/', views.response_list, name='questionnaire-response-list'),
]
