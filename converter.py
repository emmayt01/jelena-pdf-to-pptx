
import os
import fitz  # PyMuPDF
from pptx import Presentation
from pptx.util import Inches

def convert_pdf_to_pptx(pdf_path, output_pptx_path):
    """
    Converts a PDF file to a PPTX file by rendering each page as an image.
    """
    try:
        # Open the PDF
        doc = fitz.open(pdf_path)
        
        # Create a new Presentation
        prs = Presentation()
        
        # PPTX Slide Layout 6 is a blank slide
        BLANK_SLIDE_LAYOUT_INDEX = 6
        
        for page_num in range(len(doc)):
            page = doc.load_page(page_num)
            
            # Render page to an image (pixmap)
            # matrix=fitz.Matrix(2, 2) makes the image 2x resolution for better quality
            pix = page.get_pixmap(matrix=fitz.Matrix(2, 2))
            
            # Save generic temporary image
            temp_img_path = f"temp_slide_{page_num}.png"
            pix.save(temp_img_path)
            
            # Add a blank slide
            slide = prs.slides.add_slide(prs.slide_layouts[BLANK_SLIDE_LAYOUT_INDEX])
            
            # Calculate aspect ratio to fit slide
            # Start with default slide size (10x7.5 inches)
            # We will adjust the image to fit the slide centered
            
            # For now, let's just make the slide size match the PDF (approximately)
            # Or simpler: strech/fit image to standard slide.
            # Best approach: Fit image to slide preserving aspect ratio?
            # Or: Change slide size to match PDF page size? -> This is better.
            
            # Get PDF page dimensions in points (1 pt = 1/72 inch)
            pdf_width = page.rect.width
            pdf_height = page.rect.height
            
            # Set slide width/height
            prs.slide_width = int(pdf_width * 12700) # EMU conversion (approx) 
            prs.slide_height = int(pdf_height * 12700)
            # Note: 1 point = 12700 EMUs
            
            # Add image to slide covering the whole slide
            slide.shapes.add_picture(temp_img_path, 0, 0, width=prs.slide_width, height=prs.slide_height)
            
            # Clean up temp image
            os.remove(temp_img_path)
            
        # Save the presentation
        prs.save(output_pptx_path)
        doc.close()
        return True
        
    except Exception as e:
        print(f"Error converting PDF to PPTX: {e}")
        return False
