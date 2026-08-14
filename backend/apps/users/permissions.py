from rest_framework.permissions import BasePermission


class IsAdminRole(BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == 'admin'


class IsReviewerOrAdmin(BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role in ['reviewer', 'admin']


class IsAnnotatorOrAbove(BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role in ['annotator', 'reviewer', 'admin']


class IsOwnerOrAdminOrReviewer(BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.user.role in ['admin', 'reviewer']:
            return True
        return hasattr(obj, 'created_by') and obj.created_by == request.user
