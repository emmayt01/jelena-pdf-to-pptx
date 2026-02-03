
import os
import uuid
from flask import Flask, render_template, request, send_file, jsonify
from converter import convert_pdf_to_pptx

app = Flask(__name__)

# Configure upload folder
UPLOAD_FOLDER = 'uploads'
if not os.path.exists(UPLOAD_FOLDER):
    os.makedirs(UPLOAD_FOLDER)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/upload', methods=['POST'])
def upload_file():
    if 'file' not in request.files:
        return jsonify({'error': 'No file part'}), 400
    
    file = request.files['file']
    if file.filename == '':
        return jsonify({'error': 'No selected file'}), 400
        
    if file and file.filename.lower().endswith('.pdf'):
        # Generate unique filename to avoid collisions
        filename = str(uuid.uuid4())
        pdf_path = os.path.join(app.config['UPLOAD_FOLDER'], filename + '.pdf')
        pptx_path = os.path.join(app.config['UPLOAD_FOLDER'], filename + '.pptx')
        
        file.save(pdf_path)
        
        # Convert
        success = convert_pdf_to_pptx(pdf_path, pptx_path)
        
        if success:
            return jsonify({
                'success': True,
                'download_url': f'/download/{filename}.pptx'
            })
        else:
            return jsonify({'error': 'Conversion failed'}), 500
            
    return jsonify({'error': 'Invalid file type. Please upload a PDF.'}), 400

@app.route('/download/<filename>')
def download_file(filename):
    file_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
    if os.path.exists(file_path):
        return send_file(file_path, as_attachment=True)
    else:
        return "File not found", 404

if __name__ == '__main__':
    app.run(debug=True, port=5000)
