project/
│
├── app/
│   │
│   ├── main.py
│   ├── config.py
│   │
│   ├── core/
│   │   ├── __init__.py
│   │   ├── security.py
│   │   ├── exceptions.py
│   │   └── dependencies.py
│   │
│   ├── models/
│   │   ├── __init__.py
│   │   └── user.py
│   │
│   ├── schemas/
│   │   ├── __init__.py
│   │   └── user.py
│   │
│   ├── views/
│   │   ├── __init__.py
│   │   ├── home.py
│   │   ├── contact.py
│   │   └── news.py
│   │
│   ├── viewmodels/
│   │   ├── __init__.py
│   │   ├── home.py
│   │   ├── contact.py
│   │   └── news.py
│   │
│   ├── services/
│   │   ├── __init__.py
│   │   ├── user_service.py
│   │   └── news_service.py
│   │
│   ├── repositories/
│   │   ├── __init__.py
│   │   ├── user_repository.py
│   │   └── news_repository.py
│   │
│   └── data/
│       ├── local/
│       └── remote/
│
├── templates/
│   ├── layouts/
│   ├── components/
│   └── pages/
│       ├── home.html
│       ├── contact.html
│       └── news.html
│
├── static/
│   ├── css/
│   │   ├── components/
│   │   └── pages/
│   ├── js/
│   │   ├── components/
│   │   ├── pages/
│   │   └── utils/
│   ├── images/
│   └── fonts/
│
├── tests/
│   ├── test_views.py
│   ├── test_services.py
│   └── test_repositories.py
│
├── .env
├── .env.example
├── .gitignore
├── pyproject.toml
├── uv.lock
└── README.md