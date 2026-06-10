from flask import Flask, render_template, jsonify, request, session
import json
import os
import random

app = Flask(__name__)
app.secret_key = "typingtutor2026"

DATA_DIR = os.path.join(os.path.dirname(__file__), "data")

def load_vocab():
    with open(os.path.join(DATA_DIR, "vocab.json"), "r") as f:
        return json.load(f)

def load_nesa():
    with open(os.path.join(DATA_DIR, "nesa.json"), "r") as f:
        return json.load(f)

def save_vocab(data):
    with open(os.path.join(DATA_DIR, "vocab.json"), "w") as f:
        json.dump(data, f, indent=2)

LEVEL_CONFIG = {
    1: {
        "name": "Home row basics",
        "description": "Practice the home row keys: A S D F J K L ;",
        "type": "homerow",
        "wpm_threshold": 10,
        "accuracy_threshold": 80
    },
    2: {
        "name": "Key words",
        "description": "Type individual Software Engineering vocabulary words.",
        "type": "words",
        "wpm_threshold": 20,
        "accuracy_threshold": 85
    },
    3: {
        "name": "Definitions",
        "description": "Type NESA key term definitions.",
        "type": "definitions",
        "wpm_threshold": 25,
        "accuracy_threshold": 85
    },
    4: {
        "name": "Full sentences",
        "description": "Type full NESA key term exemplar sentences.",
        "type": "sentences",
        "wpm_threshold": 30,
        "accuracy_threshold": 88
    },
    5: {
        "name": "Full paragraphs",
        "description": "Type complete exemplar paragraphs at speed and accuracy.",
        "type": "paragraphs",
        "wpm_threshold": 35,
        "accuracy_threshold": 90
    }
}

HOMEROW_EXERCISES = [
    "asdf jkl;",
    "aaa sss ddd fff",
    "jjj kkk lll ;;;",
    "asdf asdf asdf",
    "jkl; jkl; jkl;",
    "asdfjkl; asdfjkl;",
    "fads flask jads",
    "all fall; dads ask"
]

@app.route("/")
def index():
    return render_template("index.html", levels=LEVEL_CONFIG)

@app.route("/api/exercise/<int:level>")
def get_exercise(level):
    if level not in LEVEL_CONFIG:
        return jsonify({"error": "Invalid level"}), 400

    config = LEVEL_CONFIG[level]

    if config["type"] == "homerow":
        text = random.choice(HOMEROW_EXERCISES)

    elif config["type"] == "words":
        vocab = load_vocab()
        all_words = []
        for topic, words in vocab.items():
            for w in words:
                all_words.append({"word": w, "topic": topic})
        chosen = random.sample(all_words, min(8, len(all_words)))
        text = "  ".join([item["word"] for item in chosen])
        
    elif config["type"] == "definitions":
        nesa = load_nesa()
        term = random.choice(list(nesa.keys()))
        text = nesa[term]["definition"]

    elif config["type"] == "sentences":
        nesa = load_nesa()
        term = random.choice(list(nesa.keys()))
        full = nesa[term]["exemplar"]
        text = full.split(".")[0].strip() + "."

    elif config["type"] == "paragraphs":
        nesa = load_nesa()
        term = random.choice(list(nesa.keys()))
        text = nesa[term]["exemplar"]

    return jsonify({
        "level": level,
        "type": config["type"],
        "text": text,
        "wpm_threshold": config["wpm_threshold"],
        "accuracy_threshold": config["accuracy_threshold"]
    })

@app.route("/api/vocab", methods=["GET"])
def get_vocab():
    return jsonify(load_vocab())

@app.route("/api/vocab", methods=["POST"])
def add_vocab():
    data = request.json
    topic = data.get("topic", "").strip()
    term = data.get("term", "").strip()

    if not topic or not term:
        return jsonify({"error": "Topic and term are required"}), 400

    vocab = load_vocab()
    if topic not in vocab:
        vocab[topic] = []
    if term not in vocab[topic]:
        vocab[topic].append(term)
        save_vocab(vocab)
        return jsonify({"success": True, "message": f"'{term}' added to {topic}"})
    else:
        return jsonify({"success": False, "message": "Term already exists"})

if __name__ == "__main__":
    app.run(debug=True, port=5000)
