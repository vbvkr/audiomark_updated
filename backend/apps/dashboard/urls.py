from django.urls import path
from . import views

urlpatterns = [
    path('stats/', views.DashboardStatsView.as_view(), name='dashboard_stats'),
    path('admin-stats/', views.AdminStatsView.as_view(), name='admin_stats'),
]
