# Student Career Assistant

A modern Streamlit chatbot that helps students explore career roles, skills, qualifications, and career paths using a searchable FAQ dataset.

## Features

- Clean, responsive Streamlit interface
- Career FAQ search powered by TF-IDF and cosine similarity
- NLP preprocessing for user questions and FAQ questions
- Confidence threshold with a helpful fallback response
- Topic shortcuts for roles, skills, qualifications, and career paths
- Persistent chat history during the session
- Cached dataset loading and search-index creation for faster responses
- No changes are made to the original CSV dataset

## Technology

- Python 3.10+
- Streamlit
- Pandas
- Scikit-learn
- TF-IDF vectorization
- Cosine similarity

## Project structure

```text
Student_carrer_chatbot/
├── app.py
├── Career_QA_Dataset.csv
├── requirements.txt
├── README.md
├── .gitignore
└── .streamlit/
    └── config.toml
```

## Run locally

### 1. Clone the repository

```bash
git clone <your-repository-url>
cd Student_carrer_chatbot
```

### 2. Create and activate a virtual environment

Windows PowerShell:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

macOS/Linux:

```bash
python3 -m venv .venv
source .venv/bin/activate
```

### 3. Install dependencies

```bash
python -m pip install -r requirements.txt
```

### 4. Start the app

```bash
streamlit run app.py
```

Open the local URL displayed in the terminal, usually `http://localhost:8501`.

## Dataset format

The application expects `Career_QA_Dataset.csv` in the project root with these columns:

| Column | Description |
| --- | --- |
| `role` | Career or job role associated with the FAQ |
| `question` | Frequently asked career question |
| `answer` | Answer displayed to the user |

The included dataset contains 1,620 FAQ records across 54 career areas.

## How matching works

1. FAQ questions are converted to lowercase.
2. Punctuation, numbers, and common stop words are removed.
3. Cleaned questions are converted into TF-IDF vectors.
4. The user's question is vectorized using the same vocabulary.
5. Cosine similarity ranks the FAQ questions.
6. The closest answer is shown when the similarity score meets the confidence threshold.
7. Otherwise, the assistant asks the user to try a more specific question.

## GitHub checklist

Before pushing the project:

```bash
git init
git add .
git commit -m "Build Student Career Assistant"
git branch -M main
git remote add origin <your-repository-url>
git push -u origin main
```

Do not commit virtual environments, Python cache files, or local Streamlit secrets. These are excluded by `.gitignore`.

## Future improvements

- Add user authentication and saved conversations
- Add semantic search with sentence embeddings
- Add feedback buttons for answer quality
- Add deployment configuration for Streamlit Community Cloud

## License

This project is available for educational and personal use. Add a license file before publishing if your repository needs a specific open-source license.
