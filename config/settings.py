from pathlib import Path
import os

BASE_DIR = Path(__file__).resolve().parent.parent
DATA = Path(os.getenv("RADAR_DATA_DIR", BASE_DIR / "data")).resolve()
DATA.mkdir(parents=True, exist_ok=True)
MESSAGE_STORAGE = "django.contrib.messages.storage.cookie.CookieStorage"
SECRET_KEY = os.getenv("RADAR_SECRET_KEY", "offline-demo-single-user-loopback")
DEBUG = False
ALLOWED_HOSTS = ["localhost", "127.0.0.1"]
INSTALLED_APPS = ["django.contrib.messages", "django.contrib.staticfiles", "radar"]
MIDDLEWARE = ["django.middleware.security.SecurityMiddleware", "django.contrib.messages.middleware.MessageMiddleware", "django.middleware.common.CommonMiddleware",
              "django.middleware.csrf.CsrfViewMiddleware", "django.middleware.locale.LocaleMiddleware"]
ROOT_URLCONF = "config.urls"
TEMPLATES = [{"BACKEND": "django.template.backends.django.DjangoTemplates", "DIRS": [BASE_DIR / "templates"],
              "APP_DIRS": True, "OPTIONS": {"context_processors": ["django.template.context_processors.request", "django.contrib.messages.context_processors.messages"]}}]
DATABASES = {"default": {"ENGINE": "django.db.backends.sqlite3", "NAME": DATA / "radar.sqlite3",
                         "OPTIONS": {"transaction_mode": "IMMEDIATE", "timeout": 5}}}
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
LANGUAGE_CODE = "vi"
LANGUAGES = [("vi", "Tiếng Việt")]
TIME_ZONE = "Asia/Ho_Chi_Minh"
USE_TZ = True
STATIC_URL = "/static/"
STATICFILES_DIRS = [BASE_DIR / "static"]
