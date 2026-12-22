"""Production-style Student Career Assistant built with Streamlit."""

from pathlib import Path
import re

import pandas as pd
import streamlit as st
from sklearn.feature_extraction.text import ENGLISH_STOP_WORDS, TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


st.set_page_config(
    page_title="Student Career Assistant",
    page_icon=":material/school:",
    layout="wide",
)

DATA_FILE = Path(__file__).parent / "Career_QA_Dataset.csv"
REQUIRED_COLUMNS = {"role", "question", "answer"}
SIMILARITY_THRESHOLD = 0.20


def clean_text(text: str) -> str:
    """Normalize question text for reliable FAQ matching."""
    words = re.findall(r"[a-z]+", str(text).lower())
    return " ".join(word for word in words if word not in ENGLISH_STOP_WORDS)


@st.cache_data(show_spinner=False)
def load_dataset() -> pd.DataFrame:
    """Load and prepare the FAQ data without changing the source CSV."""
    if not DATA_FILE.exists():
        raise FileNotFoundError(f"Could not find {DATA_FILE.name} next to app.py.")

    data = pd.read_csv(DATA_FILE)
    missing_columns = REQUIRED_COLUMNS - set(data.columns)
    if missing_columns:
        missing = ", ".join(sorted(missing_columns))
        raise ValueError(f"The CSV is missing required column(s): {missing}")

    data = data.dropna(subset=["question", "answer"]).copy()
    data["clean_question"] = data["question"].map(clean_text)
    return data[data["clean_question"].str.len() > 0].reset_index(drop=True)


@st.cache_resource(show_spinner=False)
def build_search_index(questions: tuple[str, ...]):
    """Build the reusable TF-IDF search index."""
    vectorizer = TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True)
    question_matrix = vectorizer.fit_transform(questions)
    return vectorizer, question_matrix


def find_best_answer(user_question: str, data: pd.DataFrame, vectorizer, question_matrix):
    """Find the closest FAQ and return its row and similarity score."""
    cleaned_question = clean_text(user_question)
    if not cleaned_question:
        return None, 0.0

    user_vector = vectorizer.transform([cleaned_question])
    scores = cosine_similarity(user_vector, question_matrix).flatten()
    best_index = scores.argmax()
    return data.iloc[best_index], float(scores[best_index])


def inject_styles() -> None:
    """Apply only small layout refinements; colors come from config.toml."""
    st.markdown(
        """
        <style>
        .block-container { padding-top: 2rem; padding-bottom: 2rem; }
        [data-testid="stToolbar"] { visibility: hidden; height: 0; }
        footer { visibility: hidden; }
        .brand-kicker {
            color: #526175;
            font-size: .78rem;
            font-weight: 700;
            letter-spacing: .12em;
            text-transform: uppercase;
        }
        .page-title { margin: .15rem 0 .25rem; letter-spacing: -.03em; }
        .page-subtitle { color: #526175; margin: 0; font-size: 1rem; }
        .answer-label {
            color: #526175;
            font-size: .75rem;
            font-weight: 700;
            letter-spacing: .08em;
            text-transform: uppercase;
            margin-bottom: .35rem;
        }
        </style>
        """,
        unsafe_allow_html=True,
    )


def submit_question(question: str, data: pd.DataFrame, vectorizer, question_matrix) -> None:
    """Add a user question and its answer to the persistent chat history."""
    question = question.strip()
    if not question:
        return

    st.session_state.messages.append({"role": "user", "content": question})
    best_row, score = find_best_answer(question, data, vectorizer, question_matrix)

    if best_row is not None and score >= SIMILARITY_THRESHOLD:
        answer = best_row["answer"]
    else:
        answer = (
            "I couldn't find a suitable answer in our career guide. "
            "Try asking about a specific role, skill, qualification, or career path."
        )
    st.session_state.messages.append({"role": "assistant", "content": answer})


def main() -> None:
    inject_styles()

    if "messages" not in st.session_state:
        st.session_state.messages = []

    try:
        with st.status("Preparing your career guide", expanded=False) as status:
            data = load_dataset()
            vectorizer, question_matrix = build_search_index(
                tuple(data["clean_question"].tolist())
            )
            status.update(label="Career guide ready", state="complete")
    except (FileNotFoundError, ValueError, pd.errors.ParserError) as error:
        st.error(str(error))
        st.stop()

    # Global navigation and settings stay in the sidebar.
    with st.sidebar:
        st.markdown("### Student Career Assistant")
        st.caption("A focused guide for your next career step.")
        st.divider()
        st.markdown("**Explore a topic**")
        selected_topic = st.pills(
            "Topic",
            ["Roles", "Skills", "Qualifications", "Career paths"],
            default=None,
            label_visibility="collapsed",
        )
        topic_prompts = {
            "Roles": "What does a data scientist do?",
            "Skills": "What skills are required for a successful career?",
            "Qualifications": "What qualifications do I need for this career?",
            "Career paths": "How can I choose the right career path?",
        }
        if selected_topic:
            st.caption(topic_prompts[selected_topic])
        st.divider()
        st.caption(f"{len(data):,} career FAQs available")
        if st.button("Clear conversation", use_container_width=True):
            st.session_state.messages = []
            st.rerun()

    # Header and KPI row use balanced, bordered cards across the wide canvas.
    st.markdown('<div class="brand-kicker">Career guidance platform</div>', unsafe_allow_html=True)
    st.markdown('<h1 class="page-title">Find your next direction</h1>', unsafe_allow_html=True)
    st.markdown(
        '<p class="page-subtitle">Ask a question about careers, skills, qualifications, or professional growth.</p>',
        unsafe_allow_html=True,
    )
    st.write("")

    kpi_one, kpi_two, kpi_three, kpi_four = st.columns(4, vertical_alignment="center")
    with kpi_one:
        st.metric("Career FAQs", f"{len(data):,}", border=True)
    with kpi_two:
        st.metric("Career areas", f"{data['role'].nunique():,}", border=True)
    with kpi_three:
        st.metric("Search mode", "Instant", border=True)
    with kpi_four:
        st.metric("Support", "24 / 7", border=True)

    left_col, right_col = st.columns([1, 2.35], gap="large", vertical_alignment="top")
    with left_col:
        with st.container(border=True):
            st.subheader("Start with a question")
            st.write("Get a concise answer from the career FAQ guide.")
            st.markdown("**Try asking:**")
            st.caption("• What does a UX designer do?")
            st.caption("• Which skills should I learn for cybersecurity?")
            st.caption("• How do I prepare for a career in finance?")

    with right_col:
        with st.container(border=True):
            st.subheader("Career conversation")
            if not st.session_state.messages:
                st.info("Your answers will appear here. Ask your first question below.")

            for message in st.session_state.messages:
                with st.chat_message(message["role"]):
                    if message["role"] == "assistant":
                        st.markdown('<div class="answer-label">Career Assistant</div>', unsafe_allow_html=True)
                    st.markdown(message["content"])

            user_question = st.chat_input("Ask a career question...")
            if user_question:
                submit_question(user_question, data, vectorizer, question_matrix)
                st.rerun()


if __name__ == "__main__":
    main()
