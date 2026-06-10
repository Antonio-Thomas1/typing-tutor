# Typing Tutor — Setup Instructions

## Requirements
- Python 3.8 or higher
- pip

## How to run

1. Open a terminal in this folder (typing_tutor)

2. Install Flask:
   pip install flask

3. Run the app:
   python app.py

4. Open your browser and go to:
   http://localhost:5000

## Project structure

typing_tutor/
├── app.py                  # Flask backend
├── requirements.txt        # Python dependencies
├── data/
│   ├── vocab.json          # Software Engineering vocabulary
│   └── nesa.json           # NESA key terms and definitions
├── templates/
│   └── index.html          # Main HTML page
└── static/
    ├── css/
    │   └── style.css       # Styling
    └── js/
        └── app.js          # Frontend logic
