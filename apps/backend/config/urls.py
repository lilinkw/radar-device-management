from django.urls import include, path, re_path
from radar import views

api_patterns = [
    path("", views.dashboard),
    path("blocks/", views.inventory),
    path("blocks/new/", views.block_edit),
    path("blocks/<int:pk>/edit/", views.block_edit),
    path("towers/", views.towers),
    path("towers/new/", views.tower_edit),
    path("towers/<int:pk>/", views.tower),
    path("towers/<int:pk>/edit/", views.tower_edit),
    path("towers/<int:pk>/cabinets/new/", views.cabinet_new),
    path("cabinets/<int:pk>/", views.cabinet),
    path("statuses/", views.statuses),
    path("statuses/new/", views.status_edit),
    path("statuses/<int:pk>/edit/", views.status_edit),
    path("maintenance/", views.maintenance),
    path("maintenance/events/", views.feed),
    path("maintenance/new/", views.event_edit),
    path("maintenance/<int:pk>/", views.event),
    path("maintenance/<int:pk>/status/", views.event_status),
    path("maintenance/<int:pk>/edit/", views.event_edit),
]
for kind in ("blocks", "cabinets", "statuses", "towers"):
    api_patterns.append(path(f"{kind}/<int:pk>/delete/", views.deletion, {"kind": kind}))
for action in ("edit", "resize", "transfer"):
    api_patterns.append(path(f"cabinets/<int:pk>/{action}/", views.cabinet_edit, {"action": action}))
for action in ("create-block", "install", "remove", "replace", "transfer"):
    api_patterns.append(path(f"slots/<int:pk>/{action}/", views.slot_action, {"action": action}))

urlpatterns = [
    path("api/", include(api_patterns)),
    path("maintenance/events/", views.feed),
    re_path(r"^(?!(?:api|static)(?:/|$)).*$", views.web_app),
]
