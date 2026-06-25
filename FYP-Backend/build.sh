#!/usr/bin/env bash

pip install -r requirements.txt
cd config
python manage.py collectstatic --noinput