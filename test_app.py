
import requests
import time
import os
import threading
from reportlab.pdfgen import canvas
from app import app

def create_dummy_pdf(filename="test.pdf"):
    c = canvas.Canvas(filename)
    c.drawString(100, 750, "Hello World - Slide 1")
    c.showPage()
    c.drawString(100, 750, "Hello World - Slide 2")
    c.save()
    print(f"Created {filename}")

def run_server():
    app.run(port=5001)

def test_conversion():
    # 1. Create dummy PDF
    pdf_name = "test_upload.pdf"
    create_dummy_pdf(pdf_name)
    
    # 2. Upload to server (mocking the request)
    url = "http://localhost:5001/upload"
    files = {'file': open(pdf_name, 'rb')}
    
    print("Sending request...")
    try:
        response = requests.post(url, files=files)
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.json()}")
        
        if response.status_code == 200 and response.json().get('success'):
            print("TEST PASSED: Conversion successful.")
        else:
            print("TEST FAILED: invalid response.")
    except Exception as e:
        print(f"TEST FAILED: {e}")
    
    # Clean up
    if os.path.exists(pdf_name):
        os.remove(pdf_name)

if __name__ == "__main__":
    # Ensure upload folder exists for test
    if not os.path.exists('uploads'):
        os.makedirs('uploads')
        
    # Start server in thread
    t = threading.Thread(target=run_server)
    t.daemon = True
    t.start()
    
    # Give server time to start
    time.sleep(2)
    
    # Run test
    test_conversion()
