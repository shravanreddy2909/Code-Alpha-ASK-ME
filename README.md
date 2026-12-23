# Student Career Assistant

A clean, responsive HTML/CSS/JavaScript chatbot that helps students explore career roles, skills, qualifications, and career paths from a searchable FAQ dataset.

## Features

- Professional responsive web interface
- Topic shortcuts for roles, skills, qualifications, and career paths
- NLP preprocessing in the browser
- TF-IDF vectorization implemented in vanilla JavaScript
- Cosine similarity search for relevant FAQ answers
- Low-confidence fallback response
- Persistent chat history for the current browser session
- FAQ and career-area metrics
- No backend, build step, framework, or external library required
- Browser-readable FAQ data module generated from the included CSV for direct opening
- Original CSV file is read only and is not modified

## Technology

- HTML5
- CSS3
- Vanilla JavaScript
- Client-side CSV parsing
- TF-IDF and cosine similarity

## Project structure

```text
Student_carrer_chatbot/
├── index.html
├── styles.css
├── app.js
├── career-data.js
├── Career_QA_Dataset.csv
├── README.md
└── .gitignore
```

## Run locally

### Recommended: local web server

The app automatically loads the CSV when served over HTTP:

### Option 1: Python local server

```bash
python -m http.server 8000
```

Open:

```text
http://localhost:8000
```

### Direct file opening

You can also double-click `index.html`. The project includes a browser-readable data module generated from `Career_QA_Dataset.csv`, so the chatbot works without selecting the CSV manually.

### Option 2: VS Code Live Server

Open the project folder in VS Code, install the Live Server extension, and choose **Open with Live Server** on `index.html`.

## Dataset format

The application expects `Career_QA_Dataset.csv` in the project root with these columns:

| Column | Description |
| --- | --- |
| `role` | Career or job role associated with the FAQ |
| `question` | Frequently asked career question |
| `answer` | Answer displayed to the user |

## How matching works

1. The CSV is loaded in the browser with JavaScript.
2. FAQ questions are lowercased and cleaned by removing punctuation and common stop words.
3. The cleaned questions are converted into TF-IDF vectors.
4. The user's question is processed with the same vocabulary and weighting.
5. Cosine similarity ranks the FAQ questions.
6. The closest answer is displayed when the similarity score reaches the confidence threshold.
7. Otherwise, the assistant returns a helpful fallback response.

## GitHub Pages deployment

This is a static web app and can be hosted with GitHub Pages:

1. Push the project files to the repository's `main` branch.
2. Open **Settings → Pages** in the GitHub repository.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select `main` and the `/ (root)` folder, then click **Save**.

GitHub Pages will provide a public URL after deployment completes.

## License

This project is available for educational and personal use. Add a license file before publishing if your repository needs a specific open-source license.
