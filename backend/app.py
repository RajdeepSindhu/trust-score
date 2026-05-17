from flask import Flask, request, jsonify
from flask_cors import CORS
from get_transcript import get_transcript
from fact_checker import fact_check_transcript
import PyPDF2
import io

app = Flask(__name__)
CORS(app)

@app.route('/api/transcript', methods=['POST'])
def fetch_transcript():
    data = request.json
    video_url = data.get('url')
    engine = data.get('engine', 'groq')
    
    if not video_url:
        return jsonify({"error": "No URL provided"}), 400
        
    try:
        transcript = get_transcript(video_url)
        if transcript:
            # Run the fact checker on the transcript
            fact_check_result = fact_check_transcript(transcript, engine=engine)
            
            return jsonify({
                "transcript": transcript,
                "factCheck": fact_check_result
            })
        else:
            return jsonify({"error": "Could not extract transcript. Ensure the video has captions."}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/factcheck_file', methods=['POST'])
def factcheck_file():
    if 'file' not in request.files:
        return jsonify({"error": "No file uploaded"}), 400
        
    file = request.files['file']
    engine = request.form.get('engine', 'groq')
    
    if file.filename == '':
        return jsonify({"error": "No selected file"}), 400
        
    try:
        filename = file.filename.lower()
        extracted_text = ""
        
        if filename.endswith('.pdf'):
            pdf_reader = PyPDF2.PdfReader(file)
            for page in pdf_reader.pages:
                extracted_text += page.extract_text() + "\n"
        elif filename.endswith('.txt'):
            extracted_text = file.read().decode('utf-8')
        else:
            return jsonify({"error": "Unsupported file format. Please upload .txt or .pdf"}), 400
            
        if not extracted_text.strip():
            return jsonify({"error": "Could not extract any text from the file."}), 400
            
        # Run fact checker
        fact_check_result = fact_check_transcript(extracted_text, engine=engine)
        
        return jsonify({
            "transcript": extracted_text,
            "factCheck": fact_check_result
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)
