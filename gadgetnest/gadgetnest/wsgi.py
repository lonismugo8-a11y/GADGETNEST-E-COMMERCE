"""
WSGI config for gadgetnest project.
"""

import os

from django.core.wsgi import get_wsgi_application

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'gadgetnest.settings')

application = get_wsgi_application()
